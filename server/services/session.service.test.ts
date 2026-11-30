import { createHash } from "node:crypto";
import { env } from "../config/env.ts";
import { makeUser } from "../test-helpers.ts";
import {
  createSession,
  destroySession,
  findActiveSession,
  sessionCookieOptions,
} from "./session.service.ts";

const mockSessions = {
  insert: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};
jest.mock("../db/repositories.ts", () => ({ sessions: () => mockSessions }));

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

const NOW = new Date("2026-06-01T12:00:00.000Z").getTime();
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const TTL = env.SESSION_TTL_DAYS * 24 * HOUR;

function storedSession(idleMs: number) {
  return {
    id: sha256("token"),
    userId: makeUser().id,
    user: makeUser(),
    createdAt: new Date(NOW - idleMs),
    updatedAt: new Date(NOW - idleMs),
  };
}

beforeEach(() => {
  jest.spyOn(Date, "now").mockReturnValue(NOW);
});

describe("createSession", () => {
  it("returns a random token and stores only its SHA-256", async () => {
    const token = await createSession("user-1");

    expect(token).toMatch(/^[\w-]{43}$/); // 32 random bytes, base64url
    expect(mockSessions.insert).toHaveBeenCalledWith({ id: sha256(token), userId: "user-1" });
    expect(mockSessions.insert.mock.calls[0][0].id).not.toBe(token);
  });

  it("issues a different token each time", async () => {
    const [a, b] = await Promise.all([createSession("user-1"), createSession("user-1")]);
    expect(a).not.toBe(b);
  });
});

describe("findActiveSession", () => {
  it("looks the session up by the token's hash, with its user", async () => {
    mockSessions.findOne.mockResolvedValue(null);
    await findActiveSession("token");
    expect(mockSessions.findOne).toHaveBeenCalledWith({
      where: { id: sha256("token") },
      relations: { user: true },
    });
  });

  it("returns null for an unknown token", async () => {
    mockSessions.findOne.mockResolvedValue(null);
    await expect(findActiveSession("token")).resolves.toBeNull();
  });

  it("returns null when the user is gone", async () => {
    mockSessions.findOne.mockResolvedValue({ ...storedSession(MINUTE), user: undefined });
    await expect(findActiveSession("token")).resolves.toBeNull();
  });

  it("returns a recently used session without writing to the database", async () => {
    const session = storedSession(5 * MINUTE);
    mockSessions.findOne.mockResolvedValue(session);

    await expect(findActiveSession("token")).resolves.toBe(session);
    expect(mockSessions.update).not.toHaveBeenCalled();
    expect(mockSessions.delete).not.toHaveBeenCalled();
  });

  it("refreshes 'last used' when the session has been idle for over an hour", async () => {
    const session = storedSession(HOUR + MINUTE);
    mockSessions.findOne.mockResolvedValue(session);

    await expect(findActiveSession("token")).resolves.toBe(session);
    expect(mockSessions.update).toHaveBeenCalledWith({ id: session.id }, { updatedAt: expect.any(Date) });
  });

  it("deletes and rejects a session idle for longer than the TTL", async () => {
    const session = storedSession(TTL + MINUTE);
    mockSessions.findOne.mockResolvedValue(session);

    await expect(findActiveSession("token")).resolves.toBeNull();
    expect(mockSessions.delete).toHaveBeenCalledWith({ id: session.id });
    expect(mockSessions.update).not.toHaveBeenCalled();
  });
});

describe("destroySession", () => {
  it("deletes the session by the token's hash", async () => {
    await destroySession("token");
    expect(mockSessions.delete).toHaveBeenCalledWith({ id: sha256("token") });
  });
});

describe("sessionCookieOptions", () => {
  it("keeps the cookie away from scripts and cross-site requests", () => {
    expect(sessionCookieOptions).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });

  it("lasts as long as the session TTL", () => {
    expect(sessionCookieOptions.maxAge).toBe(TTL);
  });

  it("is only marked Secure in production", () => {
    expect(sessionCookieOptions.secure).toBe(env.NODE_ENV === "production");
  });
});

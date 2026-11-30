import { findActiveSession } from "../services/session.service.ts";
import { makeRequest, makeResponse, makeUser } from "../test-helpers.ts";
import { HttpError } from "../utils/http-error.ts";
import { authenticate, currentUser } from "./authenticate.ts";

jest.mock("../services/session.service.ts", () => ({
  SESSION_COOKIE: "sid",
  findActiveSession: jest.fn(),
}));
const mockFindActiveSession = jest.mocked(findActiveSession);

async function run(cookie?: string) {
  const req = makeRequest({ cookie });
  const next = jest.fn();
  // Express 5 forwards a rejected promise to the error handler.
  const result = await Promise.resolve(authenticate(req, makeResponse(), next)).then(
    () => null,
    (error: unknown) => error,
  );
  return { req, next, error: result };
}

describe("authenticate", () => {
  it("rejects a request without a session cookie", async () => {
    const { next, error } = await run("theme=dark");

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ status: 401 });
    expect(next).not.toHaveBeenCalled();
    expect(mockFindActiveSession).not.toHaveBeenCalled();
  });

  it("rejects an unknown or expired session", async () => {
    mockFindActiveSession.mockResolvedValue(null);
    const { next, error } = await run("sid=stale");

    expect(mockFindActiveSession).toHaveBeenCalledWith("stale");
    expect(error).toMatchObject({ status: 401 });
    expect(next).not.toHaveBeenCalled();
  });

  it("attaches the user and token for a valid session", async () => {
    const user = makeUser();
    mockFindActiveSession.mockResolvedValue({
      id: "hash",
      userId: user.id,
      user,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const { req, next, error } = await run("sid=good-token");

    expect(error).toBeNull();
    expect(req.user).toBe(user);
    expect(req.sessionToken).toBe("good-token");
    expect(next).toHaveBeenCalledWith();
  });
});

describe("currentUser", () => {
  it("returns the user set by authenticate", () => {
    const user = makeUser();
    expect(currentUser(makeRequest({ user }))).toBe(user);
  });

  it("throws 401 when authenticate did not run", () => {
    expect(() => currentUser(makeRequest())).toThrow(expect.objectContaining({ status: 401 }));
  });
});

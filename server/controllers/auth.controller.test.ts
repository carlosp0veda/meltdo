import { verifyAgainstDummy, verifyPassword } from "../services/password.service.ts";
import { createSession, destroySession } from "../services/session.service.ts";
import { findOrCreateDemoUser } from "../services/user.service.ts";
import { makeRequest, makeResponse, makeUser } from "../test-helpers.ts";
import { demoLogin, login, logout, me } from "./auth.controller.ts";

const mockLoginQuery = {
  addSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  getOne: jest.fn(),
};
jest.mock("../db/repositories.ts", () => ({
  users: () => ({ createQueryBuilder: () => mockLoginQuery }),
}));
jest.mock("../services/password.service.ts", () => ({
  verifyPassword: jest.fn(),
  verifyAgainstDummy: jest.fn(async () => false),
}));
jest.mock("../services/session.service.ts", () => ({
  SESSION_COOKIE: "sid",
  sessionCookieOptions: { httpOnly: true, sameSite: "lax", path: "/" },
  createSession: jest.fn(async () => "new-token"),
  destroySession: jest.fn(),
}));
jest.mock("../services/user.service.ts", () => ({ findOrCreateDemoUser: jest.fn() }));

const user = makeUser({ password: "scrypt$salt$hash" });

async function call(handler: typeof login, init: Parameters<typeof makeRequest>[0] = {}) {
  const res = makeResponse();
  const error = await Promise.resolve(handler(makeRequest(init), res, jest.fn())).then(
    () => undefined,
    (e: unknown) => e,
  );
  return { res, error };
}

describe("login", () => {
  const body = { email: " Ana@Example.com ", password: "s3cret-pass" };

  it("signs in with the right password: sets the session cookie and returns the user", async () => {
    mockLoginQuery.getOne.mockResolvedValue(user);
    jest.mocked(verifyPassword).mockResolvedValue(true);

    const { res, error } = await call(login, { body });

    expect(error).toBeUndefined();
    expect(mockLoginQuery.where).toHaveBeenCalledWith("user.email = :email", { email: "ana@example.com" });
    expect(verifyPassword).toHaveBeenCalledWith("s3cret-pass", user.password);
    expect(createSession).toHaveBeenCalledWith(user.id);
    expect(res.cookie).toHaveBeenCalledWith("sid", "new-token", expect.objectContaining({ httpOnly: true }));
    expect(res.body).toMatchObject({ id: user.id, email: user.email });
  });

  it("never sends the password hash back", async () => {
    mockLoginQuery.getOne.mockResolvedValue(user);
    jest.mocked(verifyPassword).mockResolvedValue(true);

    const { res } = await call(login, { body });

    expect(res.body).not.toHaveProperty("password");
    expect(JSON.stringify(res.body)).not.toContain(user.password);
  });

  it("rejects a wrong password with 401 and no session", async () => {
    mockLoginQuery.getOne.mockResolvedValue(user);
    jest.mocked(verifyPassword).mockResolvedValue(false);

    const { error } = await call(login, { body });

    expect(error).toMatchObject({ status: 401, message: "Invalid email or password" });
    expect(createSession).not.toHaveBeenCalled();
  });

  it("answers an unknown email exactly like a wrong password, after the same hashing work", async () => {
    mockLoginQuery.getOne.mockResolvedValue(null);

    const { error } = await call(login, { body });

    expect(verifyAgainstDummy).toHaveBeenCalledWith("s3cret-pass");
    expect(error).toMatchObject({ status: 401, message: "Invalid email or password" });
    expect(createSession).not.toHaveBeenCalled();
  });
});

describe("demoLogin", () => {
  it("signs in as the shared demo account", async () => {
    const demo = makeUser({ id: "demo-id", email: "test@meltstudio.co" });
    jest.mocked(findOrCreateDemoUser).mockResolvedValue(demo);

    const { res } = await call(demoLogin);

    expect(createSession).toHaveBeenCalledWith("demo-id");
    expect(res.cookie).toHaveBeenCalledWith("sid", "new-token", expect.any(Object));
    expect(res.body).toMatchObject({ id: "demo-id" });
  });
});

describe("logout", () => {
  it("destroys the session and clears the cookie", async () => {
    const { res } = await call(logout, { cookie: "sid=old-token" });

    expect(destroySession).toHaveBeenCalledWith("old-token");
    expect(res.clearCookie).toHaveBeenCalledWith("sid", expect.any(Object));
    expect(res.statusCode).toBe(204);
  });

  it("still clears the cookie when there is no session", async () => {
    const { res } = await call(logout);

    expect(destroySession).not.toHaveBeenCalled();
    expect(res.clearCookie).toHaveBeenCalledWith("sid", expect.any(Object));
    expect(res.statusCode).toBe(204);
  });
});

describe("me", () => {
  it("returns the signed-in user without the password hash", async () => {
    const { res } = await call(me, { user });
    expect(res.body).toMatchObject({ id: user.id, name: user.name });
    expect(res.body).not.toHaveProperty("password");
  });
});

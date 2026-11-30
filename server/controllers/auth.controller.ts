import type { RequestHandler } from "express";
import { DEMO_USER_EMAIL, loginSchema, type DemoLoginDto } from "../../lib/schemas.ts";
import { users } from "../db/repositories.ts";
import { currentUser } from "../middleware/authenticate.ts";
import { verifyAgainstDummy, verifyPassword } from "../services/password.service.ts";
import {
  createSession,
  destroySession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "../services/session.service.ts";
import { findOrCreateDemoUser } from "../services/user.service.ts";
import { readCookie } from "../utils/cookies.ts";
import { HttpError } from "../utils/http-error.ts";
import { userView } from "../views/user.view.ts";

/** POST /api/auth/login */
export const login: RequestHandler = async (req, res) => {
  const input = loginSchema.parse(req.body);

  const user = await users()
    .createQueryBuilder("user")
    .addSelect("user.password")
    .where("user.email = :email", { email: input.email })
    .getOne();

  const valid = user
    ? await verifyPassword(input.password, user.password)
    : await verifyAgainstDummy(input.password);
  if (!user || !valid) throw new HttpError(401, "Invalid email or password");

  const token = await createSession(user.id);
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions);
  res.json(userView(user));
};

/** GET /api/auth/demo: tells the login page to offer the demo account. Only routed when DEMO_LOGIN is on. */
export const demoInfo: RequestHandler = (_req, res) => {
  res.json({ email: DEMO_USER_EMAIL } satisfies DemoLoginDto);
};

/** POST /api/auth/demo: signs in as the shared demo account. Only routed when DEMO_LOGIN is on. */
export const demoLogin: RequestHandler = async (_req, res) => {
  const user = await findOrCreateDemoUser();
  const token = await createSession(user.id);
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions);
  res.json(userView(user));
};

/** POST /api/auth/logout: always succeeds, so a stale cookie can still be cleared. */
export const logout: RequestHandler = async (req, res) => {
  const token = readCookie(req.headers.cookie, SESSION_COOKIE);
  if (token) await destroySession(token);

  // Express 5 ignores maxAge here, so the same options can be reused.
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
  res.status(204).end();
};

/** GET /api/auth/me */
export const me: RequestHandler = (req, res) => {
  res.json(userView(currentUser(req)));
};

import { createHash, randomBytes } from "node:crypto";
import type { CookieOptions } from "express";
import { env, isProduction } from "../config/env.ts";
import { sessions } from "../db/repositories.ts";
import type { Session } from "../models/session.model.ts";

export const SESSION_COOKIE = "sid";

const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_TTL_MS = env.SESSION_TTL_DAYS * DAY_MS;
// Refresh "last used" at most once an hour, not on every request.
const TOUCH_INTERVAL_MS = 60 * 60 * 1000;

export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_TTL_MS,
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a session and returns the token to put in the cookie. */
export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await sessions().insert({ id: hashToken(token), userId });
  return token;
}

/** Returns the session with its user, or null if the token is unknown or expired. */
export async function findActiveSession(
  token: string,
): Promise<(Session & { user: NonNullable<Session["user"]> }) | null> {
  const session = await sessions().findOne({
    where: { id: hashToken(token) },
    relations: { user: true },
  });
  if (!session?.user) return null;

  const idleFor = Date.now() - session.updatedAt.getTime();
  if (idleFor > SESSION_TTL_MS) {
    await sessions().delete({ id: session.id });
    return null;
  }
  if (idleFor > TOUCH_INTERVAL_MS) {
    await sessions().update({ id: session.id }, { updatedAt: new Date() });
  }
  return session as Session & { user: NonNullable<Session["user"]> };
}

export async function destroySession(token: string): Promise<void> {
  await sessions().delete({ id: hashToken(token) });
}

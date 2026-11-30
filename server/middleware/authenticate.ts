import type { Request, RequestHandler } from "express";
import type { User } from "../models/user.model.ts";
import { findActiveSession, SESSION_COOKIE } from "../services/session.service.ts";
import { readCookie } from "../utils/cookies.ts";
import { HttpError } from "../utils/http-error.ts";

/** Rejects the request with 401 unless it carries a valid session cookie. */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = readCookie(req.headers.cookie, SESSION_COOKIE);
  const session = token ? await findActiveSession(token) : null;
  if (!token || !session) throw new HttpError(401, "Not authenticated");

  req.user = session.user;
  req.sessionToken = token;
  next();
};

/** The signed-in user. Only call it in handlers mounted behind `authenticate`. */
export function currentUser(req: Request): User {
  if (!req.user) throw new HttpError(401, "Not authenticated");
  return req.user;
}

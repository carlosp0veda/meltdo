import type { RequestHandler } from "express";
import { createUserSchema } from "../../lib/schemas.ts";
import {
  createSession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "../services/session.service.ts";
import { registerUser } from "../services/user.service.ts";
import { userView } from "../views/user.view.ts";

/** POST /api/users: create an account and sign it in. */
export const createUser: RequestHandler = async (req, res) => {
  const input = createUserSchema.parse(req.body);
  const user = await registerUser(input);

  const token = await createSession(user.id);
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions);
  res.status(201).json(userView(user));
};

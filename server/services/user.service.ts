import { randomBytes } from "node:crypto";
import { DEMO_USER_EMAIL } from "../../lib/schemas.ts";
import { isUniqueViolation, users } from "../db/repositories.ts";
import type { User } from "../models/user.model.ts";
import { HttpError } from "../utils/http-error.ts";
import { hashPassword } from "./password.service.ts";

/** The only way to create a user. Callers should pass input already parsed by createUserSchema. */
export async function registerUser(input: { name: string; email: string; password: string }): Promise<User> {
  const email = input.email.trim().toLowerCase();

  if (await users().existsBy({ email })) {
    throw new HttpError(409, "An account with this email already exists");
  }

  try {
    const result = await users().insert({
      name: input.name,
      email,
      password: await hashPassword(input.password),
    });
    return await users().findOneByOrFail({ id: result.identifiers[0].id });
  } catch (error) {
    if (isUniqueViolation(error)) throw new HttpError(409, "An account with this email already exists");
    throw error;
  }
}

/**
 * The shared demo account, created on first use. It gets a random password nobody knows,
 * so the only way in is POST /api/auth/demo, which exists only when DEMO_LOGIN is on.
 * If someone registered DEMO_USER_EMAIL before, that account is used as it is.
 */
export async function findOrCreateDemoUser(): Promise<User> {
  const existing = await users().findOneBy({ email: DEMO_USER_EMAIL });
  if (existing) return existing;

  try {
    return await registerUser({
      name: "Demo User",
      email: DEMO_USER_EMAIL,
      password: randomBytes(32).toString("base64url"),
    });
  } catch (error) {
    // Two first-time demo logins at once: the other request created it.
    if (error instanceof HttpError && error.status === 409) {
      return users().findOneByOrFail({ email: DEMO_USER_EMAIL });
    }
    throw error;
  }
}

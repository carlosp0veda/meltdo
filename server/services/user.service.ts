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

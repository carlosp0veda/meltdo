import type { UserDto } from "../../lib/schemas.ts";
import type { User } from "../models/user.model.ts";

export function userView(user: User): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

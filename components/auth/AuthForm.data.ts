import { apiFetch } from "@/lib/api";
import type { CreateUserInput, LoginInput, UserDto } from "@/lib/schemas";

export const authKeys = {
  me: ["auth", "me"] as const,
};

export function fetchMe(): Promise<UserDto> {
  return apiFetch<UserDto>("/api/auth/me");
}

export function login(input: LoginInput): Promise<UserDto> {
  return apiFetch<UserDto>("/api/auth/login", { method: "POST", body: JSON.stringify(input) });
}

export function createUser(input: CreateUserInput): Promise<UserDto> {
  return apiFetch<UserDto>("/api/users", { method: "POST", body: JSON.stringify(input) });
}

export function logout(): Promise<void> {
  return apiFetch<void>("/api/auth/logout", { method: "POST" });
}

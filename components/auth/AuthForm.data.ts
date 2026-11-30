import { apiFetch } from "@/lib/api";
import type { CreateUserInput, DemoLoginDto, LoginInput, UserDto } from "@/lib/schemas";

export const authKeys = {
  me: ["auth", "me"] as const,
  demo: ["auth", "demo"] as const,
};

export function fetchMe(): Promise<UserDto> {
  return apiFetch<UserDto>("/api/auth/me");
}

export function login(input: LoginInput): Promise<UserDto> {
  return apiFetch<UserDto>("/api/auth/login", { method: "POST", body: JSON.stringify(input) });
}

/** Rejects with a 404 ApiError when the server has the demo login turned off. */
export function fetchDemoLogin(): Promise<DemoLoginDto> {
  return apiFetch<DemoLoginDto>("/api/auth/demo");
}

export function demoLogin(): Promise<UserDto> {
  return apiFetch<UserDto>("/api/auth/demo", { method: "POST" });
}

export function createUser(input: CreateUserInput): Promise<UserDto> {
  return apiFetch<UserDto>("/api/users", { method: "POST", body: JSON.stringify(input) });
}

export function logout(): Promise<void> {
  return apiFetch<void>("/api/auth/logout", { method: "POST" });
}

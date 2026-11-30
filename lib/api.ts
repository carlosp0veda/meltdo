import type { ApiErrorBody } from "./schemas";

/** An HTTP error response from the API. Network failures stay plain `TypeError`s. */
export class ApiError extends Error {
  status: number;
  issues: ApiErrorBody["issues"];

  constructor(status: number, body: ApiErrorBody | null) {
    super(body?.error ?? `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.issues = body?.issues;
  }
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/** Message to show the user for any error thrown by `apiFetch`. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Can't reach the server. Check your connection.";
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init.headers },
  });

  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, body as ApiErrorBody | null);
  return body as T;
}

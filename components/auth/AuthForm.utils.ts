import type { ZodError } from "zod";
import { ApiError } from "@/lib/api";

export type FieldErrors = Partial<Record<string, string>>;

/** First message per top-level field, from client-side Zod validation. */
export function fieldErrorsFromZod(error: ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    errors[field] ??= issue.message;
  }
  return errors;
}

/** Field messages from a 400 response, if the server sent any. */
export function fieldErrorsFromApi(error: unknown): FieldErrors {
  if (!(error instanceof ApiError) || !error.issues) return {};
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path.split(".")[0];
    errors[field] ??= issue.message;
  }
  return errors;
}

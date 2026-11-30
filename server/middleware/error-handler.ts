import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import type { ApiErrorBody } from "../../lib/schemas.ts";
import { HttpError } from "../utils/http-error.ts";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" } satisfies ApiErrorBody);
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    const body: ApiErrorBody = {
      error: "Invalid request",
      issues: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    };
    res.status(400).json(body);
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message } satisfies ApiErrorBody);
    return;
  }

  // Errors from express.json(), such as malformed JSON or a body that is too large.
  if (typeof error?.status === "number" && error.status < 500 && error.expose) {
    res.status(error.status).json({ error: String(error.message) } satisfies ApiErrorBody);
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Internal server error" } satisfies ApiErrorBody);
};

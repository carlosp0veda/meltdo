import { z } from "zod";
import { makeRequest, makeResponse } from "../test-helpers.ts";
import { HttpError } from "../utils/http-error.ts";
import { errorHandler, notFound } from "./error-handler.ts";

function handle(error: unknown) {
  const res = makeResponse();
  errorHandler(error, makeRequest(), res, jest.fn());
  return res;
}

describe("errorHandler", () => {
  it("turns a Zod error into 400 with one issue per problem and dotted paths", () => {
    const schema = z.object({ title: z.string().min(1, "Title is required"), meta: z.object({ tag: z.string() }) });
    const result = schema.safeParse({ title: "", meta: { tag: 1 } });

    const res = handle(result.error);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      error: "Invalid request",
      issues: [
        { path: "title", message: "Title is required" },
        { path: "meta.tag", message: expect.any(String) },
      ],
    });
  });

  it("uses an HttpError's status and message", () => {
    const res = handle(new HttpError(403, "Only the owner can do this"));
    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ error: "Only the owner can do this" });
  });

  it("passes through client errors from express.json(), such as malformed JSON", () => {
    const parseError = Object.assign(new SyntaxError("Unexpected token } in JSON"), { status: 400, expose: true });
    const res = handle(parseError);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: "Unexpected token } in JSON" });
  });

  it.each([
    ["an unexpected error", new Error("connection to db:5432 refused")],
    ["a client error not marked safe to expose", Object.assign(new Error("secret detail"), { status: 400 })],
    ["a 5xx error marked expose", Object.assign(new Error("secret detail"), { status: 503, expose: true })],
    ["a thrown non-error", "boom"],
  ])("hides the details of %s behind a 500", (_label, error) => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});

    const res = handle(error);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
    expect(log).toHaveBeenCalledWith(error);
  });
});

describe("notFound", () => {
  it("answers 404 in JSON", () => {
    const res = makeResponse();
    notFound(makeRequest(), res, jest.fn());
    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ error: "Not found" });
  });
});

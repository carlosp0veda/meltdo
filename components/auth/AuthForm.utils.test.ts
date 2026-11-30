import { ApiError } from "@/lib/api";
import { createUserSchema } from "@/lib/schemas";
import { fieldErrorsFromApi, fieldErrorsFromZod } from "./AuthForm.utils";

describe("fieldErrorsFromZod", () => {
  it("keeps the first message for each field", () => {
    const result = createUserSchema.safeParse({ name: "", email: "nope", password: "short" });
    if (result.success) throw new Error("expected invalid input");

    expect(fieldErrorsFromZod(result.error)).toEqual({
      name: "Name is required",
      email: expect.any(String),
      password: "Use at least 8 characters",
    });
  });
});

describe("fieldErrorsFromApi", () => {
  it("maps server issues to top-level fields, first message wins", () => {
    const error = new ApiError(400, {
      error: "Invalid request",
      issues: [
        { path: "email", message: "Invalid email" },
        { path: "email", message: "Too long" },
        { path: "profile.name", message: "Required" },
      ],
    });
    expect(fieldErrorsFromApi(error)).toEqual({ email: "Invalid email", profile: "Required" });
  });

  it("returns nothing for errors without issues", () => {
    expect(fieldErrorsFromApi(new ApiError(409, { error: "Taken" }))).toEqual({});
    expect(fieldErrorsFromApi(new TypeError("Failed to fetch"))).toEqual({});
  });
});

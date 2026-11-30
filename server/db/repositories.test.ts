import { QueryFailedError } from "typeorm";
import { isUniqueViolation } from "./repositories.ts";

function queryFailed(code: string) {
  return new QueryFailedError("INSERT ...", [], Object.assign(new Error("db error"), { code }));
}

describe("isUniqueViolation", () => {
  it("recognizes Postgres unique_violation (23505)", () => {
    expect(isUniqueViolation(queryFailed("23505"))).toBe(true);
  });

  it("ignores other Postgres errors", () => {
    expect(isUniqueViolation(queryFailed("23503"))).toBe(false); // foreign_key_violation
  });

  it("ignores errors that did not come from a query", () => {
    expect(isUniqueViolation(Object.assign(new Error("x"), { code: "23505" }))).toBe(false);
    expect(isUniqueViolation(undefined)).toBe(false);
  });
});

import { hashPassword, verifyAgainstDummy, verifyPassword } from "./password.service.ts";

describe("password service", () => {
  it("stores scrypt$<salt>$<hash>, never the password itself", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored).toMatch(/^scrypt\$[\w-]+\$[\w-]+$/);
    expect(stored).not.toContain("correct horse battery");
  });

  it("salts each hash, so the same password hashes differently", async () => {
    const [a, b] = await Promise.all([hashPassword("same-password"), hashPassword("same-password")]);
    expect(a).not.toBe(b);
  });

  it("accepts the right password and rejects a wrong one", async () => {
    const stored = await hashPassword("correct horse battery");
    await expect(verifyPassword("correct horse battery", stored)).resolves.toBe(true);
    await expect(verifyPassword("correct horse batterY", stored)).resolves.toBe(false);
    await expect(verifyPassword("", stored)).resolves.toBe(false);
  });

  it("normalizes Unicode, so composed and decomposed input match", async () => {
    const stored = await hashPassword("contraseña"); // ñ as one code point
    await expect(verifyPassword("contraseña", stored)).resolves.toBe(true); // n + combining tilde
  });

  it.each([
    ["an empty string", ""],
    ["another algorithm", "bcrypt$c2FsdA$aGFzaA"],
    ["a missing hash", "scrypt$c2FsdA$"],
    ["a missing salt", "scrypt$$aGFzaA"],
    ["no separators", "plaintext"],
  ])("rejects a stored value with %s", async (_label, stored) => {
    await expect(verifyPassword("anything", stored)).resolves.toBe(false);
  });

  it("verifyAgainstDummy always fails", async () => {
    await expect(verifyAgainstDummy("anything")).resolves.toBe(false);
    await expect(verifyAgainstDummy("anything")).resolves.toBe(false);
  });
});

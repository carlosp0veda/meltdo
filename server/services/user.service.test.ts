import { DEMO_USER_EMAIL } from "../../lib/schemas.ts";
import { makeUser } from "../test-helpers.ts";
import { HttpError } from "../utils/http-error.ts";
import { hashPassword } from "./password.service.ts";
import { findOrCreateDemoUser, registerUser } from "./user.service.ts";

const mockUsers = {
  existsBy: jest.fn(),
  insert: jest.fn(),
  findOneBy: jest.fn(),
  findOneByOrFail: jest.fn(),
};
const mockUniqueViolation = new Error("duplicate key value violates unique constraint");
jest.mock("../db/repositories.ts", () => ({
  users: () => mockUsers,
  isUniqueViolation: (error: unknown) => error === mockUniqueViolation,
}));
jest.mock("./password.service.ts", () => ({
  hashPassword: jest.fn(async (password: string) => `hashed(${password})`),
}));

const input = { name: "Ana", email: "  Ana@Example.COM ", password: "s3cret-pass" };

describe("registerUser", () => {
  beforeEach(() => {
    mockUsers.existsBy.mockResolvedValue(false);
    mockUsers.insert.mockResolvedValue({ identifiers: [{ id: "new-id" }] });
    mockUsers.findOneByOrFail.mockResolvedValue(makeUser({ id: "new-id" }));
  });

  it("stores a lowercased email and a hashed password, then returns the saved user", async () => {
    const user = await registerUser(input);

    expect(mockUsers.existsBy).toHaveBeenCalledWith({ email: "ana@example.com" });
    expect(mockUsers.insert).toHaveBeenCalledWith({
      name: "Ana",
      email: "ana@example.com",
      password: "hashed(s3cret-pass)",
    });
    expect(mockUsers.findOneByOrFail).toHaveBeenCalledWith({ id: "new-id" });
    expect(user.id).toBe("new-id");
  });

  it("rejects an email that is already registered with 409", async () => {
    mockUsers.existsBy.mockResolvedValue(true);

    await expect(registerUser(input)).rejects.toMatchObject({ status: 409 });
    expect(mockUsers.insert).not.toHaveBeenCalled();
  });

  it("answers 409 when a concurrent sign-up wins the unique constraint", async () => {
    mockUsers.insert.mockRejectedValue(mockUniqueViolation);
    await expect(registerUser(input)).rejects.toMatchObject({ status: 409 });
  });

  it("rethrows other database errors", async () => {
    const failure = new Error("connection lost");
    mockUsers.insert.mockRejectedValue(failure);
    await expect(registerUser(input)).rejects.toBe(failure);
  });
});

describe("findOrCreateDemoUser", () => {
  it("reuses the demo account when it exists", async () => {
    const demo = makeUser({ email: DEMO_USER_EMAIL });
    mockUsers.findOneBy.mockResolvedValue(demo);

    await expect(findOrCreateDemoUser()).resolves.toBe(demo);
    expect(mockUsers.findOneBy).toHaveBeenCalledWith({ email: DEMO_USER_EMAIL });
    expect(mockUsers.insert).not.toHaveBeenCalled();
  });

  it("creates it on first use with a random password nobody knows", async () => {
    const demo = makeUser({ email: DEMO_USER_EMAIL });
    mockUsers.findOneBy.mockResolvedValue(null);
    mockUsers.existsBy.mockResolvedValue(false);
    mockUsers.insert.mockResolvedValue({ identifiers: [{ id: demo.id }] });
    mockUsers.findOneByOrFail.mockResolvedValue(demo);

    await expect(findOrCreateDemoUser()).resolves.toBe(demo);
    expect(mockUsers.insert).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Demo User", email: DEMO_USER_EMAIL }),
    );
    const password = jest.mocked(hashPassword).mock.calls[0][0];
    expect(password.length).toBeGreaterThanOrEqual(32);
  });

  it("uses the account another request created at the same moment", async () => {
    const demo = makeUser({ email: DEMO_USER_EMAIL });
    mockUsers.findOneBy.mockResolvedValue(null);
    mockUsers.existsBy.mockResolvedValue(true); // the other request got there first
    mockUsers.findOneByOrFail.mockResolvedValue(demo);

    await expect(findOrCreateDemoUser()).resolves.toBe(demo);
    expect(mockUsers.findOneByOrFail).toHaveBeenCalledWith({ email: DEMO_USER_EMAIL });
  });

  it("rethrows errors other than a conflict", async () => {
    mockUsers.findOneBy.mockResolvedValue(null);
    mockUsers.existsBy.mockRejectedValue(new HttpError(500, "boom"));
    await expect(findOrCreateDemoUser()).rejects.toMatchObject({ status: 500 });
  });
});

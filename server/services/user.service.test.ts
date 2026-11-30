import { makeUser } from "../test-helpers.ts";
import { registerUser } from "./user.service.ts";

const mockUsers = {
  existsBy: jest.fn(),
  insert: jest.fn(),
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

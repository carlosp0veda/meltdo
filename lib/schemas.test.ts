import {
  createTodoSchema,
  createUserSchema,
  idParamSchema,
  loginSchema,
  shareTodoSchema,
  updateTodoSchema,
} from "./schemas.ts";

const UUID = "33333333-3333-4333-8333-333333333333";

describe("createUserSchema", () => {
  const valid = { name: "Ana", email: "ana@example.com", password: "12345678" };

  it("trims the name and normalizes the email", () => {
    expect(createUserSchema.parse({ ...valid, name: "  Ana  ", email: "  ANA@Example.com " })).toEqual({
      name: "Ana",
      email: "ana@example.com",
      password: "12345678",
    });
  });

  it("does not trim the password", () => {
    expect(createUserSchema.parse({ ...valid, password: " 1234567 " }).password).toBe(" 1234567 ");
  });

  it.each([
    ["a blank name", { name: "   " }, "name"],
    ["an invalid email", { email: "not-an-email" }, "email"],
    ["a password under 8 characters", { password: "1234567" }, "password"],
    ["a password over 200 characters", { password: "x".repeat(201) }, "password"],
  ])("rejects %s", (_label, override, field) => {
    const result = createUserSchema.safeParse({ ...valid, ...override });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual([field]);
  });
});

describe("loginSchema", () => {
  it("normalizes the email like sign-up does, so both look up the same account", () => {
    expect(loginSchema.parse({ email: " Ana@Example.COM", password: "x" }).email).toBe("ana@example.com");
  });

  it("requires a password", () => {
    expect(loginSchema.safeParse({ email: "ana@example.com", password: "" }).success).toBe(false);
  });
});

describe("createTodoSchema", () => {
  it("fills in defaults and trims the text", () => {
    expect(createTodoSchema.parse({ title: "  Buy milk ", description: " 2L " })).toEqual({
      title: "Buy milk",
      description: "2L",
      status: "todo",
    });
  });

  it("accepts a client-generated UUID", () => {
    expect(createTodoSchema.parse({ id: UUID, title: "x" }).id).toBe(UUID);
  });

  it.each([
    ["a blank title", { title: "  " }],
    ["a title over 200 characters", { title: "x".repeat(201) }],
    ["a description over 5000 characters", { title: "x", description: "x".repeat(5001) }],
    ["an unknown status", { title: "x", status: "archived" }],
    ["an id that is not a UUID", { title: "x", id: "123" }],
  ])("rejects %s", (_label, input) => {
    expect(createTodoSchema.safeParse(input).success).toBe(false);
  });

  it("drops fields it does not know, such as ownerId", () => {
    expect(createTodoSchema.parse({ title: "x", ownerId: UUID })).not.toHaveProperty("ownerId");
  });
});

describe("updateTodoSchema", () => {
  it("accepts any single field", () => {
    expect(updateTodoSchema.parse({ status: "done" })).toEqual({ status: "done" });
    expect(updateTodoSchema.parse({ description: "" })).toEqual({ description: "" });
  });

  it("does not add defaults, so a partial update leaves other fields alone", () => {
    expect(updateTodoSchema.parse({ title: " New " })).toEqual({ title: "New" });
  });

  it("rejects an empty update", () => {
    const result = updateTodoSchema.safeParse({});
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Nothing to update");
  });

  it("rejects clearing the title", () => {
    expect(updateTodoSchema.safeParse({ title: " " }).success).toBe(false);
  });
});

describe("shareTodoSchema", () => {
  it("normalizes the email", () => {
    expect(shareTodoSchema.parse({ email: " Bo@Example.com " })).toEqual({ email: "bo@example.com" });
  });
});

describe("idParamSchema", () => {
  it("only accepts UUIDs", () => {
    expect(idParamSchema.safeParse(UUID).success).toBe(true);
    expect(idParamSchema.safeParse("1").success).toBe(false);
    expect(idParamSchema.safeParse(`${UUID}' OR 1=1`).success).toBe(false);
  });
});

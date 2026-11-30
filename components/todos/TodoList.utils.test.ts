import type { TodoDto, TodoStatus } from "@/lib/schemas";
import { avatarColor, countByStatus, firstName, initial, newTodoId, summarize } from "./TodoList.utils";

function todo(status: TodoStatus): TodoDto {
  return {
    id: crypto.randomUUID(),
    title: "x",
    description: "",
    status,
    owner: { id: "u1", name: "Ana" },
    isOwner: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("countByStatus", () => {
  it("counts every status, including ones with no todos", () => {
    expect(countByStatus([todo("todo"), todo("done"), todo("done")])).toEqual({ todo: 1, in_progress: 0, done: 2 });
  });
});

describe("summarize", () => {
  it.each([
    [[], "Aún no hay nada aquí"],
    [[todo("done")], "Todo listo"],
    [[todo("todo"), todo("done")], "1 pendiente de 2"],
    [[todo("todo"), todo("in_progress"), todo("done")], "2 pendientes de 3"],
  ])("summarizes %j", (todos, expected) => {
    expect(summarize(todos)).toBe(expected);
  });
});

describe("avatarColor", () => {
  it("gives the same person the same color every time", () => {
    expect(avatarColor("user-123")).toBe(avatarColor("user-123"));
  });

  it("never uses navy, which disappears in dark mode", () => {
    for (let i = 0; i < 50; i++) expect(avatarColor(`user-${i}`)).not.toBe("bg-melt-navy");
  });
});

describe("initial / firstName", () => {
  it("uses the first letter, uppercased", () => {
    expect(initial("  ana pérez")).toBe("A");
    expect(initial("   ")).toBe("?");
  });

  it("uses the first word", () => {
    expect(firstName("  Ana   María Pérez ")).toBe("Ana");
  });
});

describe("newTodoId", () => {
  it("returns a fresh UUID the server accepts", () => {
    const id = newTodoId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newTodoId()).not.toBe(id);
  });
});

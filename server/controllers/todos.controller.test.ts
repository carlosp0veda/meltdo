import { ZodError } from "zod";
import { getAccessibleTask, getOwnedTask, listAccessibleTasks } from "../services/task.service.ts";
import {
  makeRequest,
  makeResponse,
  makeTask,
  makeUser,
  OTHER_USER_ID,
  TASK_ID,
  USER_ID,
} from "../test-helpers.ts";
import { HttpError } from "../utils/http-error.ts";
import { createTodo, deleteTodo, getTodo, listTodos, shareTodo, updateTodo } from "./todos.controller.ts";

const mockTasks = { findOneBy: jest.fn(), insert: jest.fn(), update: jest.fn(), delete: jest.fn() };
const mockUsers = { findOneBy: jest.fn() };
const mockShareInsert = {
  insert: jest.fn(() => mockShareInsert),
  values: jest.fn(() => mockShareInsert),
  orIgnore: jest.fn(() => mockShareInsert),
  execute: jest.fn(async () => undefined),
};
const mockUniqueViolation = new Error("duplicate key");
jest.mock("../db/repositories.ts", () => ({
  tasks: () => mockTasks,
  users: () => mockUsers,
  taskShares: () => ({ createQueryBuilder: () => mockShareInsert }),
  isUniqueViolation: (error: unknown) => error === mockUniqueViolation,
}));
jest.mock("../services/task.service.ts", () => ({
  listAccessibleTasks: jest.fn(),
  getAccessibleTask: jest.fn(),
  getOwnedTask: jest.fn(),
}));
const mockGetAccessibleTask = jest.mocked(getAccessibleTask);
const mockGetOwnedTask = jest.mocked(getOwnedTask);

const me = makeUser({ id: USER_ID });

/** Runs a handler like Express 5 would and returns the response, or the error it threw. */
async function call(
  handler: typeof createTodo,
  init: { body?: unknown; params?: Record<string, string> } = {},
) {
  const res = makeResponse();
  const error = await Promise.resolve(handler(makeRequest({ user: me, ...init }), res, jest.fn())).then(
    () => undefined,
    (e: unknown) => e,
  );
  return { res, error };
}

describe("listTodos", () => {
  it("returns the user's visible todos as DTOs, flagging which ones they own", async () => {
    jest.mocked(listAccessibleTasks).mockResolvedValue([
      makeTask({ id: "a", ownerId: USER_ID }),
      makeTask({ id: "b", ownerId: OTHER_USER_ID }),
    ]);

    const { res } = await call(listTodos);

    expect(listAccessibleTasks).toHaveBeenCalledWith(USER_ID);
    expect(res.body).toEqual([
      expect.objectContaining({ id: "a", isOwner: true }),
      expect.objectContaining({ id: "b", isOwner: false }),
    ]);
  });
});

describe("getTodo", () => {
  it("rejects an id that is not a UUID before touching the database", async () => {
    const { error } = await call(getTodo, { params: { id: "1 OR 1=1" } });
    expect(error).toBeInstanceOf(ZodError);
    expect(mockGetAccessibleTask).not.toHaveBeenCalled();
  });

  it("returns the todo when the user can see it", async () => {
    mockGetAccessibleTask.mockResolvedValue(makeTask());
    const { res } = await call(getTodo, { params: { id: TASK_ID } });
    expect(mockGetAccessibleTask).toHaveBeenCalledWith(TASK_ID, USER_ID);
    expect(res.body).toMatchObject({ id: TASK_ID, isOwner: true });
  });
});

describe("createTodo", () => {
  const body = { id: TASK_ID, title: "  Buy milk  " };

  it("creates the todo with the client's id and answers 201", async () => {
    mockTasks.findOneBy.mockResolvedValue(null);
    mockTasks.insert.mockResolvedValue({ identifiers: [{ id: TASK_ID }] });
    mockGetAccessibleTask.mockResolvedValue(makeTask({ title: "Buy milk" }));

    const { res } = await call(createTodo, { body });

    expect(mockTasks.insert).toHaveBeenCalledWith({
      id: TASK_ID,
      title: "Buy milk",
      description: "",
      status: "todo",
      ownerId: USER_ID,
    });
    expect(res.statusCode).toBe(201);
    expect(res.body).toMatchObject({ id: TASK_ID, title: "Buy milk", isOwner: true });
  });

  it("ignores an ownerId in the body", async () => {
    mockTasks.findOneBy.mockResolvedValue(null);
    mockTasks.insert.mockResolvedValue({ identifiers: [{ id: TASK_ID }] });
    mockGetAccessibleTask.mockResolvedValue(makeTask());

    await call(createTodo, { body: { ...body, ownerId: OTHER_USER_ID } });

    expect(mockTasks.insert).toHaveBeenCalledWith(expect.objectContaining({ ownerId: USER_ID }));
  });

  it("returns the existing todo with 200 when an offline create is replayed", async () => {
    const existing = makeTask({ ownerId: USER_ID });
    mockTasks.findOneBy.mockResolvedValue(existing);
    mockGetAccessibleTask.mockResolvedValue(existing);

    const { res } = await call(createTodo, { body });

    expect(mockTasks.insert).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ id: TASK_ID });
  });

  it("answers 409 when the id belongs to someone else's todo", async () => {
    mockTasks.findOneBy.mockResolvedValue(makeTask({ ownerId: OTHER_USER_ID }));

    const { error } = await call(createTodo, { body });

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ status: 409 });
    expect(mockTasks.insert).not.toHaveBeenCalled();
  });

  it("answers 409 when the same id is inserted concurrently", async () => {
    mockTasks.findOneBy.mockResolvedValue(null);
    mockTasks.insert.mockRejectedValue(mockUniqueViolation);

    const { error } = await call(createTodo, { body });
    expect(error).toMatchObject({ status: 409 });
  });

  it("rejects an empty title", async () => {
    const { error } = await call(createTodo, { body: { title: "   " } });
    expect(error).toBeInstanceOf(ZodError);
    expect(mockTasks.insert).not.toHaveBeenCalled();
  });
});

describe("updateTodo", () => {
  it("applies only the sent fields, after checking the user can see the todo", async () => {
    mockGetAccessibleTask.mockResolvedValue(makeTask({ ownerId: OTHER_USER_ID }));

    const { res } = await call(updateTodo, { params: { id: TASK_ID }, body: { status: "done" } });

    expect(mockGetAccessibleTask).toHaveBeenCalledWith(TASK_ID, USER_ID);
    expect(mockTasks.update).toHaveBeenCalledWith({ id: TASK_ID }, { status: "done" });
    expect(res.body).toMatchObject({ id: TASK_ID, isOwner: false });
  });

  it("rejects an empty update", async () => {
    mockGetAccessibleTask.mockResolvedValue(makeTask());
    const { error } = await call(updateTodo, { params: { id: TASK_ID }, body: {} });
    expect(error).toBeInstanceOf(ZodError);
    expect(mockTasks.update).not.toHaveBeenCalled();
  });

  it("does not update a todo the user cannot see", async () => {
    mockGetAccessibleTask.mockRejectedValue(new HttpError(404, "Todo not found"));
    const { error } = await call(updateTodo, { params: { id: TASK_ID }, body: { status: "done" } });
    expect(error).toMatchObject({ status: 404 });
    expect(mockTasks.update).not.toHaveBeenCalled();
  });
});

describe("deleteTodo", () => {
  it("deletes an owned todo and answers 204", async () => {
    mockGetOwnedTask.mockResolvedValue(makeTask());

    const { res } = await call(deleteTodo, { params: { id: TASK_ID } });

    expect(mockGetOwnedTask).toHaveBeenCalledWith(TASK_ID, USER_ID);
    expect(mockTasks.delete).toHaveBeenCalledWith({ id: TASK_ID });
    expect(res.statusCode).toBe(204);
  });

  it("does not delete when the user is not the owner", async () => {
    mockGetOwnedTask.mockRejectedValue(new HttpError(403, "Only the owner can do this"));
    const { error } = await call(deleteTodo, { params: { id: TASK_ID } });
    expect(error).toMatchObject({ status: 403 });
    expect(mockTasks.delete).not.toHaveBeenCalled();
  });
});

describe("shareTodo", () => {
  beforeEach(() => {
    mockGetOwnedTask.mockResolvedValue(makeTask());
  });

  it("shares with the user behind a normalized email, ignoring repeats", async () => {
    mockUsers.findOneBy.mockResolvedValue(makeUser({ id: OTHER_USER_ID }));

    const { res } = await call(shareTodo, { params: { id: TASK_ID }, body: { email: " Bo@Example.com " } });

    expect(mockGetOwnedTask).toHaveBeenCalledWith(TASK_ID, USER_ID);
    expect(mockUsers.findOneBy).toHaveBeenCalledWith({ email: "bo@example.com" });
    expect(mockShareInsert.values).toHaveBeenCalledWith({ taskId: TASK_ID, userId: OTHER_USER_ID });
    expect(mockShareInsert.orIgnore).toHaveBeenCalled();
    expect(res.statusCode).toBe(204);
  });

  it("answers 404 for an email with no account", async () => {
    mockUsers.findOneBy.mockResolvedValue(null);
    const { error } = await call(shareTodo, { params: { id: TASK_ID }, body: { email: "nobody@example.com" } });
    expect(error).toMatchObject({ status: 404 });
    expect(mockShareInsert.execute).not.toHaveBeenCalled();
  });

  it("answers 400 when the owner shares with themselves", async () => {
    mockUsers.findOneBy.mockResolvedValue(me);
    const { error } = await call(shareTodo, { params: { id: TASK_ID }, body: { email: me.email } });
    expect(error).toMatchObject({ status: 400 });
    expect(mockShareInsert.execute).not.toHaveBeenCalled();
  });

  it("only lets the owner share", async () => {
    mockGetOwnedTask.mockRejectedValue(new HttpError(403, "Only the owner can do this"));
    const { error } = await call(shareTodo, { params: { id: TASK_ID }, body: { email: "bo@example.com" } });
    expect(error).toMatchObject({ status: 403 });
    expect(mockUsers.findOneBy).not.toHaveBeenCalled();
  });
});

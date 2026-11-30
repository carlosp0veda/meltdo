import { makeTask, OTHER_USER_ID, TASK_ID, USER_ID } from "../test-helpers.ts";
import { HttpError } from "../utils/http-error.ts";
import { getAccessibleTask, getOwnedTask, listAccessibleTasks } from "./task.service.ts";

// A stand-in for TypeORM's query builder: every call chains, and the query resolves to `result`.
// The SQL itself (ownership OR share) needs a real database; these tests cover what the
// service decides from the result.
function mockQueryBuilder(result: unknown) {
  const qb = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    setParameter: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getOne: jest.fn(async () => result),
    getMany: jest.fn(async () => result),
  };
  mockTasks.createQueryBuilder.mockReturnValue(qb);
  return qb;
}

const mockTasks = { createQueryBuilder: jest.fn() };
jest.mock("../db/repositories.ts", () => ({ tasks: () => mockTasks }));

describe("listAccessibleTasks", () => {
  it("scopes the query to the user and sorts newest first", async () => {
    const list = [makeTask()];
    const qb = mockQueryBuilder(list);

    await expect(listAccessibleTasks(USER_ID)).resolves.toBe(list);
    expect(qb.leftJoinAndSelect).toHaveBeenCalledWith("task.owner", "owner");
    expect(qb.setParameter).toHaveBeenCalledWith("userId", USER_ID);
    expect(qb.orderBy).toHaveBeenCalledWith("task.createdAt", "DESC");
  });
});

describe("getAccessibleTask", () => {
  it("returns the task when the user can see it", async () => {
    const task = makeTask();
    const qb = mockQueryBuilder(task);

    await expect(getAccessibleTask(TASK_ID, USER_ID)).resolves.toBe(task);
    expect(qb.setParameter).toHaveBeenCalledWith("userId", USER_ID);
    expect(qb.andWhere).toHaveBeenCalledWith("task.id = :taskId", { taskId: TASK_ID });
  });

  it("answers 404 when the task is missing or not visible to the user", async () => {
    mockQueryBuilder(null);

    const error = await getAccessibleTask(TASK_ID, USER_ID).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ status: 404, message: "Todo not found" });
  });
});

describe("getOwnedTask", () => {
  it("returns the task to its owner", async () => {
    const task = makeTask({ ownerId: USER_ID });
    mockQueryBuilder(task);
    await expect(getOwnedTask(TASK_ID, USER_ID)).resolves.toBe(task);
  });

  it("answers 403 to a user the task is only shared with", async () => {
    mockQueryBuilder(makeTask({ ownerId: OTHER_USER_ID }));
    await expect(getOwnedTask(TASK_ID, USER_ID)).rejects.toMatchObject({ status: 403 });
  });

  it("answers 404, not 403, when the user cannot see the task at all", async () => {
    mockQueryBuilder(null);
    await expect(getOwnedTask(TASK_ID, USER_ID)).rejects.toMatchObject({ status: 404 });
  });
});

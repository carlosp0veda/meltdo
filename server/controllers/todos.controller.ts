import type { RequestHandler } from "express";
import {
  createTodoSchema,
  idParamSchema,
  shareTodoSchema,
  updateTodoSchema,
} from "../../lib/schemas.ts";
import { isUniqueViolation, tasks, taskShares, users } from "../db/repositories.ts";
import { currentUser } from "../middleware/authenticate.ts";
import { getAccessibleTask, getOwnedTask, listAccessibleTasks } from "../services/task.service.ts";
import { HttpError } from "../utils/http-error.ts";
import { todoView } from "../views/todo.view.ts";

/** GET /api/todos: the user's todos and the ones shared with them, newest first. */
export const listTodos: RequestHandler = async (req, res) => {
  const user = currentUser(req);
  const list = await listAccessibleTasks(user.id);
  res.json(list.map((task) => todoView(task, user.id)));
};

/** GET /api/todos/:id */
export const getTodo: RequestHandler = async (req, res) => {
  const user = currentUser(req);
  const task = await getAccessibleTask(idParamSchema.parse(req.params.id), user.id);
  res.json(todoView(task, user.id));
};

/**
 * POST /api/todos
 * Idempotent when the client sends an id: replaying a create the server already
 * stored (for example after an offline retry) returns the existing todo.
 */
export const createTodo: RequestHandler = async (req, res) => {
  const user = currentUser(req);
  const input = createTodoSchema.parse(req.body);

  if (input.id) {
    const existing = await tasks().findOneBy({ id: input.id });
    if (existing) {
      if (existing.ownerId !== user.id) throw new HttpError(409, "Todo id already in use");
      res.status(200).json(todoView(await getAccessibleTask(existing.id, user.id), user.id));
      return;
    }
  }

  let taskId: string;
  try {
    const result = await tasks().insert({ ...input, ownerId: user.id });
    taskId = result.identifiers[0].id;
  } catch (error) {
    if (isUniqueViolation(error)) throw new HttpError(409, "Todo id already in use");
    throw error;
  }

  res.status(201).json(todoView(await getAccessibleTask(taskId, user.id), user.id));
};

/** PATCH /api/todos/:id: owners and users it is shared with can edit. */
export const updateTodo: RequestHandler = async (req, res) => {
  const user = currentUser(req);
  const task = await getAccessibleTask(idParamSchema.parse(req.params.id), user.id);
  const input = updateTodoSchema.parse(req.body);

  await tasks().update({ id: task.id }, input);
  res.json(todoView(await getAccessibleTask(task.id, user.id), user.id));
};

/** DELETE /api/todos/:id: owner only. */
export const deleteTodo: RequestHandler = async (req, res) => {
  const user = currentUser(req);
  const task = await getOwnedTask(idParamSchema.parse(req.params.id), user.id);
  await tasks().delete({ id: task.id });
  res.status(204).end();
};

/** POST /api/todos/:id/shares: owner only. Body: { email }. */
export const shareTodo: RequestHandler = async (req, res) => {
  const user = currentUser(req);
  const task = await getOwnedTask(idParamSchema.parse(req.params.id), user.id);
  const { email } = shareTodoSchema.parse(req.body);

  const recipient = await users().findOneBy({ email });
  if (!recipient) throw new HttpError(404, "No user with that email");
  if (recipient.id === user.id) throw new HttpError(400, "You already own this todo");

  await taskShares()
    .createQueryBuilder()
    .insert()
    .values({ taskId: task.id, userId: recipient.id })
    .orIgnore()
    .execute();
  res.status(204).end();
};

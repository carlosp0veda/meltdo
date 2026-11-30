import { Brackets } from "typeorm";
import { tasks } from "../db/repositories.ts";
import type { Task } from "../models/task.model.ts";
import { HttpError } from "../utils/http-error.ts";

/** Tasks the user owns or that were shared with them, with `owner` loaded. */
function accessibleTasks(userId: string) {
  return tasks()
    .createQueryBuilder("task")
    .leftJoinAndSelect("task.owner", "owner")
    .where(
      new Brackets((qb) =>
        qb
          .where("task.ownerId = :userId")
          .orWhere(
            "EXISTS (SELECT 1 FROM task_shares share WHERE share.task_id = task.id AND share.user_id = :userId)",
          ),
      ),
    )
    .setParameter("userId", userId);
}

export function listAccessibleTasks(userId: string): Promise<Task[]> {
  return accessibleTasks(userId).orderBy("task.createdAt", "DESC").getMany();
}

/** Throws 404 when the task does not exist or the user cannot see it. */
export async function getAccessibleTask(taskId: string, userId: string): Promise<Task> {
  const task = await accessibleTasks(userId).andWhere("task.id = :taskId", { taskId }).getOne();
  if (!task) throw new HttpError(404, "Todo not found");
  return task;
}

/** Throws 404 when the user cannot see the task, 403 when they can but do not own it. */
export async function getOwnedTask(taskId: string, userId: string): Promise<Task> {
  const task = await getAccessibleTask(taskId, userId);
  if (task.ownerId !== userId) throw new HttpError(403, "Only the owner can do this");
  return task;
}

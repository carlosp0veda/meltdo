import { EntitySchema } from "typeorm";
import type { Task } from "./task.model.ts";
import type { User } from "./user.model.ts";

/** A task the owner has shared with another user. */
export interface TaskShare {
  taskId: string;
  userId: string;
  task?: Task;
  user?: User;
  createdAt: Date;
}

export const TaskShareModel = new EntitySchema<TaskShare>({
  name: "TaskShare",
  tableName: "task_shares",
  columns: {
    taskId: { name: "task_id", type: "uuid", primary: true },
    userId: { name: "user_id", type: "uuid", primary: true },
    createdAt: { name: "created_at", type: "timestamptz", createDate: true },
  },
  relations: {
    task: {
      type: "many-to-one",
      target: "Task",
      inverseSide: "shares",
      joinColumn: { name: "task_id" },
      onDelete: "CASCADE",
    },
    user: {
      type: "many-to-one",
      target: "User",
      joinColumn: { name: "user_id" },
      onDelete: "CASCADE",
    },
  },
  indices: [{ columns: ["userId"] }],
});

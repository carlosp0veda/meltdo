import { EntitySchema } from "typeorm";
import { TODO_STATUSES, type TodoStatus } from "../../lib/schemas.ts";
import type { TaskShare } from "./task-share.model.ts";
import type { User } from "./user.model.ts";

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TodoStatus;
  ownerId: string;
  owner?: User;
  shares?: TaskShare[];
  createdAt: Date;
  updatedAt: Date;
}

export const TaskModel = new EntitySchema<Task>({
  name: "Task",
  tableName: "tasks",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    title: { type: "varchar", length: 200 },
    description: { type: "text", default: "" },
    status: {
      type: "enum",
      enum: [...TODO_STATUSES],
      enumName: "task_status",
      default: "todo",
    },
    ownerId: { name: "owner_id", type: "uuid" },
    createdAt: { name: "created_at", type: "timestamptz", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamptz", updateDate: true },
  },
  relations: {
    owner: {
      type: "many-to-one",
      target: "User",
      joinColumn: { name: "owner_id" },
      onDelete: "CASCADE",
    },
    shares: {
      type: "one-to-many",
      target: "TaskShare",
      inverseSide: "task",
    },
  },
  indices: [{ columns: ["ownerId"] }],
});

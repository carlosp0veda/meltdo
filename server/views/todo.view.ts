import type { TodoDto } from "../../lib/schemas.ts";
import type { Task } from "../models/task.model.ts";

/** `task.owner` must be loaded. */
export function todoView(task: Task, viewerId: string): TodoDto {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    owner: { id: task.ownerId, name: task.owner?.name ?? "" },
    isOwner: task.ownerId === viewerId,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

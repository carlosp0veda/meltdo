import { QueryFailedError } from "typeorm";
import { SessionModel } from "../models/session.model.ts";
import { TaskShareModel } from "../models/task-share.model.ts";
import { TaskModel } from "../models/task.model.ts";
import { UserModel } from "../models/user.model.ts";
import { dataSource } from "./data-source.ts";

// Functions, not constants: repositories only exist once the data source is initialized.
export const users = () => dataSource.getRepository(UserModel);
export const tasks = () => dataSource.getRepository(TaskModel);
export const taskShares = () => dataSource.getRepository(TaskShareModel);
export const sessions = () => dataSource.getRepository(SessionModel);

function postgresErrorCode(error: unknown): string | undefined {
  if (!(error instanceof QueryFailedError)) return undefined;
  return (error.driverError as { code?: string } | undefined)?.code;
}

/** True when Postgres rejected a write because of a unique or primary key constraint. */
export function isUniqueViolation(error: unknown): boolean {
  return postgresErrorCode(error) === "23505";
}

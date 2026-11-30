import { DataSource } from "typeorm";
import { env, isProduction } from "../config/env.ts";
import { SessionModel } from "../models/session.model.ts";
import { TaskShareModel } from "../models/task-share.model.ts";
import { TaskModel } from "../models/task.model.ts";
import { UserModel } from "../models/user.model.ts";
import { migrations } from "./migrations/index.ts";

// Also used by the TypeORM CLI (see the db:* scripts in package.json).
export const dataSource = new DataSource({
  type: "postgres",
  url: env.DATABASE_URL,
  entities: [UserModel, TaskModel, TaskShareModel, SessionModel],
  migrations,
  migrationsTransactionMode: "each",
  // The schema only changes through migrations.
  synchronize: false,
  // gen_random_uuid() is built into Postgres 13+, so no extension is needed.
  uuidExtension: "pgcrypto",
  installExtensions: false,
  logging: isProduction ? ["error", "migration"] : ["error", "warn", "migration"],
});

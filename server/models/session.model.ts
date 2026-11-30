import { EntitySchema } from "typeorm";
import type { User } from "./user.model.ts";

export interface Session {
  /** SHA-256 of the cookie token, so a leaked table cannot be replayed as cookies. */
  id: string;
  userId: string;
  user?: User;
  createdAt: Date;
  /** Last time the session was used. Sessions expire after SESSION_TTL_DAYS of inactivity. */
  updatedAt: Date;
}

export const SessionModel = new EntitySchema<Session>({
  name: "Session",
  tableName: "sessions",
  columns: {
    id: { type: "varchar", length: 64, primary: true },
    userId: { name: "user_id", type: "uuid" },
    createdAt: { name: "created_at", type: "timestamptz", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamptz", updateDate: true },
  },
  relations: {
    user: {
      type: "many-to-one",
      target: "User",
      joinColumn: { name: "user_id" },
      onDelete: "CASCADE",
    },
  },
  indices: [{ columns: ["userId"] }],
});

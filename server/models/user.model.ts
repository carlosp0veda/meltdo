import { EntitySchema } from "typeorm";

export interface User {
  id: string;
  name: string;
  email: string;
  /** scrypt hash, never the plain password. Not selected unless asked for. */
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

export const UserModel = new EntitySchema<User>({
  name: "User",
  tableName: "users",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    name: { type: "varchar", length: 100 },
    email: { type: "varchar", length: 255, unique: true },
    password: { type: "varchar", length: 255, select: false },
    createdAt: { name: "created_at", type: "timestamptz", createDate: true },
    updatedAt: { name: "updated_at", type: "timestamptz", updateDate: true },
  },
});

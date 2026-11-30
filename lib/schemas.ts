// Shared between the Express API (server/) and the Next.js client (app/, components/).
// Keep this file free of imports other than zod so Node can load it directly.
import { z } from "zod";

export const TODO_STATUSES = ["todo", "in_progress", "done"] as const;
export const todoStatusSchema = z.enum(TODO_STATUSES);
export type TodoStatus = z.infer<typeof todoStatusSchema>;

/** The shared account behind "Probar la demo" on the login page (POST /api/auth/demo). */
export const DEMO_USER_EMAIL = "test@meltstudio.co";

const emailField = z.string().trim().toLowerCase().pipe(z.email().max(255));
const titleField = z.string().trim().min(1, "Title is required").max(200);
const descriptionField = z.string().trim().max(5000);

// ---- Requests ----

export const createUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: emailField,
  password: z.string().min(8, "Use at least 8 characters").max(200),
});
export type CreateUserInput = z.input<typeof createUserSchema>;

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required").max(200),
});
export type LoginInput = z.input<typeof loginSchema>;

export const createTodoSchema = z.object({
  // Clients generate the id so a todo created offline keeps it after syncing,
  // and a retried request does not create a duplicate.
  id: z.uuid().optional(),
  title: titleField,
  description: descriptionField.default(""),
  status: todoStatusSchema.default("todo"),
});
export type CreateTodoInput = z.input<typeof createTodoSchema>;

export const updateTodoSchema = z
  .object({
    title: titleField,
    description: descriptionField,
    status: todoStatusSchema,
  })
  .partial()
  .refine((input) => Object.keys(input).length > 0, "Nothing to update");
export type UpdateTodoInput = z.input<typeof updateTodoSchema>;

export const shareTodoSchema = z.object({
  email: emailField,
});
export type ShareTodoInput = z.input<typeof shareTodoSchema>;

export const idParamSchema = z.uuid();

// ---- Responses ----

export interface UserDto {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface TodoDto {
  id: string;
  title: string;
  description: string;
  status: TodoStatus;
  owner: { id: string; name: string };
  isOwner: boolean;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/auth/demo. The route only exists while the demo login is on. */
export interface DemoLoginDto {
  email: string;
}

export interface ApiErrorBody {
  error: string;
  issues?: { path: string; message: string }[];
}

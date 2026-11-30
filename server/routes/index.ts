import express, { Router } from "express";
import { env } from "../config/env.ts";
import { demoInfo, demoLogin, login, logout, me } from "../controllers/auth.controller.ts";
import {
  createTodo,
  deleteTodo,
  getTodo,
  listTodos,
  shareTodo,
  updateTodo,
} from "../controllers/todos.controller.ts";
import { createUser } from "../controllers/users.controller.ts";
import { connectDatabase, dataSource } from "../db/data-source.ts";
import { authenticate } from "../middleware/authenticate.ts";
import { errorHandler, notFound } from "../middleware/error-handler.ts";

/** Everything under /api. Unknown /api paths get a JSON 404 instead of falling through to Next.js. */
export function createApiRouter(): Router {
  const api = Router();
  api.use(express.json({ limit: "100kb" }));
  api.use(async (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    // A no-op once connected. On failure the error handler answers with a JSON 500.
    await connectDatabase();
    next();
  });

  api.get("/health", async (_req, res) => {
    await dataSource.query("SELECT 1");
    res.json({ status: "ok" });
  });

  api.post("/users", createUser);

  api.post("/auth/login", login);
  api.post("/auth/logout", logout);
  api.get("/auth/me", authenticate, me);
  if (env.DEMO_LOGIN) {
    api.get("/auth/demo", demoInfo);
    api.post("/auth/demo", demoLogin);
  }

  const todos = Router();
  todos.use(authenticate);
  todos.get("/", listTodos);
  todos.post("/", createTodo);
  todos.get("/:id", getTodo);
  todos.patch("/:id", updateTodo);
  todos.delete("/:id", deleteTodo);
  todos.post("/:id/shares", shareTodo);
  api.use("/todos", todos);

  api.use(notFound);
  api.use(errorHandler);
  return api;
}

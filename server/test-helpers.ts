// Fixtures and fakes for server unit tests. Not loaded by the app.
import type { Request, Response } from "express";
import type { Task } from "./models/task.model.ts";
import type { User } from "./models/user.model.ts";

export const USER_ID = "11111111-1111-4111-8111-111111111111";
export const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
export const TASK_ID = "33333333-3333-4333-8333-333333333333";

const CREATED = new Date("2026-01-01T10:00:00.000Z");
const UPDATED = new Date("2026-01-02T10:00:00.000Z");

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: USER_ID,
    name: "Ana Pérez",
    email: "ana@example.com",
    password: "scrypt$salt$hash",
    createdAt: CREATED,
    updatedAt: UPDATED,
    ...overrides,
  };
}

export function makeTask(overrides: Partial<Task> = {}): Task {
  const ownerId = overrides.ownerId ?? USER_ID;
  return {
    id: TASK_ID,
    title: "Write tests",
    description: "",
    status: "todo",
    ownerId,
    owner: makeUser({ id: ownerId }),
    createdAt: CREATED,
    updatedAt: UPDATED,
    ...overrides,
  };
}

/** A request as it looks after `authenticate` ran. */
export function makeRequest(init: { user?: User; body?: unknown; params?: Record<string, string>; cookie?: string } = {}) {
  return {
    user: init.user,
    body: init.body,
    params: init.params ?? {},
    headers: init.cookie ? { cookie: init.cookie } : {},
  } as unknown as Request;
}

interface FakeResponse {
  statusCode: number;
  body: unknown;
  ended: boolean;
  cookies: Record<string, unknown>;
  status: jest.Mock;
  json: jest.Mock;
  end: jest.Mock;
  cookie: jest.Mock;
  clearCookie: jest.Mock;
}

/** Records what a handler sent. Methods chain like Express's. */
export function makeResponse(): FakeResponse & Response {
  const res: FakeResponse = {
    statusCode: 200,
    body: undefined as unknown,
    ended: false,
    cookies: {} as Record<string, unknown>,
    status: jest.fn((code: number) => {
      res.statusCode = code;
      return res;
    }),
    json: jest.fn((body: unknown) => {
      res.body = body;
      return res;
    }),
    end: jest.fn(() => {
      res.ended = true;
      return res;
    }),
    cookie: jest.fn((name: string, value: unknown) => {
      res.cookies[name] = value;
      return res;
    }),
    clearCookie: jest.fn(() => res),
  };
  return res as FakeResponse & Response;
}

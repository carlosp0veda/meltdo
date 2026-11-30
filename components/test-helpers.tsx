// Fixtures and fakes for client tests. Not loaded by the app.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { registerTodoMutations } from "@/components/todos/TodoList.data";
import type { TodoDto, UserDto } from "@/lib/schemas";

export const ME: UserDto = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Ana Pérez",
  email: "ana@example.com",
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T10:00:00.000Z",
};

export function makeTodo(overrides: Partial<TodoDto> = {}): TodoDto {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    title: "Write tests",
    description: "",
    status: "todo",
    owner: { id: ME.id, name: ME.name },
    isOwner: true,
    createdAt: "2026-01-01T10:00:00.000Z",
    updatedAt: "2026-01-01T10:00:00.000Z",
    ...overrides,
  };
}

/** Like the app's client (see app/providers.tsx), minus persistence, retries and garbage collection. */
export function createTestQueryClient(): QueryClient {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  registerTodoMutations(queryClient);
  return queryClient;
}

export function renderWithClient(ui: ReactElement, queryClient = createTestQueryClient()) {
  return { queryClient, ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>) };
}

export interface PendingRequest {
  url: string;
  method: string;
  body: unknown;
  reply: (status: number, body?: unknown) => void;
}

/**
 * Replaces fetch with a queue: each request waits until the test calls `reply`,
 * so tests can look at the app while a request is still in flight.
 */
export function mockFetchQueue(): PendingRequest[] {
  const requests: PendingRequest[] = [];
  globalThis.fetch = jest.fn(
    (url: string | URL | Request, init: RequestInit = {}) =>
      new Promise<Response>((resolve) => {
        requests.push({
          url: String(url),
          method: init.method ?? "GET",
          body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
          reply: (status, body) =>
            resolve({ status, ok: status >= 200 && status < 300, json: async () => body } as Response),
        });
      }),
  );
  return requests;
}

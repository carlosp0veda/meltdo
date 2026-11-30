import type { QueryClient } from "@tanstack/react-query";
import { authKeys } from "@/components/auth/AuthForm.data";
import { apiFetch, type ApiError } from "@/lib/api";
import type { CreateTodoInput, TodoDto, UpdateTodoInput, UserDto } from "@/lib/schemas";

export const todoKeys = {
  all: ["todos"] as const,
  list: () => [...todoKeys.all, "list"] as const,
};

export const todoMutationKeys = {
  create: [...todoKeys.all, "create"] as const,
  update: [...todoKeys.all, "update"] as const,
  remove: [...todoKeys.all, "remove"] as const,
  share: [...todoKeys.all, "share"] as const,
};

export type CreateTodoVariables = CreateTodoInput & { id: string };
export type UpdateTodoVariables = { id: string; changes: UpdateTodoInput };
export type RemoveTodoVariables = { id: string };
export type ShareTodoVariables = { id: string; email: string };

// ---- API ----

export function fetchTodos(): Promise<TodoDto[]> {
  return apiFetch<TodoDto[]>("/api/todos");
}

export function createTodo(input: CreateTodoVariables): Promise<TodoDto> {
  return apiFetch<TodoDto>("/api/todos", { method: "POST", body: JSON.stringify(input) });
}

export function updateTodo({ id, changes }: UpdateTodoVariables): Promise<TodoDto> {
  return apiFetch<TodoDto>(`/api/todos/${id}`, { method: "PATCH", body: JSON.stringify(changes) });
}

export function removeTodo({ id }: RemoveTodoVariables): Promise<void> {
  return apiFetch<void>(`/api/todos/${id}`, { method: "DELETE" });
}

export function shareTodo({ id, email }: ShareTodoVariables): Promise<void> {
  return apiFetch<void>(`/api/todos/${id}/shares`, { method: "POST", body: JSON.stringify({ email }) });
}

// ---- Offline sync ----

/**
 * Registers the todo mutations on the QueryClient instead of inside components.
 * Changes made offline are persisted to localStorage as paused mutations; after a
 * reload only these defaults can run them, because functions are not persisted.
 */
export function registerTodoMutations(queryClient: QueryClient) {
  // One queue for all todo changes, so they reach the server in the order they were made.
  const scope = { id: "todos" };

  const updateList = (update: (todos: TodoDto[]) => TodoDto[]) =>
    queryClient.setQueryData<TodoDto[]>(todoKeys.list(), (todos) => update(todos ?? []));

  const prepare = () => queryClient.cancelQueries({ queryKey: todoKeys.all });

  // Refetch once the last queued change is done, so earlier responses
  // don't overwrite optimistic state for changes still waiting to sync.
  const settle = async () => {
    if (queryClient.isMutating({ mutationKey: todoKeys.all }) === 1) {
      await queryClient.invalidateQueries({ queryKey: todoKeys.all });
    }
  };

  queryClient.setMutationDefaults<TodoDto, ApiError, CreateTodoVariables>(todoMutationKeys.create, {
    mutationFn: createTodo,
    scope,
    onMutate: async (input) => {
      await prepare();
      const me = queryClient.getQueryData<UserDto>(authKeys.me);
      const now = new Date().toISOString();
      const optimistic: TodoDto = {
        id: input.id,
        title: input.title,
        description: input.description ?? "",
        status: input.status ?? "todo",
        owner: { id: me?.id ?? "", name: me?.name ?? "" },
        isOwner: true,
        createdAt: now,
        updatedAt: now,
      };
      updateList((todos) => [optimistic, ...todos.filter((todo) => todo.id !== input.id)]);
    },
    onSettled: settle,
  });

  queryClient.setMutationDefaults<TodoDto, ApiError, UpdateTodoVariables>(todoMutationKeys.update, {
    mutationFn: updateTodo,
    scope,
    onMutate: async ({ id, changes }) => {
      await prepare();
      const now = new Date().toISOString();
      updateList((todos) =>
        todos.map((todo) => (todo.id === id ? { ...todo, ...changes, updatedAt: now } : todo)),
      );
    },
    onSettled: settle,
  });

  queryClient.setMutationDefaults<void, ApiError, RemoveTodoVariables>(todoMutationKeys.remove, {
    mutationFn: removeTodo,
    scope,
    onMutate: async ({ id }) => {
      await prepare();
      updateList((todos) => todos.filter((todo) => todo.id !== id));
    },
    onSettled: settle,
  });

  queryClient.setMutationDefaults<void, ApiError, ShareTodoVariables>(todoMutationKeys.share, {
    mutationFn: shareTodo,
    scope,
    onSettled: settle,
  });
}

import {
  onlineManager,
  useMutation,
  useMutationState,
  useQuery,
} from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import type { ApiError } from "@/lib/api";
import type { TodoDto } from "@/lib/schemas";
import {
  fetchTodos,
  todoKeys,
  todoMutationKeys,
  type CreateTodoVariables,
  type RemoveTodoVariables,
  type ShareTodoVariables,
  type UpdateTodoVariables,
} from "./TodoList.data";

export function useTodos({ enabled }: { enabled: boolean }) {
  return useQuery<TodoDto[], ApiError>({
    queryKey: todoKeys.list(),
    queryFn: fetchTodos,
    enabled,
  });
}

// The mutation functions and optimistic updates live in registerTodoMutations
// (TodoList.data.ts), so these hooks only pick the mutation by key.

export function useCreateTodo() {
  return useMutation<TodoDto, ApiError, CreateTodoVariables>({ mutationKey: todoMutationKeys.create });
}

export function useUpdateTodo() {
  return useMutation<TodoDto, ApiError, UpdateTodoVariables>({ mutationKey: todoMutationKeys.update });
}

export function useRemoveTodo() {
  return useMutation<void, ApiError, RemoveTodoVariables>({ mutationKey: todoMutationKeys.remove });
}

export function useShareTodo() {
  return useMutation<void, ApiError, ShareTodoVariables>({ mutationKey: todoMutationKeys.share });
}

/** Ids of todos with changes that have not reached the server yet. */
export function usePendingTodoIds(): Set<string> {
  const ids = useMutationState({
    filters: { mutationKey: todoKeys.all, status: "pending" },
    select: (mutation) => (mutation.state.variables as { id?: string } | undefined)?.id,
  });
  return new Set(ids.filter((id): id is string => Boolean(id)));
}

const noopSubscribe = () => () => {};

/**
 * False during server render and hydration, true afterwards. The cache is restored from
 * localStorage before the page segment hydrates, so cached data must not be rendered
 * until this is true, or the first client render won't match the server HTML.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
    () => true,
  );
}

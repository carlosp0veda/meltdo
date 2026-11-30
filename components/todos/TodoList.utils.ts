import { TODO_STATUSES, type TodoDto, type TodoStatus } from "@/lib/schemas";

/**
 * Each status takes a color from the Melt Studio logo. Elsewhere: sky = sharing/sync,
 * orange = offline, red = destructive, navy = primary actions.
 */
export const STATUS_META: Record<TodoStatus, { label: string; dot: string }> = {
  todo: { label: "Por hacer", dot: "bg-melt-magenta" },
  in_progress: { label: "En progreso", dot: "bg-melt-sun" },
  done: { label: "Hecho", dot: "bg-melt-teal" },
};

export const STATUS_OPTIONS = TODO_STATUSES.map((value) => ({ value, label: STATUS_META[value].label }));

export function statusLabel(status: TodoStatus): string {
  return STATUS_META[status].label;
}

export function countByStatus(todos: TodoDto[]): Record<TodoStatus, number> {
  const counts: Record<TodoStatus, number> = { todo: 0, in_progress: 0, done: 0 };
  for (const todo of todos) counts[todo.status] += 1;
  return counts;
}

export function summarize(todos: TodoDto[]): string {
  if (todos.length === 0) return "Aún no hay nada aquí";
  const open = todos.filter((todo) => todo.status !== "done").length;
  if (open === 0) return "Todo listo";
  return `${open} ${open === 1 ? "pendiente" : "pendientes"} de ${todos.length}`;
}

// No navy: it disappears against the dark-mode background.
const AVATAR_COLORS = ["bg-melt-sky", "bg-melt-magenta", "bg-melt-orange", "bg-melt-teal", "bg-melt-red"];

/** A stable logo color per person, so avatars stay the same across devices. */
export function avatarColor(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Client-side id, so a todo created offline keeps the same id once synced. */
export function newTodoId(): string {
  return crypto.randomUUID();
}

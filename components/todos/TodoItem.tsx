"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { PencilIcon, TrashIcon, UserPlusIcon } from "@/components/ui/Icons";
import { Input, Textarea } from "@/components/ui/Input";
import { errorMessage } from "@/lib/api";
import { shareTodoSchema, updateTodoSchema, type TodoDto, type TodoStatus } from "@/lib/schemas";
import { Avatar } from "./Avatar";
import { useRemoveTodo, useShareTodo, useUpdateTodo } from "./TodoList.hooks";
import { STATUS_META, STATUS_OPTIONS } from "./TodoList.utils";

type Panel = "none" | "edit" | "share";

export function TodoItem({ todo, pending }: { todo: TodoDto; pending: boolean }) {
  const updateTodo = useUpdateTodo();
  const removeTodo = useRemoveTodo();
  const [panel, setPanel] = useState<Panel>("none");
  const done = todo.status === "done";

  return (
    <li className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <div className="flex items-start gap-3 px-4 py-4">
        <input
          type="checkbox"
          checked={done}
          aria-label={done ? "Marcar como pendiente" : "Marcar como hecha"}
          onChange={() => updateTodo.mutate({ id: todo.id, changes: { status: done ? "todo" : "done" } })}
          className="mt-1 size-[18px] shrink-0 cursor-pointer accent-melt-teal"
        />

        <div className="min-w-0 flex-1">
          <p
            className={`break-words font-display font-medium ${done ? "text-muted line-through decoration-melt-teal decoration-2" : "text-ink-strong"}`}
          >
            {todo.title}
          </p>
          {todo.description && (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">{todo.description}</p>
          )}

          <div className="-mr-2 mt-3 flex flex-wrap items-center gap-2 font-display text-xs">
            <StatusSelect
              value={todo.status}
              onChange={(status) => updateTodo.mutate({ id: todo.id, changes: { status } })}
            />
            {!todo.isOwner && (
              <span className="flex items-center gap-1.5 rounded-full bg-melt-sky/12 py-0.5 pr-2.5 pl-0.5 text-ink">
                <Avatar id={todo.owner.id} name={todo.owner.name} size="sm" />
                Compartida por {todo.owner.name}
              </span>
            )}
            {pending && (
              <span className="flex items-center gap-1.5 rounded-full bg-melt-orange/12 px-2.5 py-1 text-ink">
                <span className="size-1.5 rounded-full bg-melt-orange" aria-hidden />
                Sin sincronizar
              </span>
            )}

            <div className="ml-auto flex items-center gap-0.5">
              <IconAction
                label="Editar"
                active={panel === "edit"}
                onClick={() => setPanel(panel === "edit" ? "none" : "edit")}
              >
                <PencilIcon />
              </IconAction>
              {todo.isOwner && (
                <>
                  <IconAction
                    label="Compartir"
                    active={panel === "share"}
                    onClick={() => setPanel(panel === "share" ? "none" : "share")}
                  >
                    <UserPlusIcon />
                  </IconAction>
                  <IconAction label="Eliminar" danger onClick={() => removeTodo.mutate({ id: todo.id })}>
                    <TrashIcon />
                  </IconAction>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {panel === "edit" && <EditPanel todo={todo} onDone={() => setPanel("none")} />}
      {panel === "share" && <SharePanel todoId={todo.id} />}
      {(updateTodo.error ?? removeTodo.error) && (
        <p role="alert" className="px-4 pb-3 text-xs text-danger">
          {errorMessage(updateTodo.error ?? removeTodo.error)}
        </p>
      )}
    </li>
  );
}

function IconAction({
  label,
  danger,
  active,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant={danger ? "danger" : "ghost"}
      size="icon"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={active ? "bg-canvas text-ink" : ""}
    >
      {children}
    </Button>
  );
}

function StatusSelect({ value, onChange }: { value: TodoStatus; onChange: (status: TodoStatus) => void }) {
  return (
    <span className="relative inline-flex items-center">
      <span className={`pointer-events-none absolute left-2.5 size-2 rounded-full ${STATUS_META[value].dot}`} aria-hidden />
      <select
        value={value}
        aria-label="Estado"
        onChange={(event) => onChange(event.target.value as TodoStatus)}
        className="cursor-pointer appearance-none rounded-full border border-line bg-canvas py-1 pr-7 pl-6 text-ink outline-none hover:border-field focus-visible:ring-4 focus-visible:ring-melt-sky/30"
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 12 12" aria-hidden className="pointer-events-none absolute right-2.5 size-2.5 text-muted">
        <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function PanelShell({
  children,
  onSubmit,
}: {
  children: ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 border-t border-line bg-canvas/60 px-4 py-4">
      {children}
    </form>
  );
}

function EditPanel({ todo, onDone }: { todo: TodoDto; onDone: () => void }) {
  const updateTodo = useUpdateTodo();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = updateTodoSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Tarea no válida");
      return;
    }
    updateTodo.mutate({ id: todo.id, changes: parsed.data });
    onDone();
  }

  return (
    <PanelShell onSubmit={handleSubmit}>
      <Input name="title" defaultValue={todo.title} aria-label="Título" maxLength={200} className="h-10" />
      <Textarea name="description" defaultValue={todo.description} aria-label="Descripción" rows={2} maxLength={5000} />
      {error && <p className="text-xs text-danger">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          Guardar
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </PanelShell>
  );
}

function SharePanel({ todoId }: { todoId: string }) {
  const shareTodo = useShareTodo();
  const [error, setError] = useState<string | null>(null);
  const [sharedWith, setSharedWith] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = shareTodoSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Correo no válido");
      return;
    }
    setError(null);
    setSharedWith(null);
    shareTodo.mutate(
      { id: todoId, email: parsed.data.email },
      {
        onSuccess: () => {
          setSharedWith(parsed.data.email);
          form.reset();
        },
      },
    );
  }

  const message = error ?? (shareTodo.error ? errorMessage(shareTodo.error) : null);

  return (
    <PanelShell onSubmit={handleSubmit}>
      <label className="font-display text-xs font-medium text-ink" htmlFor={`share-${todoId}`}>
        Compartir con alguien del equipo
      </label>
      <div className="flex gap-2">
        <Input
          id={`share-${todoId}`}
          name="email"
          type="email"
          placeholder="nombre@empresa.com"
          className="h-10 min-w-0 flex-1"
        />
        <Button type="submit" size="sm" disabled={shareTodo.isPending} className="h-10">
          {shareTodo.isPaused ? "Esperando conexión…" : "Compartir"}
        </Button>
      </div>
      {message && <p className="text-xs text-danger">{message}</p>}
      {sharedWith && (
        <p className="flex items-center gap-1.5 text-xs text-success">
          <span className="size-1.5 rounded-full bg-melt-teal" aria-hidden />
          Compartida con {sharedWith}
        </p>
      )}
    </PanelShell>
  );
}

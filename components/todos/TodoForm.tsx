"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { PlusIcon } from "@/components/ui/Icons";
import { createTodoSchema } from "@/lib/schemas";
import { useCreateTodo } from "./TodoList.hooks";
import { newTodoId } from "./TodoList.utils";

export function TodoForm() {
  const createTodo = useCreateTodo();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = createTodoSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Tarea no válida");
      return;
    }
    setError(null);
    createTodo.mutate({ ...parsed.data, id: newTodoId() });
    form.reset();
    form.querySelector<HTMLInputElement>("input[name=title]")?.focus();
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-line bg-surface shadow-card transition-shadow focus-within:border-melt-sky focus-within:ring-4 focus-within:ring-melt-sky/15"
    >
      <div className="flex flex-col gap-1 px-4 pt-4">
        <input
          name="title"
          placeholder="¿Qué hay que hacer?"
          aria-label="Título"
          maxLength={200}
          className="w-full bg-transparent font-display text-lg text-ink-strong outline-none placeholder:text-muted/70"
        />
        <textarea
          name="description"
          placeholder="Agrega notas (opcional)"
          aria-label="Descripción"
          rows={1}
          maxLength={5000}
          className="w-full resize-none bg-transparent text-sm text-ink outline-none placeholder:text-muted/70"
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className={`text-xs ${error ? "text-danger" : "text-muted"}`} role={error ? "alert" : undefined}>
          {error ?? "Se guarda primero en este dispositivo y luego se sincroniza."}
        </p>
        <Button type="submit" size="sm" className="h-9 px-4">
          <PlusIcon className="size-3.5" /> Agregar tarea
        </Button>
      </div>
    </form>
  );
}

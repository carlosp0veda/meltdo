"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useLogout, useMe } from "@/components/auth/AuthForm.hooks";
import { BrandMark } from "@/components/brand/BrandMark";
import { BrandStripe } from "@/components/brand/BrandStripe";
import { Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/Button";
import { errorMessage, isUnauthorized } from "@/lib/api";
import { TODO_STATUSES } from "@/lib/schemas";
import { Avatar } from "./Avatar";
import { TodoForm } from "./TodoForm";
import { TodoItem } from "./TodoItem";
import { useHydrated, useIsOnline, usePendingTodoIds, useTodos } from "./TodoList.hooks";
import { countByStatus, firstName, STATUS_META, summarize } from "./TodoList.utils";

export function TodoList() {
  const router = useRouter();
  const hydrated = useHydrated();
  const me = useMe();
  const todos = useTodos({ enabled: Boolean(me.data) });
  const logout = useLogout();
  const online = useIsOnline();
  const pendingIds = usePendingTodoIds();

  const signedOut = isUnauthorized(me.error) || isUnauthorized(todos.error);
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  if (!hydrated || !me.data) {
    let message = "Cargando…";
    if (hydrated && me.isPaused) message = "Estás sin conexión. Conéctate una vez para iniciar sesión.";
    else if (hydrated && me.error && !signedOut) message = errorMessage(me.error);
    return (
      <>
        <TopBar />
        <Shell>
          <p className="text-sm text-muted">{message}</p>
        </Shell>
      </>
    );
  }

  const list = todos.data ?? [];
  const counts = countByStatus(list);

  return (
    <>
      <TopBar>
        <SyncStatus online={online} pending={pendingIds.size} />
        <span className="hidden items-center gap-2 sm:flex">
          <Avatar id={me.data.id} name={me.data.name} />
          <span className="font-display text-sm text-ink">{me.data.name}</span>
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => logout.mutate()}
          disabled={!online || logout.isPending}
          title={online ? undefined : "Conéctate para cerrar sesión"}
        >
          Cerrar sesión
        </Button>
      </TopBar>

      <Shell>
        <header>
          <p className="font-display text-sm font-medium text-muted">Hola, {firstName(me.data.name)}</p>
          <h1 className="mt-1 font-display text-4xl font-bold uppercase tracking-tight text-ink-strong sm:text-5xl">
            Tus tareas
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-display text-sm text-muted">
            <span className="text-ink">{todos.data ? summarize(list) : "Cargando…"}</span>
            {todos.data &&
              TODO_STATUSES.map((status) => (
                <span key={status} className="flex items-center gap-1.5">
                  <span className={`size-2 rounded-full ${STATUS_META[status].dot}`} aria-hidden />
                  {STATUS_META[status].label} <span className="text-ink">{counts[status]}</span>
                </span>
              ))}
          </div>
        </header>

        <TodoForm />

        {todos.error && !signedOut && (
          <p role="alert" className="text-sm text-danger">
            {errorMessage(todos.error)}
          </p>
        )}

        {todos.data && list.length === 0 && <EmptyState />}

        {list.length > 0 && (
          <ul className="flex flex-col gap-3">
            {list.map((todo) => (
              <TodoItem key={todo.id} todo={todo} pending={pendingIds.has(todo.id)} />
            ))}
          </ul>
        )}
      </Shell>
    </>
  );
}

function TopBar({ children }: { children?: ReactNode }) {
  return (
    <div className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
      <BrandStripe className="h-1" />
      <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-4 px-4">
        <Wordmark />
        <div className="flex items-center gap-3">{children}</div>
      </div>
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:py-14">{children}</main>;
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-field px-6 py-14 text-center">
      <BrandMark className="size-12" />
      <p className="font-display font-semibold text-ink-strong">Aún no hay nada aquí</p>
      <p className="max-w-xs text-sm text-muted">Agrega tu primera tarea arriba. Aparecerá en todos tus dispositivos.</p>
    </div>
  );
}

function SyncStatus({ online, pending }: { online: boolean; pending: number }) {
  let label = "Sincronizado";
  let dot = "bg-melt-teal";
  if (!online) {
    label = pending > 0 ? `Sin conexión · ${pending} en espera` : "Sin conexión";
    dot = "bg-melt-orange";
  } else if (pending > 0) {
    label = "Sincronizando…";
    dot = "bg-melt-sky animate-pulse";
  }
  return (
    <span
      role="status"
      className="flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 font-display text-xs text-muted"
    >
      <span className={`size-2 rounded-full ${dot}`} aria-hidden />
      {label}
    </span>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { BrandMark } from "@/components/brand/BrandMark";
import { BrandStripe } from "@/components/brand/BrandStripe";
import { Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { errorMessage } from "@/lib/api";
import { createUserSchema, loginSchema } from "@/lib/schemas";
import { useLogin, useMe, useRegister } from "./AuthForm.hooks";
import { fieldErrorsFromApi, fieldErrorsFromZod, type FieldErrors } from "./AuthForm.utils";

type Mode = "login" | "register";

const COPY: Record<
  Mode,
  { title: string; intro: string; submit: string; switchText: string; switchHref: string; switchLink: string }
> = {
  login: {
    title: "Hola de nuevo",
    intro: "Inicia sesión para seguir donde lo dejó tu equipo.",
    submit: "Iniciar sesión",
    switchText: "¿Aún no tienes cuenta?",
    switchHref: "/register",
    switchLink: "Crea una",
  },
  register: {
    title: "Crea tu cuenta",
    intro: "Regístrate para planear y compartir tareas con tu equipo.",
    submit: "Crear cuenta",
    switchText: "¿Ya tienes cuenta?",
    switchHref: "/login",
    switchLink: "Inicia sesión",
  },
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const me = useMe();
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const mutation = mode === "login" ? loginMutation : registerMutation;
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const copy = COPY[mode];

  // Already signed in: go straight to the todos.
  useEffect(() => {
    if (me.data) router.replace("/");
  }, [me.data, router]);

  const fieldErrors = { ...fieldErrorsFromApi(mutation.error), ...clientErrors };
  const formError =
    mutation.error && Object.keys(fieldErrorsFromApi(mutation.error)).length === 0
      ? errorMessage(mutation.error)
      : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));

    if (mode === "login") {
      const parsed = loginSchema.safeParse(values);
      if (!parsed.success) return setClientErrors(fieldErrorsFromZod(parsed.error));
      setClientErrors({});
      loginMutation.mutate(parsed.data);
    } else {
      const parsed = createUserSchema.safeParse(values);
      if (!parsed.success) return setClientErrors(fieldErrorsFromZod(parsed.error));
      setClientErrors({});
      registerMutation.mutate(parsed.data);
    }
  }

  return (
    <main className="flex flex-1">
      <BrandPanel />

      <section className="flex flex-1 flex-col">
        <BrandStripe className="h-1 lg:hidden" />
        <div className="flex flex-1 items-center justify-center px-6 py-16">
          <div className="w-full max-w-sm">
            <Wordmark className="mb-12 lg:hidden" />

            <h1 className="font-display text-3xl font-bold tracking-tight text-ink-strong">{copy.title}</h1>
            <p className="mt-2 text-muted">{copy.intro}</p>

            <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-5">
              {mode === "register" && (
                <Field label="Nombre" name="name" autoComplete="name" error={fieldErrors.name} />
              )}
              <Field
                label={mode === "register" ? "Correo de trabajo" : "Correo electrónico"}
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nombre@empresa.com"
                error={fieldErrors.email}
              />
              <Field
                label="Contraseña"
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                error={fieldErrors.password}
              />

              {formError && <Alert>{formError}</Alert>}

              <Button type="submit" disabled={mutation.isPending} className="mt-1 w-full">
                {mutation.isPending ? "Un momento…" : copy.submit}
              </Button>
            </form>

            <p className="mt-8 text-sm text-muted">
              {copy.switchText}{" "}
              <Link
                href={copy.switchHref}
                className="font-display font-medium text-ink-strong underline decoration-melt-sky decoration-2 underline-offset-4 hover:decoration-melt-magenta"
              >
                {copy.switchLink}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

function Alert({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-2 rounded-lg border border-melt-red/25 bg-melt-red/8 px-3.5 py-2.5 text-sm text-danger"
    >
      <span className="size-1.5 shrink-0 rounded-full bg-melt-red" aria-hidden />
      {children}
    </p>
  );
}

function BrandPanel() {
  return (
    <section className="relative hidden w-[46%] flex-col justify-between overflow-hidden border-r border-line bg-surface lg:flex">
      <BrandStripe className="h-1" />
      <div className="px-14 pt-12">
        <Wordmark />
      </div>

      <div className="relative z-10 px-14">
        <p className="font-display text-sm font-medium text-muted">Tareas compartidas para equipos</p>
        <h2 className="mt-4 font-display text-5xl font-bold uppercase leading-[1.05] tracking-tight text-ink-strong xl:text-6xl">
          Planea en equipo,
        </h2>
        <p className="font-display text-5xl font-bold leading-[1.05] tracking-tight text-melt-sky xl:text-6xl">
          siempre en sincronía.
        </p>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
          Una sola lista para todo el equipo, en todos tus dispositivos. Sigue funcionando sin conexión y se pone
          al día cuando vuelves.
        </p>
      </div>

      <div className="px-14 pb-12">
        <ul className="flex flex-wrap gap-2 font-display text-xs font-medium text-ink">
          <FeaturePill color="bg-melt-sky">Se sincroniza entre dispositivos</FeaturePill>
          <FeaturePill color="bg-melt-magenta">Comparte con tu equipo</FeaturePill>
          <FeaturePill color="bg-melt-orange">Funciona sin conexión</FeaturePill>
        </ul>
      </div>

      <BrandMark className="pointer-events-none absolute -right-24 -bottom-20 size-[26rem] opacity-[0.07]" />
    </section>
  );
}

function FeaturePill({ color, children }: { color: string; children: string }) {
  return (
    <li className="flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5">
      <span className={`size-2 rounded-full ${color}`} aria-hidden />
      {children}
    </li>
  );
}

function Field({
  label,
  error,
  hint,
  name,
  ...input
}: { label: string; error?: string; hint?: string; name: string } & InputHTMLAttributes<HTMLInputElement>) {
  const messageId = `${name}-message`;
  const message = error ?? hint;
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-display text-sm font-medium text-ink">{label}</span>
      <Input
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        {...input}
      />
      {message && (
        <span id={messageId} className={`text-xs ${error ? "text-danger" : "text-muted"}`}>
          {message}
        </span>
      )}
    </label>
  );
}

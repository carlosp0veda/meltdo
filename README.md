# Todos

A todo app for teams: tasks sync between devices and the cloud, can be shared with other users, and keep working offline. Built to the spec in [`CONVENTIONS.md`](CONVENTIONS.md).

- **Frontend:** Next.js (App Router), Tailwind, TanStack Query, Zod
- **Backend:** Express (MVC, REST, session auth), TypeORM
- **Database:** Postgres 18 in Docker Compose (`melt-test-db`)

Express and Next.js run in one Node process on **port 3000**: Express serves `/api/*` and passes every other request to Next.js (a Next.js custom server). On Vercel, where the custom server doesn't run, the same Express app serves `/api/*` from a Next.js API route (see [Deploying to Vercel](#deploying-to-vercel)).

## Getting started

Requires Node 24+ (it runs the server's TypeScript directly) and Docker.

```bash
npm install
cp .env.example .env    # change POSTGRES_PORT if 5432 is taken
npm run db:up           # start melt-test-db and wait until it's healthy
npm run dev             # http://localhost:3000 (migrations run on startup)
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server. Restarts on changes in `server/` or `lib/`; Next.js hot-reloads the rest. |
| `npm run build` / `npm start` | Production build and server. `start` requires `DATABASE_URL`. |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc --noEmit`. |
| `npm test` / `npm run test:watch` / `npm run test:coverage` | Jest unit tests (no database needed). `server/` and `lib/` tests run in Node, `components/` tests in jsdom. Tests sit next to the module as `*.test.ts(x)`. |
| `npm run icons` | Regenerate `app/favicon.ico` and `app/apple-icon.png` from `app/icon.svg`. |
| `npm run db:up` / `npm run db:down` | Start / stop the Postgres container. |
| `npm run db:migrate` / `npm run db:migrate:revert` | Run / revert migrations by hand. |
| `npm run db:migration:generate -- server/db/migrations/<Name>` | Generate a migration from model changes (see below). |

## Layout

```
server/                 Express API (runs as native TypeScript, no build step)
  index.ts              entry: DB + migrations, Express app, Next.js handler
  app.ts                the Express app (/api), shared by index.ts and pages/api
  config/env.ts         Zod-validated environment
  db/                   data source, repositories, migrations
  models/               TypeORM entity schemas (User, Task, TaskShare, Session)
  views/                entity → JSON response mapping
  controllers/          request handlers
  services/             passwords, sessions, task access rules
  middleware/           authenticate, error handler
  routes/index.ts       all /api routes
lib/
  schemas.ts            Zod request schemas and response types, shared by client and server
  api.ts                fetch wrapper used by the client
app/                    Next.js routes: / (todos), /login, /register; providers.tsx
pages/api/[[...path]].ts  runs the Express app on hosts without the custom server (Vercel)
components/<feature>/   Component.tsx, Component.data.ts, Component.hooks.ts, Component.utils.ts
public/sw.js            service worker that caches the app shell (production only)
```

## API

All bodies are JSON. Errors are `{ "error": string, "issues"?: [{ path, message }] }`.

| Method | Path | |
| --- | --- | --- |
| `POST` | `/api/users` | Create user `{ name, email, password }` and sign in |
| `POST` | `/api/auth/login` | Sign in `{ email, password }` |
| `POST` | `/api/auth/logout` | Sign out |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/auth/demo` | `{ email }` of the demo account, or 404 when the demo login is off |
| `POST` | `/api/auth/demo` | Sign in as the demo account (404 when the demo login is off) |
| `GET` | `/api/todos` | Your todos plus todos shared with you |
| `POST` | `/api/todos` | Create `{ id?, title, description?, status? }` |
| `GET` | `/api/todos/:id` | Get one |
| `PATCH` | `/api/todos/:id` | Update `{ title?, description?, status? }` (owner or shared user) |
| `DELETE` | `/api/todos/:id` | Delete (owner only) |
| `POST` | `/api/todos/:id/shares` | Share with `{ email }` (owner only) |
| `GET` | `/api/health` | Health check, including the database |

`status` is `todo`, `in_progress` or `done`.

## How it works

**Sessions.** Signing in creates a row in `sessions` and sets an HTTP-only `sid` cookie (`SameSite=Lax`, `Secure` in production). The table stores the SHA-256 of the token, not the token itself. A session expires after `SESSION_TTL_DAYS` (30 by default) without use. Passwords are hashed with scrypt from `node:crypto`.

**Demo login.** The login page has a "Probar la demo" button that signs in as `test@meltstudio.co` (`DEMO_USER_EMAIL` in `lib/schemas.ts`) without a password. The account is created on first use with a random password nobody knows, so `POST /api/auth/demo` is the only way in. If someone already registered that email, their account is used as it is. Everyone who uses the demo shares the account and its todos. It's on by default outside production. In production it's off unless `DEMO_LOGIN=true`, and while it's off both `/api/auth/demo` routes return 404 and the button is hidden.

**Offline and sync.** TanStack Query persists its cache to `localStorage`. While offline, changes are applied to the screen immediately and queued as paused mutations, which also survive a reload. When the connection returns they are sent in order, then the list refetches. New todos get their id on the client, so a replayed create returns the existing todo instead of making a duplicate. Conflicts are last write wins. In production, `public/sw.js` caches the pages and static assets so the app opens without a connection.

**Sharing.** The owner shares a todo by email. People it is shared with can see and edit it; only the owner can delete or share it.

## Design

The UI follows the Melt Studio brand. Tokens are in `app/globals.css`:

- **Logo colors** (`melt-sky`, `melt-sun`, `melt-navy`, `melt-magenta`, `melt-red`, `melt-orange`, `melt-teal`), each with one job: magenta = to do, sun = in progress, teal = done, sky = sharing and sync, orange = offline, red = destructive, navy = primary buttons.
- **Neutrals** (`canvas`, `surface`, `ink`, `muted`, `line`, `field`, `primary`, `danger`, `success`), with light and dark values.
- **Type:** Lexend (`font-display`) for headings and UI labels, Poppins (`font-sans`) for text.

Shared pieces are in `components/brand/` (wordmark, check mark, color stripe) and `components/ui/` (Button, Input, icons).

## Migrations

Migrations run automatically when the server starts (on Vercel, on the first API request of each new function instance). To change the schema:

1. Edit a model in `server/models/`.
2. `npm run db:migration:generate -- server/db/migrations/<Name>`
3. In the generated file, change `import { MigrationInterface, QueryRunner }` to `import type { … }`. Node strips types at runtime, so type-only imports need the `type` keyword.
4. Add the class to `server/db/migrations/index.ts`.

## Deploying to Vercel

Vercel runs only the `next build` output, so `server/index.ts` never starts there. `pages/api/[[...path]].ts` runs the same Express app (`server/app.ts`) as a serverless function instead. It connects to the database and runs pending migrations on its first request.

In the Vercel project's environment variables, set:

- `DATABASE_URL`: a hosted Postgres, such as Neon from the Vercel Marketplace. Use its pooled connection string. Without it every `/api` request fails with a 500, and the function logs say `Invalid environment variables: {"DATABASE_URL":["Required in production"]}`.
- `DEMO_LOGIN=true`: only if the "Probar la demo" button should work in production.

Then redeploy, because environment variable changes only apply to new deployments.

## Writing server code

Node runs `server/` and `lib/schemas.ts` directly, without a build step, so:

- Relative imports need the `.ts` extension (`./foo.ts`), and the `@/` alias doesn't work there.
- Use `import type` for types. `tsconfig.json` enables `verbatimModuleSyntax` and `erasableSyntaxOnly`, which catch this and other syntax Node can't strip, such as enums and parameter properties.
- Models use TypeORM `EntitySchema` instead of decorators.

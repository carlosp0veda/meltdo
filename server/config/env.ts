import { z } from "zod";

// The melt-test-db container from docker-compose.yml.
const DEV_DATABASE_URL = `postgres://postgres:postgres@localhost:${process.env.POSTGRES_PORT ?? 5432}/melt_test`;

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  HOST: z.string().min(1).default("localhost"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string({ error: "Required in production" }).min(1),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(30),
});

const nodeEnv = process.env.NODE_ENV ?? "development";

const parsed = envSchema.safeParse({
  ...process.env,
  // Outside production, fall back to the docker-compose database (melt-test-db).
  DATABASE_URL:
    process.env.DATABASE_URL ?? (nodeEnv === "production" ? undefined : DEV_DATABASE_URL),
});

// Throw rather than exit: in a serverless function, process.exit() hides the reason.
if (!parsed.success) {
  const fieldErrors = JSON.stringify(z.flattenError(parsed.error).fieldErrors);
  throw new Error(`Invalid environment variables: ${fieldErrors}`);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";

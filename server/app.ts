import express, { type Express } from "express";
import { createApiRouter } from "./routes/index.ts";

/**
 * The Express app that serves /api. Two entry points run it:
 * - server/index.ts, the custom server for `npm run dev` and `npm start`;
 * - pages/api/[[...path]].ts, for hosts that only run `next build` output, such as Vercel.
 */
export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use("/api", createApiRouter());
  return app;
}

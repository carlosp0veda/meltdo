// One process, one port: Express serves /api and hands every other request to Next.js.
// Run with `npm run dev` or `npm start` (Node runs this TypeScript file directly).
import { createServer } from "node:http";
import express from "express";
import next from "next";
import { env, isProduction } from "./config/env.ts";
import { dataSource } from "./db/data-source.ts";
import { createApiRouter } from "./routes/index.ts";

const app = express();
app.disable("x-powered-by");
const server = createServer(app);

const nextApp = next({ dev: !isProduction, hostname: env.HOST, port: env.PORT, httpServer: server });
const handleNext = nextApp.getRequestHandler();

await dataSource.initialize();
await dataSource.runMigrations();
await nextApp.prepare();

app.use("/api", createApiRouter());
app.use((req, res) => handleNext(req, res));

server.listen(env.PORT, env.HOST, () => {
  console.log(`> Ready on http://${env.HOST}:${env.PORT} (${env.NODE_ENV})`);
});

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`> ${signal} received, shutting down`);
  server.close();
  server.closeAllConnections();
  await nextApp.close();
  await dataSource.destroy();
  process.exit(0);
}
process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

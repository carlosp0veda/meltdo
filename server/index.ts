// One process, one port: Express serves /api and hands every other request to Next.js.
// Run with `npm run dev` or `npm start` (Node runs this TypeScript file directly).
// On Vercel this file doesn't run: pages/api/[[...path]].ts serves the same Express app there.
import { createServer } from "node:http";
import next from "next";
import { createApp } from "./app.ts";
import { env, isProduction } from "./config/env.ts";
import { connectDatabase, dataSource } from "./db/data-source.ts";

const app = createApp();
const server = createServer(app);

const nextApp = next({ dev: !isProduction, hostname: env.HOST, port: env.PORT, httpServer: server });
const handleNext = nextApp.getRequestHandler();

// Connect up front so a bad DATABASE_URL or a failing migration stops the server at startup.
await connectDatabase();
await nextApp.prepare();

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

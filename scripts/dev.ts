// Dev runner: starts the custom server and restarts it when backend code changes.
// Next.js hot-reloads app/ and components/ by itself, so only server/ and lib/ are watched.
// (`node --watch-path` is not used because it also restarts on Next's writes to .next/.)
import { spawn, type ChildProcess } from "node:child_process";
import { watch } from "node:fs";
import path from "node:path";

const WATCHED_DIRS = ["server", "lib"];
const SERVER_ARGS = ["--env-file-if-exists=.env", "server/index.ts"];

let child: ChildProcess | undefined;
let restartTimer: NodeJS.Timeout | undefined;
let stopping = false;

function start() {
  child = spawn(process.execPath, SERVER_ARGS, { stdio: "inherit" });
}

function restart(changed: string) {
  console.log(`\n> ${changed} changed, restarting server`);
  if (!child || child.exitCode !== null || child.signalCode !== null) {
    start();
    return;
  }
  child.once("exit", start);
  child.kill("SIGTERM");
}

for (const dir of WATCHED_DIRS) {
  watch(dir, { recursive: true }, (_event, filename) => {
    // Tests don't run in the server, so editing them shouldn't restart it.
    if (stopping || !filename || !/\.tsx?$/.test(filename) || /(\.test|test-helpers)\.tsx?$/.test(filename)) return;
    clearTimeout(restartTimer);
    restartTimer = setTimeout(() => restart(path.join(dir, filename)), 150);
  });
}

function stop() {
  if (stopping) return;
  stopping = true;
  if (!child || child.exitCode !== null || child.signalCode !== null) process.exit(0);
  child.once("exit", () => process.exit(0));
  child.kill("SIGTERM");
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

start();

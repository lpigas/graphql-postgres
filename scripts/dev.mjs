import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const useProcessGroups = process.platform !== "win32";
const build = spawnSync("npm", ["run", "build:frontend"], {
  shell: process.platform === "win32",
  cwd: root,
  stdio: "inherit",
});
if (build.error) console.error(build.error.message);
if (build.status !== 0) process.exit(build.status ?? 1);

const children = [];
let stopping = false;

function stop(exitCode, signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;

  for (const child of children) {
    if (child.pid === undefined) continue;
    try {
      if (useProcessGroups) {
        // Stop npm, tsx watch, and the backend process together.
        process.kill(-child.pid, signal);
      } else if (child.exitCode === null && child.signalCode === null) {
        child.kill(signal);
      }
    } catch (error) {
      if (error.code === "ESRCH") continue;
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}

function start(name, command, args) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: "inherit",
    detached: useProcessGroups,
    shell: process.platform === "win32" && command === "npm",
  });
  children.push(child);

  child.once("error", (error) => {
    console.error(`[${name}] ${error.message}`);
    stop(1);
  });
  child.once("exit", (code, signal) => {
    if (stopping) return;
    console.error(`[${name}] Process stopped (${signal ?? code}).`);
    stop(code ?? 1);
  });
}

process.on("SIGINT", () => stop(130, "SIGINT"));
process.on("SIGTERM", () => stop(143));

start("backend", "npm", ["--prefix", "backend", "run", "dev"]);
start("frontend", process.execPath, ["frontend/server.mjs"]);
start("frontend bundler", "npm", ["--prefix", "frontend", "run", "watch"]);

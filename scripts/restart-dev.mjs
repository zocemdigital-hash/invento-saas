import { execSync, spawn } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import net from "node:net";

const port = Number(process.env.PORT ?? 3003);
const cwd = process.cwd();
const nextDir = join(cwd, ".next");

function isPortOpen(p) {
  return new Promise((resolve) => {
    const socket = net.connect({ port: p, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.end();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
    socket.setTimeout(500, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function killPort(p) {
  try {
    const pids = execSync(`lsof -ti:${p}`, { encoding: "utf8" })
      .trim()
      .split("\n")
      .filter(Boolean);
    for (const pid of pids) {
      try {
        process.kill(Number(pid), "SIGKILL");
      } catch {
        // ignore
      }
    }
  } catch {
    // no process on port
  }
}

async function waitForServer(p, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    if (await isPortOpen(p)) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

killPort(port);
if (existsSync(nextDir)) {
  rmSync(nextDir, { recursive: true, force: true });
}

console.log(`[restart-dev] Starting clean dev server on http://localhost:${port}`);

const child = spawn("npx", ["next", "dev", "--turbopack", "-p", String(port)], {
  cwd,
  stdio: "inherit",
  env: process.env,
});

const ready = await waitForServer(port);
if (!ready) {
  console.error("[restart-dev] Server did not start in time.");
  child.kill("SIGTERM");
  process.exit(1);
}

console.log(`[restart-dev] Server ready at http://localhost:${port}`);

child.on("exit", (code) => process.exit(code ?? 0));

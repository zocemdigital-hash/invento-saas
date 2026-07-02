import { existsSync } from "node:fs";
import { join } from "node:path";
import net from "node:net";

const ports = [3000, 3003];
const nextDir = join(process.cwd(), ".next");

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" });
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

async function main() {
  if (!existsSync(nextDir)) {
    return;
  }

  for (const port of ports) {
    if (await isPortOpen(port)) {
      console.warn(
        `[dev] Warning: port ${port} is in use. If pages return 500, stop the dev server and run: npm run dev:clean:3003`,
      );
      return;
    }
  }
}

await main();

#!/usr/bin/env node
/**
 * Synchronizes Prisma schema → database → generated client.
 * Usage: npm run db:sync
 */
import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function loadDirectUrl() {
  if (process.env.DIRECT_URL) return process.env.DIRECT_URL;

  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) {
    throw new Error("DIRECT_URL is not set and .env was not found.");
  }

  const match = readFileSync(envPath, "utf8").match(/^DIRECT_URL=(.+)$/m);
  if (!match) {
    throw new Error("DIRECT_URL is not set in environment or .env file.");
  }

  return match[1].trim().replace(/^["']|["']$/g, "");
}

function run(cmd, env = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
}

try {
  const directUrl = loadDirectUrl();

  run("npx prisma validate");
  run("npx prisma migrate deploy", { DATABASE_URL: directUrl });
  run("npx prisma generate");
  run("npx tsx scripts/verify-prisma-health.ts", { DATABASE_URL: directUrl });
  run("npx tsx scripts/verify-page-queries.ts", { DATABASE_URL: directUrl });

  console.log("\nPrisma sync completed successfully.");
} catch (error) {
  console.error("\nPrisma sync failed.");
  if (error instanceof Error) {
    console.error(error.message);
  }
  process.exit(1);
}

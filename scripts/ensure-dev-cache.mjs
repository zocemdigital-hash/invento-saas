import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const nextDir = join(process.cwd(), ".next");

if (!existsSync(nextDir)) {
  process.exit(0);
}

// Production builds write BUILD_ID; mixing them with `next dev --turbopack` causes ENOENT 500s.
const hasProductionBuild = existsSync(join(nextDir, "BUILD_ID"));

// Corrupted dev cache: server output exists but Turbopack dev manifests are missing.
const hasServerOutput = existsSync(join(nextDir, "server"));
const hasDevAppManifest = existsSync(
  join(nextDir, "server/app/page/app-build-manifest.json"),
);
const isCorruptedDevCache = hasServerOutput && !hasProductionBuild && !hasDevAppManifest;

if (hasProductionBuild || isCorruptedDevCache) {
  const reason = hasProductionBuild
    ? "production build detected"
    : "corrupted dev cache detected";
  console.warn(
    `[dev] Removing stale .next cache (${reason}). Use npm run dev:clean if issues persist.`,
  );
  rmSync(nextDir, { recursive: true, force: true });
}

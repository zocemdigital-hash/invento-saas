import { existsSync } from "node:fs";
import { join } from "node:path";

const nextDir = join(process.cwd(), ".next");
const buildId = join(nextDir, "BUILD_ID");

console.log("Invento dev doctor\n");

if (existsSync(buildId)) {
  console.log("❌ .next contains a production BUILD_ID.");
  console.log("   Fix: npm run dev:clean:3003\n");
} else if (!existsSync(nextDir)) {
  console.log("ℹ️  No .next cache yet — start dev with: npm run dev:3003\n");
} else {
  console.log("✅ .next looks like a dev cache.\n");
}

console.log("If the browser shows Internal Server Error:");
console.log("1. Stop the running dev terminal (Ctrl+C)");
console.log("2. Run: npm run dev:clean:3003");
console.log("3. Open: http://localhost:3003");
console.log("");
console.log("Note: npm run build now writes to .next-build and will not break dev.");

/**
 * Verifies Prisma Client delegates and database connectivity.
 * Usage: npx tsx scripts/verify-prisma-health.ts
 */
import { prisma } from "../lib/prisma";
import { assertPrismaDelegates, PRISMA_DELEGATES } from "../lib/prisma/delegates";

async function main() {
  assertPrismaDelegates(prisma);

  await prisma.$connect();

  const checks: Array<{ label: string; run: () => Promise<number> }> = [
    { label: "organizations", run: () => prisma.organization.count() },
    { label: "user_profiles", run: () => prisma.userProfile.count() },
    { label: "units", run: () => prisma.unit.count() },
    { label: "tax_rates", run: () => prisma.taxRate.count() },
    { label: "products", run: () => prisma.product.count() },
    { label: "storage_locations", run: () => prisma.storageLocation.count() },
    { label: "suppliers", run: () => prisma.supplier.count() },
    {
      label: "inventory_transactions",
      run: () => prisma.inventoryTransaction.count(),
    },
  ];

  console.log(`Delegates OK (${PRISMA_DELEGATES.length} models)`);

  for (const check of checks) {
    const count = await check.run();
    console.log(`  ${check.label}: ${count} rows`);
  }

  console.log("\nPrisma health check passed.");
}

main()
  .catch((error) => {
    console.error("Prisma health check failed:");
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

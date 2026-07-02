/**
 * Smoke-test Prisma queries used by key pages (no auth required).
 * Usage: npx tsx scripts/verify-page-queries.ts
 */
import { prisma } from "../lib/prisma";
import { getDashboardKpis, getFilterOptions, parseDashboardFilters } from "../services/dashboard.service";
import { listCategories } from "../services/categories.service";
import { listTaxRates } from "../services/tax-rates.service";
import { listUnits } from "../services/units.service";
import { listWarehouses } from "../services/warehouses.service";
import { getOrganizationSettings } from "../services/organization.service";
import { getProducts } from "../services/products.service";
import {
  getGoodsReceipts,
  getGoodsReceiptFormOptions,
} from "../services/goods-receipts.service";
import { getInventoryLedger } from "../services/inventory-ledger.service";

async function main() {
  const org = await prisma.organization.findFirst({
    select: { id: true, name: true },
  });

  if (!org) {
    throw new Error("No organization in database — run seed first.");
  }

  const orgId = org.id;

  console.log(`Organization: ${org.name} (${orgId})\n`);

  const checks: Array<{ page: string; run: () => Promise<unknown> }> = [
    {
      page: "Dashboard",
      run: () => getDashboardKpis(orgId, parseDashboardFilters({})),
    },
    {
      page: "Settings (org)",
      run: () => getOrganizationSettings(orgId),
    },
    {
      page: "Settings (units)",
      run: () => listUnits(orgId),
    },
    {
      page: "Settings (tax rates)",
      run: () => listTaxRates(orgId),
    },
    {
      page: "Settings (warehouses)",
      run: () => listWarehouses(orgId),
    },
    {
      page: "Settings (categories)",
      run: () => listCategories(orgId),
    },
    {
      page: "Products",
      run: () =>
        getProducts({ organizationId: orgId, page: 1, pageSize: 10, sort: "name", order: "asc" }),
    },
    {
      page: "Goods Receipt (list)",
      run: () =>
        getGoodsReceipts({ organizationId: orgId, page: 1, pageSize: 10, sort: "createdAt", order: "desc" }),
    },
    {
      page: "Goods Receipt (form)",
      run: () => getGoodsReceiptFormOptions(orgId),
    },
    {
      page: "Inventory (transactions)",
      run: () =>
        getInventoryLedger({
          organizationId: orgId,
          page: 1,
          pageSize: 10,
          sort: "createdAt",
          order: "desc",
        }),
    },
    {
      page: "Dashboard (filters)",
      run: () => getFilterOptions(orgId),
    },
    {
      page: "Auth (user profile)",
      run: () => prisma.userProfile.findFirst({ where: { organizationId: orgId } }),
    },
  ];

  let passed = 0;

  for (const check of checks) {
    try {
      await check.run();
      console.log(`  OK  ${check.page}`);
      passed++;
    } catch (error) {
      console.error(` FAIL ${check.page}`);
      throw error;
    }
  }

  console.log(`\n${passed}/${checks.length} page query checks passed.`);
}

main()
  .catch((error) => {
    console.error("\nPage query smoke test failed:");
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

/**
 * Every Prisma delegate referenced by application code must be listed here.
 * Model name in schema → camelCase delegate on PrismaClient.
 */
export const PRISMA_DELEGATES = [
  "organization",
  "userProfile",
  "category",
  "supplier",
  "storageLocation",
  "unit",
  "taxRate",
  "product",
  "productWarehouseSetting",
  "inventoryTransaction",
  "goodsReceipt",
  "goodsReceiptItem",
  "goodsIssue",
  "goodsIssueItem",
  "productImportHistory",
  "dashboardLayout",
  "stockCount",
  "stockCountItem",
  "stockTransfer",
  "stockTransferItem",
  "stockAdjustment",
  "stockAdjustmentItem",
  "purchaseOrder",
  "purchaseOrderItem",
  "auditLog",
] as const;

export type PrismaDelegateName = (typeof PRISMA_DELEGATES)[number];

export function assertPrismaDelegates(client: object): void {
  const record = client as Record<string, { count?: unknown } | undefined>;
  const missing: string[] = [];

  for (const name of PRISMA_DELEGATES) {
    const delegate = record[name];
    if (!delegate || typeof delegate.count !== "function") {
      missing.push(name);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      [
        "Prisma Client is out of sync with schema.prisma.",
        `Missing delegates: ${missing.join(", ")}`,
        "Run: npm run db:sync",
        "Then restart the dev server: npm run dev:clean",
      ].join("\n"),
    );
  }
}

/** Bump when schema changes — invalidates cached singleton in Next.js dev. */
export const PRISMA_CLIENT_VERSION = "schema-v20250630200000";

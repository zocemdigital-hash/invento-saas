import { Prisma, TransactionType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { parsePage, parseSortOrder } from "@/types/products";
import type { LedgerEntry, LedgerReferenceType } from "@/types/inventory-ledger";

const DEFAULT_PAGE_SIZE = 20;

function toNumber(value: Prisma.Decimal | number | null | undefined): number {
  if (value == null) return 0;
  return Number(value);
}

function resolveReference(tx: {
  goodsReceipt: { id: string; receiptNumber: string } | null;
  goodsIssue: { id: string; issueNumber: string } | null;
  stockCount: { id: string; countNumber: string } | null;
  stockTransfer: { id: string; transferNumber: string } | null;
  stockAdjustment: { id: string; adjustmentNumber: string } | null;
  referenceNumber: string | null;
}): { type: LedgerReferenceType; reference: string; href?: string } {
  if (tx.goodsReceipt) {
    return {
      type: "GOODS_RECEIPT",
      reference: tx.goodsReceipt.receiptNumber,
      href: `/dashboard/inventory/goods-receipt/${tx.goodsReceipt.id}`,
    };
  }
  if (tx.goodsIssue) {
    return {
      type: "GOODS_ISSUE",
      reference: tx.goodsIssue.issueNumber,
      href: `/dashboard/inventory/goods-issue/${tx.goodsIssue.id}`,
    };
  }
  if (tx.stockCount) {
    return {
      type: "STOCK_COUNT",
      reference: tx.stockCount.countNumber,
      href: `/dashboard/inventory/stock-count/${tx.stockCount.id}`,
    };
  }
  if (tx.stockTransfer) {
    return {
      type: "STOCK_TRANSFER",
      reference: tx.stockTransfer.transferNumber,
      href: `/dashboard/inventory/stock-transfers/${tx.stockTransfer.id}`,
    };
  }
  if (tx.stockAdjustment) {
    return {
      type: "STOCK_ADJUSTMENT",
      reference: tx.stockAdjustment.adjustmentNumber,
      href: `/dashboard/inventory/stock-adjustments/${tx.stockAdjustment.id}`,
    };
  }
  return {
    type: "ADJUSTMENT",
    reference: tx.referenceNumber ?? "Manual",
  };
}

const txInclude = {
  product: {
    select: { id: true, name: true, sku: true, unit: true },
  },
  location: { select: { id: true, name: true } },
  goodsReceipt: { select: { id: true, receiptNumber: true } },
  goodsIssue: { select: { id: true, issueNumber: true } },
  stockCount: { select: { id: true, countNumber: true } },
  stockTransfer: { select: { id: true, transferNumber: true } },
  stockAdjustment: { select: { id: true, adjustmentNumber: true } },
};

export interface GetLedgerParams {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  type?: TransactionType;
  locationId?: string;
  referenceType?: LedgerReferenceType;
  dateFrom?: string;
  dateTo?: string;
  sort?: "createdAt";
  order?: ReturnType<typeof parseSortOrder>;
}

function parseDate(value?: string): Date | null {
  if (!value?.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function getInventoryLedger(params: GetLedgerParams) {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const order = params.order ?? "desc";
  const search = params.search?.trim();

  const where: Prisma.InventoryTransactionWhereInput = {
    product: { organizationId: params.organizationId },
    ...(params.type ? { type: params.type } : {}),
    ...(params.locationId ? { locationId: params.locationId } : {}),
    ...(params.dateFrom || params.dateTo
      ? {
          createdAt: {
            ...(params.dateFrom ? { gte: parseDate(params.dateFrom)! } : {}),
            ...(params.dateTo ? { lte: parseDate(params.dateTo)! } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { referenceNumber: { contains: search, mode: "insensitive" } },
            { note: { contains: search, mode: "insensitive" } },
            { product: { name: { contains: search, mode: "insensitive" } } },
            { product: { sku: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(params.referenceType === "GOODS_RECEIPT"
      ? { goodsReceiptId: { not: null } }
      : params.referenceType === "GOODS_ISSUE"
        ? { goodsIssueId: { not: null } }
        : params.referenceType === "STOCK_COUNT"
          ? { stockCountId: { not: null } }
          : params.referenceType === "STOCK_TRANSFER"
            ? { stockTransferId: { not: null } }
            : params.referenceType === "STOCK_ADJUSTMENT"
              ? { stockAdjustmentId: { not: null } }
              : {}),
  };

  const [total, transactions] = await Promise.all([
    prisma.inventoryTransaction.count({ where }),
    prisma.inventoryTransaction.findMany({
      where,
      include: txInclude,
      orderBy: { createdAt: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const entries: LedgerEntry[] = transactions.map((tx) => {
    const ref = resolveReference(tx);
    return {
      id: tx.id,
      date: tx.createdAt.toISOString(),
      productId: tx.product.id,
      productName: tx.product.name,
      productSku: tx.product.sku,
      warehouseId: tx.location?.id ?? null,
      warehouseName: tx.location?.name ?? "—",
      transactionType: tx.type,
      referenceType: ref.type,
      quantityIn: tx.quantityIn ? toNumber(tx.quantityIn) : null,
      quantityOut: tx.quantityOut ? toNumber(tx.quantityOut) : null,
      balanceAfter: tx.balanceAfter ? toNumber(tx.balanceAfter) : null,
      reference: ref.reference,
      referenceHref: ref.href,
      userId: tx.userId,
      notes: tx.note,
    };
  });

  return {
    entries,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function exportLedgerEntries(organizationId: string) {
  const transactions = await prisma.inventoryTransaction.findMany({
    where: { product: { organizationId } },
    include: txInclude,
    orderBy: { createdAt: "desc" },
  });

  return transactions.map((tx) => {
    const ref = resolveReference(tx);
    return {
      id: tx.id,
      date: tx.createdAt.toISOString(),
      productId: tx.product.id,
      productName: tx.product.name,
      productSku: tx.product.sku,
      warehouseId: tx.location?.id ?? null,
      warehouseName: tx.location?.name ?? "—",
      transactionType: tx.type,
      referenceType: ref.type,
      quantityIn: tx.quantityIn ? toNumber(tx.quantityIn) : null,
      quantityOut: tx.quantityOut ? toNumber(tx.quantityOut) : null,
      balanceAfter: tx.balanceAfter ? toNumber(tx.balanceAfter) : null,
      reference: ref.reference,
      referenceHref: ref.href,
      userId: tx.userId,
      notes: tx.note,
    } satisfies LedgerEntry;
  });
}

export async function getRecentLedgerEntries(
  organizationId: string,
  limit = 10,
): Promise<LedgerEntry[]> {
  const transactions = await prisma.inventoryTransaction.findMany({
    where: { product: { organizationId } },
    include: txInclude,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return transactions.map((tx) => {
    const ref = resolveReference(tx);
    return {
      id: tx.id,
      date: tx.createdAt.toISOString(),
      productId: tx.product.id,
      productName: tx.product.name,
      productSku: tx.product.sku,
      warehouseId: tx.location?.id ?? null,
      warehouseName: tx.location?.name ?? "—",
      transactionType: tx.type,
      referenceType: ref.type,
      quantityIn: tx.quantityIn ? toNumber(tx.quantityIn) : null,
      quantityOut: tx.quantityOut ? toNumber(tx.quantityOut) : null,
      balanceAfter: tx.balanceAfter ? toNumber(tx.balanceAfter) : null,
      reference: ref.reference,
      referenceHref: ref.href,
      userId: tx.userId,
      notes: tx.note,
    };
  });
}

export function parseLedgerSearchParams(searchParams: {
  page?: string;
  q?: string;
  type?: string;
  location?: string;
  referenceType?: string;
  dateFrom?: string;
  dateTo?: string;
  order?: string;
}) {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() ?? "",
    type: searchParams.type as TransactionType | undefined,
    locationId: searchParams.location?.trim() || undefined,
    referenceType: searchParams.referenceType as LedgerReferenceType | undefined,
    dateFrom: searchParams.dateFrom?.trim() || undefined,
    dateTo: searchParams.dateTo?.trim() || undefined,
    order: parseSortOrder(searchParams.order),
  };
}

export async function getLedgerFilterOptions(organizationId: string) {
  const locations = await prisma.storageLocation.findMany({
    where: { organizationId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return { locations };
}

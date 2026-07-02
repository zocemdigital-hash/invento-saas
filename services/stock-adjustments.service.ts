import {
  Prisma,
  StockAdjustmentStatus,
  TransactionType,
} from "@prisma/client";

import {
  createLedgerTransaction,
  generateDocumentNumber,
} from "@/lib/inventory/create-transaction";
import { prisma } from "@/lib/prisma";
import { parsePage, parseSortOrder } from "@/types/products";
import {
  calculateAdjustmentGrandTotal,
  calculateAdjustmentLineTotal,
  parseStockAdjustmentSortField,
  serializeStockAdjustment,
  type SerializedStockAdjustment,
  type StockAdjustmentFormItem,
  type StockAdjustmentStats,
  type StockAdjustmentWithRelations,
} from "@/types/stock-adjustments";

const DEFAULT_PAGE_SIZE = 10;

const adjustmentInclude = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
          barcode: true,
          unit: true,
          currentStock: true,
          purchasePrice: true,
        },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
  location: { select: { id: true, name: true } },
  _count: { select: { items: true } },
};

function toNumber(value: Prisma.Decimal | number): number {
  return Number(value);
}

export async function getStockAdjustmentStats(
  organizationId: string,
): Promise<StockAdjustmentStats> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [pendingAdjustments, completedToday, totalValueToday] =
    await Promise.all([
      prisma.stockAdjustment.count({
        where: {
          organizationId,
          status: StockAdjustmentStatus.DRAFT,
        },
      }),
      prisma.stockAdjustment.count({
        where: {
          organizationId,
          status: StockAdjustmentStatus.COMPLETED,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
      }),
      prisma.stockAdjustment.aggregate({
        where: {
          organizationId,
          status: StockAdjustmentStatus.COMPLETED,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
        _sum: { grandTotal: true },
      }),
    ]);

  return {
    pendingAdjustments,
    completedToday,
    totalValueToday: toNumber(totalValueToday._sum.grandTotal ?? 0),
  };
}

export async function getStockAdjustments(params: {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  status?: StockAdjustmentStatus;
  reason?: string;
  locationId?: string;
  sort?: ReturnType<typeof parseStockAdjustmentSortField>;
  order?: ReturnType<typeof parseSortOrder>;
}) {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const sort = params.sort ?? "createdAt";
  const order = params.order ?? "desc";
  const search = params.search?.trim();

  const where: Prisma.StockAdjustmentWhereInput = {
    organizationId: params.organizationId,
    ...(params.status ? { status: params.status } : {}),
    ...(params.reason
      ? {
          reason:
            params.reason as import("@prisma/client").StockAdjustmentReason,
        }
      : {}),
    ...(params.locationId ? { locationId: params.locationId } : {}),
    ...(search
      ? {
          OR: [
            { adjustmentNumber: { contains: search, mode: "insensitive" } },
            { employeeName: { contains: search, mode: "insensitive" } },
            { notes: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, adjustments] = await Promise.all([
    prisma.stockAdjustment.count({ where }),
    prisma.stockAdjustment.findMany({
      where,
      include: adjustmentInclude,
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    adjustments: adjustments.map((a) =>
      serializeStockAdjustment(a as StockAdjustmentWithRelations),
    ),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getStockAdjustmentById(
  organizationId: string,
  adjustmentId: string,
): Promise<SerializedStockAdjustment | null> {
  const adjustment = await prisma.stockAdjustment.findFirst({
    where: { id: adjustmentId, organizationId },
    include: adjustmentInclude,
  });
  return adjustment
    ? serializeStockAdjustment(adjustment as StockAdjustmentWithRelations, true)
    : null;
}

export async function getStockAdjustmentFormOptions(organizationId: string) {
  const [locations, products] = await Promise.all([
    prisma.storageLocation.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
        unit: true,
        currentStock: true,
        purchasePrice: true,
        locationId: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    locations,
    products: products.map((p) => ({
      ...p,
      currentStock: Number(p.currentStock),
      purchasePrice: Number(p.purchasePrice),
    })),
  };
}

export interface CreateStockAdjustmentInput {
  organizationId: string;
  userId: string;
  locationId: string;
  reason: import("@prisma/client").StockAdjustmentReason;
  employeeName: string;
  notes?: string;
  status: "DRAFT" | "COMPLETED";
  items: StockAdjustmentFormItem[];
}

export async function createStockAdjustment(input: CreateStockAdjustmentInput) {
  if (input.items.length === 0) throw new Error("No items");

  const grandTotal = calculateAdjustmentGrandTotal(input.items);
  const status =
    input.status === "COMPLETED"
      ? StockAdjustmentStatus.COMPLETED
      : StockAdjustmentStatus.DRAFT;

  const productStocks = new Map<string, number>();
  for (const item of input.items) {
    const product = await prisma.product.findFirst({
      where: { id: item.productId, organizationId: input.organizationId },
    });
    if (!product) throw new Error(`Invalid product: ${item.productId}`);
    productStocks.set(item.productId, toNumber(product.currentStock));
  }

  return prisma.$transaction(async (tx) => {
    const adjustmentNumber = await generateDocumentNumber(
      tx,
      "stockAdjustment",
      input.organizationId,
      "SA",
    );

    const adjustment = await tx.stockAdjustment.create({
      data: {
        organizationId: input.organizationId,
        locationId: input.locationId,
        adjustmentNumber,
        reason: input.reason,
        status,
        employeeName: input.employeeName.trim(),
        notes: input.notes ?? null,
        grandTotal,
        createdBy: input.userId,
        items: {
          create: input.items.map((item) => ({
            productId: item.productId,
            quantityChange: item.quantityChange,
            quantityBefore: productStocks.get(item.productId) ?? 0,
            unit: item.unit,
            costPrice: item.costPrice,
            lineTotal: calculateAdjustmentLineTotal(
              item.quantityChange,
              item.costPrice,
            ),
          })),
        },
      },
      include: { items: true },
    });

    if (status === StockAdjustmentStatus.COMPLETED) {
      for (const item of adjustment.items) {
        const delta = toNumber(item.quantityChange);
        await createLedgerTransaction(tx, {
          productId: item.productId,
          userId: input.userId,
          type: TransactionType.ADJUSTMENT,
          quantity: Math.abs(delta),
          locationId: input.locationId,
          stockDelta: delta,
          stockAdjustmentId: adjustment.id,
          referenceNumber: adjustmentNumber,
          note: `Stock adjustment ${adjustmentNumber} (${input.reason})`,
        });
      }
    }

    return { id: adjustment.id, adjustmentNumber: adjustment.adjustmentNumber };
  });
}

export async function completeStockAdjustment(
  organizationId: string,
  userId: string,
  adjustmentId: string,
) {
  const adjustment = await prisma.stockAdjustment.findFirst({
    where: { id: adjustmentId, organizationId },
    include: { items: true },
  });
  if (!adjustment) throw new Error("Adjustment not found");
  if (adjustment.status === StockAdjustmentStatus.COMPLETED) return;
  if (adjustment.status === StockAdjustmentStatus.CANCELLED) {
    throw new Error("Cannot complete cancelled adjustment");
  }

  await prisma.$transaction(async (tx) => {
    for (const item of adjustment.items) {
      const delta = toNumber(item.quantityChange);
      await createLedgerTransaction(tx, {
        productId: item.productId,
        userId,
        type: TransactionType.ADJUSTMENT,
        quantity: Math.abs(delta),
        locationId: adjustment.locationId,
        stockDelta: delta,
        stockAdjustmentId: adjustment.id,
        referenceNumber: adjustment.adjustmentNumber,
        note: `Stock adjustment ${adjustment.adjustmentNumber} (${adjustment.reason})`,
      });
    }
    await tx.stockAdjustment.update({
      where: { id: adjustmentId },
      data: { status: StockAdjustmentStatus.COMPLETED },
    });
  });
}

export async function deleteStockAdjustment(
  organizationId: string,
  adjustmentId: string,
) {
  const adjustment = await prisma.stockAdjustment.findFirst({
    where: { id: adjustmentId, organizationId },
    select: { status: true },
  });
  if (!adjustment) throw new Error("Adjustment not found");
  if (adjustment.status === StockAdjustmentStatus.COMPLETED) {
    throw new Error("Cannot delete completed adjustment");
  }
  await prisma.stockAdjustment.delete({ where: { id: adjustmentId } });
}

export function parseStockAdjustmentSearchParams(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  reason?: string;
  location?: string;
  sort?: string;
  order?: string;
}) {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() ?? "",
    status: searchParams.status as StockAdjustmentStatus | undefined,
    reason: searchParams.reason?.trim() || undefined,
    locationId: searchParams.location?.trim() || undefined,
    sort: parseStockAdjustmentSortField(searchParams.sort),
    order: parseSortOrder(searchParams.order),
  };
}

export async function exportAllStockAdjustments(organizationId: string) {
  const adjustments = await prisma.stockAdjustment.findMany({
    where: { organizationId },
    include: adjustmentInclude,
    orderBy: { createdAt: "desc" },
  });
  return adjustments.map((a) =>
    serializeStockAdjustment(a as StockAdjustmentWithRelations, true),
  );
}

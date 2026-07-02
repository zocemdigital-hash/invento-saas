import {
  Prisma,
  StockCountStatus,
  TransactionType,
} from "@prisma/client";

import {
  createLedgerTransaction,
  generateDocumentNumber,
} from "@/lib/inventory/create-transaction";
import { prisma } from "@/lib/prisma";
import {
  parsePage,
  parseSortOrder,
} from "@/types/products";
import {
  parseStockCountSortField,
  serializeStockCount,
  type SerializedStockCount,
  type StockCountFormItem,
  type StockCountStats,
  type StockCountWithRelations,
} from "@/types/stock-counts";

export interface GetStockCountsParams {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  status?: StockCountStatus;
  locationId?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: ReturnType<typeof parseStockCountSortField>;
  order?: ReturnType<typeof parseSortOrder>;
}

const DEFAULT_PAGE_SIZE = 10;

const countInclude = {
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

function parseDate(value?: string): Date | null {
  if (!value?.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function getStockCountStats(
  organizationId: string,
): Promise<StockCountStats> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [activeCounts, completedToday, totalVarianceToday] = await Promise.all([
    prisma.stockCount.count({
      where: {
        organizationId,
        status: { in: [StockCountStatus.DRAFT, StockCountStatus.IN_PROGRESS] },
      },
    }),
    prisma.stockCount.count({
      where: {
        organizationId,
        status: StockCountStatus.COMPLETED,
        completedAt: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.stockCount.aggregate({
      where: {
        organizationId,
        status: StockCountStatus.COMPLETED,
        completedAt: { gte: startOfDay, lte: endOfDay },
      },
      _sum: { totalVarianceValue: true },
    }),
  ]);

  return {
    activeCounts,
    completedToday,
    totalVarianceToday: toNumber(totalVarianceToday._sum.totalVarianceValue ?? 0),
  };
}

export async function getStockCounts(params: GetStockCountsParams) {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const sort = params.sort ?? "createdAt";
  const order = params.order ?? "desc";
  const search = params.search?.trim();

  const where: Prisma.StockCountWhereInput = {
    organizationId: params.organizationId,
    ...(params.status ? { status: params.status } : {}),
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
            { countNumber: { contains: search, mode: "insensitive" } },
            { employeeName: { contains: search, mode: "insensitive" } },
            { notes: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, counts] = await Promise.all([
    prisma.stockCount.count({ where }),
    prisma.stockCount.findMany({
      where,
      include: countInclude,
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    counts: counts.map((c) =>
      serializeStockCount(c as StockCountWithRelations),
    ),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getStockCountById(
  organizationId: string,
  countId: string,
): Promise<SerializedStockCount | null> {
  const count = await prisma.stockCount.findFirst({
    where: { id: countId, organizationId },
    include: countInclude,
  });
  return count
    ? serializeStockCount(count as StockCountWithRelations, true)
    : null;
}

export async function getStockCountFormOptions(organizationId: string) {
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

export interface CreateStockCountInput {
  organizationId: string;
  userId: string;
  locationId: string;
  employeeName: string;
  notes?: string;
  employeeSignature?: string;
  status: "DRAFT" | "IN_PROGRESS" | "COMPLETED";
  items: StockCountFormItem[];
}

export async function createStockCount(input: CreateStockCountInput) {
  if (input.items.length === 0) throw new Error("No items");

  let totalVariance = 0;
  const itemData = input.items.map((item) => {
    const diff =
      item.countedQuantity != null
        ? item.countedQuantity - item.expectedQuantity
        : null;
    const varianceValue =
      diff != null
        ? Math.round(diff * item.costPrice * 100) / 100
        : null;
    if (varianceValue != null) totalVariance += varianceValue;
    return { ...item, diff, varianceValue };
  });

  const status =
    input.status === "COMPLETED"
      ? StockCountStatus.COMPLETED
      : input.status === "IN_PROGRESS"
        ? StockCountStatus.IN_PROGRESS
        : StockCountStatus.DRAFT;

  return prisma.$transaction(async (tx) => {
    const countNumber = await generateDocumentNumber(
      tx,
      "stockCount",
      input.organizationId,
      "SC",
    );

    const count = await tx.stockCount.create({
      data: {
        organizationId: input.organizationId,
        locationId: input.locationId,
        countNumber,
        status,
        employeeName: input.employeeName.trim(),
        notes: input.notes ?? null,
        employeeSignature: input.employeeSignature ?? null,
        totalVarianceValue: totalVariance,
        completedAt: status === StockCountStatus.COMPLETED ? new Date() : null,
        createdBy: input.userId,
        items: {
          create: itemData.map((item) => ({
            productId: item.productId,
            expectedQuantity: item.expectedQuantity,
            countedQuantity: item.countedQuantity ?? null,
            difference: item.diff,
            unit: item.unit,
            costPrice: item.costPrice,
            varianceValue: item.varianceValue,
          })),
        },
      },
      include: { items: true },
    });

    if (status === StockCountStatus.COMPLETED) {
      for (const item of count.items) {
        if (item.countedQuantity == null) continue;
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { currentStock: true },
        });
        const current = product ? toNumber(product.currentStock) : 0;
        const counted = toNumber(item.countedQuantity);
        const delta = counted - current;
        if (delta !== 0) {
          await createLedgerTransaction(tx, {
            productId: item.productId,
            userId: input.userId,
            type: TransactionType.ADJUSTMENT,
            quantity: Math.abs(delta),
            locationId: input.locationId,
            stockDelta: delta,
            stockCountId: count.id,
            referenceNumber: countNumber,
            note: `Stock count ${countNumber} variance`,
          });
        }
      }
    }

    return { id: count.id, countNumber: count.countNumber };
  });
}

export async function updateStockCount(input: CreateStockCountInput & { countId: string }) {
  const existing = await prisma.stockCount.findFirst({
    where: { id: input.countId, organizationId: input.organizationId },
    select: { status: true, countNumber: true },
  });
  if (!existing) throw new Error("Count not found");
  if (existing.status === StockCountStatus.COMPLETED) {
    throw new Error("Cannot edit completed count");
  }
  if (input.items.length === 0) throw new Error("No items");

  let totalVariance = 0;
  const itemData = input.items.map((item) => {
    const diff =
      item.countedQuantity != null
        ? item.countedQuantity - item.expectedQuantity
        : null;
    const varianceValue =
      diff != null ? Math.round(diff * item.costPrice * 100) / 100 : null;
    if (varianceValue != null) totalVariance += varianceValue;
    return { ...item, diff, varianceValue };
  });

  const status =
    input.status === "COMPLETED"
      ? StockCountStatus.COMPLETED
      : input.status === "IN_PROGRESS"
        ? StockCountStatus.IN_PROGRESS
        : StockCountStatus.DRAFT;

  return prisma.$transaction(async (tx) => {
    await tx.stockCountItem.deleteMany({ where: { stockCountId: input.countId } });

    const count = await tx.stockCount.update({
      where: { id: input.countId },
      data: {
        locationId: input.locationId,
        status,
        employeeName: input.employeeName.trim(),
        notes: input.notes ?? null,
        employeeSignature: input.employeeSignature ?? null,
        totalVarianceValue: totalVariance,
        completedAt: status === StockCountStatus.COMPLETED ? new Date() : null,
        items: {
          create: itemData.map((item) => ({
            productId: item.productId,
            expectedQuantity: item.expectedQuantity,
            countedQuantity: item.countedQuantity ?? null,
            difference: item.diff,
            unit: item.unit,
            costPrice: item.costPrice,
            varianceValue: item.varianceValue,
          })),
        },
      },
      include: { items: true },
    });

    if (status === StockCountStatus.COMPLETED) {
      for (const item of count.items) {
        if (item.countedQuantity == null) continue;
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { currentStock: true },
        });
        const current = product ? toNumber(product.currentStock) : 0;
        const counted = toNumber(item.countedQuantity);
        const delta = counted - current;
        if (delta !== 0) {
          await createLedgerTransaction(tx, {
            productId: item.productId,
            userId: input.userId,
            type: TransactionType.ADJUSTMENT,
            quantity: Math.abs(delta),
            locationId: input.locationId,
            stockDelta: delta,
            stockCountId: count.id,
            referenceNumber: existing.countNumber,
            note: `Stock count ${existing.countNumber} variance`,
          });
        }
      }
    }

    return { id: count.id, countNumber: existing.countNumber };
  });
}

export async function completeStockCount(
  organizationId: string,
  userId: string,
  countId: string,
  employeeSignature?: string,
) {
  const count = await prisma.stockCount.findFirst({
    where: { id: countId, organizationId },
    include: { items: true },
  });

  if (!count) throw new Error("Count not found");
  if (count.status === StockCountStatus.COMPLETED) return;

  await prisma.$transaction(async (tx) => {
    for (const item of count.items) {
      if (item.countedQuantity == null) {
        throw new Error("All items must have counted quantities");
      }
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { currentStock: true },
      });
      const current = product ? toNumber(product.currentStock) : 0;
      const counted = toNumber(item.countedQuantity);
      const delta = counted - current;

      if (delta !== 0) {
        await createLedgerTransaction(tx, {
          productId: item.productId,
          userId,
          type: TransactionType.ADJUSTMENT,
          quantity: Math.abs(delta),
          locationId: count.locationId,
          stockDelta: delta,
          stockCountId: count.id,
          referenceNumber: count.countNumber,
          note: `Stock count ${count.countNumber} variance`,
        });
      }
    }

    await tx.stockCount.update({
      where: { id: countId },
      data: {
        status: StockCountStatus.COMPLETED,
        completedAt: new Date(),
        ...(employeeSignature
          ? { employeeSignature: employeeSignature.trim() }
          : {}),
      },
    });
  });
}

export async function deleteStockCount(
  organizationId: string,
  countId: string,
) {
  const count = await prisma.stockCount.findFirst({
    where: { id: countId, organizationId },
    select: { status: true },
  });
  if (!count) throw new Error("Count not found");
  if (count.status === StockCountStatus.COMPLETED) {
    throw new Error("Cannot delete completed count");
  }
  await prisma.stockCount.delete({ where: { id: countId } });
}

export async function exportAllStockCounts(organizationId: string) {
  const counts = await prisma.stockCount.findMany({
    where: { organizationId },
    include: countInclude,
    orderBy: { createdAt: "desc" },
  });
  return counts.map((c) =>
    serializeStockCount(c as StockCountWithRelations, true),
  );
}

export function parseStockCountSearchParams(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: string;
}) {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() ?? "",
    status: searchParams.status as StockCountStatus | undefined,
    locationId: searchParams.location?.trim() || undefined,
    dateFrom: searchParams.dateFrom?.trim() || undefined,
    dateTo: searchParams.dateTo?.trim() || undefined,
    sort: parseStockCountSortField(searchParams.sort),
    order: parseSortOrder(searchParams.order),
  };
}

import {
  GoodsReceiptSource,
  GoodsReceiptStatus,
  Prisma,
  TransactionType,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  calculateLineTotal,
  calculateReceiptTotals,
  parseGoodsReceiptSortField,
  serializeGoodsReceipt,
  type GoodsReceiptFormItem,
  type GoodsReceiptStats,
  type GoodsReceiptWithRelations,
  type SerializedGoodsReceipt,
} from "@/types/goods-receipts";
import { parsePage, parseSortOrder } from "@/types/products";

export interface GetGoodsReceiptsParams {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  status?: GoodsReceiptStatus;
  source?: GoodsReceiptSource;
  supplierId?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: ReturnType<typeof parseGoodsReceiptSortField>;
  order?: ReturnType<typeof parseSortOrder>;
}

export interface PaginatedGoodsReceipts {
  receipts: SerializedGoodsReceipt[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateGoodsReceiptInput {
  organizationId: string;
  userId: string;
  supplierId?: string;
  locationId: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  deliveryDate?: string;
  notes?: string;
  status: "DRAFT" | "COMPLETED";
  source: GoodsReceiptSource;
  items: GoodsReceiptFormItem[];
  invoiceFileName?: string;
  newProducts?: Array<{
    tempKey: string;
    name: string;
    sku?: string;
    barcode?: string;
    unit: string;
    purchasePrice: number;
    categoryId: string;
  }>;
  productIdMap?: Record<string, string>;
}

const DEFAULT_PAGE_SIZE = 10;

const receiptInclude = {
  supplier: { select: { id: true, companyName: true } },
  location: { select: { id: true, name: true } },
  items: {
    include: {
      product: {
        select: { id: true, name: true, sku: true, barcode: true, unit: true },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
  _count: { select: { items: true } },
};

function parseDate(value?: string): Date | null {
  if (!value?.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function generateReceiptNumber(organizationId: string): Promise<string> {
  const today = new Date();
  const prefix = `GR-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;

  const count = await prisma.goodsReceipt.count({
    where: {
      organizationId,
      receiptNumber: { startsWith: prefix },
    },
  });

  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}

export async function getGoodsReceiptStats(
  organizationId: string,
): Promise<GoodsReceiptStats> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [todaysReceipts, pendingReceipts, todayItems, todayValue] =
    await Promise.all([
      prisma.goodsReceipt.count({
        where: {
          organizationId,
          status: GoodsReceiptStatus.COMPLETED,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
      }),
      prisma.goodsReceipt.count({
        where: {
          organizationId,
          status: { in: [GoodsReceiptStatus.DRAFT, GoodsReceiptStatus.PENDING] },
        },
      }),
      prisma.goodsReceiptItem.aggregate({
        where: {
          goodsReceipt: {
            organizationId,
            status: GoodsReceiptStatus.COMPLETED,
            createdAt: { gte: startOfDay, lte: endOfDay },
          },
        },
        _sum: { quantity: true },
      }),
      prisma.goodsReceipt.aggregate({
        where: {
          organizationId,
          status: GoodsReceiptStatus.COMPLETED,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
        _sum: { grandTotal: true },
      }),
    ]);

  return {
    todaysReceipts,
    totalValueToday: Number(todayValue._sum.grandTotal ?? 0),
    pendingReceipts,
    productsReceivedToday: Number(todayItems._sum.quantity ?? 0),
  };
}

export async function getGoodsReceipts(
  params: GetGoodsReceiptsParams,
): Promise<PaginatedGoodsReceipts> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const sort = params.sort ?? "createdAt";
  const order = params.order ?? "desc";
  const search = params.search?.trim();

  const where: Prisma.GoodsReceiptWhereInput = {
    organizationId: params.organizationId,
    ...(params.status ? { status: params.status } : {}),
    ...(params.source ? { source: params.source } : {}),
    ...(params.supplierId ? { supplierId: params.supplierId } : {}),
    ...(params.dateFrom || params.dateTo
      ? {
          deliveryDate: {
            ...(params.dateFrom ? { gte: parseDate(params.dateFrom)! } : {}),
            ...(params.dateTo ? { lte: parseDate(params.dateTo)! } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { receiptNumber: { contains: search, mode: "insensitive" } },
            { invoiceNumber: { contains: search, mode: "insensitive" } },
            { supplier: { companyName: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, receipts] = await Promise.all([
    prisma.goodsReceipt.count({ where }),
    prisma.goodsReceipt.findMany({
      where,
      include: receiptInclude,
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    receipts: receipts.map((r) =>
      serializeGoodsReceipt(r as GoodsReceiptWithRelations),
    ),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getGoodsReceiptById(
  organizationId: string,
  receiptId: string,
): Promise<SerializedGoodsReceipt | null> {
  const receipt = await prisma.goodsReceipt.findFirst({
    where: { id: receiptId, organizationId },
    include: receiptInclude,
  });

  return receipt
    ? serializeGoodsReceipt(receipt as GoodsReceiptWithRelations, true)
    : null;
}

export async function getGoodsReceiptFormOptions(organizationId: string) {
  const [suppliers, locations, products, categories] = await Promise.all([
    prisma.supplier.findMany({
      where: { organizationId, deletedAt: null, isActive: true },
      select: { id: true, companyName: true },
      orderBy: { companyName: "asc" },
    }),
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
        purchasePrice: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.category.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return { suppliers, locations, products, categories };
}

export async function createSupplier(
  organizationId: string,
  companyName: string,
) {
  return prisma.supplier.create({
    data: { organizationId, companyName: companyName.trim() },
    select: { id: true, companyName: true },
  });
}

function slugifyName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase()
    .slice(0, 12);
  return slug || "PRD";
}

function buildEan13(seed: number): string {
  const base = String(3850000000000 + (seed % 999999999999)).slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const n = Number(base[i]);
    sum += i % 2 === 0 ? n : n * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return base + String(check);
}

async function ensureUniqueSku(
  organizationId: string,
  preferred: string,
  fallbackSeed: number,
): Promise<string> {
  let candidate = preferred.trim();
  if (!candidate) {
    candidate = `IMP-${slugifyName(String(fallbackSeed))}-${String(fallbackSeed).padStart(4, "0")}`;
  }

  let attempt = 0;
  while (
    await prisma.product.findFirst({
      where: { organizationId, sku: candidate },
      select: { id: true },
    })
  ) {
    attempt++;
    candidate = `${preferred || "IMP"}-${fallbackSeed}-${attempt}`;
  }

  return candidate;
}

async function ensureUniqueBarcode(
  organizationId: string,
  preferred: string | undefined,
  fallbackSeed: number,
): Promise<string> {
  let candidate = preferred?.trim() ?? "";
  if (!candidate) {
    candidate = buildEan13(fallbackSeed);
  }

  let attempt = 0;
  while (
    await prisma.product.findFirst({
      where: { organizationId, barcode: candidate },
      select: { id: true },
    })
  ) {
    attempt++;
    candidate = buildEan13(fallbackSeed + attempt * 17);
  }

  return candidate;
}

async function resolveProductIds(
  organizationId: string,
  locationId: string,
  items: GoodsReceiptFormItem[],
  newProducts?: CreateGoodsReceiptInput["newProducts"],
  productIdMap?: Record<string, string>,
): Promise<GoodsReceiptFormItem[]> {
  const resolved: GoodsReceiptFormItem[] = [];
  const createdByTempKey = new Map<string, string>();
  let createIndex = 0;

  for (const item of items) {
    let productId = item.productId;

    if (productIdMap?.[productId]) {
      productId = productIdMap[productId];
    }

    if (createdByTempKey.has(productId)) {
      resolved.push({ ...item, productId: createdByTempKey.get(productId)! });
      continue;
    }

    const newProduct = newProducts?.find((p) => p.tempKey === productId);
    if (newProduct) {
      if (!newProduct.categoryId) {
        throw new Error("Category is required to create new products during import.");
      }

      createIndex++;
      const sku = await ensureUniqueSku(
        organizationId,
        newProduct.sku ?? `IMP-${slugifyName(newProduct.name)}-${String(createIndex).padStart(3, "0")}`,
        createIndex,
      );
      const barcode = await ensureUniqueBarcode(
        organizationId,
        newProduct.barcode,
        Date.now() % 1000000000 + createIndex,
      );

      const created = await prisma.product.create({
        data: {
          organizationId,
          categoryId: newProduct.categoryId,
          locationId,
          name: newProduct.name.trim(),
          sku,
          barcode,
          unit: newProduct.unit,
          purchasePrice: newProduct.purchasePrice,
          sellingPrice: newProduct.purchasePrice,
          minimumStock: 0,
          currentStock: 0,
        },
      });
      productId = created.id;
      createdByTempKey.set(newProduct.tempKey, productId);
    }

    resolved.push({ ...item, productId });
  }

  return resolved;
}

export async function createGoodsReceipt(
  input: CreateGoodsReceiptInput,
): Promise<{ id: string; receiptNumber: string }> {
  const location = await prisma.storageLocation.findFirst({
    where: { id: input.locationId, organizationId: input.organizationId },
  });
  if (!location) throw new Error("Invalid location");

  if (input.supplierId) {
    const supplier = await prisma.supplier.findFirst({
      where: { id: input.supplierId, organizationId: input.organizationId },
    });
    if (!supplier) throw new Error("Invalid supplier");
  }

  const resolvedItems = await resolveProductIds(
    input.organizationId,
    input.locationId,
    input.items,
    input.newProducts,
    input.productIdMap,
  );

  for (const item of resolvedItems) {
    const product = await prisma.product.findFirst({
      where: { id: item.productId, organizationId: input.organizationId },
    });
    if (!product) throw new Error(`Invalid product: ${item.productId}`);
  }

  const totals = calculateReceiptTotals(resolvedItems);
  const receiptNumber = await generateReceiptNumber(input.organizationId);
  const status =
    input.status === "COMPLETED"
      ? GoodsReceiptStatus.COMPLETED
      : GoodsReceiptStatus.DRAFT;

  return prisma.$transaction(async (tx) => {
    const receipt = await tx.goodsReceipt.create({
      data: {
        organizationId: input.organizationId,
        supplierId: input.supplierId ?? null,
        locationId: input.locationId,
        receiptNumber,
        invoiceNumber: input.invoiceNumber ?? null,
        invoiceDate: parseDate(input.invoiceDate),
        deliveryDate: parseDate(input.deliveryDate) ?? new Date(),
        notes: input.notes ?? null,
        status,
        source: input.source,
        subtotal: totals.subtotal,
        vatTotal: totals.vatTotal,
        discountTotal: totals.discountTotal,
        grandTotal: totals.grandTotal,
        invoiceFileName: input.invoiceFileName ?? null,
        createdBy: input.userId,
        items: {
          create: resolvedItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unit: item.unit,
            purchasePrice: item.purchasePrice,
            vatRate: item.vatRate,
            discount: item.discount,
            lineTotal: calculateLineTotal(
              item.quantity,
              item.purchasePrice,
              item.vatRate,
              item.discount,
            ),
          })),
        },
      },
    });

    if (status === GoodsReceiptStatus.COMPLETED) {
      for (const item of resolvedItems) {
        const updated = await tx.product.update({
          where: { id: item.productId },
          data: {
            currentStock: { increment: item.quantity },
            purchasePrice: item.purchasePrice,
            locationId: input.locationId,
            ...(input.supplierId ? { supplierId: input.supplierId } : {}),
          },
          select: { currentStock: true },
        });

        await tx.inventoryTransaction.create({
          data: {
            productId: item.productId,
            userId: input.userId,
            locationId: input.locationId,
            goodsReceiptId: receipt.id,
            quantity: item.quantity,
            quantityIn: item.quantity,
            balanceAfter: updated.currentStock,
            referenceNumber: receiptNumber,
            type: TransactionType.IN,
            note: `Goods receipt ${receiptNumber}`,
          },
        });
      }
    }

    return { id: receipt.id, receiptNumber: receipt.receiptNumber };
  });
}

export async function completeGoodsReceipt(
  organizationId: string,
  userId: string,
  receiptId: string,
): Promise<void> {
  const receipt = await prisma.goodsReceipt.findFirst({
    where: { id: receiptId, organizationId },
    include: { items: true },
  });

  if (!receipt) throw new Error("Receipt not found");
  if (receipt.status === GoodsReceiptStatus.COMPLETED) return;
  if (receipt.status === GoodsReceiptStatus.CANCELLED) {
    throw new Error("Cannot complete cancelled receipt");
  }

  await prisma.$transaction(async (tx) => {
    for (const item of receipt.items) {
      const updated = await tx.product.update({
        where: { id: item.productId },
        data: {
          currentStock: { increment: item.quantity },
          purchasePrice: item.purchasePrice,
          locationId: receipt.locationId,
          ...(receipt.supplierId ? { supplierId: receipt.supplierId } : {}),
        },
        select: { currentStock: true },
      });

      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          userId,
          locationId: receipt.locationId,
          goodsReceiptId: receipt.id,
          quantity: item.quantity,
          quantityIn: item.quantity,
          balanceAfter: updated.currentStock,
          referenceNumber: receipt.receiptNumber,
          type: TransactionType.IN,
          note: `Goods receipt ${receipt.receiptNumber}`,
        },
      });
    }

    await tx.goodsReceipt.update({
      where: { id: receiptId },
      data: { status: GoodsReceiptStatus.COMPLETED },
    });
  });
}

export async function deleteGoodsReceipt(
  organizationId: string,
  receiptId: string,
): Promise<void> {
  const receipt = await prisma.goodsReceipt.findFirst({
    where: { id: receiptId, organizationId },
    select: { id: true, status: true },
  });

  if (!receipt) throw new Error("Receipt not found");
  if (receipt.status === GoodsReceiptStatus.COMPLETED) {
    throw new Error("Cannot delete completed receipt");
  }

  await prisma.goodsReceipt.delete({ where: { id: receiptId } });
}

export function parseGoodsReceiptSearchParams(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  source?: string;
  supplier?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: string;
}) {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() ?? "",
    status: searchParams.status as GoodsReceiptStatus | undefined,
    source: searchParams.source as GoodsReceiptSource | undefined,
    supplierId: searchParams.supplier?.trim() || undefined,
    dateFrom: searchParams.dateFrom?.trim() || undefined,
    dateTo: searchParams.dateTo?.trim() || undefined,
    sort: parseGoodsReceiptSortField(searchParams.sort),
    order: parseSortOrder(searchParams.order),
  };
}

export async function exportAllReceipts(organizationId: string) {
  const receipts = await prisma.goodsReceipt.findMany({
    where: { organizationId },
    include: {
      supplier: { select: { companyName: true } },
      location: { select: { name: true } },
      _count: { select: { items: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return receipts.map((r) =>
    serializeGoodsReceipt(r as GoodsReceiptWithRelations),
  );
}

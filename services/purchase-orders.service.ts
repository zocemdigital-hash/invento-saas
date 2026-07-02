import {
  GoodsReceiptSource,
  GoodsReceiptStatus,
  Prisma,
  PurchaseOrderStatus,
  TransactionType,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  calculateLineTotal,
  calculateOrderTotals,
  OPEN_PO_STATUSES,
  parsePurchaseOrderSortField,
  RECEIVABLE_PO_STATUSES,
  serializePurchaseOrder,
  toNumber,
  type ProductPurchaseInfo,
  type PurchaseOrderFormItem,
  type PurchaseOrderStats,
  type PurchaseOrderWithRelations,
  type ReceivePurchaseOrderItem,
  type SerializedPurchaseOrder,
  type SupplierPurchaseOrderStats,
} from "@/types/purchase-orders";
import { parsePage, parseSortOrder } from "@/types/products";

export interface GetPurchaseOrdersParams {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  status?: PurchaseOrderStatus;
  supplierId?: string;
  locationId?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: ReturnType<typeof parsePurchaseOrderSortField>;
  order?: ReturnType<typeof parseSortOrder>;
}

export interface CreatePurchaseOrderInput {
  organizationId: string;
  userId: string;
  supplierId: string;
  locationId: string;
  expectedDeliveryDate?: string;
  referenceNumber?: string;
  notes?: string;
  status: "DRAFT" | "SENT";
  items: PurchaseOrderFormItem[];
}

const DEFAULT_PAGE_SIZE = 10;

const orderInclude = {
  supplier: {
    select: {
      id: true,
      companyName: true,
      contactName: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      postalCode: true,
      country: true,
      vatNumber: true,
    },
  },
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

function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

async function generateOrderNumber(organizationId: string): Promise<string> {
  const today = new Date();
  const prefix = `PO-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;
  const count = await prisma.purchaseOrder.count({
    where: { organizationId, orderNumber: { startsWith: prefix } },
  });
  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}

async function generateReceiptNumber(organizationId: string): Promise<string> {
  const today = new Date();
  const prefix = `GR-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;
  const count = await prisma.goodsReceipt.count({
    where: { organizationId, receiptNumber: { startsWith: prefix } },
  });
  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}

export async function getPurchaseOrderStats(
  organizationId: string,
): Promise<PurchaseOrderStats> {
  const todayStart = startOfDay();
  const todayEnd = endOfDay();
  const monthStart = startOfMonth();

  const [openOrders, waitingDelivery, receivedToday, monthValue] =
    await Promise.all([
      prisma.purchaseOrder.count({
        where: {
          organizationId,
          status: { in: OPEN_PO_STATUSES },
        },
      }),
      prisma.purchaseOrder.count({
        where: {
          organizationId,
          status: { in: ["SENT", "PARTIALLY_RECEIVED"] as PurchaseOrderStatus[] },
        },
      }),
      prisma.purchaseOrder.count({
        where: {
          organizationId,
          status: PurchaseOrderStatus.RECEIVED,
          receivedAt: { gte: todayStart, lte: todayEnd },
        },
      }),
      prisma.purchaseOrder.aggregate({
        where: {
          organizationId,
          status: {
            in: [
              PurchaseOrderStatus.SENT,
              PurchaseOrderStatus.PARTIALLY_RECEIVED,
              PurchaseOrderStatus.RECEIVED,
            ],
          },
          createdAt: { gte: monthStart },
        },
        _sum: { grandTotal: true },
      }),
    ]);

  return {
    openOrders,
    waitingDelivery,
    receivedToday,
    purchaseValueThisMonth: toNumber(monthValue._sum.grandTotal),
  };
}

export async function getPurchaseOrders(params: GetPurchaseOrdersParams) {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const sort = params.sort ?? "createdAt";
  const order = params.order ?? "desc";
  const search = params.search?.trim();

  const where: Prisma.PurchaseOrderWhereInput = {
    organizationId: params.organizationId,
    ...(params.status ? { status: params.status } : {}),
    ...(params.supplierId ? { supplierId: params.supplierId } : {}),
    ...(params.locationId ? { locationId: params.locationId } : {}),
    ...(params.dateFrom || params.dateTo
      ? {
          expectedDeliveryDate: {
            ...(params.dateFrom ? { gte: parseDate(params.dateFrom)! } : {}),
            ...(params.dateTo ? { lte: parseDate(params.dateTo)! } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { orderNumber: { contains: search, mode: "insensitive" } },
            { referenceNumber: { contains: search, mode: "insensitive" } },
            { supplier: { companyName: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, orders] = await Promise.all([
    prisma.purchaseOrder.count({ where }),
    prisma.purchaseOrder.findMany({
      where,
      include: orderInclude,
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    orders: orders.map((o) =>
      serializePurchaseOrder(o as PurchaseOrderWithRelations),
    ),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getPurchaseOrderById(
  organizationId: string,
  orderId: string,
): Promise<SerializedPurchaseOrder | null> {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, organizationId },
    include: {
      ...orderInclude,
      goodsReceipts: {
        select: {
          id: true,
          receiptNumber: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return order
    ? serializePurchaseOrder(order as PurchaseOrderWithRelations, true)
    : null;
}

export async function getPurchaseOrderFormOptions(organizationId: string) {
  const [suppliers, locations, products] = await Promise.all([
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
        vatRate: true,
        locationId: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    suppliers,
    locations,
    products: products.map((p) => ({
      ...p,
      purchasePrice: toNumber(p.purchasePrice),
      vatRate: p.vatRate ? toNumber(p.vatRate) : 0,
    })),
  };
}

export async function createPurchaseOrder(input: CreatePurchaseOrderInput) {
  if (!input.items.length) throw new Error("Items required");

  const supplier = await prisma.supplier.findFirst({
    where: { id: input.supplierId, organizationId: input.organizationId },
  });
  if (!supplier) throw new Error("Invalid supplier");

  const location = await prisma.storageLocation.findFirst({
    where: { id: input.locationId, organizationId: input.organizationId },
  });
  if (!location) throw new Error("Invalid location");

  for (const item of input.items) {
    const product = await prisma.product.findFirst({
      where: { id: item.productId, organizationId: input.organizationId },
    });
    if (!product) throw new Error(`Invalid product: ${item.productId}`);
  }

  const totals = calculateOrderTotals(input.items);
  const orderNumber = await generateOrderNumber(input.organizationId);
  const status =
    input.status === "SENT"
      ? PurchaseOrderStatus.SENT
      : PurchaseOrderStatus.DRAFT;

  const order = await prisma.purchaseOrder.create({
    data: {
      organizationId: input.organizationId,
      supplierId: input.supplierId,
      locationId: input.locationId,
      orderNumber,
      referenceNumber: input.referenceNumber ?? null,
      expectedDeliveryDate: parseDate(input.expectedDeliveryDate),
      notes: input.notes ?? null,
      status,
      subtotal: totals.subtotal,
      vatTotal: totals.vatTotal,
      discountTotal: totals.discountTotal,
      grandTotal: totals.grandTotal,
      sentAt: status === PurchaseOrderStatus.SENT ? new Date() : null,
      createdBy: input.userId,
      items: {
        create: input.items.map((item) => ({
          productId: item.productId,
          quantityOrdered: item.quantityOrdered,
          quantityReceived: 0,
          unit: item.unit,
          purchasePrice: item.purchasePrice,
          vatRate: item.vatRate,
          discount: item.discount,
          lineTotal: calculateLineTotal(
            item.quantityOrdered,
            item.purchasePrice,
            item.vatRate,
            item.discount,
          ),
        })),
      },
    },
  });

  return { id: order.id, orderNumber: order.orderNumber };
}

export async function sendPurchaseOrder(
  organizationId: string,
  orderId: string,
): Promise<void> {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, organizationId },
  });
  if (!order) throw new Error("Order not found");
  if (order.status !== PurchaseOrderStatus.DRAFT) {
    throw new Error("Only draft orders can be sent");
  }

  await prisma.purchaseOrder.update({
    where: { id: orderId },
    data: { status: PurchaseOrderStatus.SENT, sentAt: new Date() },
  });
}

export async function cancelPurchaseOrder(
  organizationId: string,
  orderId: string,
): Promise<void> {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, organizationId },
  });
  if (!order) throw new Error("Order not found");
  if (
    order.status === PurchaseOrderStatus.RECEIVED ||
    order.status === PurchaseOrderStatus.CANCELLED
  ) {
    throw new Error("Cannot cancel this order");
  }

  await prisma.purchaseOrder.update({
    where: { id: orderId },
    data: {
      status: PurchaseOrderStatus.CANCELLED,
      cancelledAt: new Date(),
    },
  });
}

export async function deletePurchaseOrder(
  organizationId: string,
  orderId: string,
): Promise<void> {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, organizationId },
  });
  if (!order) throw new Error("Order not found");
  if (order.status !== PurchaseOrderStatus.DRAFT) {
    throw new Error("Only draft orders can be deleted");
  }
  await prisma.purchaseOrder.delete({ where: { id: orderId } });
}

export async function receivePurchaseOrder(
  organizationId: string,
  userId: string,
  orderId: string,
  receiveItems: ReceivePurchaseOrderItem[],
): Promise<{ receiptId: string; receiptNumber: string }> {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, organizationId },
    include: { items: true },
  });

  if (!order) throw new Error("Order not found");
  if (!RECEIVABLE_PO_STATUSES.includes(order.status)) {
    throw new Error("Order cannot be received");
  }
  if (!receiveItems.length) throw new Error("No items to receive");

  const itemMap = new Map(order.items.map((i) => [i.id, i]));
  const lines: Array<{
    itemId: string;
    productId: string;
    quantity: number;
    unit: string;
    purchasePrice: number;
    vatRate: number;
    discount: number;
    lineTotal: number;
  }> = [];

  for (const entry of receiveItems) {
    const item = itemMap.get(entry.itemId);
    if (!item) throw new Error("Invalid item");
    const qty = entry.quantity;
    if (qty <= 0) continue;
    const remaining =
      toNumber(item.quantityOrdered) - toNumber(item.quantityReceived);
    if (qty > remaining) {
      throw new Error(`Quantity exceeds remaining for item ${item.id}`);
    }
    lines.push({
      itemId: item.id,
      productId: item.productId,
      quantity: qty,
      unit: item.unit,
      purchasePrice: toNumber(item.purchasePrice),
      vatRate: toNumber(item.vatRate),
      discount: toNumber(item.discount),
      lineTotal: calculateLineTotal(
        qty,
        toNumber(item.purchasePrice),
        toNumber(item.vatRate),
        toNumber(item.discount),
      ),
    });
  }

  if (!lines.length) throw new Error("No valid quantities");

  let subtotal = 0;
  let vatTotal = 0;
  let discountTotal = 0;
  for (const line of lines) {
    const base = line.quantity * line.purchasePrice;
    discountTotal += line.discount;
    subtotal += base - line.discount;
    vatTotal += (base - line.discount) * (line.vatRate / 100);
  }
  const grandTotal = subtotal + vatTotal;
  const receiptNumber = await generateReceiptNumber(organizationId);

  return prisma.$transaction(async (tx) => {
    const receipt = await tx.goodsReceipt.create({
      data: {
        organizationId,
        supplierId: order.supplierId,
        locationId: order.locationId,
        purchaseOrderId: order.id,
        receiptNumber,
        deliveryDate: new Date(),
        notes: `Received from PO ${order.orderNumber}`,
        status: GoodsReceiptStatus.COMPLETED,
        source: GoodsReceiptSource.MANUAL,
        subtotal,
        vatTotal,
        discountTotal,
        grandTotal,
        createdBy: userId,
        items: {
          create: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unit: line.unit,
            purchasePrice: line.purchasePrice,
            vatRate: line.vatRate,
            discount: line.discount,
            lineTotal: line.lineTotal,
          })),
        },
      },
    });

    for (const line of lines) {
      const updated = await tx.product.update({
        where: { id: line.productId },
        data: {
          currentStock: { increment: line.quantity },
          purchasePrice: line.purchasePrice,
          locationId: order.locationId,
          supplierId: order.supplierId,
        },
        select: { currentStock: true },
      });

      await tx.inventoryTransaction.create({
        data: {
          productId: line.productId,
          userId,
          locationId: order.locationId,
          goodsReceiptId: receipt.id,
          quantity: line.quantity,
          quantityIn: line.quantity,
          balanceAfter: updated.currentStock,
          referenceNumber: receiptNumber,
          type: TransactionType.IN,
          note: `PO ${order.orderNumber} → GR ${receiptNumber}`,
        },
      });

      await tx.purchaseOrderItem.update({
        where: { id: line.itemId },
        data: { quantityReceived: { increment: line.quantity } },
      });
    }

    const refreshedItems = await tx.purchaseOrderItem.findMany({
      where: { purchaseOrderId: order.id },
    });
    const allReceived = refreshedItems.every(
      (i) => toNumber(i.quantityReceived) >= toNumber(i.quantityOrdered),
    );
    const anyReceived = refreshedItems.some(
      (i) => toNumber(i.quantityReceived) > 0,
    );

    await tx.purchaseOrder.update({
      where: { id: order.id },
      data: {
        status: allReceived
          ? PurchaseOrderStatus.RECEIVED
          : anyReceived
            ? PurchaseOrderStatus.PARTIALLY_RECEIVED
            : order.status,
        receivedAt: allReceived ? new Date() : order.receivedAt,
      },
    });

    return { receiptId: receipt.id, receiptNumber: receipt.receiptNumber };
  });
}

export async function exportAllPurchaseOrders(organizationId: string) {
  const orders = await prisma.purchaseOrder.findMany({
    where: { organizationId },
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  });
  return orders.map((o) =>
    serializePurchaseOrder(o as PurchaseOrderWithRelations, true),
  );
}

export async function getProductPurchaseInfo(
  organizationId: string,
  productId: string,
): Promise<ProductPurchaseInfo> {
  const lastItem = await prisma.goodsReceiptItem.findFirst({
    where: {
      productId,
      goodsReceipt: {
        organizationId,
        status: GoodsReceiptStatus.COMPLETED,
      },
    },
    orderBy: { createdAt: "desc" },
    select: {
      purchasePrice: true,
      createdAt: true,
      goodsReceipt: {
        select: {
          deliveryDate: true,
          createdAt: true,
          supplier: { select: { companyName: true } },
        },
      },
    },
  });

  if (!lastItem) {
    return {
      lastPurchasePrice: null,
      lastSupplierName: null,
      lastPurchaseDate: null,
    };
  }

  return {
    lastPurchasePrice: toNumber(lastItem.purchasePrice),
    lastSupplierName: lastItem.goodsReceipt.supplier?.companyName ?? null,
    lastPurchaseDate:
      lastItem.goodsReceipt.deliveryDate?.toISOString().slice(0, 10) ??
      lastItem.goodsReceipt.createdAt.toISOString().slice(0, 10),
  };
}

export async function getSupplierPurchaseOrderStats(
  organizationId: string,
  supplierId: string,
): Promise<SupplierPurchaseOrderStats> {
  const [openOrders, totalOrders, valueAgg, lastOrder] = await Promise.all([
    prisma.purchaseOrder.count({
      where: {
        organizationId,
        supplierId,
        status: { in: OPEN_PO_STATUSES },
      },
    }),
    prisma.purchaseOrder.count({
      where: { organizationId, supplierId },
    }),
    prisma.purchaseOrder.aggregate({
      where: {
        organizationId,
        supplierId,
        status: {
          in: [
            PurchaseOrderStatus.SENT,
            PurchaseOrderStatus.PARTIALLY_RECEIVED,
            PurchaseOrderStatus.RECEIVED,
          ],
        },
      },
      _sum: { grandTotal: true },
    }),
    prisma.purchaseOrder.findFirst({
      where: { organizationId, supplierId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
  ]);

  return {
    openOrders,
    totalOrders,
    totalPurchasedValue: toNumber(valueAgg._sum.grandTotal),
    lastOrderDate: lastOrder?.createdAt.toISOString().slice(0, 10) ?? null,
  };
}

export function parsePurchaseOrderSearchParams(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  supplier?: string;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: string;
}) {
  const status = searchParams.status as PurchaseOrderStatus | undefined;
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q,
    status:
      status &&
      [
        "DRAFT",
        "SENT",
        "PARTIALLY_RECEIVED",
        "RECEIVED",
        "CANCELLED",
      ].includes(status)
        ? status
        : undefined,
    supplierId: searchParams.supplier,
    locationId: searchParams.location,
    dateFrom: searchParams.dateFrom,
    dateTo: searchParams.dateTo,
    sort: parsePurchaseOrderSortField(searchParams.sort),
    order: parseSortOrder(searchParams.order),
  };
}

export async function getOrganizationForExport(organizationId: string) {
  return prisma.organization.findFirst({
    where: { id: organizationId },
    select: { name: true, address: true, phone: true, email: true },
  });
}

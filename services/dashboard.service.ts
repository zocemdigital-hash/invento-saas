import { unstable_cache } from "next/cache";

import {
  GoodsReceiptStatus,
  Prisma,
  PurchaseOrderStatus,
  TransactionType,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  CHART_COLORS,
  DEFAULT_WIDGET_ORDER,
  type ActivityTimelineItem,
  type DashboardAlert,
  type DashboardChartsData,
  type DashboardDateRange,
  type DashboardFilters,
  type DashboardKpiTrend,
  type DashboardKpis,
  type DashboardLayoutConfig,
  type DashboardSearchResult,
  type DashboardWidgetId,
  type DashboardWidgetsData,
  type DailyMovementPoint,
  type DailyTransactionPoint,
  type LowStockProductItem,
} from "@/types/dashboard";
import { buildProductImagePlaceholder } from "@/types/product-import";
import { OPEN_PO_STATUSES } from "@/types/purchase-orders";
import { buildSupplierLogoPlaceholder } from "@/types/suppliers";

function toNumber(value: Prisma.Decimal | number | null | undefined): number {
  if (value == null) return 0;
  return Number(value);
}

function calcTrend(current: number, previous: number): DashboardKpiTrend {
  const changePercent =
    previous === 0
      ? current > 0
        ? 100
        : 0
      : Math.round(((current - previous) / previous) * 1000) / 10;
  return {
    value: current,
    previousValue: previous,
    changePercent,
    direction:
      changePercent > 0 ? "up" : changePercent < 0 ? "down" : "neutral",
  };
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function subDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - days);
  return d;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfPreviousMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}

function endOfPreviousMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 0, 23, 59, 59, 999);
}

export function parseDashboardFilters(params: {
  range?: string;
  dateFrom?: string;
  dateTo?: string;
  location?: string;
  category?: string;
  supplier?: string;
  txDays?: string;
}): DashboardFilters {
  const range = (["today", "7", "30", "90", "custom"].includes(params.range ?? "")
    ? params.range
    : "30") as DashboardDateRange;

  const txDays = [7, 30, 90].includes(Number(params.txDays))
    ? (Number(params.txDays) as 7 | 30 | 90)
    : 30;

  return {
    range,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    locationId: params.location,
    categoryId: params.category,
    supplierId: params.supplier,
    transactionDays: txDays,
  };
}

export function resolveDateRange(filters: DashboardFilters): {
  from: Date;
  to: Date;
} {
  const now = new Date();
  switch (filters.range) {
    case "today":
      return { from: startOfDay(now), to: endOfDay(now) };
    case "7":
      return { from: startOfDay(subDays(now, 7)), to: endOfDay(now) };
    case "90":
      return { from: startOfDay(subDays(now, 90)), to: endOfDay(now) };
    case "custom":
      return {
        from: filters.dateFrom
          ? startOfDay(new Date(filters.dateFrom))
          : startOfDay(subDays(now, 30)),
        to: filters.dateTo
          ? endOfDay(new Date(filters.dateTo))
          : endOfDay(now),
      };
    case "30":
    default:
      return { from: startOfDay(subDays(now, 30)), to: endOfDay(now) };
  }
}

function productWhere(
  organizationId: string,
  filters: DashboardFilters,
): Prisma.ProductWhereInput {
  return {
    organizationId,
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.supplierId ? { supplierId: filters.supplierId } : {}),
    ...(filters.locationId ? { locationId: filters.locationId } : {}),
  };
}

async function computeInventoryValue(
  organizationId: string,
  filters: DashboardFilters,
): Promise<number> {
  const products = await prisma.product.findMany({
    where: productWhere(organizationId, filters),
    select: { currentStock: true, purchasePrice: true },
  });
  return products.reduce(
    (sum, p) => sum + toNumber(p.currentStock) * toNumber(p.purchasePrice),
    0,
  );
}

async function computeNetInventoryChangeSince(
  organizationId: string,
  since: Date,
  filters: DashboardFilters,
): Promise<number> {
  const transactions = await prisma.inventoryTransaction.findMany({
    where: {
      createdAt: { gte: since },
      product: productWhere(organizationId, filters),
    },
    select: {
      quantity: true,
      type: true,
      product: { select: { purchasePrice: true } },
    },
  });

  return transactions.reduce((sum, tx) => {
    const value = toNumber(tx.quantity) * toNumber(tx.product.purchasePrice);
    if (tx.type === TransactionType.IN) return sum + value;
    if (tx.type === TransactionType.OUT) return sum - value;
    return sum;
  }, 0);
}

export async function getDashboardKpis(
  organizationId: string,
  filters: DashboardFilters,
): Promise<DashboardKpis> {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const prevMonthStart = startOfPreviousMonth(now);
  const prevMonthEnd = endOfPreviousMonth(now);
  const pw = productWhere(organizationId, filters);

  const [
    products,
    productCount,
    prevMonthProductCount,
    activeSuppliers,
    prevActiveSuppliers,
    categoryCount,
    prevCategoryCount,
    receivedToday,
    issuedToday,
    receivedYesterday,
    issuedYesterday,
    pendingReceipts,
    prevPendingReceipts,
    outOfStock,
    prevOutOfStock,
    inventoryValue,
    netChangeThisMonth,
    receivedThisMonth,
    receivedPrevMonth,
    movementsToday,
    movementsYesterday,
    transfersToday,
    transfersYesterday,
    adjustmentsToday,
    adjustmentsYesterday,
    openPurchaseOrders,
    prevOpenPurchaseOrders,
    ordersWaitingDelivery,
    prevOrdersWaitingDelivery,
    purchaseOrdersReceivedToday,
    purchaseOrdersReceivedYesterday,
    purchaseValueThisMonth,
    purchaseValuePrevMonth,
  ] = await Promise.all([
    prisma.product.findMany({
      where: pw,
      select: {
        currentStock: true,
        purchasePrice: true,
        minimumStock: true,
        updatedAt: true,
      },
    }),
    prisma.product.count({ where: pw }),
    prisma.product.count({
      where: { ...pw, createdAt: { lte: prevMonthEnd } },
    }),
    prisma.supplier.count({
      where: {
        organizationId,
        isActive: true,
        deletedAt: null,
        ...(filters.supplierId ? { id: filters.supplierId } : {}),
      },
    }),
    prisma.supplier.count({
      where: {
        organizationId,
        isActive: true,
        deletedAt: null,
        createdAt: { lte: prevMonthEnd },
      },
    }),
    prisma.category.count({
      where: {
        organizationId,
        ...(filters.categoryId ? { id: filters.categoryId } : {}),
      },
    }),
    prisma.category.count({
      where: {
        organizationId,
        createdAt: { lte: prevMonthEnd },
      },
    }),
    prisma.inventoryTransaction.count({
      where: {
        type: TransactionType.IN,
        createdAt: { gte: todayStart, lte: todayEnd },
        product: pw,
      },
    }),
    prisma.inventoryTransaction.count({
      where: {
        type: TransactionType.OUT,
        createdAt: { gte: todayStart, lte: todayEnd },
        product: pw,
      },
    }),
    prisma.inventoryTransaction.count({
      where: {
        type: TransactionType.IN,
        createdAt: {
          gte: startOfDay(subDays(now, 1)),
          lte: endOfDay(subDays(now, 1)),
        },
        product: pw,
      },
    }),
    prisma.inventoryTransaction.count({
      where: {
        type: TransactionType.OUT,
        createdAt: {
          gte: startOfDay(subDays(now, 1)),
          lte: endOfDay(subDays(now, 1)),
        },
        product: pw,
      },
    }),
    prisma.goodsReceipt.count({
      where: {
        organizationId,
        status: { in: [GoodsReceiptStatus.DRAFT, GoodsReceiptStatus.PENDING] },
      },
    }),
    prisma.goodsReceipt.count({
      where: {
        organizationId,
        status: { in: [GoodsReceiptStatus.DRAFT, GoodsReceiptStatus.PENDING] },
        createdAt: { lte: prevMonthEnd },
      },
    }),
    prisma.product.count({
      where: { ...pw, currentStock: { equals: 0 } },
    }),
    prisma.product.count({
      where: {
        ...pw,
        currentStock: { equals: 0 },
        updatedAt: { lte: subDays(now, 7) },
      },
    }),
    computeInventoryValue(organizationId, filters),
    computeNetInventoryChangeSince(organizationId, monthStart, filters),
    prisma.goodsReceipt.aggregate({
      where: {
        organizationId,
        status: GoodsReceiptStatus.COMPLETED,
        createdAt: { gte: monthStart },
      },
      _sum: { grandTotal: true },
    }),
    prisma.goodsReceipt.aggregate({
      where: {
        organizationId,
        status: GoodsReceiptStatus.COMPLETED,
        createdAt: { gte: prevMonthStart, lte: prevMonthEnd },
      },
      _sum: { grandTotal: true },
    }),
    prisma.inventoryTransaction.count({
      where: {
        createdAt: { gte: todayStart, lte: todayEnd },
        product: pw,
      },
    }),
    prisma.inventoryTransaction.count({
      where: {
        createdAt: {
          gte: startOfDay(subDays(now, 1)),
          lte: endOfDay(subDays(now, 1)),
        },
        product: pw,
      },
    }),
    prisma.stockTransfer.count({
      where: {
        organizationId,
        status: "RECEIVED",
        receivedAt: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.stockTransfer.count({
      where: {
        organizationId,
        status: "RECEIVED",
        receivedAt: {
          gte: startOfDay(subDays(now, 1)),
          lte: endOfDay(subDays(now, 1)),
        },
      },
    }),
    prisma.stockAdjustment.count({
      where: {
        organizationId,
        status: "COMPLETED",
        createdAt: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.stockAdjustment.count({
      where: {
        organizationId,
        status: "COMPLETED",
        createdAt: {
          gte: startOfDay(subDays(now, 1)),
          lte: endOfDay(subDays(now, 1)),
        },
      },
    }),
    prisma.purchaseOrder.count({
      where: {
        organizationId,
        status: { in: OPEN_PO_STATUSES },
      },
    }),
    prisma.purchaseOrder.count({
      where: {
        organizationId,
        status: { in: OPEN_PO_STATUSES },
        createdAt: { lte: prevMonthEnd },
      },
    }),
    prisma.purchaseOrder.count({
      where: {
        organizationId,
        status: {
          in: [
            PurchaseOrderStatus.SENT,
            PurchaseOrderStatus.PARTIALLY_RECEIVED,
          ],
        },
      },
    }),
    prisma.purchaseOrder.count({
      where: {
        organizationId,
        status: {
          in: [
            PurchaseOrderStatus.SENT,
            PurchaseOrderStatus.PARTIALLY_RECEIVED,
          ],
        },
        createdAt: { lte: prevMonthEnd },
      },
    }),
    prisma.purchaseOrder.count({
      where: {
        organizationId,
        status: PurchaseOrderStatus.RECEIVED,
        receivedAt: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.purchaseOrder.count({
      where: {
        organizationId,
        status: PurchaseOrderStatus.RECEIVED,
        receivedAt: {
          gte: startOfDay(subDays(now, 1)),
          lte: endOfDay(subDays(now, 1)),
        },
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
        createdAt: { gte: prevMonthStart, lte: prevMonthEnd },
      },
      _sum: { grandTotal: true },
    }),
  ]);

  const lowStockCount = products.filter(
    (p) =>
      toNumber(p.currentStock) > 0 &&
      toNumber(p.currentStock) <= toNumber(p.minimumStock),
  ).length;

  const prevLowStockCount = products.filter(
    (p) =>
      toNumber(p.currentStock) > 0 &&
      toNumber(p.currentStock) <= toNumber(p.minimumStock) &&
      p.updatedAt <= subDays(now, 7),
  ).length;

  const outOfStockCount = products.filter(
    (p) => toNumber(p.currentStock) === 0,
  ).length;

  const prevInventoryValue = inventoryValue - netChangeThisMonth;
  const monthReceived = toNumber(receivedThisMonth._sum.grandTotal);
  const prevMonthReceived = toNumber(receivedPrevMonth._sum.grandTotal);

  return {
    inventoryValue: calcTrend(inventoryValue, prevInventoryValue),
    totalProducts: calcTrend(productCount, prevMonthProductCount),
    activeSuppliers: calcTrend(activeSuppliers, prevActiveSuppliers),
    totalCategories: calcTrend(categoryCount, prevCategoryCount),
    goodsReceivedToday: calcTrend(receivedToday, receivedYesterday),
    goodsIssuedToday: calcTrend(issuedToday, issuedYesterday),
    pendingReceipts: calcTrend(pendingReceipts, prevPendingReceipts),
    lowStockCount: calcTrend(lowStockCount, prevLowStockCount),
    outOfStockCount: calcTrend(outOfStock, prevOutOfStock),
    inventoryValueMonthChange: calcTrend(monthReceived, prevMonthReceived),
    movementsToday: calcTrend(movementsToday, movementsYesterday),
    transfersToday: calcTrend(transfersToday, transfersYesterday),
    adjustmentsToday: calcTrend(adjustmentsToday, adjustmentsYesterday),
    openPurchaseOrders: calcTrend(openPurchaseOrders, prevOpenPurchaseOrders),
    ordersWaitingDelivery: calcTrend(
      ordersWaitingDelivery,
      prevOrdersWaitingDelivery,
    ),
    purchaseOrdersReceivedToday: calcTrend(
      purchaseOrdersReceivedToday,
      purchaseOrdersReceivedYesterday,
    ),
    purchaseValueThisMonth: calcTrend(
      toNumber(purchaseValueThisMonth._sum.grandTotal),
      toNumber(purchaseValuePrevMonth._sum.grandTotal),
    ),
  };
}

export async function getDashboardChartsData(
  organizationId: string,
  filters: DashboardFilters,
): Promise<DashboardChartsData> {
  const pw = productWhere(organizationId, filters);
  const days = filters.transactionDays ?? 30;
  const from = startOfDay(subDays(new Date(), days));

  const [products, transactions, receipts] = await Promise.all([
    prisma.product.findMany({
      where: pw,
      select: {
        id: true,
        name: true,
        sku: true,
        imageUrl: true,
        currentStock: true,
        purchasePrice: true,
        category: { select: { id: true, name: true } },
      },
    }),
    prisma.inventoryTransaction.findMany({
      where: {
        createdAt: { gte: from },
        product: pw,
      },
      select: {
        quantity: true,
        type: true,
        createdAt: true,
        productId: true,
      },
    }),
    prisma.goodsReceipt.findMany({
      where: {
        organizationId,
        status: GoodsReceiptStatus.COMPLETED,
        createdAt: { gte: startOfDay(subDays(new Date(), 30)) },
      },
      select: { createdAt: true, grandTotal: true },
    }),
  ]);

  const categoryMap = new Map<string, { name: string; value: number }>();
  for (const p of products) {
    const key = p.category.id;
    const value = toNumber(p.currentStock) * toNumber(p.purchasePrice);
    const existing = categoryMap.get(key);
    if (existing) {
      existing.value += value;
    } else {
      categoryMap.set(key, { name: p.category.name, value });
    }
  }

  const inventoryByCategory = Array.from(categoryMap.entries()).map(
    ([categoryId, data], i) => ({
      categoryId,
      categoryName: data.name,
      value: Math.round(data.value * 100) / 100,
      fill: CHART_COLORS[i % CHART_COLORS.length],
    }),
  );

  const movementMap = new Map<string, { received: number; issued: number }>();
  for (let i = 29; i >= 0; i--) {
    const d = subDays(new Date(), i);
    const key = d.toISOString().slice(0, 10);
    movementMap.set(key, { received: 0, issued: 0 });
  }

  for (const tx of transactions) {
    const key = tx.createdAt.toISOString().slice(0, 10);
    if (!movementMap.has(key)) continue;
    const entry = movementMap.get(key)!;
    if (tx.type === TransactionType.IN) {
      entry.received += toNumber(tx.quantity);
    } else if (tx.type === TransactionType.OUT) {
      entry.issued += toNumber(tx.quantity);
    }
  }

  const receivedVsIssued: DailyMovementPoint[] = Array.from(
    movementMap.entries(),
  ).map(([date, data]) => ({
    date,
    received: Math.round(data.received * 100) / 100,
    issued: Math.round(data.issued * 100) / 100,
  }));

  const txDayMap = new Map<
    string,
    { in: number; out: number; adjustment: number }
  >();
  for (let i = days - 1; i >= 0; i--) {
    const key = subDays(new Date(), i).toISOString().slice(0, 10);
    txDayMap.set(key, { in: 0, out: 0, adjustment: 0 });
  }

  for (const tx of transactions) {
    const key = tx.createdAt.toISOString().slice(0, 10);
    if (!txDayMap.has(key)) continue;
    const entry = txDayMap.get(key)!;
    const qty = toNumber(tx.quantity);
    if (tx.type === TransactionType.IN) entry.in += qty;
    else if (tx.type === TransactionType.OUT) entry.out += qty;
    else entry.adjustment += qty;
  }

  const txChart: DailyTransactionPoint[] = Array.from(txDayMap.entries()).map(
    ([date, data]) => ({ date, ...data }),
  );

  const usageMap = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === TransactionType.OUT) {
      usageMap.set(
        tx.productId,
        (usageMap.get(tx.productId) ?? 0) + toNumber(tx.quantity),
      );
    }
  }

  const topUsedProducts = products
    .map((p) => ({
      productId: p.id,
      name: p.name,
      sku: p.sku,
      imageUrl: p.imageUrl ?? buildProductImagePlaceholder(p.name),
      quantity: usageMap.get(p.id) ?? 0,
      value: 0,
    }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 10);

  const topValuableProducts = products
    .map((p) => ({
      productId: p.id,
      name: p.name,
      sku: p.sku,
      imageUrl: p.imageUrl ?? buildProductImagePlaceholder(p.name),
      value:
        Math.round(
          toNumber(p.currentStock) * toNumber(p.purchasePrice) * 100,
        ) / 100,
      quantity: toNumber(p.currentStock),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  return {
    inventoryByCategory,
    receivedVsIssued,
    transactions: txChart,
    topUsedProducts,
    topValuableProducts,
  };
}

export async function getDashboardWidgetsData(
  organizationId: string,
  filters: DashboardFilters,
): Promise<DashboardWidgetsData> {
  const pw = productWhere(organizationId, filters);
  const { from } = resolveDateRange(filters);

  const [
    lowStockRaw,
    latestReceipts,
    recentTransactions,
    recentSuppliers,
    pendingCount,
    adjustmentCount,
  ] = await Promise.all([
    prisma.product.findMany({
      where: pw,
      select: {
        id: true,
        name: true,
        sku: true,
        imageUrl: true,
        imageThumbnailUrl: true,
        currentStock: true,
        minimumStock: true,
        unit: true,
        location: { select: { name: true } },
      },
      orderBy: { currentStock: "asc" },
      take: 50,
    }),
    prisma.goodsReceipt.findMany({
      where: { organizationId },
      include: { supplier: { select: { companyName: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.inventoryTransaction.findMany({
      where: { product: pw },
      include: {
        product: { select: { name: true, unit: true } },
        location: { select: { name: true } },
        goodsReceipt: { select: { id: true, receiptNumber: true } },
        goodsIssue: { select: { id: true, issueNumber: true } },
        stockCount: { select: { id: true, countNumber: true } },
        stockTransfer: { select: { id: true, transferNumber: true } },
        stockAdjustment: { select: { id: true, adjustmentNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.supplier.findMany({
      where: { organizationId, deletedAt: null, isActive: true },
      include: {
        _count: { select: { products: true } },
        goodsReceipts: {
          where: { status: GoodsReceiptStatus.COMPLETED },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.goodsReceipt.count({
      where: {
        organizationId,
        status: { in: [GoodsReceiptStatus.DRAFT, GoodsReceiptStatus.PENDING] },
      },
    }),
    prisma.inventoryTransaction.count({
      where: {
        type: TransactionType.ADJUSTMENT,
        createdAt: { gte: from },
        product: pw,
      },
    }),
  ]);

  const lowStockProducts: LowStockProductItem[] = lowStockRaw
    .filter(
      (p) =>
        toNumber(p.currentStock) <= toNumber(p.minimumStock) ||
        toNumber(p.currentStock) === 0,
    )
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      imageUrl: p.imageUrl,
      imageThumbnailUrl:
        p.imageThumbnailUrl ??
        p.imageUrl ??
        buildProductImagePlaceholder(p.name),
      currentStock: toNumber(p.currentStock),
      minimumStock: toNumber(p.minimumStock),
      unit: p.unit,
      locationName: p.location.name,
    }));

  const outOfStockCount = lowStockRaw.filter(
    (p) => toNumber(p.currentStock) === 0,
  ).length;

  const alerts: DashboardAlert[] = [
    {
      id: "low_stock",
      type: "low_stock" as const,
      count: lowStockProducts.filter((p) => p.currentStock > 0).length,
      href: "/dashboard/inventory/low-stock",
      severity: "warning" as const,
    },
    {
      id: "out_of_stock",
      type: "out_of_stock" as const,
      count: outOfStockCount,
      href: "/dashboard/inventory/low-stock",
      severity: "destructive" as const,
    },
    {
      id: "pending_receipts",
      type: "pending_receipts" as const,
      count: pendingCount,
      href: "/dashboard/inventory/goods-receipt?status=PENDING",
      severity: "info" as const,
    },
    {
      id: "adjustments",
      type: "adjustments" as const,
      count: adjustmentCount,
      href: "/dashboard/inventory/stock-adjustments",
      severity: "default" as const,
    },
  ].filter((a) => a.count > 0);

  const activity = await getActivityTimeline(organizationId, 12);

  return {
    lowStockProducts,
    latestReceipts: latestReceipts.map((r) => ({
      id: r.id,
      receiptNumber: r.receiptNumber,
      supplierName: r.supplier?.companyName ?? null,
      grandTotal: toNumber(r.grandTotal),
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
    recentTransactions: recentTransactions.map((t) => {
      let referenceHref: string | undefined;
      let referenceNumber = t.referenceNumber ?? undefined;
      if (t.goodsReceipt) {
        referenceHref = `/dashboard/inventory/goods-receipt/${t.goodsReceipt.id}`;
        referenceNumber = t.goodsReceipt.receiptNumber;
      } else if (t.goodsIssue) {
        referenceHref = `/dashboard/inventory/goods-issue/${t.goodsIssue.id}`;
        referenceNumber = t.goodsIssue.issueNumber;
      } else if (t.stockCount) {
        referenceHref = `/dashboard/inventory/stock-count/${t.stockCount.id}`;
        referenceNumber = t.stockCount.countNumber;
      } else if (t.stockTransfer) {
        referenceHref = `/dashboard/inventory/stock-transfers/${t.stockTransfer.id}`;
        referenceNumber = t.stockTransfer.transferNumber;
      } else if (t.stockAdjustment) {
        referenceHref = `/dashboard/inventory/stock-adjustments/${t.stockAdjustment.id}`;
        referenceNumber = t.stockAdjustment.adjustmentNumber;
      }
      return {
        id: t.id,
        productName: t.product.name,
        type: t.type,
        quantity: toNumber(t.quantity),
        unit: t.product.unit,
        userId: t.userId,
        createdAt: t.createdAt.toISOString(),
        referenceNumber,
        warehouseName: t.location?.name ?? null,
        referenceHref,
      };
    }),
    recentSuppliers: recentSuppliers.map((s) => ({
      id: s.id,
      companyName: s.companyName,
      logoUrl: s.logoUrl ?? buildSupplierLogoPlaceholder(s.companyName),
      logoThumbnailUrl:
        s.logoThumbnailUrl ??
        s.logoUrl ??
        buildSupplierLogoPlaceholder(s.companyName),
      productCount: s._count.products,
      lastDeliveryDate:
        s.goodsReceipts[0]?.createdAt.toISOString() ?? null,
    })),
    alerts,
    activity,
  };
}

export async function getActivityTimeline(
  organizationId: string,
  limit = 12,
): Promise<ActivityTimelineItem[]> {
  const perSource = Math.ceil(limit / 3);

  const [products, receipts, suppliers, imports, outTx] = await Promise.all([
    prisma.product.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: perSource,
      select: { id: true, name: true, createdAt: true },
    }),
    prisma.goodsReceipt.findMany({
      where: { organizationId, status: GoodsReceiptStatus.COMPLETED },
      orderBy: { createdAt: "desc" },
      take: perSource,
      select: {
        id: true,
        receiptNumber: true,
        createdAt: true,
        supplier: { select: { companyName: true } },
      },
    }),
    prisma.supplier.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: perSource,
      select: { id: true, companyName: true, createdAt: true },
    }),
    prisma.productImportHistory.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: perSource,
      select: {
        id: true,
        fileName: true,
        importedRows: true,
        createdAt: true,
      },
    }),
    prisma.inventoryTransaction.findMany({
      where: {
        type: TransactionType.OUT,
        product: { organizationId },
      },
      orderBy: { createdAt: "desc" },
      take: perSource,
      include: { product: { select: { name: true } } },
    }),
  ]);

  const items: ActivityTimelineItem[] = [
    ...products.map((p) => ({
      id: `product-${p.id}`,
      type: "product_created" as const,
      title: p.name,
      description: "product_created",
      createdAt: p.createdAt.toISOString(),
      href: `/dashboard/products/${p.id}`,
    })),
    ...receipts.map((r) => ({
      id: `receipt-${r.id}`,
      type: "receipt_completed" as const,
      title: r.receiptNumber,
      description: r.supplier?.companyName ?? "receipt_completed",
      createdAt: r.createdAt.toISOString(),
      href: `/dashboard/inventory/goods-receipt/${r.id}`,
    })),
    ...suppliers.map((s) => ({
      id: `supplier-${s.id}`,
      type: "supplier_added" as const,
      title: s.companyName,
      description: "supplier_added",
      createdAt: s.createdAt.toISOString(),
      href: `/dashboard/suppliers/${s.id}`,
    })),
    ...imports.map((i) => ({
      id: `import-${i.id}`,
      type: "bulk_import" as const,
      title: i.fileName ?? "Bulk import",
      description: `${i.importedRows} products`,
      createdAt: i.createdAt.toISOString(),
      href: "/dashboard/products/import",
    })),
    ...outTx.map((t) => ({
      id: `out-${t.id}`,
      type: "goods_issued" as const,
      title: t.product.name,
      description: `${toNumber(t.quantity)} ${t.product.name}`,
      createdAt: t.createdAt.toISOString(),
    })),
  ];

  return items
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, limit);
}

export async function searchDashboard(
  organizationId: string,
  query: string,
): Promise<DashboardSearchResult> {
  const q = query.trim();
  if (!q || q.length < 2) {
    return { products: [], suppliers: [], receipts: [], categories: [] };
  }

  const [products, suppliers, receipts, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        organizationId,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
          { barcode: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, sku: true, barcode: true },
      take: 8,
    }),
    prisma.supplier.findMany({
      where: {
        organizationId,
        deletedAt: null,
        companyName: { contains: q, mode: "insensitive" },
      },
      select: { id: true, companyName: true },
      take: 5,
    }),
    prisma.goodsReceipt.findMany({
      where: {
        organizationId,
        OR: [
          { receiptNumber: { contains: q, mode: "insensitive" } },
          { invoiceNumber: { contains: q, mode: "insensitive" } },
        ],
      },
      include: { supplier: { select: { companyName: true } } },
      take: 5,
    }),
    prisma.category.findMany({
      where: {
        organizationId,
        name: { contains: q, mode: "insensitive" },
      },
      select: { id: true, name: true },
      take: 5,
    }),
  ]);

  return {
    products,
    suppliers,
    receipts: receipts.map((r) => ({
      id: r.id,
      receiptNumber: r.receiptNumber,
      supplierName: r.supplier?.companyName ?? null,
    })),
    categories,
  };
}

export async function getFilterOptions(organizationId: string) {
  const [categories, suppliers, locations] = await Promise.all([
    prisma.category.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.supplier.findMany({
      where: { organizationId, isActive: true, deletedAt: null },
      select: { id: true, companyName: true },
      orderBy: { companyName: "asc" },
    }),
    prisma.storageLocation.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { categories, suppliers, locations };
}

export async function getDashboardLayout(
  userId: string,
  organizationId: string,
): Promise<DashboardLayoutConfig> {
  try {
    const layout = await prisma.dashboardLayout.findUnique({
      where: { userId_organizationId: { userId, organizationId } },
    });

    if (!layout) {
      return { widgetOrder: DEFAULT_WIDGET_ORDER, hiddenWidgets: [] };
    }

    const order = Array.isArray(layout.widgetOrder)
      ? (layout.widgetOrder as DashboardWidgetId[])
      : DEFAULT_WIDGET_ORDER;
    const hidden = Array.isArray(layout.hiddenWidgets)
      ? (layout.hiddenWidgets as DashboardWidgetId[])
      : [];

    return { widgetOrder: order, hiddenWidgets: hidden };
  } catch {
    return { widgetOrder: DEFAULT_WIDGET_ORDER, hiddenWidgets: [] };
  }
}

export async function saveDashboardLayout(
  userId: string,
  organizationId: string,
  config: DashboardLayoutConfig,
): Promise<void> {
  try {
    await prisma.dashboardLayout.upsert({
      where: { userId_organizationId: { userId, organizationId } },
      create: {
        userId,
        organizationId,
        widgetOrder: config.widgetOrder,
        hiddenWidgets: config.hiddenWidgets,
      },
      update: {
        widgetOrder: config.widgetOrder,
        hiddenWidgets: config.hiddenWidgets,
      },
    });
  } catch (error) {
    console.error("Failed to save dashboard layout:", error);
    throw error;
  }
}

export function getCachedDashboardKpis(
  organizationId: string,
  filters: DashboardFilters,
) {
  const key = JSON.stringify(filters);
  return unstable_cache(
    () => getDashboardKpis(organizationId, filters),
    [`dashboard-kpis-${organizationId}-${key}`],
    { revalidate: 60, tags: [`dashboard-${organizationId}`] },
  )();
}

export function getCachedDashboardCharts(
  organizationId: string,
  filters: DashboardFilters,
) {
  const key = JSON.stringify(filters);
  return unstable_cache(
    () => getDashboardChartsData(organizationId, filters),
    [`dashboard-charts-${organizationId}-${key}`],
    { revalidate: 60, tags: [`dashboard-${organizationId}`] },
  )();
}

export function getCachedDashboardWidgets(
  organizationId: string,
  filters: DashboardFilters,
) {
  const key = JSON.stringify(filters);
  return unstable_cache(
    () => getDashboardWidgetsData(organizationId, filters),
    [`dashboard-widgets-${organizationId}-${key}`],
    { revalidate: 60, tags: [`dashboard-${organizationId}`] },
  )();
}

export async function getTodaysTasks(
  organizationId: string,
): Promise<import("@/types/dashboard").TodaysTasksData> {
  const [lowStockRaw, pendingPurchaseOrders, openStockCounts, pendingGoodsReceipts] =
    await Promise.all([
      prisma.product.findMany({
        where: { organizationId },
        select: {
          id: true,
          name: true,
          sku: true,
          imageUrl: true,
          imageThumbnailUrl: true,
          currentStock: true,
          minimumStock: true,
          unit: true,
          location: { select: { name: true } },
        },
        orderBy: { currentStock: "asc" },
        take: 50,
      }),
      prisma.purchaseOrder.count({
        where: {
          organizationId,
          status: {
            in: [PurchaseOrderStatus.SENT, PurchaseOrderStatus.PARTIALLY_RECEIVED],
          },
        },
      }),
      prisma.stockCount.count({
        where: {
          organizationId,
          status: { in: ["DRAFT", "IN_PROGRESS"] },
        },
      }),
      prisma.goodsReceipt.count({
        where: {
          organizationId,
          status: { in: [GoodsReceiptStatus.DRAFT, GoodsReceiptStatus.PENDING] },
        },
      }),
    ]);

  const lowStockProducts = lowStockRaw
    .filter((p) => Number(p.currentStock) <= Number(p.minimumStock))
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      imageUrl: p.imageUrl,
      imageThumbnailUrl: p.imageThumbnailUrl,
      currentStock: Number(p.currentStock),
      minimumStock: Number(p.minimumStock),
      unit: p.unit,
      locationName: p.location.name,
    }));

  return {
    lowStockProducts,
    pendingPurchaseOrders,
    openStockCounts,
    pendingGoodsReceipts,
  };
}

export function getCachedTodaysTasks(organizationId: string) {
  return unstable_cache(
    () => getTodaysTasks(organizationId),
    [`dashboard-todays-tasks-${organizationId}`],
    { revalidate: 60, tags: [`dashboard-${organizationId}`] },
  )();
}

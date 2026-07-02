import {
  GoodsReceiptStatus,
  StockCountStatus,
  TransactionType,
} from "@prisma/client";
import { subDays } from "@/lib/date-utils";

import { prisma } from "@/lib/prisma";

function toNum(value: { toString(): string } | number | null | undefined): number {
  if (value == null) return 0;
  return Number(value);
}

export type AiOrgSnapshot = {
  productCount: number;
  supplierCount: number;
  warehouseCount: number;
  inventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  goodsReceivedToday: number;
  goodsIssuedToday: number;
  transfersToday: number;
  openStockCounts: number;
  pendingPurchaseOrders: number;
  pendingReceipts: number;
  isEmpty: boolean;
  topLowStock: Array<{
    id: string;
    name: string;
    currentStock: number;
    minimumStock: number;
    unit: string;
  }>;
  recentIssueVolume: Map<string, number>;
  avgDailyConsumption: Map<string, number>;
};

export async function buildAiOrgSnapshot(
  organizationId: string,
): Promise<AiOrgSnapshot> {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const thirtyDaysAgo = subDays(new Date(), 30);

  const products = await prisma.product.findMany({
    where: { organizationId },
    select: {
      id: true,
      name: true,
      currentStock: true,
      minimumStock: true,
      purchasePrice: true,
      unit: true,
    },
  });

  let inventoryValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  const topLowStock: AiOrgSnapshot["topLowStock"] = [];

  for (const p of products) {
    const stock = toNum(p.currentStock);
    const min = toNum(p.minimumStock);
    const price = toNum(p.purchasePrice);
    inventoryValue += stock * price;
    if (stock <= 0) outOfStockCount++;
    else if (stock < min) {
      lowStockCount++;
      topLowStock.push({
        id: p.id,
        name: p.name,
        currentStock: stock,
        minimumStock: min,
        unit: p.unit,
      });
    }
  }

  topLowStock.sort(
    (a, b) =>
      a.currentStock / Math.max(a.minimumStock, 1) -
      b.currentStock / Math.max(b.minimumStock, 1),
  );

  const [
    supplierCount,
    warehouseCount,
    goodsReceivedToday,
    goodsIssuedToday,
    transfersToday,
    openStockCounts,
    pendingPurchaseOrders,
    pendingReceipts,
    issueTx,
  ] = await Promise.all([
    prisma.supplier.count({
      where: { organizationId, deletedAt: null, isActive: true },
    }),
    prisma.storageLocation.count({ where: { organizationId } }),
    prisma.inventoryTransaction.count({
      where: {
        type: TransactionType.IN,
        createdAt: { gte: todayStart },
        product: { organizationId },
      },
    }),
    prisma.inventoryTransaction.count({
      where: {
        type: TransactionType.OUT,
        createdAt: { gte: todayStart },
        product: { organizationId },
      },
    }),
    prisma.stockTransfer.count({
      where: {
        organizationId,
        receivedAt: { gte: todayStart },
      },
    }),
    prisma.stockCount.count({
      where: {
        organizationId,
        status: { in: [StockCountStatus.DRAFT, StockCountStatus.IN_PROGRESS] },
      },
    }),
    prisma.purchaseOrder.count({
      where: { organizationId, status: "SENT" },
    }),
    prisma.goodsReceipt.count({
      where: {
        organizationId,
        status: { in: [GoodsReceiptStatus.DRAFT, GoodsReceiptStatus.PENDING] },
      },
    }),
    prisma.inventoryTransaction.findMany({
      where: {
        type: TransactionType.OUT,
        createdAt: { gte: thirtyDaysAgo },
        product: { organizationId },
      },
      select: { productId: true, quantity: true },
    }),
  ]);

  const recentIssueVolume = new Map<string, number>();
  for (const tx of issueTx) {
    recentIssueVolume.set(
      tx.productId,
      (recentIssueVolume.get(tx.productId) ?? 0) + toNum(tx.quantity),
    );
  }

  const avgDailyConsumption = new Map<string, number>();
  for (const [productId, total] of recentIssueVolume) {
    avgDailyConsumption.set(productId, total / 30);
  }

  return {
    productCount: products.length,
    supplierCount,
    warehouseCount,
    inventoryValue: Math.round(inventoryValue * 100) / 100,
    lowStockCount,
    outOfStockCount,
    goodsReceivedToday,
    goodsIssuedToday,
    transfersToday,
    openStockCounts,
    pendingPurchaseOrders,
    pendingReceipts,
    isEmpty: products.length === 0,
    topLowStock: topLowStock.slice(0, 8),
    recentIssueVolume,
    avgDailyConsumption,
  };
}

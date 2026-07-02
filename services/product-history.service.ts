import { GoodsIssueStatus, TransactionType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type { ProductHistoryEntry } from "@/types/goods-issues";

function toNumber(value: { toString(): string } | number): number {
  return Number(value);
}

export async function getProductInventoryHistory(
  organizationId: string,
  productId: string,
): Promise<ProductHistoryEntry[]> {
  const product = await prisma.product.findFirst({
    where: { id: productId, organizationId },
    select: { id: true },
  });
  if (!product) return [];

  const transactions = await prisma.inventoryTransaction.findMany({
    where: { productId },
    orderBy: { createdAt: "asc" },
    include: {
      goodsReceipt: { select: { id: true, receiptNumber: true } },
      goodsIssue: { select: { id: true, issueNumber: true } },
      stockCount: { select: { id: true, countNumber: true } },
      stockTransfer: { select: { id: true, transferNumber: true } },
      stockAdjustment: { select: { id: true, adjustmentNumber: true } },
    },
  });

  const events: Array<
    ProductHistoryEntry & { sortDate: Date; ledgerBalance?: number | null }
  > = [];

  for (const tx of transactions) {
    const qty = toNumber(tx.quantity);
    const isIn = tx.type === TransactionType.IN;
    const isOut = tx.type === TransactionType.OUT;

    let type: ProductHistoryEntry["type"] = "adjustment";
    let reference = "Adjustment";
    let referenceId = tx.id;
    let href: string | undefined;

    if (tx.goodsReceipt) {
      type = "receipt";
      reference = tx.goodsReceipt.receiptNumber;
      referenceId = tx.goodsReceipt.id;
      href = `/dashboard/inventory/goods-receipt/${tx.goodsReceipt.id}`;
    } else if (tx.goodsIssue) {
      type = "issue";
      reference = tx.goodsIssue.issueNumber;
      referenceId = tx.goodsIssue.id;
      href = `/dashboard/inventory/goods-issue/${tx.goodsIssue.id}`;
    } else if (tx.stockCount) {
      type = "adjustment";
      reference = tx.stockCount.countNumber;
      referenceId = tx.stockCount.id;
      href = `/dashboard/inventory/stock-count/${tx.stockCount.id}`;
    } else if (tx.stockTransfer) {
      type = "adjustment";
      reference = tx.stockTransfer.transferNumber;
      referenceId = tx.stockTransfer.id;
      href = `/dashboard/inventory/stock-transfers/${tx.stockTransfer.id}`;
    } else if (tx.stockAdjustment) {
      type = "adjustment";
      reference = tx.stockAdjustment.adjustmentNumber;
      referenceId = tx.stockAdjustment.id;
      href = `/dashboard/inventory/stock-adjustments/${tx.stockAdjustment.id}`;
    } else if (tx.referenceNumber) {
      reference = tx.referenceNumber;
    }

    events.push({
      id: tx.id,
      date: tx.createdAt.toISOString(),
      sortDate: tx.createdAt,
      type,
      reference,
      referenceId,
      quantity: qty,
      direction: isIn ? "in" : isOut ? "out" : qty >= 0 ? "in" : "out",
      balance: 0,
      userId: tx.userId,
      href,
      ledgerBalance: tx.balanceAfter != null ? toNumber(tx.balanceAfter) : null,
    });
  }

  events.sort((a, b) => a.sortDate.getTime() - b.sortDate.getTime());

  let balance = 0;
  return events.map(({ sortDate: _sortDate, ledgerBalance, ...entry }) => {
    if (ledgerBalance != null) {
      balance = ledgerBalance;
    } else {
      balance += entry.direction === "in" ? entry.quantity : -entry.quantity;
    }
    return { ...entry, balance: Math.round(balance * 1000) / 1000 };
  });
}

export async function getProductMovementSummary(
  organizationId: string,
  productId: string,
) {
  const [receiptCount, issueCount, currentProduct] = await Promise.all([
    prisma.goodsReceiptItem.count({
      where: {
        productId,
        goodsReceipt: { organizationId, status: "COMPLETED" },
      },
    }),
    prisma.goodsIssueItem.count({
      where: {
        productId,
        goodsIssue: { organizationId, status: GoodsIssueStatus.COMPLETED },
      },
    }),
    prisma.product.findFirst({
      where: { id: productId, organizationId },
      select: { currentStock: true },
    }),
  ]);

  return {
    receiptCount,
    issueCount,
    currentStock: currentProduct ? toNumber(currentProduct.currentStock) : 0,
  };
}

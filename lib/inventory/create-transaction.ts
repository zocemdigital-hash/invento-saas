import { Prisma, TransactionType } from "@prisma/client";

type TxClient = Prisma.TransactionClient;

export interface CreateLedgerTransactionInput {
  productId: string;
  userId: string;
  type: TransactionType;
  quantity: number;
  locationId?: string | null;
  note?: string;
  referenceNumber?: string;
  goodsReceiptId?: string;
  goodsIssueId?: string;
  stockCountId?: string;
  stockTransferId?: string;
  stockAdjustmentId?: string;
  /** When true, updates product.currentStock (default true for IN/OUT/ADJUSTMENT) */
  affectsStock?: boolean;
  /** Signed quantity change for stock update */
  stockDelta?: number;
}

function toNumber(value: Prisma.Decimal | number): number {
  return Number(value);
}

export async function createLedgerTransaction(
  tx: TxClient,
  input: CreateLedgerTransactionInput,
) {
  const qty = Math.abs(input.quantity);
  const affectsStock = input.affectsStock ?? true;
  const stockDelta =
    input.stockDelta ??
    (input.type === TransactionType.IN
      ? qty
      : input.type === TransactionType.OUT
        ? -qty
        : input.quantity);

  let balanceAfter: number | null = null;

  if (affectsStock && stockDelta !== 0) {
    const updated = await tx.product.update({
      where: { id: input.productId },
      data: { currentStock: { increment: stockDelta } },
      select: { currentStock: true },
    });
    balanceAfter = toNumber(updated.currentStock);
  } else {
    const product = await tx.product.findUnique({
      where: { id: input.productId },
      select: { currentStock: true },
    });
    balanceAfter = product ? toNumber(product.currentStock) : null;
  }

  const quantityIn =
    input.type === TransactionType.IN ||
    (input.type === TransactionType.ADJUSTMENT && stockDelta > 0)
      ? qty
      : null;
  const quantityOut =
    input.type === TransactionType.OUT ||
    (input.type === TransactionType.ADJUSTMENT && stockDelta < 0)
      ? qty
      : null;

  return tx.inventoryTransaction.create({
    data: {
      productId: input.productId,
      userId: input.userId,
      locationId: input.locationId ?? null,
      type: input.type,
      quantity: qty,
      quantityIn,
      quantityOut,
      balanceAfter,
      referenceNumber: input.referenceNumber ?? null,
      note: input.note ?? null,
      goodsReceiptId: input.goodsReceiptId ?? null,
      goodsIssueId: input.goodsIssueId ?? null,
      stockCountId: input.stockCountId ?? null,
      stockTransferId: input.stockTransferId ?? null,
      stockAdjustmentId: input.stockAdjustmentId ?? null,
    },
  });
}

export async function generateDocumentNumber(
  tx: TxClient,
  table: "stockCount" | "stockTransfer" | "stockAdjustment",
  organizationId: string,
  prefix: string,
): Promise<string> {
  const today = new Date();
  const datePrefix = `${prefix}-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;

  let count = 0;
  if (table === "stockCount") {
    count = await tx.stockCount.count({
      where: { organizationId, countNumber: { startsWith: datePrefix } },
    });
  } else if (table === "stockTransfer") {
    count = await tx.stockTransfer.count({
      where: { organizationId, transferNumber: { startsWith: datePrefix } },
    });
  } else {
    count = await tx.stockAdjustment.count({
      where: { organizationId, adjustmentNumber: { startsWith: datePrefix } },
    });
  }

  return `${datePrefix}-${String(count + 1).padStart(4, "0")}`;
}

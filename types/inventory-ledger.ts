import type { TransactionType } from "@prisma/client";

export type LedgerReferenceType =
  | "GOODS_RECEIPT"
  | "GOODS_ISSUE"
  | "STOCK_COUNT"
  | "STOCK_TRANSFER"
  | "STOCK_ADJUSTMENT"
  | "ADJUSTMENT";

export type LedgerEntry = {
  id: string;
  date: string;
  productId: string;
  productName: string;
  productSku: string | null;
  warehouseId: string | null;
  warehouseName: string;
  transactionType: TransactionType;
  referenceType: LedgerReferenceType;
  quantityIn: number | null;
  quantityOut: number | null;
  balanceAfter: number | null;
  reference: string;
  referenceHref?: string;
  userId: string;
  notes: string | null;
};

export const LEDGER_REFERENCE_TYPES: LedgerReferenceType[] = [
  "GOODS_RECEIPT",
  "GOODS_ISSUE",
  "STOCK_COUNT",
  "STOCK_TRANSFER",
  "STOCK_ADJUSTMENT",
  "ADJUSTMENT",
];

export const LEDGER_TRANSACTION_TYPES: TransactionType[] = [
  "IN",
  "OUT",
  "ADJUSTMENT",
];

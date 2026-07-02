import type {
  StockTransfer,
  StockTransferItem,
  StockTransferStatus,
  Product,
} from "@prisma/client";

export type StockTransferSortField = "createdAt" | "transferNumber";

export type StockTransferItemWithProduct = StockTransferItem & {
  product: Pick<
    Product,
    "id" | "name" | "sku" | "barcode" | "unit" | "currentStock" | "purchasePrice" | "locationId"
  >;
};

export type StockTransferWithRelations = StockTransfer & {
  items: StockTransferItemWithProduct[];
  sourceLocation: { id: string; name: string };
  destinationLocation: { id: string; name: string };
  _count?: { items: number };
};

export type SerializedStockTransferItem = {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  quantity: number;
  unit: string;
  costPrice: number;
  currentStock?: number;
};

export type SerializedStockTransfer = Omit<
  StockTransfer,
  "sentAt" | "receivedAt" | "isDemo"
> & {
  sentAt: string | null;
  receivedAt: string | null;
  sourceLocationName: string;
  destinationLocationName: string;
  itemCount: number;
  items?: SerializedStockTransferItem[];
};

export type StockTransferStats = {
  pendingTransfers: number;
  sentToday: number;
  receivedToday: number;
};

export type StockTransferFormItem = {
  productId: string;
  quantity: number;
  unit: string;
  costPrice: number;
};

export type StockTransferFormValues = {
  sourceLocationId: string;
  destinationLocationId: string;
  notes?: string;
  items: StockTransferFormItem[];
  status: "DRAFT" | "SENT" | "RECEIVED";
};

export const STOCK_TRANSFER_SORT_FIELDS: StockTransferSortField[] = [
  "createdAt",
  "transferNumber",
];

export function parseStockTransferSortField(
  value: string | undefined,
): StockTransferSortField {
  if (
    value &&
    STOCK_TRANSFER_SORT_FIELDS.includes(value as StockTransferSortField)
  ) {
    return value as StockTransferSortField;
  }
  return "createdAt";
}

export function serializeStockTransfer(
  transfer: StockTransferWithRelations,
  includeItems = false,
): SerializedStockTransfer {
  return {
    id: transfer.id,
    organizationId: transfer.organizationId,
    transferNumber: transfer.transferNumber,
    sourceLocationId: transfer.sourceLocationId,
    destinationLocationId: transfer.destinationLocationId,
    sourceLocationName: transfer.sourceLocation.name,
    destinationLocationName: transfer.destinationLocation.name,
    status: transfer.status,
    notes: transfer.notes,
    sentAt: transfer.sentAt?.toISOString() ?? null,
    receivedAt: transfer.receivedAt?.toISOString() ?? null,
    createdBy: transfer.createdBy,
    createdAt: transfer.createdAt,
    updatedAt: transfer.updatedAt,
    itemCount: transfer._count?.items ?? transfer.items?.length ?? 0,
    ...(includeItems && transfer.items
      ? {
          items: transfer.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            productName: item.product.name,
            productSku: item.product.sku,
            quantity: Number(item.quantity),
            unit: item.unit,
            costPrice: Number(item.costPrice),
            currentStock: Number(item.product.currentStock),
          })),
        }
      : {}),
  };
}

export const STOCK_TRANSFER_STATUSES: StockTransferStatus[] = [
  "DRAFT",
  "SENT",
  "RECEIVED",
  "CANCELLED",
];

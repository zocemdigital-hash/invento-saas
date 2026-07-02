import type {
  StockAdjustment,
  StockAdjustmentItem,
  StockAdjustmentReason,
  StockAdjustmentStatus,
  Product,
} from "@prisma/client";

export type StockAdjustmentSortField = "createdAt" | "adjustmentNumber" | "grandTotal";

export type StockAdjustmentItemWithProduct = StockAdjustmentItem & {
  product: Pick<
    Product,
    "id" | "name" | "sku" | "barcode" | "unit" | "currentStock" | "purchasePrice"
  >;
};

export type StockAdjustmentWithRelations = StockAdjustment & {
  items: StockAdjustmentItemWithProduct[];
  location: { id: string; name: string };
  _count?: { items: number };
};

export type SerializedStockAdjustmentItem = {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  quantityChange: number;
  quantityBefore: number;
  unit: string;
  costPrice: number;
  lineTotal: number;
};

export type SerializedStockAdjustment = Omit<StockAdjustment, "grandTotal" | "isDemo"> & {
  grandTotal: number;
  locationName: string;
  itemCount: number;
  items?: SerializedStockAdjustmentItem[];
};

export type StockAdjustmentStats = {
  pendingAdjustments: number;
  completedToday: number;
  totalValueToday: number;
};

export type StockAdjustmentFormItem = {
  productId: string;
  quantityChange: number;
  unit: string;
  costPrice: number;
};

export type StockAdjustmentFormValues = {
  locationId: string;
  reason: StockAdjustmentReason;
  employeeName: string;
  notes?: string;
  items: StockAdjustmentFormItem[];
  status: "DRAFT" | "COMPLETED";
};

export const STOCK_ADJUSTMENT_REASONS: StockAdjustmentReason[] = [
  "INVENTORY_DIFFERENCE",
  "DAMAGE",
  "EXPIRED",
  "THEFT",
  "MANUAL_CORRECTION",
  "OTHER",
];

export const STOCK_ADJUSTMENT_SORT_FIELDS: StockAdjustmentSortField[] = [
  "createdAt",
  "adjustmentNumber",
  "grandTotal",
];

export function parseStockAdjustmentSortField(
  value: string | undefined,
): StockAdjustmentSortField {
  if (
    value &&
    STOCK_ADJUSTMENT_SORT_FIELDS.includes(value as StockAdjustmentSortField)
  ) {
    return value as StockAdjustmentSortField;
  }
  return "createdAt";
}

export function calculateAdjustmentLineTotal(
  quantityChange: number,
  costPrice: number,
): number {
  return Math.round(Math.abs(quantityChange) * costPrice * 100) / 100;
}

export function calculateAdjustmentGrandTotal(
  items: Array<{ quantityChange: number; costPrice: number }>,
): number {
  return items.reduce(
    (sum, item) =>
      sum + calculateAdjustmentLineTotal(item.quantityChange, item.costPrice),
    0,
  );
}

export function serializeStockAdjustment(
  adjustment: StockAdjustmentWithRelations,
  includeItems = false,
): SerializedStockAdjustment {
  return {
    id: adjustment.id,
    organizationId: adjustment.organizationId,
    locationId: adjustment.locationId,
    locationName: adjustment.location.name,
    adjustmentNumber: adjustment.adjustmentNumber,
    reason: adjustment.reason,
    status: adjustment.status,
    employeeName: adjustment.employeeName,
    notes: adjustment.notes,
    grandTotal: Number(adjustment.grandTotal),
    createdBy: adjustment.createdBy,
    createdAt: adjustment.createdAt,
    updatedAt: adjustment.updatedAt,
    itemCount: adjustment._count?.items ?? adjustment.items?.length ?? 0,
    ...(includeItems && adjustment.items
      ? {
          items: adjustment.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            productName: item.product.name,
            productSku: item.product.sku,
            quantityChange: Number(item.quantityChange),
            quantityBefore: Number(item.quantityBefore),
            unit: item.unit,
            costPrice: Number(item.costPrice),
            lineTotal: Number(item.lineTotal),
          })),
        }
      : {}),
  };
}

export const STOCK_ADJUSTMENT_STATUSES: StockAdjustmentStatus[] = [
  "DRAFT",
  "COMPLETED",
  "CANCELLED",
];

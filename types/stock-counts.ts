import type {
  StockCount,
  StockCountItem,
  StockCountStatus,
  Product,
} from "@prisma/client";

export type StockCountSortField = "createdAt" | "countNumber" | "totalVarianceValue";

export type StockCountItemWithProduct = StockCountItem & {
  product: Pick<
    Product,
    "id" | "name" | "sku" | "barcode" | "unit" | "currentStock" | "purchasePrice"
  >;
};

export type StockCountWithRelations = StockCount & {
  items: StockCountItemWithProduct[];
  location: { id: string; name: string };
  _count?: { items: number };
};

export type SerializedStockCountItem = {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  productBarcode: string | null;
  expectedQuantity: number;
  countedQuantity: number | null;
  difference: number | null;
  unit: string;
  costPrice: number;
  varianceValue: number | null;
};

export type SerializedStockCount = Omit<
  StockCount,
  "totalVarianceValue" | "completedAt" | "isDemo"
> & {
  totalVarianceValue: number;
  completedAt: string | null;
  locationName: string;
  itemCount: number;
  items?: SerializedStockCountItem[];
};

export type StockCountStats = {
  activeCounts: number;
  completedToday: number;
  totalVarianceToday: number;
};

export type StockCountFormItem = {
  productId: string;
  expectedQuantity: number;
  countedQuantity?: number;
  unit: string;
  costPrice: number;
};

export type StockCountFormValues = {
  locationId: string;
  employeeName: string;
  notes?: string;
  employeeSignature?: string;
  items: StockCountFormItem[];
  status: "DRAFT" | "IN_PROGRESS" | "COMPLETED";
};

export const STOCK_COUNT_SORT_FIELDS: StockCountSortField[] = [
  "createdAt",
  "countNumber",
  "totalVarianceValue",
];

export function parseStockCountSortField(
  value: string | undefined,
): StockCountSortField {
  if (value && STOCK_COUNT_SORT_FIELDS.includes(value as StockCountSortField)) {
    return value as StockCountSortField;
  }
  return "createdAt";
}

export function serializeStockCount(
  count: StockCountWithRelations,
  includeItems = false,
): SerializedStockCount {
  return {
    id: count.id,
    organizationId: count.organizationId,
    locationId: count.locationId,
    locationName: count.location.name,
    countNumber: count.countNumber,
    status: count.status,
    employeeName: count.employeeName,
    notes: count.notes,
    employeeSignature: count.employeeSignature,
    totalVarianceValue: Number(count.totalVarianceValue),
    completedAt: count.completedAt?.toISOString() ?? null,
    createdBy: count.createdBy,
    createdAt: count.createdAt,
    updatedAt: count.updatedAt,
    itemCount: count._count?.items ?? count.items?.length ?? 0,
    ...(includeItems && count.items
      ? {
          items: count.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            productName: item.product.name,
            productSku: item.product.sku,
            productBarcode: item.product.barcode,
            expectedQuantity: Number(item.expectedQuantity),
            countedQuantity: item.countedQuantity
              ? Number(item.countedQuantity)
              : null,
            difference: item.difference ? Number(item.difference) : null,
            unit: item.unit,
            costPrice: Number(item.costPrice),
            varianceValue: item.varianceValue
              ? Number(item.varianceValue)
              : null,
          })),
        }
      : {}),
  };
}

export const STOCK_COUNT_STATUSES: StockCountStatus[] = [
  "DRAFT",
  "IN_PROGRESS",
  "COMPLETED",
];

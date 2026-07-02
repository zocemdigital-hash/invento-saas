import type {
  GoodsReceipt,
  GoodsReceiptItem,
  GoodsReceiptSource,
  GoodsReceiptStatus,
  Product,
  Supplier,
  StorageLocation,
} from "@prisma/client";

export type GoodsReceiptSortField = "createdAt" | "deliveryDate" | "grandTotal";

export type MatchConfidence = "high" | "medium" | "low" | "none";

export type GoodsReceiptItemWithProduct = GoodsReceiptItem & {
  product: Pick<Product, "id" | "name" | "sku" | "barcode" | "unit">;
};

export type GoodsReceiptWithRelations = GoodsReceipt & {
  supplier: Pick<Supplier, "id" | "companyName"> | null;
  location: Pick<StorageLocation, "id" | "name">;
  items: GoodsReceiptItemWithProduct[];
  _count?: { items: number };
};

export type SerializedGoodsReceiptItem = {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  productBarcode: string | null;
  quantity: number;
  unit: string;
  purchasePrice: number;
  vatRate: number;
  discount: number;
  lineTotal: number;
};

export type SerializedGoodsReceipt = Omit<
  GoodsReceipt,
  "subtotal" | "vatTotal" | "discountTotal" | "grandTotal" | "invoiceDate" | "deliveryDate" | "isDemo"
> & {
  subtotal: number;
  vatTotal: number;
  discountTotal: number;
  grandTotal: number;
  invoiceDate: string | null;
  deliveryDate: string | null;
  supplierName: string | null;
  locationName: string;
  itemCount: number;
  items?: SerializedGoodsReceiptItem[];
};

export type GoodsReceiptStats = {
  todaysReceipts: number;
  totalValueToday: number;
  pendingReceipts: number;
  productsReceivedToday: number;
};

export type GoodsReceiptFormItem = {
  productId: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  vatRate: number;
  discount: number;
};

export type GoodsReceiptFormValues = {
  supplierId?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  deliveryDate?: string;
  locationId: string;
  notes?: string;
  items: GoodsReceiptFormItem[];
  status: "DRAFT" | "COMPLETED";
};

export type ExtractedInvoiceLine = {
  name: string;
  sku?: string;
  barcode?: string;
  quantity: number;
  unit?: string;
  purchasePrice: number;
  vatRate?: number;
  discount?: number;
  lineTotal?: number;
};

export type ExtractedInvoice = {
  supplierName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  deliveryDate?: string;
  subtotal?: number;
  vatTotal?: number;
  grandTotal?: number;
  lines: ExtractedInvoiceLine[];
};

export type MatchedInvoiceLine = ExtractedInvoiceLine & {
  matchConfidence: MatchConfidence;
  matchScore: number;
  matchedProductId?: string;
  matchedProductName?: string;
  action: "auto" | "confirm" | "create" | "skip" | "map";
  mapToProductId?: string;
};

export type InvoiceImportPreview = {
  extracted: ExtractedInvoice;
  lines: MatchedInvoiceLine[];
  supplierMatch?: { id: string; companyName: string } | null;
  supplierAction: "existing" | "create";
  newSupplierName?: string;
};

export type ExcelPreviewRow = {
  rowNumber: number;
  sku?: string;
  barcode?: string;
  name: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  vatRate: number;
  discount: number;
  productId?: string;
  errors: string[];
  warnings: string[];
};

export type ExcelImportPreview = {
  rows: ExcelPreviewRow[];
  validCount: number;
  errorCount: number;
  warningCount: number;
};

export const GOODS_RECEIPT_SORT_FIELDS: GoodsReceiptSortField[] = [
  "createdAt",
  "deliveryDate",
  "grandTotal",
];

export const GOODS_RECEIPT_STATUSES: GoodsReceiptStatus[] = [
  "DRAFT",
  "PENDING",
  "COMPLETED",
  "CANCELLED",
];

export const GOODS_RECEIPT_SOURCES: GoodsReceiptSource[] = [
  "MANUAL",
  "AI_INVOICE",
  "EXCEL",
];

export function serializeGoodsReceiptItem(
  item: GoodsReceiptItemWithProduct,
): SerializedGoodsReceiptItem {
  return {
    id: item.id,
    productId: item.productId,
    productName: item.product.name,
    productSku: item.product.sku,
    productBarcode: item.product.barcode,
    quantity: Number(item.quantity),
    unit: item.unit,
    purchasePrice: Number(item.purchasePrice),
    vatRate: Number(item.vatRate),
    discount: Number(item.discount),
    lineTotal: Number(item.lineTotal),
  };
}

export function serializeGoodsReceipt(
  receipt: GoodsReceiptWithRelations,
  includeItems = false,
): SerializedGoodsReceipt {
  return {
    ...receipt,
    subtotal: Number(receipt.subtotal),
    vatTotal: Number(receipt.vatTotal),
    discountTotal: Number(receipt.discountTotal),
    grandTotal: Number(receipt.grandTotal),
    invoiceDate: receipt.invoiceDate
      ? receipt.invoiceDate.toISOString().slice(0, 10)
      : null,
    deliveryDate: receipt.deliveryDate
      ? receipt.deliveryDate.toISOString().slice(0, 10)
      : null,
    supplierName: receipt.supplier?.companyName ?? null,
    locationName: receipt.location.name,
    itemCount: receipt._count?.items ?? receipt.items?.length ?? 0,
    items: includeItems
      ? receipt.items.map(serializeGoodsReceiptItem)
      : undefined,
  };
}

export function calculateLineTotal(
  quantity: number,
  purchasePrice: number,
  vatRate: number,
  discount: number,
): number {
  const base = quantity * purchasePrice - discount;
  const vat = base * (vatRate / 100);
  return Math.round((base + vat) * 100) / 100;
}

export function calculateReceiptTotals(items: GoodsReceiptFormItem[]) {
  let subtotal = 0;
  let vatTotal = 0;
  let discountTotal = 0;

  for (const item of items) {
    const base = item.quantity * item.purchasePrice;
    discountTotal += item.discount;
    subtotal += base - item.discount;
    vatTotal += (base - item.discount) * (item.vatRate / 100);
  }

  const grandTotal = subtotal + vatTotal;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    vatTotal: Math.round(vatTotal * 100) / 100,
    discountTotal: Math.round(discountTotal * 100) / 100,
    grandTotal: Math.round(grandTotal * 100) / 100,
  };
}

export function parseGoodsReceiptSortField(
  value: string | undefined,
): GoodsReceiptSortField {
  if (value && GOODS_RECEIPT_SORT_FIELDS.includes(value as GoodsReceiptSortField)) {
    return value as GoodsReceiptSortField;
  }
  return "createdAt";
}

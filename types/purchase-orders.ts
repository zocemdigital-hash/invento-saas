import type {
  Product,
  PurchaseOrder,
  PurchaseOrderItem,
  PurchaseOrderStatus,
  Supplier,
  StorageLocation,
} from "@prisma/client";

export type PurchaseOrderSortField =
  | "createdAt"
  | "expectedDeliveryDate"
  | "grandTotal"
  | "orderNumber";

export type PurchaseOrderItemWithProduct = PurchaseOrderItem & {
  product: Pick<Product, "id" | "name" | "sku" | "barcode" | "unit">;
};

export type PurchaseOrderWithRelations = PurchaseOrder & {
  supplier: Pick<
    Supplier,
    | "id"
    | "companyName"
    | "contactName"
    | "email"
    | "phone"
    | "address"
    | "city"
    | "postalCode"
    | "country"
    | "vatNumber"
  >;
  location: Pick<StorageLocation, "id" | "name">;
  items: PurchaseOrderItemWithProduct[];
  _count?: { items: number };
  goodsReceipts?: Array<{
    id: string;
    receiptNumber: string;
    status: string;
    createdAt: Date;
  }>;
};

export type SerializedPurchaseOrderItem = {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  productBarcode: string | null;
  quantityOrdered: number;
  quantityReceived: number;
  quantityRemaining: number;
  unit: string;
  purchasePrice: number;
  vatRate: number;
  discount: number;
  lineTotal: number;
};

export type SerializedPurchaseOrder = Omit<
  PurchaseOrder,
  | "subtotal"
  | "vatTotal"
  | "discountTotal"
  | "grandTotal"
  | "expectedDeliveryDate"
  | "sentAt"
  | "receivedAt"
  | "cancelledAt"
  | "isDemo"
> & {
  subtotal: number;
  vatTotal: number;
  discountTotal: number;
  grandTotal: number;
  expectedDeliveryDate: string | null;
  sentAt: string | null;
  receivedAt: string | null;
  cancelledAt: string | null;
  supplierName: string;
  locationName: string;
  itemCount: number;
  items?: SerializedPurchaseOrderItem[];
  goodsReceipts?: Array<{
    id: string;
    receiptNumber: string;
    status: string;
    createdAt: string;
  }>;
};

export type PurchaseOrderStats = {
  openOrders: number;
  waitingDelivery: number;
  receivedToday: number;
  purchaseValueThisMonth: number;
};

export type PurchaseOrderFormItem = {
  productId: string;
  quantityOrdered: number;
  unit: string;
  purchasePrice: number;
  vatRate: number;
  discount: number;
};

export type PurchaseOrderFormValues = {
  supplierId: string;
  locationId: string;
  expectedDeliveryDate?: string;
  referenceNumber?: string;
  notes?: string;
  items: PurchaseOrderFormItem[];
  status: "DRAFT" | "SENT";
};

export type ReceivePurchaseOrderItem = {
  itemId: string;
  quantity: number;
};

export type ProductPurchaseInfo = {
  lastPurchasePrice: number | null;
  lastSupplierName: string | null;
  lastPurchaseDate: string | null;
};

export type SupplierPurchaseOrderStats = {
  openOrders: number;
  totalOrders: number;
  totalPurchasedValue: number;
  lastOrderDate: string | null;
};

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

export function calculateOrderTotals(items: PurchaseOrderFormItem[]) {
  let subtotal = 0;
  let vatTotal = 0;
  let discountTotal = 0;

  for (const item of items) {
    const base = item.quantityOrdered * item.purchasePrice;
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

export function toNumber(value: { toString(): string } | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === "number" ? value : Number(value.toString());
}

export function serializePurchaseOrder(
  order: PurchaseOrderWithRelations,
  includeItems = false,
): SerializedPurchaseOrder {
  const {
    items: rawItems,
    supplier,
    location,
    goodsReceipts,
    _count,
    subtotal,
    vatTotal,
    discountTotal,
    grandTotal,
    expectedDeliveryDate,
    sentAt,
    receivedAt,
    cancelledAt,
    ...rest
  } = order;

  const items = rawItems?.map((item) => ({
    id: item.id,
    productId: item.productId,
    productName: item.product.name,
    productSku: item.product.sku,
    productBarcode: item.product.barcode,
    quantityOrdered: toNumber(item.quantityOrdered),
    quantityReceived: toNumber(item.quantityReceived),
    quantityRemaining:
      toNumber(item.quantityOrdered) - toNumber(item.quantityReceived),
    unit: item.unit,
    purchasePrice: toNumber(item.purchasePrice),
    vatRate: toNumber(item.vatRate),
    discount: toNumber(item.discount),
    lineTotal: toNumber(item.lineTotal),
  }));

  return {
    ...rest,
    subtotal: toNumber(subtotal),
    vatTotal: toNumber(vatTotal),
    discountTotal: toNumber(discountTotal),
    grandTotal: toNumber(grandTotal),
    expectedDeliveryDate:
      expectedDeliveryDate?.toISOString().slice(0, 10) ?? null,
    sentAt: sentAt?.toISOString() ?? null,
    receivedAt: receivedAt?.toISOString() ?? null,
    cancelledAt: cancelledAt?.toISOString() ?? null,
    supplierName: supplier.companyName,
    locationName: location.name,
    itemCount: _count?.items ?? rawItems?.length ?? 0,
    ...(includeItems && items ? { items } : {}),
    ...(goodsReceipts
      ? {
          goodsReceipts: goodsReceipts.map((r) => ({
            id: r.id,
            receiptNumber: r.receiptNumber,
            status: r.status,
            createdAt: r.createdAt.toISOString(),
          })),
        }
      : {}),
  };
}

export function parsePurchaseOrderSortField(
  value?: string,
): PurchaseOrderSortField {
  if (
    value === "expectedDeliveryDate" ||
    value === "grandTotal" ||
    value === "orderNumber"
  ) {
    return value;
  }
  return "createdAt";
}

export const OPEN_PO_STATUSES: PurchaseOrderStatus[] = [
  "DRAFT",
  "SENT",
  "PARTIALLY_RECEIVED",
];

export const RECEIVABLE_PO_STATUSES: PurchaseOrderStatus[] = [
  "SENT",
  "PARTIALLY_RECEIVED",
];

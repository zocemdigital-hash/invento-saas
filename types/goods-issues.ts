import type {
  GoodsIssue,
  GoodsIssueDepartment,
  GoodsIssueItem,
  GoodsIssueStatus,
  Product,
} from "@prisma/client";

export type GoodsIssueSortField = "createdAt" | "issueDate" | "grandTotal";

export type GoodsIssueItemWithProduct = GoodsIssueItem & {
  product: Pick<
    Product,
    "id" | "name" | "sku" | "barcode" | "unit" | "currentStock" | "minimumStock"
  >;
};

export type GoodsIssueWithRelations = GoodsIssue & {
  items: GoodsIssueItemWithProduct[];
  _count?: { items: number };
};

export type SerializedGoodsIssueItem = {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  productBarcode: string | null;
  quantity: number;
  unit: string;
  costPrice: number;
  lineTotal: number;
  stockBefore: number;
  currentStock?: number;
  minimumStock?: number;
};

export type SerializedGoodsIssue = Omit<
  GoodsIssue,
  "grandTotal" | "issueDate" | "isDemo"
> & {
  grandTotal: number;
  issueDate: string;
  itemCount: number;
  items?: SerializedGoodsIssueItem[];
};

export type GoodsIssueStats = {
  todaysIssues: number;
  totalValueToday: number;
  pendingIssues: number;
  productsIssuedToday: number;
};

export type DepartmentConsumption = {
  department: GoodsIssueDepartment;
  totalValue: number;
  itemCount: number;
};

export type GoodsIssueFormItem = {
  productId: string;
  quantity: number;
  unit: string;
  costPrice: number;
};

export type GoodsIssueFormValues = {
  department: GoodsIssueDepartment;
  employeeName: string;
  issueDate: string;
  notes?: string;
  items: GoodsIssueFormItem[];
  status: "DRAFT" | "COMPLETED";
};

export type ProductHistoryEntry = {
  id: string;
  date: string;
  type: "receipt" | "issue" | "adjustment";
  reference: string;
  referenceId: string;
  quantity: number;
  direction: "in" | "out";
  balance: number;
  userId?: string;
  href?: string;
};

export const GOODS_ISSUE_SORT_FIELDS: GoodsIssueSortField[] = [
  "createdAt",
  "issueDate",
  "grandTotal",
];

export const GOODS_ISSUE_STATUSES: GoodsIssueStatus[] = [
  "DRAFT",
  "PENDING",
  "COMPLETED",
  "CANCELLED",
];

export const GOODS_ISSUE_DEPARTMENTS: GoodsIssueDepartment[] = [
  "KITCHEN",
  "RESTAURANT",
  "BAR",
  "HOUSEKEEPING",
  "SPA",
  "MAINTENANCE",
];

export function parseGoodsIssueSortField(
  value: string | undefined,
): GoodsIssueSortField {
  if (value && GOODS_ISSUE_SORT_FIELDS.includes(value as GoodsIssueSortField)) {
    return value as GoodsIssueSortField;
  }
  return "createdAt";
}

export function calculateIssueLineTotal(
  quantity: number,
  costPrice: number,
): number {
  return Math.round(quantity * costPrice * 100) / 100;
}

export function calculateIssueGrandTotal(
  items: Array<{ quantity: number; costPrice: number }>,
): number {
  return items.reduce(
    (sum, item) => sum + calculateIssueLineTotal(item.quantity, item.costPrice),
    0,
  );
}

export function serializeGoodsIssue(
  issue: GoodsIssueWithRelations,
  includeItems = false,
): SerializedGoodsIssue {
  return {
    id: issue.id,
    organizationId: issue.organizationId,
    issueNumber: issue.issueNumber,
    department: issue.department,
    employeeName: issue.employeeName,
    issueDate: issue.issueDate.toISOString().slice(0, 10),
    notes: issue.notes,
    status: issue.status,
    grandTotal: Number(issue.grandTotal),
    createdBy: issue.createdBy,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
    itemCount: issue._count?.items ?? issue.items?.length ?? 0,
    ...(includeItems && issue.items
      ? {
          items: issue.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            productName: item.product.name,
            productSku: item.product.sku,
            productBarcode: item.product.barcode,
            quantity: Number(item.quantity),
            unit: item.unit,
            costPrice: Number(item.costPrice),
            lineTotal: Number(item.lineTotal),
            stockBefore: Number(item.stockBefore),
            currentStock: Number(item.product.currentStock),
            minimumStock: Number(item.product.minimumStock),
          })),
        }
      : {}),
  };
}

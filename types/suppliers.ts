import type { Supplier } from "@prisma/client";

export type SupplierSortField =
  | "companyName"
  | "city"
  | "country"
  | "createdAt"
  | "isActive";

export type SortOrder = "asc" | "desc";

export const SUPPLIER_SORT_FIELDS: SupplierSortField[] = [
  "companyName",
  "city",
  "country",
  "createdAt",
  "isActive",
];

export const DEFAULT_SUPPLIER_PAGE_SIZE = 10;

export type SerializedSupplier = Omit<Supplier, "createdAt" | "updatedAt" | "deletedAt"> & {
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  productCount?: number;
};

export type SupplierProfileStats = {
  productCount: number;
  totalPurchases: number;
  totalInventoryValue: number;
  lastPurchaseDate: string | null;
  receiptCount: number;
};

export type SupplierWithStats = SerializedSupplier & SupplierProfileStats;

export type SupplierListItem = SerializedSupplier & {
  productCount: number;
};

export function serializeSupplier(
  supplier: Supplier & { _count?: { products: number } },
): SerializedSupplier {
  return {
    ...supplier,
    createdAt: supplier.createdAt.toISOString(),
    updatedAt: supplier.updatedAt.toISOString(),
    deletedAt: supplier.deletedAt?.toISOString() ?? null,
    productCount: supplier._count?.products,
  };
}

export function parseSupplierSortField(value: string | undefined): SupplierSortField {
  if (value && SUPPLIER_SORT_FIELDS.includes(value as SupplierSortField)) {
    return value as SupplierSortField;
  }
  return "companyName";
}

export function parseSortOrder(value: string | undefined): SortOrder {
  return value === "desc" ? "desc" : "asc";
}

export function parsePage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

export function buildSupplierLogoPlaceholder(companyName: string): string {
  const name = encodeURIComponent(companyName.trim() || "Supplier");
  return `https://ui-avatars.com/api/?name=${name}&background=0ea5e9&color=fff&size=128&bold=true`;
}

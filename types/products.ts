import type { Product, Category, Supplier, StorageLocation } from "@prisma/client";

export type ProductSortField = "name" | "currentStock" | "createdAt";

export type SortOrder = "asc" | "desc";

export const PRODUCT_SORT_FIELDS: ProductSortField[] = [
  "name",
  "currentStock",
  "createdAt",
];

export const DEFAULT_PAGE_SIZE = 10;

export type ProductWithRelations = Product & {
  category: Pick<Category, "id" | "name">;
  supplier: Pick<Supplier, "id" | "companyName" | "logoUrl" | "logoThumbnailUrl"> | null;
  location: Pick<StorageLocation, "id" | "name">;
};

export type SerializedProduct = Omit<
  ProductWithRelations,
  "purchasePrice" | "sellingPrice" | "minimumStock" | "currentStock" | "reorderQuantity"
> & {
  purchasePrice: number;
  sellingPrice: number;
  minimumStock: number;
  reorderQuantity: number;
  currentStock: number;
};

export function serializeProduct(product: ProductWithRelations): SerializedProduct {
  return {
    ...product,
    purchasePrice: Number(product.purchasePrice),
    sellingPrice: Number(product.sellingPrice),
    minimumStock: Number(product.minimumStock),
    reorderQuantity: Number(product.reorderQuantity ?? 0),
    currentStock: Number(product.currentStock),
  };
}

export function parseProductSortField(value: string | undefined): ProductSortField {
  if (value && PRODUCT_SORT_FIELDS.includes(value as ProductSortField)) {
    return value as ProductSortField;
  }
  return "name";
}

export function parseSortOrder(value: string | undefined): SortOrder {
  return value === "desc" ? "desc" : "asc";
}

export function parsePage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

import type { ProductImportMode, ProductImportSource } from "@prisma/client";

export type { ProductImportMode, ProductImportSource };

export type BulkImportRowStatus = "new" | "existing" | "invalid";

export type BulkImportErrorCode =
  | "missingName"
  | "missingUnit"
  | "missingPurchasePrice"
  | "missingSellingPrice"
  | "negativePurchasePrice"
  | "negativeSellingPrice"
  | "negativeStock"
  | "negativeMinimumStock"
  | "missingCategory"
  | "missingLocation"
  | "invalidCategory"
  | "invalidSupplier"
  | "invalidLocation"
  | "duplicateSkuInFile"
  | "duplicateBarcodeInFile"
  | "duplicateSkuInDb"
  | "duplicateBarcodeInDb";

export interface BulkImportRow {
  rowId: string;
  rowNumber: number;
  name: string;
  sku?: string;
  barcode?: string;
  categoryName?: string;
  categoryId?: string;
  supplierName?: string;
  supplierId?: string;
  locationName?: string;
  locationId?: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  minimumStock: number;
  vatRate?: number;
  notes?: string;
  imageUrl?: string;
  existingProductId?: string;
  existingProductName?: string;
  status: BulkImportRowStatus;
  errors: BulkImportErrorCode[];
  warnings: string[];
}

export interface BulkImportPreview {
  rows: BulkImportRow[];
  newCount: number;
  existingCount: number;
  invalidCount: number;
  updateCount: number;
}

export interface BulkImportFormOptions {
  categories: Array<{ id: string; name: string }>;
  suppliers: Array<{ id: string; companyName: string }>;
  locations: Array<{ id: string; name: string }>;
}

export interface BulkImportBatchResult {
  historyId: string;
  created: number;
  updated: number;
  failed: number;
  skipped: number;
  errors: Array<{ rowId: string; message: string }>;
}

export interface BulkImportSummary {
  historyId: string;
  created: number;
  updated: number;
  failed: number;
  skipped: number;
  total: number;
}

export interface ExtractedPriceListProduct {
  name: string;
  sku?: string;
  barcode?: string;
  category?: string;
  supplier?: string;
  unit?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  currentStock?: number;
  minimumStock?: number;
  vatRate?: number;
  notes?: string;
  imageUrl?: string;
}

export interface ExtractedPriceList {
  supplierName?: string;
  products: ExtractedPriceListProduct[];
}

export function buildProductImagePlaceholder(productName: string): string {
  const name = encodeURIComponent(productName.trim() || "Product");
  return `https://ui-avatars.com/api/?name=${name}&background=6366f1&color=fff&size=128&bold=true`;
}

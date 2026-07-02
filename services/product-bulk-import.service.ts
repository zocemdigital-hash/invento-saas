import { randomUUID } from "crypto";

import type { ProductImportMode } from "@prisma/client";
import * as XLSX from "xlsx";

import { prisma } from "@/lib/prisma";
import { resolveProductImageUrls } from "@/lib/storage/product-images";
import type {
  BulkImportBatchResult,
  BulkImportErrorCode,
  BulkImportFormOptions,
  BulkImportPreview,
  BulkImportRow,
  ExtractedPriceListProduct,
} from "@/types/product-import";

export const TEMPLATE_HEADERS = [
  "Product Name",
  "SKU",
  "Barcode",
  "Category",
  "Supplier",
  "Storage Location",
  "Unit",
  "Purchase Price",
  "Selling Price",
  "Current Stock",
  "Minimum Stock",
  "VAT",
  "Notes",
  "Image URL",
] as const;

const EXAMPLE_ROW = [
  "Mineral Water 0.5L",
  "WATER-500",
  "1234567890123",
  "Beverages",
  "Beverage Supply Co.",
  "Main Storage",
  "pcs",
  0.85,
  2.5,
  120,
  24,
  25,
  "Still water",
  "",
];

export function generateProductImportTemplate(): Buffer {
  const ws = XLSX.utils.aoa_to_sheet([[...TEMPLATE_HEADERS], [...EXAMPLE_ROW]]);
  ws["!cols"] = TEMPLATE_HEADERS.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Products");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function parseFileToRawRows(
  fileBuffer: Buffer,
  fileName: string,
): Record<string, unknown>[] {
  const ext = fileName.split(".").pop()?.toLowerCase();
  const bookType =
    ext === "csv" ? undefined : ext === "xls" ? "xls" : "xlsx";
  const workbook = XLSX.read(fileBuffer, {
    type: "buffer",
    ...(bookType ? { bookType } : {}),
  });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });
}

export function parsePasteToRawRows(text: string): Record<string, unknown>[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const headers = lines[0].split(delimiter).map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const values = line.split(delimiter);
    const row: Record<string, unknown> = {};
    headers.forEach((header, i) => {
      row[header] = values[i]?.trim() ?? "";
    });
    return row;
  });
}

export function rawRowsToImportRows(
  rawRows: Record<string, unknown>[],
): Omit<BulkImportRow, "rowId" | "status" | "errors" | "warnings">[] {
  return rawRows
    .map((row, index) => {
      const name = parseString(
        row["Product Name"] ?? row["Name"] ?? row["name"],
      );
      const sku = parseOptionalString(row["SKU"] ?? row["sku"]);
      const barcode = parseOptionalString(row["Barcode"] ?? row["barcode"]);

      if (!name && !sku && !barcode) return null;

      const purchasePrice =
        parseNumber(row["Purchase Price"] ?? row["purchasePrice"]) ?? 0;
      const sellingPrice =
        parseNumber(row["Selling Price"] ?? row["sellingPrice"]) ??
        purchasePrice;

      return {
        rowNumber: index + 2,
        name: name || sku || barcode || `Row ${index + 2}`,
        sku,
        barcode,
        categoryName: parseOptionalString(
          row["Category"] ?? row["category"],
        ),
        supplierName: parseOptionalString(
          row["Supplier"] ?? row["supplier"],
        ),
        locationName: parseOptionalString(
          row["Storage Location"] ?? row["Location"] ?? row["location"],
        ),
        unit: parseOptionalString(row["Unit"] ?? row["unit"]) || "pcs",
        purchasePrice,
        sellingPrice,
        currentStock:
          parseNumber(row["Current Stock"] ?? row["currentStock"]) ?? 0,
        minimumStock:
          parseNumber(row["Minimum Stock"] ?? row["minimumStock"]) ?? 0,
        vatRate:
          parseNumber(row["VAT"] ?? row["VAT %"] ?? row["vatRate"]) ??
          undefined,
        notes: parseOptionalString(row["Notes"] ?? row["notes"]),
        imageUrl: parseOptionalString(
          row["Image URL"] ?? row["imageUrl"] ?? row["Image"],
        ),
      };
    })
    .filter(Boolean) as Omit<
    BulkImportRow,
    "rowId" | "status" | "errors" | "warnings"
  >[];
}

export function extractedProductsToImportRows(
  products: ExtractedPriceListProduct[],
): Omit<BulkImportRow, "rowId" | "status" | "errors" | "warnings">[] {
  return products.map((p, index) => {
    const purchasePrice = p.purchasePrice ?? 0;
    const sellingPrice = p.sellingPrice ?? purchasePrice;
    return {
      rowNumber: index + 1,
      name: p.name,
      sku: p.sku,
      barcode: p.barcode,
      categoryName: p.category,
      supplierName: p.supplier,
      locationName: undefined,
      unit: p.unit || "pcs",
      purchasePrice,
      sellingPrice,
      currentStock: p.currentStock ?? 0,
      minimumStock: p.minimumStock ?? 0,
      vatRate: p.vatRate,
      notes: p.notes,
      imageUrl: p.imageUrl,
    };
  });
}

export async function getBulkImportFormOptions(
  organizationId: string,
): Promise<BulkImportFormOptions> {
  const [categories, suppliers, locations] = await Promise.all([
    prisma.category.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.supplier.findMany({
      where: { organizationId, isActive: true, deletedAt: null },
      select: { id: true, companyName: true },
      orderBy: { companyName: "asc" },
    }),
    prisma.storageLocation.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    categories,
    suppliers: suppliers.map((s) => ({
      id: s.id,
      companyName: s.companyName,
    })),
    locations,
  };
}

export async function validateImportRows(
  organizationId: string,
  rows: (Omit<
    BulkImportRow,
    "rowId" | "status" | "errors" | "warnings" | "existingProductId" | "existingProductName"
  > & {
    categoryId?: string;
    supplierId?: string;
    locationId?: string;
  })[],
  defaultCategoryId?: string,
  defaultLocationId?: string,
): Promise<BulkImportPreview> {
  const [options, existingProducts] = await Promise.all([
    getBulkImportFormOptions(organizationId),
    prisma.product.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
      },
    }),
  ]);

  const categoryMap = new Map(
    options.categories.map((c) => [c.name.toLowerCase(), c.id]),
  );
  const supplierMap = new Map(
    options.suppliers.map((s) => [s.companyName.toLowerCase(), s.id]),
  );
  const locationMap = new Map(
    options.locations.map((l) => [l.name.toLowerCase(), l.id]),
  );
  const skuDbMap = new Map(
    existingProducts
      .filter((p) => p.sku)
      .map((p) => [p.sku!.toLowerCase(), p]),
  );
  const barcodeDbMap = new Map(
    existingProducts
      .filter((p) => p.barcode)
      .map((p) => [p.barcode!.toLowerCase(), p]),
  );

  const seenSkus = new Map<string, number>();
  const seenBarcodes = new Map<string, number>();

  const validated: BulkImportRow[] = rows.map((row) => {
    const errors: BulkImportErrorCode[] = [];
    const warnings: string[] = [];

    if (!row.name?.trim()) errors.push("missingName");
    if (!row.unit?.trim()) errors.push("missingUnit");
    if (row.purchasePrice == null || Number.isNaN(row.purchasePrice)) {
      errors.push("missingPurchasePrice");
    } else if (row.purchasePrice < 0) {
      errors.push("negativePurchasePrice");
    }
    if (row.sellingPrice == null || Number.isNaN(row.sellingPrice)) {
      errors.push("missingSellingPrice");
    } else if (row.sellingPrice < 0) {
      errors.push("negativeSellingPrice");
    }
    if (row.currentStock < 0) errors.push("negativeStock");
    if (row.minimumStock < 0) errors.push("negativeMinimumStock");

    let categoryId =
      row.categoryId ??
      (row.categoryName
        ? categoryMap.get(row.categoryName.toLowerCase())
        : defaultCategoryId);
    if (!categoryId && row.categoryName) {
      errors.push("invalidCategory");
    } else if (!categoryId) {
      errors.push("missingCategory");
    }

    let locationId =
      row.locationId ??
      (row.locationName
        ? locationMap.get(row.locationName.toLowerCase())
        : defaultLocationId);
    if (!locationId && row.locationName) {
      errors.push("invalidLocation");
    } else if (!locationId) {
      errors.push("missingLocation");
    }

    let supplierId = row.supplierId;
    if (!supplierId && row.supplierName) {
      supplierId = supplierMap.get(row.supplierName.toLowerCase());
      if (!supplierId) errors.push("invalidSupplier");
    }

    if (row.sku) {
      const key = row.sku.toLowerCase();
      if (seenSkus.has(key)) {
        errors.push("duplicateSkuInFile");
      } else {
        seenSkus.set(key, row.rowNumber);
      }
    }

    if (row.barcode) {
      const key = row.barcode.toLowerCase();
      if (seenBarcodes.has(key)) {
        errors.push("duplicateBarcodeInFile");
      } else {
        seenBarcodes.set(key, row.rowNumber);
      }
    }

    let existingProductId: string | undefined;
    let existingProductName: string | undefined;

    if (row.barcode && barcodeDbMap.has(row.barcode.toLowerCase())) {
      const match = barcodeDbMap.get(row.barcode.toLowerCase())!;
      existingProductId = match.id;
      existingProductName = match.name;
    } else if (row.sku && skuDbMap.has(row.sku.toLowerCase())) {
      const match = skuDbMap.get(row.sku.toLowerCase())!;
      existingProductId = match.id;
      existingProductName = match.name;
    }

    if (!existingProductId && row.sku && skuDbMap.has(row.sku.toLowerCase())) {
      const match = skuDbMap.get(row.sku.toLowerCase())!;
      existingProductId = match.id;
      existingProductName = match.name;
    }

    const status =
      errors.length > 0 ? "invalid" : existingProductId ? "existing" : "new";

    return {
      ...row,
      rowId: randomUUID(),
      categoryId,
      supplierId,
      locationId,
      existingProductId,
      existingProductName,
      status,
      errors,
      warnings,
    };
  });

  const validRows = validated.filter((r) => r.errors.length === 0);
  return {
    rows: validated,
    newCount: validRows.filter((r) => r.status === "new").length,
    existingCount: validRows.filter((r) => r.status === "existing").length,
    invalidCount: validated.filter((r) => r.errors.length > 0).length,
    updateCount: validRows.filter((r) => r.status === "existing").length,
  };
}

export async function executeImportBatch(
  organizationId: string,
  userId: string,
  rows: BulkImportRow[],
  mode: ProductImportMode,
  historyId: string | null,
  meta: {
    source: import("@prisma/client").ProductImportSource;
    fileName?: string;
    totalRows: number;
    isFinalBatch: boolean;
  },
): Promise<BulkImportBatchResult> {
  let history = historyId
    ? await prisma.productImportHistory.findFirst({
        where: { id: historyId, organizationId },
      })
    : null;

  if (!history) {
    history = await prisma.productImportHistory.create({
      data: {
        organizationId,
        userId,
        fileName: meta.fileName ?? null,
        source: meta.source,
        mode,
        totalRows: meta.totalRows,
      },
    });
  }

  let created = 0;
  let updated = 0;
  let failed = 0;
  let skipped = 0;
  const errors: Array<{ rowId: string; message: string }> = [];

  for (const row of rows) {
    if (row.errors.length > 0) {
      failed++;
      continue;
    }

    const action = resolveRowAction(row, mode);
    if (action === "skip") {
      skipped++;
      continue;
    }

    try {
      if (action === "create") {
        const product = await prisma.product.create({
          data: {
            organizationId,
            categoryId: row.categoryId!,
            supplierId: row.supplierId ?? null,
            locationId: row.locationId!,
            name: row.name.trim(),
            sku: row.sku?.trim() || null,
            barcode: row.barcode?.trim() || null,
            unit: row.unit.trim(),
            purchasePrice: row.purchasePrice,
            sellingPrice: row.sellingPrice,
            minimumStock: row.minimumStock,
            currentStock: row.currentStock,
            vatRate: row.vatRate ?? null,
            notes: row.notes?.trim() || null,
          },
        });

        const images = await resolveProductImageUrls(
          organizationId,
          product.id,
          row.name,
          row.imageUrl,
        );

        await prisma.product.update({
          where: { id: product.id },
          data: {
            imageUrl: images.imageUrl,
            imageThumbnailUrl: images.imageThumbnailUrl,
          },
        });

        created++;
      } else if (action === "update" && row.existingProductId) {
        const product = await prisma.product.update({
          where: { id: row.existingProductId },
          data: {
            categoryId: row.categoryId!,
            supplierId: row.supplierId ?? null,
            locationId: row.locationId!,
            name: row.name.trim(),
            sku: row.sku?.trim() || null,
            barcode: row.barcode?.trim() || null,
            unit: row.unit.trim(),
            purchasePrice: row.purchasePrice,
            sellingPrice: row.sellingPrice,
            minimumStock: row.minimumStock,
            currentStock: row.currentStock,
            vatRate: row.vatRate ?? null,
            notes: row.notes?.trim() || null,
          },
        });

        if (row.imageUrl) {
          const images = await resolveProductImageUrls(
            organizationId,
            product.id,
            row.name,
            row.imageUrl,
          );
          await prisma.product.update({
            where: { id: product.id },
            data: {
              imageUrl: images.imageUrl,
              imageThumbnailUrl: images.imageThumbnailUrl,
            },
          });
        }

        updated++;
      }
    } catch (err) {
      failed++;
      errors.push({
        rowId: row.rowId,
        message: err instanceof Error ? err.message : "Import failed",
      });
    }
  }

  await prisma.productImportHistory.update({
    where: { id: history.id },
    data: {
      importedRows: { increment: created },
      updatedRows: { increment: updated },
      failedRows: { increment: failed },
      skippedRows: { increment: skipped },
    },
  });

  return {
    historyId: history.id,
    created,
    updated,
    failed,
    skipped,
    errors,
  };
}

function resolveRowAction(
  row: BulkImportRow,
  mode: ProductImportMode,
): "create" | "update" | "skip" {
  const isExisting = Boolean(row.existingProductId);
  const hasFileDuplicate =
    row.errors.includes("duplicateSkuInFile") ||
    row.errors.includes("duplicateBarcodeInFile");

  switch (mode) {
    case "CREATE_ONLY":
      return isExisting ? "skip" : "create";
    case "UPDATE_EXISTING":
      return isExisting ? "update" : "skip";
    case "MERGE_DUPLICATES":
      if (hasFileDuplicate && !isExisting) return "skip";
      return isExisting ? "update" : "create";
    case "SKIP_DUPLICATES":
      if (isExisting || hasFileDuplicate) return "skip";
      return "create";
    default:
      return "skip";
  }
}

function parseNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const num = Number(String(value).replace(",", "."));
  return Number.isFinite(num) ? num : null;
}

function parseString(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

function parseOptionalString(value: unknown): string | undefined {
  const s = parseString(value);
  return s || undefined;
}

import * as XLSX from "xlsx";

import { prisma } from "@/lib/prisma";
import type { ExcelImportPreview, ExcelPreviewRow } from "@/types/goods-receipts";

const TEMPLATE_HEADERS = [
  "SKU",
  "Barcode",
  "Product Name",
  "Quantity",
  "Unit",
  "Purchase Price",
  "VAT %",
  "Discount",
] as const;

export function generateExcelTemplate(): Buffer {
  const ws = XLSX.utils.aoa_to_sheet([
    [...TEMPLATE_HEADERS],
    ["SKU-001", "1234567890", "Example Product", 10, "pcs", 5.99, 25, 0],
  ]);
  ws["!cols"] = TEMPLATE_HEADERS.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Goods Receipt");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

function parseNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function parseString(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

export async function parseExcelImport(
  organizationId: string,
  fileBuffer: Buffer,
): Promise<ExcelImportPreview> {
  const workbook = XLSX.read(fileBuffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  const products = await prisma.product.findMany({
    where: { organizationId },
    select: { id: true, name: true, sku: true, barcode: true, unit: true },
  });

  const skuMap = new Map(
    products.filter((p) => p.sku).map((p) => [p.sku!.toLowerCase(), p]),
  );
  const barcodeMap = new Map(
    products.filter((p) => p.barcode).map((p) => [p.barcode!.toLowerCase(), p]),
  );

  const seenSkus = new Set<string>();
  const rows: ExcelPreviewRow[] = [];

  rawRows.forEach((row, index) => {
    const rowNumber = index + 2;
    const sku = parseString(row["SKU"] ?? row["sku"]);
    const barcode = parseString(row["Barcode"] ?? row["barcode"]);
    const name = parseString(row["Product Name"] ?? row["name"] ?? row["Name"]);
    const quantity = parseNumber(row["Quantity"] ?? row["quantity"]);
    const unit = parseString(row["Unit"] ?? row["unit"]) || "pcs";
    const purchasePrice = parseNumber(
      row["Purchase Price"] ?? row["purchasePrice"] ?? row["Price"],
    );
    const vatRate = parseNumber(row["VAT %"] ?? row["VAT"] ?? row["vatRate"]) ?? 25;
    const discount =
      parseNumber(row["Discount"] ?? row["discount"]) ?? 0;

    const errors: string[] = [];
    const warnings: string[] = [];

    if (!name && !sku && !barcode) {
      return;
    }

    if (!name) errors.push("missingName");
    if (quantity == null) errors.push("missingQuantity");
    else if (quantity <= 0) errors.push("negativeQuantity");
    if (purchasePrice == null) errors.push("missingPrice");
    else if (purchasePrice < 0) errors.push("negativePrice");

    if (sku) {
      const skuKey = sku.toLowerCase();
      if (seenSkus.has(skuKey)) errors.push("duplicateSku");
      seenSkus.add(skuKey);
    }

    let productId: string | undefined;
    if (barcode && barcodeMap.has(barcode.toLowerCase())) {
      productId = barcodeMap.get(barcode.toLowerCase())!.id;
    } else if (sku && skuMap.has(sku.toLowerCase())) {
      productId = skuMap.get(sku.toLowerCase())!.id;
    } else if (name) {
      const match = products.find(
        (p) => p.name.toLowerCase() === name.toLowerCase(),
      );
      if (match) productId = match.id;
      else warnings.push("productNotFound");
    }

    rows.push({
      rowNumber,
      sku: sku || undefined,
      barcode: barcode || undefined,
      name: name || sku || barcode || `Row ${rowNumber}`,
      quantity: quantity ?? 0,
      unit,
      purchasePrice: purchasePrice ?? 0,
      vatRate,
      discount,
      productId,
      errors,
      warnings,
    });
  });

  return {
    rows,
    validCount: rows.filter((r) => r.errors.length === 0).length,
    errorCount: rows.filter((r) => r.errors.length > 0).length,
    warningCount: rows.filter(
      (r) => r.errors.length === 0 && r.warnings.length > 0,
    ).length,
  };
}

export async function generateImportInvoiceNumber(
  organizationId: string,
): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `IMP-${year}-`;

  const count = await prisma.goodsReceipt.count({
    where: {
      organizationId,
      invoiceNumber: { startsWith: prefix },
    },
  });

  return `${prefix}${String(count + 1).padStart(4, "0")}`;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function exportReceiptsToCsv(
  receipts: Array<{
    receiptNumber: string;
    invoiceNumber: string | null;
    supplierName: string | null;
    locationName: string;
    status: string;
    source: string;
    grandTotal: number;
    itemCount: number;
    deliveryDate: string | null;
    createdAt: Date;
  }>,
): string {
  const headers = [
    "Receipt Number",
    "Invoice Number",
    "Supplier",
    "Location",
    "Status",
    "Source",
    "Items",
    "Grand Total",
    "Delivery Date",
    "Created At",
  ];

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;

  const lines = [
    headers.join(","),
    ...receipts.map((r) =>
      [
        escape(r.receiptNumber),
        escape(r.invoiceNumber ?? ""),
        escape(r.supplierName ?? ""),
        escape(r.locationName),
        r.status,
        r.source,
        r.itemCount,
        r.grandTotal.toFixed(2),
        escape(r.deliveryDate ?? ""),
        r.createdAt.toISOString(),
      ].join(","),
    ),
  ];

  return lines.join("\n");
}

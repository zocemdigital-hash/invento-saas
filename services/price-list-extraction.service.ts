import OpenAI from "openai";
import * as XLSX from "xlsx";

import { env } from "@/lib/env";
import type { ExtractedPriceList } from "@/types/product-import";

const EXTRACTION_PROMPT = `You are a product catalogue extraction assistant for Invento inventory management.
Extract all products from the supplier price list, catalogue, or invoice document.

Return ONLY valid JSON with this exact structure:
{
  "supplierName": "string or null",
  "products": [
    {
      "name": "product name",
      "sku": "SKU or product code if visible or null",
      "barcode": "barcode/EAN if visible or null",
      "category": "category name if visible or null",
      "supplier": "supplier name if visible or null",
      "unit": "unit of measure (pcs, kg, l, etc.) or null",
      "purchasePrice": number or null,
      "sellingPrice": number or null,
      "currentStock": number or null,
      "minimumStock": number or null,
      "vatRate": number (VAT percentage, e.g. 25) or null,
      "notes": "string or null",
      "imageUrl": "image URL if visible or null"
    }
  ]
}

Rules:
- Extract every product line you can identify
- Use decimal numbers for prices and stock quantities
- Default unit to "pcs" if not specified
- If selling price is missing, use purchase price
- Do not include markdown or explanation, only JSON`;

async function convertHeicToJpeg(buffer: Buffer): Promise<Buffer> {
  const convert = (await import("heic-convert")).default;
  const output = await convert({
    buffer,
    format: "JPEG",
    quality: 0.9,
  });
  return Buffer.from(output);
}

function getMimeType(fileName: string, buffer: Buffer): string {
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "application/pdf";
  if (ext === "png") return "image/png";
  if (ext === "xlsx" || ext === "xls") {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "heic" || ext === "heif") return "image/jpeg";
  if (buffer[0] === 0x25 && buffer[1] === 0x50) return "application/pdf";
  return "image/jpeg";
}

function isExcelFile(fileName: string): boolean {
  const ext = fileName.split(".").pop()?.toLowerCase();
  return ext === "xlsx" || ext === "xls";
}

export async function extractPriceListFromFile(
  fileName: string,
  fileBuffer: Buffer,
): Promise<ExtractedPriceList> {
  if (isExcelFile(fileName)) {
    return extractFromExcel(fileBuffer);
  }

  if (!env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

  let buffer = fileBuffer;
  let mimeType = getMimeType(fileName, buffer);
  const ext = fileName.split(".").pop()?.toLowerCase();

  if (ext === "heic" || ext === "heif") {
    buffer = await convertHeicToJpeg(buffer);
    mimeType = "image/jpeg";
  }

  const base64 = buffer.toString("base64");
  const dataUrl = `data:${mimeType};base64,${base64}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: EXTRACTION_PROMPT },
          {
            type: "image_url",
            image_url: { url: dataUrl, detail: "high" },
          },
        ],
      },
    ],
    max_tokens: 8192,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from AI extraction");
  }

  const parsed = JSON.parse(content) as ExtractedPriceList;
  return normalizeExtractedPriceList(parsed);
}

function extractFromExcel(fileBuffer: Buffer): ExtractedPriceList {
  const workbook = XLSX.read(fileBuffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  const products = rawRows
    .map((row) => {
      const name = parseString(
        row["Product Name"] ?? row["Name"] ?? row["name"],
      );
      if (!name) return null;

      return {
        name,
        sku: parseOptionalString(row["SKU"] ?? row["sku"]),
        barcode: parseOptionalString(row["Barcode"] ?? row["barcode"]),
        category: parseOptionalString(row["Category"] ?? row["category"]),
        supplier: parseOptionalString(row["Supplier"] ?? row["supplier"]),
        unit: parseOptionalString(row["Unit"] ?? row["unit"]) ?? "pcs",
        purchasePrice:
          parseNumber(row["Purchase Price"] ?? row["purchasePrice"]) ??
          undefined,
        sellingPrice:
          parseNumber(row["Selling Price"] ?? row["sellingPrice"]) ??
          undefined,
        currentStock:
          parseNumber(row["Current Stock"] ?? row["currentStock"]) ??
          undefined,
        minimumStock:
          parseNumber(row["Minimum Stock"] ?? row["minimumStock"]) ??
          undefined,
        vatRate: parseNumber(row["VAT"] ?? row["VAT %"] ?? row["vatRate"]) ??
          undefined,
        notes: parseOptionalString(row["Notes"] ?? row["notes"]),
        imageUrl: parseOptionalString(
          row["Image URL"] ?? row["imageUrl"] ?? row["Image"],
        ),
      };
    })
    .filter(Boolean) as ExtractedPriceList["products"];

  return { products };
}

function normalizeExtractedPriceList(data: ExtractedPriceList): ExtractedPriceList {
  return {
    supplierName: data.supplierName ?? undefined,
    products: (data.products ?? []).map((p) => ({
      name: p.name?.trim() || "Unknown product",
      sku: p.sku?.trim() || undefined,
      barcode: p.barcode?.trim() || undefined,
      category: p.category?.trim() || undefined,
      supplier: p.supplier?.trim() || undefined,
      unit: p.unit?.trim() || "pcs",
      purchasePrice:
        p.purchasePrice != null ? Number(p.purchasePrice) : undefined,
      sellingPrice:
        p.sellingPrice != null ? Number(p.sellingPrice) : undefined,
      currentStock:
        p.currentStock != null ? Number(p.currentStock) : undefined,
      minimumStock:
        p.minimumStock != null ? Number(p.minimumStock) : undefined,
      vatRate: p.vatRate != null ? Number(p.vatRate) : undefined,
      notes: p.notes?.trim() || undefined,
      imageUrl: p.imageUrl?.trim() || undefined,
    })),
  };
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

function parseOptionalString(value: unknown): string | undefined {
  const s = parseString(value);
  return s || undefined;
}

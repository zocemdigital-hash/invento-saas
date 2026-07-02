import OpenAI from "openai";

import { env } from "@/lib/env";
import type { ExtractedInvoice } from "@/types/goods-receipts";

const EXTRACTION_PROMPT = `You are an invoice data extraction assistant for Invento inventory management.
Extract structured data from the invoice image/document.

Return ONLY valid JSON with this exact structure:
{
  "supplierName": "string or null",
  "invoiceNumber": "string or null",
  "invoiceDate": "YYYY-MM-DD or null",
  "deliveryDate": "YYYY-MM-DD or null",
  "subtotal": number or null,
  "vatTotal": number or null,
  "grandTotal": number or null,
  "lines": [
    {
      "name": "product name",
      "sku": "SKU if visible or null",
      "barcode": "barcode if visible or null",
      "quantity": number,
      "unit": "unit of measure or null",
      "purchasePrice": number (unit price before VAT),
      "vatRate": number (VAT percentage, e.g. 25),
      "discount": number or 0,
      "lineTotal": number or null
    }
  ]
}

Rules:
- Extract all product line items you can find
- Use decimal numbers for prices and quantities
- If dates are in DD.MM.YYYY format, convert to YYYY-MM-DD
- If unsure about a field, use null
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
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "heic" || ext === "heif") return "image/jpeg";
  if (buffer[0] === 0x25 && buffer[1] === 0x50) return "application/pdf";
  return "image/jpeg";
}

export async function extractInvoiceFromFile(
  fileName: string,
  fileBuffer: Buffer,
): Promise<ExtractedInvoice> {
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
    max_tokens: 4096,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from AI extraction");
  }

  const parsed = JSON.parse(content) as ExtractedInvoice;

  return {
    supplierName: parsed.supplierName ?? undefined,
    invoiceNumber: parsed.invoiceNumber ?? undefined,
    invoiceDate: parsed.invoiceDate ?? undefined,
    deliveryDate: parsed.deliveryDate ?? undefined,
    subtotal: parsed.subtotal ?? undefined,
    vatTotal: parsed.vatTotal ?? undefined,
    grandTotal: parsed.grandTotal ?? undefined,
    lines: (parsed.lines ?? []).map((line) => ({
      name: line.name ?? "Unknown product",
      sku: line.sku ?? undefined,
      barcode: line.barcode ?? undefined,
      quantity: Number(line.quantity) || 0,
      unit: line.unit ?? undefined,
      purchasePrice: Number(line.purchasePrice) || 0,
      vatRate: line.vatRate != null ? Number(line.vatRate) : 25,
      discount: line.discount != null ? Number(line.discount) : 0,
      lineTotal: line.lineTotal != null ? Number(line.lineTotal) : undefined,
    })),
  };
}

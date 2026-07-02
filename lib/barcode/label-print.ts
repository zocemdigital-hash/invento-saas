import { formatCurrency, resolveClientLocale } from "@/lib/i18n/format";
import type { BarcodeLabelSize } from "@/types/audit";

export interface LabelPrintOptions {
  productName: string;
  sku: string | null;
  barcode: string;
  price: number | null;
  imageUrl: string;
  labelSize: BarcodeLabelSize;
  showName: boolean;
  showSku: boolean;
  showBarcode: boolean;
  showPrice: boolean;
  copies?: number;
}

function formatPrice(value: number) {
  return formatCurrency(value, resolveClientLocale());
}

export function openLabelPrintWindow(options: LabelPrintOptions): void {
  const copies = options.copies ?? (options.labelSize === "A4" ? 12 : 1);
  const isThermal = options.labelSize === "THERMAL";

  const labelHtml = Array.from({ length: copies })
    .map(
      () => `
      <div class="label ${isThermal ? "thermal" : "a4"}">
        ${options.showName ? `<div class="name">${escapeHtml(options.productName)}</div>` : ""}
        ${options.showSku && options.sku ? `<div class="sku">SKU: ${escapeHtml(options.sku)}</div>` : ""}
        <img src="${options.imageUrl}" alt="barcode" />
        ${options.showBarcode ? `<div class="code">${escapeHtml(options.barcode)}</div>` : ""}
        ${options.showPrice && options.price != null ? `<div class="price">${formatPrice(options.price)}</div>` : ""}
      </div>
    `,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>Barcode Labels</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; margin: 0; padding: 16px; }
    .sheet {
      display: grid;
      gap: 8px;
      grid-template-columns: ${isThermal ? "1fr" : "repeat(3, 1fr)"};
    }
    .label {
      border: 1px dashed #ccc;
      padding: 8px;
      text-align: center;
      page-break-inside: avoid;
    }
    .label.thermal { width: 58mm; margin: 0 auto; }
    .label.a4 { min-height: 90px; }
    .name { font-weight: 600; font-size: 12px; margin-bottom: 4px; }
    .sku, .code { font-size: 10px; color: #444; }
    .price { font-weight: 700; font-size: 14px; margin-top: 4px; }
    img { max-width: 100%; height: 48px; object-fit: contain; }
    @media print {
      body { padding: 0; }
      .label { border-color: #eee; }
    }
  </style>
</head>
<body>
  <div class="sheet">${labelHtml}</div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const w = window.open("", "_blank");
  if (w) {
    w.document.write(html);
    w.document.close();
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

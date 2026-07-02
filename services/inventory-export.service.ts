import * as XLSX from "xlsx";

import type { LedgerEntry } from "@/types/inventory-ledger";
import type { SerializedStockCount } from "@/types/stock-counts";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportLedgerToExcel(entries: LedgerEntry[]): Buffer {
  const headers = [
    "Date",
    "Product",
    "SKU",
    "Warehouse",
    "Type",
    "Reference Type",
    "Qty In",
    "Qty Out",
    "Balance After",
    "Reference",
    "Notes",
  ];

  const rows = entries.map((e) => [
    new Date(e.date).toLocaleString(),
    e.productName,
    e.productSku ?? "",
    e.warehouseName,
    e.transactionType,
    e.referenceType,
    e.quantityIn ?? "",
    e.quantityOut ?? "",
    e.balanceAfter ?? "",
    e.reference,
    e.notes ?? "",
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws["!cols"] = headers.map(() => ({ wch: 16 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Inventory Ledger");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function exportLedgerToPdfHtml(entries: LedgerEntry[]): string {
  const rows = entries
    .map(
      (e) => `
    <tr>
      <td>${escapeHtml(new Date(e.date).toLocaleString())}</td>
      <td>${escapeHtml(e.productName)}</td>
      <td>${escapeHtml(e.productSku ?? "—")}</td>
      <td>${escapeHtml(e.warehouseName)}</td>
      <td>${escapeHtml(e.transactionType)}</td>
      <td>${e.quantityIn ?? "—"}</td>
      <td>${e.quantityOut ?? "—"}</td>
      <td>${e.balanceAfter ?? "—"}</td>
      <td>${escapeHtml(e.reference)}</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Inventory Ledger</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
    h1 { font-size: 20px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #ddd; padding: 6px; text-align: left; }
    th { background: #f4f4f5; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>Inventory Ledger</h1>
  <p>Generated: ${new Date().toLocaleString()}</p>
  <table>
    <thead>
      <tr>
        <th>Date</th><th>Product</th><th>SKU</th><th>Warehouse</th>
        <th>Type</th><th>Qty In</th><th>Qty Out</th><th>Balance</th><th>Reference</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}

export function exportStockCountsToExcel(counts: SerializedStockCount[]): Buffer {
  const headers = [
    "Count Number",
    "Location",
    "Employee",
    "Status",
    "Items",
    "Total Variance",
    "Completed At",
    "Created At",
  ];

  const rows = counts.map((c) => [
    c.countNumber,
    c.locationName,
    c.employeeName,
    c.status,
    c.itemCount,
    c.totalVarianceValue.toFixed(2),
    c.completedAt ? new Date(c.completedAt).toLocaleString() : "",
    new Date(c.createdAt).toLocaleString(),
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws["!cols"] = headers.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Stock Counts");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function exportStockCountsToPdfHtml(counts: SerializedStockCount[]): string {
  const rows = counts
    .map(
      (c) => `
    <tr>
      <td>${escapeHtml(c.countNumber)}</td>
      <td>${escapeHtml(c.locationName)}</td>
      <td>${escapeHtml(c.employeeName)}</td>
      <td>${escapeHtml(c.status)}</td>
      <td>${c.itemCount}</td>
      <td>${c.totalVarianceValue.toFixed(2)} €</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Stock Counts Export</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
    h1 { font-size: 20px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f4f4f5; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>Stock Counts Report</h1>
  <p>Generated: ${new Date().toLocaleString()}</p>
  <table>
    <thead>
      <tr>
        <th>Count #</th><th>Location</th><th>Employee</th>
        <th>Status</th><th>Items</th><th>Variance</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}

export function exportStockCountDetailToPdfHtml(
  count: SerializedStockCount,
): string {
  const itemRows = (count.items ?? [])
    .map(
      (item) => `
    <tr>
      <td>${escapeHtml(item.productName)}</td>
      <td>${escapeHtml(item.productSku ?? "—")}</td>
      <td>${item.expectedQuantity}</td>
      <td>${item.countedQuantity ?? "—"}</td>
      <td>${item.difference ?? "—"}</td>
      <td>${item.unit}</td>
      <td>${item.varianceValue != null ? `${item.varianceValue.toFixed(2)} €` : "—"}</td>
    </tr>`,
    )
    .join("");

  const signatureBlock = count.employeeSignature
    ? `<p><strong>Signed by:</strong> ${escapeHtml(count.employeeSignature)}</p>`
    : `<div class="signature-box">
        <p>Employee signature:</p>
        <div class="signature-line"></div>
      </div>`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Stock Count ${escapeHtml(count.countNumber)}</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
    h1 { font-size: 20px; margin-bottom: 8px; }
    .meta { margin-bottom: 20px; font-size: 13px; color: #444; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 32px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f4f4f5; }
    .signature-box { margin-top: 48px; }
    .signature-line { border-bottom: 1px solid #111; width: 280px; height: 48px; margin-top: 8px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>Stock Count — ${escapeHtml(count.countNumber)}</h1>
  <div class="meta">
    <p><strong>Location:</strong> ${escapeHtml(count.locationName)}</p>
    <p><strong>Employee:</strong> ${escapeHtml(count.employeeName)}</p>
    <p><strong>Status:</strong> ${escapeHtml(count.status)}</p>
    <p><strong>Total variance:</strong> ${count.totalVarianceValue.toFixed(2)} €</p>
    ${count.completedAt ? `<p><strong>Completed:</strong> ${new Date(count.completedAt).toLocaleString()}</p>` : ""}
    ${count.notes ? `<p><strong>Notes:</strong> ${escapeHtml(count.notes)}</p>` : ""}
  </div>
  <table>
    <thead>
      <tr>
        <th>Product</th><th>SKU</th><th>Expected</th><th>Counted</th>
        <th>Difference</th><th>Unit</th><th>Variance</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>
  ${signatureBlock}
</body>
</html>`;
}

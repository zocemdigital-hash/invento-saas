import * as XLSX from "xlsx";

import type { LowStockAlertItem } from "@/types/low-stock-alerts";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusLabel(level: LowStockAlertItem["stockLevel"]): string {
  if (level === "critical") return "Out of stock";
  if (level === "low") return "Below minimum";
  return "OK";
}

export function exportLowStockAlertsToExcel(
  alerts: LowStockAlertItem[],
): Buffer {
  const headers = [
    "Product",
    "SKU",
    "Warehouse",
    "Current Stock",
    "Minimum Stock",
    "Supplier",
    "Suggested Reorder Qty",
    "Status",
  ];

  const rows = alerts.map((a) => [
    a.name,
    a.sku ?? "",
    a.locationName,
    `${a.currentStock} ${a.unit}`,
    `${a.minimumStock} ${a.unit}`,
    a.preferredSupplierName ?? a.supplierName ?? "",
    `${a.suggestedReorderQuantity} ${a.unit}`,
    statusLabel(a.stockLevel),
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws["!cols"] = headers.map(() => ({ wch: 20 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Low Stock Alerts");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function exportLowStockAlertsToPdfHtml(
  alerts: LowStockAlertItem[],
  org: { name: string },
): string {
  const rows = alerts
    .map(
      (a) => `
    <tr>
      <td>${escapeHtml(a.name)}</td>
      <td>${escapeHtml(a.sku ?? "—")}</td>
      <td>${escapeHtml(a.locationName)}</td>
      <td>${a.currentStock} ${escapeHtml(a.unit)}</td>
      <td>${a.minimumStock} ${escapeHtml(a.unit)}</td>
      <td>${escapeHtml(a.preferredSupplierName ?? a.supplierName ?? "—")}</td>
      <td>${a.suggestedReorderQuantity} ${escapeHtml(a.unit)}</td>
      <td>${statusLabel(a.stockLevel)}</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><title>Low Stock Report</title>
<style>
body{font-family:system-ui,sans-serif;padding:24px;color:#111}
h1{margin-bottom:4px}
table{width:100%;border-collapse:collapse;font-size:11px;margin-top:16px}
th,td{border:1px solid #ddd;padding:6px;text-align:left}
th{background:#f4f4f5}
@media print{body{padding:0}}
</style></head><body>
<h1>Low Stock Report</h1>
<p>${escapeHtml(org.name)} · Generated: ${new Date().toLocaleString()}</p>
<table><thead><tr>
<th>Product</th><th>SKU</th><th>Warehouse</th><th>Current</th><th>Minimum</th><th>Supplier</th><th>Reorder Qty</th><th>Status</th>
</tr></thead><tbody>${rows}</tbody></table>
</body></html>`;
}

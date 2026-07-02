import * as XLSX from "xlsx";

import type { SerializedPurchaseOrder } from "@/types/purchase-orders";

import { pdfBrandedHeader, pdfBrandedStyles } from "@/lib/pdf/branded-header";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportPurchaseOrdersToExcel(
  orders: SerializedPurchaseOrder[],
): Buffer {
  const headers = [
    "Order Number",
    "Supplier",
    "Warehouse",
    "Status",
    "Total",
    "Expected Delivery",
    "Created At",
  ];

  const rows = orders.map((o) => [
    o.orderNumber,
    o.supplierName,
    o.locationName,
    o.status,
    o.grandTotal.toFixed(2),
    o.expectedDeliveryDate ?? "",
    new Date(o.createdAt).toISOString(),
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws["!cols"] = headers.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Purchase Orders");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function exportPurchaseOrdersListToPdfHtml(
  orders: SerializedPurchaseOrder[],
): string {
  const rows = orders
    .map(
      (o) => `
    <tr>
      <td>${escapeHtml(o.orderNumber)}</td>
      <td>${escapeHtml(o.supplierName)}</td>
      <td>${escapeHtml(o.locationName)}</td>
      <td>${escapeHtml(o.status)}</td>
      <td>${o.grandTotal.toFixed(2)} €</td>
      <td>${escapeHtml(o.expectedDeliveryDate ?? "—")}</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><title>Purchase Orders</title>
<style>
body{font-family:system-ui,sans-serif;padding:24px;color:#111}
${pdfBrandedStyles()}
table{width:100%;border-collapse:collapse;font-size:12px}
th,td{border:1px solid #ddd;padding:8px;text-align:left}
th{background:#f4f4f5}
@media print{body{padding:0}}
</style></head><body>
${pdfBrandedHeader("Purchase Orders")}
<p>Generated: ${new Date().toLocaleString()}</p>
<table><thead><tr>
<th>Order #</th><th>Supplier</th><th>Warehouse</th><th>Status</th><th>Total</th><th>Expected</th>
</tr></thead><tbody>${rows}</tbody></table>
</body></html>`;
}

export function exportPurchaseOrderDetailToPdfHtml(
  order: SerializedPurchaseOrder,
  org: { name: string; address?: string | null; phone?: string | null; email?: string | null },
): string {
  const itemRows = (order.items ?? [])
    .map(
      (item) => `
    <tr>
      <td>${escapeHtml(item.productName)}</td>
      <td>${escapeHtml(item.productSku ?? "—")}</td>
      <td>${item.quantityOrdered}</td>
      <td>${item.quantityReceived}</td>
      <td>${item.purchasePrice.toFixed(2)} €</td>
      <td>${item.discount.toFixed(2)} €</td>
      <td>${item.vatRate}%</td>
      <td>${item.lineTotal.toFixed(2)} €</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><title>PO ${escapeHtml(order.orderNumber)}</title>
<style>
body{font-family:system-ui,sans-serif;padding:32px;color:#111;max-width:900px;margin:0 auto}
.header{display:flex;justify-content:space-between;margin-bottom:24px}
h1{font-size:22px;margin:0}
.meta{font-size:13px;color:#555;line-height:1.6}
table{width:100%;border-collapse:collapse;font-size:12px;margin-top:16px}
th,td{border:1px solid #ddd;padding:8px;text-align:left}
th{background:#f4f4f5}
.totals{margin-top:16px;text-align:right;font-size:14px}
.signature{margin-top:48px;border-top:1px solid #ccc;padding-top:16px}
@media print{body{padding:16px}}
</style></head><body>
<div class="header">
  <div>
    <h1>Purchase Order</h1>
    <div class="meta"><strong>${escapeHtml(org.name)}</strong><br/>
    ${escapeHtml(org.address ?? "")}<br/>
    ${escapeHtml(org.phone ?? "")} ${escapeHtml(org.email ?? "")}</div>
  </div>
  <div class="meta" style="text-align:right">
    <strong>${escapeHtml(order.orderNumber)}</strong><br/>
    Date: ${new Date(order.createdAt).toLocaleDateString()}<br/>
    Expected: ${escapeHtml(order.expectedDeliveryDate ?? "—")}<br/>
    Status: ${escapeHtml(order.status)}
  </div>
</div>
<div class="meta">
  <strong>Supplier:</strong> ${escapeHtml(order.supplierName)}<br/>
  <strong>Warehouse:</strong> ${escapeHtml(order.locationName)}<br/>
  ${order.referenceNumber ? `<strong>Reference:</strong> ${escapeHtml(order.referenceNumber)}<br/>` : ""}
  ${order.notes ? `<strong>Notes:</strong> ${escapeHtml(order.notes)}` : ""}
</div>
<table><thead><tr>
<th>Product</th><th>SKU</th><th>Ordered</th><th>Received</th><th>Price</th><th>Discount</th><th>Tax</th><th>Total</th>
</tr></thead><tbody>${itemRows}</tbody></table>
<div class="totals">
  Subtotal: ${order.subtotal.toFixed(2)} €<br/>
  VAT: ${order.vatTotal.toFixed(2)} €<br/>
  <strong>Grand Total: ${order.grandTotal.toFixed(2)} €</strong>
</div>
<div class="signature">
  <p>Authorized signature: ___________________________</p>
  <p>Date: ___________________________</p>
</div>
</body></html>`;
}

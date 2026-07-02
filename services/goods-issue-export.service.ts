import * as XLSX from "xlsx";

import type { SerializedGoodsIssue } from "@/types/goods-issues";

export function exportIssuesToExcel(issues: SerializedGoodsIssue[]): Buffer {
  const headers = [
    "Issue Number",
    "Department",
    "Employee",
    "Issue Date",
    "Status",
    "Items",
    "Grand Total",
    "Created At",
  ];

  const rows = issues.map((i) => [
    i.issueNumber,
    i.department,
    i.employeeName,
    i.issueDate,
    i.status,
    i.itemCount,
    i.grandTotal.toFixed(2),
    new Date(i.createdAt).toISOString(),
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws["!cols"] = headers.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Goods Issues");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

import { pdfBrandedHeader, pdfBrandedStyles } from "@/lib/pdf/branded-header";

export function exportIssuesToPdfHtml(issues: SerializedGoodsIssue[]): string {
  const rows = issues
    .map(
      (i) => `
    <tr>
      <td>${escapeHtml(i.issueNumber)}</td>
      <td>${escapeHtml(i.department)}</td>
      <td>${escapeHtml(i.employeeName)}</td>
      <td>${escapeHtml(i.issueDate)}</td>
      <td>${escapeHtml(i.status)}</td>
      <td>${i.itemCount}</td>
      <td>${i.grandTotal.toFixed(2)} €</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Goods Issues Export</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
    ${pdfBrandedStyles()}
    h1 { font-size: 20px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f4f4f5; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  ${pdfBrandedHeader("Goods Issues Report")}
  <p>Generated: ${new Date().toLocaleString()}</p>
  <table>
    <thead>
      <tr>
        <th>Issue #</th><th>Department</th><th>Employee</th>
        <th>Date</th><th>Status</th><th>Items</th><th>Total</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

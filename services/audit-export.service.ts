import * as XLSX from "xlsx";

import type { SerializedAuditLog } from "@/types/audit";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportAuditLogsToExcel(logs: SerializedAuditLog[]): Buffer {
  const headers = [
    "Date",
    "User",
    "Module",
    "Action",
    "Entity",
    "IP",
    "Device/Browser",
  ];
  const rows = logs.map((l) => [
    new Date(l.createdAt).toLocaleString(),
    l.userName ?? l.userId,
    l.module,
    l.action,
    l.entityLabel ?? l.entityId ?? "",
    l.ipAddress ?? "",
    l.userAgent ?? "",
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Audit Log");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function exportAuditLogsToCsv(logs: SerializedAuditLog[]): string {
  const headers = [
    "Date",
    "User",
    "Module",
    "Action",
    "Entity",
    "Old Value",
    "New Value",
    "IP",
    "User Agent",
  ];
  const rows = logs.map((l) => [
    new Date(l.createdAt).toISOString(),
    l.userName ?? l.userId,
    l.module,
    l.action,
    l.entityLabel ?? "",
    l.oldValue ? JSON.stringify(l.oldValue) : "",
    l.newValue ? JSON.stringify(l.newValue) : "",
    l.ipAddress ?? "",
    l.userAgent ?? "",
  ]);
  return [headers, ...rows]
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");
}

export function exportAuditLogsToPdfHtml(
  logs: SerializedAuditLog[],
  orgName: string,
): string {
  const rows = logs
    .map(
      (l) => `
    <tr>
      <td>${escapeHtml(new Date(l.createdAt).toLocaleString())}</td>
      <td>${escapeHtml(l.userName ?? l.userId)}</td>
      <td>${escapeHtml(l.module)}</td>
      <td>${escapeHtml(l.action)}</td>
      <td>${escapeHtml(l.entityLabel ?? "—")}</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Audit Log</title>
<style>body{font-family:system-ui,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #ddd;padding:6px}th{background:#f4f4f5}</style>
</head><body><h1>Audit Log</h1><p>${escapeHtml(orgName)} · ${new Date().toLocaleString()}</p>
<table><thead><tr><th>Date</th><th>User</th><th>Module</th><th>Action</th><th>Entity</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}

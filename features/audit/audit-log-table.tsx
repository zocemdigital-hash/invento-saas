"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SerializedAuditLog } from "@/types/audit";

interface AuditLogTableLabels {
  date: string;
  user: string;
  module: string;
  action: string;
  entity: string;
  ip: string;
  device: string;
  empty: string;
  modules: Record<string, string>;
  actions: Record<string, string>;
}

interface AuditLogTableProps {
  logs: SerializedAuditLog[];
  labels: AuditLogTableLabels;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "short",
    timeStyle: "medium",
  });
}

function parseDevice(ua: string | null) {
  if (!ua) return "—";
  if (ua.length <= 48) return ua;
  return `${ua.slice(0, 48)}…`;
}

export function AuditLogTable({ logs, labels }: AuditLogTableProps) {
  if (logs.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        {labels.empty}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.date}</TableHead>
            <TableHead>{labels.user}</TableHead>
            <TableHead>{labels.module}</TableHead>
            <TableHead>{labels.action}</TableHead>
            <TableHead>{labels.entity}</TableHead>
            <TableHead className="hidden lg:table-cell">{labels.ip}</TableHead>
            <TableHead className="hidden xl:table-cell">{labels.device}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="whitespace-nowrap text-sm">
                {formatDate(log.createdAt)}
              </TableCell>
              <TableCell className="text-sm">
                {log.userName ?? log.userId.slice(0, 10)}
              </TableCell>
              <TableCell className="text-sm">
                {labels.modules[log.module] ?? log.module}
              </TableCell>
              <TableCell className="text-sm">
                {labels.actions[log.action] ?? log.action}
              </TableCell>
              <TableCell className="text-sm max-w-[200px] truncate">
                {log.entityLabel ?? log.entityId ?? "—"}
              </TableCell>
              <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                {log.ipAddress ?? "—"}
              </TableCell>
              <TableCell className="hidden xl:table-cell text-xs text-muted-foreground">
                {parseDevice(log.userAgent)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

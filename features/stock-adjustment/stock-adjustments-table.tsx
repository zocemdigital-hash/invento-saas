"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import Link from "next/link";
import { Eye } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SerializedStockAdjustment } from "@/types/stock-adjustments";
import type { StockAdjustmentReason } from "@prisma/client";

interface StockAdjustmentsTableLabels {
  adjustmentNumber: string;
  location: string;
  employee: string;
  reason: string;
  status: string;
  items: string;
  total: string;
  createdAt: string;
  actions: string;
  view: string;
  statusDraft: string;
  statusCompleted: string;
  statusCancelled: string;
  reasons: Record<StockAdjustmentReason, string>;
}

interface StockAdjustmentsTableProps {
  adjustments: SerializedStockAdjustment[];
  labels: StockAdjustmentsTableLabels;
}

function statusVariant(status: string) {
  switch (status) {
    case "COMPLETED":
      return "default" as const;
    case "CANCELLED":
      return "destructive" as const;
    default:
      return "secondary" as const;
  }
}

export function StockAdjustmentsTable({
  adjustments,
  labels,
}: StockAdjustmentsTableProps) {
  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    COMPLETED: labels.statusCompleted,
    CANCELLED: labels.statusCancelled,
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.adjustmentNumber}</TableHead>
            <TableHead>{labels.location}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.employee}</TableHead>
            <TableHead>{labels.reason}</TableHead>
            <TableHead>{labels.status}</TableHead>
            <TableHead className="hidden lg:table-cell">{labels.items}</TableHead>
            <TableHead className="text-right">{labels.total}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.createdAt}</TableHead>
            <TableHead className="text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {adjustments.map((adjustment) => (
            <TableRow key={adjustment.id}>
              <TableCell className="font-medium">
                {adjustment.adjustmentNumber}
              </TableCell>
              <TableCell>{adjustment.locationName}</TableCell>
              <TableCell className="hidden md:table-cell max-w-[140px] truncate">
                {adjustment.employeeName}
              </TableCell>
              <TableCell>
                {labels.reasons[adjustment.reason] ?? adjustment.reason}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(adjustment.status)}>
                  {statusLabels[adjustment.status] ?? adjustment.status}
                </Badge>
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                {adjustment.itemCount}
              </TableCell>
              <TableCell className="text-right font-medium">
                {formatCurrency(adjustment.grandTotal)}
              </TableCell>
              <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                {new Date(adjustment.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" asChild>
                  <Link
                    href={`/dashboard/inventory/stock-adjustments/${adjustment.id}`}
                  >
                    <Eye className="size-4" />
                    <span className="sr-only">{labels.view}</span>
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function StockAdjustmentsTableEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}

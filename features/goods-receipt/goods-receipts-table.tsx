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
import type { SerializedGoodsReceipt } from "@/types/goods-receipts";

interface GoodsReceiptsTableLabels {
  receiptNumber: string;
  supplier: string;
  location: string;
  status: string;
  source: string;
  items: string;
  total: string;
  deliveryDate: string;
  actions: string;
  view: string;
  noSupplier: string;
  statusDraft: string;
  statusPending: string;
  statusCompleted: string;
  statusCancelled: string;
  sourceManual: string;
  sourceAi: string;
  sourceExcel: string;
}

interface GoodsReceiptsTableProps {
  receipts: SerializedGoodsReceipt[];
  labels: GoodsReceiptsTableLabels;
}

function statusVariant(status: string) {
  switch (status) {
    case "COMPLETED":
      return "default" as const;
    case "DRAFT":
    case "PENDING":
      return "secondary" as const;
    case "CANCELLED":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

export function GoodsReceiptsTable({
  receipts,
  labels,
}: GoodsReceiptsTableProps) {
  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    PENDING: labels.statusPending,
    COMPLETED: labels.statusCompleted,
    CANCELLED: labels.statusCancelled,
  };

  const sourceLabels: Record<string, string> = {
    MANUAL: labels.sourceManual,
    AI_INVOICE: labels.sourceAi,
    EXCEL: labels.sourceExcel,
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.receiptNumber}</TableHead>
            <TableHead>{labels.supplier}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.location}</TableHead>
            <TableHead>{labels.status}</TableHead>
            <TableHead className="hidden sm:table-cell">{labels.source}</TableHead>
            <TableHead className="hidden lg:table-cell">{labels.items}</TableHead>
            <TableHead className="text-right">{labels.total}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.deliveryDate}</TableHead>
            <TableHead className="text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {receipts.map((receipt) => (
            <TableRow key={receipt.id}>
              <TableCell className="font-medium">{receipt.receiptNumber}</TableCell>
              <TableCell className="max-w-[140px] truncate">
                {receipt.supplierName ?? labels.noSupplier}
              </TableCell>
              <TableCell className="hidden md:table-cell">{receipt.locationName}</TableCell>
              <TableCell>
                <Badge variant={statusVariant(receipt.status)}>
                  {statusLabels[receipt.status] ?? receipt.status}
                </Badge>
              </TableCell>
              <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">
                {sourceLabels[receipt.source] ?? receipt.source}
              </TableCell>
              <TableCell className="hidden lg:table-cell">{receipt.itemCount}</TableCell>
              <TableCell className="text-right font-medium">
                {formatCurrency(receipt.grandTotal)}
              </TableCell>
              <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                {receipt.deliveryDate ?? "—"}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/dashboard/inventory/goods-receipt/${receipt.id}`}>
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

export function GoodsReceiptsTableEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}

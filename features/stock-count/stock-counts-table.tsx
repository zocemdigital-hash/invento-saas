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
import type { SerializedStockCount } from "@/types/stock-counts";

interface StockCountsTableLabels {
  countNumber: string;
  location: string;
  employee: string;
  status: string;
  items: string;
  variance: string;
  createdAt: string;
  actions: string;
  view: string;
  statusDraft: string;
  statusInProgress: string;
  statusCompleted: string;
}

interface StockCountsTableProps {
  counts: SerializedStockCount[];
  labels: StockCountsTableLabels;
}

function statusVariant(status: string) {
  switch (status) {
    case "COMPLETED":
      return "default" as const;
    case "IN_PROGRESS":
      return "secondary" as const;
    case "DRAFT":
      return "outline" as const;
    default:
      return "outline" as const;
  }
}

export function StockCountsTable({ counts, labels }: StockCountsTableProps) {
  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    IN_PROGRESS: labels.statusInProgress,
    COMPLETED: labels.statusCompleted,
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.countNumber}</TableHead>
            <TableHead>{labels.location}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.employee}</TableHead>
            <TableHead>{labels.status}</TableHead>
            <TableHead className="hidden lg:table-cell">{labels.items}</TableHead>
            <TableHead className="text-right">{labels.variance}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.createdAt}</TableHead>
            <TableHead className="text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {counts.map((count) => (
            <TableRow key={count.id}>
              <TableCell className="font-medium">{count.countNumber}</TableCell>
              <TableCell>{count.locationName}</TableCell>
              <TableCell className="hidden md:table-cell max-w-[140px] truncate">
                {count.employeeName}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(count.status)}>
                  {statusLabels[count.status] ?? count.status}
                </Badge>
              </TableCell>
              <TableCell className="hidden lg:table-cell">{count.itemCount}</TableCell>
              <TableCell className="text-right font-medium">
                {formatCurrency(count.totalVarianceValue)}
              </TableCell>
              <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                {new Date(count.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/dashboard/inventory/stock-count/${count.id}`}>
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

export function StockCountsTableEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}

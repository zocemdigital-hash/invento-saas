"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";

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
import type { LedgerEntry } from "@/types/inventory-ledger";

interface LedgerTableLabels {
  date: string;
  product: string;
  warehouse: string;
  type: string;
  referenceType: string;
  quantityIn: string;
  quantityOut: string;
  balanceAfter: string;
  reference: string;
  notes: string;
  viewReference: string;
  typeIn: string;
  typeOut: string;
  typeAdjustment: string;
  refGoodsReceipt: string;
  refGoodsIssue: string;
  refStockCount: string;
  refStockTransfer: string;
  refStockAdjustment: string;
  refAdjustment: string;
}

interface LedgerTableProps {
  entries: LedgerEntry[];
  labels: LedgerTableLabels;
}

function typeVariant(type: string) {
  switch (type) {
    case "IN":
      return "default" as const;
    case "OUT":
      return "destructive" as const;
    default:
      return "secondary" as const;
  }
}

export function LedgerTable({ entries, labels }: LedgerTableProps) {
  const typeLabels: Record<string, string> = {
    IN: labels.typeIn,
    OUT: labels.typeOut,
    ADJUSTMENT: labels.typeAdjustment,
  };

  const refLabels: Record<string, string> = {
    GOODS_RECEIPT: labels.refGoodsReceipt,
    GOODS_ISSUE: labels.refGoodsIssue,
    STOCK_COUNT: labels.refStockCount,
    STOCK_TRANSFER: labels.refStockTransfer,
    STOCK_ADJUSTMENT: labels.refStockAdjustment,
    ADJUSTMENT: labels.refAdjustment,
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.date}</TableHead>
            <TableHead>{labels.product}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.warehouse}</TableHead>
            <TableHead>{labels.type}</TableHead>
            <TableHead className="hidden lg:table-cell">{labels.referenceType}</TableHead>
            <TableHead className="text-right">{labels.quantityIn}</TableHead>
            <TableHead className="text-right">{labels.quantityOut}</TableHead>
            <TableHead className="hidden md:table-cell text-right">
              {labels.balanceAfter}
            </TableHead>
            <TableHead>{labels.reference}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                {new Date(entry.date).toLocaleString()}
              </TableCell>
              <TableCell className="font-medium">{entry.productName}</TableCell>
              <TableCell className="hidden md:table-cell">
                {entry.warehouseName}
              </TableCell>
              <TableCell>
                <Badge variant={typeVariant(entry.transactionType)}>
                  {typeLabels[entry.transactionType] ?? entry.transactionType}
                </Badge>
              </TableCell>
              <TableCell className="hidden lg:table-cell text-sm">
                {refLabels[entry.referenceType] ?? entry.referenceType}
              </TableCell>
              <TableCell className="text-right text-green-600">
                {entry.quantityIn ?? "—"}
              </TableCell>
              <TableCell className="text-right text-destructive">
                {entry.quantityOut ?? "—"}
              </TableCell>
              <TableCell className="hidden md:table-cell text-right">
                {entry.balanceAfter ?? "—"}
              </TableCell>
              <TableCell>
                {entry.referenceHref ? (
                  <Button variant="link" size="sm" className="h-auto p-0" asChild>
                    <Link href={entry.referenceHref}>
                      {entry.reference}
                      <ExternalLink className="ml-1 size-3" />
                      <span className="sr-only">{labels.viewReference}</span>
                    </Link>
                  </Button>
                ) : (
                  entry.reference
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function LedgerTableEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}

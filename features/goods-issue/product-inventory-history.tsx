"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ProductHistoryEntry } from "@/types/goods-issues";

interface ProductInventoryHistoryProps {
  history: ProductHistoryEntry[];
  summary: {
    receiptCount: number;
    issueCount: number;
    currentStock: number;
  };
  unit: string;
  labels: {
    title: string;
    date: string;
    type: string;
    reference: string;
    quantity: string;
    balance: string;
    receipts: string;
    issues: string;
    currentStock: string;
    typeReceipt: string;
    typeIssue: string;
    typeAdjustment: string;
    directionIn: string;
    directionOut: string;
  };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ProductInventoryHistory({
  history,
  summary,
  unit,
  labels,
}: ProductInventoryHistoryProps) {
  const typeLabels: Record<ProductHistoryEntry["type"], string> = {
    receipt: labels.typeReceipt,
    issue: labels.typeIssue,
    adjustment: labels.typeAdjustment,
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="py-3">
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">{labels.receipts}</p>
            <p className="text-xl font-bold">{summary.receiptCount}</p>
          </CardContent>
        </Card>
        <Card className="py-3">
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">{labels.issues}</p>
            <p className="text-xl font-bold">{summary.issueCount}</p>
          </CardContent>
        </Card>
        <Card className="py-3">
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">{labels.currentStock}</p>
            <p className="text-xl font-bold">
              {summary.currentStock} {unit}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{labels.title}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              —
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{labels.date}</TableHead>
                  <TableHead>{labels.type}</TableHead>
                  <TableHead>{labels.reference}</TableHead>
                  <TableHead className="text-right">{labels.quantity}</TableHead>
                  <TableHead className="text-right">{labels.balance}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...history].reverse().map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {formatDate(entry.date)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="gap-1">
                        {entry.direction === "in" ? (
                          <ArrowDownLeft className="size-3 text-green-600" />
                        ) : (
                          <ArrowUpRight className="size-3 text-red-600" />
                        )}
                        {typeLabels[entry.type]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {entry.href ? (
                        <Link
                          href={entry.href}
                          className="text-primary hover:underline text-sm"
                        >
                          {entry.reference}
                        </Link>
                      ) : (
                        <span className="text-sm">{entry.reference}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {entry.direction === "in" ? "+" : "-"}
                      {entry.quantity}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {entry.balance} {unit}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

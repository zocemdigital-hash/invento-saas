"use client";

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
import type { SerializedStockTransfer } from "@/types/stock-transfers";

interface StockTransfersTableLabels {
  transferNumber: string;
  source: string;
  destination: string;
  status: string;
  items: string;
  createdAt: string;
  actions: string;
  view: string;
  statusDraft: string;
  statusSent: string;
  statusReceived: string;
  statusCancelled: string;
}

interface StockTransfersTableProps {
  transfers: SerializedStockTransfer[];
  labels: StockTransfersTableLabels;
}

function statusVariant(status: string) {
  switch (status) {
    case "RECEIVED":
      return "default" as const;
    case "SENT":
      return "secondary" as const;
    case "CANCELLED":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

export function StockTransfersTable({
  transfers,
  labels,
}: StockTransfersTableProps) {
  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    SENT: labels.statusSent,
    RECEIVED: labels.statusReceived,
    CANCELLED: labels.statusCancelled,
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.transferNumber}</TableHead>
            <TableHead>{labels.source}</TableHead>
            <TableHead>{labels.destination}</TableHead>
            <TableHead>{labels.status}</TableHead>
            <TableHead className="hidden lg:table-cell">{labels.items}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.createdAt}</TableHead>
            <TableHead className="text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transfers.map((transfer) => (
            <TableRow key={transfer.id}>
              <TableCell className="font-medium">
                {transfer.transferNumber}
              </TableCell>
              <TableCell>{transfer.sourceLocationName}</TableCell>
              <TableCell>{transfer.destinationLocationName}</TableCell>
              <TableCell>
                <Badge variant={statusVariant(transfer.status)}>
                  {statusLabels[transfer.status] ?? transfer.status}
                </Badge>
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                {transfer.itemCount}
              </TableCell>
              <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                {new Date(transfer.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" asChild>
                  <Link
                    href={`/dashboard/inventory/stock-transfers/${transfer.id}`}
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

export function StockTransfersTableEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}

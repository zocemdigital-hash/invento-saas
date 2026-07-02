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
import type { SerializedPurchaseOrder } from "@/types/purchase-orders";

interface PurchaseOrdersTableLabels {
  orderNumber: string;
  supplier: string;
  warehouse: string;
  status: string;
  total: string;
  createdAt: string;
  expectedDelivery: string;
  actions: string;
  view: string;
  statusDraft: string;
  statusSent: string;
  statusPartiallyReceived: string;
  statusReceived: string;
  statusCancelled: string;
}

interface PurchaseOrdersTableProps {
  orders: SerializedPurchaseOrder[];
  labels: PurchaseOrdersTableLabels;
}

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

function statusVariant(status: string) {
  switch (status) {
    case "RECEIVED":
      return "default" as const;
    case "SENT":
      return "secondary" as const;
    case "PARTIALLY_RECEIVED":
      return "outline" as const;
    case "CANCELLED":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

export function PurchaseOrdersTable({
  orders,
  labels,
}: PurchaseOrdersTableProps) {
  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    SENT: labels.statusSent,
    PARTIALLY_RECEIVED: labels.statusPartiallyReceived,
    RECEIVED: labels.statusReceived,
    CANCELLED: labels.statusCancelled,
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.orderNumber}</TableHead>
            <TableHead>{labels.supplier}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.warehouse}</TableHead>
            <TableHead>{labels.status}</TableHead>
            <TableHead className="text-right">{labels.total}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.createdAt}</TableHead>
            <TableHead className="hidden lg:table-cell">
              {labels.expectedDelivery}
            </TableHead>
            <TableHead className="text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id}>
              <TableCell className="font-medium">{order.orderNumber}</TableCell>
              <TableCell>{order.supplierName}</TableCell>
              <TableCell className="hidden md:table-cell">
                {order.locationName}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(order.status)}>
                  {statusLabels[order.status] ?? order.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right font-medium">
                {formatCurrency(order.grandTotal)}
              </TableCell>
              <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                {new Date(order.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                {formatDate(order.expectedDeliveryDate)}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" asChild>
                  <Link
                    href={`/dashboard/inventory/purchase-orders/${order.id}`}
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

export function PurchaseOrdersTableEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}

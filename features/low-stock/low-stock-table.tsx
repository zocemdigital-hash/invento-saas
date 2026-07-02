import Link from "next/link";
import Image from "next/image";
import { Package } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderNowButton } from "@/features/low-stock/order-now-button";
import { StockLevelBadge } from "@/features/low-stock/stock-level-badge";
import type { LowStockAlertItem } from "@/types/low-stock-alerts";

interface LowStockTableLabels {
  product: string;
  sku: string;
  warehouse: string;
  currentStock: string;
  minimumStock: string;
  supplier: string;
  reorderQty: string;
  status: string;
  actions: string;
  orderNow: string;
  orderSuccess: string;
  orderError: string;
  noSku: string;
  statusHealthy: string;
  statusLow: string;
  statusCritical: string;
}

interface LowStockTableProps {
  alerts: LowStockAlertItem[];
  labels: LowStockTableLabels;
}

export function LowStockTable({ alerts, labels }: LowStockTableProps) {
  return (
    <div className="rounded-xl border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">{labels.product}</TableHead>
            <TableHead>{labels.sku}</TableHead>
            <TableHead>{labels.warehouse}</TableHead>
            <TableHead>{labels.currentStock}</TableHead>
            <TableHead>{labels.minimumStock}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.supplier}</TableHead>
            <TableHead>{labels.reorderQty}</TableHead>
            <TableHead>{labels.status}</TableHead>
            <TableHead className="pr-4 text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {alerts.map((alert) => (
            <TableRow key={alert.id}>
              <TableCell className="pl-4">
                <div className="flex items-center gap-3">
                  <Image
                    src={alert.imageThumbnailUrl ?? ""}
                    alt={alert.name}
                    width={36}
                    height={36}
                    className="size-9 rounded-lg object-cover"
                    unoptimized
                  />
                  <Link
                    href={`/dashboard/products/${alert.id}`}
                    className="font-medium hover:text-primary"
                  >
                    {alert.name}
                  </Link>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {alert.sku ?? labels.noSku}
              </TableCell>
              <TableCell>{alert.locationName}</TableCell>
              <TableCell>
                {alert.currentStock} {alert.unit}
              </TableCell>
              <TableCell>
                {alert.minimumStock} {alert.unit}
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {alert.preferredSupplierName ?? alert.supplierName ?? "—"}
              </TableCell>
              <TableCell>
                {alert.suggestedReorderQuantity} {alert.unit}
              </TableCell>
              <TableCell>
                <StockLevelBadge
                  level={alert.stockLevel}
                  labels={{
                    healthy: labels.statusHealthy,
                    low: labels.statusLow,
                    critical: labels.statusCritical,
                  }}
                />
              </TableCell>
              <TableCell className="pr-4 text-right">
                <OrderNowButton
                  productId={alert.id}
                  labels={{
                    orderNow: labels.orderNow,
                    success: labels.orderSuccess,
                    error: labels.orderError,
                  }}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function LowStockTableEmpty({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-16 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-full border bg-background">
        <Package className="size-5 text-muted-foreground" />
      </span>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

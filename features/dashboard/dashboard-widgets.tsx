"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  PackageX,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderNowButton } from "@/features/low-stock/order-now-button";
import type { DashboardWidgetsData } from "@/types/dashboard";

interface DashboardWidgetsProps {
  data: DashboardWidgetsData;
  labels: Record<string, string>;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    dateStyle: "medium",
  });
}

export function DashboardWidgets({ data, labels }: DashboardWidgetsProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="py-4">
        <CardHeader className="flex flex-row items-center justify-between px-4 pb-2">
          <CardTitle className="text-base">{labels.lowStock}</CardTitle>
          <Link
            href="/dashboard/inventory/low-stock"
            className="text-xs text-primary hover:underline"
          >
            {labels.viewAll}
          </Link>
        </CardHeader>
        <CardContent className="px-4 space-y-3">
          {data.lowStockProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {labels.noLowStock}
            </p>
          ) : (
            data.lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/40"
              >
                <Image
                  src={p.imageThumbnailUrl ?? p.imageUrl ?? ""}
                  alt={p.name}
                  width={40}
                  height={40}
                  className="size-10 rounded-lg object-cover"
                  unoptimized
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.sku ?? "—"} · {p.locationName}
                  </p>
                  <p className="text-xs">
                    <span
                      className={
                        p.currentStock === 0
                          ? "text-destructive font-medium"
                          : "text-amber-600"
                      }
                    >
                      {p.currentStock} / {p.minimumStock} {p.unit}
                    </span>
                  </p>
                </div>
                <OrderNowButton
                  productId={p.id}
                  labels={{
                    orderNow: labels.orderNow,
                    success: labels.orderSuccess,
                    error: labels.orderError,
                  }}
                />
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardHeader className="flex flex-row items-center justify-between px-4 pb-2">
          <CardTitle className="text-base">{labels.latestReceipts}</CardTitle>
          <Link
            href="/dashboard/inventory/goods-receipt"
            className="text-xs text-primary hover:underline"
          >
            {labels.viewAll}
          </Link>
        </CardHeader>
        <CardContent className="px-4 space-y-2">
          {data.latestReceipts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {labels.noReceipts}
            </p>
          ) : (
            data.latestReceipts.map((r) => (
              <Link
                key={r.id}
                href={`/dashboard/inventory/goods-receipt/${r.id}`}
                className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/40"
              >
                <div>
                  <p className="text-sm font-medium">{r.receiptNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.supplierName ?? "—"} · {formatDate(r.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">
                    {formatCurrency(r.grandTotal)}
                  </p>
                  <Badge variant="secondary" className="text-xs">
                    {r.status}
                  </Badge>
                </div>
              </Link>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardHeader className="px-4 pb-2">
          <CardTitle className="text-base">{labels.recentTransactions}</CardTitle>
        </CardHeader>
        <CardContent className="px-4 space-y-2">
          {data.recentTransactions.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {labels.noTransactions}
            </p>
          ) : (
            data.recentTransactions.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div>
                  <p className="text-sm font-medium">{t.productName}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(t.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <Badge
                    variant={
                      t.type === "IN"
                        ? "default"
                        : t.type === "OUT"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {t.type}
                  </Badge>
                  <p className="mt-1 text-sm tabular-nums">
                    {t.quantity} {t.unit}
                  </p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardHeader className="flex flex-row items-center justify-between px-4 pb-2">
          <CardTitle className="text-base">{labels.recentSuppliers}</CardTitle>
          <Link
            href="/dashboard/suppliers"
            className="text-xs text-primary hover:underline"
          >
            {labels.viewAll}
          </Link>
        </CardHeader>
        <CardContent className="px-4 space-y-2">
          {data.recentSuppliers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {labels.noSuppliers}
            </p>
          ) : (
            data.recentSuppliers.map((s) => (
              <Link
                key={s.id}
                href={`/dashboard/suppliers/${s.id}`}
                className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/40"
              >
                <Image
                  src={s.logoThumbnailUrl ?? s.logoUrl ?? ""}
                  alt={s.companyName}
                  width={36}
                  height={36}
                  className="size-9 rounded-full object-cover"
                  unoptimized
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.companyName}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.productCount} {labels.products} ·{" "}
                    {s.lastDeliveryDate
                      ? formatDate(s.lastDeliveryDate)
                      : labels.noDelivery}
                  </p>
                </div>
                <ArrowRight className="size-4 text-muted-foreground" />
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function DashboardAlerts({
  alerts,
  labels,
}: {
  alerts: DashboardWidgetsData["alerts"];
  labels: Record<string, string>;
}) {
  if (alerts.length === 0) return null;

  const icons = {
    low_stock: AlertTriangle,
    out_of_stock: PackageX,
    pending_receipts: ArrowRight,
    adjustments: ArrowRight,
  };

  const variants = {
    warning: "border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10",
    destructive: "border-red-500/30 bg-red-500/5 hover:bg-red-500/10",
    info: "border-blue-500/30 bg-blue-500/5 hover:bg-blue-500/10",
    default: "border-border bg-muted/30 hover:bg-muted/50",
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {alerts.map((alert) => {
        const Icon = icons[alert.type];
        return (
          <Link
            key={alert.id}
            href={alert.href}
            className={`flex items-center gap-3 rounded-xl border p-4 transition-colors ${variants[alert.severity]}`}
          >
            <Icon className="size-5 shrink-0" />
            <div>
              <p className="text-sm font-medium">{labels[alert.type]}</p>
              <p className="text-2xl font-bold">{alert.count}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

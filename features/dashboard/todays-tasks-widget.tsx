"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ClipboardList,
  PackageMinus,
  ShoppingCart,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderNowButton } from "@/features/low-stock/order-now-button";
import type { TodaysTasksData } from "@/types/dashboard";

interface TodaysTasksWidgetProps {
  tasks: TodaysTasksData;
  labels: {
    title: string;
    lowStock: string;
    pendingOrders: string;
    openCounts: string;
    pendingReceipts: string;
    viewAll: string;
    none: string;
    orderNow: string;
    orderSuccess: string;
    orderError: string;
  };
}

export function TodaysTasksWidget({ tasks, labels }: TodaysTasksWidgetProps) {
  const sections = [
    {
      key: "lowStock",
      icon: AlertTriangle,
      label: labels.lowStock,
      count: tasks.lowStockProducts.length,
      href: "/dashboard/inventory/low-stock",
      tone: "text-amber-600",
    },
    {
      key: "pendingOrders",
      icon: ShoppingCart,
      label: labels.pendingOrders,
      count: tasks.pendingPurchaseOrders,
      href: "/dashboard/inventory/purchase-orders?status=SENT",
      tone: "text-blue-600",
    },
    {
      key: "openCounts",
      icon: ClipboardList,
      label: labels.openCounts,
      count: tasks.openStockCounts,
      href: "/dashboard/inventory/stock-count?status=IN_PROGRESS",
      tone: "text-violet-600",
    },
    {
      key: "pendingReceipts",
      icon: PackageMinus,
      label: labels.pendingReceipts,
      count: tasks.pendingGoodsReceipts,
      href: "/dashboard/inventory/goods-receipt?status=PENDING",
      tone: "text-orange-600",
    },
  ];

  const hasTasks = sections.some((section) => section.count > 0);

  return (
    <Card className="py-4">
      <CardHeader className="px-4 pb-2">
        <CardTitle className="text-base">{labels.title}</CardTitle>
      </CardHeader>
      <CardContent className="px-4 space-y-4">
        {!hasTasks ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {labels.none}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <Link
                  key={section.key}
                  href={section.href}
                  className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`size-4 ${section.tone}`} />
                    <span className="text-sm font-medium">{section.label}</span>
                  </div>
                  <span className="text-lg font-semibold tabular-nums">
                    {section.count}
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {tasks.lowStockProducts.length > 0 && (
          <div className="space-y-2 border-t pt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{labels.lowStock}</p>
              <Link
                href="/dashboard/inventory/low-stock"
                className="text-xs text-primary hover:underline"
              >
                {labels.viewAll}
              </Link>
            </div>
            {tasks.lowStockProducts.slice(0, 3).map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-2 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {product.currentStock}/{product.minimumStock} {product.unit}
                  </p>
                </div>
                <OrderNowButton
                  productId={product.id}
                  labels={{
                    orderNow: labels.orderNow,
                    success: labels.orderSuccess,
                    error: labels.orderError,
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

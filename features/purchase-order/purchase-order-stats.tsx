"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { ClipboardList, Euro, PackageCheck, Truck } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { PurchaseOrderStats } from "@/types/purchase-orders";

interface PurchaseOrderStatsCardsLabels {
  openOrders: string;
  waitingDelivery: string;
  receivedToday: string;
  purchaseValueThisMonth: string;
}

interface PurchaseOrderStatsCardsProps {
  stats: PurchaseOrderStats;
  labels: PurchaseOrderStatsCardsLabels;
}

export function PurchaseOrderStatsCards({
  stats,
  labels,
}: PurchaseOrderStatsCardsProps) {
  const cards = [
    {
      label: labels.openOrders,
      value: String(stats.openOrders),
      icon: ClipboardList,
    },
    {
      label: labels.waitingDelivery,
      value: String(stats.waitingDelivery),
      icon: Truck,
    },
    {
      label: labels.receivedToday,
      value: String(stats.receivedToday),
      icon: PackageCheck,
    },
    {
      label: labels.purchaseValueThisMonth,
      value: formatCurrency(stats.purchaseValueThisMonth),
      icon: Euro,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="py-4">
            <CardHeader className="flex flex-row items-center justify-between px-4 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.label}
              </CardTitle>
              <Icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="px-4">
              <p className="text-2xl font-bold tracking-tight">{card.value}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

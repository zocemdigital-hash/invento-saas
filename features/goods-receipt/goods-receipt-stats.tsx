"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import {
  Clock,
  Euro,
  PackageCheck,
  PackagePlus,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { GoodsReceiptStats } from "@/types/goods-receipts";

interface GoodsReceiptStatsCardsLabels {
  todaysReceipts: string;
  totalValueToday: string;
  pendingReceipts: string;
  productsReceived: string;
}

interface GoodsReceiptStatsCardsProps {
  stats: GoodsReceiptStats;
  labels: GoodsReceiptStatsCardsLabels;
}

export function GoodsReceiptStatsCards({
  stats,
  labels,
}: GoodsReceiptStatsCardsProps) {
  const cards = [
    {
      label: labels.todaysReceipts,
      value: String(stats.todaysReceipts),
      icon: PackagePlus,
    },
    {
      label: labels.totalValueToday,
      value: formatCurrency(stats.totalValueToday),
      icon: Euro,
    },
    {
      label: labels.pendingReceipts,
      value: String(stats.pendingReceipts),
      icon: Clock,
    },
    {
      label: labels.productsReceived,
      value: String(Math.round(stats.productsReceivedToday)),
      icon: PackageCheck,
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

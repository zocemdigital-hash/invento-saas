"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { Clock, Euro, SlidersHorizontal } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { StockAdjustmentStats } from "@/types/stock-adjustments";

interface StockAdjustmentStatsCardsLabels {
  pendingAdjustments: string;
  completedToday: string;
  totalValueToday: string;
}

interface StockAdjustmentStatsCardsProps {
  stats: StockAdjustmentStats;
  labels: StockAdjustmentStatsCardsLabels;
}

export function StockAdjustmentStatsCards({
  stats,
  labels,
}: StockAdjustmentStatsCardsProps) {
  const cards = [
    {
      label: labels.pendingAdjustments,
      value: String(stats.pendingAdjustments),
      icon: SlidersHorizontal,
    },
    {
      label: labels.completedToday,
      value: String(stats.completedToday),
      icon: Clock,
    },
    {
      label: labels.totalValueToday,
      value: formatCurrency(stats.totalValueToday),
      icon: Euro,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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

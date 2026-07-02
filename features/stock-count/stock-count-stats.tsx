"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { ClipboardCheck, ClipboardList, Euro } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { StockCountStats } from "@/types/stock-counts";

interface StockCountStatsCardsLabels {
  activeCounts: string;
  completedToday: string;
  totalVarianceToday: string;
}

interface StockCountStatsCardsProps {
  stats: StockCountStats;
  labels: StockCountStatsCardsLabels;
}

export function StockCountStatsCards({
  stats,
  labels,
}: StockCountStatsCardsProps) {
  const cards = [
    {
      label: labels.activeCounts,
      value: String(stats.activeCounts),
      icon: ClipboardList,
    },
    {
      label: labels.completedToday,
      value: String(stats.completedToday),
      icon: ClipboardCheck,
    },
    {
      label: labels.totalVarianceToday,
      value: formatCurrency(stats.totalVarianceToday),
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

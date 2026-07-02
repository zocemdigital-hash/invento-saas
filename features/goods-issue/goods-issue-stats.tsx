"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { Clock, Euro, PackageMinus, PackageX } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { GoodsIssueStats } from "@/types/goods-issues";

interface GoodsIssueStatsCardsLabels {
  todaysIssues: string;
  totalValueToday: string;
  pendingIssues: string;
  productsIssued: string;
}

interface GoodsIssueStatsCardsProps {
  stats: GoodsIssueStats;
  labels: GoodsIssueStatsCardsLabels;
}

export function GoodsIssueStatsCards({
  stats,
  labels,
}: GoodsIssueStatsCardsProps) {
  const cards = [
    {
      label: labels.todaysIssues,
      value: String(stats.todaysIssues),
      icon: PackageMinus,
    },
    {
      label: labels.totalValueToday,
      value: formatCurrency(stats.totalValueToday),
      icon: Euro,
    },
    {
      label: labels.pendingIssues,
      value: String(stats.pendingIssues),
      icon: Clock,
    },
    {
      label: labels.productsIssued,
      value: String(Math.round(stats.productsIssuedToday)),
      icon: PackageX,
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

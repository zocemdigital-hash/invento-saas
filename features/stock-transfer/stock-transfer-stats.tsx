"use client";

import { ArrowLeftRight, PackageCheck, Send } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { StockTransferStats } from "@/types/stock-transfers";

interface StockTransferStatsCardsLabels {
  pendingTransfers: string;
  sentToday: string;
  receivedToday: string;
}

interface StockTransferStatsCardsProps {
  stats: StockTransferStats;
  labels: StockTransferStatsCardsLabels;
}

export function StockTransferStatsCards({
  stats,
  labels,
}: StockTransferStatsCardsProps) {
  const cards = [
    {
      label: labels.pendingTransfers,
      value: String(stats.pendingTransfers),
      icon: ArrowLeftRight,
    },
    {
      label: labels.sentToday,
      value: String(stats.sentToday),
      icon: Send,
    },
    {
      label: labels.receivedToday,
      value: String(stats.receivedToday),
      icon: PackageCheck,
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

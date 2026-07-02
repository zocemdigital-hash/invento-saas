import { AlertTriangle, PackageX, TriangleAlert } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { LowStockAlertStats } from "@/types/low-stock-alerts";

interface LowStockStatsCardsProps {
  stats: LowStockAlertStats;
  labels: {
    totalAlerts: string;
    critical: string;
    low: string;
  };
}

export function LowStockStatsCards({ stats, labels }: LowStockStatsCardsProps) {
  const cards = [
    { label: labels.totalAlerts, value: stats.totalAlerts, icon: TriangleAlert },
    { label: labels.critical, value: stats.criticalCount, icon: PackageX },
    { label: labels.low, value: stats.lowCount, icon: AlertTriangle },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map(({ label, value, icon: Icon }) => (
        <Card key={label} className="py-4">
          <CardContent className="flex items-center gap-4 px-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
              <Icon className="size-5 text-muted-foreground" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="text-2xl font-bold">{value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

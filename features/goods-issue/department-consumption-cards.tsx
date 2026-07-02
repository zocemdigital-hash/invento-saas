"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import {
  ChefHat,
  Coffee,
  Sparkles,
  UtensilsCrossed,
  Wrench,
  Wine,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DepartmentConsumption } from "@/types/goods-issues";
import type { GoodsIssueDepartment } from "@prisma/client";

interface DepartmentConsumptionCardsProps {
  data: DepartmentConsumption[];
  availableDepartments: GoodsIssueDepartment[];
  labels: Record<GoodsIssueDepartment, string> & { title: string; period: string };
}

const DEPARTMENT_ICONS: Record<
  GoodsIssueDepartment,
  React.ComponentType<{ className?: string }>
> = {
  KITCHEN: ChefHat,
  RESTAURANT: UtensilsCrossed,
  BAR: Wine,
  HOUSEKEEPING: Sparkles,
  SPA: Coffee,
  MAINTENANCE: Wrench,
};

export function DepartmentConsumptionCards({
  data,
  availableDepartments,
  labels,
}: DepartmentConsumptionCardsProps) {
  const map = new Map(data.map((d) => [d.department, d]));

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{labels.title}</h2>
        <p className="text-sm text-muted-foreground">{labels.period}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {availableDepartments.map((dept) => {
          const Icon = DEPARTMENT_ICONS[dept];
          const stats = map.get(dept) ?? { totalValue: 0, itemCount: 0 };
          return (
            <Card key={dept} className="py-3">
              <CardHeader className="flex flex-row items-center justify-between px-4 pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground truncate">
                  {labels[dept]}
                </CardTitle>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-4">
                <p className="text-lg font-bold tracking-tight">
                  {formatCurrency(stats.totalValue)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {stats.itemCount} items
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

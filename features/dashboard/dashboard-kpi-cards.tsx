"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import Link from "next/link";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Boxes,
  ClipboardPenLine,
  Euro,
  Minus,
  Package,
  PackageMinus,
  PackagePlus,
  ShoppingCart,
  SlidersHorizontal,
  Tags,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DashboardKpiTrend, DashboardKpis } from "@/types/dashboard";

type KpiCardKey = keyof DashboardKpis;

type KpiIconName =
  | "euro"
  | "package"
  | "users"
  | "tags"
  | "packagePlus"
  | "packageMinus"
  | "truck"
  | "warehouse"
  | "boxes"
  | "arrowLeftRight"
  | "slidersHorizontal"
  | "clipboardPenLine"
  | "shoppingCart";

const KPI_ICONS: Record<KpiIconName, LucideIcon> = {
  euro: Euro,
  package: Package,
  users: Users,
  tags: Tags,
  packagePlus: PackagePlus,
  packageMinus: PackageMinus,
  truck: Truck,
  warehouse: Warehouse,
  boxes: Boxes,
  arrowLeftRight: ArrowLeftRight,
  slidersHorizontal: SlidersHorizontal,
  clipboardPenLine: ClipboardPenLine,
  shoppingCart: ShoppingCart,
};

const KPI_CARD_DEFINITIONS: Array<{
  key: KpiCardKey;
  icon: KpiIconName;
  format: "currency" | "number";
  href?: string;
}> = [
  {
    key: "inventoryValue",
    icon: "euro",
    format: "currency",
    href: "/dashboard/products",
  },
  {
    key: "totalProducts",
    icon: "package",
    format: "number",
    href: "/dashboard/products",
  },
  {
    key: "lowStockCount",
    icon: "warehouse",
    format: "number",
    href: "/dashboard/inventory/low-stock",
  },
  {
    key: "goodsReceivedToday",
    icon: "packagePlus",
    format: "number",
    href: "/dashboard/inventory/goods-receipt",
  },
  {
    key: "goodsIssuedToday",
    icon: "packageMinus",
    format: "number",
    href: "/dashboard/inventory/goods-issue",
  },
  {
    key: "transfersToday",
    icon: "arrowLeftRight",
    format: "number",
    href: "/dashboard/inventory/stock-transfers",
  },
];

export type DashboardKpiLabels = Partial<Record<KpiCardKey, string>>;

interface DashboardKpiCardsProps {
  kpis: DashboardKpis;
  labels: DashboardKpiLabels;
}

const DEFAULT_KPI_TREND: DashboardKpiTrend = {
  value: 0,
  previousValue: 0,
  changePercent: 0,
  direction: "neutral",
};

function normalizeTrend(trend?: DashboardKpiTrend | null): DashboardKpiTrend {
  if (!trend) {
    return DEFAULT_KPI_TREND;
  }

  return {
    value: trend.value ?? 0,
    previousValue: trend.previousValue ?? 0,
    changePercent: trend.changePercent ?? 0,
    direction: trend.direction ?? "neutral",
  };
}

function formatValue(
  value: number | undefined | null,
  format: "currency" | "number",
) {
  const safeValue = value ?? 0;

  if (format === "currency") {
    return formatCurrency(safeValue);
  }
  return formatNumber(safeValue);
}

function TrendBadge({ trend }: { trend?: DashboardKpiTrend | null }) {
  const { direction, changePercent } = normalizeTrend(trend);
  const Icon =
    direction === "up"
      ? ArrowUpRight
      : direction === "down"
        ? ArrowDownRight
        : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium",
        direction === "up" &&
          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        direction === "down" &&
          "bg-red-500/10 text-red-600 dark:text-red-400",
        direction === "neutral" && "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="size-3" />
      {Math.abs(changePercent)}%
    </span>
  );
}

export function DashboardKpiCards({ kpis, labels }: DashboardKpiCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {KPI_CARD_DEFINITIONS.map((card) => {
        const trend = normalizeTrend(kpis?.[card.key]);
        const Icon = KPI_ICONS[card.icon];
        const label = labels[card.key] ?? card.key;

        const content = (
          <Card className="group py-4 transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between px-4 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {label}
              </CardTitle>
              <div className="rounded-lg bg-primary/10 p-2 transition-colors group-hover:bg-primary/15">
                <Icon className="size-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="px-4">
              <div className="flex items-end justify-between gap-2">
                <p className="text-2xl font-bold tracking-tight">
                  {formatValue(trend.value, card.format)}
                </p>
                <TrendBadge trend={trend} />
              </div>
            </CardContent>
          </Card>
        );

        return card.href ? (
          <Link key={card.key} href={card.href} className="block">
            {content}
          </Link>
        ) : (
          <div key={card.key}>{content}</div>
        );
      })}
    </div>
  );
}

export function DashboardKpiCardsEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
      {message}
    </div>
  );
}

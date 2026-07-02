"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import {
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardChartsData } from "@/types/dashboard";

interface DashboardChartsProps {
  data: DashboardChartsData;
  labels: {
    inventoryByCategory: string;
    receivedVsIssued: string;
    transactions: string;
    topUsed: string;
    topValuable: string;
    received: string;
    issued: string;
    in: string;
    out: string;
    adjustment: string;
    empty: string;
  };
}

function formatDateLabel(label: unknown) {
  if (typeof label !== "string") return String(label ?? "");
  return formatDate(label);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
export function DashboardCharts({ data, labels }: DashboardChartsProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="py-4">
        <CardHeader className="px-4 pb-2">
          <CardTitle className="text-base">{labels.inventoryByCategory}</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          {data.inventoryByCategory.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              {labels.empty}
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={data.inventoryByCategory}
                  dataKey="value"
                  nameKey="categoryName"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                >
                  {data.inventoryByCategory.map((entry) => (
                    <Cell key={entry.categoryId} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardHeader className="px-4 pb-2">
          <CardTitle className="text-base">{labels.receivedVsIssued}</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data.receivedVsIssued}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tick={{ fontSize: 11 }}
              />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip labelFormatter={formatDateLabel} />
              <Legend />
              <Line
                type="monotone"
                dataKey="received"
                name={labels.received}
                stroke="#6366f1"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="issued"
                name={labels.issued}
                stroke="#f97316"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="py-4 lg:col-span-2">
        <CardHeader className="px-4 pb-2">
          <CardTitle className="text-base">{labels.transactions}</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.transactions}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tick={{ fontSize: 11 }}
              />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip labelFormatter={formatDateLabel} />
              <Legend />
              <Bar dataKey="in" name={labels.in} fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="out" name={labels.out} fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="adjustment"
                name={labels.adjustment}
                fill="#eab308"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardHeader className="px-4 pb-2">
          <CardTitle className="text-base">{labels.topUsed}</CardTitle>
        </CardHeader>
        <CardContent className="px-4 space-y-3">
          {data.topUsedProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {labels.empty}
            </p>
          ) : (
            data.topUsedProducts.map((p, i) => (
              <div key={p.productId} className="flex items-center gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  {p.sku && (
                    <p className="truncate text-xs text-muted-foreground">
                      {p.sku}
                    </p>
                  )}
                </div>
                <span className="text-sm font-semibold tabular-nums">
                  {p.quantity}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardHeader className="px-4 pb-2">
          <CardTitle className="text-base">{labels.topValuable}</CardTitle>
        </CardHeader>
        <CardContent className="px-4 space-y-3">
          {data.topValuableProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {labels.empty}
            </p>
          ) : (
            data.topValuableProducts.map((p, i) => (
              <div key={p.productId} className="flex items-center gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                </div>
                <span className="text-sm font-semibold tabular-nums">
                  {formatCurrency(p.value)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

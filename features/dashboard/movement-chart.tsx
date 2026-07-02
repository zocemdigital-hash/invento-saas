"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { DailyMovementPoint } from "@/types/dashboard";

interface MovementChartProps {
  data: DailyMovementPoint[];
  labels: {
    received: string;
    issued: string;
    empty: string;
  };
}

export function MovementChart({ data, labels }: MovementChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        {labels.empty}
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip />
        <Area
          type="monotone"
          dataKey="received"
          name={labels.received}
          stroke="#6366f1"
          fill="#6366f1"
          fillOpacity={0.15}
        />
        <Area
          type="monotone"
          dataKey="issued"
          name={labels.issued}
          stroke="#f97316"
          fill="#f97316"
          fillOpacity={0.15}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

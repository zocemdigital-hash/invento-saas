"use client";

import dynamic from "next/dynamic";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TodaysTasksWidget } from "@/features/dashboard/todays-tasks-widget";
import type { SerializedAuditLog } from "@/types/audit";
import type { DailyMovementPoint, DashboardKpis, TodaysTasksData } from "@/types/dashboard";
import {
  DashboardKpiCards,
  type DashboardKpiLabels,
} from "@/features/dashboard/dashboard-kpi-cards";

const MovementChart = dynamic(
  () =>
    import("@/features/dashboard/movement-chart").then((mod) => mod.MovementChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full rounded-lg" />,
  },
);

interface SimplifiedDashboardProps {
  kpis: DashboardKpis;
  kpiLabels: DashboardKpiLabels;
  movementChart: DailyMovementPoint[];
  auditLogs: SerializedAuditLog[];
  todaysTasks: TodaysTasksData;
  labels: {
    movementChart: string;
    received: string;
    issued: string;
    chartEmpty: string;
    recentActivity: string;
    viewAll: string;
    noActivity: string;
    todaysTasks: string;
    tasksLowStock: string;
    tasksPendingOrders: string;
    tasksOpenCounts: string;
    tasksPendingReceipts: string;
    tasksNone: string;
    orderNow: string;
    orderSuccess: string;
    orderError: string;
  };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function SimplifiedDashboard({
  kpis,
  kpiLabels,
  movementChart = [],
  auditLogs = [],
  todaysTasks,
  labels,
}: SimplifiedDashboardProps) {
  return (
    <div className="space-y-6">
      <DashboardKpiCards kpis={kpis} labels={kpiLabels} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="py-4">
          <CardHeader className="flex flex-row items-center justify-between px-4 pb-2">
            <CardTitle className="text-base">{labels.recentActivity}</CardTitle>
            <Link
              href="/dashboard/inventory/audit-log"
              className="text-xs text-primary hover:underline"
            >
              {labels.viewAll}
            </Link>
          </CardHeader>
          <CardContent className="max-h-72 space-y-2 overflow-auto px-4">
            {auditLogs.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {labels.noActivity}
              </p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{log.entityLabel ?? log.module}</p>
                    <span className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(log.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {log.userName ?? log.userId} · {log.module} · {log.action}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="py-4">
          <CardHeader className="px-4 pb-2">
            <CardTitle className="text-base">{labels.movementChart}</CardTitle>
          </CardHeader>
          <CardContent className="h-72 px-4">
            <MovementChart
              data={movementChart}
              labels={{
                received: labels.received,
                issued: labels.issued,
                empty: labels.chartEmpty,
              }}
            />
          </CardContent>
        </Card>
      </div>

      <TodaysTasksWidget
        tasks={todaysTasks}
        labels={{
          title: labels.todaysTasks,
          lowStock: labels.tasksLowStock,
          pendingOrders: labels.tasksPendingOrders,
          openCounts: labels.tasksOpenCounts,
          pendingReceipts: labels.tasksPendingReceipts,
          viewAll: labels.viewAll,
          none: labels.tasksNone,
          orderNow: labels.orderNow,
          orderSuccess: labels.orderSuccess,
          orderError: labels.orderError,
        }}
      />
    </div>
  );
}

"use client";

import { useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardActivityTimeline } from "@/features/dashboard/dashboard-activity";
import { DashboardCharts } from "@/features/dashboard/dashboard-charts";
import {
  DashboardKpiCards,
  type DashboardKpiLabels,
} from "@/features/dashboard/dashboard-kpi-cards";
import { DashboardQuickActions } from "@/features/dashboard/dashboard-quick-actions";
import { DashboardSettingsDialog } from "@/features/dashboard/dashboard-settings";
import {
  DashboardAlerts,
  DashboardWidgets,
} from "@/features/dashboard/dashboard-widgets";
import type {
  DashboardChartsData,
  DashboardKpis,
  DashboardLayoutConfig,
  DashboardWidgetId,
  DashboardWidgetsData,
} from "@/types/dashboard";

interface DashboardContentProps {
  kpis: DashboardKpis;
  charts: DashboardChartsData;
  widgets: DashboardWidgetsData;
  layout: DashboardLayoutConfig;
  kpiLabels: DashboardKpiLabels;
  labels: {
    quickActions: string;
    activity: string;
    charts: {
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
    widgets: Record<string, string>;
    alerts: Record<string, string>;
    activityLabels: Record<string, string>;
    settings: {
      title: string;
      description: string;
      save: string;
      cancel: string;
      show: string;
      hide: string;
      moveUp: string;
      moveDown: string;
      saved: string;
      error: string;
    };
  };
}

export function DashboardContent({
  kpis,
  charts,
  widgets,
  layout: initialLayout,
  kpiLabels,
  labels,
}: DashboardContentProps) {
  const [layout, setLayout] = useState(initialLayout);

  const order = layout.widgetOrder.length
    ? layout.widgetOrder
    : initialLayout.widgetOrder;

  const isVisible = (id: DashboardWidgetId) =>
    !layout.hiddenWidgets.includes(id);

  const sections: Record<DashboardWidgetId, React.ReactNode> = {
    alerts: isVisible("alerts") ? (
      <DashboardAlerts alerts={widgets.alerts} labels={labels.alerts} />
    ) : null,
    kpis: isVisible("kpis") ? (
      <DashboardKpiCards kpis={kpis} labels={kpiLabels} />
    ) : null,
    "quick-actions": isVisible("quick-actions") ? (
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{labels.quickActions}</h2>
        <DashboardQuickActions labels={labels.widgets} />
      </section>
    ) : null,
    charts: isVisible("charts") ? (
      <DashboardCharts data={charts} labels={labels.charts} />
    ) : null,
    "low-stock": isVisible("low-stock") ? (
      <DashboardWidgets data={widgets} labels={labels.widgets} />
    ) : null,
    "latest-receipts": null,
    "recent-transactions": null,
    "recent-suppliers": null,
    "activity-timeline": isVisible("activity-timeline") ? (
      <Card className="py-4">
        <CardHeader className="px-4 pb-2">
          <CardTitle className="text-base">{labels.activity}</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <DashboardActivityTimeline
            items={widgets.activity}
            labels={labels.activityLabels}
          />
        </CardContent>
      </Card>
    ) : null,
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <DashboardSettingsDialog
          layout={layout}
          labels={labels.settings}
          onLayoutChange={setLayout}
        />
      </div>
      {order.map((id) => {
        const section = sections[id];
        if (!section) return null;
        return <div key={id}>{section}</div>;
      })}
    </div>
  );
}

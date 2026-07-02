import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { DashboardAiBriefing } from "@/features/ai-copilot/dashboard-ai-briefing";
import { DashboardAiInsights } from "@/features/ai-copilot/dashboard-ai-insights";
import { DashboardKpiSkeleton } from "@/features/dashboard/dashboard-skeletons";
import type { DashboardKpiLabels } from "@/features/dashboard/dashboard-kpi-cards";
import { SimplifiedDashboard } from "@/features/dashboard/simplified-dashboard";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { toPlainObject } from "@/lib/dashboard/serialize";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getRecentAuditLogs } from "@/services/audit.service";
import {
  getCachedDashboardCharts,
  getCachedDashboardKpis,
  getCachedTodaysTasks,
  parseDashboardFilters,
} from "@/services/dashboard.service";
import {
  getAiDashboardInsights,
  getAiHomeBriefing,
} from "@/services/ai/copilot.service";

interface DashboardPageProps {
  searchParams: Promise<{
    range?: string;
    dateFrom?: string;
    dateTo?: string;
    location?: string;
    category?: string;
    supplier?: string;
    txDays?: string;
  }>;
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("dashboard.title") };
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const filters = parseDashboardFilters(params);

    const [kpis, charts, auditLogs, todaysTasks, briefing, insights] =
      await Promise.all([
      getCachedDashboardKpis(organizationId, filters),
      getCachedDashboardCharts(organizationId, filters),
      getRecentAuditLogs(organizationId, 8).catch((error) => {
        console.error("Failed to load recent audit logs for dashboard:", error);
        return [];
      }),
      getCachedTodaysTasks(organizationId),
      getAiHomeBriefing(organizationId, t),
      getAiDashboardInsights(organizationId, t),
    ]);

    const kpiLabels: DashboardKpiLabels = {
      inventoryValue: t("dashboard.kpis.inventoryValue"),
      totalProducts: t("dashboard.kpis.totalProducts"),
      lowStockCount: t("dashboard.kpis.lowStock"),
      goodsReceivedToday: t("dashboard.kpis.goodsReceivedToday"),
      goodsIssuedToday: t("dashboard.kpis.goodsIssuedToday"),
      transfersToday: t("dashboard.kpis.transfersToday"),
    };

    const dashboardData = toPlainObject({
      kpis,
      charts,
      auditLogs,
    });

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("dashboard.title")}
          description={t("dashboard.description")}
        />

        <DashboardAiBriefing
          briefing={briefing}
          recommendationsTitle={t("aiCopilot.recommendationsTitle")}
        />

        <DashboardAiInsights
          insights={insights}
          title={t("aiCopilot.insightsTitle")}
        />

        <Suspense fallback={<DashboardKpiSkeleton />}>
          <SimplifiedDashboard
            kpis={dashboardData.kpis}
            kpiLabels={kpiLabels}
            movementChart={dashboardData.charts?.receivedVsIssued ?? []}
            auditLogs={dashboardData.auditLogs ?? []}
            todaysTasks={todaysTasks}
            labels={{
              movementChart: t("dashboard.simplified.movementChart"),
              received: t("dashboard.charts.received"),
              issued: t("dashboard.charts.issued"),
              chartEmpty: t("dashboard.simplified.chartEmpty"),
              recentActivity: t("dashboard.simplified.recentActivity"),
              viewAll: t("dashboard.widgets.viewAll"),
              noActivity: t("auditLog.empty"),
              todaysTasks: t("dashboard.simplified.todaysTasks"),
              tasksLowStock: t("dashboard.simplified.tasksLowStock"),
              tasksPendingOrders: t("dashboard.simplified.tasksPendingOrders"),
              tasksOpenCounts: t("dashboard.simplified.tasksOpenCounts"),
              tasksPendingReceipts: t("dashboard.simplified.tasksPendingReceipts"),
              tasksNone: t("dashboard.simplified.tasksNone"),
              orderNow: t("lowStockAlerts.orderNow"),
              orderSuccess: t("lowStockAlerts.orderSuccess"),
              orderError: t("lowStockAlerts.errors.orderFailed"),
            }}
          />
        </Suspense>
      </div>
    );
  } catch (error) {
    if (error instanceof OrganizationAccessError) {
      return (
        <OrganizationAccessDenied
          title={t("dashboard.errors.noOrganizationTitle")}
          description={t("dashboard.errors.noOrganizationDescription")}
          backLabel={t("dashboard.backToHome")}
        />
      );
    }
    throw error;
  }
}

import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { LowStockFilters } from "@/features/low-stock/low-stock-filters";
import { AiAskButton } from "@/features/ai-copilot/ai-ask-button";
import { LowStockStatsCards } from "@/features/low-stock/low-stock-stats";
import { LowStockToolbar } from "@/features/low-stock/low-stock-toolbar";
import {
  LowStockTable,
  LowStockTableEmpty,
} from "@/features/low-stock/low-stock-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getLowStockAlerts,
  getLowStockAlertsEnabled,
  getLowStockFormOptions,
  parseLowStockSearchParams,
} from "@/services/low-stock-alerts.service";

interface LowStockPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    location?: string;
    category?: string;
    supplier?: string;
  }>;
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("lowStockAlerts.title") };
}

export default async function LowStockAlertsPage({
  searchParams,
}: LowStockPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseLowStockSearchParams(params);
    const alertsEnabled = await getLowStockAlertsEnabled(organizationId);

    const [{ alerts, total, page, totalPages, stats }, formOptions] =
      await Promise.all([
        getLowStockAlerts(organizationId, parsed),
        getLowStockFormOptions(organizationId),
      ]);

    const searchParamsRecord = {
      q: params.q,
      location: params.location,
      category: params.category,
      supplier: params.supplier,
    };

    const tableLabels = {
      product: t("lowStockAlerts.table.product"),
      sku: t("lowStockAlerts.table.sku"),
      warehouse: t("lowStockAlerts.table.warehouse"),
      currentStock: t("lowStockAlerts.table.currentStock"),
      minimumStock: t("lowStockAlerts.table.minimumStock"),
      supplier: t("lowStockAlerts.table.supplier"),
      reorderQty: t("lowStockAlerts.table.reorderQty"),
      status: t("lowStockAlerts.table.status"),
      actions: t("lowStockAlerts.table.actions"),
      orderNow: t("lowStockAlerts.orderNow"),
      orderSuccess: t("lowStockAlerts.orderSuccess"),
      orderError: t("lowStockAlerts.errors.orderFailed"),
      noSku: t("products.table.noSku"),
      statusHealthy: t("lowStockAlerts.status.healthy"),
      statusLow: t("lowStockAlerts.status.low"),
      statusCritical: t("lowStockAlerts.status.critical"),
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("lowStockAlerts.title")}
          description={
            alertsEnabled
              ? t("lowStockAlerts.description")
              : t("lowStockAlerts.disabledDescription")
          }
          actions={
            alertsEnabled ? (
              <AiAskButton
                queryId="explainAll"
                label={t("aiCopilot.explainLowStock")}
              />
            ) : null
          }
        />

        {!alertsEnabled ? (
          <LowStockTableEmpty message={t("lowStockAlerts.disabledMessage")} />
        ) : (
          <>
            <LowStockStatsCards
              stats={stats}
              labels={{
                totalAlerts: t("lowStockAlerts.stats.totalAlerts"),
                critical: t("lowStockAlerts.stats.critical"),
                low: t("lowStockAlerts.stats.low"),
              }}
            />

            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <Suspense fallback={<Loading label={t("common.loading")} />}>
                <LowStockFilters
                  locations={formOptions.locations}
                  categories={formOptions.categories}
                  suppliers={formOptions.suppliers}
                  labels={{
                    locationLabel: t("lowStockAlerts.filters.locationLabel"),
                    locationAll: t("lowStockAlerts.filters.locationAll"),
                    categoryLabel: t("lowStockAlerts.filters.categoryLabel"),
                    categoryAll: t("lowStockAlerts.filters.categoryAll"),
                    supplierLabel: t("lowStockAlerts.filters.supplierLabel"),
                    supplierAll: t("lowStockAlerts.filters.supplierAll"),
                    searchPlaceholder: t("lowStockAlerts.filters.searchPlaceholder"),
                    reset: t("lowStockAlerts.filters.reset"),
                  }}
                />
              </Suspense>
              <Suspense fallback={null}>
                <LowStockToolbar
                  labels={{
                    exportExcel: t("lowStockAlerts.exportExcel"),
                    exportPdf: t("lowStockAlerts.exportPdf"),
                    exportSuccess: t("lowStockAlerts.exportSuccess"),
                    exportFailed: t("lowStockAlerts.errors.exportFailed"),
                  }}
                />
              </Suspense>
            </div>

            <div className="text-sm text-muted-foreground">
              {t("lowStockAlerts.resultsCount").replace("{count}", String(total))}
            </div>

            {alerts.length === 0 ? (
              <LowStockTableEmpty message={t("lowStockAlerts.empty")} />
            ) : (
              <LowStockTable alerts={alerts} labels={tableLabels} />
            )}

            <Pagination
              page={page}
              totalPages={totalPages}
              basePath="/dashboard/inventory/low-stock"
              searchParams={searchParamsRecord}
              labels={{
                previous: t("lowStockAlerts.pagination.previous"),
                next: t("lowStockAlerts.pagination.next"),
                first: t("lowStockAlerts.pagination.first"),
                last: t("lowStockAlerts.pagination.last"),
                pageInfo: t("lowStockAlerts.pagination.pageInfo"),
              }}
            />
          </>
        )}
      </div>
    );
  } catch (error) {
    if (error instanceof OrganizationAccessError) {
      return (
        <OrganizationAccessDenied
          title={t("products.errors.noOrganizationTitle")}
          description={t("products.errors.noOrganizationDescription")}
          backLabel={t("products.backToDashboard")}
        />
      );
    }
    throw error;
  }
}

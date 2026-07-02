import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { StockAdjustmentStatsCards } from "@/features/stock-adjustment/stock-adjustment-stats";
import { StockAdjustmentToolbar } from "@/features/stock-adjustment/stock-adjustment-toolbar";
import {
  StockAdjustmentsTable,
  StockAdjustmentsTableEmpty,
} from "@/features/stock-adjustment/stock-adjustments-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getStockAdjustmentFormOptions,
  getStockAdjustmentStats,
  getStockAdjustments,
  parseStockAdjustmentSearchParams,
} from "@/services/stock-adjustments.service";
import type { StockAdjustmentReason } from "@prisma/client";

interface StockAdjustmentsPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    reason?: string;
    location?: string;
    sort?: string;
    order?: string;
  }>;
}

function reasonLabels(t: ReturnType<typeof createTranslator>) {
  return {
    INVENTORY_DIFFERENCE: t("stockAdjustment.reasons.inventoryDifference"),
    DAMAGE: t("stockAdjustment.reasons.damage"),
    EXPIRED: t("stockAdjustment.reasons.expired"),
    THEFT: t("stockAdjustment.reasons.theft"),
    MANUAL_CORRECTION: t("stockAdjustment.reasons.manualCorrection"),
    OTHER: t("stockAdjustment.reasons.other"),
  } as Record<StockAdjustmentReason, string>;
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("stockAdjustment.title") };
}

export default async function StockAdjustmentsPage({
  searchParams,
}: StockAdjustmentsPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;
  const reasons = reasonLabels(t);

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseStockAdjustmentSearchParams(params);

    const [stats, { adjustments, total, page, totalPages }, { locations }] =
      await Promise.all([
        getStockAdjustmentStats(organizationId),
        getStockAdjustments({ organizationId, ...parsed }),
        getStockAdjustmentFormOptions(organizationId),
      ]);

    const searchParamsRecord = {
      q: params.q,
      status: params.status,
      reason: params.reason,
      location: params.location,
      sort: params.sort,
      order: params.order,
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("stockAdjustment.title")}
          description={t("stockAdjustment.description")}
        />

        <StockAdjustmentStatsCards
          stats={stats}
          labels={{
            pendingAdjustments: t("stockAdjustment.stats.pendingAdjustments"),
            completedToday: t("stockAdjustment.stats.completedToday"),
            totalValueToday: t("stockAdjustment.stats.totalValueToday"),
          }}
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <StockAdjustmentToolbar
            locations={locations}
            labels={{
              newAdjustment: t("stockAdjustment.newAdjustment"),
              filters: t("stockAdjustment.filters.title"),
              filterLabels: {
                searchPlaceholder: t("stockAdjustment.filters.searchPlaceholder"),
                statusLabel: t("stockAdjustment.filters.statusLabel"),
                statusAll: t("stockAdjustment.filters.statusAll"),
                statusDraft: t("stockAdjustment.filters.statusDraft"),
                statusCompleted: t("stockAdjustment.filters.statusCompleted"),
                statusCancelled: t("stockAdjustment.filters.statusCancelled"),
                reasonLabel: t("stockAdjustment.filters.reasonLabel"),
                reasonAll: t("stockAdjustment.filters.reasonAll"),
                reasons,
                locationLabel: t("stockAdjustment.filters.locationLabel"),
                locationAll: t("stockAdjustment.filters.locationAll"),
                reset: t("stockAdjustment.filters.reset"),
                filters: t("stockAdjustment.filters.title"),
              },
            }}
          />
        </Suspense>

        <div className="text-sm text-muted-foreground">
          {t("stockAdjustment.resultsCount").replace("{count}", String(total))}
        </div>

        {adjustments.length === 0 ? (
          <StockAdjustmentsTableEmpty message={t("stockAdjustment.empty")} />
        ) : (
          <StockAdjustmentsTable
            adjustments={adjustments}
            labels={{
              adjustmentNumber: t("stockAdjustment.table.adjustmentNumber"),
              location: t("stockAdjustment.table.location"),
              employee: t("stockAdjustment.table.employee"),
              reason: t("stockAdjustment.table.reason"),
              status: t("stockAdjustment.table.status"),
              items: t("stockAdjustment.table.items"),
              total: t("stockAdjustment.table.total"),
              createdAt: t("stockAdjustment.table.createdAt"),
              actions: t("stockAdjustment.table.actions"),
              view: t("stockAdjustment.table.view"),
              statusDraft: t("stockAdjustment.filters.statusDraft"),
              statusCompleted: t("stockAdjustment.filters.statusCompleted"),
              statusCancelled: t("stockAdjustment.filters.statusCancelled"),
              reasons,
            }}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/inventory/stock-adjustments"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("stockAdjustment.pagination.previous"),
            next: t("stockAdjustment.pagination.next"),
            first: t("stockAdjustment.pagination.first"),
            last: t("stockAdjustment.pagination.last"),
            pageInfo: t("stockAdjustment.pagination.pageInfo"),
          }}
        />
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

import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { StockCountStatsCards } from "@/features/stock-count/stock-count-stats";
import { PageAiHelp } from "@/features/ai-copilot/page-ai-help";
import { StockCountToolbar } from "@/features/stock-count/stock-count-toolbar";
import {
  StockCountsTable,
  StockCountsTableEmpty,
} from "@/features/stock-count/stock-counts-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getStockCountFormOptions,
  getStockCountStats,
  getStockCounts,
  parseStockCountSearchParams,
} from "@/services/stock-counts.service";

interface StockCountPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    location?: string;
    dateFrom?: string;
    dateTo?: string;
    sort?: string;
    order?: string;
  }>;
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("stockCount.title") };
}

export default async function StockCountPage({
  searchParams,
}: StockCountPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseStockCountSearchParams(params);

    const [stats, { counts, total, page, totalPages }, { locations }] =
      await Promise.all([
        getStockCountStats(organizationId),
        getStockCounts({ organizationId, ...parsed }),
        getStockCountFormOptions(organizationId),
      ]);

    const searchParamsRecord = {
      q: params.q,
      status: params.status,
      location: params.location,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      sort: params.sort,
      order: params.order,
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("stockCount.title")}
          description={t("stockCount.description")}
          actions={
            <PageAiHelp
              label={t("aiCopilot.pageHelp")}
              queryId="stockCountHelp"
            />
          }
        />

        <StockCountStatsCards
          stats={stats}
          labels={{
            activeCounts: t("stockCount.stats.activeCounts"),
            completedToday: t("stockCount.stats.completedToday"),
            totalVarianceToday: t("stockCount.stats.totalVarianceToday"),
          }}
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <StockCountToolbar
            locations={locations}
            labels={{
              newCount: t("stockCount.newCount"),
              exportExcel: t("stockCount.exportExcel"),
              exportPdf: t("stockCount.exportPdf"),
              filters: t("stockCount.filters.title"),
              exportSuccess: t("stockCount.exportSuccess"),
              exportFailed: t("stockCount.errors.exportFailed"),
              filterLabels: {
                searchPlaceholder: t("stockCount.filters.searchPlaceholder"),
                statusLabel: t("stockCount.filters.statusLabel"),
                statusAll: t("stockCount.filters.statusAll"),
                statusDraft: t("stockCount.filters.statusDraft"),
                statusInProgress: t("stockCount.filters.statusInProgress"),
                statusCompleted: t("stockCount.filters.statusCompleted"),
                locationLabel: t("stockCount.filters.locationLabel"),
                locationAll: t("stockCount.filters.locationAll"),
                dateFrom: t("stockCount.filters.dateFrom"),
                dateTo: t("stockCount.filters.dateTo"),
                reset: t("stockCount.filters.reset"),
                filters: t("stockCount.filters.title"),
              },
            }}
          />
        </Suspense>

        <div className="text-sm text-muted-foreground">
          {t("stockCount.resultsCount").replace("{count}", String(total))}
        </div>

        {counts.length === 0 ? (
          <StockCountsTableEmpty message={t("stockCount.empty")} />
        ) : (
          <StockCountsTable
            counts={counts}
            labels={{
              countNumber: t("stockCount.table.countNumber"),
              location: t("stockCount.table.location"),
              employee: t("stockCount.table.employee"),
              status: t("stockCount.table.status"),
              items: t("stockCount.table.items"),
              variance: t("stockCount.table.variance"),
              createdAt: t("stockCount.table.createdAt"),
              actions: t("stockCount.table.actions"),
              view: t("stockCount.table.view"),
              statusDraft: t("stockCount.filters.statusDraft"),
              statusInProgress: t("stockCount.filters.statusInProgress"),
              statusCompleted: t("stockCount.filters.statusCompleted"),
            }}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/inventory/stock-count"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("stockCount.pagination.previous"),
            next: t("stockCount.pagination.next"),
            first: t("stockCount.pagination.first"),
            last: t("stockCount.pagination.last"),
            pageInfo: t("stockCount.pagination.pageInfo"),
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

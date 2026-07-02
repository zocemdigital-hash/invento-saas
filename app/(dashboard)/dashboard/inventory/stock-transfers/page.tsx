import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { StockTransferStatsCards } from "@/features/stock-transfer/stock-transfer-stats";
import { StockTransferToolbar } from "@/features/stock-transfer/stock-transfer-toolbar";
import {
  StockTransfersTable,
  StockTransfersTableEmpty,
} from "@/features/stock-transfer/stock-transfers-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getStockTransferStats,
  getStockTransfers,
  parseStockTransferSearchParams,
} from "@/services/stock-transfers.service";

interface StockTransfersPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    sort?: string;
    order?: string;
  }>;
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("stockTransfer.title") };
}

export default async function StockTransfersPage({
  searchParams,
}: StockTransfersPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseStockTransferSearchParams(params);

    const [stats, { transfers, total, page, totalPages }] = await Promise.all([
      getStockTransferStats(organizationId),
      getStockTransfers({ organizationId, ...parsed }),
    ]);

    const searchParamsRecord = {
      q: params.q,
      status: params.status,
      sort: params.sort,
      order: params.order,
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("stockTransfer.title")}
          description={t("stockTransfer.description")}
        />

        <StockTransferStatsCards
          stats={stats}
          labels={{
            pendingTransfers: t("stockTransfer.stats.pendingTransfers"),
            sentToday: t("stockTransfer.stats.sentToday"),
            receivedToday: t("stockTransfer.stats.receivedToday"),
          }}
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <StockTransferToolbar
            labels={{
              newTransfer: t("stockTransfer.newTransfer"),
              filters: t("stockTransfer.filters.title"),
              filterLabels: {
                searchPlaceholder: t("stockTransfer.filters.searchPlaceholder"),
                statusLabel: t("stockTransfer.filters.statusLabel"),
                statusAll: t("stockTransfer.filters.statusAll"),
                statusDraft: t("stockTransfer.filters.statusDraft"),
                statusSent: t("stockTransfer.filters.statusSent"),
                statusReceived: t("stockTransfer.filters.statusReceived"),
                statusCancelled: t("stockTransfer.filters.statusCancelled"),
                reset: t("stockTransfer.filters.reset"),
                filters: t("stockTransfer.filters.title"),
              },
            }}
          />
        </Suspense>

        <div className="text-sm text-muted-foreground">
          {t("stockTransfer.resultsCount").replace("{count}", String(total))}
        </div>

        {transfers.length === 0 ? (
          <StockTransfersTableEmpty message={t("stockTransfer.empty")} />
        ) : (
          <StockTransfersTable
            transfers={transfers}
            labels={{
              transferNumber: t("stockTransfer.table.transferNumber"),
              source: t("stockTransfer.table.source"),
              destination: t("stockTransfer.table.destination"),
              status: t("stockTransfer.table.status"),
              items: t("stockTransfer.table.items"),
              createdAt: t("stockTransfer.table.createdAt"),
              actions: t("stockTransfer.table.actions"),
              view: t("stockTransfer.table.view"),
              statusDraft: t("stockTransfer.filters.statusDraft"),
              statusSent: t("stockTransfer.filters.statusSent"),
              statusReceived: t("stockTransfer.filters.statusReceived"),
              statusCancelled: t("stockTransfer.filters.statusCancelled"),
            }}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/inventory/stock-transfers"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("stockTransfer.pagination.previous"),
            next: t("stockTransfer.pagination.next"),
            first: t("stockTransfer.pagination.first"),
            last: t("stockTransfer.pagination.last"),
            pageInfo: t("stockTransfer.pagination.pageInfo"),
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

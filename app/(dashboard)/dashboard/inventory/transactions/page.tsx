import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { LedgerToolbar } from "@/features/inventory-ledger/ledger-toolbar";
import {
  LedgerTable,
  LedgerTableEmpty,
} from "@/features/inventory-ledger/ledger-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getInventoryLedger,
  getLedgerFilterOptions,
  parseLedgerSearchParams,
} from "@/services/inventory-ledger.service";
import type { LedgerReferenceType } from "@/types/inventory-ledger";

interface TransactionsPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    type?: string;
    location?: string;
    referenceType?: string;
    dateFrom?: string;
    dateTo?: string;
    order?: string;
  }>;
}

function referenceTypeLabels(t: ReturnType<typeof createTranslator>) {
  return {
    GOODS_RECEIPT: t("inventoryLedger.referenceTypes.goodsReceipt"),
    GOODS_ISSUE: t("inventoryLedger.referenceTypes.goodsIssue"),
    STOCK_COUNT: t("inventoryLedger.referenceTypes.stockCount"),
    STOCK_TRANSFER: t("inventoryLedger.referenceTypes.stockTransfer"),
    STOCK_ADJUSTMENT: t("inventoryLedger.referenceTypes.stockAdjustment"),
    ADJUSTMENT: t("inventoryLedger.referenceTypes.adjustment"),
  } as Record<LedgerReferenceType, string>;
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("inventoryLedger.title") };
}

export default async function TransactionsPage({
  searchParams,
}: TransactionsPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;
  const refTypes = referenceTypeLabels(t);

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseLedgerSearchParams(params);

    const [{ entries, total, page, totalPages }, { locations }] =
      await Promise.all([
        getInventoryLedger({ organizationId, ...parsed }),
        getLedgerFilterOptions(organizationId),
      ]);

    const searchParamsRecord = {
      q: params.q,
      type: params.type,
      location: params.location,
      referenceType: params.referenceType,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      order: params.order,
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("inventoryLedger.title")}
          description={t("inventoryLedger.description")}
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <LedgerToolbar
            locations={locations}
            labels={{
              exportExcel: t("inventoryLedger.exportExcel"),
              exportPdf: t("inventoryLedger.exportPdf"),
              filters: t("inventoryLedger.filters.title"),
              exportSuccess: t("inventoryLedger.exportSuccess"),
              exportFailed: t("inventoryLedger.errors.exportFailed"),
              filterLabels: {
                searchPlaceholder: t("inventoryLedger.filters.searchPlaceholder"),
                typeLabel: t("inventoryLedger.filters.typeLabel"),
                typeAll: t("inventoryLedger.filters.typeAll"),
                typeIn: t("inventoryLedger.filters.typeIn"),
                typeOut: t("inventoryLedger.filters.typeOut"),
                typeAdjustment: t("inventoryLedger.filters.typeAdjustment"),
                referenceTypeLabel: t("inventoryLedger.filters.referenceTypeLabel"),
                referenceTypeAll: t("inventoryLedger.filters.referenceTypeAll"),
                referenceTypes: refTypes,
                locationLabel: t("inventoryLedger.filters.locationLabel"),
                locationAll: t("inventoryLedger.filters.locationAll"),
                dateFrom: t("inventoryLedger.filters.dateFrom"),
                dateTo: t("inventoryLedger.filters.dateTo"),
                reset: t("inventoryLedger.filters.reset"),
                filters: t("inventoryLedger.filters.title"),
              },
            }}
          />
        </Suspense>

        <div className="text-sm text-muted-foreground">
          {t("inventoryLedger.resultsCount").replace("{count}", String(total))}
        </div>

        {entries.length === 0 ? (
          <LedgerTableEmpty message={t("inventoryLedger.empty")} />
        ) : (
          <LedgerTable
            entries={entries}
            labels={{
              date: t("inventoryLedger.table.date"),
              product: t("inventoryLedger.table.product"),
              warehouse: t("inventoryLedger.table.warehouse"),
              type: t("inventoryLedger.table.type"),
              referenceType: t("inventoryLedger.table.referenceType"),
              quantityIn: t("inventoryLedger.table.quantityIn"),
              quantityOut: t("inventoryLedger.table.quantityOut"),
              balanceAfter: t("inventoryLedger.table.balanceAfter"),
              reference: t("inventoryLedger.table.reference"),
              notes: t("inventoryLedger.table.notes"),
              viewReference: t("inventoryLedger.table.viewReference"),
              typeIn: t("inventoryLedger.filters.typeIn"),
              typeOut: t("inventoryLedger.filters.typeOut"),
              typeAdjustment: t("inventoryLedger.filters.typeAdjustment"),
              refGoodsReceipt: refTypes.GOODS_RECEIPT,
              refGoodsIssue: refTypes.GOODS_ISSUE,
              refStockCount: refTypes.STOCK_COUNT,
              refStockTransfer: refTypes.STOCK_TRANSFER,
              refStockAdjustment: refTypes.STOCK_ADJUSTMENT,
              refAdjustment: refTypes.ADJUSTMENT,
            }}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/inventory/transactions"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("inventoryLedger.pagination.previous"),
            next: t("inventoryLedger.pagination.next"),
            first: t("inventoryLedger.pagination.first"),
            last: t("inventoryLedger.pagination.last"),
            pageInfo: t("inventoryLedger.pagination.pageInfo"),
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

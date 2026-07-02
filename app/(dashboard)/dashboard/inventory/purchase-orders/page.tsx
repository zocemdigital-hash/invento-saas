import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { PurchaseOrderStatsCards } from "@/features/purchase-order/purchase-order-stats";
import { AiAskButton } from "@/features/ai-copilot/ai-ask-button";
import { PurchaseOrderToolbar } from "@/features/purchase-order/purchase-order-toolbar";
import {
  PurchaseOrdersTable,
  PurchaseOrdersTableEmpty,
} from "@/features/purchase-order/purchase-orders-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getPurchaseOrderFormOptions,
  getPurchaseOrderStats,
  getPurchaseOrders,
  parsePurchaseOrderSearchParams,
} from "@/services/purchase-orders.service";

interface PurchaseOrdersPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    supplier?: string;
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
  return { title: t("purchaseOrder.title") };
}

export default async function PurchaseOrdersPage({
  searchParams,
}: PurchaseOrdersPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parsePurchaseOrderSearchParams(params);

    const [stats, { orders, total, page, totalPages }, { suppliers, locations }] =
      await Promise.all([
        getPurchaseOrderStats(organizationId),
        getPurchaseOrders({ organizationId, ...parsed }),
        getPurchaseOrderFormOptions(organizationId),
      ]);

    const searchParamsRecord = {
      q: params.q,
      status: params.status,
      supplier: params.supplier,
      location: params.location,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      sort: params.sort,
      order: params.order,
    };

    const filterLabels = {
      searchPlaceholder: t("purchaseOrder.filters.searchPlaceholder"),
      statusLabel: t("purchaseOrder.filters.statusLabel"),
      statusAll: t("purchaseOrder.filters.statusAll"),
      statusDraft: t("purchaseOrder.filters.statusDraft"),
      statusSent: t("purchaseOrder.filters.statusSent"),
      statusPartiallyReceived: t("purchaseOrder.filters.statusPartiallyReceived"),
      statusReceived: t("purchaseOrder.filters.statusReceived"),
      statusCancelled: t("purchaseOrder.filters.statusCancelled"),
      supplierLabel: t("purchaseOrder.filters.supplierLabel"),
      supplierAll: t("purchaseOrder.filters.supplierAll"),
      locationLabel: t("purchaseOrder.filters.locationLabel"),
      locationAll: t("purchaseOrder.filters.locationAll"),
      dateFrom: t("purchaseOrder.filters.dateFrom"),
      dateTo: t("purchaseOrder.filters.dateTo"),
      reset: t("purchaseOrder.filters.reset"),
      filters: t("purchaseOrder.filters.title"),
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("purchaseOrder.title")}
          description={t("purchaseOrder.description")}
          actions={
            <AiAskButton
              queryId="generatePo"
              label={t("aiCopilot.generatePo")}
            />
          }
        />

        <PurchaseOrderStatsCards
          stats={stats}
          labels={{
            openOrders: t("purchaseOrder.stats.openOrders"),
            waitingDelivery: t("purchaseOrder.stats.waitingDelivery"),
            receivedToday: t("purchaseOrder.stats.receivedToday"),
            purchaseValueThisMonth: t("purchaseOrder.stats.purchaseValueThisMonth"),
          }}
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <PurchaseOrderToolbar
            suppliers={suppliers}
            locations={locations}
            labels={{
              newOrder: t("purchaseOrder.newOrder"),
              exportExcel: t("purchaseOrder.exportExcel"),
              exportPdf: t("purchaseOrder.exportPdf"),
              filters: t("purchaseOrder.filters.title"),
              exportSuccess: t("purchaseOrder.exportSuccess"),
              exportFailed: t("purchaseOrder.errors.exportFailed"),
              filterLabels,
            }}
          />
        </Suspense>

        <div className="text-sm text-muted-foreground">
          {t("purchaseOrder.resultsCount").replace("{count}", String(total))}
        </div>

        {orders.length === 0 ? (
          <PurchaseOrdersTableEmpty message={t("purchaseOrder.empty")} />
        ) : (
          <PurchaseOrdersTable
            orders={orders}
            labels={{
              orderNumber: t("purchaseOrder.table.orderNumber"),
              supplier: t("purchaseOrder.table.supplier"),
              warehouse: t("purchaseOrder.table.warehouse"),
              status: t("purchaseOrder.table.status"),
              total: t("purchaseOrder.table.total"),
              createdAt: t("purchaseOrder.table.createdAt"),
              expectedDelivery: t("purchaseOrder.table.expectedDelivery"),
              actions: t("purchaseOrder.table.actions"),
              view: t("purchaseOrder.table.view"),
              statusDraft: t("purchaseOrder.filters.statusDraft"),
              statusSent: t("purchaseOrder.filters.statusSent"),
              statusPartiallyReceived: t("purchaseOrder.filters.statusPartiallyReceived"),
              statusReceived: t("purchaseOrder.filters.statusReceived"),
              statusCancelled: t("purchaseOrder.filters.statusCancelled"),
            }}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/inventory/purchase-orders"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("purchaseOrder.pagination.previous"),
            next: t("purchaseOrder.pagination.next"),
            first: t("purchaseOrder.pagination.first"),
            last: t("purchaseOrder.pagination.last"),
            pageInfo: t("purchaseOrder.pagination.pageInfo"),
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

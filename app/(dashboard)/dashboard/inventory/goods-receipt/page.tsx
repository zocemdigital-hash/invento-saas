import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { GoodsReceiptStatsCards } from "@/features/goods-receipt/goods-receipt-stats";
import { PageAiHelp } from "@/features/ai-copilot/page-ai-help";
import { GoodsReceiptToolbar } from "@/features/goods-receipt/goods-receipt-toolbar";
import {
  GoodsReceiptsTable,
  GoodsReceiptsTableEmpty,
} from "@/features/goods-receipt/goods-receipts-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getGoodsReceiptFormOptions,
  getGoodsReceiptStats,
  getGoodsReceipts,
  parseGoodsReceiptSearchParams,
} from "@/services/goods-receipts.service";

interface GoodsReceiptPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    source?: string;
    supplier?: string;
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
  return { title: t("goodsReceipt.title") };
}

export default async function GoodsReceiptPage({
  searchParams,
}: GoodsReceiptPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseGoodsReceiptSearchParams(params);

    const [stats, { receipts, total, page, totalPages }, formOptions] =
      await Promise.all([
        getGoodsReceiptStats(organizationId),
        getGoodsReceipts({ organizationId, ...parsed }),
        getGoodsReceiptFormOptions(organizationId),
      ]);

    const { suppliers, locations, categories, products } = formOptions;

    const searchParamsRecord = {
      q: params.q,
      status: params.status,
      source: params.source,
      supplier: params.supplier,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      sort: params.sort,
      order: params.order,
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("goodsReceipt.title")}
          description={t("goodsReceipt.description")}
          actions={
            <PageAiHelp
              label={t("aiCopilot.pageHelp")}
              queryId="howReceiptWorks"
            />
          }
        />

        <GoodsReceiptStatsCards
          stats={stats}
          labels={{
            todaysReceipts: t("goodsReceipt.stats.todaysReceipts"),
            totalValueToday: t("goodsReceipt.stats.totalValueToday"),
            pendingReceipts: t("goodsReceipt.stats.pendingReceipts"),
            productsReceived: t("goodsReceipt.stats.productsReceived"),
          }}
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <GoodsReceiptToolbar
            suppliers={suppliers}
            locations={locations}
            categories={categories}
            products={products.map((p) => ({
              ...p,
              purchasePrice: Number(p.purchasePrice),
            }))}
            labels={{
              newReceipt: t("goodsReceipt.newReceipt"),
              importInvoice: t("goodsReceipt.importInvoice"),
              importExcel: t("goodsReceipt.importExcel"),
              export: t("goodsReceipt.export"),
              filters: t("goodsReceipt.filters.title"),
              exportSuccess: t("goodsReceipt.exportSuccess"),
              exportFailed: t("goodsReceipt.errors.exportFailed"),
              filterLabels: {
                searchPlaceholder: t("goodsReceipt.filters.searchPlaceholder"),
                statusLabel: t("goodsReceipt.filters.statusLabel"),
                statusAll: t("goodsReceipt.filters.statusAll"),
                statusDraft: t("goodsReceipt.filters.statusDraft"),
                statusPending: t("goodsReceipt.filters.statusPending"),
                statusCompleted: t("goodsReceipt.filters.statusCompleted"),
                statusCancelled: t("goodsReceipt.filters.statusCancelled"),
                sourceLabel: t("goodsReceipt.filters.sourceLabel"),
                sourceAll: t("goodsReceipt.filters.sourceAll"),
                sourceManual: t("goodsReceipt.filters.sourceManual"),
                sourceAi: t("goodsReceipt.filters.sourceAi"),
                sourceExcel: t("goodsReceipt.filters.sourceExcel"),
                supplierLabel: t("goodsReceipt.filters.supplierLabel"),
                supplierAll: t("goodsReceipt.filters.supplierAll"),
                dateFrom: t("goodsReceipt.filters.dateFrom"),
                dateTo: t("goodsReceipt.filters.dateTo"),
                apply: t("goodsReceipt.filters.apply"),
                reset: t("goodsReceipt.filters.reset"),
                filters: t("goodsReceipt.filters.title"),
              },
              invoiceLabels: {
                title: t("goodsReceipt.import.invoiceTitle"),
                description: t("goodsReceipt.import.invoiceDescription"),
                uploadTitle: t("goodsReceipt.import.uploadTitle"),
                uploadHint: t("goodsReceipt.import.uploadHint"),
                extracting: t("goodsReceipt.import.extracting"),
                previewTitle: t("goodsReceipt.import.previewTitle"),
                supplier: t("goodsReceipt.form.supplier"),
                createSupplier: t("goodsReceipt.import.createSupplier"),
                invoiceNumber: t("goodsReceipt.form.invoiceNumber"),
                invoiceDate: t("goodsReceipt.form.invoiceDate"),
                deliveryDate: t("goodsReceipt.form.deliveryDate"),
                location: t("goodsReceipt.form.location"),
                product: t("goodsReceipt.form.product"),
                quantity: t("goodsReceipt.form.quantity"),
                price: t("goodsReceipt.form.purchasePrice"),
                match: t("goodsReceipt.import.match"),
                action: t("goodsReceipt.import.action"),
                actionAuto: t("goodsReceipt.import.actionAuto"),
                actionConfirm: t("goodsReceipt.import.actionConfirm"),
                actionCreate: t("goodsReceipt.import.actionCreate"),
                actionSkip: t("goodsReceipt.import.actionSkip"),
                actionMap: t("goodsReceipt.import.actionMap"),
                confidenceHigh: t("goodsReceipt.import.confidenceHigh"),
                confidenceMedium: t("goodsReceipt.import.confidenceMedium"),
                confidenceLow: t("goodsReceipt.import.confidenceLow"),
                confidenceNone: t("goodsReceipt.import.confidenceNone"),
                confirm: t("goodsReceipt.import.confirm"),
                cancel: t("common.cancel"),
                selectPlaceholder: t("goodsReceipt.form.selectPlaceholder"),
                success: t("goodsReceipt.import.success"),
                error: t("goodsReceipt.errors.createFailed"),
                mapToProduct: t("goodsReceipt.import.mapToProduct"),
              },
              excelLabels: {
                title: t("goodsReceipt.import.excelTitle"),
                description: t("goodsReceipt.import.excelDescription"),
                downloadTemplate: t("goodsReceipt.import.downloadTemplate"),
                uploadHint: t("goodsReceipt.import.excelUploadHint"),
                parsing: t("goodsReceipt.import.parsing"),
                previewTitle: t("goodsReceipt.import.previewTitle"),
                row: t("goodsReceipt.import.row"),
                product: t("goodsReceipt.form.product"),
                quantity: t("goodsReceipt.form.quantity"),
                price: t("goodsReceipt.form.purchasePrice"),
                status: t("goodsReceipt.import.status"),
                valid: t("goodsReceipt.import.valid"),
                error: t("goodsReceipt.import.error"),
                warning: t("goodsReceipt.import.warning"),
                location: t("goodsReceipt.form.location"),
                supplier: t("goodsReceipt.form.supplier"),
                supplierNone: t("goodsReceipt.form.supplierNone"),
                confirm: t("goodsReceipt.import.confirm"),
                cancel: t("common.cancel"),
                selectPlaceholder: t("goodsReceipt.form.selectPlaceholder"),
                success: t("goodsReceipt.import.success"),
                errorGeneric: t("goodsReceipt.errors.createFailed"),
                validRows: t("goodsReceipt.import.validRows"),
                errorRows: t("goodsReceipt.import.errorRows"),
                warningRows: t("goodsReceipt.import.warningRows"),
                willCreate: t("goodsReceipt.import.willCreate"),
                importErrorsTitle: t("goodsReceipt.import.importErrorsTitle"),
                errors: {
                  missingName: t("goodsReceipt.import.errors.missingName"),
                  missingQuantity: t("goodsReceipt.import.errors.missingQuantity"),
                  negativeQuantity: t("goodsReceipt.import.errors.negativeQuantity"),
                  missingPrice: t("goodsReceipt.import.errors.missingPrice"),
                  negativePrice: t("goodsReceipt.import.errors.negativePrice"),
                  duplicateSku: t("goodsReceipt.import.errors.duplicateSku"),
                  productNotFound: t("goodsReceipt.import.errors.productNotFound"),
                  locationRequired: t("goodsReceipt.import.errors.locationRequired"),
                  categoryRequired: t("goodsReceipt.import.errors.categoryRequired"),
                  noValidRows: t("goodsReceipt.import.errors.noValidRows"),
                },
              },
            }}
          />
        </Suspense>

        <div className="text-sm text-muted-foreground">
          {t("goodsReceipt.resultsCount").replace("{count}", String(total))}
        </div>

        {receipts.length === 0 ? (
          <GoodsReceiptsTableEmpty message={t("goodsReceipt.empty")} />
        ) : (
          <GoodsReceiptsTable
            receipts={receipts}
            labels={{
              receiptNumber: t("goodsReceipt.table.receiptNumber"),
              supplier: t("goodsReceipt.form.supplier"),
              location: t("goodsReceipt.form.location"),
              status: t("goodsReceipt.table.status"),
              source: t("goodsReceipt.table.source"),
              items: t("goodsReceipt.table.items"),
              total: t("goodsReceipt.table.total"),
              deliveryDate: t("goodsReceipt.form.deliveryDate"),
              actions: t("goodsReceipt.table.actions"),
              view: t("goodsReceipt.table.view"),
              noSupplier: t("goodsReceipt.form.supplierNone"),
              statusDraft: t("goodsReceipt.filters.statusDraft"),
              statusPending: t("goodsReceipt.filters.statusPending"),
              statusCompleted: t("goodsReceipt.filters.statusCompleted"),
              statusCancelled: t("goodsReceipt.filters.statusCancelled"),
              sourceManual: t("goodsReceipt.filters.sourceManual"),
              sourceAi: t("goodsReceipt.filters.sourceAi"),
              sourceExcel: t("goodsReceipt.filters.sourceExcel"),
            }}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/inventory/goods-receipt"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("goodsReceipt.pagination.previous"),
            next: t("goodsReceipt.pagination.next"),
            first: t("goodsReceipt.pagination.first"),
            last: t("goodsReceipt.pagination.last"),
            pageInfo: t("goodsReceipt.pagination.pageInfo"),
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

import { Suspense } from "react";
import Link from "next/link";
import { Plus, Upload } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { Button } from "@/components/ui/button";
import { ProductsFilters } from "@/features/products/products-filters";
import {
  ProductsTable,
  ProductsTableEmpty,
} from "@/features/products/products-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getProductFormOptions,
  getProducts,
  parseProductsSearchParams,
} from "@/services/products.service";

interface ProductsPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    category?: string;
    supplier?: string;
    sort?: string;
    order?: string;
  }>;
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("products.title") };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseProductsSearchParams(params);
    const [{ products, total, page, totalPages }, { categories, suppliers }] =
      await Promise.all([
        getProducts({ organizationId, ...parsed }),
        getProductFormOptions(organizationId),
      ]);

    const filterLabels = {
      searchPlaceholder: t("products.filters.searchPlaceholder"),
      categoryAll: t("products.filters.categoryAll"),
      categoryLabel: t("products.filters.categoryLabel"),
      supplierAll: t("products.filters.supplierAll"),
      supplierLabel: t("products.filters.supplierLabel"),
      sortLabel: t("products.filters.sortLabel"),
      sortName: t("products.filters.sortName"),
      sortStock: t("products.filters.sortStock"),
      sortCreated: t("products.filters.sortCreated"),
      orderAsc: t("products.filters.orderAsc"),
      orderDesc: t("products.filters.orderDesc"),
      reset: t("products.filters.reset"),
      apply: t("products.filters.apply"),
    };

    const tableLabels = {
      name: t("products.table.name"),
      sku: t("products.table.sku"),
      category: t("products.table.category"),
      supplier: t("products.table.supplier"),
      stock: t("products.table.stock"),
      unit: t("products.table.unit"),
      purchasePrice: t("products.table.purchasePrice"),
      sellingPrice: t("products.table.sellingPrice"),
      location: t("products.table.location"),
      actions: t("products.table.actions"),
      view: t("products.table.view"),
      edit: t("products.table.edit"),
      lowStock: t("products.table.lowStock"),
      statusHealthy: t("lowStockAlerts.status.healthy"),
      statusLow: t("lowStockAlerts.status.low"),
      statusCritical: t("lowStockAlerts.status.critical"),
      noSku: t("products.table.noSku"),
    };

    const deleteLabels = {
      title: t("products.delete.title"),
      description: t("products.delete.description"),
      confirm: t("products.delete.confirm"),
      cancel: t("products.delete.cancel"),
      success: t("products.delete.success"),
      error: t("products.delete.error"),
    };

    const searchParamsRecord = {
      q: params.q,
      category: params.category,
      supplier: params.supplier,
      sort: params.sort,
      order: params.order,
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("products.title")}
          description={t("products.description")}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link href="/dashboard/products/import">
                  <Upload className="size-4" />
                  {t("products.bulkImport")}
                </Link>
              </Button>
              <Button asChild>
                <Link href="/dashboard/products/new">
                  <Plus className="size-4" />
                  {t("products.addProduct")}
                </Link>
              </Button>
            </div>
          }
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <ProductsFilters
            categories={categories}
            suppliers={suppliers}
            labels={filterLabels}
          />
        </Suspense>

        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {t("products.resultsCount").replace("{count}", String(total))}
          </span>
        </div>

        {products.length === 0 ? (
          <ProductsTableEmpty message={t("products.empty")} />
        ) : (
          <ProductsTable
            products={products}
            labels={tableLabels}
            deleteLabels={deleteLabels}
            searchParams={searchParamsRecord}
            sort={parsed.sort}
            order={parsed.order}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/products"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("products.pagination.previous"),
            next: t("products.pagination.next"),
            first: t("products.pagination.first"),
            last: t("products.pagination.last"),
            pageInfo: t("products.pagination.pageInfo"),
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

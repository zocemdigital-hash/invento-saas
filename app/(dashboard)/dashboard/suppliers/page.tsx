import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { Button } from "@/components/ui/button";
import { SuppliersFilters } from "@/features/suppliers/suppliers-filters";
import { SuppliersTable, SuppliersTableEmpty } from "@/features/suppliers/suppliers-table";
import { OrganizationAccessError, requireOrganizationId } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getSupplierFilterOptions,
  getSuppliers,
  parseSuppliersSearchParams,
} from "@/services/suppliers.service";

interface SuppliersPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    country?: string;
    currency?: string;
    sort?: string;
    order?: string;
  }>;
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("suppliers.title") };
}

export default async function SuppliersPage({ searchParams }: SuppliersPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseSuppliersSearchParams(params);
    const [{ suppliers, total, page, totalPages }, filterOptions] = await Promise.all([
      getSuppliers({ organizationId, ...parsed }),
      getSupplierFilterOptions(organizationId),
    ]);

    const searchParamsRecord = {
      q: params.q,
      status: params.status,
      country: params.country,
      currency: params.currency,
      sort: params.sort,
      order: params.order,
    };

    const filterLabels = {
      searchPlaceholder: t("suppliers.filters.searchPlaceholder"),
      statusLabel: t("suppliers.filters.statusLabel"),
      statusAll: t("suppliers.filters.statusAll"),
      statusActive: t("suppliers.filters.statusActive"),
      statusInactive: t("suppliers.filters.statusInactive"),
      countryLabel: t("suppliers.filters.countryLabel"),
      countryAll: t("suppliers.filters.countryAll"),
      currencyLabel: t("suppliers.filters.currencyLabel"),
      currencyAll: t("suppliers.filters.currencyAll"),
      sortLabel: t("suppliers.filters.sortLabel"),
      sortName: t("suppliers.filters.sortName"),
      sortCity: t("suppliers.filters.sortCity"),
      sortCountry: t("suppliers.filters.sortCountry"),
      sortCreated: t("suppliers.filters.sortCreated"),
      orderAsc: t("suppliers.filters.orderAsc"),
      orderDesc: t("suppliers.filters.orderDesc"),
      reset: t("suppliers.filters.reset"),
      apply: t("suppliers.filters.apply"),
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("suppliers.title")}
          description={t("suppliers.description")}
          actions={
            <Button asChild>
              <Link href="/dashboard/suppliers/new">
                <Plus className="size-4" />
                {t("suppliers.addSupplier")}
              </Link>
            </Button>
          }
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <SuppliersFilters
            countries={filterOptions.countries}
            currencies={filterOptions.currencies}
            labels={filterLabels}
          />
        </Suspense>

        <p className="text-sm text-muted-foreground">
          {t("suppliers.resultsCount").replace("{count}", String(total))}
        </p>

        {suppliers.length === 0 ? (
          <SuppliersTableEmpty message={t("suppliers.empty")} />
        ) : (
          <SuppliersTable
            suppliers={suppliers}
            labels={{
              company: t("suppliers.table.company"),
              contact: t("suppliers.table.contact"),
              location: t("suppliers.table.location"),
              products: t("suppliers.table.products"),
              status: t("suppliers.table.status"),
              active: t("suppliers.filters.statusActive"),
              inactive: t("suppliers.filters.statusInactive"),
              actions: t("suppliers.table.actions"),
              view: t("suppliers.table.view"),
              edit: t("suppliers.table.edit"),
            }}
            deleteLabels={{
              title: t("suppliers.delete.title"),
              description: t("suppliers.delete.description"),
              confirm: t("suppliers.delete.confirm"),
              cancel: t("common.cancel"),
              success: t("suppliers.delete.success"),
              error: t("suppliers.delete.error"),
            }}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/suppliers"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("suppliers.pagination.previous"),
            next: t("suppliers.pagination.next"),
            first: t("suppliers.pagination.first"),
            last: t("suppliers.pagination.last"),
            pageInfo: t("suppliers.pagination.pageInfo"),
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

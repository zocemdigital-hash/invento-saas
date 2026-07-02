import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { DepartmentConsumptionCards } from "@/features/goods-issue/department-consumption-cards";
import { GoodsIssueStatsCards } from "@/features/goods-issue/goods-issue-stats";
import { GoodsIssueToolbar } from "@/features/goods-issue/goods-issue-toolbar";
import {
  GoodsIssuesTable,
  GoodsIssuesTableEmpty,
} from "@/features/goods-issue/goods-issues-table";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getOrgDepartmentContext } from "@/lib/business-profile/server-context";
import {
  getDepartmentConsumptionStats,
  getGoodsIssueStats,
  getGoodsIssues,
  parseGoodsIssueSearchParams,
} from "@/services/goods-issues.service";

interface GoodsIssuePageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    department?: string;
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
  return { title: t("goodsIssue.title") };
}

export default async function GoodsIssuePage({
  searchParams,
}: GoodsIssuePageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const { availableDepartments, departmentLabels: depts } =
      await getOrgDepartmentContext(organizationId, t);
    const parsed = parseGoodsIssueSearchParams(params);

    const [stats, { issues, total, page, totalPages }, deptConsumption] =
      await Promise.all([
        getGoodsIssueStats(organizationId),
        getGoodsIssues({ organizationId, ...parsed }),
        getDepartmentConsumptionStats(organizationId),
      ]);

    const searchParamsRecord = {
      q: params.q,
      status: params.status,
      department: params.department,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      sort: params.sort,
      order: params.order,
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("goodsIssue.title")}
          description={t("goodsIssue.description")}
        />

        <GoodsIssueStatsCards
          stats={stats}
          labels={{
            todaysIssues: t("goodsIssue.stats.todaysIssues"),
            totalValueToday: t("goodsIssue.stats.totalValueToday"),
            pendingIssues: t("goodsIssue.stats.pendingIssues"),
            productsIssued: t("goodsIssue.stats.productsIssued"),
          }}
        />

        <DepartmentConsumptionCards
          data={deptConsumption}
          availableDepartments={availableDepartments}
          labels={{
            title: t("goodsIssue.departmentStats.title"),
            period: t("goodsIssue.departmentStats.period"),
            ...depts,
          }}
        />

        <Suspense fallback={<Loading label={t("common.loading")} />}>
          <GoodsIssueToolbar
            availableDepartments={availableDepartments}
            labels={{
              newIssue: t("goodsIssue.newIssue"),
              exportExcel: t("goodsIssue.exportExcel"),
              exportPdf: t("goodsIssue.exportPdf"),
              filters: t("goodsIssue.filters.title"),
              exportSuccess: t("goodsIssue.exportSuccess"),
              exportFailed: t("goodsIssue.errors.exportFailed"),
              filterLabels: {
                searchPlaceholder: t("goodsIssue.filters.searchPlaceholder"),
                statusLabel: t("goodsIssue.filters.statusLabel"),
                statusAll: t("goodsIssue.filters.statusAll"),
                statusDraft: t("goodsIssue.filters.statusDraft"),
                statusPending: t("goodsIssue.filters.statusPending"),
                statusCompleted: t("goodsIssue.filters.statusCompleted"),
                statusCancelled: t("goodsIssue.filters.statusCancelled"),
                departmentLabel: t("goodsIssue.filters.departmentLabel"),
                departmentAll: t("goodsIssue.filters.departmentAll"),
                departments: depts,
                dateFrom: t("goodsIssue.filters.dateFrom"),
                dateTo: t("goodsIssue.filters.dateTo"),
                reset: t("goodsIssue.filters.reset"),
                filters: t("goodsIssue.filters.title"),
              },
            }}
          />
        </Suspense>

        <div className="text-sm text-muted-foreground">
          {t("goodsIssue.resultsCount").replace("{count}", String(total))}
        </div>

        {issues.length === 0 ? (
          <GoodsIssuesTableEmpty message={t("goodsIssue.empty")} />
        ) : (
          <GoodsIssuesTable
            issues={issues}
            labels={{
              issueNumber: t("goodsIssue.table.issueNumber"),
              department: t("goodsIssue.table.department"),
              employee: t("goodsIssue.table.employee"),
              status: t("goodsIssue.table.status"),
              items: t("goodsIssue.table.items"),
              total: t("goodsIssue.table.total"),
              issueDate: t("goodsIssue.table.issueDate"),
              actions: t("goodsIssue.table.actions"),
              view: t("goodsIssue.table.view"),
              statusDraft: t("goodsIssue.filters.statusDraft"),
              statusPending: t("goodsIssue.filters.statusPending"),
              statusCompleted: t("goodsIssue.filters.statusCompleted"),
              statusCancelled: t("goodsIssue.filters.statusCancelled"),
              departments: depts,
            }}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/inventory/goods-issue"
          searchParams={searchParamsRecord}
          labels={{
            previous: t("goodsIssue.pagination.previous"),
            next: t("goodsIssue.pagination.next"),
            first: t("goodsIssue.pagination.first"),
            last: t("goodsIssue.pagination.last"),
            pageInfo: t("goodsIssue.pagination.pageInfo"),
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

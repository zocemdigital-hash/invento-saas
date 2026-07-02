import { Suspense } from "react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Loading } from "@/components/loading";
import { AuditLogFilters } from "@/features/audit/audit-log-filters";
import { AuditLogTable } from "@/features/audit/audit-log-table";
import { AuditLogToolbar } from "@/features/audit/audit-log-toolbar";
import {
  OrganizationAccessError,
  requireOrganizationId,
  requireUserProfile,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getAuditFormOptions,
  getAuditLogs,
  getAuditStats,
  parseAuditSearchParams,
} from "@/services/audit.service";
import { AUDIT_ACTIONS, AUDIT_MODULES } from "@/types/audit";

interface AuditLogPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    dateFrom?: string;
    dateTo?: string;
    user?: string;
    module?: string;
    action?: string;
    location?: string;
    product?: string;
    supplier?: string;
  }>;
}

function moduleLabels(t: ReturnType<typeof createTranslator>) {
  return Object.fromEntries(
    AUDIT_MODULES.map((m) => [m, t(`auditLog.modules.${m}`)]),
  );
}

function actionLabels(t: ReturnType<typeof createTranslator>) {
  return Object.fromEntries(
    AUDIT_ACTIONS.map((a) => [a, t(`auditLog.actions.${a}`)]),
  );
}

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("auditLog.title") };
}

export default async function AuditLogPage({ searchParams }: AuditLogPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const params = await searchParams;

  try {
    const organizationId = await requireOrganizationId();
    const profile = await requireUserProfile();
    const filters = parseAuditSearchParams(params);

    const [{ logs, page, totalPages }, stats, formOptions] =
      await Promise.all([
        getAuditLogs(
          organizationId,
          filters,
          profile.userId,
          profile.role,
        ),
        getAuditStats(organizationId),
        getAuditFormOptions(organizationId),
      ]);

    const modules = moduleLabels(t);
    const actions = actionLabels(t);

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("auditLog.title")}
          description={t("auditLog.description")}
        />

        <Suspense fallback={<Loading />}>
          <AuditLogToolbar
            stats={stats}
            labels={{
              exportExcel: t("auditLog.export.excel"),
              exportCsv: t("auditLog.export.csv"),
              exportPdf: t("auditLog.export.pdf"),
              exportSuccess: t("auditLog.export.success"),
              exportFailed: t("auditLog.export.failed"),
              todayActivities: t("auditLog.stats.todayActivities"),
              activeUsers: t("auditLog.stats.activeUsers"),
            }}
          />
        </Suspense>

        <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted" />}>
          <AuditLogFilters
            users={formOptions.users}
            locations={formOptions.locations}
            labels={{
              search: t("auditLog.filters.search"),
              dateFrom: t("auditLog.filters.dateFrom"),
              dateTo: t("auditLog.filters.dateTo"),
              user: t("auditLog.filters.user"),
              userAll: t("auditLog.filters.all"),
              module: t("auditLog.filters.module"),
              moduleAll: t("auditLog.filters.all"),
              action: t("auditLog.filters.action"),
              actionAll: t("auditLog.filters.all"),
              warehouse: t("auditLog.filters.warehouse"),
              warehouseAll: t("auditLog.filters.all"),
              reset: t("auditLog.filters.reset"),
              modules,
              actions,
            }}
          />
        </Suspense>

        <AuditLogTable
          logs={logs}
          labels={{
            date: t("auditLog.table.date"),
            user: t("auditLog.table.user"),
            module: t("auditLog.table.module"),
            action: t("auditLog.table.action"),
            entity: t("auditLog.table.entity"),
            ip: t("auditLog.table.ip"),
            device: t("auditLog.table.device"),
            empty: t("auditLog.empty"),
            modules,
            actions,
          }}
        />

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/inventory/audit-log"
          searchParams={{
            q: params.q,
            dateFrom: params.dateFrom,
            dateTo: params.dateTo,
            user: params.user,
            module: params.module,
            action: params.action,
            location: params.location,
            product: params.product,
            supplier: params.supplier,
          }}
          labels={{
            previous: t("auditLog.pagination.previous"),
            next: t("auditLog.pagination.next"),
            first: t("auditLog.pagination.first"),
            last: t("auditLog.pagination.last"),
            pageInfo: t("auditLog.pagination.pageInfo"),
          }}
        />
      </div>
    );
  } catch (error) {
    if (error instanceof OrganizationAccessError) {
      return (
        <OrganizationAccessDenied
          title={t("auditLog.errors.noOrganizationTitle")}
          description={t("auditLog.errors.noOrganizationDescription")}
          backLabel={t("dashboard.backToHome")}
        />
      );
    }
    throw error;
  }
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { GoodsIssueDetail } from "@/features/goods-issue/goods-issue-detail";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getOrgDepartmentContext } from "@/lib/business-profile/server-context";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator, getConfirmLabels } from "@/lib/i18n/translator";
import { getGoodsIssueById } from "@/services/goods-issues.service";

interface GoodsIssueDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: GoodsIssueDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;
  return { title: `${t("goodsIssue.detail.title")} — ${id.slice(0, 8)}` };
}

export default async function GoodsIssueDetailPage({
  params,
}: GoodsIssueDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;

  try {
    const organizationId = await requireOrganizationId();
    const { departmentLabels: depts } = await getOrgDepartmentContext(
      organizationId,
      t,
    );
    const issue = await getGoodsIssueById(organizationId, id);

    if (!issue) {
      notFound();
    }

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("goodsIssue.detail.title")}
          description={issue.issueNumber}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/goods-issue">
                <ArrowLeft className="size-4" />
                {t("goodsIssue.backToList")}
              </Link>
            </Button>
          }
        />

        <GoodsIssueDetail
          issue={issue}
          confirmLabels={getConfirmLabels(t)}
          labels={{
            issueNumber: t("goodsIssue.table.issueNumber"),
            department: t("goodsIssue.form.department"),
            employee: t("goodsIssue.form.employee"),
            issueDate: t("goodsIssue.form.issueDate"),
            notes: t("goodsIssue.form.notes"),
            status: t("goodsIssue.table.status"),
            products: t("goodsIssue.form.sectionProducts"),
            product: t("goodsIssue.form.product"),
            quantity: t("goodsIssue.form.quantity"),
            unit: t("goodsIssue.form.unit"),
            costPrice: t("goodsIssue.form.costPrice"),
            total: t("goodsIssue.form.total"),
            stockBefore: t("goodsIssue.detail.stockBefore"),
            currentStock: t("goodsIssue.form.currentStock"),
            grandTotal: t("goodsIssue.form.grandTotal"),
            complete: t("goodsIssue.form.complete"),
            delete: t("goodsIssue.delete.confirm"),
            completeSuccess: t("goodsIssue.form.successCreate"),
            deleteSuccess: t("goodsIssue.delete.success"),
            error: t("goodsIssue.errors.completeFailed"),
            statusDraft: t("goodsIssue.filters.statusDraft"),
            statusPending: t("goodsIssue.filters.statusPending"),
            statusCompleted: t("goodsIssue.filters.statusCompleted"),
            statusCancelled: t("goodsIssue.filters.statusCancelled"),
            departments: depts,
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

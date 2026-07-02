import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StockCountDetail } from "@/features/stock-count/stock-count-detail";
import { AiAskButton } from "@/features/ai-copilot/ai-ask-button";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator, getConfirmLabels } from "@/lib/i18n/translator";
import { getStockCountById } from "@/services/stock-counts.service";

interface StockCountDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: StockCountDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;
  return { title: `${t("stockCount.detail.title")} — ${id.slice(0, 8)}` };
}

export default async function StockCountDetailPage({
  params,
}: StockCountDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;

  try {
    const organizationId = await requireOrganizationId();
    const count = await getStockCountById(organizationId, id);

    if (!count) {
      notFound();
    }

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("stockCount.detail.title")}
          description={count.countNumber}
          actions={
            <div className="flex items-center gap-2">
              <AiAskButton
                queryId="explainDifferences"
                label={t("aiCopilot.pageHelp")}
              />
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/stock-count">
                  <ArrowLeft className="size-4" />
                  {t("stockCount.backToList")}
                </Link>
              </Button>
            </div>
          }
        />

        <StockCountDetail
          count={count}
          confirmLabels={getConfirmLabels(t)}
          labels={{
            countNumber: t("stockCount.table.countNumber"),
            location: t("stockCount.form.location"),
            employee: t("stockCount.form.employee"),
            notes: t("stockCount.form.notes"),
            status: t("stockCount.table.status"),
            products: t("stockCount.form.sectionProducts"),
            product: t("stockCount.form.product"),
            expected: t("stockCount.form.expected"),
            counted: t("stockCount.form.counted"),
            difference: t("stockCount.form.difference"),
            variance: t("stockCount.form.variance"),
            unit: t("stockCount.form.unit"),
            totalVariance: t("stockCount.detail.totalVariance"),
            complete: t("stockCount.form.complete"),
            edit: t("stockCount.edit.title"),
            delete: t("stockCount.delete.confirm"),
            exportPdf: t("stockCount.exportPdf"),
            signature: t("stockCount.form.signature"),
            signatureHint: t("stockCount.form.signatureHint"),
            completeSuccess: t("stockCount.form.successCreate"),
            deleteSuccess: t("stockCount.delete.success"),
            exportSuccess: t("stockCount.exportSuccess"),
            error: t("stockCount.errors.completeFailed"),
            statusDraft: t("stockCount.filters.statusDraft"),
            statusInProgress: t("stockCount.filters.statusInProgress"),
            statusCompleted: t("stockCount.filters.statusCompleted"),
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

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StockAdjustmentDetail } from "@/features/stock-adjustment/stock-adjustment-detail";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator, getConfirmLabels } from "@/lib/i18n/translator";
import { getStockAdjustmentById } from "@/services/stock-adjustments.service";
import type { StockAdjustmentReason } from "@prisma/client";

interface StockAdjustmentDetailPageProps {
  params: Promise<{ id: string }>;
}

function reasonLabels(t: ReturnType<typeof createTranslator>) {
  return {
    INVENTORY_DIFFERENCE: t("stockAdjustment.reasons.inventoryDifference"),
    DAMAGE: t("stockAdjustment.reasons.damage"),
    EXPIRED: t("stockAdjustment.reasons.expired"),
    THEFT: t("stockAdjustment.reasons.theft"),
    MANUAL_CORRECTION: t("stockAdjustment.reasons.manualCorrection"),
    OTHER: t("stockAdjustment.reasons.other"),
  } as Record<StockAdjustmentReason, string>;
}

export async function generateMetadata({
  params,
}: StockAdjustmentDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;
  return { title: `${t("stockAdjustment.detail.title")} — ${id.slice(0, 8)}` };
}

export default async function StockAdjustmentDetailPage({
  params,
}: StockAdjustmentDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;
  const reasons = reasonLabels(t);

  try {
    const organizationId = await requireOrganizationId();
    const adjustment = await getStockAdjustmentById(organizationId, id);

    if (!adjustment) {
      notFound();
    }

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("stockAdjustment.detail.title")}
          description={adjustment.adjustmentNumber}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/stock-adjustments">
                <ArrowLeft className="size-4" />
                {t("stockAdjustment.backToList")}
              </Link>
            </Button>
          }
        />

        <StockAdjustmentDetail
          adjustment={adjustment}
          confirmLabels={getConfirmLabels(t)}
          labels={{
            adjustmentNumber: t("stockAdjustment.table.adjustmentNumber"),
            location: t("stockAdjustment.form.location"),
            reason: t("stockAdjustment.form.reason"),
            employee: t("stockAdjustment.form.employee"),
            notes: t("stockAdjustment.form.notes"),
            status: t("stockAdjustment.table.status"),
            products: t("stockAdjustment.form.sectionProducts"),
            product: t("stockAdjustment.form.product"),
            quantityChange: t("stockAdjustment.form.quantityChange"),
            quantityBefore: t("stockAdjustment.form.quantityBefore"),
            unit: t("stockAdjustment.form.unit"),
            lineTotal: t("stockAdjustment.form.lineTotal"),
            grandTotal: t("stockAdjustment.form.grandTotal"),
            complete: t("stockAdjustment.form.complete"),
            delete: t("stockAdjustment.delete.confirm"),
            completeSuccess: t("stockAdjustment.form.successCreate"),
            deleteSuccess: t("stockAdjustment.delete.success"),
            error: t("stockAdjustment.errors.completeFailed"),
            statusDraft: t("stockAdjustment.filters.statusDraft"),
            statusCompleted: t("stockAdjustment.filters.statusCompleted"),
            statusCancelled: t("stockAdjustment.filters.statusCancelled"),
            reasons,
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

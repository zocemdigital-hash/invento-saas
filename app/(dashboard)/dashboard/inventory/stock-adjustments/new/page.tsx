import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StockAdjustmentForm } from "@/features/stock-adjustment/stock-adjustment-form";
import { getBarcodeSearchLabels } from "@/lib/barcode/labels";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getStockAdjustmentFormOptions } from "@/services/stock-adjustments.service";
import type { StockAdjustmentReason } from "@prisma/client";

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

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("stockAdjustment.create.title") };
}

export default async function NewStockAdjustmentPage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const reasons = reasonLabels(t);
  const barcodeLabels = getBarcodeSearchLabels(t);

  try {
    const organizationId = await requireOrganizationId();
    const { locations, products } =
      await getStockAdjustmentFormOptions(organizationId);

    if (locations.length === 0) {
      return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <PageHeader
            title={t("stockAdjustment.create.title")}
            description={t("stockAdjustment.create.missingLocations")}
            actions={
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/stock-adjustments">
                  <ArrowLeft className="size-4" />
                  {t("stockAdjustment.backToList")}
                </Link>
              </Button>
            }
          />
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("stockAdjustment.create.title")}
          description={t("stockAdjustment.create.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/stock-adjustments">
                <ArrowLeft className="size-4" />
                {t("stockAdjustment.backToList")}
              </Link>
            </Button>
          }
        />

        <StockAdjustmentForm
          locations={locations}
          products={products}
          labels={{
            sectionHeader: t("stockAdjustment.form.sectionHeader"),
            sectionProducts: t("stockAdjustment.form.sectionProducts"),
            location: t("stockAdjustment.form.location"),
            reason: t("stockAdjustment.form.reason"),
            employee: t("stockAdjustment.form.employee"),
            notes: t("stockAdjustment.form.notes"),
            product: t("stockAdjustment.form.product"),
            quantityChange: t("stockAdjustment.form.quantityChange"),
            quantityBefore: t("stockAdjustment.form.quantityBefore"),
            unit: t("stockAdjustment.form.unit"),
            lineTotal: t("stockAdjustment.form.lineTotal"),
            grandTotal: t("stockAdjustment.form.grandTotal"),
            addProduct: t("stockAdjustment.form.addProduct"),
            removeRow: t("stockAdjustment.form.removeRow"),
            saveDraft: t("stockAdjustment.form.saveDraft"),
            complete: t("stockAdjustment.form.complete"),
            cancel: t("common.cancel"),
            successCreate: t("stockAdjustment.form.successCreate"),
            successDraft: t("stockAdjustment.form.successDraft"),
            errorGeneric: t("stockAdjustment.errors.createFailed"),
            reasons,
            ...barcodeLabels,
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

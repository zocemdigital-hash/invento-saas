import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StockTransferForm } from "@/features/stock-transfer/stock-transfer-form";
import { getBarcodeSearchLabels } from "@/lib/barcode/labels";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getStockTransferFormOptions } from "@/services/stock-transfers.service";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("stockTransfer.create.title") };
}

export default async function NewStockTransferPage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const { locations, products } =
      await getStockTransferFormOptions(organizationId);

    if (locations.length < 2) {
      return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <PageHeader
            title={t("stockTransfer.create.title")}
            description={t("stockTransfer.create.missingLocations")}
            actions={
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/stock-transfers">
                  <ArrowLeft className="size-4" />
                  {t("stockTransfer.backToList")}
                </Link>
              </Button>
            }
          />
        </div>
      );
    }

    const barcodeLabels = getBarcodeSearchLabels(t);

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("stockTransfer.create.title")}
          description={t("stockTransfer.create.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/stock-transfers">
                <ArrowLeft className="size-4" />
                {t("stockTransfer.backToList")}
              </Link>
            </Button>
          }
        />

        <StockTransferForm
          locations={locations}
          products={products}
          labels={{
            sectionHeader: t("stockTransfer.form.sectionHeader"),
            sectionProducts: t("stockTransfer.form.sectionProducts"),
            source: t("stockTransfer.form.source"),
            destination: t("stockTransfer.form.destination"),
            notes: t("stockTransfer.form.notes"),
            product: t("stockTransfer.form.product"),
            quantity: t("stockTransfer.form.quantity"),
            currentStock: t("stockTransfer.form.currentStock"),
            unit: t("stockTransfer.form.unit"),
            addProduct: t("stockTransfer.form.addProduct"),
            removeRow: t("stockTransfer.form.removeRow"),
            saveDraft: t("stockTransfer.form.saveDraft"),
            send: t("stockTransfer.form.send"),
            cancel: t("common.cancel"),
            successCreate: t("stockTransfer.form.successCreate"),
            successDraft: t("stockTransfer.form.successDraft"),
            errorGeneric: t("stockTransfer.errors.createFailed"),
            exceedsStock: t("stockTransfer.validation.quantityExceedsStock"),
            sameLocation: t("stockTransfer.validation.sameLocation"),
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

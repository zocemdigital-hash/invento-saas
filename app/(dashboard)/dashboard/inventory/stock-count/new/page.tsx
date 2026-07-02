import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StockCountForm } from "@/features/stock-count/stock-count-form";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getStockCountFormOptions } from "@/services/stock-counts.service";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("stockCount.create.title") };
}

export default async function NewStockCountPage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const { locations, products } =
      await getStockCountFormOptions(organizationId);

    if (locations.length === 0) {
      return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <PageHeader
            title={t("stockCount.create.title")}
            description={t("stockCount.create.missingLocations")}
            actions={
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/stock-count">
                  <ArrowLeft className="size-4" />
                  {t("stockCount.backToList")}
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
          title={t("stockCount.create.title")}
          description={t("stockCount.create.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/stock-count">
                <ArrowLeft className="size-4" />
                {t("stockCount.backToList")}
              </Link>
            </Button>
          }
        />

        <StockCountForm
          locations={locations}
          products={products}
          labels={{
            sectionHeader: t("stockCount.form.sectionHeader"),
            sectionProducts: t("stockCount.form.sectionProducts"),
            location: t("stockCount.form.location"),
            employee: t("stockCount.form.employee"),
            notes: t("stockCount.form.notes"),
            product: t("stockCount.form.product"),
            sku: t("stockCount.form.sku"),
            barcode: t("stockCount.form.barcode"),
            expected: t("stockCount.form.expected"),
            counted: t("stockCount.form.counted"),
            difference: t("stockCount.form.difference"),
            variance: t("stockCount.form.variance"),
            unit: t("stockCount.form.unit"),
            saveDraft: t("stockCount.form.saveDraft"),
            saveInProgress: t("stockCount.form.saveInProgress"),
            complete: t("stockCount.form.complete"),
            cancel: t("common.cancel"),
            signature: t("stockCount.form.signature"),
            signatureHint: t("stockCount.form.signatureHint"),
            successCreate: t("stockCount.form.successCreate"),
            successDraft: t("stockCount.form.successDraft"),
            errorGeneric: t("stockCount.errors.createFailed"),
            loadProducts: t("stockCount.form.loadProducts"),
            noProducts: t("stockCount.form.noProducts"),
            scanBarcode: t("stockCount.form.scanBarcode"),
            scanPlaceholder: t("stockCount.form.scanPlaceholder"),
            unknownBarcode: t("stockCount.form.unknownBarcode"),
            statsProductsCounted: t("stockCount.form.statsProductsCounted"),
            statsTotalUnits: t("stockCount.form.statsTotalUnits"),
            statsWithDifferences: t("stockCount.form.statsWithDifferences"),
            statsCompletion: t("stockCount.form.statsCompletion"),
            selectPlaceholder: t("stockCount.form.selectPlaceholder"),
            filterShow: t("stockCount.form.filterShow"),
            filterAll: t("stockCount.form.filterAll"),
            filterNotCounted: t("stockCount.form.filterNotCounted"),
            filterDifferencesOnly: t("stockCount.form.filterDifferencesOnly"),
            filterEmpty: t("stockCount.form.filterEmpty"),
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

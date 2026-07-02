import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { BulkImportWizard } from "@/features/products/bulk-import/bulk-import-wizard";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getBulkImportFormOptions } from "@/services/product-bulk-import.service";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("products.bulkImport.title") };
}

export default async function ProductBulkImportPage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const options = await getBulkImportFormOptions(organizationId);

    const bulkErrors = {
      missingName: t("products.bulkImport.errors.missingName"),
      missingUnit: t("products.bulkImport.errors.missingUnit"),
      missingPurchasePrice: t("products.bulkImport.errors.missingPurchasePrice"),
      missingSellingPrice: t("products.bulkImport.errors.missingSellingPrice"),
      negativePurchasePrice: t("products.bulkImport.errors.negativePurchasePrice"),
      negativeSellingPrice: t("products.bulkImport.errors.negativeSellingPrice"),
      negativeStock: t("products.bulkImport.errors.negativeStock"),
      negativeMinimumStock: t("products.bulkImport.errors.negativeMinimumStock"),
      missingCategory: t("products.bulkImport.errors.missingCategory"),
      missingLocation: t("products.bulkImport.errors.missingLocation"),
      invalidCategory: t("products.bulkImport.errors.invalidCategory"),
      invalidSupplier: t("products.bulkImport.errors.invalidSupplier"),
      invalidLocation: t("products.bulkImport.errors.invalidLocation"),
      duplicateSkuInFile: t("products.bulkImport.errors.duplicateSkuInFile"),
      duplicateBarcodeInFile: t("products.bulkImport.errors.duplicateBarcodeInFile"),
      duplicateSkuInDb: t("products.bulkImport.errors.duplicateSkuInDb"),
      duplicateBarcodeInDb: t("products.bulkImport.errors.duplicateBarcodeInDb"),
      generic: t("products.bulkImport.errors.generic"),
      noFile: t("products.bulkImport.errors.noFile"),
      emptyFile: t("products.bulkImport.errors.emptyFile"),
      parseFailed: t("products.bulkImport.errors.parseFailed"),
      aiFailed: t("products.bulkImport.errors.aiFailed"),
      noProductsFound: t("products.bulkImport.errors.noProductsFound"),
      importFailed: t("products.bulkImport.errors.importFailed"),
      missingDefaults: t("products.bulkImport.errors.missingDefaults"),
    };

    const labels = {
      downloadTemplate: t("products.bulkImport.downloadTemplate"),
      tabs: {
        excel: t("products.bulkImport.tabs.excel"),
        csv: t("products.bulkImport.tabs.csv"),
        paste: t("products.bulkImport.tabs.paste"),
        ai: t("products.bulkImport.tabs.ai"),
      },
      uploadTitle: t("products.bulkImport.uploadTitle"),
      uploadHintExcel: t("products.bulkImport.uploadHintExcel"),
      uploadHintCsv: t("products.bulkImport.uploadHintCsv"),
      uploadHintAi: t("products.bulkImport.uploadHintAi"),
      pasteLabel: t("products.bulkImport.pasteLabel"),
      pasteHint: t("products.bulkImport.pasteHint"),
      pastePlaceholder: t("products.bulkImport.pastePlaceholder"),
      parsePaste: t("products.bulkImport.parsePaste"),
      defaultsTitle: t("products.bulkImport.defaultsTitle"),
      defaultCategory: t("products.bulkImport.defaultCategory"),
      defaultLocation: t("products.bulkImport.defaultLocation"),
      selectPlaceholder: t("products.bulkImport.selectPlaceholder"),
      parsing: t("products.bulkImport.parsing"),
      aiExtracting: t("products.bulkImport.aiExtracting"),
      previewTitle: t("products.bulkImport.previewTitle"),
      previewDescription: t("products.bulkImport.previewDescription"),
      revalidate: t("products.bulkImport.revalidate"),
      tabsPreview: {
        all: t("products.bulkImport.tabsPreview.all"),
        new: t("products.bulkImport.tabsPreview.new"),
        existing: t("products.bulkImport.tabsPreview.existing"),
        update: t("products.bulkImport.tabsPreview.update"),
        invalid: t("products.bulkImport.tabsPreview.invalid"),
      },
      counts: {
        new: t("products.bulkImport.counts.new"),
        existing: t("products.bulkImport.counts.existing"),
        update: t("products.bulkImport.counts.update"),
        invalid: t("products.bulkImport.counts.invalid"),
      },
      importMode: t("products.bulkImport.importMode"),
      modes: {
        CREATE_ONLY: t("products.bulkImport.modes.CREATE_ONLY"),
        UPDATE_EXISTING: t("products.bulkImport.modes.UPDATE_EXISTING"),
        MERGE_DUPLICATES: t("products.bulkImport.modes.MERGE_DUPLICATES"),
        SKIP_DUPLICATES: t("products.bulkImport.modes.SKIP_DUPLICATES"),
      },
      confirmImport: t("products.bulkImport.confirmImport"),
      importing: t("products.bulkImport.importing"),
      progress: t("products.bulkImport.progress"),
      summaryTitle: t("products.bulkImport.summaryTitle"),
      summaryDescription: t("products.bulkImport.summaryDescription"),
      summary: {
        created: t("products.bulkImport.summary.created"),
        updated: t("products.bulkImport.summary.updated"),
        failed: t("products.bulkImport.summary.failed"),
        skipped: t("products.bulkImport.summary.skipped"),
        total: t("products.bulkImport.summary.total"),
      },
      viewProducts: t("products.bulkImport.viewProducts"),
      importAnother: t("products.bulkImport.importAnother"),
      errors: bulkErrors,
      table: {
        row: t("products.bulkImport.row"),
        name: t("products.bulkImport.name"),
        sku: t("products.bulkImport.sku"),
        barcode: t("products.bulkImport.barcode"),
        category: t("products.bulkImport.category"),
        supplier: t("products.bulkImport.supplier"),
        location: t("products.bulkImport.location"),
        unit: t("products.bulkImport.unit"),
        purchasePrice: t("products.bulkImport.purchasePrice"),
        sellingPrice: t("products.bulkImport.sellingPrice"),
        stock: t("products.bulkImport.stock"),
        status: t("products.bulkImport.status"),
        valid: t("products.bulkImport.valid"),
        invalid: t("products.bulkImport.invalid"),
        existingMatch: t("products.bulkImport.existingMatch"),
        selectPlaceholder: t("products.bulkImport.selectPlaceholder"),
        errors: bulkErrors,
      },
    };

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("products.bulkImport.title")}
          description={t("products.bulkImport.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/products">
                <ArrowLeft className="size-4" />
                {t("products.bulkImport.backToProducts")}
              </Link>
            </Button>
          }
        />

        {options.categories.length === 0 || options.locations.length === 0 ? (
          <p className="text-muted-foreground">{t("products.create.missingDependencies")}</p>
        ) : (
          <BulkImportWizard options={options} labels={labels} />
        )}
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

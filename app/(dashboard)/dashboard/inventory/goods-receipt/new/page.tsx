import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { GoodsReceiptForm } from "@/features/goods-receipt/goods-receipt-form";
import { getBarcodeSearchLabels } from "@/lib/barcode/labels";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getGoodsReceiptFormOptions } from "@/services/goods-receipts.service";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("goodsReceipt.create.title") };
}

export default async function NewGoodsReceiptPage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const { suppliers, locations, products } =
      await getGoodsReceiptFormOptions(organizationId);

    if (locations.length === 0 || products.length === 0) {
      return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <PageHeader
            title={t("goodsReceipt.create.title")}
            description={t("goodsReceipt.create.missingDependencies")}
            actions={
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/goods-receipt">
                  <ArrowLeft className="size-4" />
                  {t("goodsReceipt.backToList")}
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
          title={t("goodsReceipt.create.title")}
          description={t("goodsReceipt.create.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/goods-receipt">
                <ArrowLeft className="size-4" />
                {t("goodsReceipt.backToList")}
              </Link>
            </Button>
          }
        />

        <GoodsReceiptForm
          suppliers={suppliers}
          locations={locations}
          products={products.map((p) => ({
            ...p,
            purchasePrice: Number(p.purchasePrice),
          }))}
          labels={{
            sectionHeader: t("goodsReceipt.form.sectionHeader"),
            sectionProducts: t("goodsReceipt.form.sectionProducts"),
            sectionTotals: t("goodsReceipt.form.sectionTotals"),
            supplier: t("goodsReceipt.form.supplier"),
            supplierNone: t("goodsReceipt.form.supplierNone"),
            invoiceNumber: t("goodsReceipt.form.invoiceNumber"),
            invoiceDate: t("goodsReceipt.form.invoiceDate"),
            deliveryDate: t("goodsReceipt.form.deliveryDate"),
            location: t("goodsReceipt.form.location"),
            notes: t("goodsReceipt.form.notes"),
            product: t("goodsReceipt.form.product"),
            quantity: t("goodsReceipt.form.quantity"),
            unit: t("goodsReceipt.form.unit"),
            purchasePrice: t("goodsReceipt.form.purchasePrice"),
            vat: t("goodsReceipt.form.vat"),
            discount: t("goodsReceipt.form.discount"),
            total: t("goodsReceipt.form.total"),
            addProduct: t("goodsReceipt.form.addProduct"),
            removeRow: t("goodsReceipt.form.removeRow"),
            subtotal: t("goodsReceipt.form.subtotal"),
            vatTotal: t("goodsReceipt.form.vatTotal"),
            grandTotal: t("goodsReceipt.form.grandTotal"),
            saveDraft: t("goodsReceipt.form.saveDraft"),
            complete: t("goodsReceipt.form.complete"),
            cancel: t("common.cancel"),
            successCreate: t("goodsReceipt.form.successCreate"),
            successDraft: t("goodsReceipt.form.successDraft"),
            errorGeneric: t("goodsReceipt.errors.createFailed"),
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

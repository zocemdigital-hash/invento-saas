import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { PurchaseOrderForm } from "@/features/purchase-order/purchase-order-form";
import { getBarcodeSearchLabels } from "@/lib/barcode/labels";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getPurchaseOrderFormOptions } from "@/services/purchase-orders.service";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("purchaseOrder.create.title") };
}

export default async function NewPurchaseOrderPage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const { suppliers, locations, products } =
      await getPurchaseOrderFormOptions(organizationId);

    if (!suppliers.length || !locations.length) {
      return (
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <PageHeader
            title={t("purchaseOrder.create.title")}
            description={t("purchaseOrder.create.missingDependencies")}
            actions={
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/purchase-orders">
                  <ArrowLeft className="size-4" />
                  {t("purchaseOrder.backToList")}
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
          title={t("purchaseOrder.create.title")}
          description={t("purchaseOrder.create.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/purchase-orders">
                <ArrowLeft className="size-4" />
                {t("purchaseOrder.backToList")}
              </Link>
            </Button>
          }
        />

        <PurchaseOrderForm
          suppliers={suppliers}
          locations={locations}
          products={products}
          labels={{
            sectionHeader: t("purchaseOrder.form.sectionHeader"),
            sectionProducts: t("purchaseOrder.form.sectionProducts"),
            supplier: t("purchaseOrder.form.supplier"),
            warehouse: t("purchaseOrder.form.warehouse"),
            expectedDelivery: t("purchaseOrder.form.expectedDelivery"),
            reference: t("purchaseOrder.form.reference"),
            notes: t("purchaseOrder.form.notes"),
            product: t("purchaseOrder.form.product"),
            quantity: t("purchaseOrder.form.quantity"),
            unit: t("purchaseOrder.form.unit"),
            purchasePrice: t("purchaseOrder.form.purchasePrice"),
            vatRate: t("purchaseOrder.form.vatRate"),
            discount: t("purchaseOrder.form.discount"),
            lineTotal: t("purchaseOrder.form.lineTotal"),
            subtotal: t("purchaseOrder.form.subtotal"),
            vatTotal: t("purchaseOrder.form.vatTotal"),
            discountTotal: t("purchaseOrder.form.discountTotal"),
            grandTotal: t("purchaseOrder.form.grandTotal"),
            addProduct: t("purchaseOrder.form.addProduct"),
            removeRow: t("purchaseOrder.form.removeRow"),
            saveDraft: t("purchaseOrder.form.saveDraft"),
            send: t("purchaseOrder.form.send"),
            cancel: t("common.cancel"),
            successCreate: t("purchaseOrder.form.successCreate"),
            successDraft: t("purchaseOrder.form.successDraft"),
            errorGeneric: t("purchaseOrder.errors.createFailed"),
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

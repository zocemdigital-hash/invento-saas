import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { GoodsReceiptDetail } from "@/features/goods-receipt/goods-receipt-detail";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator, getConfirmLabels } from "@/lib/i18n/translator";
import { getGoodsReceiptById } from "@/services/goods-receipts.service";

interface GoodsReceiptDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: GoodsReceiptDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;
  return { title: `${t("goodsReceipt.detail.title")} — ${id.slice(0, 8)}` };
}

export default async function GoodsReceiptDetailPage({
  params,
}: GoodsReceiptDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;

  try {
    const organizationId = await requireOrganizationId();
    const receipt = await getGoodsReceiptById(organizationId, id);

    if (!receipt) {
      notFound();
    }

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("goodsReceipt.detail.title")}
          description={receipt.receiptNumber}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/goods-receipt">
                <ArrowLeft className="size-4" />
                {t("goodsReceipt.backToList")}
              </Link>
            </Button>
          }
        />

        <GoodsReceiptDetail
          receipt={receipt}
          confirmLabels={getConfirmLabels(t)}
          labels={{
            receiptNumber: t("goodsReceipt.table.receiptNumber"),
            supplier: t("goodsReceipt.form.supplier"),
            noSupplier: t("goodsReceipt.form.supplierNone"),
            location: t("goodsReceipt.form.location"),
            invoiceNumber: t("goodsReceipt.form.invoiceNumber"),
            invoiceDate: t("goodsReceipt.form.invoiceDate"),
            deliveryDate: t("goodsReceipt.form.deliveryDate"),
            notes: t("goodsReceipt.form.notes"),
            status: t("goodsReceipt.table.status"),
            source: t("goodsReceipt.table.source"),
            products: t("goodsReceipt.form.sectionProducts"),
            product: t("goodsReceipt.form.product"),
            quantity: t("goodsReceipt.form.quantity"),
            unit: t("goodsReceipt.form.unit"),
            price: t("goodsReceipt.form.purchasePrice"),
            vat: t("goodsReceipt.form.vat"),
            discount: t("goodsReceipt.form.discount"),
            total: t("goodsReceipt.form.total"),
            subtotal: t("goodsReceipt.form.subtotal"),
            vatTotal: t("goodsReceipt.form.vatTotal"),
            grandTotal: t("goodsReceipt.form.grandTotal"),
            complete: t("goodsReceipt.form.complete"),
            delete: t("goodsReceipt.delete.confirm"),
            completeSuccess: t("goodsReceipt.form.successCreate"),
            deleteSuccess: t("goodsReceipt.delete.success"),
            error: t("goodsReceipt.errors.createFailed"),
            statusDraft: t("goodsReceipt.filters.statusDraft"),
            statusPending: t("goodsReceipt.filters.statusPending"),
            statusCompleted: t("goodsReceipt.filters.statusCompleted"),
            statusCancelled: t("goodsReceipt.filters.statusCancelled"),
            sourceManual: t("goodsReceipt.filters.sourceManual"),
            sourceAi: t("goodsReceipt.filters.sourceAi"),
            sourceExcel: t("goodsReceipt.filters.sourceExcel"),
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

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StockTransferDetail } from "@/features/stock-transfer/stock-transfer-detail";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator, getConfirmLabels } from "@/lib/i18n/translator";
import { getStockTransferById } from "@/services/stock-transfers.service";

interface StockTransferDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: StockTransferDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;
  return { title: `${t("stockTransfer.detail.title")} — ${id.slice(0, 8)}` };
}

export default async function StockTransferDetailPage({
  params,
}: StockTransferDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;

  try {
    const organizationId = await requireOrganizationId();
    const transfer = await getStockTransferById(organizationId, id);

    if (!transfer) {
      notFound();
    }

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("stockTransfer.detail.title")}
          description={transfer.transferNumber}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/stock-transfers">
                <ArrowLeft className="size-4" />
                {t("stockTransfer.backToList")}
              </Link>
            </Button>
          }
        />

        <StockTransferDetail
          transfer={transfer}
          confirmLabels={getConfirmLabels(t)}
          labels={{
            transferNumber: t("stockTransfer.table.transferNumber"),
            source: t("stockTransfer.form.source"),
            destination: t("stockTransfer.form.destination"),
            notes: t("stockTransfer.form.notes"),
            status: t("stockTransfer.table.status"),
            products: t("stockTransfer.form.sectionProducts"),
            product: t("stockTransfer.form.product"),
            quantity: t("stockTransfer.form.quantity"),
            unit: t("stockTransfer.form.unit"),
            send: t("stockTransfer.detail.send"),
            receive: t("stockTransfer.detail.receive"),
            cancel: t("stockTransfer.detail.cancel"),
            delete: t("stockTransfer.delete.confirm"),
            sendSuccess: t("stockTransfer.detail.sendSuccess"),
            receiveSuccess: t("stockTransfer.detail.receiveSuccess"),
            cancelSuccess: t("stockTransfer.detail.cancelSuccess"),
            deleteSuccess: t("stockTransfer.delete.success"),
            error: t("stockTransfer.errors.loadFailed"),
            statusDraft: t("stockTransfer.filters.statusDraft"),
            statusSent: t("stockTransfer.filters.statusSent"),
            statusReceived: t("stockTransfer.filters.statusReceived"),
            statusCancelled: t("stockTransfer.filters.statusCancelled"),
            sentAt: t("stockTransfer.detail.sentAt"),
            receivedAt: t("stockTransfer.detail.receivedAt"),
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

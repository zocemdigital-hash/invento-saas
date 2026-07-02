import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { PurchaseOrderDetail } from "@/features/purchase-order/purchase-order-detail";
import { EntityActivityTimeline } from "@/features/audit/entity-activity-timeline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator, getConfirmLabels } from "@/lib/i18n/translator";
import { getPurchaseOrderById } from "@/services/purchase-orders.service";
import { getEntityAuditHistory } from "@/services/audit.service";

interface PurchaseOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PurchaseOrderDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;

  try {
    const organizationId = await requireOrganizationId();
    const order = await getPurchaseOrderById(organizationId, id);
    if (!order) return { title: t("purchaseOrder.title") };
    return { title: `${order.orderNumber} · ${t("purchaseOrder.title")}` };
  } catch {
    return { title: t("purchaseOrder.title") };
  }
}

export default async function PurchaseOrderDetailPage({
  params,
}: PurchaseOrderDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;

  try {
    const organizationId = await requireOrganizationId();
    const [order, auditHistory] = await Promise.all([
      getPurchaseOrderById(organizationId, id),
      getEntityAuditHistory(organizationId, "PurchaseOrder", id, 15),
    ]);

    if (!order) {
      notFound();
    }

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={order.orderNumber}
          description={t("purchaseOrder.detail.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/purchase-orders">
                <ArrowLeft className="size-4" />
                {t("purchaseOrder.backToList")}
              </Link>
            </Button>
          }
        />

        <PurchaseOrderDetail
          order={order}
          confirmLabels={getConfirmLabels(t)}
          labels={{
            orderNumber: t("purchaseOrder.detail.orderNumber"),
            supplier: t("purchaseOrder.detail.supplier"),
            warehouse: t("purchaseOrder.detail.warehouse"),
            reference: t("purchaseOrder.detail.reference"),
            expectedDelivery: t("purchaseOrder.detail.expectedDelivery"),
            notes: t("purchaseOrder.detail.notes"),
            status: t("purchaseOrder.detail.status"),
            products: t("purchaseOrder.detail.products"),
            product: t("purchaseOrder.form.product"),
            quantityOrdered: t("purchaseOrder.detail.quantityOrdered"),
            quantityReceived: t("purchaseOrder.detail.quantityReceived"),
            quantityRemaining: t("purchaseOrder.detail.quantityRemaining"),
            unit: t("purchaseOrder.form.unit"),
            purchasePrice: t("purchaseOrder.form.purchasePrice"),
            lineTotal: t("purchaseOrder.form.lineTotal"),
            subtotal: t("purchaseOrder.form.subtotal"),
            vatTotal: t("purchaseOrder.form.vatTotal"),
            discountTotal: t("purchaseOrder.form.discountTotal"),
            grandTotal: t("purchaseOrder.form.grandTotal"),
            statusTimeline: t("purchaseOrder.detail.statusTimeline"),
            timelineDraft: t("purchaseOrder.detail.timelineDraft"),
            timelineSent: t("purchaseOrder.detail.timelineSent"),
            timelinePartial: t("purchaseOrder.detail.timelinePartial"),
            timelineReceived: t("purchaseOrder.detail.timelineReceived"),
            timelineCancelled: t("purchaseOrder.detail.timelineCancelled"),
            send: t("purchaseOrder.detail.send"),
            cancel: t("purchaseOrder.detail.cancel"),
            receive: t("purchaseOrder.detail.receive"),
            delete: t("purchaseOrder.detail.delete"),
            exportPdf: t("purchaseOrder.exportPdf"),
            sendSuccess: t("purchaseOrder.detail.sendSuccess"),
            cancelSuccess: t("purchaseOrder.detail.cancelSuccess"),
            receiveSuccess: t("purchaseOrder.detail.receiveSuccess"),
            deleteSuccess: t("purchaseOrder.detail.deleteSuccess"),
            exportSuccess: t("purchaseOrder.exportSuccess"),
            error: t("purchaseOrder.errors.generic"),
            statusDraft: t("purchaseOrder.filters.statusDraft"),
            statusSent: t("purchaseOrder.filters.statusSent"),
            statusPartiallyReceived: t("purchaseOrder.filters.statusPartiallyReceived"),
            statusReceived: t("purchaseOrder.filters.statusReceived"),
            statusCancelled: t("purchaseOrder.filters.statusCancelled"),
            receiveDialogTitle: t("purchaseOrder.detail.receiveDialogTitle"),
            receiveDialogDescription: t("purchaseOrder.detail.receiveDialogDescription"),
            receiveQuantity: t("purchaseOrder.detail.receiveQuantity"),
            receiveConfirm: t("purchaseOrder.detail.receiveConfirm"),
            receiveCancel: t("common.cancel"),
          }}
        />

        <Card>
          <CardHeader>
            <CardTitle>{t("auditLog.timeline.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <EntityActivityTimeline
              logs={auditHistory}
              labels={{
                title: t("auditLog.timeline.title"),
                empty: t("auditLog.timeline.empty"),
                user: t("auditLog.table.user"),
                module: t("auditLog.table.module"),
                action: t("auditLog.table.action"),
              }}
            />
          </CardContent>
        </Card>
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

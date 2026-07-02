import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { EntityActivityTimeline } from "@/features/audit/entity-activity-timeline";
import { SupplierProfile } from "@/features/suppliers/supplier-profile";
import { OrganizationAccessError, requireOrganizationId } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  getSupplierProducts,
  getSupplierProfile,
} from "@/services/suppliers.service";
import { getSupplierPurchaseOrderStats } from "@/services/purchase-orders.service";
import { getEntityAuditHistory } from "@/services/audit.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SupplierDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SupplierDetailPage({ params }: SupplierDetailPageProps) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const { id } = await params;

  try {
    const organizationId = await requireOrganizationId();
    const [profile, products, purchaseOrderStats, auditHistory] = await Promise.all([
      getSupplierProfile(organizationId, id),
      getSupplierProducts(organizationId, id, 10),
      getSupplierPurchaseOrderStats(organizationId, id),
      getEntityAuditHistory(organizationId, "Supplier", id, 15),
    ]);

    if (!profile) notFound();

    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("suppliers.detail.title")}
          description={profile.companyName}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/suppliers">
                <ArrowLeft className="size-4" />
                {t("suppliers.backToList")}
              </Link>
            </Button>
          }
        />
        <SupplierProfile
          profile={profile}
          products={products}
          purchaseOrderStats={purchaseOrderStats}
          labels={{
            overview: t("suppliers.detail.overview"),
            contact: t("suppliers.detail.contact"),
            products: t("suppliers.detail.products"),
            receipts: t("suppliers.detail.receipts"),
            edit: t("suppliers.edit.title"),
            active: t("suppliers.filters.statusActive"),
            inactive: t("suppliers.filters.statusInactive"),
            totalPurchases: t("suppliers.detail.totalPurchases"),
            lastPurchase: t("suppliers.detail.lastPurchase"),
            inventoryValue: t("suppliers.detail.inventoryValue"),
            productCount: t("suppliers.detail.productCount"),
            receiptCount: t("suppliers.detail.receiptCount"),
            noProducts: t("suppliers.detail.noProducts"),
            noReceipts: t("suppliers.detail.noReceipts"),
            viewProduct: t("suppliers.detail.viewProduct"),
            viewReceipt: t("suppliers.detail.viewReceipt"),
            paymentTerms: t("suppliers.form.paymentTerms"),
            currency: t("suppliers.form.currency"),
            vatNumber: t("suppliers.form.vatNumber"),
            website: t("suppliers.form.website"),
            purchaseOrders: t("suppliers.detail.purchaseOrders"),
            openPurchaseOrders: t("suppliers.detail.openPurchaseOrders"),
            totalPurchaseOrders: t("suppliers.detail.totalPurchaseOrders"),
            totalPurchasedValue: t("suppliers.detail.totalPurchasedValue"),
            lastOrderDate: t("suppliers.detail.lastOrderDate"),
            viewPurchaseOrders: t("suppliers.detail.viewPurchaseOrders"),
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

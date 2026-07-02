import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";
import { notFound } from "next/navigation";

import { DeleteProductDialog } from "@/features/products/delete-product-dialog";
import { AiAskButton } from "@/features/ai-copilot/ai-ask-button";
import { ProductBarcodePanel } from "@/features/products/product-barcode-panel";
import { EntityActivityTimeline } from "@/features/audit/entity-activity-timeline";
import { ProductInventoryHistory } from "@/features/goods-issue/product-inventory-history";
import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { formatCurrency } from "@/lib/i18n/format";
import { createTranslator } from "@/lib/i18n/translator";
import { getProductById } from "@/services/products.service";
import {
  getProductInventoryHistory,
  getProductMovementSummary,
} from "@/services/product-history.service";
import { getProductPurchaseInfo } from "@/services/purchase-orders.service";
import { getEntityAuditHistory } from "@/services/audit.service";

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

function formatProductCurrency(value: number, locale: Awaited<ReturnType<typeof getLocale>>) {
  return formatCurrency(value, locale);
}

export async function generateMetadata({ params }: ProductDetailPageProps) {
  const { id } = await params;
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const product = await getProductById(organizationId, id);
    return {
      title: product?.name ?? t("products.detail.title"),
    };
  } catch {
    return { title: t("products.detail.title") };
  }
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { id } = await params;
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const product = await getProductById(organizationId, id);

    if (!product) {
      notFound();
    }

    const [history, summary, purchaseInfo, auditHistory] = await Promise.all([
      getProductInventoryHistory(organizationId, id),
      getProductMovementSummary(organizationId, id),
      getProductPurchaseInfo(organizationId, id),
      getEntityAuditHistory(organizationId, "Product", id, 15),
    ]);

    const isLowStock = product.currentStock <= product.minimumStock;

    const deleteLabels = {
      title: t("products.delete.title"),
      description: t("products.delete.description"),
      confirm: t("products.delete.confirm"),
      cancel: t("products.delete.cancel"),
      success: t("products.delete.success"),
      error: t("products.delete.error"),
    };

    const details = [
      { label: t("products.form.sku"), value: product.sku ?? t("products.table.noSku") },
      { label: t("products.form.barcode"), value: product.barcode ?? "—" },
      { label: t("products.form.category"), value: product.category.name },
      {
        label: t("products.form.supplier"),
        value: product.supplier?.companyName ?? t("products.form.supplierNone"),
      },
      { label: t("products.form.location"), value: product.location.name },
      { label: t("products.form.unit"), value: product.unit },
      {
        label: t("products.form.purchasePrice"),
        value: formatProductCurrency(product.purchasePrice, locale),
      },
      {
        label: t("products.form.sellingPrice"),
        value: formatProductCurrency(product.sellingPrice, locale),
      },
      {
        label: t("products.form.minimumStock"),
        value: `${product.minimumStock} ${product.unit}`,
      },
      {
        label: t("products.form.currentStock"),
        value: `${product.currentStock} ${product.unit}`,
      },
      {
        label: t("products.detail.lastPurchasePrice"),
        value:
          purchaseInfo.lastPurchasePrice != null
            ? formatProductCurrency(purchaseInfo.lastPurchasePrice, locale)
            : "—",
      },
      {
        label: t("products.detail.lastSupplier"),
        value: purchaseInfo.lastSupplierName ?? "—",
      },
      {
        label: t("products.detail.lastPurchaseDate"),
        value: purchaseInfo.lastPurchaseDate ?? "—",
      },
    ];

    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Button variant="ghost" size="sm" asChild className="w-fit">
          <Link href="/dashboard/products">
            <ArrowLeft className="size-4" />
            {t("products.backToList")}
          </Link>
        </Button>

        <PageHeader
          title={product.name}
          description={t("products.detail.description")}
          actions={
            <div className="flex items-center gap-2">
              <AiAskButton
                queryId="consumptionRate"
                label={t("aiCopilot.askAboutProduct")}
              />
              <Button variant="outline" size="sm" asChild>
                <Link href={`/dashboard/products/${product.id}/edit`}>
                  <Pencil className="size-4" />
                  {t("products.editProduct")}
                </Link>
              </Button>
              <DeleteProductDialog
                productId={product.id}
                productName={product.name}
                labels={deleteLabels}
                redirectOnSuccess
                showLabel
              />
            </div>
          }
        />

        {isLowStock ? (
          <Badge variant="warning">{t("products.table.lowStock")}</Badge>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>{t("products.detail.overview")}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              {details.map((item) => (
                <div key={item.label} className="space-y-1">
                  <dt className="text-sm text-muted-foreground">{item.label}</dt>
                  <dd className="font-medium">{item.value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <ProductBarcodePanel
          productId={product.id}
          productName={product.name}
          sku={product.sku}
          barcode={product.barcode}
          sellingPrice={product.sellingPrice}
          labels={{
            title: t("barcode.panel.title"),
            format: t("barcode.panel.format"),
            generate: t("barcode.panel.generate"),
            preview: t("barcode.panel.preview"),
            download: t("barcode.panel.download"),
            printLabels: t("barcode.panel.printLabels"),
            labelSize: t("barcode.panel.labelSize"),
            a4: t("barcode.panel.a4"),
            thermal: t("barcode.panel.thermal"),
            showName: t("barcode.panel.showName"),
            showSku: t("barcode.panel.showSku"),
            showBarcode: t("barcode.panel.showBarcode"),
            showPrice: t("barcode.panel.showPrice"),
            saveBarcode: t("barcode.panel.saveBarcode"),
            saved: t("barcode.panel.saved"),
            error: t("barcode.panel.error"),
            formats: {
              EAN13: t("barcode.panel.formats.EAN13"),
              CODE128: t("barcode.panel.formats.CODE128"),
              QRCODE: t("barcode.panel.formats.QRCODE"),
            },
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

        <Card>
          <CardHeader>
            <CardTitle>{t("goodsIssue.history.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductInventoryHistory
              history={history}
              summary={summary}
              unit={product.unit}
              labels={{
                title: t("goodsIssue.history.title"),
                date: t("goodsIssue.history.date"),
                type: t("goodsIssue.history.type"),
                reference: t("goodsIssue.history.reference"),
                quantity: t("goodsIssue.history.quantity"),
                balance: t("goodsIssue.history.balance"),
                receipts: t("goodsIssue.history.receipts"),
                issues: t("goodsIssue.history.issues"),
                currentStock: t("goodsIssue.history.currentStock"),
                typeReceipt: t("goodsIssue.history.typeReceipt"),
                typeIssue: t("goodsIssue.history.typeIssue"),
                typeAdjustment: t("goodsIssue.history.typeAdjustment"),
                directionIn: t("goodsIssue.history.directionIn"),
                directionOut: t("goodsIssue.history.directionOut"),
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

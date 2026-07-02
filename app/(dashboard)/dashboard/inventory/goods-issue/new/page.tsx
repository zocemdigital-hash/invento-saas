import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { GoodsIssueForm } from "@/features/goods-issue/goods-issue-form";
import { getBarcodeSearchLabels } from "@/lib/barcode/labels";
import { getOrgDepartmentContext } from "@/lib/business-profile/server-context";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getGoodsIssueFormOptions } from "@/services/goods-issues.service";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("goodsIssue.create.title") };
}

export default async function NewGoodsIssuePage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const barcodeLabels = getBarcodeSearchLabels(t);

  try {
    const organizationId = await requireOrganizationId();
    const { availableDepartments, departmentLabels: depts } =
      await getOrgDepartmentContext(organizationId, t);
    const { products, allowNegativeStock } =
      await getGoodsIssueFormOptions(organizationId);

    if (products.length === 0) {
      return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <PageHeader
            title={t("goodsIssue.create.title")}
            description={t("goodsIssue.create.missingProducts")}
            actions={
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/goods-issue">
                  <ArrowLeft className="size-4" />
                  {t("goodsIssue.backToList")}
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
          title={t("goodsIssue.create.title")}
          description={t("goodsIssue.create.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/inventory/goods-issue">
                <ArrowLeft className="size-4" />
                {t("goodsIssue.backToList")}
              </Link>
            </Button>
          }
        />

        <GoodsIssueForm
          products={products}
          allowNegativeStock={allowNegativeStock}
          availableDepartments={availableDepartments}
          labels={{
            sectionHeader: t("goodsIssue.form.sectionHeader"),
            sectionProducts: t("goodsIssue.form.sectionProducts"),
            sectionTotals: t("goodsIssue.form.sectionTotals"),
            issueNumber: t("goodsIssue.form.issueNumber"),
            issueNumberAuto: t("goodsIssue.form.issueNumberAuto"),
            department: t("goodsIssue.form.department"),
            employee: t("goodsIssue.form.employee"),
            issueDate: t("goodsIssue.form.issueDate"),
            notes: t("goodsIssue.form.notes"),
            product: t("goodsIssue.form.product"),
            quantity: t("goodsIssue.form.quantity"),
            currentStock: t("goodsIssue.form.currentStock"),
            unit: t("goodsIssue.form.unit"),
            costPrice: t("goodsIssue.form.costPrice"),
            total: t("goodsIssue.form.total"),
            addProduct: t("goodsIssue.form.addProduct"),
            removeRow: t("goodsIssue.form.removeRow"),
            grandTotal: t("goodsIssue.form.grandTotal"),
            saveDraft: t("goodsIssue.form.saveDraft"),
            complete: t("goodsIssue.form.complete"),
            cancel: t("common.cancel"),
            successCreate: t("goodsIssue.form.successCreate"),
            successDraft: t("goodsIssue.form.successDraft"),
            errorGeneric: t("goodsIssue.errors.createFailed"),
            exceedsStock: t("goodsIssue.validation.quantityExceedsStock"),
            lowStock: t("goodsIssue.form.lowStockWarning"),
            belowMinimum: t("goodsIssue.form.belowMinimumWarning"),
            keyboardHint: t("goodsIssue.form.keyboardHint"),
            departments: depts,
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

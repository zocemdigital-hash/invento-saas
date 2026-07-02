import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProductForm } from "@/features/products/product-form";
import {
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getProductValidationMessages } from "@/lib/products/messages";
import {
  getProductById,
  getProductFormOptions,
} from "@/services/products.service";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: EditProductPageProps) {
  const { id } = await params;
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const product = await getProductById(organizationId, id);
    return {
      title: product
        ? t("products.edit.titleWithName").replace("{name}", product.name)
        : t("products.edit.title"),
    };
  } catch {
    return { title: t("products.edit.title") };
  }
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const organizationId = await requireOrganizationId();
    const [product, options] = await Promise.all([
      getProductById(organizationId, id),
      getProductFormOptions(organizationId),
    ]);

    if (!product) {
      notFound();
    }

    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Button variant="ghost" size="sm" asChild className="w-fit">
          <Link href={`/dashboard/products/${product.id}`}>
            <ArrowLeft className="size-4" />
            {t("products.backToDetail")}
          </Link>
        </Button>

        <PageHeader
          title={t("products.edit.title")}
          description={t("products.edit.description")}
        />

        <Card>
          <CardContent className="pt-6">
            <ProductForm
              mode="edit"
              product={product}
              categories={options.categories}
              suppliers={options.suppliers}
              locations={options.locations}
              validationMessages={getProductValidationMessages(t)}
              labels={{
                name: t("products.form.name"),
                sku: t("products.form.sku"),
                barcode: t("products.form.barcode"),
                category: t("products.form.category"),
                supplier: t("products.form.supplier"),
                supplierNone: t("products.form.supplierNone"),
                location: t("products.form.location"),
                unit: t("products.form.unit"),
                purchasePrice: t("products.form.purchasePrice"),
                sellingPrice: t("products.form.sellingPrice"),
                minimumStock: t("products.form.minimumStock"),
                reorderQuantity: t("products.form.reorderQuantity"),
                preferredSupplier: t("products.form.preferredSupplier"),
                currentStock: t("products.form.currentStock"),
                submitCreate: t("products.form.submitCreate"),
                submitUpdate: t("products.form.submitUpdate"),
                cancel: t("products.form.cancel"),
                sectionBasic: t("products.form.sectionBasic"),
                sectionPricing: t("products.form.sectionPricing"),
                sectionStock: t("products.form.sectionStock"),
                selectPlaceholder: t("products.form.selectPlaceholder"),
                successCreate: t("products.form.successCreate"),
                successUpdate: t("products.form.successUpdate"),
                errorGeneric: t("products.form.errorGeneric"),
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

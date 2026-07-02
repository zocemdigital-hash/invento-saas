import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { OrganizationAccessDenied } from "@/components/organization-access-denied";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { SupplierForm } from "@/features/suppliers/supplier-form";
import { OrganizationAccessError, requireOrganizationId } from "@/lib/auth/session";
import { getSupplierValidationMessages } from "@/lib/suppliers/messages";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("suppliers.create.title") };
}

export default async function NewSupplierPage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    await requireOrganizationId();

    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={t("suppliers.create.title")}
          description={t("suppliers.create.description")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/suppliers">
                <ArrowLeft className="size-4" />
                {t("suppliers.backToList")}
              </Link>
            </Button>
          }
        />
        <SupplierForm
          mode="create"
          labels={{
            sectionBasic: t("suppliers.form.sectionBasic"),
            sectionContact: t("suppliers.form.sectionContact"),
            sectionAddress: t("suppliers.form.sectionAddress"),
            sectionCommercial: t("suppliers.form.sectionCommercial"),
            companyName: t("suppliers.form.companyName"),
            logo: t("suppliers.form.logo"),
            logoHint: t("suppliers.form.logoHint"),
            contactName: t("suppliers.form.contactName"),
            email: t("suppliers.form.email"),
            phone: t("suppliers.form.phone"),
            mobile: t("suppliers.form.mobile"),
            website: t("suppliers.form.website"),
            vatNumber: t("suppliers.form.vatNumber"),
            address: t("suppliers.form.address"),
            city: t("suppliers.form.city"),
            postalCode: t("suppliers.form.postalCode"),
            country: t("suppliers.form.country"),
            paymentTerms: t("suppliers.form.paymentTerms"),
            currency: t("suppliers.form.currency"),
            notes: t("suppliers.form.notes"),
            isActive: t("suppliers.form.isActive"),
            submitCreate: t("suppliers.form.submitCreate"),
            submitUpdate: t("suppliers.form.submitUpdate"),
            cancel: t("common.cancel"),
            successCreate: t("suppliers.form.successCreate"),
            successUpdate: t("suppliers.form.successUpdate"),
            errorGeneric: t("suppliers.errors.createFailed"),
          }}
          validationMessages={getSupplierValidationMessages(t)}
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

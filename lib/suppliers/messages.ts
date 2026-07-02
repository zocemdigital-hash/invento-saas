import type { SupplierValidationMessages } from "@/lib/validations/supplier";

type Translator = (key: string, params?: Record<string, string | number>) => string;

export function getSupplierValidationMessages(
  t: Translator,
): SupplierValidationMessages {
  return {
    companyNameRequired: t("suppliers.validation.companyNameRequired"),
    companyNameMax: t("suppliers.validation.companyNameMax"),
    emailInvalid: t("suppliers.validation.emailInvalid"),
    websiteInvalid: t("suppliers.validation.websiteInvalid"),
    currencyRequired: t("suppliers.validation.currencyRequired"),
    currencyMax: t("suppliers.validation.currencyMax"),
  };
}

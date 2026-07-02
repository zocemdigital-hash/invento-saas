import type { Translator } from "@/lib/i18n/translator";
import type { ProductValidationMessages } from "@/lib/validations/product";

export function getProductValidationMessages(
  t: Translator,
): ProductValidationMessages {
  return {
    nameRequired: t("products.validation.nameRequired"),
    nameMax: t("products.validation.nameMax"),
    skuMax: t("products.validation.skuMax"),
    barcodeMax: t("products.validation.barcodeMax"),
    unitRequired: t("products.validation.unitRequired"),
    unitMax: t("products.validation.unitMax"),
    priceInvalid: t("products.validation.priceInvalid"),
    priceNegative: t("products.validation.priceNegative"),
    stockInvalid: t("products.validation.stockInvalid"),
    stockNegative: t("products.validation.stockNegative"),
    supplierRequired: t("products.validation.supplierRequired"),
  };
}

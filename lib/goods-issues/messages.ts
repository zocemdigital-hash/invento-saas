import type { createTranslator } from "@/lib/i18n/translator";
import type { GoodsIssueValidationMessages } from "@/lib/validations/goods-issue";

export function getGoodsIssueValidationMessages(
  t: ReturnType<typeof createTranslator>,
): GoodsIssueValidationMessages {
  return {
    departmentRequired: t("goodsIssue.validation.departmentRequired"),
    employeeRequired: t("goodsIssue.validation.employeeRequired"),
    employeeMax: t("goodsIssue.validation.employeeMax"),
    issueDateRequired: t("goodsIssue.validation.issueDateRequired"),
    issueDateInvalid: t("goodsIssue.validation.issueDateInvalid"),
    itemsRequired: t("goodsIssue.validation.itemsRequired"),
    productRequired: t("goodsIssue.validation.productRequired"),
    quantityInvalid: t("goodsIssue.validation.quantityInvalid"),
    quantityPositive: t("goodsIssue.validation.quantityPositive"),
    quantityExceedsStock: t("goodsIssue.validation.quantityExceedsStock"),
    costPriceInvalid: t("goodsIssue.validation.costPriceInvalid"),
    costPriceNegative: t("goodsIssue.validation.costPriceNegative"),
    unitRequired: t("goodsIssue.validation.unitRequired"),
  };
}

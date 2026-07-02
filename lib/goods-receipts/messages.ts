import type { GoodsReceiptValidationMessages } from "@/lib/validations/goods-receipt";

type Translator = (key: string, params?: Record<string, string | number>) => string;

export function getGoodsReceiptValidationMessages(
  t: Translator,
): GoodsReceiptValidationMessages {
  return {
    locationRequired: t("goodsReceipt.validation.locationRequired"),
    itemsRequired: t("goodsReceipt.validation.itemsRequired"),
    productRequired: t("goodsReceipt.validation.productRequired"),
    quantityInvalid: t("goodsReceipt.validation.quantityInvalid"),
    quantityPositive: t("goodsReceipt.validation.quantityPositive"),
    priceInvalid: t("goodsReceipt.validation.priceInvalid"),
    priceNegative: t("goodsReceipt.validation.priceNegative"),
    unitRequired: t("goodsReceipt.validation.unitRequired"),
    vatInvalid: t("goodsReceipt.validation.vatInvalid"),
    discountInvalid: t("goodsReceipt.validation.discountInvalid"),
  };
}

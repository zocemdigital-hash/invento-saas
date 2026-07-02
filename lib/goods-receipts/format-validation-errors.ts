type Translator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

const FIELD_LABEL_KEYS: Record<string, string> = {
  locationId: "goodsReceipt.validation.locationRequired",
  supplierId: "goodsReceipt.import.errors.supplierRequired",
  invoiceNumber: "goodsReceipt.import.errors.invoiceNumberRequired",
  invoiceDate: "goodsReceipt.import.errors.invoiceDateRequired",
  deliveryDate: "goodsReceipt.import.errors.deliveryDateRequired",
  items: "goodsReceipt.validation.itemsRequired",
  productId: "goodsReceipt.validation.productRequired",
  quantity: "goodsReceipt.validation.quantityInvalid",
  purchasePrice: "goodsReceipt.validation.priceInvalid",
  unit: "goodsReceipt.validation.unitRequired",
  vatRate: "goodsReceipt.validation.vatInvalid",
  discount: "goodsReceipt.validation.discountInvalid",
};

function labelForField(field: string, t: Translator): string {
  const itemsMatch = field.match(/^items\.(\d+)\.(\w+)$/);
  if (itemsMatch) {
    const row = Number(itemsMatch[1]) + 1;
    const prop = itemsMatch[2]!;
    const propKey = FIELD_LABEL_KEYS[prop];
    const propLabel = propKey ? t(propKey) : prop;
    return t("goodsReceipt.import.errors.rowField", { row, field: propLabel });
  }

  const key = FIELD_LABEL_KEYS[field];
  return key ? t(key) : field;
}

export function formatGoodsReceiptValidationErrors(
  fieldErrors: Record<string, string>,
  t: Translator,
): string[] {
  return Object.entries(fieldErrors).map(([field, message]) => {
    const label = labelForField(field, t);
    if (label === message || field === label) {
      return message;
    }
    return `${label}: ${message}`;
  });
}

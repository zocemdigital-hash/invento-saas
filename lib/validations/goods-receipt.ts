import { z } from "zod";

import { cuidSchema } from "@/lib/validations/database";

export interface GoodsReceiptValidationMessages {
  locationRequired: string;
  itemsRequired: string;
  productRequired: string;
  quantityInvalid: string;
  quantityPositive: string;
  priceInvalid: string;
  priceNegative: string;
  unitRequired: string;
  vatInvalid: string;
  discountInvalid: string;
}

/** CUID for existing products, or temp keys used during Excel/AI import. */
const receiptProductIdSchema = (messages: GoodsReceiptValidationMessages) =>
  z.union([
    cuidSchema,
    z
      .string()
      .min(1, messages.productRequired)
      .regex(/^(excel|new)-.+/, messages.productRequired),
  ]);

const receiptItemSchema = (messages: GoodsReceiptValidationMessages) =>
  z.object({
    productId: receiptProductIdSchema(messages),
    quantity: z.coerce
      .number({ invalid_type_error: messages.quantityInvalid })
      .positive(messages.quantityPositive),
    unit: z.string().trim().min(1, messages.unitRequired).max(50),
    purchasePrice: z.coerce
      .number({ invalid_type_error: messages.priceInvalid })
      .nonnegative(messages.priceNegative),
    vatRate: z.coerce
      .number({ invalid_type_error: messages.vatInvalid })
      .min(0)
      .max(100),
    discount: z.coerce
      .number({ invalid_type_error: messages.discountInvalid })
      .nonnegative(),
  });

export function buildGoodsReceiptFormSchema(
  messages: GoodsReceiptValidationMessages,
) {
  return z.object({
    supplierId: z.string().cuid().optional().or(z.literal("")),
    invoiceNumber: z.string().trim().max(100).optional(),
    invoiceDate: z.string().optional(),
    deliveryDate: z.string().optional(),
    locationId: cuidSchema,
    notes: z.string().trim().max(2000).optional(),
    status: z.enum(["DRAFT", "COMPLETED"]),
    items: z.array(receiptItemSchema(messages)).min(1, messages.itemsRequired),
  });
}

export type GoodsReceiptFormInput = z.infer<
  ReturnType<typeof buildGoodsReceiptFormSchema>
>;

export function normalizeGoodsReceiptFormValues(
  values: GoodsReceiptFormInput,
): GoodsReceiptFormInput {
  return {
    ...values,
    supplierId:
      values.supplierId && values.supplierId !== ""
        ? values.supplierId
        : undefined,
    invoiceNumber: values.invoiceNumber?.trim() || undefined,
    invoiceDate: values.invoiceDate?.trim() || undefined,
    deliveryDate: values.deliveryDate?.trim() || undefined,
    notes: values.notes?.trim() || undefined,
  };
}

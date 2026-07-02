import { z } from "zod";

import { cuidSchema } from "@/lib/validations/database";

export interface ProductValidationMessages {
  nameRequired: string;
  nameMax: string;
  skuMax: string;
  barcodeMax: string;
  unitRequired: string;
  unitMax: string;
  priceInvalid: string;
  priceNegative: string;
  stockInvalid: string;
  stockNegative: string;
  supplierRequired: string;
}

export function buildProductFormSchema(messages: ProductValidationMessages) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, messages.nameRequired)
      .max(255, messages.nameMax),
    sku: z.string().trim().max(100, messages.skuMax).optional(),
    barcode: z.string().trim().max(100, messages.barcodeMax).optional(),
    categoryId: cuidSchema,
    supplierId: cuidSchema,
    locationId: cuidSchema,
    unit: z
      .string()
      .trim()
      .min(1, messages.unitRequired)
      .max(50, messages.unitMax),
    purchasePrice: z.coerce
      .number({ invalid_type_error: messages.priceInvalid })
      .nonnegative(messages.priceNegative),
    sellingPrice: z.coerce
      .number({ invalid_type_error: messages.priceInvalid })
      .nonnegative(messages.priceNegative),
    minimumStock: z.coerce
      .number({ invalid_type_error: messages.stockInvalid })
      .nonnegative(messages.stockNegative),
    reorderQuantity: z.coerce
      .number({ invalid_type_error: messages.stockInvalid })
      .nonnegative(messages.stockNegative),
    preferredSupplierId: z.string().optional(),
    currentStock: z.coerce
      .number({ invalid_type_error: messages.stockInvalid })
      .nonnegative(messages.stockNegative),
  });
}

export type ProductFormValues = z.infer<
  ReturnType<typeof buildProductFormSchema>
>;

export function normalizeProductFormValues(
  values: ProductFormValues,
): ProductFormValues {
  return {
    ...values,
    sku: values.sku?.trim() || undefined,
    barcode: values.barcode?.trim() || undefined,
    supplierId: values.supplierId,
  };
}

export function formatZodErrors(
  error: z.ZodError,
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const field = issue.path.join(".") || "_form";
    if (!fieldErrors[field]) {
      fieldErrors[field] = [];
    }
    fieldErrors[field].push(issue.message);
  }

  return fieldErrors;
}

export function flattenZodErrors(
  error: z.ZodError,
): Record<string, string> {
  const formatted = formatZodErrors(error);
  return Object.fromEntries(
    Object.entries(formatted).map(([key, messages]) => [key, messages[0]]),
  );
}

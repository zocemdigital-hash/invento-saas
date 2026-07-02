import { z } from "zod";

import { cuidSchema } from "@/lib/validations/database";
import { GOODS_ISSUE_DEPARTMENTS } from "@/types/goods-issues";

export interface GoodsIssueValidationMessages {
  departmentRequired: string;
  employeeRequired: string;
  employeeMax: string;
  issueDateRequired: string;
  issueDateInvalid: string;
  itemsRequired: string;
  productRequired: string;
  quantityInvalid: string;
  quantityPositive: string;
  quantityExceedsStock: string;
  costPriceInvalid: string;
  costPriceNegative: string;
  unitRequired: string;
}

const issueItemSchema = (messages: GoodsIssueValidationMessages) =>
  z.object({
    productId: cuidSchema,
    quantity: z.coerce
      .number({ invalid_type_error: messages.quantityInvalid })
      .positive(messages.quantityPositive),
    unit: z.string().trim().min(1, messages.unitRequired),
    costPrice: z.coerce
      .number({ invalid_type_error: messages.costPriceInvalid })
      .nonnegative(messages.costPriceNegative),
  });

export function buildGoodsIssueFormSchema(
  messages: GoodsIssueValidationMessages,
) {
  return z.object({
    department: z.enum(
      GOODS_ISSUE_DEPARTMENTS as [string, ...string[]],
      { required_error: messages.departmentRequired },
    ),
    employeeName: z
      .string()
      .trim()
      .min(1, messages.employeeRequired)
      .max(255, messages.employeeMax),
    issueDate: z.string().trim().min(1, messages.issueDateRequired),
    notes: z.string().trim().max(2000).optional(),
    items: z
      .array(issueItemSchema(messages))
      .min(1, messages.itemsRequired),
    status: z.enum(["DRAFT", "COMPLETED"]),
  });
}

export type GoodsIssueFormValues = z.infer<
  ReturnType<typeof buildGoodsIssueFormSchema>
>;

export function normalizeGoodsIssueFormValues(
  values: GoodsIssueFormValues,
): GoodsIssueFormValues {
  return {
    ...values,
    notes: values.notes?.trim() || undefined,
    employeeName: values.employeeName.trim(),
  };
}

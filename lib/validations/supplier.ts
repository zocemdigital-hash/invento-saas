import { z } from "zod";

export interface SupplierValidationMessages {
  companyNameRequired: string;
  companyNameMax: string;
  emailInvalid: string;
  websiteInvalid: string;
  currencyRequired: string;
  currencyMax: string;
}

export function buildSupplierFormSchema(messages: SupplierValidationMessages) {
  return z.object({
    companyName: z
      .string()
      .trim()
      .min(1, messages.companyNameRequired)
      .max(255, messages.companyNameMax),
    contactName: z.string().trim().max(255).optional(),
    email: z
      .string()
      .trim()
      .email(messages.emailInvalid)
      .max(255)
      .optional()
      .or(z.literal("")),
    phone: z.string().trim().max(50).optional(),
    mobile: z.string().trim().max(50).optional(),
    website: z
      .string()
      .trim()
      .url(messages.websiteInvalid)
      .max(500)
      .optional()
      .or(z.literal("")),
    vatNumber: z.string().trim().max(50).optional(),
    address: z.string().trim().max(500).optional(),
    city: z.string().trim().max(100).optional(),
    postalCode: z.string().trim().max(20).optional(),
    country: z.string().trim().max(100).optional(),
    paymentTerms: z.string().trim().max(255).optional(),
    currency: z
      .string()
      .trim()
      .min(1, messages.currencyRequired)
      .max(3, messages.currencyMax),
    notes: z.string().trim().max(2000).optional(),
    isActive: z.boolean(),
    logoUrl: z.string().max(1000).optional().nullable(),
    logoThumbnailUrl: z.string().max(1000).optional().nullable(),
  });
}

export type SupplierFormValues = z.infer<
  ReturnType<typeof buildSupplierFormSchema>
>;

export function normalizeSupplierFormValues(
  values: SupplierFormValues,
): SupplierFormValues {
  return {
    ...values,
    contactName: values.contactName?.trim() || undefined,
    email: values.email?.trim() || undefined,
    phone: values.phone?.trim() || undefined,
    mobile: values.mobile?.trim() || undefined,
    website: values.website?.trim() || undefined,
    vatNumber: values.vatNumber?.trim() || undefined,
    address: values.address?.trim() || undefined,
    city: values.city?.trim() || undefined,
    postalCode: values.postalCode?.trim() || undefined,
    country: values.country?.trim() || undefined,
    paymentTerms: values.paymentTerms?.trim() || undefined,
    notes: values.notes?.trim() || undefined,
    currency: values.currency?.trim().toUpperCase() || "EUR",
  };
}

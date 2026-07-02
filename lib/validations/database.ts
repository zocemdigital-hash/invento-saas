import {
  OrganizationType,
  TransactionType,
  UserRole,
} from "@prisma/client";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Shared field validators
// ---------------------------------------------------------------------------

export const cuidSchema = z.string().cuid();

export const clerkUserIdSchema = z
  .string()
  .min(1, "User ID is required")
  .max(255);

export const emailSchema = z
  .string()
  .email("Invalid email address")
  .max(255)
  .optional()
  .or(z.literal(""));

export const phoneSchema = z
  .string()
  .max(50)
  .regex(/^[+\d\s()-]*$/, "Invalid phone number format")
  .optional()
  .or(z.literal(""));

export const positiveDecimalSchema = z
  .number()
  .nonnegative("Value must be zero or greater");

export const stockQuantitySchema = z
  .number()
  .nonnegative("Quantity must be zero or greater");

export const nonZeroQuantitySchema = z
  .number()
  .positive("Quantity must be greater than zero");

// ---------------------------------------------------------------------------
// Enum schemas (mirror Prisma enums)
// ---------------------------------------------------------------------------

export const organizationTypeSchema = z.nativeEnum(OrganizationType);

export const userRoleSchema = z.nativeEnum(UserRole);

export const transactionTypeSchema = z.nativeEnum(TransactionType);

// ---------------------------------------------------------------------------
// Model input schemas
// ---------------------------------------------------------------------------

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  type: organizationTypeSchema,
  address: z.string().trim().max(500).optional(),
  phone: phoneSchema,
  email: emailSchema,
});

export const createUserProfileSchema = z.object({
  userId: clerkUserIdSchema,
  organizationId: cuidSchema,
  role: userRoleSchema,
});

export const createCategorySchema = z.object({
  organizationId: cuidSchema,
  name: z.string().trim().min(1, "Name is required").max(255),
  description: z.string().trim().max(1000).optional(),
});

export const createSupplierSchema = z.object({
  organizationId: cuidSchema,
  companyName: z.string().trim().min(1, "Company name is required").max(255),
  contactName: z.string().trim().max(255).optional(),
  phone: phoneSchema,
  email: emailSchema,
});

export const createStorageLocationSchema = z.object({
  organizationId: cuidSchema,
  name: z.string().trim().min(1, "Name is required").max(255),
  description: z.string().trim().max(1000).optional(),
});

export const createProductSchema = z.object({
  organizationId: cuidSchema,
  categoryId: cuidSchema,
  supplierId: cuidSchema.optional(),
  locationId: cuidSchema,
  name: z.string().trim().min(1, "Name is required").max(255),
  sku: z.string().trim().max(100).optional(),
  barcode: z.string().trim().max(100).optional(),
  unit: z.string().trim().min(1, "Unit is required").max(50),
  purchasePrice: positiveDecimalSchema,
  sellingPrice: positiveDecimalSchema,
  minimumStock: stockQuantitySchema.default(0),
  currentStock: stockQuantitySchema.default(0),
});

export const createInventoryTransactionSchema = z.object({
  productId: cuidSchema,
  userId: clerkUserIdSchema,
  quantity: nonZeroQuantitySchema,
  type: transactionTypeSchema,
  note: z.string().trim().max(1000).optional(),
});

// ---------------------------------------------------------------------------
// Inferred types
// ---------------------------------------------------------------------------

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type CreateUserProfileInput = z.infer<typeof createUserProfileSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type CreateStorageLocationInput = z.infer<
  typeof createStorageLocationSchema
>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type CreateInventoryTransactionInput = z.infer<
  typeof createInventoryTransactionSchema
>;

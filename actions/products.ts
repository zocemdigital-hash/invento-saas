"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { auditProduct, logAudit } from "@/lib/audit/log";
import { getAuditUserContext } from "@/lib/audit/user-context";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { prisma } from "@/lib/prisma";
import {
  buildProductFormSchema,
  flattenZodErrors,
  normalizeProductFormValues,
  type ProductFormValues,
} from "@/lib/validations/product";
import { getProductValidationMessages } from "@/lib/products/messages";
import {
  getProductById,
  getProductFormOptions,
  getProducts,
  parseProductsSearchParams,
  verifyOrganizationRelations,
  type PaginatedProducts,
} from "@/services/products.service";
import { syncProductWarehouseSetting } from "@/services/low-stock-alerts.service";
import type { SerializedProduct } from "@/types/products";
import type { ActionResult } from "@/types/action-result";

async function getTranslator() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  return createTranslator(dictionary);
}

function handleActionError(error: unknown, fallback: string): ActionResult {
  if (error instanceof AuthError) {
    return { success: false, error: "Unauthorized" };
  }
  if (error instanceof OrganizationAccessError) {
    return { success: false, error: fallback };
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    const target = error.meta?.target;
    if (Array.isArray(target) && target.includes("sku")) {
      return {
        success: false,
        error: "SKU conflict",
        fieldErrors: { sku: "SKU conflict" },
      };
    }
    if (Array.isArray(target) && target.includes("barcode")) {
      return {
        success: false,
        error: "Barcode conflict",
        fieldErrors: { barcode: "Barcode conflict" },
      };
    }
  }
  console.error(error);
  return { success: false, error: fallback };
}

export async function fetchProductsAction(searchParams: {
  page?: string;
  q?: string;
  category?: string;
  supplier?: string;
  sort?: string;
  order?: string;
}): Promise<ActionResult<PaginatedProducts>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const parsed = parseProductsSearchParams(searchParams);
    const data = await getProducts({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    const result = handleActionError(error, t("products.errors.loadFailed"));
    return result as ActionResult<PaginatedProducts>;
  }
}

export async function fetchProductAction(
  productId: string,
): Promise<ActionResult<SerializedProduct>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const product = await getProductById(organizationId, productId);

    if (!product) {
      return { success: false, error: t("products.errors.notFound") };
    }

    return { success: true, data: product };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("products.errors.loadFailed"),
    ) as ActionResult<SerializedProduct>;
  }
}

export async function fetchProductFormOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const options = await getProductFormOptions(organizationId);
    return { success: true as const, data: options };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("products.errors.loadFailed"));
  }
}

export async function createProductAction(
  values: ProductFormValues,
): Promise<ActionResult<{ id: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const schema = buildProductFormSchema(getProductValidationMessages(t));
    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      return {
        success: false,
        error: t("products.errors.validationFailed"),
        fieldErrors: flattenZodErrors(parsed.error),
      };
    }

    const data = normalizeProductFormValues(parsed.data);
    const relationsValid = await verifyOrganizationRelations(organizationId, {
      categoryId: data.categoryId,
      supplierId: data.supplierId,
      locationId: data.locationId,
    });

    if (!relationsValid) {
      return { success: false, error: t("products.errors.invalidRelations") };
    }

    const user = await getAuditUserContext();

    const product = await prisma.product.create({
      data: {
        organizationId,
        categoryId: data.categoryId,
        supplierId: data.supplierId,
        locationId: data.locationId,
        name: data.name,
        sku: data.sku ?? null,
        barcode: data.barcode ?? null,
        unit: data.unit,
        purchasePrice: data.purchasePrice,
        sellingPrice: data.sellingPrice,
        minimumStock: data.minimumStock,
        reorderQuantity: data.reorderQuantity,
        preferredSupplierId: data.preferredSupplierId || null,
        currentStock: data.currentStock,
      },
    });

    await syncProductWarehouseSetting(organizationId, product.id, data.locationId, {
      minimumStock: data.minimumStock,
      reorderQuantity: data.reorderQuantity,
      preferredSupplierId: data.preferredSupplierId || null,
    });

    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditProduct("CREATE", product.id, product.name, null, {
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
      }),
    );

    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/inventory/low-stock");
    return { success: true, data: { id: product.id } };
  } catch (error) {
    const t = await getTranslator();
    const result = handleActionError(error, t("products.errors.createFailed"));

    if (!result.success) {
      if (result.fieldErrors?.sku) {
        result.fieldErrors.sku = t("products.validation.skuUnique");
        result.error = t("products.validation.skuUnique");
      }
      if (result.fieldErrors?.barcode) {
        result.fieldErrors.barcode = t("products.validation.barcodeUnique");
        result.error = t("products.validation.barcodeUnique");
      }
    }

    return result as ActionResult<{ id: string }>;
  }
}

export async function updateProductAction(
  productId: string,
  values: ProductFormValues,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const schema = buildProductFormSchema(getProductValidationMessages(t));
    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      return {
        success: false,
        error: t("products.errors.validationFailed"),
        fieldErrors: flattenZodErrors(parsed.error),
      };
    }

    const user = await getAuditUserContext();

    const existing = await prisma.product.findFirst({
      where: { id: productId, organizationId },
    });

    if (!existing) {
      return { success: false, error: t("products.errors.notFound") };
    }

    const data = normalizeProductFormValues(parsed.data);
    const relationsValid = await verifyOrganizationRelations(organizationId, {
      categoryId: data.categoryId,
      supplierId: data.supplierId,
      locationId: data.locationId,
    });

    if (!relationsValid) {
      return { success: false, error: t("products.errors.invalidRelations") };
    }

    await prisma.product.update({
      where: { id: productId },
      data: {
        categoryId: data.categoryId,
        supplierId: data.supplierId,
        locationId: data.locationId,
        name: data.name,
        sku: data.sku ?? null,
        barcode: data.barcode ?? null,
        unit: data.unit,
        purchasePrice: data.purchasePrice,
        sellingPrice: data.sellingPrice,
        minimumStock: data.minimumStock,
        reorderQuantity: data.reorderQuantity,
        preferredSupplierId: data.preferredSupplierId || null,
        currentStock: data.currentStock,
      },
    });

    await syncProductWarehouseSetting(organizationId, productId, data.locationId, {
      minimumStock: data.minimumStock,
      reorderQuantity: data.reorderQuantity,
      preferredSupplierId: data.preferredSupplierId || null,
    });

    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditProduct("UPDATE", productId, data.name, {
        name: existing.name,
        sku: existing.sku,
        barcode: existing.barcode,
      }, {
        name: data.name,
        sku: data.sku,
        barcode: data.barcode,
      }),
    );

    revalidatePath("/dashboard/products");
    revalidatePath(`/dashboard/products/${productId}`);
    revalidatePath("/dashboard/inventory/low-stock");
    revalidatePath(`/dashboard/products/${productId}/edit`);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    const result = handleActionError(error, t("products.errors.updateFailed"));

    if (!result.success) {
      if (result.fieldErrors?.sku) {
        result.fieldErrors.sku = t("products.validation.skuUnique");
        result.error = t("products.validation.skuUnique");
      }
      if (result.fieldErrors?.barcode) {
        result.fieldErrors.barcode = t("products.validation.barcodeUnique");
        result.error = t("products.validation.barcodeUnique");
      }
    }

    return result;
  }
}

export async function updateProductBarcodeAction(
  productId: string,
  barcode: string,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const user = await getAuditUserContext();

    const existing = await prisma.product.findFirst({
      where: { id: productId, organizationId },
    });

    if (!existing) {
      return { success: false, error: t("products.errors.notFound") };
    }

    await prisma.product.update({
      where: { id: productId },
      data: { barcode: barcode.trim() || null },
    });

    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditProduct("UPDATE", productId, existing.name, { barcode: existing.barcode }, {
        barcode,
      }),
    );

    revalidatePath(`/dashboard/products/${productId}`);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("products.errors.updateFailed"));
  }
}

export async function deleteProductAction(
  productId: string,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();

    const user = await getAuditUserContext();

    const existing = await prisma.product.findFirst({
      where: { id: productId, organizationId },
    });

    if (!existing) {
      return { success: false, error: t("products.errors.notFound") };
    }

    await prisma.product.delete({ where: { id: productId } });

    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditProduct("DELETE", productId, existing.name, {
        name: existing.name,
        sku: existing.sku,
      }, null),
    );

    revalidatePath("/dashboard/products");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("products.errors.deleteFailed"));
  }
}

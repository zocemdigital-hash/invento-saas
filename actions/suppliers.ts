"use server";

import { revalidatePath } from "next/cache";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { auditSupplier, logAudit } from "@/lib/audit/log";
import { getAuditUserContext } from "@/lib/audit/user-context";
import { getSupplierValidationMessages } from "@/lib/suppliers/messages";
import {
  deleteSupplierLogoFiles,
  uploadSupplierLogo,
} from "@/lib/storage/supplier-images";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  buildSupplierFormSchema,
  normalizeSupplierFormValues,
  type SupplierFormValues,
} from "@/lib/validations/supplier";
import { flattenZodErrors } from "@/lib/validations/product";
import {
  createSupplierRecord,
  getActiveSuppliersForSelect,
  getSupplierById,
  getSupplierFilterOptions,
  getSupplierProfile,
  getSuppliers,
  parseSuppliersSearchParams,
  softDeleteSupplier,
  updateSupplierRecord,
  type PaginatedSuppliers,
} from "@/services/suppliers.service";
import type { SerializedSupplier } from "@/types/suppliers";
import type { ActionResult } from "@/types/action-result";

const SUPPLIERS_PATH = "/dashboard/suppliers";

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
  console.error(error);
  return { success: false, error: fallback };
}

export async function fetchSuppliersAction(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  country?: string;
  currency?: string;
  sort?: string;
  order?: string;
}): Promise<ActionResult<PaginatedSuppliers>> {
  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseSuppliersSearchParams(searchParams);
    const data = await getSuppliers({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("suppliers.errors.loadFailed"),
    ) as ActionResult<PaginatedSuppliers>;
  }
}

export async function fetchSupplierAction(
  supplierId: string,
): Promise<ActionResult<SerializedSupplier>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const supplier = await getSupplierById(organizationId, supplierId);
    if (!supplier) {
      return { success: false, error: t("suppliers.errors.notFound") };
    }
    return { success: true, data: supplier };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("suppliers.errors.loadFailed"),
    ) as ActionResult<SerializedSupplier>;
  }
}

export async function fetchSupplierProfileAction(supplierId: string) {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const profile = await getSupplierProfile(organizationId, supplierId);
    if (!profile) {
      return { success: false as const, error: t("suppliers.errors.notFound") };
    }
    return { success: true as const, data: profile };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("suppliers.errors.loadFailed"));
  }
}

export async function fetchSupplierFilterOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getSupplierFilterOptions(organizationId);
    return { success: true as const, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("suppliers.errors.loadFailed"));
  }
}

export async function fetchActiveSuppliersAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getActiveSuppliersForSelect(organizationId);
    return { success: true as const, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("suppliers.errors.loadFailed"));
  }
}

export async function createSupplierAction(
  values: SupplierFormValues,
): Promise<ActionResult<{ id: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const schema = buildSupplierFormSchema(getSupplierValidationMessages(t));
    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      return {
        success: false,
        error: t("suppliers.errors.validationFailed"),
        fieldErrors: flattenZodErrors(parsed.error),
      };
    }

    const data = normalizeSupplierFormValues(parsed.data);
    const supplier = await createSupplierRecord(organizationId, {
      companyName: data.companyName,
      contactName: data.contactName ?? null,
      email: data.email ?? null,
      phone: data.phone ?? null,
      mobile: data.mobile ?? null,
      website: data.website ?? null,
      vatNumber: data.vatNumber ?? null,
      address: data.address ?? null,
      city: data.city ?? null,
      postalCode: data.postalCode ?? null,
      country: data.country ?? null,
      paymentTerms: data.paymentTerms ?? null,
      currency: data.currency,
      notes: data.notes ?? null,
      isActive: data.isActive,
      logoUrl: data.logoUrl ?? null,
      logoThumbnailUrl: data.logoThumbnailUrl ?? null,
    });

    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditSupplier("CREATE", supplier.id, supplier.companyName, null, {
        companyName: supplier.companyName,
      }),
    );

    revalidatePath(SUPPLIERS_PATH);
    return { success: true, data: { id: supplier.id } };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("suppliers.errors.createFailed"),
    ) as ActionResult<{ id: string }>;
  }
}

export async function updateSupplierAction(
  supplierId: string,
  values: SupplierFormValues,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const schema = buildSupplierFormSchema(getSupplierValidationMessages(t));
    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      return {
        success: false,
        error: t("suppliers.errors.validationFailed"),
        fieldErrors: flattenZodErrors(parsed.error),
      };
    }

    const data = normalizeSupplierFormValues(parsed.data);
    const updated = await updateSupplierRecord(organizationId, supplierId, {
      companyName: data.companyName,
      contactName: data.contactName ?? null,
      email: data.email ?? null,
      phone: data.phone ?? null,
      mobile: data.mobile ?? null,
      website: data.website ?? null,
      vatNumber: data.vatNumber ?? null,
      address: data.address ?? null,
      city: data.city ?? null,
      postalCode: data.postalCode ?? null,
      country: data.country ?? null,
      paymentTerms: data.paymentTerms ?? null,
      currency: data.currency,
      notes: data.notes ?? null,
      isActive: data.isActive,
      logoUrl: data.logoUrl ?? null,
      logoThumbnailUrl: data.logoThumbnailUrl ?? null,
    });

    if (!updated) {
      return { success: false, error: t("suppliers.errors.notFound") };
    }

    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditSupplier("UPDATE", supplierId, data.companyName, null, {
        companyName: data.companyName,
      }),
    );

    revalidatePath(SUPPLIERS_PATH);
    revalidatePath(`${SUPPLIERS_PATH}/${supplierId}`);
    revalidatePath(`${SUPPLIERS_PATH}/${supplierId}/edit`);
    revalidatePath("/dashboard/products");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("suppliers.errors.updateFailed"));
  }
}

export async function deleteSupplierAction(
  supplierId: string,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const existing = await getSupplierById(organizationId, supplierId);
    const deleted = await softDeleteSupplier(organizationId, supplierId);

    if (!deleted) {
      return { success: false, error: t("suppliers.errors.notFound") };
    }

    const user = await getAuditUserContext();
    if (existing) {
      await logAudit(
        user.organizationId,
        user.userId,
        user.userName,
        auditSupplier("DELETE", supplierId, existing.companyName, {
          companyName: existing.companyName,
        }, null),
      );
    }

    revalidatePath(SUPPLIERS_PATH);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("suppliers.errors.deleteFailed"));
  }
}

export async function uploadSupplierLogoAction(
  supplierId: string,
  formData: FormData,
): Promise<ActionResult<{ logoUrl: string; logoThumbnailUrl: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const file = formData.get("file") as File | null;

    if (!file) {
      return { success: false, error: t("suppliers.errors.noFile") };
    }

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      return { success: false, error: t("suppliers.errors.invalidFileType") };
    }

    const supplier = await getSupplierById(organizationId, supplierId);
    if (!supplier) {
      return { success: false, error: t("suppliers.errors.notFound") };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadSupplierLogo(
      organizationId,
      supplierId,
      buffer,
      file.type,
    );

    await updateSupplierRecord(organizationId, supplierId, {
      logoUrl: uploaded.logoUrl,
      logoThumbnailUrl: uploaded.logoThumbnailUrl,
    });

    revalidatePath(SUPPLIERS_PATH);
    revalidatePath(`${SUPPLIERS_PATH}/${supplierId}`);
    return { success: true, data: uploaded };
  } catch (error) {
    const t = await getTranslator();
    const message =
      error instanceof Error && error.message.includes("not configured")
        ? t("suppliers.errors.storageNotConfigured")
        : t("suppliers.errors.uploadFailed");
    return handleActionError(error, message) as ActionResult<{
      logoUrl: string;
      logoThumbnailUrl: string;
    }>;
  }
}

export async function uploadSupplierLogoOnCreateAction(
  formData: FormData,
): Promise<ActionResult<{ logoUrl: string; logoThumbnailUrl: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const file = formData.get("file") as File | null;
    const tempId = formData.get("tempId") as string;

    if (!file || !tempId) {
      return { success: false, error: t("suppliers.errors.noFile") };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadSupplierLogo(
      organizationId,
      tempId,
      buffer,
      file.type,
    );
    return { success: true, data: uploaded };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("suppliers.errors.uploadFailed"),
    ) as ActionResult<{ logoUrl: string; logoThumbnailUrl: string }>;
  }
}

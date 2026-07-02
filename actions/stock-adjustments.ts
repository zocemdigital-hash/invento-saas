"use server";

import { revalidatePath } from "next/cache";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
  requireUserId,
} from "@/lib/auth/session";
import { auditInventory, logAudit } from "@/lib/audit/log";
import { getAuditUserContext } from "@/lib/audit/user-context";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  completeStockAdjustment,
  createStockAdjustment,
  deleteStockAdjustment,
  getStockAdjustmentById,
  getStockAdjustmentFormOptions,
  getStockAdjustmentStats,
  getStockAdjustments,
  parseStockAdjustmentSearchParams,
} from "@/services/stock-adjustments.service";
import type {
  SerializedStockAdjustment,
  StockAdjustmentFormValues,
  StockAdjustmentStats,
} from "@/types/stock-adjustments";
import type { ActionResult } from "@/types/action-result";

const ADJUSTMENT_PATH = "/dashboard/inventory/stock-adjustments";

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

export async function fetchStockAdjustmentStatsAction(): Promise<
  ActionResult<StockAdjustmentStats>
> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockAdjustmentStats(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockAdjustment.errors.loadFailed"),
    ) as ActionResult<StockAdjustmentStats>;
  }
}

export async function fetchStockAdjustmentsAction(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  reason?: string;
  location?: string;
  sort?: string;
  order?: string;
}): Promise<
  ActionResult<Awaited<ReturnType<typeof getStockAdjustments>>>
> {
  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseStockAdjustmentSearchParams(searchParams);
    const data = await getStockAdjustments({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockAdjustment.errors.loadFailed"),
    ) as ActionResult<Awaited<ReturnType<typeof getStockAdjustments>>>;
  }
}

export async function fetchStockAdjustmentAction(
  adjustmentId: string,
): Promise<ActionResult<SerializedStockAdjustment>> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockAdjustmentById(organizationId, adjustmentId);
    if (!data) {
      const t = await getTranslator();
      return { success: false, error: t("stockAdjustment.errors.notFound") };
    }
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockAdjustment.errors.loadFailed"),
    ) as ActionResult<SerializedStockAdjustment>;
  }
}

export async function fetchStockAdjustmentFormOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockAdjustmentFormOptions(organizationId);
    return { success: true as const, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockAdjustment.errors.loadFailed"));
  }
}

export async function createStockAdjustmentAction(
  values: StockAdjustmentFormValues,
): Promise<ActionResult<{ id: string; adjustmentNumber: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    if (!values.locationId?.trim()) {
      return {
        success: false,
        error: t("stockAdjustment.errors.validationFailed"),
      };
    }
    if (!values.employeeName?.trim()) {
      return {
        success: false,
        error: t("stockAdjustment.errors.validationFailed"),
      };
    }
    if (values.items.length === 0) {
      return {
        success: false,
        error: t("stockAdjustment.validation.itemsRequired"),
      };
    }
    if (values.items.some((i) => i.quantityChange === 0)) {
      return {
        success: false,
        error: t("stockAdjustment.validation.quantityRequired"),
      };
    }

    const result = await createStockAdjustment({
      organizationId,
      userId,
      locationId: values.locationId,
      reason: values.reason,
      employeeName: values.employeeName,
      notes: values.notes,
      status: values.status,
      items: values.items,
    });

    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "STOCK_ADJUSTMENT",
        values.status === "COMPLETED" ? "ADJUST" : "CREATE",
        "StockAdjustment",
        result.id,
        result.adjustmentNumber,
        { locationId: values.locationId },
      ),
    );

    revalidatePath(ADJUSTMENT_PATH);
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockAdjustment.errors.createFailed"),
    ) as ActionResult<{ id: string; adjustmentNumber: string }>;
  }
}

export async function completeStockAdjustmentAction(
  adjustmentId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const existing = await getStockAdjustmentById(organizationId, adjustmentId);
    await completeStockAdjustment(organizationId, userId, adjustmentId);
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "STOCK_ADJUSTMENT",
        "ADJUST",
        "StockAdjustment",
        adjustmentId,
        existing?.adjustmentNumber ?? adjustmentId,
      ),
    );
    revalidatePath(ADJUSTMENT_PATH);
    revalidatePath(`${ADJUSTMENT_PATH}/${adjustmentId}`);
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockAdjustment.errors.completeFailed"),
    );
  }
}

export async function deleteStockAdjustmentAction(
  adjustmentId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getStockAdjustmentById(organizationId, adjustmentId);
    await deleteStockAdjustment(organizationId, adjustmentId);
    const user = await getAuditUserContext();
    if (existing) {
      await logAudit(
        user.organizationId,
        user.userId,
        user.userName,
        auditInventory(
          "STOCK_ADJUSTMENT",
          "DELETE",
          "StockAdjustment",
          adjustmentId,
          existing.adjustmentNumber,
        ),
      );
    }
    revalidatePath(ADJUSTMENT_PATH);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockAdjustment.errors.deleteFailed"));
  }
}

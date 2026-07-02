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
import { revalidateAfterInventoryChange } from "@/lib/revalidate/dashboard";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  exportStockCountDetailToPdfHtml,
  exportStockCountsToExcel,
  exportStockCountsToPdfHtml,
} from "@/services/inventory-export.service";
import {
  completeStockCount,
  createStockCount,
  deleteStockCount,
  exportAllStockCounts,
  getStockCountById,
  getStockCountFormOptions,
  getStockCountStats,
  getStockCounts,
  parseStockCountSearchParams,
  updateStockCount,
} from "@/services/stock-counts.service";
import type {
  SerializedStockCount,
  StockCountFormValues,
  StockCountStats,
} from "@/types/stock-counts";
import type { ActionResult } from "@/types/action-result";

const COUNT_PATH = "/dashboard/inventory/stock-count";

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

export async function fetchStockCountStatsAction(): Promise<
  ActionResult<StockCountStats>
> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockCountStats(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockCount.errors.loadFailed"),
    ) as ActionResult<StockCountStats>;
  }
}

export async function fetchStockCountsAction(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: string;
}): Promise<
  ActionResult<Awaited<ReturnType<typeof getStockCounts>>>
> {
  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseStockCountSearchParams(searchParams);
    const data = await getStockCounts({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockCount.errors.loadFailed"),
    ) as ActionResult<Awaited<ReturnType<typeof getStockCounts>>>;
  }
}

export async function fetchStockCountAction(
  countId: string,
): Promise<ActionResult<SerializedStockCount>> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockCountById(organizationId, countId);
    if (!data) {
      const t = await getTranslator();
      return { success: false, error: t("stockCount.errors.notFound") };
    }
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockCount.errors.loadFailed"),
    ) as ActionResult<SerializedStockCount>;
  }
}

export async function fetchStockCountFormOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockCountFormOptions(organizationId);
    return { success: true as const, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockCount.errors.loadFailed"));
  }
}

export async function createStockCountAction(
  values: StockCountFormValues,
): Promise<ActionResult<{ id: string; countNumber: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    if (!values.locationId?.trim()) {
      return {
        success: false,
        error: t("stockCount.errors.validationFailed"),
        fieldErrors: { locationId: t("stockCount.validation.locationRequired") },
      };
    }
    if (!values.employeeName?.trim()) {
      return {
        success: false,
        error: t("stockCount.errors.validationFailed"),
        fieldErrors: { employeeName: t("stockCount.validation.employeeRequired") },
      };
    }
    if (values.items.length === 0) {
      return { success: false, error: t("stockCount.validation.itemsRequired") };
    }
    if (
      values.status === "COMPLETED" &&
      values.items.some((i) => i.countedQuantity == null)
    ) {
      return {
        success: false,
        error: t("stockCount.validation.countedRequired"),
      };
    }

    const result = await createStockCount({
      organizationId,
      userId,
      locationId: values.locationId,
      employeeName: values.employeeName,
      notes: values.notes,
      employeeSignature: values.employeeSignature,
      status: values.status,
      items: values.items,
    });

    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "STOCK_COUNT",
        values.status === "COMPLETED" ? "COUNT" : "CREATE",
        "StockCount",
        result.id,
        result.countNumber,
        { locationId: values.locationId },
      ),
    );

    revalidatePath(COUNT_PATH);
    revalidateAfterInventoryChange(organizationId);
    return { success: true, data: result };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockCount.errors.createFailed"),
    ) as ActionResult<{ id: string; countNumber: string }>;
  }
}

export async function updateStockCountAction(
  countId: string,
  values: StockCountFormValues,
): Promise<ActionResult<{ id: string; countNumber: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    if (!values.locationId?.trim()) {
      return {
        success: false,
        error: t("stockCount.errors.validationFailed"),
        fieldErrors: { locationId: t("stockCount.validation.locationRequired") },
      };
    }
    if (!values.employeeName?.trim()) {
      return {
        success: false,
        error: t("stockCount.errors.validationFailed"),
        fieldErrors: { employeeName: t("stockCount.validation.employeeRequired") },
      };
    }
    if (values.items.length === 0) {
      return { success: false, error: t("stockCount.validation.itemsRequired") };
    }
    if (
      values.status === "COMPLETED" &&
      values.items.some((i) => i.countedQuantity == null)
    ) {
      return {
        success: false,
        error: t("stockCount.validation.countedRequired"),
      };
    }

    const result = await updateStockCount({
      countId,
      organizationId,
      userId,
      locationId: values.locationId,
      employeeName: values.employeeName,
      notes: values.notes,
      employeeSignature: values.employeeSignature,
      status: values.status,
      items: values.items,
    });

    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "STOCK_COUNT",
        values.status === "COMPLETED" ? "COUNT" : "UPDATE",
        "StockCount",
        result.id,
        result.countNumber,
        { locationId: values.locationId },
      ),
    );

    revalidatePath(COUNT_PATH);
    revalidatePath(`${COUNT_PATH}/${countId}`);
    revalidateAfterInventoryChange(organizationId);
    return { success: true, data: result };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockCount.errors.updateFailed"),
    ) as ActionResult<{ id: string; countNumber: string }>;
  }
}

export async function completeStockCountAction(
  countId: string,
  employeeSignature?: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const existing = await getStockCountById(organizationId, countId);
    await completeStockCount(
      organizationId,
      userId,
      countId,
      employeeSignature,
    );
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "STOCK_COUNT",
        "COUNT",
        "StockCount",
        countId,
        existing?.countNumber ?? countId,
      ),
    );
    revalidatePath(COUNT_PATH);
    revalidatePath(`${COUNT_PATH}/${countId}`);
    revalidateAfterInventoryChange(organizationId);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockCount.errors.completeFailed"));
  }
}

export async function deleteStockCountAction(
  countId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getStockCountById(organizationId, countId);
    await deleteStockCount(organizationId, countId);
    const user = await getAuditUserContext();
    if (existing) {
      await logAudit(
        user.organizationId,
        user.userId,
        user.userName,
        auditInventory(
          "STOCK_COUNT",
          "DELETE",
          "StockCount",
          countId,
          existing.countNumber,
        ),
      );
    }
    revalidatePath(COUNT_PATH);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockCount.errors.deleteFailed"));
  }
}

export async function exportStockCountsExcelAction(): Promise<
  ActionResult<{ base64: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const counts = await exportAllStockCounts(organizationId);
    const buffer = exportStockCountsToExcel(counts);
    return {
      success: true,
      data: {
        base64: buffer.toString("base64"),
        fileName: `stock-counts-${new Date().toISOString().slice(0, 10)}.xlsx`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockCount.errors.exportFailed"),
    ) as ActionResult<{ base64: string; fileName: string }>;
  }
}

export async function exportStockCountsPdfAction(): Promise<
  ActionResult<{ html: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const counts = await exportAllStockCounts(organizationId);
    const html = exportStockCountsToPdfHtml(counts);
    return {
      success: true,
      data: {
        html,
        fileName: `stock-counts-${new Date().toISOString().slice(0, 10)}.pdf`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockCount.errors.exportFailed"),
    ) as ActionResult<{ html: string; fileName: string }>;
  }
}

export async function exportStockCountDetailPdfAction(
  countId: string,
): Promise<ActionResult<{ html: string; fileName: string }>> {
  try {
    const organizationId = await requireOrganizationId();
    const count = await getStockCountById(organizationId, countId);
    if (!count) {
      const t = await getTranslator();
      return { success: false, error: t("stockCount.errors.notFound") };
    }
    const html = exportStockCountDetailToPdfHtml(count);
    return {
      success: true,
      data: {
        html,
        fileName: `${count.countNumber}.pdf`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockCount.errors.exportFailed"),
    ) as ActionResult<{ html: string; fileName: string }>;
  }
}

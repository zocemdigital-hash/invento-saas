"use server";

import { revalidatePath } from "next/cache";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
  requireUserId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  createPurchaseOrderFromAlert,
  exportAllLowStockAlerts,
  getLowStockAlerts,
  parseLowStockSearchParams,
  updateLowStockAlertsEnabled,
} from "@/services/low-stock-alerts.service";
import {
  exportLowStockAlertsToExcel,
  exportLowStockAlertsToPdfHtml,
} from "@/services/low-stock-export.service";
import { getOrganizationForExport } from "@/services/purchase-orders.service";
import type { ActionResult } from "@/types/action-result";

const LOW_STOCK_PATH = "/dashboard/inventory/low-stock";

async function getTranslator() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  return createTranslator(dictionary);
}

function handleActionError<T = void>(
  error: unknown,
  fallback: string,
): ActionResult<T> {
  if (error instanceof AuthError) {
    return { success: false, error: "Unauthorized" };
  }
  if (error instanceof OrganizationAccessError) {
    return { success: false, error: fallback };
  }
  if (error instanceof Error && error.message) {
    return { success: false, error: error.message };
  }
  return { success: false, error: fallback };
}

export async function orderNowFromAlertAction(
  productId: string,
): Promise<ActionResult<{ id: string; orderNumber: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const result = await createPurchaseOrderFromAlert(
      organizationId,
      userId,
      productId,
    );
    revalidatePath(LOW_STOCK_PATH);
    revalidatePath("/dashboard/inventory/purchase-orders");
    return { success: true, data: result };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("lowStockAlerts.errors.orderFailed"));
  }
}

export async function updateLowStockAlertsEnabledAction(
  enabled: boolean,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    await updateLowStockAlertsEnabled(organizationId, enabled);
    revalidatePath(LOW_STOCK_PATH);
    revalidatePath("/dashboard");
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("lowStockAlerts.errors.settingsFailed"));
  }
}

export async function exportLowStockExcelAction(
  searchParams: Record<string, string | undefined>,
): Promise<
  ActionResult<{ base64: string; fileName: string }>
> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const filters = parseLowStockSearchParams(searchParams);
    const alerts = await exportAllLowStockAlerts(organizationId, filters);
    const buffer = exportLowStockAlertsToExcel(alerts);
    return {
      success: true,
      data: {
        base64: buffer.toString("base64"),
        fileName: `low-stock-alerts-${new Date().toISOString().slice(0, 10)}.xlsx`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("lowStockAlerts.errors.exportFailed"));
  }
}

export async function exportLowStockPdfAction(
  searchParams: Record<string, string | undefined>,
): Promise<ActionResult<{ html: string; fileName: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const filters = parseLowStockSearchParams(searchParams);
    const [alerts, org] = await Promise.all([
      exportAllLowStockAlerts(organizationId, filters),
      getOrganizationForExport(organizationId),
    ]);
    const html = exportLowStockAlertsToPdfHtml(alerts, org ?? { name: "Organization" });
    return {
      success: true,
      data: {
        html,
        fileName: `low-stock-report-${new Date().toISOString().slice(0, 10)}.html`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("lowStockAlerts.errors.exportFailed"));
  }
}

export async function getLowStockAlertsAction(
  searchParams: Record<string, string | undefined>,
) {
  const organizationId = await requireOrganizationId();
  const filters = parseLowStockSearchParams(searchParams);
  return getLowStockAlerts(organizationId, filters);
}

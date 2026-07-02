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
  cancelStockTransfer,
  createStockTransfer,
  deleteStockTransfer,
  getStockTransferById,
  getStockTransferFormOptions,
  getStockTransferStats,
  getStockTransfers,
  parseStockTransferSearchParams,
  receiveStockTransfer,
  sendStockTransfer,
} from "@/services/stock-transfers.service";
import type {
  SerializedStockTransfer,
  StockTransferFormValues,
  StockTransferStats,
} from "@/types/stock-transfers";
import type { ActionResult } from "@/types/action-result";

const TRANSFER_PATH = "/dashboard/inventory/stock-transfers";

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

export async function fetchStockTransferStatsAction(): Promise<
  ActionResult<StockTransferStats>
> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockTransferStats(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockTransfer.errors.loadFailed"),
    ) as ActionResult<StockTransferStats>;
  }
}

export async function fetchStockTransfersAction(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  sort?: string;
  order?: string;
}): Promise<
  ActionResult<Awaited<ReturnType<typeof getStockTransfers>>>
> {
  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseStockTransferSearchParams(searchParams);
    const data = await getStockTransfers({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockTransfer.errors.loadFailed"),
    ) as ActionResult<Awaited<ReturnType<typeof getStockTransfers>>>;
  }
}

export async function fetchStockTransferAction(
  transferId: string,
): Promise<ActionResult<SerializedStockTransfer>> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockTransferById(organizationId, transferId);
    if (!data) {
      const t = await getTranslator();
      return { success: false, error: t("stockTransfer.errors.notFound") };
    }
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("stockTransfer.errors.loadFailed"),
    ) as ActionResult<SerializedStockTransfer>;
  }
}

export async function fetchStockTransferFormOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getStockTransferFormOptions(organizationId);
    return { success: true as const, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockTransfer.errors.loadFailed"));
  }
}

export async function createStockTransferAction(
  values: StockTransferFormValues,
): Promise<ActionResult<{ id: string; transferNumber: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    if (!values.sourceLocationId?.trim()) {
      return {
        success: false,
        error: t("stockTransfer.errors.validationFailed"),
      };
    }
    if (!values.destinationLocationId?.trim()) {
      return {
        success: false,
        error: t("stockTransfer.errors.validationFailed"),
      };
    }
    if (values.sourceLocationId === values.destinationLocationId) {
      return {
        success: false,
        error: t("stockTransfer.validation.sameLocation"),
      };
    }
    if (values.items.length === 0) {
      return { success: false, error: t("stockTransfer.validation.itemsRequired") };
    }

    const result = await createStockTransfer({
      organizationId,
      userId,
      sourceLocationId: values.sourceLocationId,
      destinationLocationId: values.destinationLocationId,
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
        "STOCK_TRANSFER",
        values.status === "RECEIVED" ? "TRANSFER" : "CREATE",
        "StockTransfer",
        result.id,
        result.transferNumber,
        { locationId: values.sourceLocationId },
      ),
    );

    revalidatePath(TRANSFER_PATH);
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error) {
    const t = await getTranslator();
    const message =
      error instanceof Error && error.message.includes("Insufficient stock")
        ? t("stockTransfer.validation.quantityExceedsStock")
        : t("stockTransfer.errors.createFailed");
    return handleActionError(error, message) as ActionResult<{
      id: string;
      transferNumber: string;
    }>;
  }
}

export async function sendStockTransferAction(
  transferId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getStockTransferById(organizationId, transferId);
    await sendStockTransfer(organizationId, transferId);
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "STOCK_TRANSFER",
        "SEND",
        "StockTransfer",
        transferId,
        existing?.transferNumber ?? transferId,
      ),
    );
    revalidatePath(TRANSFER_PATH);
    revalidatePath(`${TRANSFER_PATH}/${transferId}`);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockTransfer.errors.sendFailed"));
  }
}

export async function receiveStockTransferAction(
  transferId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const existing = await getStockTransferById(organizationId, transferId);
    await receiveStockTransfer(organizationId, userId, transferId);
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "STOCK_TRANSFER",
        "TRANSFER",
        "StockTransfer",
        transferId,
        existing?.transferNumber ?? transferId,
      ),
    );
    revalidatePath(TRANSFER_PATH);
    revalidatePath(`${TRANSFER_PATH}/${transferId}`);
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockTransfer.errors.receiveFailed"));
  }
}

export async function cancelStockTransferAction(
  transferId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getStockTransferById(organizationId, transferId);
    await cancelStockTransfer(organizationId, transferId);
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "STOCK_TRANSFER",
        "CANCEL",
        "StockTransfer",
        transferId,
        existing?.transferNumber ?? transferId,
      ),
    );
    revalidatePath(TRANSFER_PATH);
    revalidatePath(`${TRANSFER_PATH}/${transferId}`);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockTransfer.errors.cancelFailed"));
  }
}

export async function deleteStockTransferAction(
  transferId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getStockTransferById(organizationId, transferId);
    await deleteStockTransfer(organizationId, transferId);
    const user = await getAuditUserContext();
    if (existing) {
      await logAudit(
        user.organizationId,
        user.userId,
        user.userName,
        auditInventory(
          "STOCK_TRANSFER",
          "DELETE",
          "StockTransfer",
          transferId,
          existing.transferNumber,
        ),
      );
    }
    revalidatePath(TRANSFER_PATH);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("stockTransfer.errors.deleteFailed"));
  }
}

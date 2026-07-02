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
  exportPurchaseOrderDetailToPdfHtml,
  exportPurchaseOrdersListToPdfHtml,
  exportPurchaseOrdersToExcel,
} from "@/services/purchase-order-export.service";
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  deletePurchaseOrder,
  exportAllPurchaseOrders,
  getOrganizationForExport,
  getPurchaseOrderById,
  getPurchaseOrderFormOptions,
  getPurchaseOrderStats,
  getPurchaseOrders,
  parsePurchaseOrderSearchParams,
  receivePurchaseOrder,
  sendPurchaseOrder,
} from "@/services/purchase-orders.service";
import type {
  PurchaseOrderFormValues,
  PurchaseOrderStats,
  ReceivePurchaseOrderItem,
  SerializedPurchaseOrder,
} from "@/types/purchase-orders";
import type { ActionResult } from "@/types/action-result";

const PO_PATH = "/dashboard/inventory/purchase-orders";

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

export async function fetchPurchaseOrderStatsAction(): Promise<
  ActionResult<PurchaseOrderStats>
> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getPurchaseOrderStats(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("purchaseOrder.errors.loadFailed"),
    ) as ActionResult<PurchaseOrderStats>;
  }
}

export async function fetchPurchaseOrdersAction(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  supplier?: string;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: string;
}): Promise<ActionResult<Awaited<ReturnType<typeof getPurchaseOrders>>>> {
  try {
    const organizationId = await requireOrganizationId();
    const parsed = parsePurchaseOrderSearchParams(searchParams);
    const data = await getPurchaseOrders({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("purchaseOrder.errors.loadFailed"),
    ) as ActionResult<Awaited<ReturnType<typeof getPurchaseOrders>>>;
  }
}

export async function fetchPurchaseOrderAction(
  orderId: string,
): Promise<ActionResult<SerializedPurchaseOrder>> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getPurchaseOrderById(organizationId, orderId);
    if (!data) {
      const t = await getTranslator();
      return { success: false, error: t("purchaseOrder.errors.notFound") };
    }
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("purchaseOrder.errors.loadFailed"),
    ) as ActionResult<SerializedPurchaseOrder>;
  }
}

export async function fetchPurchaseOrderFormOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getPurchaseOrderFormOptions(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("purchaseOrder.errors.loadFailed"));
  }
}

export async function createPurchaseOrderAction(
  values: PurchaseOrderFormValues,
): Promise<ActionResult<{ id: string; orderNumber: string }>> {
  try {
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    if (!values.supplierId || !values.locationId) {
      const t = await getTranslator();
      return { success: false, error: t("purchaseOrder.errors.validationFailed") };
    }
    if (!values.items.length) {
      const t = await getTranslator();
      return { success: false, error: t("purchaseOrder.validation.itemsRequired") };
    }

    const data = await createPurchaseOrder({
      organizationId,
      userId,
      supplierId: values.supplierId,
      locationId: values.locationId,
      expectedDeliveryDate: values.expectedDeliveryDate,
      referenceNumber: values.referenceNumber,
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
        "PURCHASE_ORDER",
        values.status === "SENT" ? "SEND" : "CREATE",
        "PurchaseOrder",
        data.id,
        data.orderNumber,
        { supplierId: values.supplierId, locationId: values.locationId },
      ),
    );

    revalidatePath(PO_PATH);
    revalidatePath("/dashboard");
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("purchaseOrder.errors.createFailed"),
    ) as ActionResult<{ id: string; orderNumber: string }>;
  }
}

export async function sendPurchaseOrderAction(
  orderId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getPurchaseOrderById(organizationId, orderId);
    await sendPurchaseOrder(organizationId, orderId);
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "PURCHASE_ORDER",
        "SEND",
        "PurchaseOrder",
        orderId,
        existing?.orderNumber ?? orderId,
      ),
    );
    revalidatePath(PO_PATH);
    revalidatePath(`${PO_PATH}/${orderId}`);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("purchaseOrder.errors.sendFailed"));
  }
}

export async function cancelPurchaseOrderAction(
  orderId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getPurchaseOrderById(organizationId, orderId);
    await cancelPurchaseOrder(organizationId, orderId);
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "PURCHASE_ORDER",
        "CANCEL",
        "PurchaseOrder",
        orderId,
        existing?.orderNumber ?? orderId,
      ),
    );
    revalidatePath(PO_PATH);
    revalidatePath(`${PO_PATH}/${orderId}`);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("purchaseOrder.errors.cancelFailed"));
  }
}

export async function deletePurchaseOrderAction(
  orderId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getPurchaseOrderById(organizationId, orderId);
    await deletePurchaseOrder(organizationId, orderId);
    const user = await getAuditUserContext();
    if (existing) {
      await logAudit(
        user.organizationId,
        user.userId,
        user.userName,
        auditInventory(
          "PURCHASE_ORDER",
          "DELETE",
          "PurchaseOrder",
          orderId,
          existing.orderNumber,
        ),
      );
    }
    revalidatePath(PO_PATH);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("purchaseOrder.errors.deleteFailed"));
  }
}

export async function receivePurchaseOrderAction(
  orderId: string,
  items: ReceivePurchaseOrderItem[],
): Promise<ActionResult<{ receiptId: string; receiptNumber: string }>> {
  try {
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const order = await getPurchaseOrderById(organizationId, orderId);
    const data = await receivePurchaseOrder(
      organizationId,
      userId,
      orderId,
      items,
    );
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "PURCHASE_ORDER",
        "RECEIVE",
        "PurchaseOrder",
        orderId,
        order?.orderNumber ?? orderId,
        { metadata: { receiptId: data.receiptId, receiptNumber: data.receiptNumber } },
      ),
    );
    revalidatePath(PO_PATH);
    revalidatePath(`${PO_PATH}/${orderId}`);
    revalidatePath("/dashboard/inventory/goods-receipt");
    revalidatePath("/dashboard/inventory/transactions");
    revalidatePath("/dashboard");
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("purchaseOrder.errors.receiveFailed"),
    ) as ActionResult<{ receiptId: string; receiptNumber: string }>;
  }
}

export async function exportPurchaseOrdersExcelAction(): Promise<
  ActionResult<{ base64: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const orders = await exportAllPurchaseOrders(organizationId);
    const buffer = exportPurchaseOrdersToExcel(orders);
    return {
      success: true,
      data: {
        base64: buffer.toString("base64"),
        fileName: `purchase-orders-${new Date().toISOString().slice(0, 10)}.xlsx`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("purchaseOrder.errors.exportFailed"),
    ) as ActionResult<{ base64: string; fileName: string }>;
  }
}

export async function exportPurchaseOrdersPdfAction(): Promise<
  ActionResult<{ html: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const orders = await exportAllPurchaseOrders(organizationId);
    const html = exportPurchaseOrdersListToPdfHtml(orders);
    return {
      success: true,
      data: {
        html,
        fileName: `purchase-orders-${new Date().toISOString().slice(0, 10)}.pdf`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("purchaseOrder.errors.exportFailed"),
    ) as ActionResult<{ html: string; fileName: string }>;
  }
}

export async function exportPurchaseOrderDetailPdfAction(
  orderId: string,
): Promise<ActionResult<{ html: string; fileName: string }>> {
  try {
    const organizationId = await requireOrganizationId();
    const [order, org] = await Promise.all([
      getPurchaseOrderById(organizationId, orderId),
      getOrganizationForExport(organizationId),
    ]);
    if (!order || !org) {
      const t = await getTranslator();
      return { success: false, error: t("purchaseOrder.errors.notFound") };
    }
    const html = exportPurchaseOrderDetailToPdfHtml(order, org);
    return {
      success: true,
      data: { html, fileName: `${order.orderNumber}.pdf` },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("purchaseOrder.errors.exportFailed"),
    ) as ActionResult<{ html: string; fileName: string }>;
  }
}

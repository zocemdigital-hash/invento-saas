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
import { getGoodsIssueValidationMessages } from "@/lib/goods-issues/messages";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  buildGoodsIssueFormSchema,
  normalizeGoodsIssueFormValues,
} from "@/lib/validations/goods-issue";
import { flattenZodErrors } from "@/lib/validations/product";
import {
  exportIssuesToExcel,
  exportIssuesToPdfHtml,
} from "@/services/goods-issue-export.service";
import {
  completeGoodsIssue,
  createGoodsIssue,
  deleteGoodsIssue,
  exportAllIssues,
  getDepartmentConsumptionStats,
  getGoodsIssueById,
  getGoodsIssueFormOptions,
  getGoodsIssueStats,
  getGoodsIssues,
  getOrganizationAllowNegativeStock,
  parseGoodsIssueSearchParams,
  updateOrganizationAllowNegativeStock,
  validateIssueStock,
  type PaginatedGoodsIssues,
} from "@/services/goods-issues.service";
import type {
  DepartmentConsumption,
  GoodsIssueFormValues,
  GoodsIssueStats,
  SerializedGoodsIssue,
} from "@/types/goods-issues";
import type { GoodsIssueDepartment } from "@prisma/client";
import type { ActionResult } from "@/types/action-result";

const ISSUE_PATH = "/dashboard/inventory/goods-issue";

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

export async function fetchGoodsIssueStatsAction(): Promise<
  ActionResult<GoodsIssueStats>
> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getGoodsIssueStats(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsIssue.errors.loadFailed"),
    ) as ActionResult<GoodsIssueStats>;
  }
}

export async function fetchDepartmentConsumptionAction(): Promise<
  ActionResult<DepartmentConsumption[]>
> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getDepartmentConsumptionStats(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsIssue.errors.loadFailed"),
    ) as ActionResult<DepartmentConsumption[]>;
  }
}

export async function fetchGoodsIssuesAction(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  department?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: string;
}): Promise<ActionResult<PaginatedGoodsIssues>> {
  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseGoodsIssueSearchParams(searchParams);
    const data = await getGoodsIssues({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsIssue.errors.loadFailed"),
    ) as ActionResult<PaginatedGoodsIssues>;
  }
}

export async function fetchGoodsIssueAction(
  issueId: string,
): Promise<ActionResult<SerializedGoodsIssue>> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getGoodsIssueById(organizationId, issueId);
    if (!data) {
      const t = await getTranslator();
      return { success: false, error: t("goodsIssue.errors.notFound") };
    }
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsIssue.errors.loadFailed"),
    ) as ActionResult<SerializedGoodsIssue>;
  }
}

export async function fetchGoodsIssueFormOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getGoodsIssueFormOptions(organizationId);
    return { success: true as const, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("goodsIssue.errors.loadFailed"));
  }
}

export async function createGoodsIssueAction(
  values: GoodsIssueFormValues,
): Promise<ActionResult<{ id: string; issueNumber: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const schema = buildGoodsIssueFormSchema(getGoodsIssueValidationMessages(t));
    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      return {
        success: false,
        error: t("goodsIssue.errors.validationFailed"),
        fieldErrors: flattenZodErrors(parsed.error),
      };
    }

    const data = normalizeGoodsIssueFormValues(parsed.data);
    const stockCheck = await validateIssueStock(organizationId, data.items);
    if (!stockCheck.valid) {
      return {
        success: false,
        error: t("goodsIssue.validation.quantityExceedsStock"),
      };
    }

    const result = await createGoodsIssue({
      organizationId,
      userId,
      department: data.department as GoodsIssueDepartment,
      employeeName: data.employeeName,
      issueDate: data.issueDate,
      notes: data.notes,
      status: data.status,
      items: data.items,
    });

    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "GOODS_ISSUE",
        data.status === "COMPLETED" ? "ISSUE" : "CREATE",
        "GoodsIssue",
        result.id,
        result.issueNumber,
      ),
    );

    revalidatePath(ISSUE_PATH);
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error) {
    const t = await getTranslator();
    const message =
      error instanceof Error && error.message.includes("Insufficient stock")
        ? t("goodsIssue.validation.quantityExceedsStock")
        : t("goodsIssue.errors.createFailed");
    return handleActionError(error, message) as ActionResult<{
      id: string;
      issueNumber: string;
    }>;
  }
}

export async function completeGoodsIssueAction(
  issueId: string,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const existing = await getGoodsIssueById(organizationId, issueId);
    await completeGoodsIssue(organizationId, userId, issueId);
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "GOODS_ISSUE",
        "ISSUE",
        "GoodsIssue",
        issueId,
        existing?.issueNumber ?? issueId,
      ),
    );
    revalidatePath(ISSUE_PATH);
    revalidatePath(`${ISSUE_PATH}/${issueId}`);
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    const message =
      error instanceof Error && error.message.includes("Insufficient stock")
        ? t("goodsIssue.validation.quantityExceedsStock")
        : t("goodsIssue.errors.completeFailed");
    return handleActionError(error, message);
  }
}

export async function deleteGoodsIssueAction(
  issueId: string,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const existing = await getGoodsIssueById(organizationId, issueId);
    await deleteGoodsIssue(organizationId, issueId);
    const user = await getAuditUserContext();
    if (existing) {
      await logAudit(
        user.organizationId,
        user.userId,
        user.userName,
        auditInventory(
          "GOODS_ISSUE",
          "DELETE",
          "GoodsIssue",
          issueId,
          existing.issueNumber,
        ),
      );
    }
    revalidatePath(ISSUE_PATH);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("goodsIssue.errors.deleteFailed"));
  }
}

export async function exportGoodsIssuesExcelAction(): Promise<
  ActionResult<{ base64: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const issues = await exportAllIssues(organizationId);
    const buffer = exportIssuesToExcel(issues);
    return {
      success: true,
      data: {
        base64: buffer.toString("base64"),
        fileName: `goods-issues-${new Date().toISOString().slice(0, 10)}.xlsx`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsIssue.errors.exportFailed"),
    ) as ActionResult<{ base64: string; fileName: string }>;
  }
}

export async function exportGoodsIssuesPdfAction(): Promise<
  ActionResult<{ html: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const issues = await exportAllIssues(organizationId);
    const html = exportIssuesToPdfHtml(issues);
    return {
      success: true,
      data: {
        html,
        fileName: `goods-issues-${new Date().toISOString().slice(0, 10)}.pdf`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsIssue.errors.exportFailed"),
    ) as ActionResult<{ html: string; fileName: string }>;
  }
}

export async function fetchAllowNegativeStockAction(): Promise<
  ActionResult<{ allowNegativeStock: boolean }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const allowNegativeStock =
      await getOrganizationAllowNegativeStock(organizationId);
    return { success: true, data: { allowNegativeStock } };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsIssue.errors.loadFailed"),
    ) as ActionResult<{ allowNegativeStock: boolean }>;
  }
}

export async function updateAllowNegativeStockAction(
  allowNegativeStock: boolean,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    await updateOrganizationAllowNegativeStock(organizationId, allowNegativeStock);
    revalidatePath("/settings");
    revalidatePath(ISSUE_PATH);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("goodsIssue.errors.settingsFailed"));
  }
}

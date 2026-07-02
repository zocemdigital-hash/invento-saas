"use server";

import { UserRole } from "@prisma/client";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
  requireUserProfile,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  canViewFullAuditLog,
  exportAuditLogs,
  getAuditFormOptions,
  getAuditLogs,
  parseAuditSearchParams,
} from "@/services/audit.service";
import {
  exportAuditLogsToCsv,
  exportAuditLogsToExcel,
  exportAuditLogsToPdfHtml,
} from "@/services/audit-export.service";
import { getOrganizationForExport } from "@/services/purchase-orders.service";
import type { ActionResult } from "@/types/action-result";

async function getTranslator() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  return createTranslator(dictionary);
}

function handleError(error: unknown, fallback: string): ActionResult {
  if (error instanceof AuthError) return { success: false, error: "Unauthorized" };
  if (error instanceof OrganizationAccessError)
    return { success: false, error: fallback };
  return { success: false, error: fallback };
}

async function getViewer() {
  const profile = await requireUserProfile();
  return {
    organizationId: profile.organizationId,
    userId: profile.userId,
    role: profile.role,
  };
}

export async function exportAuditExcelAction(
  searchParams: Record<string, string | undefined>,
): Promise<ActionResult<{ base64: string; fileName: string }>> {
  try {
    const t = await getTranslator();
    const viewer = await getViewer();
    if (!canViewFullAuditLog(viewer.role) && viewer.role !== UserRole.EMPLOYEE) {
      return { success: false, error: t("auditLog.errors.accessDenied") };
    }
    const filters = parseAuditSearchParams(searchParams);
    const logs = await exportAuditLogs(
      viewer.organizationId,
      filters,
      viewer.userId,
      viewer.role,
    );
    const buffer = exportAuditLogsToExcel(logs);
    return {
      success: true,
      data: {
        base64: buffer.toString("base64"),
        fileName: `audit-log-${new Date().toISOString().slice(0, 10)}.xlsx`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleError(error, t("auditLog.errors.exportFailed")) as ActionResult<{
      base64: string;
      fileName: string;
    }>;
  }
}

export async function exportAuditCsvAction(
  searchParams: Record<string, string | undefined>,
): Promise<ActionResult<{ csv: string; fileName: string }>> {
  try {
    const t = await getTranslator();
    const viewer = await getViewer();
    const filters = parseAuditSearchParams(searchParams);
    const logs = await exportAuditLogs(
      viewer.organizationId,
      filters,
      viewer.userId,
      viewer.role,
    );
    return {
      success: true,
      data: {
        csv: exportAuditLogsToCsv(logs),
        fileName: `audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleError(error, t("auditLog.errors.exportFailed")) as ActionResult<{
      csv: string;
      fileName: string;
    }>;
  }
}

export async function exportAuditPdfAction(
  searchParams: Record<string, string | undefined>,
): Promise<ActionResult<{ html: string; fileName: string }>> {
  try {
    const t = await getTranslator();
    const viewer = await getViewer();
    const filters = parseAuditSearchParams(searchParams);
    const [logs, org] = await Promise.all([
      exportAuditLogs(viewer.organizationId, filters, viewer.userId, viewer.role),
      getOrganizationForExport(viewer.organizationId),
    ]);
    const html = exportAuditLogsToPdfHtml(logs, org?.name ?? "Organization");
    return {
      success: true,
      data: {
        html,
        fileName: `audit-log-${new Date().toISOString().slice(0, 10)}.html`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleError(error, t("auditLog.errors.exportFailed")) as ActionResult<{
      html: string;
      fileName: string;
    }>;
  }
}

export async function fetchAuditLogsAction(
  searchParams: Record<string, string | undefined>,
) {
  const viewer = await getViewer();
  const filters = parseAuditSearchParams(searchParams);
  return getAuditLogs(
    viewer.organizationId,
    filters,
    viewer.userId,
    viewer.role,
  );
}

export async function fetchAuditFormOptionsAction() {
  const organizationId = await requireOrganizationId();
  return getAuditFormOptions(organizationId);
}

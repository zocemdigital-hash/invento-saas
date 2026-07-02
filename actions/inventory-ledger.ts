"use server";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  exportLedgerToExcel,
  exportLedgerToPdfHtml,
} from "@/services/inventory-export.service";
import {
  exportLedgerEntries,
  getInventoryLedger,
  getLedgerFilterOptions,
  parseLedgerSearchParams,
} from "@/services/inventory-ledger.service";
import type { LedgerEntry } from "@/types/inventory-ledger";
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
  console.error(error);
  return { success: false, error: fallback };
}

export async function fetchInventoryLedgerAction(searchParams: {
  page?: string;
  q?: string;
  type?: string;
  location?: string;
  referenceType?: string;
  dateFrom?: string;
  dateTo?: string;
  order?: string;
}): Promise<
  ActionResult<Awaited<ReturnType<typeof getInventoryLedger>>>
> {
  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseLedgerSearchParams(searchParams);
    const data = await getInventoryLedger({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("inventoryLedger.errors.loadFailed"),
    ) as ActionResult<Awaited<ReturnType<typeof getInventoryLedger>>>;
  }
}

export async function fetchLedgerFilterOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getLedgerFilterOptions(organizationId);
    return { success: true as const, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("inventoryLedger.errors.loadFailed"));
  }
}

export async function exportInventoryLedgerExcelAction(): Promise<
  ActionResult<{ base64: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const entries: LedgerEntry[] = await exportLedgerEntries(organizationId);
    const buffer = exportLedgerToExcel(entries);
    return {
      success: true,
      data: {
        base64: buffer.toString("base64"),
        fileName: `inventory-ledger-${new Date().toISOString().slice(0, 10)}.xlsx`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("inventoryLedger.errors.exportFailed"),
    ) as ActionResult<{ base64: string; fileName: string }>;
  }
}

export async function exportInventoryLedgerPdfAction(): Promise<
  ActionResult<{ html: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const entries: LedgerEntry[] = await exportLedgerEntries(organizationId);
    const html = exportLedgerToPdfHtml(entries);
    return {
      success: true,
      data: {
        html,
        fileName: `inventory-ledger-${new Date().toISOString().slice(0, 10)}.pdf`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("inventoryLedger.errors.exportFailed"),
    ) as ActionResult<{ html: string; fileName: string }>;
  }
}

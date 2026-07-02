"use server";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
} from "@/lib/auth/session";
import { resolveAiPageContext } from "@/lib/ai/resolve-page-context";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  askAiCopilot,
  getAiDashboardInsights,
  getAiHomeBriefing,
  getAiPageSuggestions,
  getAiQuickActions,
  suggestPurchaseOrder,
  summarizeReceiptImport,
} from "@/services/ai/copilot.service";
import type { ActionResult } from "@/types/action-result";
import type {
  AiBriefing,
  AiDashboardInsight,
  AiImportSummary,
  AiMessageBlock,
  AiPurchaseSuggestion,
  AiQuickAction,
  AiSuggestion,
} from "@/types/ai-copilot";

async function getT() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  return createTranslator(dictionary);
}

function handleError(error: unknown, fallback: string): ActionResult<never> {
  if (error instanceof AuthError) {
    return { success: false, error: "Unauthorized" };
  }
  if (error instanceof OrganizationAccessError) {
    return { success: false, error: fallback };
  }
  console.error(error);
  return { success: false, error: fallback };
}

export async function fetchAiBriefingAction(): Promise<ActionResult<AiBriefing>> {
  try {
    const t = await getT();
    const organizationId = await requireOrganizationId();
    const data = await getAiHomeBriefing(organizationId, t);
    return { success: true, data };
  } catch (error) {
    const t = await getT();
    return handleError(error, t("aiCopilot.errors.loadFailed"));
  }
}

export async function fetchAiInsightsAction(): Promise<
  ActionResult<AiDashboardInsight[]>
> {
  try {
    const t = await getT();
    const organizationId = await requireOrganizationId();
    const data = await getAiDashboardInsights(organizationId, t);
    return { success: true, data };
  } catch (error) {
    const t = await getT();
    return handleError(error, t("aiCopilot.errors.loadFailed"));
  }
}

export async function fetchAiSuggestionsAction(
  pathname: string,
): Promise<ActionResult<AiSuggestion[]>> {
  try {
    await requireOrganizationId();
    const page = resolveAiPageContext(pathname);
    const data = getAiPageSuggestions(page);
    return { success: true, data };
  } catch (error) {
    const t = await getT();
    return handleError(error, t("aiCopilot.errors.loadFailed"));
  }
}

export async function askAiCopilotAction(input: {
  queryId: string;
  pathname: string;
}): Promise<ActionResult<AiMessageBlock[]>> {
  try {
    const t = await getT();
    const organizationId = await requireOrganizationId();
    const page = resolveAiPageContext(input.pathname);
    const data = await askAiCopilot(
      organizationId,
      input.queryId,
      page,
      t,
    );
    return { success: true, data };
  } catch (error) {
    const t = await getT();
    return handleError(error, t("aiCopilot.errors.askFailed"));
  }
}

export async function fetchPurchaseSuggestionsAction(): Promise<
  ActionResult<AiPurchaseSuggestion[]>
> {
  try {
    const t = await getT();
    const organizationId = await requireOrganizationId();
    const data = await suggestPurchaseOrder(organizationId, t);
    return { success: true, data };
  } catch (error) {
    const t = await getT();
    return handleError(error, t("aiCopilot.errors.loadFailed"));
  }
}

export async function fetchAiQuickActionsAction(): Promise<
  ActionResult<AiQuickAction[]>
> {
  try {
    await requireOrganizationId();
    return { success: true, data: getAiQuickActions() };
  } catch (error) {
    const t = await getT();
    return handleError(error, t("aiCopilot.errors.loadFailed"));
  }
}

export async function fetchImportSummaryAction(stats: {
  imported: number;
  newProducts: number;
  priceIncreases?: number;
  priceDecreases?: number;
}): Promise<ActionResult<AiImportSummary>> {
  try {
    const t = await getT();
    await requireOrganizationId();
    const data = await summarizeReceiptImport(
      {
        imported: stats.imported,
        newProducts: stats.newProducts,
        priceIncreases: stats.priceIncreases ?? 0,
        priceDecreases: stats.priceDecreases ?? 0,
      },
      t,
    );
    return { success: true, data };
  } catch (error) {
    const t = await getT();
    return handleError(error, t("aiCopilot.errors.loadFailed"));
  }
}

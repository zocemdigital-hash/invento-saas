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
  getDashboardLayout,
  saveDashboardLayout,
  searchDashboard,
} from "@/services/dashboard.service";
import type { DashboardLayoutConfig, DashboardSearchResult } from "@/types/dashboard";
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

export async function searchDashboardAction(
  query: string,
): Promise<ActionResult<DashboardSearchResult>> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await searchDashboard(organizationId, query);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("dashboard.errors.loadFailed"),
    ) as ActionResult<DashboardSearchResult>;
  }
}

export async function fetchDashboardLayoutAction(): Promise<
  ActionResult<DashboardLayoutConfig>
> {
  try {
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const data = await getDashboardLayout(userId, organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("dashboard.errors.loadFailed"),
    ) as ActionResult<DashboardLayoutConfig>;
  }
}

export async function saveDashboardLayoutAction(
  config: DashboardLayoutConfig,
): Promise<ActionResult> {
  try {
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    await saveDashboardLayout(userId, organizationId, config);
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("dashboard.errors.saveFailed"));
  }
}

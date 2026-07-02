"use server";

import { revalidatePath } from "next/cache";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
  requireOwnerProfile,
  requireUserId,
} from "@/lib/auth/session";
import { revalidateAfterInventoryChange } from "@/lib/revalidate/dashboard";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  clearDemoData,
  DemoDataError,
  exportDemoDataSummary,
  getDemoDataStatistics,
  hasDemoData,
  loadDemoData,
  resetInventoryData,
  type DemoDataStatistics,
} from "@/services/demo-data.service";
import type { ActionResult } from "@/types/action-result";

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
  if (error instanceof DemoDataError) {
    return { success: false, error: error.message };
  }
  if (error instanceof OrganizationAccessError) {
    return { success: false, error: fallback };
  }
  if (error instanceof Error && error.message) {
    return { success: false, error: error.message };
  }
  return { success: false, error: fallback };
}

export async function getDemoDataStatusAction(): Promise<
  ActionResult<{ hasDemoData: boolean }>
> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    const demoLoaded = await hasDemoData(organizationId);
    return { success: true, data: { hasDemoData: demoLoaded } };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("settings.demo.errors.statusFailed"));
  }
}

export async function loadDemoDataAction(): Promise<
  ActionResult<{ productsCreated: number }>
> {
  try {
    await getTranslator();
    const profile = await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    const result = await loadDemoData({
      organizationId,
      userId,
      userName: profile.userId,
    });

    revalidatePath("/dashboard");
    revalidatePath("/welcome");
    revalidatePath("/settings");
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/suppliers");
    revalidatePath("/dashboard/inventory", "layout");
    revalidateAfterInventoryChange(organizationId);

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("settings.demo.errors.loadFailed"));
  }
}

export async function clearDemoDataAction(): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await clearDemoData(organizationId);

    revalidatePath("/dashboard");
    revalidatePath("/welcome");
    revalidatePath("/settings");
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/suppliers");
    revalidatePath("/dashboard/inventory", "layout");

    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("settings.demo.errors.clearFailed"));
  }
}

export async function resetInventoryDataAction(): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await resetInventoryData(organizationId);

    revalidatePath("/dashboard");
    revalidatePath("/welcome");
    revalidatePath("/settings");
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/suppliers");
    revalidatePath("/dashboard/inventory", "layout");

    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("settings.demo.errors.resetFailed"));
  }
}

export async function getDemoDataStatisticsAction(): Promise<
  ActionResult<DemoDataStatistics>
> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    const statistics = await getDemoDataStatistics(organizationId);
    return { success: true, data: statistics };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("settings.demo.errors.statusFailed"));
  }
}

export async function importDemoDataAction(
  jsonContent: string,
): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const profile = await requireOwnerProfile();

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonContent);
    } catch {
      throw new DemoDataError("Invalid JSON file.");
    }

    if (
      typeof parsed !== "object" ||
      parsed == null ||
      !("statistics" in parsed)
    ) {
      throw new DemoDataError("Unrecognized demo data export format.");
    }

    if (await hasDemoData(organizationId)) {
      throw new DemoDataError("Demo data already loaded. Clear demo data first.");
    }

    await loadDemoData({
      organizationId,
      userId,
      userName: profile.userId,
    });

    revalidatePath("/dashboard");
    revalidatePath("/welcome");
    revalidatePath("/settings");
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/suppliers");
    revalidatePath("/dashboard/inventory", "layout");

    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("settings.demo.errors.importFailed"));
  }
}
export async function exportDemoDataAction(): Promise<ActionResult<string>> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    const json = await exportDemoDataSummary(organizationId);
    return { success: true, data: json };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("settings.demo.errors.exportFailed"));
  }
}

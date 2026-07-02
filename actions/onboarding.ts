"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
  requireOwnerProfile,
  requireUserId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { DemoDataError, loadDemoData } from "@/services/demo-data.service";
import { completeOnboardingEmpty } from "@/services/onboarding.service";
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

function revalidateApp() {
  revalidatePath("/dashboard");
  revalidatePath("/welcome");
  revalidatePath("/settings");
  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard/suppliers");
  revalidatePath("/dashboard/inventory", "layout");
}

export async function startWithDemoDataAction(): Promise<ActionResult> {
  try {
    const profile = await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    await loadDemoData({
      organizationId,
      userId,
      userName: profile.userId,
    });

    revalidateApp();
    redirect("/dashboard");
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") {
      throw error;
    }
    const t = await getTranslator();
    return handleActionError(error, t("onboarding.errors.demoFailed"));
  }
}

export async function startWithEmptyDatabaseAction(): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await completeOnboardingEmpty(organizationId);

    revalidateApp();
    redirect("/dashboard");
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") {
      throw error;
    }
    const t = await getTranslator();
    return handleActionError(error, t("onboarding.errors.emptyFailed"));
  }
}

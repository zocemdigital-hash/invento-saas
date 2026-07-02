"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { requireOrganizationId, requireUserId } from "@/lib/auth/session";
import { isValidLocale, type Locale } from "@/lib/i18n/config";
import { LOCALE_COOKIE } from "@/lib/i18n/locale-cookie";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/types/action-result";

export async function setLocaleAction(locale: Locale): Promise<ActionResult> {
  if (!isValidLocale(locale)) {
    return { success: false, error: "Invalid locale" };
  }

  try {
    const cookieStore = await cookies();
    cookieStore.set(LOCALE_COOKIE, locale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });

    try {
      const userId = await requireUserId();
      const organizationId = await requireOrganizationId();
      await prisma.userProfile.updateMany({
        where: { userId, organizationId },
        data: { locale },
      });
    } catch {
      // User may not be fully onboarded yet
    }

    revalidatePath("/", "layout");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update language" };
  }
}

import { auth } from "@clerk/nextjs/server";

import {
  defaultLocale,
  type Locale,
} from "@/lib/i18n/config";
import { prisma } from "@/lib/prisma";

export async function getLocaleForUser(
  userId: string,
  organizationId: string,
): Promise<Locale> {
  const profile = await prisma.userProfile.findFirst({
    where: { userId, organizationId },
    select: { locale: true },
  });

  if (profile?.locale === "hr") {
    return "hr";
  }

  return defaultLocale;
}

async function getLocaleFromUserProfile(): Promise<Locale | null> {
  try {
    const { userId } = await auth();
    if (!userId) return null;

    const profile = await prisma.userProfile.findFirst({
      where: { userId },
      select: { locale: true, organizationId: true },
      orderBy: { createdAt: "asc" },
    });

    if (!profile) return null;

    if (profile.locale === "hr") {
      return "hr";
    }

    if (profile.organizationId) {
      return getLocaleForUser(userId, profile.organizationId);
    }
  } catch {
    // Auth unavailable during static generation or public routes
  }

  return null;
}

/**
 * Resolves UI locale. English is the default for all users unless they
 * explicitly chose Croatian in Settings (profile.locale === "hr").
 * Cookies and legacy headers are ignored to prevent stale HR sessions.
 */
export async function getLocale(): Promise<Locale> {
  const fromProfile = await getLocaleFromUserProfile();
  if (fromProfile) return fromProfile;

  return defaultLocale;
}

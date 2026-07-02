import { cookies } from "next/headers";

import type { Locale } from "@/lib/i18n/config";
import { LOCALE_COOKIE } from "@/lib/i18n/locale-cookie";

export async function syncLocaleCookie(locale: Locale): Promise<void> {
  const cookieStore = await cookies();
  if (cookieStore.get(LOCALE_COOKIE)?.value === locale) {
    return;
  }

  cookieStore.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

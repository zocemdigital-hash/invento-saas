import type { Locale } from "@/lib/i18n/config";
import { defaultLocale } from "@/lib/i18n/config";
import type { Dictionary } from "@/types/i18n";
import enMessages from "@/messages/en.json";
import hrMessages from "@/messages/hr.json";

const dictionaries: Record<Locale, Dictionary> = {
  hr: hrMessages,
  en: enMessages,
};

function resolveDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[defaultLocale];
}

export function getDictionary(locale: Locale): Dictionary {
  return resolveDictionary(locale);
}

/** Async alias kept for existing server component call sites. */
export async function getDictionaryAsync(locale: Locale): Promise<Dictionary> {
  return resolveDictionary(locale);
}

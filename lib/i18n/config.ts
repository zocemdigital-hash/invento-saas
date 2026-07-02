export const locales = ["en", "hr"] as const;

export type Locale = (typeof locales)[number];

/** English is the product default. Croatian is opt-in via Settings only. */
export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  en: "English",
  hr: "Hrvatski",
};

export const localeFlags: Record<Locale, string> = {
  en: "🇬🇧",
  hr: "🇭🇷",
};

export function isValidLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function getIntlLocale(locale: Locale): string {
  return locale === "hr" ? "hr-HR" : "en-US";
}

export function getDefaultCurrency(locale: Locale): string {
  return locale === "hr" ? "EUR" : "USD";
}

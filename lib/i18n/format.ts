import {
  defaultLocale,
  getDefaultCurrency,
  getIntlLocale,
  isValidLocale,
  type Locale,
} from "@/lib/i18n/config";

export function resolveClientLocale(): Locale {
  if (typeof document === "undefined") return defaultLocale;
  const lang = document.documentElement.lang;
  return isValidLocale(lang) ? lang : defaultLocale;
}

export function formatCurrency(
  value: number,
  locale: Locale = defaultLocale,
  currency?: string,
): string {
  const curr = currency ?? getDefaultCurrency(locale);
  return new Intl.NumberFormat(getIntlLocale(locale), {
    style: "currency",
    currency: curr,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(
  value: Date | string,
  locale: Locale = defaultLocale,
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatDateTime(
  value: Date | string,
  locale: Locale = defaultLocale,
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatNumber(
  value: number,
  locale: Locale = defaultLocale,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(getIntlLocale(locale), options).format(value);
}

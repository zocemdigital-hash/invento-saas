"use client";

import {
  formatCurrency as formatCurrencyIntl,
  formatDate as formatDateIntl,
  formatDateTime as formatDateTimeIntl,
  formatNumber as formatNumberIntl,
  resolveClientLocale,
} from "@/lib/i18n/format";

export function formatCurrency(value: number, currency?: string): string {
  return formatCurrencyIntl(value, resolveClientLocale(), currency);
}

export function formatDate(value: Date | string): string {
  return formatDateIntl(value, resolveClientLocale());
}

export function formatDateTime(value: Date | string): string {
  return formatDateTimeIntl(value, resolveClientLocale());
}

export function formatNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return formatNumberIntl(value, resolveClientLocale(), options);
}

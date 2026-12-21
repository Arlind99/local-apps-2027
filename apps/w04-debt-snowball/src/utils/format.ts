import type { Language } from '@local-apps/ui';
import type { Currency } from '../db';

export function formatCurrency(
  amount: number,
  currency: Currency,
  language: Language,
): string {
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatMonthYear(
  monthStr: string,
  language: Language,
): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthStr);
  if (!match) {
    return monthStr;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
  }).format(date);
}

export function parseDecimalInput(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) {
    return NaN;
  }
  return Number(normalized);
}

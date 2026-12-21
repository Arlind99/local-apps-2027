import type { Language } from '@local-apps/ui';
import {
  CURRENCIES,
  type BillingCycle,
  type Currency,
  type Subscription,
} from './db';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseLocalDate(dateStr: string): Date {
  const match = DATE_RE.exec(dateStr);
  if (!match) {
    return new Date(NaN);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day);
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

export function isValidDateString(dateStr: string): boolean {
  const match = DATE_RE.exec(dateStr);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function getDaysUntil(dateStr: string): number {
  const target = parseLocalDate(dateStr);
  if (Number.isNaN(target.getTime())) {
    return Number.POSITIVE_INFINITY;
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

/**
 * Advances a YYYY-MM-DD billing date by 1 month or 1 year, clamping end-of-month days
 * (e.g. Jan 31 -> Feb 28/29, Feb 29 -> Feb 28 on non-leap years).
 */
export function advanceBillingDate(
  dateStr: string,
  cycle: BillingCycle,
): string {
  const match = DATE_RE.exec(dateStr);
  if (!match) {
    return getTodayDateString();
  }

  let year = Number(match[1]);
  let month = Number(match[2]); // 1-12
  const day = Number(match[3]);

  if (cycle === 'yearly') {
    year += 1;
  } else {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  const daysInTargetMonth = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(day, daysInTargetMonth);
  return formatLocalDate(new Date(year, month - 1, clampedDay));
}

export function getMonthlyEquivalent(sub: Subscription): number {
  return sub.billingCycle === 'monthly' ? sub.price : sub.price / 12;
}

export function getYearlyEquivalent(sub: Subscription): number {
  return sub.billingCycle === 'yearly' ? sub.price : sub.price * 12;
}

export interface CurrencyTotals {
  currency: Currency;
  monthly: number;
  yearly: number;
  count: number;
}

export function calculateCurrencyTotals(
  subscriptions: Subscription[],
): CurrencyTotals[] {
  const map = new Map<Currency, CurrencyTotals>();

  for (const sub of subscriptions) {
    if (!sub.active) {
      continue;
    }
    const existing = map.get(sub.currency) ?? {
      currency: sub.currency,
      monthly: 0,
      yearly: 0,
      count: 0,
    };
    existing.monthly += getMonthlyEquivalent(sub);
    existing.yearly += getYearlyEquivalent(sub);
    existing.count += 1;
    map.set(sub.currency, existing);
  }

  return CURRENCIES.filter((currency) => map.has(currency)).map(
    (currency) => map.get(currency)!,
  );
}

export function getNextUpcoming(
  subscriptions: Subscription[],
): Subscription | null {
  const activeSubs = subscriptions.filter((sub) => sub.active);
  if (activeSubs.length === 0) {
    return null;
  }

  return activeSubs.reduce((earliest, current) =>
    current.nextBillingDate < earliest.nextBillingDate ? current : earliest,
  );
}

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

export function formatDisplayDate(
  dateStr: string,
  language: Language,
): string {
  const date = parseLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) {
    return dateStr;
  }
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export type DueStatus = 'overdue' | 'today' | 'soon' | 'normal';

export function getDueStatus(daysUntil: number): DueStatus {
  if (daysUntil < 0) return 'overdue';
  if (daysUntil === 0) return 'today';
  if (daysUntil <= 7) return 'soon';
  return 'normal';
}

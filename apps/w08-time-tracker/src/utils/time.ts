import type { Language } from '@local-apps/ui';
import type { Currency } from '../db';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

/**
 * Returns local YYYY-MM-DD for Monday of the current week.
 */
export function getWeekStartKey(reference: Date = new Date()): string {
  const date = new Date(
    reference.getFullYear(),
    reference.getMonth(),
    reference.getDate(),
  );
  const dowMon0 = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - dowMon0);
  return formatDateKey(date);
}

/**
 * Returns local YYYY-MM-DD for the 1st of the current month.
 */
export function getMonthStartKey(reference: Date = new Date()): string {
  return formatDateKey(
    new Date(reference.getFullYear(), reference.getMonth(), 1),
  );
}

export function formatClockHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

export function formatDurationShort(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe < 60) {
    return `${safe}s`;
  }
  const totalMinutes = Math.floor(safe / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function formatTimeHHMM(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '00:00';
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDayHeading(
  dateKey: string,
  language: Language,
  todayLabel: string,
  yesterdayLabel: string,
): string {
  const today = new Date();
  const todayKey = formatDateKey(today);
  if (dateKey === todayKey) {
    return todayLabel;
  }
  const yesterday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 1,
  );
  if (dateKey === formatDateKey(yesterday)) {
    return yesterdayLabel;
  }
  const date = parseDateKey(dateKey);
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year:
      date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  }).format(date);
}

export function combineLocalDateAndTime(dateKey: string, hhmm: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}

export function calculateAmount(
  durationSeconds: number,
  hourlyRateSnapshot: number,
  billable: boolean,
): number {
  if (!billable || durationSeconds <= 0 || hourlyRateSnapshot <= 0) {
    return 0;
  }
  return roundMoney((durationSeconds / 3600) * hourlyRateSnapshot);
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

export function parseDecimalInput(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return NaN;
  return Number(normalized);
}

export function getElapsedSeconds(startIso: string, nowMs: number = Date.now()): number {
  const startMs = new Date(startIso).getTime();
  if (Number.isNaN(startMs)) return 0;
  return Math.max(0, Math.floor((nowMs - startMs) / 1000));
}

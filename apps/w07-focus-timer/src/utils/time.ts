import type { Language } from '@local-apps/ui';
import type { FocusSession } from '../db';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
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

export function addDaysToKey(key: string, delta: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + delta);
  return formatDateKey(date);
}

export function getRecentDates(
  days: number,
  endKey: string = getTodayKey(),
): string[] {
  const safeDays = Math.max(1, Math.floor(days));
  const result: string[] = [];
  for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
    result.push(addDaysToKey(endKey, -offset));
  }
  return result;
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function formatFocusDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe === 0) return '0m';
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatTimeShort(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateShort(key: string, language: Language): string {
  const date = parseDateKey(key);
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export interface WeeklyDayPoint {
  dateKey: string;
  weekdayIndex: number; // 0=Mon..6=Sun
  minutes: number;
  sessions: number;
  isToday: boolean;
}

export function getDayOfWeekMon0(key: string): number {
  return (parseDateKey(key).getDay() + 6) % 7;
}

export function computeWeeklyChartData(
  sessions: FocusSession[],
  todayKey: string = getTodayKey(),
): WeeklyDayPoint[] {
  const dates = getRecentDates(7, todayKey);
  const buckets = new Map<string, { minutes: number; sessions: number }>();

  for (const dateKey of dates) {
    buckets.set(dateKey, { minutes: 0, sessions: 0 });
  }

  for (const session of sessions) {
    if (session.mode !== 'focus') continue;
    const bucket = buckets.get(session.date);
    if (!bucket) continue;
    bucket.minutes += session.durationMinutes;
    bucket.sessions += 1;
  }

  return dates.map((dateKey) => {
    const bucket = buckets.get(dateKey)!;
    return {
      dateKey,
      weekdayIndex: getDayOfWeekMon0(dateKey),
      minutes: Math.round(bucket.minutes),
      sessions: bucket.sessions,
      isToday: dateKey === todayKey,
    };
  });
}

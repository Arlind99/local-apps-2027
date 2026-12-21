import type { Language } from '@local-apps/ui';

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

/**
 * Returns 0 for Monday through 6 for Sunday in local time.
 */
export function getDayOfWeekMon0(key: string): number {
  const day = parseDateKey(key).getDay();
  return (day + 6) % 7;
}

/**
 * Returns chronological `YYYY-MM-DD` keys ending at `endKey` (inclusive).
 */
export function getRecentDates(
  days: number,
  endKey: string = getTodayKey(),
): string[] {
  const safeDays = Math.max(0, Math.floor(days));
  const result: string[] = [];
  for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
    result.push(addDaysToKey(endKey, -offset));
  }
  return result;
}

/**
 * Builds Monday-aligned week columns (each containing 7 entries, Mon..Sun).
 * Dates after `endKey` in the final column are returned as `null`.
 */
export function getAlignedHeatmapWeeks(
  weeksCount: number,
  endKey: string = getTodayKey(),
): (string | null)[][] {
  const safeWeeks = Math.max(1, Math.floor(weeksCount));
  const endDow = getDayOfWeekMon0(endKey);
  const currentWeekMonday = addDaysToKey(endKey, -endDow);
  const firstMonday = addDaysToKey(currentWeekMonday, -(safeWeeks - 1) * 7);

  const weeks: (string | null)[][] = [];
  for (let w = 0; w < safeWeeks; w += 1) {
    const column: (string | null)[] = [];
    for (let d = 0; d < 7; d += 1) {
      const key = addDaysToKey(firstMonday, w * 7 + d);
      column.push(key > endKey ? null : key);
    }
    weeks.push(column);
  }
  return weeks;
}

export function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / 86_400_000);
}

export function formatDisplayDate(key: string, language: Language): string {
  const date = parseDateKey(key);
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatMonthShort(key: string, language: Language): string {
  const date = parseDateKey(key);
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, { month: 'short' }).format(date);
}

export interface HabitStats {
  currentStreak: number;
  longestStreak: number;
  totalCheckins: number;
  completionRate: number;
  windowDays: number;
  completedInWindow: number;
}

/**
 * Computes streak & consistency stats strictly using local `YYYY-MM-DD` keys.
 * `currentStreak` counts consecutive days ending today, or yesterday if today
 * has not been checked yet, so active streaks stay intact each morning.
 */
export function computeStats(
  checkinDates: Iterable<string>,
  createdAt: string,
  todayKey: string = getTodayKey(),
): HabitStats {
  const uniqueSet = new Set<string>();
  for (const key of checkinDates) {
    if (key && key <= todayKey) {
      uniqueSet.add(key);
    }
  }

  const totalCheckins = uniqueSet.size;
  if (totalCheckins === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalCheckins: 0,
      completionRate: 0,
      windowDays: getCompletionWindowDays(createdAt, todayKey),
      completedInWindow: 0,
    };
  }

  // Current streak
  let currentStreak = 0;
  let cursor: string | null = uniqueSet.has(todayKey)
    ? todayKey
    : uniqueSet.has(addDaysToKey(todayKey, -1))
      ? addDaysToKey(todayKey, -1)
      : null;

  while (cursor !== null && uniqueSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  // Longest streak
  const sorted = Array.from(uniqueSet).sort();
  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (diffDaysBetweenKeys(sorted[i - 1], sorted[i]) === 1) {
      run += 1;
      if (run > longestStreak) {
        longestStreak = run;
      }
    } else {
      run = 1;
    }
  }

  // Completion rate over last 30 days (or since createdAt if newer)
  const windowDays = getCompletionWindowDays(createdAt, todayKey);
  const windowStartKey = addDaysToKey(todayKey, -(windowDays - 1));
  let completedInWindow = 0;
  for (const key of uniqueSet) {
    if (key >= windowStartKey && key <= todayKey) {
      completedInWindow += 1;
    }
  }
  const completionRate = Math.min(
    100,
    Math.round((completedInWindow / windowDays) * 100),
  );

  return {
    currentStreak,
    longestStreak,
    totalCheckins,
    completionRate,
    windowDays,
    completedInWindow,
  };
}

function getCompletionWindowDays(createdAt: string, todayKey: string): number {
  if (!createdAt || createdAt > todayKey) {
    return 1;
  }
  const ageDays = diffDaysBetweenKeys(createdAt, todayKey) + 1;
  return Math.max(1, Math.min(30, ageDays));
}

export function getIntensityLevel(
  completedCount: number,
  totalActiveHabits: number,
): 0 | 1 | 2 | 3 | 4 {
  if (completedCount <= 0 || totalActiveHabits <= 0) {
    return 0;
  }
  const ratio = completedCount / totalActiveHabits;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

import type { Language } from '@local-apps/ui';
import type { JournalEntry } from '../db';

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

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7); // YYYY-MM
}

export function stepMonth(
  year: number,
  monthZeroIndexed: number,
  delta: number,
): { year: number; month: number } {
  const date = new Date(year, monthZeroIndexed + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function formatLongDate(key: string, language: Language): string {
  const date = parseDateKey(key);
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatShortDate(key: string, language: Language): string {
  const date = parseDateKey(key);
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatMonthYear(
  year: number,
  monthZeroIndexed: number,
  language: Language,
): string {
  const date = new Date(year, monthZeroIndexed, 1);
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export interface CalendarCell {
  dateKey: string | null;
  dayNumber: number | null;
}

/**
 * Returns a Monday-first month grid padded with nulls so rows always have 7 cells.
 */
export function getMonthCalendarCells(
  year: number,
  monthZeroIndexed: number,
): CalendarCell[] {
  const firstDay = new Date(year, monthZeroIndexed, 1);
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const leadingBlanks = (firstDay.getDay() + 6) % 7; // Mon=0..Sun=6

  const cells: CalendarCell[] = [];
  for (let i = 0; i < leadingBlanks; i += 1) {
    cells.push({ dateKey: null, dayNumber: null });
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      dateKey: `${year}-${pad2(monthZeroIndexed + 1)}-${pad2(day)}`,
      dayNumber: day,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ dateKey: null, dayNumber: null });
  }
  return cells;
}

export function hasEntryContent(
  draft: Pick<
    JournalEntry,
    'gratefulFor' | 'highlight' | 'tomorrowFocus' | 'mood' | 'favorite'
  >,
): boolean {
  return Boolean(
    draft.gratefulFor.trim() ||
      draft.highlight.trim() ||
      draft.tomorrowFocus.trim() ||
      draft.mood ||
      draft.favorite,
  );
}

/**
 * Consecutive days ending today (or yesterday if today isn't written yet).
 */
export function computeJournalStreak(
  entryDates: Iterable<string>,
  todayKey: string = getTodayKey(),
): number {
  const unique = new Set<string>();
  for (const key of entryDates) {
    if (key && key <= todayKey) {
      unique.add(key);
    }
  }
  if (unique.size === 0) return 0;

  let cursor: string | null = unique.has(todayKey)
    ? todayKey
    : unique.has(addDaysToKey(todayKey, -1))
      ? addDaysToKey(todayKey, -1)
      : null;

  let streak = 0;
  while (cursor !== null && unique.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

export function entryMatchesQuery(entry: JournalEntry, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  return (
    entry.date.toLowerCase().includes(query) ||
    entry.gratefulFor.toLowerCase().includes(query) ||
    entry.highlight.toLowerCase().includes(query) ||
    entry.tomorrowFocus.toLowerCase().includes(query)
  );
}

export interface TextSegment {
  text: string;
  match: boolean;
}

export function splitHighlightSegments(
  text: string,
  rawQuery: string,
): TextSegment[] {
  const query = rawQuery.trim();
  if (!query || !text) {
    return [{ text, match: false }];
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const segments: TextSegment[] = [];
  let start = 0;
  let index = lowerText.indexOf(lowerQuery, start);

  while (index !== -1) {
    if (index > start) {
      segments.push({ text: text.slice(start, index), match: false });
    }
    segments.push({
      text: text.slice(index, index + query.length),
      match: true,
    });
    start = index + query.length;
    index = lowerText.indexOf(lowerQuery, start);
  }

  if (start < text.length) {
    segments.push({ text: text.slice(start), match: false });
  }
  return segments;
}

import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w09-daily-journal';

export const MOODS = ['great', 'good', 'neutral', 'tough'] as const;
export type JournalMood = (typeof MOODS)[number];

export interface MoodMeta {
  emoji: string;
  activeClass: string;
  dotClass: string;
  badgeClass: string;
}

export const MOOD_META: Record<JournalMood, MoodMeta> = {
  great: {
    emoji: '😄',
    activeClass:
      'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/30 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-200',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    badgeClass:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  good: {
    emoji: '🙂',
    activeClass:
      'border-sky-500 bg-sky-50 text-sky-800 ring-2 ring-sky-500/30 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200',
    dotClass: 'bg-sky-500 dark:bg-sky-400',
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  neutral: {
    emoji: '😐',
    activeClass:
      'border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-500/30 dark:border-amber-400 dark:bg-amber-950/60 dark:text-amber-200',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    badgeClass:
      'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  tough: {
    emoji: '😔',
    activeClass:
      'border-rose-500 bg-rose-50 text-rose-800 ring-2 ring-rose-500/30 dark:border-rose-400 dark:bg-rose-950/60 dark:text-rose-200',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
    badgeClass:
      'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
};

export interface JournalEntry {
  id?: number;
  date: string; // unique local YYYY-MM-DD
  gratefulFor: string;
  highlight: string;
  tomorrowFocus: string;
  mood?: JournalMood;
  favorite?: boolean;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export class DailyJournalDatabase extends Dexie {
  entries!: Table<JournalEntry, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      entries: '++id, &date, favorite, mood, updatedAt',
    });
  }
}

export const db = new DailyJournalDatabase();

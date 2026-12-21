import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w06-habit-tracker';

export const HABIT_COLORS = [
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
  'teal',
] as const;

export type HabitColor = (typeof HABIT_COLORS)[number];

export const HABIT_ICONS = [
  '🔥',
  '💪',
  '📚',
  '💧',
  '🏃',
  '🧘',
  '🎯',
  '✍️',
  '🍎',
  '😴',
  '💻',
  '🎵',
  '🌱',
  '🧠',
  '🧹',
  '🚶',
] as const;

export interface HabitColorStyle {
  dot: string;
  solidBg: string;
  solidBgHover: string;
  softBg: string;
  softText: string;
  ring: string;
  cellFilled: string;
  cellFilledHover: string;
  borderActive: string;
}

export const HABIT_COLOR_STYLES: Record<HabitColor, HabitColorStyle> = {
  emerald: {
    dot: 'bg-emerald-500',
    solidBg: 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-zinc-950',
    solidBgHover: 'hover:bg-emerald-700 dark:hover:bg-emerald-400',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    softText: 'text-emerald-700 dark:text-emerald-300',
    ring: 'ring-emerald-500/40',
    cellFilled: 'bg-emerald-500 dark:bg-emerald-400',
    cellFilledHover: 'hover:bg-emerald-600 dark:hover:bg-emerald-300',
    borderActive: 'border-emerald-500 dark:border-emerald-400',
  },
  sky: {
    dot: 'bg-sky-500',
    solidBg: 'bg-sky-600 dark:bg-sky-500 text-white dark:text-zinc-950',
    solidBgHover: 'hover:bg-sky-700 dark:hover:bg-sky-400',
    softBg: 'bg-sky-50 dark:bg-sky-950/60',
    softText: 'text-sky-700 dark:text-sky-300',
    ring: 'ring-sky-500/40',
    cellFilled: 'bg-sky-500 dark:bg-sky-400',
    cellFilledHover: 'hover:bg-sky-600 dark:hover:bg-sky-300',
    borderActive: 'border-sky-500 dark:border-sky-400',
  },
  violet: {
    dot: 'bg-violet-500',
    solidBg: 'bg-violet-600 dark:bg-violet-500 text-white dark:text-zinc-950',
    solidBgHover: 'hover:bg-violet-700 dark:hover:bg-violet-400',
    softBg: 'bg-violet-50 dark:bg-violet-950/60',
    softText: 'text-violet-700 dark:text-violet-300',
    ring: 'ring-violet-500/40',
    cellFilled: 'bg-violet-500 dark:bg-violet-400',
    cellFilledHover: 'hover:bg-violet-600 dark:hover:bg-violet-300',
    borderActive: 'border-violet-500 dark:border-violet-400',
  },
  amber: {
    dot: 'bg-amber-500',
    solidBg: 'bg-amber-500 dark:bg-amber-400 text-white dark:text-zinc-950',
    solidBgHover: 'hover:bg-amber-600 dark:hover:bg-amber-300',
    softBg: 'bg-amber-50 dark:bg-amber-950/60',
    softText: 'text-amber-700 dark:text-amber-300',
    ring: 'ring-amber-500/40',
    cellFilled: 'bg-amber-500 dark:bg-amber-400',
    cellFilledHover: 'hover:bg-amber-600 dark:hover:bg-amber-300',
    borderActive: 'border-amber-500 dark:border-amber-400',
  },
  rose: {
    dot: 'bg-rose-500',
    solidBg: 'bg-rose-600 dark:bg-rose-500 text-white dark:text-zinc-950',
    solidBgHover: 'hover:bg-rose-700 dark:hover:bg-rose-400',
    softBg: 'bg-rose-50 dark:bg-rose-950/60',
    softText: 'text-rose-700 dark:text-rose-300',
    ring: 'ring-rose-500/40',
    cellFilled: 'bg-rose-500 dark:bg-rose-400',
    cellFilledHover: 'hover:bg-rose-600 dark:hover:bg-rose-300',
    borderActive: 'border-rose-500 dark:border-rose-400',
  },
  teal: {
    dot: 'bg-teal-500',
    solidBg: 'bg-teal-600 dark:bg-teal-500 text-white dark:text-zinc-950',
    solidBgHover: 'hover:bg-teal-700 dark:hover:bg-teal-400',
    softBg: 'bg-teal-50 dark:bg-teal-950/60',
    softText: 'text-teal-700 dark:text-teal-300',
    ring: 'ring-teal-500/40',
    cellFilled: 'bg-teal-500 dark:bg-teal-400',
    cellFilledHover: 'hover:bg-teal-600 dark:hover:bg-teal-300',
    borderActive: 'border-teal-500 dark:border-teal-400',
  },
};

export interface Habit {
  id?: number;
  name: string;
  color: HabitColor;
  icon: string;
  targetPerWeek: number;
  notes?: string;
  archived: boolean;
  createdAt: string; // YYYY-MM-DD
}

export interface Checkin {
  id?: number;
  habitId: number;
  date: string; // YYYY-MM-DD
}

export class HabitTrackerDatabase extends Dexie {
  habits!: Table<Habit, number>;
  checkins!: Table<Checkin, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      habits: '++id, archived, createdAt',
      checkins: '++id, habitId, date, [habitId+date]',
    });
  }
}

export const db = new HabitTrackerDatabase();

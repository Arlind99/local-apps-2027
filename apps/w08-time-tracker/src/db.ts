import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w08-time-tracker';

export const CURRENCIES = ['EUR', 'USD', 'GBP'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const PROJECT_COLORS = [
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
  'teal',
] as const;
export type ProjectColor = (typeof PROJECT_COLORS)[number];

export interface ProjectColorStyle {
  dot: string;
  softBg: string;
  softText: string;
  borderActive: string;
  ring: string;
}

export const PROJECT_COLOR_STYLES: Record<ProjectColor, ProjectColorStyle> = {
  emerald: {
    dot: 'bg-emerald-500',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    softText: 'text-emerald-700 dark:text-emerald-300',
    borderActive: 'border-emerald-500 dark:border-emerald-400',
    ring: 'ring-emerald-500/40',
  },
  sky: {
    dot: 'bg-sky-500',
    softBg: 'bg-sky-50 dark:bg-sky-950/60',
    softText: 'text-sky-700 dark:text-sky-300',
    borderActive: 'border-sky-500 dark:border-sky-400',
    ring: 'ring-sky-500/40',
  },
  violet: {
    dot: 'bg-violet-500',
    softBg: 'bg-violet-50 dark:bg-violet-950/60',
    softText: 'text-violet-700 dark:text-violet-300',
    borderActive: 'border-violet-500 dark:border-violet-400',
    ring: 'ring-violet-500/40',
  },
  amber: {
    dot: 'bg-amber-500',
    softBg: 'bg-amber-50 dark:bg-amber-950/60',
    softText: 'text-amber-700 dark:text-amber-300',
    borderActive: 'border-amber-500 dark:border-amber-400',
    ring: 'ring-amber-500/40',
  },
  rose: {
    dot: 'bg-rose-500',
    softBg: 'bg-rose-50 dark:bg-rose-950/60',
    softText: 'text-rose-700 dark:text-rose-300',
    borderActive: 'border-rose-500 dark:border-rose-400',
    ring: 'ring-rose-500/40',
  },
  teal: {
    dot: 'bg-teal-500',
    softBg: 'bg-teal-50 dark:bg-teal-950/60',
    softText: 'text-teal-700 dark:text-teal-300',
    borderActive: 'border-teal-500 dark:border-teal-400',
    ring: 'ring-teal-500/40',
  },
};

export const ACTIVE_TIMER_ID = 1;
export const SETTINGS_ID = 1;
export const NO_PROJECT_ID = 0;

export interface Project {
  id?: number;
  name: string;
  client?: string;
  color: ProjectColor;
  hourlyRate: number;
  billable: boolean;
  archived: boolean;
  createdAt: string; // ISO string
}

export interface TimeEntry {
  id?: number;
  projectId: number; // 0 = no project
  description: string;
  startTime: string; // ISO timestamp
  endTime: string; // ISO timestamp
  durationSeconds: number;
  billable: boolean;
  hourlyRateSnapshot: number;
  date: string; // local YYYY-MM-DD
}

export interface ActiveTimer {
  id?: number;
  projectId?: number;
  description: string;
  startTime: string; // ISO timestamp
  billable: boolean;
}

export interface TrackerSettings {
  id?: number;
  currency: Currency;
}

export const DEFAULT_SETTINGS: TrackerSettings = {
  id: SETTINGS_ID,
  currency: 'EUR',
};

export class TimeTrackerDatabase extends Dexie {
  projects!: Table<Project, number>;
  entries!: Table<TimeEntry, number>;
  activeTimer!: Table<ActiveTimer, number>;
  settings!: Table<TrackerSettings, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      projects: '++id, archived, createdAt',
      entries: '++id, projectId, startTime, date',
      activeTimer: 'id',
      settings: 'id',
    });
  }
}

export const db = new TimeTrackerDatabase();

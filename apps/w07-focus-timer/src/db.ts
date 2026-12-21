import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w07-focus-timer';

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

export const TIMER_MODES: readonly TimerMode[] = [
  'focus',
  'shortBreak',
  'longBreak',
];

export const SETTINGS_ID = 1;

export interface FocusTask {
  id?: number;
  title: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  completed: boolean;
  createdAt: string; // YYYY-MM-DD
}

export interface FocusSession {
  id?: number;
  mode: TimerMode;
  durationMinutes: number;
  taskId?: number;
  taskTitle?: string;
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO string
}

export interface TimerSettings {
  id?: number;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
}

export const DEFAULT_SETTINGS: TimerSettings = {
  id: SETTINGS_ID,
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  soundEnabled: true,
};

export function getModeDurationMinutes(
  mode: TimerMode,
  settings: TimerSettings,
): number {
  switch (mode) {
    case 'focus':
      return settings.focusMinutes;
    case 'shortBreak':
      return settings.shortBreakMinutes;
    case 'longBreak':
      return settings.longBreakMinutes;
  }
}

export class FocusTimerDatabase extends Dexie {
  tasks!: Table<FocusTask, number>;
  sessions!: Table<FocusSession, number>;
  settings!: Table<TimerSettings, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      tasks: '++id, completed, createdAt',
      sessions: '++id, mode, date, completedAt',
      settings: 'id',
    });
  }
}

export const db = new FocusTimerDatabase();

import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  History,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Settings,
  SkipForward,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Toaster, toast } from 'sonner';
import { ConfirmModal } from './components/ConfirmModal';
import { EditTaskModal, type EditTaskPayload } from './components/EditTaskModal';
import { SettingsModal } from './components/SettingsModal';
import { WeeklyChart } from './components/WeeklyChart';
import {
  APP_ID,
  DEFAULT_SETTINGS,
  SETTINGS_ID,
  TIMER_MODES,
  db,
  getModeDurationMinutes,
  type FocusSession,
  type FocusTask,
  type TimerMode,
  type TimerSettings,
} from './db';
import { appTranslations } from './i18n';
import { playCompletionChime } from './utils/sound';
import {
  computeWeeklyChartData,
  formatCountdown,
  formatDateShort,
  formatFocusDuration,
  formatTimeShort,
  getTodayKey,
} from './utils/time';

const RING_RADIUS = 112;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const MODE_ACCENTS: Record<
  TimerMode,
  {
    stroke: string;
    tabActive: string;
    primaryBtn: string;
    badge: string;
    dotFilled: string;
  }
> = {
  focus: {
    stroke: 'stroke-emerald-500 dark:stroke-emerald-400',
    tabActive:
      'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950',
    primaryBtn:
      'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400',
    badge:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    dotFilled: 'bg-emerald-500 dark:bg-emerald-400',
  },
  shortBreak: {
    stroke: 'stroke-sky-500 dark:stroke-sky-400',
    tabActive: 'bg-sky-600 text-white shadow-xs dark:bg-sky-500 dark:text-zinc-950',
    primaryBtn:
      'bg-sky-600 text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-zinc-950 dark:hover:bg-sky-400',
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
    dotFilled: 'bg-sky-500 dark:bg-sky-400',
  },
  longBreak: {
    stroke: 'stroke-violet-500 dark:stroke-violet-400',
    tabActive:
      'bg-violet-600 text-white shadow-xs dark:bg-violet-500 dark:text-zinc-950',
    primaryBtn:
      'bg-violet-600 text-white hover:bg-violet-700 dark:bg-violet-500 dark:text-zinc-950 dark:hover:bg-violet-400',
    badge:
      'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
    dotFilled: 'bg-violet-500 dark:bg-violet-400',
  },
};

function FocusTimerContent() {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const settingsRaw = useLiveQuery(() => db.settings.get(SETTINGS_ID), []);
  const tasksRaw = useLiveQuery(() => db.tasks.toArray(), []);
  const sessionsRaw = useLiveQuery(
    () => db.sessions.orderBy('completedAt').reverse().toArray(),
    [],
  );

  const settings: TimerSettings = useMemo(
    () => settingsRaw ?? DEFAULT_SETTINGS,
    [settingsRaw],
  );
  const allTasks = useMemo(() => tasksRaw ?? [], [tasksRaw]);
  const allSessions = useMemo(() => sessionsRaw ?? [], [sessionsRaw]);

  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey());
  const [mode, setMode] = useState<TimerMode>('focus');
  const [isRunning, setIsRunning] = useState(false);
  const [pausedRemainingMs, setPausedRemainingMs] = useState<number | null>(
    null,
  );
  const [runTotalMs, setRunTotalMs] = useState<number | null>(null);
  const [completedFocusInCycle, setCompletedFocusInCycle] = useState(0);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);

  const configuredMs = getModeDurationMinutes(mode, settings) * 60_000;
  const totalMs =
    isRunning || pausedRemainingMs !== null
      ? (runTotalMs ?? configuredMs)
      : configuredMs;
  const remainingMs = pausedRemainingMs ?? configuredMs;

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskEst, setNewTaskEst] = useState(1);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(true);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<FocusTask | null>(null);
  const [deletingTask, setDeletingTask] = useState<FocusTask | null>(null);
  const [deletingSession, setDeletingSession] = useState<FocusSession | null>(
    null,
  );

  const endTimeRef = useRef<number | null>(null);
  const completingRef = useRef(false);

  const activeTask = useMemo(
    () =>
      activeTaskId !== null
        ? (allTasks.find((task) => task.id === activeTaskId) ?? null)
        : null,
    [allTasks, activeTaskId],
  );

  const latestRef = useRef({
    mode,
    settings,
    activeTask,
    completedFocusInCycle,
    appT,
  });

  useEffect(() => {
    latestRef.current = {
      mode,
      settings,
      activeTask,
      completedFocusInCycle,
      appT,
    };
  }, [mode, settings, activeTask, completedFocusInCycle, appT]);

  // Sync today key across midnight / tab focus
  useEffect(() => {
    const syncDay = () => {
      const next = getTodayKey();
      setTodayKey((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('focus', syncDay);
    document.addEventListener('visibilitychange', syncDay);
    return () => {
      window.removeEventListener('focus', syncDay);
      document.removeEventListener('visibilitychange', syncDay);
    };
  }, []);

  const applyModeState = useCallback(
    (nextMode: TimerMode, autoStart: boolean, nextSettings: TimerSettings) => {
      const nextDurationMs =
        getModeDurationMinutes(nextMode, nextSettings) * 60_000;
      setMode(nextMode);
      if (autoStart) {
        endTimeRef.current = Date.now() + nextDurationMs;
        setRunTotalMs(nextDurationMs);
        setPausedRemainingMs(nextDurationMs);
        setIsRunning(true);
      } else {
        endTimeRef.current = null;
        setRunTotalMs(null);
        setPausedRemainingMs(null);
        setIsRunning(false);
      }
    },
    [],
  );

  const handleTimerComplete = useCallback(async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    endTimeRef.current = null;
    setIsRunning(false);

    const {
      mode: finishedMode,
      settings: currentSettings,
      activeTask: currentTask,
      completedFocusInCycle: cycleCount,
      appT: dict,
    } = latestRef.current;

    try {
      if (finishedMode === 'focus') {
        const now = new Date();
        const sessionDate = getTodayKey();
        await db.transaction('rw', db.sessions, db.tasks, async () => {
          await db.sessions.add({
            mode: 'focus',
            durationMinutes: currentSettings.focusMinutes,
            taskId: currentTask?.id,
            taskTitle: currentTask?.title,
            date: sessionDate,
            completedAt: now.toISOString(),
          });
          if (currentTask?.id !== undefined) {
            const latestTask = await db.tasks.get(currentTask.id);
            if (latestTask && latestTask.id !== undefined) {
              await db.tasks.update(latestTask.id, {
                completedPomodoros: latestTask.completedPomodoros + 1,
              });
            }
          }
        });

        if (currentSettings.soundEnabled) {
          playCompletionChime('focus');
        }
        toast.success(dict.toastFocusComplete);

        const nextCycleCount = cycleCount + 1;
        const isLongBreak =
          nextCycleCount % currentSettings.longBreakInterval === 0;
        setCompletedFocusInCycle(nextCycleCount);
        applyModeState(
          isLongBreak ? 'longBreak' : 'shortBreak',
          currentSettings.autoStartBreaks,
          currentSettings,
        );
      } else {
        if (currentSettings.soundEnabled) {
          playCompletionChime('break');
        }
        toast.success(dict.toastBreakComplete);
        applyModeState('focus', currentSettings.autoStartFocus, currentSettings);
      }
    } catch {
      toast.error(dict.toastError);
    } finally {
      completingRef.current = false;
    }
  }, [applyModeState]);

  // Timestamp-accurate ticker + visibility sync
  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      if (endTimeRef.current === null) return;
      const nextRemaining = Math.max(0, endTimeRef.current - Date.now());
      setPausedRemainingMs(nextRemaining);
      if (nextRemaining <= 0) {
        void handleTimerComplete();
      }
    };

    const intervalId = window.setInterval(tick, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isRunning, handleTimerComplete]);

  // Live document.title countdown while running
  useEffect(() => {
    if (isRunning) {
      document.title = `${formatCountdown(remainingMs)} • ${appT.modes[mode]} — ${appT.appName}`;
    } else {
      document.title = appT.appName;
    }
    return () => {
      document.title = appT.appName;
    };
  }, [isRunning, remainingMs, mode, appT.appName, appT.modes]);

  const handleStartPause = () => {
    if (isRunning) {
      if (endTimeRef.current !== null) {
        setPausedRemainingMs(Math.max(0, endTimeRef.current - Date.now()));
      }
      endTimeRef.current = null;
      setIsRunning(false);
    } else {
      const base = remainingMs > 0 ? remainingMs : configuredMs;
      const sessionTotal = pausedRemainingMs !== null && remainingMs > 0 ? (runTotalMs ?? configuredMs) : configuredMs;
      setRunTotalMs(sessionTotal);
      setPausedRemainingMs(base);
      endTimeRef.current = Date.now() + base;
      setIsRunning(true);
    }
  };

  const handleReset = () => {
    endTimeRef.current = null;
    setIsRunning(false);
    setRunTotalMs(null);
    setPausedRemainingMs(null);
  };

  const handleSwitchMode = (nextMode: TimerMode) => {
    applyModeState(nextMode, false, settings);
  };

  const handleSkip = () => {
    if (mode === 'focus') {
      const isLongBreak =
        (completedFocusInCycle + 1) % settings.longBreakInterval === 0;
      applyModeState(isLongBreak ? 'longBreak' : 'shortBreak', false, settings);
    } else {
      applyModeState('focus', false, settings);
    }
  };

  const handleSaveSettings = async (nextSettings: TimerSettings) => {
    try {
      await db.settings.put({ ...nextSettings, id: SETTINGS_ID });
      if (!isRunning && pausedRemainingMs === null) {
        setRunTotalMs(null);
      }
      toast.success(appT.toastSettingsSaved);
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleAddTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    try {
      const id = await db.tasks.add({
        title: trimmed,
        estimatedPomodoros: newTaskEst,
        completedPomodoros: 0,
        completed: false,
        createdAt: getTodayKey(),
      });
      setNewTaskTitle('');
      setNewTaskEst(1);
      if (activeTaskId === null) {
        setActiveTaskId(id);
      }
      toast.success(appT.toastTaskAdded.replace('{title}', trimmed));
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleToggleTaskComplete = async (task: FocusTask) => {
    if (task.id === undefined) return;
    try {
      await db.tasks.update(task.id, { completed: !task.completed });
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleSaveTaskEdit = async (payload: EditTaskPayload) => {
    try {
      await db.tasks.update(payload.id, {
        title: payload.title,
        estimatedPomodoros: payload.estimatedPomodoros,
        completedPomodoros: payload.completedPomodoros,
      });
      toast.success(appT.toastTaskUpdated);
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleDeleteTaskConfirm = async () => {
    if (!deletingTask || deletingTask.id === undefined) return;
    const id = deletingTask.id;
    try {
      await db.tasks.delete(id);
      if (activeTaskId === id) {
        setActiveTaskId(null);
      }
      setDeletingTask(null);
      toast.success(appT.toastTaskDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleClearCompletedTasks = async () => {
    const ids = allTasks
      .filter((task) => task.completed && task.id !== undefined)
      .map((task) => task.id!);
    if (ids.length === 0) return;
    try {
      await db.tasks.bulkDelete(ids);
      if (activeTaskId !== null && ids.includes(activeTaskId)) {
        setActiveTaskId(null);
      }
      toast.success(
        appT.toastClearedCompleted.replace('{count}', String(ids.length)),
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleDeleteSessionConfirm = async () => {
    if (!deletingSession || deletingSession.id === undefined) return;
    try {
      await db.sessions.delete(deletingSession.id);
      setDeletingSession(null);
      toast.success(appT.toastSessionDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const weeklyChartData = useMemo(
    () => computeWeeklyChartData(allSessions, todayKey),
    [allSessions, todayKey],
  );

  const stats = useMemo(() => {
    let todayMinutes = 0;
    let todaySessions = 0;
    for (const session of allSessions) {
      if (session.mode === 'focus' && session.date === todayKey) {
        todayMinutes += session.durationMinutes;
        todaySessions += 1;
      }
    }
    const weekMinutes = weeklyChartData.reduce(
      (sum, point) => sum + point.minutes,
      0,
    );
    return {
      todayMinutes: Math.round(todayMinutes),
      todaySessions,
      weekMinutes: Math.round(weekMinutes),
    };
  }, [allSessions, todayKey, weeklyChartData]);

  const sortedTasks = useMemo(() => {
    const filtered = hideCompleted
      ? allTasks.filter((task) => !task.completed)
      : allTasks;
    return [...filtered].sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      return (b.id ?? 0) - (a.id ?? 0);
    });
  }, [allTasks, hideCompleted]);

  const completedTaskCount = useMemo(
    () => allTasks.filter((task) => task.completed).length,
    [allTasks],
  );

  const recentFocusSessions = useMemo(
    () =>
      allSessions.filter((session) => session.mode === 'focus').slice(0, 12),
    [allSessions],
  );

  const progress =
    totalMs > 0 ? Math.min(1, Math.max(0, 1 - remainingMs / totalMs)) : 0;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  const accent = MODE_ACCENTS[mode];
  const isPartiallyElapsed = !isRunning && remainingMs < totalMs && remainingMs > 0;
  const sessionInCycle = completedFocusInCycle % settings.longBreakInterval;

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-5">
        {/* Hero Pomodoro Timer Card */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950">
              {TIMER_MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleSwitchMode(m)}
                  className={`inline-flex h-9 items-center rounded-lg px-3 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm cursor-pointer ${
                    mode === m
                      ? MODE_ACCENTS[m].tabActive
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {appT.modes[m]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label={appT.settings}
              title={appT.settings}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Active Task Indicator */}
          <div className="mt-4 flex justify-center">
            {activeTask ? (
              <div
                className={`inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium ${accent.badge}`}
              >
                <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {appT.focusingOn}: <strong>{activeTask.title}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTaskId(null)}
                  aria-label={appT.clearActiveTask}
                  className="ml-0.5 rounded-full p-0.5 opacity-70 transition-opacity hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {appT.noActiveTask}
              </p>
            )}
          </div>

          {/* Circular Progress Ring */}
          <div className="mt-5 flex flex-col items-center">
            <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
              <svg
                viewBox="0 0 260 260"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="130"
                  cy="130"
                  r={RING_RADIUS}
                  strokeWidth="12"
                  fill="none"
                  className="stroke-zinc-100 dark:stroke-zinc-800"
                />
                <circle
                  cx="130"
                  cy="130"
                  r={RING_RADIUS}
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                  className={`transition-[stroke-dashoffset] duration-200 ${accent.stroke}`}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  {appT.modes[mode]}
                </span>
                <span className="mt-1 text-5xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100 sm:text-6xl">
                  {formatCountdown(remainingMs)}
                </span>
                <div
                  className="mt-3 flex items-center gap-1.5"
                  aria-label={appT.cycleProgress
                    .replace('{current}', String(sessionInCycle + 1))
                    .replace('{total}', String(settings.longBreakInterval))}
                >
                  {Array.from({ length: settings.longBreakInterval }).map(
                    (_, idx) => (
                      <span
                        key={idx}
                        className={`h-2 w-2 rounded-full transition-colors ${
                          idx < sessionInCycle
                            ? accent.dotFilled
                            : 'bg-zinc-200 dark:bg-zinc-700'
                        }`}
                      />
                    ),
                  )}
                </div>
              </div>
            </div>

            {/* Big Touch-Friendly Controls */}
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                aria-label={appT.reset}
                title={appT.reset}
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleStartPause}
                className={`inline-flex h-12 min-w-[144px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold shadow-sm transition-all active:scale-95 cursor-pointer ${accent.primaryBtn}`}
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{appT.pause}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{isPartiallyElapsed ? appT.resume : appT.start}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSkip}
                aria-label={appT.skip}
                title={appT.skip}
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <SkipForward className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Weekly Summary Strip */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 sm:text-xs">
              {appT.statsFocusedToday}
            </span>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {formatFocusDuration(stats.todayMinutes)}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
              {appT.statsSessionsToday}
            </span>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {stats.todaySessions}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
              {appT.statsThisWeek}
            </span>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {formatFocusDuration(stats.weekMinutes)}
            </p>
          </div>
        </section>

        {/* Daily Tasks Paired with Timer */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {appT.tasksTitle}
            </h2>

            {completedTaskCount > 0 ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setHideCompleted((prev) => !prev)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {hideCompleted ? (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {hideCompleted ? appT.showCompleted : appT.hideCompleted}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearCompletedTasks()}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{appT.clearCompleted}</span>
                </button>
              </div>
            ) : null}
          </div>

          {/* Quick-Add Form */}
          <form onSubmit={handleAddTask} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
              placeholder={appT.taskPlaceholder}
              className="h-11 min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <div className="flex items-center gap-2">
              <div className="inline-flex h-11 items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-1.5 dark:border-zinc-700 dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => setNewTaskEst((v) => Math.max(1, v - 1))}
                  aria-label={appT.decreaseEstimate}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[3.25rem] text-center text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
                  {newTaskEst} {appT.estShort}
                </span>
                <button
                  type="button"
                  onClick={() => setNewTaskEst((v) => Math.min(20, v + 1))}
                  aria-label={appT.increaseEstimate}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="submit"
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 sm:flex-none dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.addTask}</span>
              </button>
            </div>
          </form>

          {/* Task List */}
          {allTasks.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-8 text-center dark:border-zinc-800 dark:bg-zinc-950/30">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {appT.emptyTasksTitle}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
                {appT.emptyTasksDescription}
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {sortedTasks.map((task) => {
                const isActive = task.id !== undefined && task.id === activeTaskId;
                return (
                  <li
                    key={task.id}
                    className={`flex min-h-[54px] items-center gap-2 rounded-xl border px-3 py-2 transition-colors ${
                      isActive
                        ? 'border-emerald-500/70 bg-emerald-50/50 dark:border-emerald-500/50 dark:bg-emerald-950/25'
                        : task.completed
                          ? 'border-zinc-200/60 bg-zinc-50/60 opacity-65 dark:border-zinc-800/60 dark:bg-zinc-950/30'
                          : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleToggleTaskComplete(task)}
                      aria-label={task.title}
                      aria-pressed={task.completed}
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors cursor-pointer ${
                        task.completed
                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                          : 'border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-900'
                      }`}
                    >
                      {task.completed ? (
                        <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                      ) : null}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (task.id !== undefined) {
                          setActiveTaskId(isActive ? null : task.id);
                        }
                      }}
                      className="flex min-w-0 flex-1 flex-col text-left cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`truncate text-sm font-medium ${
                            task.completed
                              ? 'text-zinc-500 line-through dark:text-zinc-400'
                              : 'text-zinc-900 dark:text-zinc-100'
                          }`}
                        >
                          {task.title}
                        </span>
                        {isActive ? (
                          <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950">
                            {appT.activeBadge}
                          </span>
                        ) : null}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <span className="rounded-lg bg-zinc-100 px-2 py-1 text-xs font-semibold tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                        {task.completedPomodoros}/{task.estimatedPomodoros}
                      </span>

                      <button
                        type="button"
                        onClick={() => setEditingTask(task)}
                        aria-label={`${t.edit}: ${task.title}`}
                        title={t.edit}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingTask(task)}
                        aria-label={`${t.delete}: ${task.title}`}
                        title={t.delete}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Weekly Focus-Hours Chart */}
        <WeeklyChart data={weeklyChartData} />

        {/* Recent Session History */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
          <button
            type="button"
            onClick={() => setIsHistoryExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <History className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {appT.historyTitle}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {recentFocusSessions.length === 1
                    ? appT.sessionSingular
                    : appT.sessionPlural.replace(
                        '{count}',
                        String(recentFocusSessions.length),
                      )}
                </p>
              </div>
            </div>

            <span className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
              {isHistoryExpanded ? appT.historyHide : appT.historyShow}
              {isHistoryExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </span>
          </button>

          {isHistoryExpanded ? (
            recentFocusSessions.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/30 dark:text-zinc-400">
                {appT.historyEmpty}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-zinc-100 rounded-xl border border-zinc-200/80 dark:divide-zinc-800 dark:border-zinc-800">
                {recentFocusSessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:text-sm"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <Clock
                        className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                          {session.taskTitle || appT.historyUnlinked}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {session.date === todayKey
                            ? appT.todayLabel
                            : formatDateShort(session.date, language)}{' '}
                          · {formatTimeShort(session.completedAt, language)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {appT.historyDurationMin.replace(
                          '{min}',
                          String(session.durationMinutes),
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeletingSession(session)}
                        aria-label={t.delete}
                        title={t.delete}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : null}
        </section>
      </div>

      {isSettingsOpen ? (
        <SettingsModal
          settings={settings}
          onClose={() => setIsSettingsOpen(false)}
          onSave={handleSaveSettings}
        />
      ) : null}

      {editingTask ? (
        <EditTaskModal
          key={`edit-task-${editingTask.id}`}
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSave={handleSaveTaskEdit}
        />
      ) : null}

      <ConfirmModal
        isOpen={deletingTask !== null}
        title={appT.deleteTaskTitle}
        description={appT.deleteTaskDescription.replace(
          '{title}',
          deletingTask?.title ?? '',
        )}
        confirmLabel={t.delete}
        onCancel={() => setDeletingTask(null)}
        onConfirm={handleDeleteTaskConfirm}
      />

      <ConfirmModal
        isOpen={deletingSession !== null}
        title={appT.deleteSessionTitle}
        description={appT.deleteSessionDescription.replace(
          '{min}',
          String(deletingSession?.durationMinutes ?? 0),
        )}
        confirmLabel={t.delete}
        onCancel={() => setDeletingSession(null)}
        onConfirm={handleDeleteSessionConfirm}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <FocusTimerContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

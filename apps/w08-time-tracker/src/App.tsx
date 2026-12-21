import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Briefcase,
  Clock,
  DollarSign,
  Download,
  Pencil,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { ConfirmModal } from './components/ConfirmModal';
import { EntryModal, type EntryPayload } from './components/EntryModal';
import { ProjectModal, type ProjectPayload } from './components/ProjectModal';
import { ProjectsTab } from './components/ProjectsTab';
import {
  ACTIVE_TIMER_ID,
  APP_ID,
  CURRENCIES,
  DEFAULT_SETTINGS,
  NO_PROJECT_ID,
  PROJECT_COLOR_STYLES,
  SETTINGS_ID,
  db,
  type Currency,
  type Project,
  type TimeEntry,
  type TrackerSettings,
} from './db';
import { appTranslations } from './i18n';
import { downloadEntriesCsv } from './utils/csv';
import {
  calculateAmount,
  formatClockHMS,
  formatCurrency,
  formatDayHeading,
  formatDurationShort,
  formatTimeHHMM,
  getElapsedSeconds,
  getMonthStartKey,
  getTodayKey,
  getWeekStartKey,
  roundMoney,
} from './utils/time';

type ActiveTab = 'log' | 'projects';
type DateRange = 'today' | 'week' | 'month' | 'all';

function TimeTrackerContent() {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const projectsRaw = useLiveQuery(() => db.projects.toArray(), []);
  const entriesRaw = useLiveQuery(
    () => db.entries.orderBy('startTime').reverse().toArray(),
    [],
  );
  const activeTimerRaw = useLiveQuery(
    () => db.activeTimer.get(ACTIVE_TIMER_ID),
    [],
  );
  const settingsRaw = useLiveQuery(() => db.settings.get(SETTINGS_ID), []);

  const allProjects = useMemo(() => projectsRaw ?? [], [projectsRaw]);
  const allEntries = useMemo(() => entriesRaw ?? [], [entriesRaw]);
  const activeTimer = activeTimerRaw ?? null;
  const settings: TrackerSettings = useMemo(
    () => settingsRaw ?? DEFAULT_SETTINGS,
    [settingsRaw],
  );

  const activeProjects = useMemo(
    () => allProjects.filter((p) => !p.archived),
    [allProjects],
  );

  const projectMap = useMemo(() => {
    const map = new Map<number, Project>();
    for (const p of allProjects) {
      if (p.id !== undefined) {
        map.set(p.id, p);
      }
    }
    return map;
  }, [allProjects]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('log');
  const [dateRange, setDateRange] = useState<DateRange>('week');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Idle timer draft inputs (used when activeTimer is null)
  const [draftDescription, setDraftDescription] = useState('');
  const [draftProjectId, setDraftProjectId] = useState<number>(NO_PROJECT_ID);
  const [draftBillable, setDraftBillable] = useState(false);

  const [nowMs, setNowMs] = useState(() => Date.now());

  const [projectModalState, setProjectModalState] = useState<{
    mode: 'create' | 'edit';
    project: Project | null;
  } | null>(null);
  const [entryModalState, setEntryModalState] = useState<{
    mode: 'create' | 'edit';
    entry: TimeEntry | null;
  } | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<TimeEntry | null>(null);
  const [deletingProjectState, setDeletingProjectState] = useState<{
    project: Project;
    entryCount: number;
  } | null>(null);

  const isRunning = activeTimer !== null;

  // Displayed timer form values come directly from Dexie while running
  const currentDescription = activeTimer
    ? activeTimer.description
    : draftDescription;
  const currentProjectId = activeTimer
    ? (activeTimer.projectId ?? NO_PROJECT_ID)
    : draftProjectId;
  const currentBillable = activeTimer ? activeTimer.billable : draftBillable;

  // 1s timestamp-accurate ticker while running
  useEffect(() => {
    if (!activeTimer) return;

    const syncNow = () => setNowMs(Date.now());
    const intervalId = window.setInterval(syncNow, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [activeTimer]);

  const elapsedSeconds = activeTimer
    ? getElapsedSeconds(activeTimer.startTime, nowMs)
    : 0;

  // Live document.title while timer runs
  useEffect(() => {
    if (isRunning) {
      document.title = `${formatClockHMS(elapsedSeconds)} • ${appT.appName}`;
    } else {
      document.title = appT.appName;
    }
    return () => {
      document.title = appT.appName;
    };
  }, [isRunning, elapsedSeconds, appT.appName]);

  const handleTimerDescriptionChange = (value: string) => {
    if (activeTimer) {
      void db.activeTimer.update(ACTIVE_TIMER_ID, { description: value });
    } else {
      setDraftDescription(value);
    }
  };

  const handleTimerProjectChange = (nextProjectId: number) => {
    const project = projectMap.get(nextProjectId);
    const nextBillable = project ? project.billable : false;
    if (activeTimer) {
      void db.activeTimer.update(ACTIVE_TIMER_ID, {
        projectId: nextProjectId > 0 ? nextProjectId : undefined,
        billable: nextBillable,
      });
    } else {
      setDraftProjectId(nextProjectId);
      setDraftBillable(nextBillable);
    }
  };

  const handleTimerBillableToggle = () => {
    if (activeTimer) {
      void db.activeTimer.update(ACTIVE_TIMER_ID, {
        billable: !activeTimer.billable,
      });
    } else {
      setDraftBillable((prev) => !prev);
    }
  };

  const handleStartTimer = async (overrides?: {
    projectId?: number;
    description?: string;
    billable?: boolean;
  }) => {
    const nextProjectId =
      overrides?.projectId !== undefined ? overrides.projectId : draftProjectId;
    const nextDescription =
      overrides?.description !== undefined
        ? overrides.description
        : draftDescription;
    const matchedProject = projectMap.get(nextProjectId);
    const nextBillable =
      overrides?.billable !== undefined
        ? overrides.billable
        : overrides?.projectId !== undefined
          ? (matchedProject?.billable ?? false)
          : draftBillable;

    try {
      const startIso = new Date().toISOString();
      setNowMs(Date.now());
      await db.activeTimer.put({
        id: ACTIVE_TIMER_ID,
        projectId: nextProjectId > 0 ? nextProjectId : undefined,
        description: nextDescription.trim(),
        startTime: startIso,
        billable: nextBillable,
      });
      toast.success(appT.toastTimerStarted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleStopTimer = async () => {
    if (!activeTimer) return;
    const endDate = new Date();
    const startDate = new Date(activeTimer.startTime);
    const durationSeconds = Math.max(
      1,
      Math.floor((endDate.getTime() - startDate.getTime()) / 1000),
    );
    const projId = activeTimer.projectId ?? NO_PROJECT_ID;
    const matchedProject = projectMap.get(projId);
    const rateSnapshot = matchedProject ? matchedProject.hourlyRate : 0;
    const dateKey = `${startDate.getFullYear()}-${String(
      startDate.getMonth() + 1,
    ).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;

    try {
      await db.transaction('rw', db.entries, db.activeTimer, async () => {
        await db.entries.add({
          projectId: projId,
          description: activeTimer.description.trim(),
          startTime: activeTimer.startTime,
          endTime: endDate.toISOString(),
          durationSeconds,
          billable: activeTimer.billable,
          hourlyRateSnapshot: rateSnapshot,
          date: dateKey,
        });
        await db.activeTimer.delete(ACTIVE_TIMER_ID);
      });

      setDraftDescription('');
      const durationLabel = formatDurationShort(durationSeconds);
      const earned = calculateAmount(
        durationSeconds,
        rateSnapshot,
        activeTimer.billable,
      );
      if (earned > 0) {
        toast.success(
          appT.toastTimerStoppedEarned
            .replace('{duration}', durationLabel)
            .replace(
              '{amount}',
              formatCurrency(earned, settings.currency, language),
            ),
        );
      } else {
        toast.success(
          appT.toastTimerStopped.replace('{duration}', durationLabel),
        );
      }
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleContinueEntry = async (entry: TimeEntry) => {
    if (activeTimer) {
      await handleStopTimer();
    }
    await handleStartTimer({
      projectId: entry.projectId,
      description: entry.description,
      billable: entry.billable,
    });
  };

  const handleSaveEntry = async (payload: EntryPayload) => {
    try {
      if (payload.id !== undefined) {
        await db.entries.update(payload.id, {
          projectId: payload.projectId,
          description: payload.description,
          startTime: payload.startTime,
          endTime: payload.endTime,
          durationSeconds: payload.durationSeconds,
          billable: payload.billable,
          hourlyRateSnapshot: payload.hourlyRateSnapshot,
          date: payload.date,
        });
        toast.success(appT.toastEntryUpdated);
      } else {
        await db.entries.add({
          projectId: payload.projectId,
          description: payload.description,
          startTime: payload.startTime,
          endTime: payload.endTime,
          durationSeconds: payload.durationSeconds,
          billable: payload.billable,
          hourlyRateSnapshot: payload.hourlyRateSnapshot,
          date: payload.date,
        });
        toast.success(appT.toastEntryAdded);
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleDeleteEntryConfirm = async () => {
    if (!deletingEntry || deletingEntry.id === undefined) return;
    try {
      await db.entries.delete(deletingEntry.id);
      setDeletingEntry(null);
      toast.success(appT.toastEntryDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleSaveProject = async (payload: ProjectPayload) => {
    try {
      if (payload.id !== undefined) {
        await db.projects.update(payload.id, {
          name: payload.name,
          client: payload.client,
          color: payload.color,
          hourlyRate: payload.hourlyRate,
          billable: payload.billable,
        });
        toast.success(
          appT.toastProjectUpdated.replace('{name}', payload.name),
        );
      } else {
        const id = await db.projects.add({
          name: payload.name,
          client: payload.client,
          color: payload.color,
          hourlyRate: payload.hourlyRate,
          billable: payload.billable,
          archived: false,
          createdAt: new Date().toISOString(),
        });
        if (!activeTimer && draftProjectId === NO_PROJECT_ID) {
          setDraftProjectId(id);
          setDraftBillable(payload.billable);
        }
        toast.success(
          appT.toastProjectCreated.replace('{name}', payload.name),
        );
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleToggleArchiveProject = async (project: Project) => {
    if (project.id === undefined) return;
    const nextArchived = !project.archived;
    try {
      await db.projects.update(project.id, { archived: nextArchived });
      if (nextArchived && !activeTimer && draftProjectId === project.id) {
        setDraftProjectId(NO_PROJECT_ID);
        setDraftBillable(false);
      }
      toast.success(
        (nextArchived
          ? appT.toastProjectArchived
          : appT.toastProjectRestored
        ).replace('{name}', project.name),
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleConfirmProjectModal = async () => {
    if (!deletingProjectState) return;
    const { project, entryCount } = deletingProjectState;
    if (project.id === undefined) return;
    if (entryCount > 0) {
      await handleToggleArchiveProject(project);
      setDeletingProjectState(null);
      return;
    }
    try {
      await db.projects.delete(project.id);
      if (!activeTimer && draftProjectId === project.id) {
        setDraftProjectId(NO_PROJECT_ID);
        setDraftBillable(false);
      }
      setDeletingProjectState(null);
      toast.success(
        appT.toastProjectDeleted.replace('{name}', project.name),
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleCurrencyChange = (currency: Currency) => {
    void db.settings.put({ id: SETTINGS_ID, currency });
  };

  const filteredEntries = useMemo(() => {
    const todayKey = getTodayKey();
    const weekStart = getWeekStartKey();
    const monthStart = getMonthStartKey();
    const query = searchQuery.trim().toLowerCase();

    return allEntries.filter((entry) => {
      if (dateRange === 'today' && entry.date !== todayKey) return false;
      if (dateRange === 'week' && entry.date < weekStart) return false;
      if (dateRange === 'month' && entry.date < monthStart) return false;

      if (projectFilter !== 'all') {
        const targetId = Number(projectFilter);
        if (entry.projectId !== targetId) return false;
      }

      if (query) {
        const project = projectMap.get(entry.projectId);
        const haystack = [
          entry.description,
          project?.name ?? '',
          project?.client ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [allEntries, dateRange, projectFilter, searchQuery, projectMap]);

  const summary = useMemo(() => {
    let totalSeconds = 0;
    let totalEarned = 0;
    const uniqueDays = new Set<string>();

    for (const entry of filteredEntries) {
      totalSeconds += entry.durationSeconds;
      totalEarned += calculateAmount(
        entry.durationSeconds,
        entry.hourlyRateSnapshot,
        entry.billable,
      );
      uniqueDays.add(entry.date);
    }

    const avgSecondsPerDay =
      uniqueDays.size > 0 ? Math.round(totalSeconds / uniqueDays.size) : 0;

    return {
      totalSeconds,
      totalEarned: roundMoney(totalEarned),
      count: filteredEntries.length,
      avgSecondsPerDay,
    };
  }, [filteredEntries]);

  const groupedEntries = useMemo(() => {
    const map = new Map<
      string,
      { dateKey: string; entries: TimeEntry[]; seconds: number; earned: number }
    >();

    for (const entry of filteredEntries) {
      let group = map.get(entry.date);
      if (!group) {
        group = { dateKey: entry.date, entries: [], seconds: 0, earned: 0 };
        map.set(entry.date, group);
      }
      group.entries.push(entry);
      group.seconds += entry.durationSeconds;
      group.earned += calculateAmount(
        entry.durationSeconds,
        entry.hourlyRateSnapshot,
        entry.billable,
      );
    }

    return Array.from(map.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey),
    );
  }, [filteredEntries]);

  const handleExportCsv = () => {
    if (filteredEntries.length === 0) {
      toast.info(appT.toastCsvEmpty);
      return;
    }
    downloadEntriesCsv(filteredEntries, projectMap, settings.currency, appT.csv);
    toast.success(
      appT.toastCsvExported.replace('{count}', String(filteredEntries.length)),
    );
  };

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-5">
        {/* Sticky / Hero Live Timer Bar */}
        <section
          className={`sticky top-[61px] z-30 rounded-2xl border p-3.5 shadow-sm backdrop-blur-md transition-colors sm:p-4 ${
            isRunning
              ? 'border-emerald-500/60 bg-white/95 dark:border-emerald-500/50 dark:bg-zinc-900/95'
              : 'border-zinc-200 bg-white/95 dark:border-zinc-800 dark:bg-zinc-900/95'
          }`}
        >
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <input
              type="text"
              value={currentDescription}
              onChange={(event) =>
                handleTimerDescriptionChange(event.target.value)
              }
              placeholder={appT.timerPlaceholder}
              className="h-11 min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />

            <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
              <select
                aria-label={appT.fieldProject}
                value={currentProjectId}
                onChange={(event) =>
                  handleTimerProjectChange(Number(event.target.value))
                }
                className="h-11 min-w-[140px] flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none lg:flex-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value={NO_PROJECT_ID}>{appT.noProject}</option>
                {activeProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleTimerBillableToggle}
                aria-pressed={currentBillable}
                aria-label={appT.billableToggleTitle}
                title={
                  currentBillable
                    ? appT.billableToggleTitle
                    : appT.nonBillable
                }
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  currentBillable
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-400 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-500 dark:hover:bg-zinc-800'
                }`}
              >
                <DollarSign className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex h-11 min-w-[96px] items-center justify-center rounded-xl bg-zinc-100 px-3 font-mono text-base font-bold tabular-nums text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                {formatClockHMS(elapsedSeconds)}
              </div>

              {isRunning ? (
                <button
                  type="button"
                  onClick={() => void handleStopTimer()}
                  className="inline-flex h-11 min-w-[100px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 sm:flex-none dark:bg-rose-500 dark:hover:bg-rose-400 cursor-pointer"
                >
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{appT.stopTimer}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStartTimer()}
                  className="inline-flex h-11 min-w-[100px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 sm:flex-none dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{appT.startTimer}</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setEntryModalState({ mode: 'create', entry: null })
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{appT.manualEntry}</span>
            </button>

            <select
              aria-label={appT.currencyLabel}
              value={settings.currency}
              onChange={(event) =>
                handleCurrencyChange(event.target.value as Currency)
              }
              className="h-8 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-xs font-semibold text-zinc-700 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Top Summary Cards */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
              {appT.summaryTotalTime}
            </span>
            <p className="mt-1 truncate text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {formatDurationShort(summary.totalSeconds)}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 sm:text-xs">
              {appT.summaryBillableAmount}
            </span>
            <p className="mt-1 truncate text-lg font-bold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-2xl">
              {formatCurrency(summary.totalEarned, settings.currency, language)}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
              {appT.summaryEntries}
            </span>
            <p className="mt-1 truncate text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {summary.count}
            </p>
            {summary.avgSecondsPerDay > 0 ? (
              <span className="hidden text-[11px] text-zinc-500 dark:text-zinc-400 sm:inline">
                {appT.avgPerDay.replace(
                  '{time}',
                  formatDurationShort(summary.avgSecondsPerDay),
                )}
              </span>
            ) : null}
          </div>
        </section>

        {/* Tabs */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setActiveTab('log')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                activeTab === 'log'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{appT.tabLog}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                activeTab === 'projects'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              <span>{appT.tabProjects}</span>
              {activeProjects.length > 0 ? (
                <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                  {activeProjects.length}
                </span>
              ) : null}
            </button>
          </div>

          {activeTab === 'log' ? (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{appT.exportCsv}</span>
            </button>
          ) : null}
        </div>

        {activeTab === 'log' ? (
          <section className="space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="inline-flex shrink-0 overflow-x-auto rounded-lg border border-zinc-200 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                {(
                  [
                    ['today', appT.rangeToday],
                    ['week', appT.rangeWeek],
                    ['month', appT.rangeMonth],
                    ['all', appT.rangeAll],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDateRange(key)}
                    className={`h-8 shrink-0 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      dateRange === key
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <select
                aria-label={appT.fieldProject}
                value={projectFilter}
                onChange={(event) => setProjectFilter(event.target.value)}
                className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <option value="all">{appT.allProjects}</option>
                <option value={String(NO_PROJECT_ID)}>{appT.noProject}</option>
                {allProjects.map((project) => (
                  <option key={project.id} value={String(project.id)}>
                    {project.name}
                  </option>
                ))}
              </select>

              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={appT.searchPlaceholder}
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white pr-3 pl-9 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none sm:text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* Grouped Entries List */}
            {allEntries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  <Clock className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-semibold">
                  {appT.emptyEntriesTitle}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                  {appT.emptyEntriesDescription}
                </p>
              </div>
            ) : groupedEntries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                {appT.noFilteredEntries}
              </div>
            ) : (
              <div className="space-y-4">
                {groupedEntries.map((group) => (
                  <div
                    key={group.dateKey}
                    className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50/80 px-4 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
                      <span className="font-semibold text-zinc-700 dark:text-zinc-200">
                        {formatDayHeading(
                          group.dateKey,
                          language,
                          appT.today,
                          appT.yesterday,
                        )}
                      </span>
                      <div className="flex items-center gap-3 tabular-nums">
                        {group.earned > 0 ? (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {formatCurrency(
                              group.earned,
                              settings.currency,
                              language,
                            )}
                          </span>
                        ) : null}
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {formatDurationShort(group.seconds)}
                        </span>
                      </div>
                    </div>

                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {group.entries.map((entry) => {
                        const project = projectMap.get(entry.projectId);
                        const style = project
                          ? (PROJECT_COLOR_STYLES[project.color] ??
                            PROJECT_COLOR_STYLES.emerald)
                          : null;
                        const earned = calculateAmount(
                          entry.durationSeconds,
                          entry.hourlyRateSnapshot,
                          entry.billable,
                        );

                        return (
                          <li
                            key={entry.id}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:flex-nowrap"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                {entry.description || appT.untitledEntry}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                  <span
                                    className={`h-2 w-2 rounded-full ${
                                      style ? style.dot : 'bg-zinc-400'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {project?.name ?? appT.noProject}
                                  </span>
                                </span>
                                <span>·</span>
                                <span className="tabular-nums">
                                  {formatTimeHHMM(entry.startTime)} –{' '}
                                  {formatTimeHHMM(entry.endTime)}
                                </span>
                                {entry.billable ? (
                                  <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    $
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <div className="text-right tabular-nums">
                                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                                  {formatDurationShort(entry.durationSeconds)}
                                </p>
                                {earned > 0 ? (
                                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                    {formatCurrency(
                                      earned,
                                      settings.currency,
                                      language,
                                    )}
                                  </p>
                                ) : null}
                              </div>

                              <button
                                type="button"
                                onClick={() => void handleContinueEntry(entry)}
                                aria-label={appT.continueTimer}
                                title={appT.continueTimer}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300 cursor-pointer"
                              >
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setEntryModalState({ mode: 'edit', entry })
                                }
                                aria-label={appT.editEntry}
                                title={appT.editEntry}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeletingEntry(entry)}
                                aria-label={appT.deleteEntry}
                                title={appT.deleteEntry}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <ProjectsTab
            projects={allProjects}
            entries={allEntries}
            currency={settings.currency}
            onNewProject={() =>
              setProjectModalState({ mode: 'create', project: null })
            }
            onEditProject={(project) =>
              setProjectModalState({ mode: 'edit', project })
            }
            onToggleArchive={handleToggleArchiveProject}
            onDeleteProject={(project, entryCount) =>
              setDeletingProjectState({ project, entryCount })
            }
          />
        )}
      </div>

      {projectModalState ? (
        <ProjectModal
          key={
            projectModalState.mode === 'edit'
              ? `edit-project-${projectModalState.project?.id}`
              : 'create-project'
          }
          project={projectModalState.project}
          currency={settings.currency}
          onClose={() => setProjectModalState(null)}
          onSave={handleSaveProject}
        />
      ) : null}

      {entryModalState ? (
        <EntryModal
          key={
            entryModalState.mode === 'edit'
              ? `edit-entry-${entryModalState.entry?.id}`
              : 'create-entry'
          }
          entry={entryModalState.entry}
          projects={allProjects}
          currency={settings.currency}
          onClose={() => setEntryModalState(null)}
          onSave={handleSaveEntry}
        />
      ) : null}

      <ConfirmModal
        isOpen={deletingEntry !== null}
        title={appT.deleteEntryTitle}
        description={appT.deleteEntryDescription
          .replace(
            '{name}',
            deletingEntry?.description || appT.untitledEntry,
          )
          .replace(
            '{duration}',
            formatDurationShort(deletingEntry?.durationSeconds ?? 0),
          )}
        confirmLabel={t.delete}
        onCancel={() => setDeletingEntry(null)}
        onConfirm={handleDeleteEntryConfirm}
      />

      <ConfirmModal
        isOpen={deletingProjectState !== null}
        title={
          deletingProjectState && deletingProjectState.entryCount > 0
            ? appT.cannotDeleteProjectTitle
            : appT.deleteProjectTitle
        }
        description={
          deletingProjectState
            ? deletingProjectState.entryCount > 0
              ? appT.cannotDeleteProjectDescription
                  .replace('{name}', deletingProjectState.project.name)
                  .replace(
                    '{count}',
                    String(deletingProjectState.entryCount),
                  )
              : appT.deleteProjectDescription.replace(
                  '{name}',
                  deletingProjectState.project.name,
                )
            : ''
        }
        confirmLabel={
          deletingProjectState && deletingProjectState.entryCount > 0
            ? appT.archiveProject
            : t.delete
        }
        variant={
          deletingProjectState && deletingProjectState.entryCount > 0
            ? 'archive'
            : 'danger'
        }
        onCancel={() => setDeletingProjectState(null)}
        onConfirm={handleConfirmProjectModal}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <TimeTrackerContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  CheckCircle2,
  Flame,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { ConfirmModal } from './components/ConfirmModal';
import { HabitCard } from './components/HabitCard';
import { HabitModal, type HabitPayload } from './components/HabitModal';
import { OverallHeatmap } from './components/OverallHeatmap';
import { APP_ID, db, type Habit } from './db';
import { appTranslations } from './i18n';
import { computeStats, getTodayKey } from './utils/streaks';

type ViewFilter = 'active' | 'archived';

function HabitTrackerContent() {
  const appT = useAppTranslations(appTranslations);

  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey());
  const [viewFilter, setViewFilter] = useState<ViewFilter>('active');
  const [habitModalState, setHabitModalState] = useState<{
    mode: 'create' | 'edit';
    habit: Habit | null;
  } | null>(null);
  const [deletingHabit, setDeletingHabit] = useState<Habit | null>(null);

  useEffect(() => {
    const syncToday = () => {
      const next = getTodayKey();
      setTodayKey((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('focus', syncToday);
    document.addEventListener('visibilitychange', syncToday);
    return () => {
      window.removeEventListener('focus', syncToday);
      document.removeEventListener('visibilitychange', syncToday);
    };
  }, []);

  const habitsRaw = useLiveQuery(() => db.habits.toArray(), []);
  const checkinsRaw = useLiveQuery(() => db.checkins.toArray(), []);

  const allHabits = useMemo(() => habitsRaw ?? [], [habitsRaw]);
  const allCheckins = useMemo(() => checkinsRaw ?? [], [checkinsRaw]);

  const activeHabits = useMemo(
    () => allHabits.filter((habit) => !habit.archived),
    [allHabits],
  );
  const archivedHabits = useMemo(
    () => allHabits.filter((habit) => habit.archived),
    [allHabits],
  );

  const checkinsByHabit = useMemo(() => {
    const map = new Map<number, Set<string>>();
    for (const entry of allCheckins) {
      let set = map.get(entry.habitId);
      if (!set) {
        set = new Set<string>();
        map.set(entry.habitId, set);
      }
      set.add(entry.date);
    }
    return map;
  }, [allCheckins]);

  const activeHabitIdSet = useMemo(() => {
    const set = new Set<number>();
    for (const habit of activeHabits) {
      if (habit.id !== undefined) {
        set.add(habit.id);
      }
    }
    return set;
  }, [activeHabits]);

  const completedByDate = useMemo(() => {
    const counts = new Map<string, number>();
    const seenPerDate = new Map<string, Set<number>>();
    for (const entry of allCheckins) {
      if (!activeHabitIdSet.has(entry.habitId)) continue;
      let seen = seenPerDate.get(entry.date);
      if (!seen) {
        seen = new Set<number>();
        seenPerDate.set(entry.date, seen);
      }
      if (!seen.has(entry.habitId)) {
        seen.add(entry.habitId);
        counts.set(entry.date, seen.size);
      }
    }
    return counts;
  }, [allCheckins, activeHabitIdSet]);

  const summary = useMemo(() => {
    const totalActive = activeHabits.length;
    if (totalActive === 0) {
      return {
        doneToday: 0,
        totalActive: 0,
        bestActiveStreak: 0,
        avgConsistency: 0,
      };
    }

    let doneToday = 0;
    let bestActiveStreak = 0;
    let consistencySum = 0;

    for (const habit of activeHabits) {
      const dates =
        habit.id !== undefined
          ? (checkinsByHabit.get(habit.id) ?? new Set<string>())
          : new Set<string>();
      if (dates.has(todayKey)) {
        doneToday += 1;
      }
      const stats = computeStats(dates, habit.createdAt, todayKey);
      if (stats.currentStreak > bestActiveStreak) {
        bestActiveStreak = stats.currentStreak;
      }
      consistencySum += stats.completionRate;
    }

    return {
      doneToday,
      totalActive,
      bestActiveStreak,
      avgConsistency: Math.round(consistencySum / totalActive),
    };
  }, [activeHabits, checkinsByHabit, todayKey]);

  const visibleHabits = viewFilter === 'active' ? activeHabits : archivedHabits;

  const handleToggleDate = async (habitId: number, dateKey: string) => {
    try {
      await db.transaction('rw', db.checkins, async () => {
        const existing = await db.checkins
          .where('[habitId+date]')
          .equals([habitId, dateKey])
          .first();
        if (existing && existing.id !== undefined) {
          await db.checkins.delete(existing.id);
        } else {
          await db.checkins.add({ habitId, date: dateKey });
        }
      });
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleSaveHabit = async (payload: HabitPayload) => {
    try {
      if (payload.id !== undefined) {
        await db.habits.update(payload.id, {
          name: payload.name,
          color: payload.color,
          icon: payload.icon,
          targetPerWeek: payload.targetPerWeek,
          notes: payload.notes,
        });
        toast.success(appT.toastUpdated.replace('{name}', payload.name));
      } else {
        await db.habits.add({
          name: payload.name,
          color: payload.color,
          icon: payload.icon,
          targetPerWeek: payload.targetPerWeek,
          notes: payload.notes,
          archived: false,
          createdAt: getTodayKey(),
        });
        setViewFilter('active');
        toast.success(appT.toastCreated.replace('{name}', payload.name));
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleToggleArchive = async (habit: Habit) => {
    if (habit.id === undefined) return;
    const nextArchived = !habit.archived;
    try {
      await db.habits.update(habit.id, { archived: nextArchived });
      toast.success(
        (nextArchived ? appT.toastArchived : appT.toastRestored).replace(
          '{name}',
          habit.name,
        ),
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleDeleteHabitConfirm = async () => {
    if (!deletingHabit || deletingHabit.id === undefined) return;
    const id = deletingHabit.id;
    const name = deletingHabit.name;
    try {
      await db.transaction('rw', db.habits, db.checkins, async () => {
        await db.checkins.where('habitId').equals(id).delete();
        await db.habits.delete(id);
      });
      setDeletingHabit(null);
      toast.success(appT.toastDeleted.replace('{name}', name));
    } catch {
      toast.error(appT.toastError);
    }
  };

  const bestStreakSubtitle =
    summary.bestActiveStreak === 1
      ? appT.daySingular
      : appT.daysPlural.replace('{count}', String(summary.bestActiveStreak));

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-5">
        {/* Top Summary Strip */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 sm:text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{appT.summaryDoneToday}</span>
            </div>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {summary.doneToday}
              <span className="text-sm font-medium text-zinc-400 dark:text-zinc-500 sm:text-base">
                {' '}
                / {summary.totalActive}
              </span>
            </p>
            <span className="hidden text-[11px] text-zinc-500 dark:text-zinc-400 sm:inline">
              {appT.ofActive}
            </span>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 sm:text-xs">
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{appT.summaryBestStreak}</span>
            </div>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {appT.daysUnit.replace(
                '{count}',
                String(summary.bestActiveStreak),
              )}
            </p>
            <span className="hidden text-[11px] text-zinc-500 dark:text-zinc-400 sm:inline">
              {bestStreakSubtitle}
            </span>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
              <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{appT.summaryConsistency}</span>
            </div>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {summary.avgConsistency}%
            </p>
            <span className="hidden text-[11px] text-zinc-500 dark:text-zinc-400 sm:inline">
              {appT.statRate}
            </span>
          </div>
        </section>

        {/* Overall Consistency Heatmap */}
        {activeHabits.length > 0 ? (
          <OverallHeatmap
            completedByDate={completedByDate}
            activeCount={activeHabits.length}
            todayKey={todayKey}
          />
        ) : null}

        {/* Controls & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setViewFilter('active')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                viewFilter === 'active'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <span>{appT.filterActive}</span>
              <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                {activeHabits.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setViewFilter('archived')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                viewFilter === 'archived'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <span>{appT.filterArchived}</span>
              {archivedHabits.length > 0 ? (
                <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                  {archivedHabits.length}
                </span>
              ) : null}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setHabitModalState({ mode: 'create', habit: null })}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{appT.addHabit}</span>
          </button>
        </div>

        {/* Habit Cards or Empty State */}
        {visibleHabits.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              {viewFilter === 'active' ? (
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Archive className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <h2 className="mt-4 text-base font-semibold">
              {viewFilter === 'active'
                ? appT.emptyActiveTitle
                : appT.emptyArchivedTitle}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
              {viewFilter === 'active'
                ? appT.emptyActiveDescription
                : appT.emptyArchivedDescription}
            </p>
            {viewFilter === 'active' ? (
              <button
                type="button"
                onClick={() =>
                  setHabitModalState({ mode: 'create', habit: null })
                }
                className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.addHabit}</span>
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            {visibleHabits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                checkinDates={
                  habit.id !== undefined
                    ? (checkinsByHabit.get(habit.id) ?? new Set<string>())
                    : new Set<string>()
                }
                todayKey={todayKey}
                onToggleDate={handleToggleDate}
                onEdit={(target) =>
                  setHabitModalState({ mode: 'edit', habit: target })
                }
                onToggleArchive={handleToggleArchive}
                onDelete={(target) => setDeletingHabit(target)}
              />
            ))}
          </div>
        )}
      </div>

      {habitModalState ? (
        <HabitModal
          key={
            habitModalState.mode === 'edit'
              ? `edit-${habitModalState.habit?.id}`
              : 'create-habit'
          }
          habit={habitModalState.habit}
          onClose={() => setHabitModalState(null)}
          onSave={handleSaveHabit}
        />
      ) : null}

      <ConfirmModal
        isOpen={deletingHabit !== null}
        title={appT.deleteHabitTitle}
        description={appT.deleteHabitDescription.replace(
          '{name}',
          deletingHabit?.name ?? '',
        )}
        confirmLabel={appT.deleteHabitConfirm}
        onCancel={() => setDeletingHabit(null)}
        onConfirm={handleDeleteHabitConfirm}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <HabitTrackerContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

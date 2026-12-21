import { useAppTranslations, useLanguage } from '@local-apps/ui';
import {
  Archive,
  ArchiveRestore,
  Check,
  Flame,
  Pencil,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { HABIT_COLOR_STYLES, type Habit } from '../db';
import { appTranslations } from '../i18n';
import {
  computeStats,
  formatDisplayDate,
  formatMonthShort,
  getAlignedHeatmapWeeks,
} from '../utils/streaks';

export interface HabitCardProps {
  habit: Habit;
  checkinDates: Set<string>;
  todayKey: string;
  onToggleDate: (habitId: number, dateKey: string) => Promise<void>;
  onEdit: (habit: Habit) => void;
  onToggleArchive: (habit: Habit) => Promise<void>;
  onDelete: (habit: Habit) => void;
}

const HABIT_WEEKS = 16;

export function HabitCard({
  habit,
  checkinDates,
  todayKey,
  onToggleDate,
  onEdit,
  onToggleArchive,
  onDelete,
}: HabitCardProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const scrollRef = useRef<HTMLDivElement>(null);

  const colorStyle = HABIT_COLOR_STYLES[habit.color] ?? HABIT_COLOR_STYLES.emerald;
  const isDoneToday = checkinDates.has(todayKey);

  const stats = useMemo(
    () => computeStats(checkinDates, habit.createdAt, todayKey),
    [checkinDates, habit.createdAt, todayKey],
  );

  const weeks = useMemo(
    () => getAlignedHeatmapWeeks(HABIT_WEEKS, todayKey),
    [todayKey],
  );

  const monthLabels = useMemo(() => {
    const labels: (string | null)[] = [];
    let lastMonth = '';
    for (let i = 0; i < weeks.length; i += 1) {
      const firstValid = weeks[i].find((d): d is string => d !== null);
      if (!firstValid) {
        labels.push(null);
        continue;
      }
      const monthKey = firstValid.slice(0, 7);
      if (monthKey !== lastMonth) {
        labels.push(formatMonthShort(firstValid, language));
        lastMonth = monthKey;
      } else {
        labels.push(null);
      }
    }
    return labels;
  }, [weeks, language]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [weeks]);

  const targetBadge =
    habit.targetPerWeek === 7
      ? appT.dailyLabel
      : appT.perWeekLabel.replace('{count}', String(habit.targetPerWeek));

  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition-colors dark:border-zinc-800 dark:bg-zinc-900">
      {/* Top Row: Identity + 1-Tap Today Check-Off */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div
            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${colorStyle.softBg}`}
            aria-hidden="true"
          >
            <span>{habit.icon}</span>
            <span
              className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-zinc-900 ${colorStyle.dot}`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {habit.name}
              </h3>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {targetBadge}
              </span>
            </div>
            {habit.notes ? (
              <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                {habit.notes}
              </p>
            ) : null}
          </div>
        </div>

        {/* Big 44px+ Today Check-off Button */}
        {!habit.archived && habit.id !== undefined ? (
          <button
            type="button"
            onClick={() => void onToggleDate(habit.id!, todayKey)}
            aria-pressed={isDoneToday}
            aria-label={
              isDoneToday
                ? `${appT.doneToday}: ${habit.name}`
                : `${appT.markDoneToday}: ${habit.name}`
            }
            title={isDoneToday ? appT.doneToday : appT.markDoneToday}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 transition-all active:scale-95 cursor-pointer sm:w-auto sm:gap-1.5 sm:px-3.5 ${
              isDoneToday
                ? `${colorStyle.solidBg} ${colorStyle.solidBgHover} border-transparent shadow-xs`
                : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:bg-zinc-800'
            }`}
          >
            <Check
              className={`h-5 w-5 transition-transform ${
                isDoneToday ? 'scale-110 stroke-[3]' : 'stroke-[2]'
              }`}
              aria-hidden="true"
            />
            <span className="hidden text-xs font-semibold sm:inline">
              {isDoneToday ? appT.doneToday : appT.markDoneToday}
            </span>
          </button>
        ) : null}
      </div>

      {/* Compact Stats Strip */}
      <div className="mt-3.5 grid grid-cols-4 gap-2">
        <div className="rounded-xl bg-zinc-50 px-2.5 py-2 dark:bg-zinc-950/60">
          <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <Flame className="h-3 w-3 text-amber-500" aria-hidden="true" />
            <span className="truncate">{appT.statCurrent}</span>
          </div>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
            {appT.daysUnit.replace('{count}', String(stats.currentStreak))}
          </p>
        </div>

        <div className="rounded-xl bg-zinc-50 px-2.5 py-2 dark:bg-zinc-950/60">
          <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <Trophy className="h-3 w-3 text-emerald-500" aria-hidden="true" />
            <span className="truncate">{appT.statBest}</span>
          </div>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
            {appT.daysUnit.replace('{count}', String(stats.longestStreak))}
          </p>
        </div>

        <div className="rounded-xl bg-zinc-50 px-2.5 py-2 dark:bg-zinc-950/60">
          <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {appT.statTotal}
          </span>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
            {stats.totalCheckins}
          </p>
        </div>

        <div className="rounded-xl bg-zinc-50 px-2.5 py-2 dark:bg-zinc-950/60">
          <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {appT.statRate}
          </span>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
            {stats.completionRate}%
          </p>
        </div>
      </div>

      {/* Individual Clickable Heatmap Grid */}
      <div className="mt-3.5">
        <div ref={scrollRef} className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5">
            <div className="flex flex-col pt-4 pr-0.5">
              {appT.weekdaysShort.map((label, idx) => (
                <span
                  key={idx}
                  className={`mb-1 flex h-3.5 items-center text-[10px] font-medium text-zinc-400 dark:text-zinc-500 ${
                    idx === 0 || idx === 2 || idx === 4
                      ? 'opacity-100'
                      : 'opacity-0'
                  }`}
                  aria-hidden="true"
                >
                  {label}
                </span>
              ))}
            </div>

            <div className="flex gap-1">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col">
                  <div className="mb-1 h-3 w-3.5 overflow-visible text-[10px] font-medium whitespace-nowrap text-zinc-400 dark:text-zinc-500">
                    {monthLabels[wIdx] ?? ''}
                  </div>
                  <div className="flex flex-col gap-1">
                    {week.map((dateKey, dIdx) => {
                      if (dateKey === null) {
                        return (
                          <span
                            key={`empty-${wIdx}-${dIdx}`}
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        );
                      }

                      const checked = checkinDates.has(dateKey);
                      const isToday = dateKey === todayKey;
                      const dateLabel =
                        dateKey === todayKey
                          ? appT.todayLabel
                          : formatDisplayDate(dateKey, language);
                      const tooltip = `${dateLabel}: ${
                        checked ? appT.heatmapDayDone : appT.heatmapDayMissed
                      }`;

                      return (
                        <button
                          key={dateKey}
                          type="button"
                          disabled={habit.id === undefined}
                          title={tooltip}
                          aria-label={`${habit.name} — ${tooltip}`}
                          aria-pressed={checked}
                          onClick={() => {
                            if (habit.id !== undefined) {
                              void onToggleDate(habit.id, dateKey);
                            }
                          }}
                          className={`h-3.5 w-3.5 rounded-[3px] transition-all active:scale-90 cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-400/70 ${
                            checked
                              ? `${colorStyle.cellFilled} ${colorStyle.cellFilledHover}`
                              : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700'
                          } ${
                            isToday
                              ? 'ring-1 ring-zinc-900/50 dark:ring-zinc-100/60'
                              : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Hint + Actions */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
          {appT.heatmapToggleHint}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(habit)}
            aria-label={`${appT.actionEdit}: ${habit.name}`}
            title={appT.actionEdit}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => void onToggleArchive(habit)}
            aria-label={`${
              habit.archived ? appT.actionRestore : appT.actionArchive
            }: ${habit.name}`}
            title={habit.archived ? appT.actionRestore : appT.actionArchive}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {habit.archived ? (
              <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onDelete(habit)}
            aria-label={`${t.delete}: ${habit.name}`}
            title={appT.actionDelete}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

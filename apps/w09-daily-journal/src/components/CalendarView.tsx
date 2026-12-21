import { useAppTranslations, useLanguage } from '@local-apps/ui';
import {
  ChevronLeft,
  ChevronRight,
  PenLine,
  Star,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { MOOD_META, type JournalEntry } from '../db';
import { appTranslations } from '../i18n';
import {
  formatLongDate,
  formatMonthYear,
  getMonthCalendarCells,
  parseDateKey,
  stepMonth,
} from '../utils/date';

export interface CalendarViewProps {
  entriesByDate: Map<string, JournalEntry>;
  selectedDate: string;
  todayKey: string;
  onOpenDateInEditor: (dateKey: string) => void;
}

export function CalendarView({
  entriesByDate,
  selectedDate,
  todayKey,
  onOpenDateInEditor,
}: CalendarViewProps) {
  const { language } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const initialDate = parseDateKey(selectedDate);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [previewDate, setPreviewDate] = useState(selectedDate);

  const cells = useMemo(
    () => getMonthCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const monthKeyPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthEntryCount = useMemo(() => {
    let count = 0;
    for (const key of entriesByDate.keys()) {
      if (key.startsWith(monthKeyPrefix)) {
        count += 1;
      }
    }
    return count;
  }, [entriesByDate, monthKeyPrefix]);

  const previewEntry = entriesByDate.get(previewDate) ?? null;

  const handleStep = (delta: number) => {
    const next = stepMonth(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.month);
  };

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
        {/* Month Header */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label={appT.prevMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="text-center">
            <h2 className="text-sm font-semibold capitalize text-zinc-900 dark:text-zinc-100 sm:text-base">
              {formatMonthYear(viewYear, viewMonth, language)}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {appT.monthSummary.replace('{count}', String(monthEntryCount))}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label={appT.nextMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {appT.weekdaysShort.map((label) => (
            <span
              key={label}
              className="py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500"
            >
              {label}
            </span>
          ))}
        </div>

        {/* Day Grid */}
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((cell, index) => {
            if (!cell.dateKey || cell.dayNumber === null) {
              return <div key={`blank-${index}`} className="h-12" />;
            }

            const entry = entriesByDate.get(cell.dateKey);
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === previewDate;
            const isFuture = cell.dateKey > todayKey;
            const dotClass = entry?.mood
              ? MOOD_META[entry.mood].dotClass
              : 'bg-emerald-500 dark:bg-emerald-400';

            return (
              <button
                key={cell.dateKey}
                type="button"
                disabled={isFuture}
                onClick={() => setPreviewDate(cell.dateKey!)}
                className={`relative flex h-12 flex-col items-center justify-center rounded-xl border text-xs font-semibold tabular-nums transition-all sm:h-14 sm:text-sm ${
                  isFuture
                    ? 'cursor-not-allowed border-transparent text-zinc-300 dark:text-zinc-700'
                    : isSelected
                      ? 'cursor-pointer border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                      : entry
                        ? 'cursor-pointer border-emerald-200 bg-emerald-50/60 text-zinc-900 hover:bg-emerald-100/70 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-zinc-100 dark:hover:bg-emerald-950/50'
                        : isToday
                          ? 'cursor-pointer border-zinc-400 bg-zinc-50 text-zinc-900 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-100'
                          : 'cursor-pointer border-transparent text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                <span>{cell.dayNumber}</span>
                {entry ? (
                  <span className="mt-0.5 flex items-center gap-0.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected
                          ? 'bg-emerald-400 dark:bg-emerald-600'
                          : dotClass
                      }`}
                      aria-hidden="true"
                    />
                    {entry.favorite ? (
                      <Star
                        className="h-2.5 w-2.5 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-4 border-t border-zinc-100 pt-3 text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400"
              aria-hidden="true"
            />
            {appT.calendarLegendEntry}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Star
              className="h-3 w-3 fill-amber-400 text-amber-400"
              aria-hidden="true"
            />
            {appT.calendarLegendFavorite}
          </span>
        </div>
      </div>

      {/* Selected Date Preview Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100 sm:text-base">
              {formatLongDate(previewDate, language)}
            </h3>
            {previewEntry?.mood ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${MOOD_META[previewEntry.mood].badgeClass}`}
              >
                <span aria-hidden="true">
                  {MOOD_META[previewEntry.mood].emoji}
                </span>
                <span>{appT.moods[previewEntry.mood]}</span>
              </span>
            ) : null}
            {previewEntry?.favorite ? (
              <Star
                className="h-4 w-4 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onOpenDateInEditor(previewDate)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {previewEntry ? appT.calendarOpenBtn : appT.calendarWriteBtn}
            </span>
          </button>
        </div>

        {previewEntry ? (
          <div className="mt-4 space-y-3 text-sm">
            {previewEntry.gratefulFor.trim() ? (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {appT.promptGratefulTitle}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
                  {previewEntry.gratefulFor}
                </p>
              </div>
            ) : null}
            {previewEntry.highlight.trim() ? (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  {appT.promptHighlightTitle}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
                  {previewEntry.highlight}
                </p>
              </div>
            ) : null}
            {previewEntry.tomorrowFocus.trim() ? (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  {appT.promptTomorrowTitle}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
                  {previewEntry.tomorrowFocus}
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            {appT.calendarEmptyDay}
          </p>
        )}
      </div>
    </section>
  );
}

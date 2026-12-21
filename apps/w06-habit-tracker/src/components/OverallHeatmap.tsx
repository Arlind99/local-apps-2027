import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { CalendarDays, ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { appTranslations } from '../i18n';
import {
  formatDisplayDate,
  formatMonthShort,
  getAlignedHeatmapWeeks,
  getIntensityLevel,
} from '../utils/streaks';

export interface OverallHeatmapProps {
  completedByDate: Map<string, number>;
  activeCount: number;
  todayKey: string;
}

const OVERALL_WEEKS = 20;

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-zinc-100 dark:bg-zinc-800/80',
  1: 'bg-emerald-200 dark:bg-emerald-950/90',
  2: 'bg-emerald-300 dark:bg-emerald-800',
  3: 'bg-emerald-500 dark:bg-emerald-600',
  4: 'bg-emerald-700 dark:bg-emerald-400',
};

export function OverallHeatmap({
  completedByDate,
  activeCount,
  todayKey,
}: OverallHeatmapProps) {
  const { language } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [isExpanded, setIsExpanded] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(todayKey);

  const weeks = useMemo(
    () => getAlignedHeatmapWeeks(OVERALL_WEEKS, todayKey),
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
    if (isExpanded && scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [isExpanded, weeks]);

  const activeInfoDate = selectedDate ?? todayKey;
  const activeInfoDone = completedByDate.get(activeInfoDate) ?? 0;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {appT.overallHeatmapTitle}
            </h2>
            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
              {appT.overallHeatmapSubtitle.replace(
                '{weeks}',
                String(OVERALL_WEEKS),
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <span>
            {isExpanded ? appT.overallHeatmapHide : appT.overallHeatmapShow}
          </span>
          {isExpanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {isExpanded ? (
        <div className="mt-4 space-y-3">
          <div
            ref={scrollRef}
            className="overflow-x-auto pb-1"
          >
            <div className="inline-flex gap-1.5">
              {/* Weekday labels column */}
              <div className="flex flex-col pt-5 pr-1">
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

              {/* Week columns */}
              <div className="flex gap-1">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="flex flex-col">
                    <div className="mb-1 h-4 w-3.5 overflow-visible text-[10px] font-medium whitespace-nowrap text-zinc-400 dark:text-zinc-500">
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

                        const done = completedByDate.get(dateKey) ?? 0;
                        const level = getIntensityLevel(done, activeCount);
                        const isToday = dateKey === todayKey;
                        const isSelected = dateKey === activeInfoDate;
                        const label = appT.heatmapTooltipOverall
                          .replace(
                            '{date}',
                            formatDisplayDate(dateKey, language),
                          )
                          .replace('{done}', String(done))
                          .replace('{total}', String(activeCount));

                        return (
                          <button
                            key={dateKey}
                            type="button"
                            title={label}
                            aria-label={label}
                            onMouseEnter={() => setSelectedDate(dateKey)}
                            onFocus={() => setSelectedDate(dateKey)}
                            onClick={() => setSelectedDate(dateKey)}
                            className={`h-3.5 w-3.5 rounded-[3px] transition-transform cursor-pointer focus:outline-none ${INTENSITY_CLASSES[level]} ${
                              isSelected
                                ? 'ring-2 ring-zinc-900/60 dark:ring-zinc-100/70'
                                : isToday
                                  ? 'ring-1 ring-emerald-700/70 dark:ring-emerald-300/70'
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

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {appT.heatmapTooltipOverall
                .replace(
                  '{date}',
                  activeInfoDate === todayKey
                    ? appT.todayLabel
                    : formatDisplayDate(activeInfoDate, language),
                )
                .replace('{done}', String(activeInfoDone))
                .replace('{total}', String(activeCount))}
            </span>

            <div className="flex items-center gap-1 text-[11px]">
              <span>{appT.heatmapLess}</span>
              {([0, 1, 2, 3, 4] as const).map((level) => (
                <span
                  key={level}
                  className={`inline-block h-3 w-3 rounded-[2px] ${INTENSITY_CLASSES[level]}`}
                  aria-hidden="true"
                />
              ))}
              <span>{appT.heatmapMore}</span>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

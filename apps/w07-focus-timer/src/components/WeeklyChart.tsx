import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { BarChart3 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { appTranslations } from '../i18n';
import {
  formatDateShort,
  formatFocusDuration,
  type WeeklyDayPoint,
} from '../utils/time';

export interface WeeklyChartProps {
  data: WeeklyDayPoint[];
}

export function WeeklyChart({ data }: WeeklyChartProps) {
  const { language } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const { maxMinutes, totalMinutes } = useMemo(() => {
    let max = 0;
    let sum = 0;
    for (const point of data) {
      if (point.minutes > max) max = point.minutes;
      sum += point.minutes;
    }
    return { maxMinutes: Math.max(max, 30), totalMinutes: sum };
  }, [data]);

  const activePoint =
    data.find((point) => point.dateKey === selectedKey) ??
    data[data.length - 1] ??
    null;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {appT.chartTitle}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {appT.chartSubtitle}
            </p>
          </div>
        </div>

        <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
          {appT.chartTotalLabel.replace(
            '{time}',
            formatFocusDuration(totalMinutes),
          )}
        </span>
      </div>

      {/* 7-Day Pure CSS Bar Chart */}
      <div className="mt-5 grid grid-cols-7 items-end gap-2 sm:gap-3">
        {data.map((point) => {
          const heightPct =
            point.minutes > 0
              ? Math.max(8, Math.round((point.minutes / maxMinutes) * 100))
              : 0;
          const isSelected = activePoint?.dateKey === point.dateKey;
          const dayLabel = point.isToday
            ? appT.todayLabel
            : appT.weekdaysShort[point.weekdayIndex];
          const tooltip = appT.chartTooltip
            .replace('{day}', appT.weekdaysShort[point.weekdayIndex])
            .replace('{date}', formatDateShort(point.dateKey, language))
            .replace('{time}', formatFocusDuration(point.minutes))
            .replace('{sessions}', String(point.sessions));

          return (
            <button
              key={point.dateKey}
              type="button"
              title={tooltip}
              aria-label={tooltip}
              onMouseEnter={() => setSelectedKey(point.dateKey)}
              onFocus={() => setSelectedKey(point.dateKey)}
              onClick={() => setSelectedKey(point.dateKey)}
              className="group flex flex-col items-center gap-1.5 rounded-xl p-1 focus:outline-none focus:ring-2 focus:ring-zinc-400/50 cursor-pointer"
            >
              <span className="h-4 text-[10px] font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">
                {point.minutes > 0 ? formatFocusDuration(point.minutes) : ''}
              </span>

              <div className="flex h-28 w-full max-w-[44px] items-end rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800/70">
                {point.minutes > 0 ? (
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-md transition-all duration-300 ${
                      point.isToday
                        ? 'bg-emerald-600 dark:bg-emerald-400'
                        : isSelected
                          ? 'bg-zinc-700 dark:bg-zinc-200'
                          : 'bg-emerald-400/80 group-hover:bg-emerald-500 dark:bg-emerald-600/80 dark:group-hover:bg-emerald-500'
                    }`}
                  />
                ) : (
                  <div className="h-1 w-full rounded-full bg-zinc-200 dark:bg-zinc-700" />
                )}
              </div>

              <span
                className={`text-[11px] font-medium ${
                  point.isToday
                    ? 'font-bold text-emerald-700 dark:text-emerald-400'
                    : isSelected
                      ? 'text-zinc-900 dark:text-zinc-100'
                      : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {dayLabel}
              </span>
            </button>
          );
        })}
      </div>

      {activePoint ? (
        <div className="mt-3 border-t border-zinc-100 pt-2.5 text-center text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          {appT.chartTooltip
            .replace('{day}', appT.weekdaysShort[activePoint.weekdayIndex])
            .replace('{date}', formatDateShort(activePoint.dateKey, language))
            .replace('{time}', formatFocusDuration(activePoint.minutes))
            .replace('{sessions}', String(activePoint.sessions))}
        </div>
      ) : null}
    </section>
  );
}

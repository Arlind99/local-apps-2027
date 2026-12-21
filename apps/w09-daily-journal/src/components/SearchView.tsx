import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { BookOpen, Search, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MOOD_META, MOODS, type JournalEntry, type JournalMood } from '../db';
import { appTranslations } from '../i18n';
import {
  entryMatchesQuery,
  formatShortDate,
  splitHighlightSegments,
} from '../utils/date';

export interface SearchViewProps {
  entries: JournalEntry[];
  onOpenEntry: (dateKey: string) => void;
}

type SearchFilter = 'all' | 'favorites' | JournalMood;

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = useMemo(
    () => splitHighlightSegments(text, query),
    [text, query],
  );
  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark
            key={index}
            className="rounded-sm bg-amber-200/80 px-0.5 text-zinc-950 dark:bg-amber-500/40 dark:text-amber-100"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

export function SearchView({ entries, onOpenEntry }: SearchViewProps) {
  const { language } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');

  const results = useMemo(() => {
    return entries
      .filter((entry) => {
        if (filter === 'favorites' && !entry.favorite) return false;
        if (
          filter !== 'all' &&
          filter !== 'favorites' &&
          entry.mood !== filter
        ) {
          return false;
        }
        return entryMatchesQuery(entry, query);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, filter, query]);

  return (
    <section className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={appT.searchPlaceholder}
            className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 pr-3.5 pl-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              {appT.filterAll}
            </button>

            <button
              type="button"
              onClick={() => setFilter('favorites')}
              className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                filter === 'favorites'
                  ? 'border-amber-500 bg-amber-500 text-white dark:bg-amber-400 dark:text-zinc-950'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <Star className="h-3 w-3" aria-hidden="true" />
              <span>{appT.filterFavorites}</span>
            </button>

            {MOODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFilter(m)}
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  filter === m
                    ? MOOD_META[m].activeClass
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                <span aria-hidden="true">{MOOD_META[m].emoji}</span>
                <span className="hidden sm:inline">{appT.moods[m]}</span>
              </button>
            ))}
          </div>

          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {appT.resultsCount.replace('{count}', String(results.length))}
          </span>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold">
            {appT.emptySearchTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
            {appT.emptySearchDescription}
          </p>
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          {appT.noSearchMatches}
        </div>
      ) : (
        <ul className="space-y-3">
          {results.map((entry) => (
            <li key={entry.date}>
              <button
                type="button"
                onClick={() => onOpenEntry(entry.date)}
                className="w-full rounded-2xl border border-zinc-200 bg-white p-4 text-left shadow-xs transition-colors hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/40 cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
                      {formatShortDate(entry.date, language)}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                      <HighlightedText text={entry.date} query={query} />
                    </span>
                    {entry.mood ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${MOOD_META[entry.mood].badgeClass}`}
                      >
                        <span aria-hidden="true">
                          {MOOD_META[entry.mood].emoji}
                        </span>
                        <span>{appT.moods[entry.mood]}</span>
                      </span>
                    ) : null}
                    {entry.favorite ? (
                      <Star
                        className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {appT.openEntry} →
                  </span>
                </div>

                <div className="mt-3 space-y-2 text-sm">
                  {entry.gratefulFor.trim() ? (
                    <p className="line-clamp-2 text-zinc-700 dark:text-zinc-300">
                      <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        {appT.promptGratefulTitle}:
                      </span>
                      <HighlightedText text={entry.gratefulFor} query={query} />
                    </p>
                  ) : null}
                  {entry.highlight.trim() ? (
                    <p className="line-clamp-2 text-zinc-700 dark:text-zinc-300">
                      <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        {appT.promptHighlightTitle}:
                      </span>
                      <HighlightedText text={entry.highlight} query={query} />
                    </p>
                  ) : null}
                  {entry.tomorrowFocus.trim() ? (
                    <p className="line-clamp-2 text-zinc-700 dark:text-zinc-300">
                      <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        {appT.promptTomorrowTitle}:
                      </span>
                      <HighlightedText
                        text={entry.tomorrowFocus}
                        query={query}
                      />
                    </p>
                  ) : null}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

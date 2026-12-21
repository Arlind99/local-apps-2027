import { useAppTranslations, useLanguage } from '@local-apps/ui';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  Save,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MOOD_META,
  MOODS,
  type JournalEntry,
  type JournalMood,
} from '../db';
import { appTranslations } from '../i18n';
import {
  addDaysToKey,
  formatLongDate,
  hasEntryContent,
} from '../utils/date';

export interface JournalDraft {
  date: string;
  gratefulFor: string;
  highlight: string;
  tomorrowFocus: string;
  mood?: JournalMood;
  favorite?: boolean;
}

export interface JournalEditorProps {
  dateKey: string;
  todayKey: string;
  existingEntry: JournalEntry | undefined;
  onSelectDate: (dateKey: string) => void;
  onSaveDraft: (draft: JournalDraft, showToast: boolean) => Promise<void>;
  onRequestDelete: (entry: JournalEntry) => void;
}

function autoGrow(element: HTMLTextAreaElement | null) {
  if (!element) return;
  element.style.height = 'auto';
  element.style.height = `${Math.max(88, element.scrollHeight)}px`;
}

export function JournalEditor({
  dateKey,
  todayKey,
  existingEntry,
  onSelectDate,
  onSaveDraft,
  onRequestDelete,
}: JournalEditorProps) {
  const { language } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [gratefulFor, setGratefulFor] = useState(
    existingEntry?.gratefulFor ?? '',
  );
  const [highlight, setHighlight] = useState(existingEntry?.highlight ?? '');
  const [tomorrowFocus, setTomorrowFocus] = useState(
    existingEntry?.tomorrowFocus ?? '',
  );
  const [mood, setMood] = useState<JournalMood | undefined>(
    existingEntry?.mood,
  );
  const [favorite, setFavorite] = useState<boolean>(
    existingEntry?.favorite ?? false,
  );
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>(
    existingEntry ? 'saved' : 'idle',
  );

  const isDirtyRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const gratefulRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLTextAreaElement>(null);
  const tomorrowRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    autoGrow(gratefulRef.current);
    autoGrow(highlightRef.current);
    autoGrow(tomorrowRef.current);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const persist = useCallback(
    async (draft: JournalDraft, showToast: boolean) => {
      if (!hasEntryContent(draft) && !existingEntry) {
        setSaveState('idle');
        return;
      }
      setSaveState('saving');
      try {
        await onSaveDraft(draft, showToast);
        isDirtyRef.current = false;
        setSaveState(hasEntryContent(draft) ? 'saved' : 'idle');
      } catch {
        setSaveState('idle');
      }
    },
    [existingEntry, onSaveDraft],
  );

  const scheduleAutosave = (next: JournalDraft) => {
    isDirtyRef.current = true;
    setSaveState('saving');
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void persist(next, false);
    }, 500);
  };

  const currentDraft = (
    overrides?: Partial<JournalDraft>,
  ): JournalDraft => ({
    date: dateKey,
    gratefulFor,
    highlight,
    tomorrowFocus,
    mood,
    favorite,
    ...overrides,
  });

  const handleManualSave = async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    await persist(currentDraft(), true);
  };

  const handleMoodClick = (nextMood: JournalMood) => {
    const resolved = mood === nextMood ? undefined : nextMood;
    setMood(resolved);
    scheduleAutosave(currentDraft({ mood: resolved }));
  };

  const handleFavoriteToggle = () => {
    const nextFav = !favorite;
    setFavorite(nextFav);
    scheduleAutosave(currentDraft({ favorite: nextFav }));
  };

  const isToday = dateKey === todayKey;
  const canGoNext = dateKey < todayKey;
  const hasContent = hasEntryContent(currentDraft());

  return (
    <section className="space-y-4">
      {/* Date Navigation Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectDate(addDaysToKey(dateKey, -1))}
            aria-label={appT.prevDay}
            title={appT.prevDay}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <h2 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100 sm:text-base">
                {formatLongDate(dateKey, language)}
              </h2>
              {isToday ? (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {appT.todayBadge}
                </span>
              ) : null}
            </div>
            {!isToday ? (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="mt-1 inline-flex h-6 items-center rounded-full bg-zinc-100 px-2.5 text-[11px] font-medium text-zinc-700 transition-colors hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
              >
                {appT.jumpToToday}
              </button>
            ) : null}
          </div>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => onSelectDate(addDaysToKey(dateKey, 1))}
            aria-label={appT.nextDay}
            title={appT.nextDay}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mood Picker + Favorite Star */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3.5 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {appT.moodLabel}
            </span>
            {MOODS.map((m) => {
              const meta = MOOD_META[m];
              const isSelected = mood === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleMoodClick(m)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? meta.activeClass
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span aria-hidden="true">{meta.emoji}</span>
                  <span>{appT.moods[m]}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleFavoriteToggle}
            aria-pressed={favorite}
            aria-label={favorite ? appT.favoriteRemove : appT.favoriteAdd}
            title={favorite ? appT.favoriteRemove : appT.favoriteAdd}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
              favorite
                ? 'border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-300'
                : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${favorite ? 'fill-amber-500 text-amber-500' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{appT.favoriteLabel}</span>
          </button>
        </div>
      </div>

      {/* 3 Daily Reflection Prompt Cards */}
      <div className="space-y-3.5">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="prompt-grateful"
              className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Heart className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>{appT.promptGratefulTitle}</span>
            </label>
            <span className="text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
              {appT.charCount.replace('{count}', String(gratefulFor.length))}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            {appT.promptGratefulQuestion}
          </p>
          <textarea
            ref={gratefulRef}
            id="prompt-grateful"
            rows={3}
            value={gratefulFor}
            onChange={(event) => {
              const value = event.target.value;
              setGratefulFor(value);
              autoGrow(event.target);
              scheduleAutosave(currentDraft({ gratefulFor: value }));
            }}
            placeholder={appT.promptGratefulPlaceholder}
            className="mt-2.5 w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-zinc-100 dark:focus:bg-zinc-950"
          />
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="prompt-highlight"
              className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>{appT.promptHighlightTitle}</span>
            </label>
            <span className="text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
              {appT.charCount.replace('{count}', String(highlight.length))}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            {appT.promptHighlightQuestion}
          </p>
          <textarea
            ref={highlightRef}
            id="prompt-highlight"
            rows={3}
            value={highlight}
            onChange={(event) => {
              const value = event.target.value;
              setHighlight(value);
              autoGrow(event.target);
              scheduleAutosave(currentDraft({ highlight: value }));
            }}
            placeholder={appT.promptHighlightPlaceholder}
            className="mt-2.5 w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-zinc-100 dark:focus:bg-zinc-950"
          />
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="prompt-tomorrow"
              className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>{appT.promptTomorrowTitle}</span>
            </label>
            <span className="text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
              {appT.charCount.replace('{count}', String(tomorrowFocus.length))}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            {appT.promptTomorrowQuestion}
          </p>
          <textarea
            ref={tomorrowRef}
            id="prompt-tomorrow"
            rows={3}
            value={tomorrowFocus}
            onChange={(event) => {
              const value = event.target.value;
              setTomorrowFocus(value);
              autoGrow(event.target);
              scheduleAutosave(currentDraft({ tomorrowFocus: value }));
            }}
            placeholder={appT.promptTomorrowPlaceholder}
            className="mt-2.5 w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-zinc-100 dark:focus:bg-zinc-950"
          />
        </div>
      </div>

      {/* Footer Save Status + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {saveState === 'saved' ? (
            <>
              <Check
                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>{appT.statusSaved}</span>
            </>
          ) : saveState === 'saving' ? (
            <span>{appT.statusSaving}</span>
          ) : (
            <span>{appT.statusUnsaved}</span>
          )}
        </span>

        <div className="flex items-center gap-2">
          {existingEntry ? (
            <button
              type="button"
              onClick={() => onRequestDelete(existingEntry)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{appT.deleteEntry}</span>
            </button>
          ) : null}

          <button
            type="button"
            disabled={!hasContent && !existingEntry}
            onClick={() => void handleManualSave()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{appT.saveButton}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Calendar,
  Flame,
  PenLine,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { CalendarView } from './components/CalendarView';
import { ConfirmModal } from './components/ConfirmModal';
import { JournalEditor, type JournalDraft } from './components/JournalEditor';
import { SearchView } from './components/SearchView';
import { APP_ID, db, type JournalEntry } from './db';
import { appTranslations } from './i18n';
import {
  computeJournalStreak,
  formatShortDate,
  getMonthKey,
  getTodayKey,
  hasEntryContent,
} from './utils/date';

type ActiveTab = 'write' | 'calendar' | 'search';

function DailyJournalContent() {
  const { language } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [activeTab, setActiveTab] = useState<ActiveTab>('write');
  const [deletingEntry, setDeletingEntry] = useState<JournalEntry | null>(null);

  useEffect(() => {
    const syncDay = () => {
      const next = getTodayKey();
      setTodayKey((prev) => {
        if (prev !== next) {
          setSelectedDate((current) => (current === prev ? next : current));
          return next;
        }
        return prev;
      });
    };
    window.addEventListener('focus', syncDay);
    document.addEventListener('visibilitychange', syncDay);
    return () => {
      window.removeEventListener('focus', syncDay);
      document.removeEventListener('visibilitychange', syncDay);
    };
  }, []);

  const entriesRaw = useLiveQuery(() => db.entries.toArray(), []);
  const isLoaded = entriesRaw !== undefined;
  const allEntries = useMemo(() => entriesRaw ?? [], [entriesRaw]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, JournalEntry>();
    for (const entry of allEntries) {
      map.set(entry.date, entry);
    }
    return map;
  }, [allEntries]);

  const stats = useMemo(() => {
    const currentMonthKey = getMonthKey(todayKey);
    let thisMonthCount = 0;
    const dates: string[] = [];

    for (const entry of allEntries) {
      dates.push(entry.date);
      if (getMonthKey(entry.date) === currentMonthKey) {
        thisMonthCount += 1;
      }
    }

    return {
      streak: computeJournalStreak(dates, todayKey),
      total: allEntries.length,
      thisMonth: thisMonthCount,
    };
  }, [allEntries, todayKey]);

  const handleSaveDraft = useCallback(
    async (draft: JournalDraft, showToast: boolean) => {
      try {
        const now = new Date().toISOString();
        const existing = await db.entries
          .where('date')
          .equals(draft.date)
          .first();

        if (!hasEntryContent(draft)) {
          if (existing && existing.id !== undefined) {
            await db.entries.delete(existing.id);
          }
          return;
        }

        if (existing && existing.id !== undefined) {
          await db.entries.update(existing.id, {
            gratefulFor: draft.gratefulFor,
            highlight: draft.highlight,
            tomorrowFocus: draft.tomorrowFocus,
            mood: draft.mood,
            favorite: draft.favorite,
            updatedAt: now,
          });
        } else {
          await db.entries.add({
            date: draft.date,
            gratefulFor: draft.gratefulFor,
            highlight: draft.highlight,
            tomorrowFocus: draft.tomorrowFocus,
            mood: draft.mood,
            favorite: draft.favorite,
            createdAt: now,
            updatedAt: now,
          });
        }

        if (showToast) {
          toast.success(appT.toastSaved);
        }
      } catch (error) {
        toast.error(appT.toastError);
        throw error;
      }
    },
    [appT.toastError, appT.toastSaved],
  );

  const handleDeleteConfirm = async () => {
    if (!deletingEntry || deletingEntry.id === undefined) return;
    try {
      await db.entries.delete(deletingEntry.id);
      setDeletingEntry(null);
      toast.success(appT.toastDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleOpenDateInEditor = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveTab('write');
  };

  const selectedEntry = entriesByDate.get(selectedDate);
  const streakLabel =
    stats.streak === 1
      ? appT.daySingular
      : appT.daysPlural.replace('{count}', String(stats.streak));

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-5">
        {/* Top Summary Strip */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 sm:text-xs">
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{appT.statStreak}</span>
            </div>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {appT.daysShort.replace('{count}', String(stats.streak))}
            </p>
            <span className="hidden text-[11px] text-zinc-500 dark:text-zinc-400 sm:inline">
              {streakLabel}
            </span>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 sm:text-xs">
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{appT.statTotal}</span>
            </div>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {stats.total}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{appT.statThisMonth}</span>
            </div>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {stats.thisMonth}
            </p>
          </div>
        </section>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-center sm:justify-start">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setActiveTab('write')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                activeTab === 'write'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <PenLine className="h-4 w-4" aria-hidden="true" />
              <span>
                {selectedDate === todayKey ? appT.tabWrite : appT.tabWritePast}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                activeTab === 'calendar'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>{appT.tabCalendar}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('search')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                activeTab === 'search'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{appT.tabSearch}</span>
              {allEntries.length > 0 ? (
                <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                  {allEntries.length}
                </span>
              ) : null}
            </button>
          </div>
        </div>

        {/* Active View */}
        {activeTab === 'write' ? (
          isLoaded ? (
            <JournalEditor
              key={selectedDate}
              dateKey={selectedDate}
              todayKey={todayKey}
              existingEntry={selectedEntry}
              onSelectDate={setSelectedDate}
              onSaveDraft={handleSaveDraft}
              onRequestDelete={(entry) => setDeletingEntry(entry)}
            />
          ) : null
        ) : activeTab === 'calendar' ? (
          <CalendarView
            entriesByDate={entriesByDate}
            selectedDate={selectedDate}
            todayKey={todayKey}
            onOpenDateInEditor={handleOpenDateInEditor}
          />
        ) : (
          <SearchView
            entries={allEntries}
            onOpenEntry={handleOpenDateInEditor}
          />
        )}
      </div>

      <ConfirmModal
        isOpen={deletingEntry !== null}
        title={appT.deleteModalTitle}
        description={appT.deleteModalDescription.replace(
          '{date}',
          deletingEntry ? formatShortDate(deletingEntry.date, language) : '',
        )}
        confirmLabel={appT.deleteConfirm}
        onCancel={() => setDeletingEntry(null)}
        onConfirm={handleDeleteConfirm}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <DailyJournalContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

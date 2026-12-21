import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  Bookmark as BookmarkIcon,
  CheckCircle2,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Tag,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Toaster, toast } from 'sonner';
import {
  BookmarkModal,
  type BookmarkPayload,
} from './components/BookmarkModal';
import { ConfirmModal } from './components/ConfirmModal';
import {
  APP_ID,
  BOOKMARK_CATEGORIES,
  CATEGORY_BADGE_CLASSES,
  db,
  type Bookmark,
  type BookmarkCategory,
} from './db';
import { appTranslations } from './i18n';
import {
  buildFallbackTitle,
  extractDomain,
  formatSavedDate,
  getTagCounts,
  normalizeUrl,
} from './utils/links';

type StatusTab = 'unread' | 'read' | 'favorites' | 'all';

function ReadLaterContent() {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const bookmarksRaw = useLiveQuery(
    () => db.bookmarks.orderBy('createdAt').reverse().toArray(),
    [],
  );
  const allBookmarks = useMemo(() => bookmarksRaw ?? [], [bookmarksRaw]);

  const [quickUrl, setQuickUrl] = useState('');
  const [quickUrlError, setQuickUrlError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<StatusTab>('unread');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | BookmarkCategory
  >('all');
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    mode: 'create' | 'edit';
    bookmark: Bookmark | null;
    initialUrl?: string;
  } | null>(null);
  const [deletingBookmark, setDeletingBookmark] = useState<Bookmark | null>(
    null,
  );

  const existingUrls = useMemo(() => {
    const set = new Set<string>();
    for (const item of allBookmarks) {
      set.add(item.url);
    }
    return set;
  }, [allBookmarks]);

  const tagCounts = useMemo(() => getTagCounts(allBookmarks), [allBookmarks]);

  const counts = useMemo(() => {
    let unread = 0;
    let read = 0;
    let favorites = 0;
    for (const item of allBookmarks) {
      if (item.status === 'unread') unread += 1;
      else read += 1;
      if (item.favorite) favorites += 1;
    }
    return {
      unread,
      read,
      favorites,
      all: allBookmarks.length,
      tags: tagCounts.length,
    };
  }, [allBookmarks, tagCounts.length]);

  const normalizedQuickUrl = useMemo(
    () => normalizeUrl(quickUrl),
    [quickUrl],
  );
  const isQuickUrlDuplicate = Boolean(
    normalizedQuickUrl && existingUrls.has(normalizedQuickUrl),
  );

  const effectiveTagFilter =
    tagFilter && tagCounts.some((entry) => entry.tag === tagFilter)
      ? tagFilter
      : null;

  const hasActiveFilters = Boolean(
    searchQuery.trim() || categoryFilter !== 'all' || effectiveTagFilter,
  );

  const filteredBookmarks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allBookmarks.filter((item) => {
      if (activeTab === 'unread' && item.status !== 'unread') return false;
      if (activeTab === 'read' && item.status !== 'read') return false;
      if (activeTab === 'favorites' && !item.favorite) return false;

      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }

      if (effectiveTagFilter && !item.tags.includes(effectiveTagFilter)) {
        return false;
      }

      if (query) {
        const haystack = [
          item.title,
          item.url,
          item.note ?? '',
          item.tags.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [allBookmarks, activeTab, categoryFilter, effectiveTagFilter, searchQuery]);

  const handleQuickSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = normalizeUrl(quickUrl);
    if (!normalized) {
      setQuickUrlError(appT.validationUrl);
      return;
    }

    const wasDuplicate = existingUrls.has(normalized);
    try {
      await db.bookmarks.add({
        url: normalized,
        title: buildFallbackTitle(normalized),
        category: 'article',
        tags: [],
        status: 'unread',
        favorite: false,
        createdAt: new Date().toISOString(),
      });
      setQuickUrl('');
      setQuickUrlError(null);
      if (activeTab === 'read') {
        setActiveTab('unread');
      }
      toast.success(
        wasDuplicate ? appT.toastDuplicateSaved : appT.toastSaved,
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleSaveModal = async (
    payload: BookmarkPayload,
    isDuplicate: boolean,
  ) => {
    try {
      if (payload.id !== undefined) {
        await db.bookmarks.update(payload.id, {
          url: payload.url,
          title: payload.title,
          note: payload.note,
          category: payload.category,
          tags: payload.tags,
          favorite: payload.favorite,
        });
        toast.success(appT.toastUpdated);
      } else {
        await db.bookmarks.add({
          url: payload.url,
          title: payload.title,
          note: payload.note,
          category: payload.category,
          tags: payload.tags,
          status: 'unread',
          favorite: payload.favorite,
          createdAt: new Date().toISOString(),
        });
        setQuickUrl('');
        setQuickUrlError(null);
        toast.success(
          isDuplicate ? appT.toastDuplicateSaved : appT.toastSaved,
        );
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleToggleStatus = async (item: Bookmark) => {
    if (item.id === undefined) return;
    const markingRead = item.status === 'unread';
    try {
      await db.bookmarks.update(item.id, {
        status: markingRead ? 'read' : 'unread',
        readAt: markingRead ? new Date().toISOString() : undefined,
      });
      toast.success(
        markingRead ? appT.toastMarkedRead : appT.toastMarkedUnread,
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleToggleFavorite = async (item: Bookmark) => {
    if (item.id === undefined) return;
    try {
      await db.bookmarks.update(item.id, { favorite: !item.favorite });
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(appT.toastCopied);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingBookmark || deletingBookmark.id === undefined) return;
    try {
      await db.bookmarks.delete(deletingBookmark.id);
      setDeletingBookmark(null);
      toast.success(appT.toastDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setTagFilter(null);
  };

  const emptyStateCopy = useMemo(() => {
    if (allBookmarks.length === 0) {
      return {
        title: appT.emptyLibraryTitle,
        description: appT.emptyLibraryDescription,
      };
    }
    if (hasActiveFilters) {
      return {
        title: appT.emptyFilteredTitle,
        description: appT.emptyFilteredDescription,
      };
    }
    switch (activeTab) {
      case 'unread':
        return {
          title: appT.emptyUnreadTitle,
          description: appT.emptyUnreadDescription,
        };
      case 'read':
        return {
          title: appT.emptyReadTitle,
          description: appT.emptyReadDescription,
        };
      case 'favorites':
        return {
          title: appT.emptyFavoritesTitle,
          description: appT.emptyFavoritesDescription,
        };
      case 'all':
        return {
          title: appT.emptyLibraryTitle,
          description: appT.emptyLibraryDescription,
        };
    }
  }, [allBookmarks.length, hasActiveFilters, activeTab, appT]);

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-5">
        {/* Top Summary Strip */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 sm:text-xs">
              {appT.statUnread}
            </span>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {counts.unread}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
              {appT.statRead}
            </span>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {counts.read}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
              {appT.statTags}
            </span>
            <p className="mt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
              {counts.tags}
            </p>
          </div>
        </section>

        {/* Fast Quick-Add Bar */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
          <form onSubmit={handleQuickSave} className="flex gap-2" noValidate>
            <input
              type="url"
              value={quickUrl}
              onChange={(event) => {
                setQuickUrl(event.target.value);
                if (quickUrlError) setQuickUrlError(null);
              }}
              placeholder={appT.quickUrlPlaceholder}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              className="h-11 min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 dark:focus:bg-zinc-950"
            />
            <button
              type="button"
              onClick={() =>
                setModalState({
                  mode: 'create',
                  bookmark: null,
                  initialUrl: quickUrl.trim() || undefined,
                })
              }
              title={appT.addDetails}
              aria-label={appT.addDetails}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{appT.addDetails}</span>
            </button>
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{appT.saveUrl}</span>
            </button>
          </form>

          {quickUrlError ? (
            <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
              {quickUrlError}
            </p>
          ) : isQuickUrlDuplicate ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{appT.duplicateWarning}</span>
            </p>
          ) : null}
        </section>

        {/* Status Tabs */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
          <div className="inline-flex shrink-0 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(
              [
                ['unread', appT.tabUnread, counts.unread],
                ['read', appT.tabRead, counts.read],
                ['favorites', appT.tabFavorites, counts.favorites],
                ['all', appT.tabAll, counts.all],
              ] as const
            ).map(([tab, label, count]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm cursor-pointer ${
                  activeTab === tab
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <span>{label}</span>
                {count > 0 ? (
                  <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                    {count}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Category & Tag Filters */}
        {allBookmarks.length > 0 ? (
          <div className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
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
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-white pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-600 dark:focus:bg-zinc-900"
                />
              </div>

              <select
                aria-label={appT.fieldCategory}
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(
                    event.target.value as 'all' | BookmarkCategory,
                  )
                }
                className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none sm:text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-600"
              >
                <option value="all">{appT.allCategories}</option>
                {BOOKMARK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {appT.categories[cat]}
                  </option>
                ))}
              </select>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{appT.clearFilters}</span>
                </button>
              ) : null}
            </div>

            {tagCounts.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <Tag
                  className="mr-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => setTagFilter(null)}
                  className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                    effectiveTagFilter === null
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  {appT.allTags}
                </button>
                {tagCounts.map(({ tag, count }) => {
                  const isActive = effectiveTagFilter === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setTagFilter(isActive ? null : tag)}
                      className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span>#{tag}</span>
                      <span
                        className={`text-[10px] ${
                          isActive
                            ? 'opacity-80'
                            : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Bookmark Cards List */}
        {filteredBookmarks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              <BookmarkIcon className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold">
              {emptyStateCopy.title}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
              {emptyStateCopy.description}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                {appT.clearFilters}
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="space-y-3">
            {filteredBookmarks.map((item) => {
              const domain = extractDomain(item.url);
              const dateLabel =
                item.status === 'read' && item.readAt
                  ? appT.readOn.replace(
                      '{date}',
                      formatSavedDate(item.readAt, language),
                    )
                  : appT.savedOn.replace(
                      '{date}',
                      formatSavedDate(item.createdAt, language),
                    );

              return (
                <li
                  key={item.id}
                  className={`rounded-2xl border p-4 shadow-xs transition-colors ${
                    item.status === 'read'
                      ? 'border-zinc-200/70 bg-zinc-50/70 dark:border-zinc-800/70 dark:bg-zinc-900/50'
                      : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={appT.openLinkTitle}
                        className={`group inline-flex max-w-full items-start gap-1.5 text-sm font-semibold leading-snug transition-colors hover:text-emerald-700 dark:hover:text-emerald-400 sm:text-base ${
                          item.status === 'read'
                            ? 'text-zinc-600 dark:text-zinc-400'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        <span className="break-words">{item.title}</span>
                        <ExternalLink
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40 transition-opacity group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </a>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {domain}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${CATEGORY_BADGE_CLASSES[item.category]}`}
                        >
                          {appT.categories[item.category]}
                        </span>
                        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                          · {dateLabel}
                        </span>
                      </div>

                      {item.note ? (
                        <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-sm">
                          {item.note}
                        </p>
                      ) : null}

                      {item.tags.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {item.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() =>
                                setTagFilter(
                                  effectiveTagFilter === tag ? null : tag,
                                )
                              }
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                effectiveTagFilter === tag
                                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950'
                                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                              }`}
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Touch-Friendly Action Row */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => void handleToggleStatus(item)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        item.status === 'unread'
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'
                          : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {item.status === 'unread' ? (
                        <>
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>{appT.markRead}</span>
                        </>
                      ) : (
                        <>
                          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{appT.markUnread}</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(item)}
                        aria-pressed={item.favorite}
                        aria-label={
                          item.favorite
                            ? appT.favoriteRemove
                            : appT.favoriteAdd
                        }
                        title={
                          item.favorite
                            ? appT.favoriteRemove
                            : appT.favoriteAdd
                        }
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                          item.favorite
                            ? 'border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400'
                            : 'border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <Star
                          className={`h-4 w-4 ${item.favorite ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(item.url)}
                        aria-label={appT.copyUrl}
                        title={appT.copyUrl}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ mode: 'edit', bookmark: item })
                        }
                        aria-label={`${appT.editBookmark}: ${item.title}`}
                        title={appT.editBookmark}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingBookmark(item)}
                        aria-label={`${t.delete}: ${item.title}`}
                        title={appT.deleteBookmark}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {modalState ? (
        <BookmarkModal
          key={
            modalState.mode === 'edit'
              ? `edit-${modalState.bookmark?.id}`
              : `create-${modalState.initialUrl ?? ''}`
          }
          bookmark={modalState.bookmark}
          initialUrl={modalState.initialUrl}
          existingUrls={existingUrls}
          tagSuggestions={tagCounts}
          onClose={() => setModalState(null)}
          onSave={handleSaveModal}
        />
      ) : null}

      <ConfirmModal
        isOpen={deletingBookmark !== null}
        title={appT.deleteModalTitle}
        description={appT.deleteModalDescription.replace(
          '{title}',
          deletingBookmark?.title ?? '',
        )}
        confirmLabel={appT.deleteConfirm}
        onCancel={() => setDeletingBookmark(null)}
        onConfirm={handleDeleteConfirm}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ReadLaterContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

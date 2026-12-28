import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import {
  SubscriptionModal,
  type SubscriptionFormData,
} from './components/SubscriptionModal';
import { APP_ID, CATEGORY_KEYS, db, type Subscription } from './db';
import { appTranslations, getCategoryLabel } from './i18n';
import {
  advanceBillingDate,
  calculateCurrencyTotals,
  downloadSubscriptionIcs,
  formatCurrency,
  formatDisplayDate,
  getDaysUntil,
  getDueStatus,
  getMonthlyEquivalent,
  getNextUpcoming,
  getYearlyEquivalent,
} from './utils';

type StatusFilter = 'all' | 'active' | 'paused';
type SortOption = 'nextDate' | 'price' | 'name';

function SubTrackerContent() {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const subscriptions = useLiveQuery(
    () => db.subscriptions.toArray(),
    [],
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('nextDate');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [deletingSub, setDeletingSub] = useState<Subscription | null>(null);

  const isLoading = subscriptions === undefined;
  const allSubs = useMemo(() => subscriptions ?? [], [subscriptions]);

  const totals = useMemo(() => calculateCurrencyTotals(allSubs), [allSubs]);
  const nextUpcoming = useMemo(() => getNextUpcoming(allSubs), [allSubs]);

  const activeCount = useMemo(
    () => allSubs.filter((sub) => sub.active).length,
    [allSubs],
  );

  const dueSummary = useMemo(() => {
    let overdue = 0;
    let soon = 0;
    for (const sub of allSubs) {
      if (!sub.active) continue;
      const status = getDueStatus(getDaysUntil(sub.nextBillingDate));
      if (status === 'overdue') overdue += 1;
      else if (status === 'today' || status === 'soon') soon += 1;
    }
    return { overdue, soon };
  }, [allSubs]);

  const availableCategories = useMemo(() => {
    const custom = new Set<string>();
    for (const sub of allSubs) {
      if (!CATEGORY_KEYS.includes(sub.category as (typeof CATEGORY_KEYS)[number])) {
        custom.add(sub.category);
      }
    }
    return [...CATEGORY_KEYS, ...Array.from(custom).sort()];
  }, [allSubs]);

  const filteredSubs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = allSubs.filter((sub) => {
      if (statusFilter === 'active' && !sub.active) return false;
      if (statusFilter === 'paused' && sub.active) return false;
      if (categoryFilter !== 'all' && sub.category !== categoryFilter) {
        return false;
      }

      if (query) {
        const categoryLabel = getCategoryLabel(
          sub.category,
          appT.categories,
        ).toLowerCase();
        const matchesName = sub.name.toLowerCase().includes(query);
        const matchesNotes = sub.notes?.toLowerCase().includes(query) ?? false;
        const matchesCategory = categoryLabel.includes(query);
        if (!matchesName && !matchesNotes && !matchesCategory) {
          return false;
        }
      }

      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'nextDate') {
        if (a.active !== b.active) return a.active ? -1 : 1;
        return a.nextBillingDate.localeCompare(b.nextBillingDate);
      }
      if (sortBy === 'price') {
        return getMonthlyEquivalent(b) - getMonthlyEquivalent(a);
      }
      return a.name.localeCompare(b.name);
    });
  }, [allSubs, searchQuery, categoryFilter, statusFilter, sortBy, appT.categories]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all';

  const handleOpenAdd = () => {
    setEditingSub(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sub: Subscription) => {
    setEditingSub(sub);
    setIsModalOpen(true);
  };

  const handleSave = async (
    data: SubscriptionFormData,
    existingId?: number,
  ) => {
    try {
      if (existingId !== undefined) {
        await db.subscriptions.update(existingId, data);
        toast.success(appT.toastUpdated);
      } else {
        await db.subscriptions.add({
          ...data,
          createdAt: new Date().toISOString(),
        });
        toast.success(appT.toastAdded);
      }
    } catch (error) {
      toast.error(appT.toastErrorSave);
      throw error;
    }
  };

  const handleMarkPaid = async (sub: Subscription) => {
    if (sub.id === undefined) return;
    const subId = sub.id;
    const previousDate = sub.nextBillingDate;
    try {
      const nextDate = advanceBillingDate(
        sub.nextBillingDate,
        sub.billingCycle,
      );
      await db.subscriptions.update(subId, { nextBillingDate: nextDate });
      toast.success(
        appT.toastMarkedPaid
          .replace('{name}', sub.name)
          .replace('{date}', formatDisplayDate(nextDate, language)),
        {
          action: {
            label: appT.undo,
            onClick: () => {
              void db.subscriptions
                .update(subId, { nextBillingDate: previousDate })
                .then(() => {
                  toast.success(
                    appT.toastUndone
                      .replace('{name}', sub.name)
                      .replace(
                        '{date}',
                        formatDisplayDate(previousDate, language),
                      ),
                  );
                })
                .catch(() => {
                  toast.error(appT.toastErrorAction);
                });
            },
          },
        },
      );
    } catch {
      toast.error(appT.toastErrorAction);
    }
  };

  const handleDownloadIcs = (sub: Subscription) => {
    try {
      downloadSubscriptionIcs(sub, language);
      toast.success(appT.toastCalendarAdded.replace('{name}', sub.name));
    } catch {
      toast.error(appT.toastErrorAction);
    }
  };

  const handleToggleActive = async (sub: Subscription) => {
    if (sub.id === undefined) return;
    try {
      const nextActive = !sub.active;
      await db.subscriptions.update(sub.id, { active: nextActive });
      toast.success(
        (nextActive ? appT.toastResumed : appT.toastPaused).replace(
          '{name}',
          sub.name,
        ),
      );
    } catch {
      toast.error(appT.toastErrorAction);
    }
  };

  const handleDeleteConfirm = async (sub: Subscription) => {
    if (sub.id === undefined) return;
    try {
      await db.subscriptions.delete(sub.id);
      setDeletingSub(null);
      toast.success(appT.toastDeleted);
    } catch {
      toast.error(appT.toastErrorAction);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
  };

  const renderDueBadge = (sub: Subscription) => {
    if (!sub.active) {
      return (
        <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
          {appT.badgePaused}
        </span>
      );
    }

    const daysUntil = getDaysUntil(sub.nextBillingDate);
    const status = getDueStatus(daysUntil);

    if (status === 'overdue') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
          <AlertCircle className="h-3 w-3" aria-hidden="true" />
          {appT.badgeOverdue.replace('{days}', String(Math.abs(daysUntil)))}
        </span>
      );
    }

    if (status === 'today') {
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
          {appT.badgeToday}
        </span>
      );
    }

    if (status === 'soon') {
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
          {appT.badgeSoon.replace('{days}', String(daysUntil))}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
        {appT.badgeInDays.replace('{days}', String(daysUntil))}
      </span>
    );
  };

  const activeCountLabel =
    activeCount === 1
      ? appT.activeCountSingle
      : appT.activeCountPlural.replace('{count}', String(activeCount));

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-6">
        {/* Summary Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryMonthly}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 space-y-1">
              {totals.length === 0 ? (
                <p className="text-2xl font-bold tracking-tight text-zinc-400 dark:text-zinc-600">
                  {formatCurrency(0, 'EUR', language)}
                </p>
              ) : (
                totals.map((group) => (
                  <div
                    key={group.currency}
                    className="flex items-baseline justify-between gap-2"
                  >
                    <p
                      className={`font-bold tracking-tight ${
                        totals.length === 1 ? 'text-2xl' : 'text-lg'
                      }`}
                    >
                      {formatCurrency(group.monthly, group.currency, language)}
                    </p>
                    {totals.length > 1 ? (
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        {group.currency}
                      </span>
                    ) : null}
                  </div>
                ))
              )}
            </div>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              {activeCount === 0 ? appT.noActiveSubs : activeCountLabel}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryYearly}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 space-y-1">
              {totals.length === 0 ? (
                <p className="text-2xl font-bold tracking-tight text-zinc-400 dark:text-zinc-600">
                  {formatCurrency(0, 'EUR', language)}
                </p>
              ) : (
                totals.map((group) => (
                  <div
                    key={group.currency}
                    className="flex items-baseline justify-between gap-2"
                  >
                    <p
                      className={`font-bold tracking-tight ${
                        totals.length === 1 ? 'text-2xl' : 'text-lg'
                      }`}
                    >
                      {formatCurrency(group.yearly, group.currency, language)}
                    </p>
                    {totals.length > 1 ? (
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        {group.currency}
                      </span>
                    ) : null}
                  </div>
                ))
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              {dueSummary.overdue > 0 ? (
                <span className="font-medium text-rose-600 dark:text-rose-400">
                  {appT.overdueAlert.replace(
                    '{count}',
                    String(dueSummary.overdue),
                  )}
                </span>
              ) : null}
              {dueSummary.soon > 0 ? (
                <span className="font-medium text-amber-600 dark:text-amber-400">
                  {appT.dueSoonAlert.replace(
                    '{count}',
                    String(dueSummary.soon),
                  )}
                </span>
              ) : null}
              {dueSummary.overdue === 0 && dueSummary.soon === 0 ? (
                <span className="text-zinc-500 dark:text-zinc-400">
                  {activeCount === 0 ? appT.noActiveSubs : activeCountLabel}
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryNext}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            {nextUpcoming ? (
              <div className="mt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-lg font-bold tracking-tight">
                    {nextUpcoming.name}
                  </p>
                  <span className="shrink-0 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                    {formatCurrency(
                      nextUpcoming.price,
                      nextUpcoming.currency,
                      language,
                    )}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {appT.dueOn.replace(
                      '{date}',
                      formatDisplayDate(nextUpcoming.nextBillingDate, language),
                    )}
                  </span>
                  {renderDueBadge(nextUpcoming)}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-lg font-semibold text-zinc-400 dark:text-zinc-600">
                {appT.noUpcomingPayment}
              </p>
            )}
          </div>
        </section>

        {/* Controls Bar */}
        {allSubs.length > 0 ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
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
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={appT.fieldCategory}
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 sm:flex-none"
              >
                <option value="all">{appT.allCategories}</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryLabel(cat, appT.categories)}
                  </option>
                ))}
              </select>

              <select
                aria-label={appT.sortLabel}
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as SortOption)
                }
                className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 sm:flex-none"
              >
                <option value="nextDate">{appT.sortNextDate}</option>
                <option value="price">{appT.sortPrice}</option>
                <option value="name">{appT.sortName}</option>
              </select>

              <button
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.addSubscription}</span>
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {(['all', 'active', 'paused'] as const).map((status) => {
              const isSelected = statusFilter === status;
              const label =
                status === 'all'
                  ? appT.statusAll
                  : status === 'active'
                    ? appT.statusActive
                    : appT.statusPaused;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex h-8 items-center rounded-full px-3 text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>
        ) : null}

        {/* Subscriptions List */}
        <section>
          {isLoading ? (
            <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              {appT.loading}
            </div>
          ) : allSubs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                <CalendarDays className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold">
                {appT.emptyTitle}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                {appT.emptyDescription}
              </p>
              <button
                type="button"
                onClick={handleOpenAdd}
                className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.emptyAddCta}</span>
              </button>
            </div>
          ) : filteredSubs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-base font-semibold">
                {appT.noMatchesTitle}
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {appT.noMatchesDescription}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {appT.resetFilters}
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredSubs.map((sub) => {
                const daysUntil = getDaysUntil(sub.nextBillingDate);
                const dueStatus = sub.active
                  ? getDueStatus(daysUntil)
                  : 'normal';

                const cardBorderClass = !sub.active
                  ? 'border-zinc-200 opacity-75 dark:border-zinc-800'
                  : dueStatus === 'overdue'
                    ? 'border-rose-300 dark:border-rose-900/80'
                    : dueStatus === 'today' || dueStatus === 'soon'
                      ? 'border-amber-300 dark:border-amber-900/80'
                      : 'border-zinc-200 dark:border-zinc-800';

                const isUrgent =
                  sub.active &&
                  (dueStatus === 'overdue' ||
                    dueStatus === 'today' ||
                    dueStatus === 'soon');

                const cycleLabel =
                  sub.billingCycle === 'weekly'
                    ? appT.cycleWeekly
                    : sub.billingCycle === 'monthly'
                      ? appT.cycleMonthly
                      : sub.billingCycle === 'quarterly'
                        ? appT.cycleQuarterly
                        : appT.cycleYearly;

                const cycleShort =
                  sub.billingCycle === 'weekly'
                    ? appT.perWeekShort
                    : sub.billingCycle === 'monthly'
                      ? appT.perMonthShort
                      : sub.billingCycle === 'quarterly'
                        ? appT.perQuarterShort
                        : appT.perYearShort;

                const equivLabel =
                  sub.billingCycle === 'yearly'
                    ? appT.approxPerMonth.replace(
                        '{amount}',
                        formatCurrency(
                          getMonthlyEquivalent(sub),
                          sub.currency,
                          language,
                        ),
                      )
                    : appT.approxPerYear.replace(
                        '{amount}',
                        formatCurrency(
                          getYearlyEquivalent(sub),
                          sub.currency,
                          language,
                        ),
                      );

                return (
                  <li
                    key={sub.id}
                    className={`rounded-2xl border bg-white p-4 shadow-xs transition-colors dark:bg-zinc-900 sm:p-5 ${cardBorderClass}`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                            {sub.name}
                          </h3>
                          <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                            {getCategoryLabel(sub.category, appT.categories)}
                          </span>
                          <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                            {cycleLabel}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {formatDisplayDate(sub.nextBillingDate, language)}
                          </span>
                          {renderDueBadge(sub)}
                        </div>

                        {sub.notes ? (
                          <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                            {sub.notes}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-end sm:gap-0.5">
                        <p className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                          {formatCurrency(sub.price, sub.currency, language)}
                          <span className="ml-0.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            {cycleShort}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {equivLabel}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
                      <div className="flex flex-wrap items-center gap-2">
                        {sub.active ? (
                          <button
                            type="button"
                            onClick={() => handleMarkPaid(sub)}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                              isUrgent
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'
                                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                            }`}
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {appT.markPaid}
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => handleToggleActive(sub)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          {sub.active ? (
                            <>
                              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                              {appT.pause}
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              {appT.resume}
                            </>
                          )}
                        </button>

                        {sub.active ? (
                          <button
                            type="button"
                            onClick={() => handleDownloadIcs(sub)}
                            title={appT.addToCalendar}
                            aria-label={`${appT.addToCalendar}: ${sub.name}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <CalendarPlus
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span className="hidden sm:inline">
                              {appT.addToCalendar}
                            </span>
                          </button>
                        ) : null}

                        {sub.manageUrl ? (
                          <a
                            href={sub.manageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={appT.manageLink}
                            aria-label={`${appT.manageLink}: ${sub.name}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                          >
                            <ExternalLink
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span className="hidden sm:inline">
                              {appT.manageLink}
                            </span>
                          </a>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(sub)}
                          aria-label={`${t.edit}: ${sub.name}`}
                          title={t.edit}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">{t.edit}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingSub(sub)}
                          aria-label={`${t.delete}: ${sub.name}`}
                          title={t.delete}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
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
        </section>
      </div>

      {isModalOpen ? (
        <SubscriptionModal
          key={editingSub?.id ?? 'new'}
          isOpen
          initialSubscription={editingSub}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
        />
      ) : null}

      <ConfirmDeleteModal
        subscription={deletingSub}
        onCancel={() => setDeletingSub(null)}
        onConfirm={handleDeleteConfirm}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <SubTrackerContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

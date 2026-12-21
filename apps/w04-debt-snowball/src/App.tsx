import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Landmark,
  Pencil,
  Percent,
  Plus,
  Scale,
  Snowflake,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { DebtModal, type DebtFormData } from './components/DebtModal';
import {
  APP_ID,
  CURRENCIES,
  DEFAULT_SETTINGS,
  SETTINGS_ID,
  db,
  type Currency,
  type Debt,
  type PayoffStrategy,
  type PlanSettings,
} from './db';
import { appTranslations } from './i18n';
import {
  formatCurrency,
  formatMonthYear,
  parseDecimalInput,
} from './utils/format';
import {
  computeBaselineComparison,
  type DebtPayoffOrderEntry,
} from './utils/payoff';

function DebtSnowballContent() {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const debtsRaw = useLiveQuery(() => db.debts.toArray(), []);
  const settingsRaw = useLiveQuery(() => db.settings.get(SETTINGS_ID), []);

  const allDebts = useMemo(() => debtsRaw ?? [], [debtsRaw]);
  const settings: PlanSettings = useMemo(
    () => settingsRaw ?? DEFAULT_SETTINGS,
    [settingsRaw],
  );

  const [extraDraft, setExtraDraft] = useState<string | null>(null);
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [deletingDebt, setDeletingDebt] = useState<Debt | null>(null);
  const [expandedMonth, setExpandedMonth] = useState<number | null>(null);
  const [showAllMonths, setShowAllMonths] = useState(false);

  const persistSettings = async (patch: Partial<PlanSettings>) => {
    await db.settings.put({
      ...settings,
      ...patch,
      id: SETTINGS_ID,
    });
  };

  const handleStrategyChange = async (strategy: PayoffStrategy) => {
    try {
      await persistSettings({ strategy });
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleCurrencyChange = async (currency: Currency) => {
    try {
      await persistSettings({ currency });
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleExtraInputChange = (raw: string) => {
    setExtraDraft(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      void persistSettings({ extraMonthlyPayment: 0 });
      return;
    }
    const parsed = parseDecimalInput(trimmed);
    if (Number.isFinite(parsed) && parsed >= 0) {
      void persistSettings({
        extraMonthlyPayment: Math.round(parsed * 100) / 100,
      });
    }
  };

  const handleExtraBlur = () => {
    setExtraDraft(null);
  };

  const comparison = useMemo(
    () =>
      computeBaselineComparison(
        allDebts,
        settings.extraMonthlyPayment,
        settings.strategy,
        settings.startDate,
      ),
    [
      allDebts,
      settings.extraMonthlyPayment,
      settings.strategy,
      settings.startDate,
    ],
  );

  const { active, snowball, avalanche } = comparison;

  const totalDebt = useMemo(
    () => allDebts.reduce((sum, debt) => sum + debt.balance, 0),
    [allDebts],
  );

  const totalMinPayment = useMemo(
    () => allDebts.reduce((sum, debt) => sum + debt.minPayment, 0),
    [allDebts],
  );

  const totalMonthlyPayment = totalMinPayment + settings.extraMonthlyPayment;

  const payoffMap = useMemo(() => {
    const map = new Map<
      number,
      { order: number; entry: DebtPayoffOrderEntry }
    >();
    active.payoffOrder.forEach((entry, index) => {
      map.set(entry.debtId, { order: index + 1, entry });
    });
    return map;
  }, [active.payoffOrder]);

  const orderedDebts = useMemo(() => {
    return [...allDebts].sort((a, b) => {
      const aInfo = a.id !== undefined ? payoffMap.get(a.id) : undefined;
      const bInfo = b.id !== undefined ? payoffMap.get(b.id) : undefined;

      if (aInfo && bInfo) return aInfo.order - bInfo.order;
      if (aInfo) return -1;
      if (bInfo) return 1;

      if (settings.strategy === 'snowball') {
        return a.balance - b.balance || b.annualRate - a.annualRate;
      }
      return b.annualRate - a.annualRate || a.balance - b.balance;
    });
  }, [allDebts, payoffMap, settings.strategy]);

  const visibleSchedule = useMemo(() => {
    if (showAllMonths) return active.schedule;
    return active.schedule.slice(0, 12);
  }, [active.schedule, showAllMonths]);

  const handleSaveDebt = async (data: DebtFormData, existingId?: number) => {
    try {
      if (existingId !== undefined) {
        await db.debts.update(existingId, {
          name: data.name,
          category: data.category,
          balance: data.balance,
          annualRate: data.annualRate,
          minPayment: data.minPayment,
          currency: data.currency,
        });
        toast.success(appT.toastDebtUpdated);
      } else {
        await db.debts.add({
          ...data,
          createdAt: new Date().toISOString(),
        });
        toast.success(appT.toastDebtAdded);
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleDeleteConfirm = async (debt: Debt) => {
    if (debt.id === undefined) return;
    try {
      await db.debts.delete(debt.id);
      setDeletingDebt(null);
      toast.success(appT.toastDebtDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const formatMonths = (count: number) =>
    count === 1
      ? appT.monthsCountSingle
      : appT.monthsCountPlural.replace('{count}', String(count));

  const debtsCountLabel =
    allDebts.length === 1
      ? appT.debtsCountSingle
      : appT.debtsCountPlural.replace('{count}', String(allDebts.length));

  const extraDisplayValue =
    extraDraft !== null
      ? extraDraft
      : settings.extraMonthlyPayment > 0
        ? String(settings.extraMonthlyPayment)
        : '';

  const avalancheDiff =
    Math.round(
      (snowball.totalInterestPaid - avalanche.totalInterestPaid) * 100,
    ) / 100;

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-6">
        {/* Summary Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryTotalDebt}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <Landmark className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight">
              {formatCurrency(totalDebt, settings.currency, language)}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              {debtsCountLabel}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryDebtFreeDate}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight">
              {allDebts.length === 0
                ? appT.noDebtsShort
                : active.debtFreeDate
                  ? formatMonthYear(active.debtFreeDate, language)
                  : appT.cappedMonths}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              {allDebts.length > 0 && active.debtFreeDate ? (
                <span>{formatMonths(active.monthsToPayoff)}</span>
              ) : null}
              {comparison.monthsSavedVsMinimums > 0 ? (
                <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                  {appT.monthsSaved.replace(
                    '{count}',
                    String(comparison.monthsSavedVsMinimums),
                  )}
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryTotalInterest}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <Percent className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight">
              {allDebts.length === 0
                ? formatCurrency(0, settings.currency, language)
                : formatCurrency(
                    active.totalInterestPaid,
                    settings.currency,
                    language,
                  )}
            </p>
            {comparison.interestSavedVsMinimums > 0 ? (
              <span className="mt-1.5 inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                {appT.interestSaved.replace(
                  '{amount}',
                  formatCurrency(
                    comparison.interestSavedVsMinimums,
                    settings.currency,
                    language,
                  ),
                )}
              </span>
            ) : null}
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryMonthlyPayment}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight">
              {formatCurrency(
                totalMonthlyPayment,
                settings.currency,
                language,
              )}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              {appT.minPlusExtra
                .replace(
                  '{min}',
                  formatCurrency(totalMinPayment, settings.currency, language),
                )
                .replace(
                  '{extra}',
                  formatCurrency(
                    settings.extraMonthlyPayment,
                    settings.currency,
                    language,
                  ),
                )}
            </p>
          </div>
        </section>

        {/* Unpayable Warning */}
        {allDebts.length > 0 && active.unpayableWarning ? (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                {appT.unpayableTitle}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                {appT.unpayableDescription}
              </p>
            </div>
          </div>
        ) : null}

        {/* Plan Controls Bar */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {appT.strategyLabel}
              </span>
              <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-700 dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => handleStrategyChange('snowball')}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                    settings.strategy === 'snowball'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Snowflake className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                  <span>{appT.strategySnowball}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStrategyChange('avalanche')}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                    settings.strategy === 'avalanche'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  <span>{appT.strategyAvalanche}</span>
                </button>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {settings.strategy === 'snowball'
                  ? appT.strategyHintSnowball
                  : appT.strategyHintAvalanche}
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="extra-monthly"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {appT.extraPaymentLabel} ({settings.currency})
                </label>
                <input
                  id="extra-monthly"
                  type="text"
                  inputMode="decimal"
                  value={extraDisplayValue}
                  onChange={(event) =>
                    handleExtraInputChange(event.target.value)
                  }
                  onBlur={handleExtraBlur}
                  placeholder="0.00"
                  className="h-10 w-36 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div>
                <label
                  htmlFor="plan-currency"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {appT.currencyLabel}
                </label>
                <select
                  id="plan-currency"
                  value={settings.currency}
                  onChange={(event) =>
                    handleCurrencyChange(event.target.value as Currency)
                  }
                  className="h-10 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingDebt(null);
                  setIsDebtModalOpen(true);
                }}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.addDebt}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Snowball vs Avalanche Comparison */}
        {allDebts.length >= 2 &&
        !snowball.unpayableWarning &&
        !avalanche.unpayableWarning ? (
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {appT.comparisonTitle}
                </h2>
              </div>
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                {Math.abs(avalancheDiff) < 0.01
                  ? appT.comparisonTie
                  : avalancheDiff > 0
                    ? appT.comparisonAvalancheSaves.replace(
                        '{amount}',
                        formatCurrency(
                          avalancheDiff,
                          settings.currency,
                          language,
                        ),
                      )
                    : appT.comparisonSameOutcome}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(['snowball', 'avalanche'] as const).map((mode) => {
                const sim = mode === 'snowball' ? snowball : avalanche;
                const isSelected = settings.strategy === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleStrategyChange(mode)}
                    className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-800/70'
                        : 'border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {mode === 'snowball' ? (
                          <Snowflake
                            className="h-4 w-4 text-sky-500"
                            aria-hidden="true"
                          />
                        ) : (
                          <Flame
                            className="h-4 w-4 text-amber-500"
                            aria-hidden="true"
                          />
                        )}
                        {mode === 'snowball'
                          ? appT.strategySnowball
                          : appT.strategyAvalanche}
                      </span>
                      {isSelected ? (
                        <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
                          {appT.comparisonActiveBadge}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                        {formatMonths(sim.monthsToPayoff)}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {formatCurrency(
                          sim.totalInterestPaid,
                          settings.currency,
                          language,
                        )}{' '}
                        {appT.comparisonInterest}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Debts List */}
        <section>
          {allDebts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                <Landmark className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold">
                {appT.emptyTitle}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                {appT.emptyDescription}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingDebt(null);
                  setIsDebtModalOpen(true);
                }}
                className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.emptyAddCta}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.debtsSectionTitle}
              </h2>

              <ul className="space-y-3">
                {orderedDebts.map((debt, index) => {
                  const payoffInfo =
                    debt.id !== undefined ? payoffMap.get(debt.id) : undefined;
                  const orderNum = payoffInfo?.order ?? index + 1;

                  return (
                    <li
                      key={debt.id}
                      className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-zinc-900 px-2 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">
                              {appT.orderBadge.replace(
                                '{order}',
                                String(orderNum),
                              )}
                            </span>
                            <h3 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                              {debt.name}
                            </h3>
                            <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                              {appT.categories[debt.category]}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                debt.annualRate === 0
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              {debt.annualRate === 0
                                ? appT.interestFree
                                : appT.aprLabel.replace(
                                    '{rate}',
                                    String(debt.annualRate),
                                  )}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                            <span>
                              {appT.minPaymentLabel.replace(
                                '{amount}',
                                formatCurrency(
                                  debt.minPayment,
                                  settings.currency,
                                  language,
                                ),
                              )}
                            </span>
                            {payoffInfo ? (
                              <>
                                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                  {appT.payoffLabel.replace(
                                    '{date}',
                                    formatMonthYear(
                                      payoffInfo.entry.paidOffDate,
                                      language,
                                    ),
                                  )}
                                </span>
                                <span>
                                  {appT.payoffInterestLabel.replace(
                                    '{amount}',
                                    formatCurrency(
                                      payoffInfo.entry.interestPaid,
                                      settings.currency,
                                      language,
                                    ),
                                  )}
                                </span>
                              </>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-2">
                          <p className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                            {formatCurrency(
                              debt.balance,
                              settings.currency,
                              language,
                            )}
                          </p>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDebt(debt);
                                setIsDebtModalOpen(true);
                              }}
                              aria-label={`${t.edit}: ${debt.name}`}
                              title={t.edit}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingDebt(debt)}
                              aria-label={`${t.delete}: ${debt.name}`}
                              title={t.delete}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* Month-by-Month Schedule */}
        {active.schedule.length > 0 ? (
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {appT.scheduleTitle}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {appT.scheduleSubtitle}
                </p>
              </div>
              {active.schedule.length > 12 ? (
                <button
                  type="button"
                  onClick={() => setShowAllMonths((prev) => !prev)}
                  className="inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {showAllMonths
                    ? appT.showFirstMonths
                    : appT.showAllMonths.replace(
                        '{count}',
                        String(active.schedule.length),
                      )}
                </button>
              ) : null}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-y border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
                    <th className="py-2.5 pr-3 pl-2">{appT.colMonth}</th>
                    <th className="px-2 py-2.5 text-right">{appT.colStart}</th>
                    <th className="px-2 py-2.5 text-right">{appT.colPayment}</th>
                    <th className="px-2 py-2.5 text-right">
                      {appT.colPrincipal}
                    </th>
                    <th className="px-2 py-2.5 text-right">
                      {appT.colInterest}
                    </th>
                    <th className="py-2.5 pr-2 pl-2 text-right">
                      {appT.colEnd}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {visibleSchedule.map((row) => {
                    const isExpanded = expandedMonth === row.monthIndex;
                    const anyPaidOff = row.breakdowns.some(
                      (b) => b.paidOffThisMonth,
                    );

                    return (
                      <Fragment key={row.monthIndex}>
                        <tr
                          onClick={() =>
                            setExpandedMonth(
                              isExpanded ? null : row.monthIndex,
                            )
                          }
                          className={`cursor-pointer transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${
                            anyPaidOff
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                              : ''
                          }`}
                        >
                          <td className="py-2.5 pr-3 pl-2 font-medium text-zinc-900 dark:text-zinc-100">
                            <div className="flex items-center gap-1.5">
                              {isExpanded ? (
                                <ChevronUp
                                  className="h-3.5 w-3.5 text-zinc-400"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronDown
                                  className="h-3.5 w-3.5 text-zinc-400"
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {formatMonthYear(row.dateLabel, language)}
                              </span>
                              {anyPaidOff ? (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                                  <CheckCircle2
                                    className="h-2.5 w-2.5"
                                    aria-hidden="true"
                                  />
                                  {appT.paidOffBadge}
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                            {formatCurrency(
                              row.startingBalance,
                              settings.currency,
                              language,
                            )}
                          </td>
                          <td className="px-2 py-2.5 text-right font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                            {formatCurrency(
                              row.payment,
                              settings.currency,
                              language,
                            )}
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                            {formatCurrency(
                              row.principal,
                              settings.currency,
                              language,
                            )}
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-amber-700 dark:text-amber-400">
                            {formatCurrency(
                              row.interest,
                              settings.currency,
                              language,
                            )}
                          </td>
                          <td className="py-2.5 pr-2 pl-2 text-right font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                            {formatCurrency(
                              row.endingBalance,
                              settings.currency,
                              language,
                            )}
                          </td>
                        </tr>

                        {isExpanded ? (
                          <tr className="bg-zinc-50/80 dark:bg-zinc-950/50">
                            <td colSpan={6} className="px-4 py-3">
                              <ul className="space-y-1.5">
                                {row.breakdowns.map((item) => (
                                  <li
                                    key={item.debtId}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                                  >
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                        {item.name}
                                      </span>
                                      {item.paidOffThisMonth ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                                          <CheckCircle2
                                            className="h-3 w-3"
                                            aria-hidden="true"
                                          />
                                          {appT.breakdownPaidOff}
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 tabular-nums text-zinc-600 dark:text-zinc-400">
                                      <span>
                                        {appT.colPayment}:{' '}
                                        <strong className="text-zinc-900 dark:text-zinc-100">
                                          {formatCurrency(
                                            item.payment,
                                            settings.currency,
                                            language,
                                          )}
                                        </strong>
                                      </span>
                                      <span>
                                        {appT.colInterest}:{' '}
                                        <span className="text-amber-700 dark:text-amber-400">
                                          {formatCurrency(
                                            item.interest,
                                            settings.currency,
                                            language,
                                          )}
                                        </span>
                                      </span>
                                      <span>
                                        {appT.colEnd}:{' '}
                                        <span className="text-zinc-900 dark:text-zinc-100">
                                          {formatCurrency(
                                            item.endingBalance,
                                            settings.currency,
                                            language,
                                          )}
                                        </span>
                                      </span>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>

      {isDebtModalOpen ? (
        <DebtModal
          key={editingDebt?.id ?? 'new-debt'}
          currency={settings.currency}
          initialDebt={editingDebt}
          onClose={() => setIsDebtModalOpen(false)}
          onSave={handleSaveDebt}
        />
      ) : null}

      <ConfirmDeleteModal
        debt={deletingDebt}
        onCancel={() => setDeletingDebt(null)}
        onConfirm={handleDeleteConfirm}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <DebtSnowballContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

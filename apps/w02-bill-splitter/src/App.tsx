import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  ArrowRightLeft,
  CalendarDays,
  CheckCircle2,
  Copy,
  Handshake,
  Pencil,
  Plus,
  Receipt,
  Settings,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { ConfirmModal } from './components/ConfirmModal';
import {
  ExpenseModal,
  type ExpenseFormData,
} from './components/ExpenseModal';
import { GroupModal, type GroupSavePayload } from './components/GroupModal';
import { APP_ID, db, type Expense, type Group, type Member } from './db';
import { appTranslations } from './i18n';
import {
  computeNetBalances,
  fromCents,
  getMemberIdsWithActivity,
  simplifyDebts,
  toCents,
  type Settlement,
} from './utils/balances';
import {
  buildSummaryText,
  copyTextToClipboard,
  formatCurrency,
  formatDisplayDate,
  getTodayDateString,
} from './utils/format';

type ActiveTab = 'expenses' | 'balances';

const SELECTED_GROUP_KEY = 'w02-bill-splitter-group';

function getStoredGroupId(): number | null {
  try {
    const raw = window.localStorage.getItem(SELECTED_GROUP_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function BillSplitterContent() {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const groupsRaw = useLiveQuery(() => db.groups.orderBy('id').toArray(), []);
  const allGroups = useMemo(() => groupsRaw ?? [], [groupsRaw]);

  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(
    getStoredGroupId,
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('expenses');

  const [groupModalMode, setGroupModalMode] = useState<
    'closed' | 'create' | 'manage'
  >('closed');
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [isDeleteGroupOpen, setIsDeleteGroupOpen] = useState(false);

  const activeGroup: Group | null = useMemo(() => {
    if (allGroups.length === 0) return null;
    const match = allGroups.find((g) => g.id === selectedGroupId);
    return match ?? allGroups[0] ?? null;
  }, [allGroups, selectedGroupId]);

  const activeGroupId = activeGroup?.id ?? null;

  const membersRaw = useLiveQuery(
    () =>
      activeGroupId !== null
        ? db.members.where('groupId').equals(activeGroupId).toArray()
        : ([] as Member[]),
    [activeGroupId],
  );
  const expensesRaw = useLiveQuery(
    () =>
      activeGroupId !== null
        ? db.expenses.where('groupId').equals(activeGroupId).toArray()
        : ([] as Expense[]),
    [activeGroupId],
  );

  const members = useMemo(() => membersRaw ?? [], [membersRaw]);
  const expenses = useMemo(() => {
    const list = expensesRaw ?? [];
    return [...list].sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b.createdAt.localeCompare(a.createdAt),
    );
  }, [expensesRaw]);

  const memberNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const member of members) {
      if (member.id !== undefined) {
        map.set(member.id, member.name);
      }
    }
    return map;
  }, [members]);

  const memberIdsWithExpenses = useMemo(
    () => getMemberIdsWithActivity(expenses),
    [expenses],
  );

  const regularExpenses = useMemo(
    () => expenses.filter((expense) => !expense.isSettlement),
    [expenses],
  );

  const totalSpent = useMemo(() => {
    const cents = regularExpenses.reduce(
      (sum, expense) => sum + toCents(expense.amount),
      0,
    );
    return fromCents(cents);
  }, [regularExpenses]);

  const balances = useMemo(
    () => computeNetBalances(members, expenses),
    [members, expenses],
  );

  const settlements = useMemo(() => simplifyDebts(balances), [balances]);

  const maxAbsNetCents = useMemo(
    () => Math.max(1, ...balances.map((b) => Math.abs(b.netCents))),
    [balances],
  );

  const selectGroup = (groupId: number | null) => {
    setSelectedGroupId(groupId);
    try {
      if (groupId !== null) {
        window.localStorage.setItem(SELECTED_GROUP_KEY, String(groupId));
      } else {
        window.localStorage.removeItem(SELECTED_GROUP_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const handleSaveGroup = async (payload: GroupSavePayload) => {
    try {
      if (payload.groupId === undefined) {
        let newGroupId = 0;
        await db.transaction('rw', db.groups, db.members, async () => {
          newGroupId = await db.groups.add({
            name: payload.name,
            currency: payload.currency,
            createdAt: new Date().toISOString(),
          });
          await db.members.bulkAdd(
            payload.members.map((m) => ({ groupId: newGroupId, name: m.name })),
          );
        });
        selectGroup(newGroupId);
        setActiveTab('expenses');
        toast.success(
          appT.toastGroupCreated.replace('{name}', payload.name),
        );
      } else {
        const groupId = payload.groupId;
        await db.transaction('rw', db.groups, db.members, async () => {
          await db.groups.update(groupId, {
            name: payload.name,
            currency: payload.currency,
          });
          if (payload.removedMemberIds.length > 0) {
            await db.members.bulkDelete(payload.removedMemberIds);
          }
          for (const member of payload.members) {
            if (member.id !== undefined) {
              await db.members.update(member.id, { name: member.name });
            } else {
              await db.members.add({ groupId, name: member.name });
            }
          }
        });
        toast.success(appT.toastGroupUpdated);
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleDeleteGroup = async () => {
    if (activeGroupId === null) return;
    try {
      await db.transaction(
        'rw',
        db.groups,
        db.members,
        db.expenses,
        async () => {
          await db.expenses.where('groupId').equals(activeGroupId).delete();
          await db.members.where('groupId').equals(activeGroupId).delete();
          await db.groups.delete(activeGroupId);
        },
      );
      setIsDeleteGroupOpen(false);
      setGroupModalMode('closed');
      selectGroup(null);
      toast.success(appT.toastGroupDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleSaveExpense = async (
    data: ExpenseFormData,
    existingId?: number,
  ) => {
    if (activeGroupId === null) return;
    try {
      if (existingId !== undefined) {
        await db.expenses.update(existingId, {
          title: data.title,
          amount: data.amount,
          paidByMemberId: data.paidByMemberId,
          splitType: data.splitType,
          splits: data.splits,
          date: data.date,
          notes: data.notes,
        });
        toast.success(appT.toastExpenseUpdated);
      } else {
        await db.expenses.add({
          ...data,
          groupId: activeGroupId,
          isSettlement: false,
          createdAt: new Date().toISOString(),
        });
        toast.success(appT.toastExpenseAdded);
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleDeleteExpense = async () => {
    if (!deletingExpense || deletingExpense.id === undefined) return;
    try {
      await db.expenses.delete(deletingExpense.id);
      setDeletingExpense(null);
      toast.success(appT.toastExpenseDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleSettle = async (settlement: Settlement) => {
    if (!activeGroup || activeGroupId === null) return;
    const fromName = memberNameMap.get(settlement.fromMemberId) ?? '?';
    const toName = memberNameMap.get(settlement.toMemberId) ?? '?';

    try {
      await db.expenses.add({
        groupId: activeGroupId,
        title: appT.settlementSummary
          .replace('{from}', fromName)
          .replace('{to}', toName),
        amount: settlement.amount,
        paidByMemberId: settlement.fromMemberId,
        splitType: 'exact',
        splits: [
          {
            memberId: settlement.toMemberId,
            amount: settlement.amount,
          },
        ],
        date: getTodayDateString(),
        isSettlement: true,
        createdAt: new Date().toISOString(),
      });
      toast.success(
        appT.toastSettlementRecorded
          .replace('{from}', fromName)
          .replace('{to}', toName)
          .replace(
            '{amount}',
            formatCurrency(settlement.amount, activeGroup.currency, language),
          ),
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleCopySummary = async () => {
    if (!activeGroup) return;
    const summary = buildSummaryText({
      groupName: activeGroup.name,
      currency: activeGroup.currency,
      totalSpent,
      balances,
      settlements,
      memberNameMap,
      language,
      labels: {
        summaryHeading: appT.summaryHeading,
        totalSpentLabel: appT.summaryTotalSpent,
        balancesHeading: appT.memberBalancesTitle,
        settlementsHeading: appT.suggestedSettlementsTitle,
        allSettled: appT.allSettled,
        getsBack: appT.getsBack,
        owes: appT.owes,
        settled: appT.settledLabel,
      },
    });

    try {
      await copyTextToClipboard(summary);
      toast.success(appT.summaryCopied);
    } catch {
      toast.error(appT.summaryCopyFailed);
    }
  };

  const membersCountLabel =
    members.length === 1
      ? appT.membersCountSingle
      : appT.membersCountPlural.replace('{count}', String(members.length));

  const unsettledLabel =
    settlements.length === 0
      ? appT.allSettled
      : settlements.length === 1
        ? appT.transfersLeftSingle
        : appT.transfersLeftPlural.replace(
            '{count}',
            String(settlements.length),
          );

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      {allGroups.length === 0 || !activeGroup ? (
        <div className="mx-auto max-w-lg py-10">
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {appT.emptyGroupsTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              {appT.emptyGroupsDescription}
            </p>
            <button
              type="button"
              onClick={() => setGroupModalMode('create')}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{appT.newGroup}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Group Selector Bar */}
          <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
              <select
                aria-label={appT.selectGroup}
                value={activeGroup.id ?? ''}
                onChange={(event) => selectGroup(Number(event.target.value))}
                className="h-10 min-w-0 max-w-full flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm font-semibold text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 sm:flex-none sm:min-w-52"
              >
                {allGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.currency})
                  </option>
                ))}
              </select>

              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {membersCountLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGroupModalMode('manage')}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 sm:flex-none cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{appT.manageGroup}</span>
              </button>

              <button
                type="button"
                onClick={() => setGroupModalMode('create')}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:flex-none cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{appT.newGroup}</span>
              </button>
            </div>
          </section>

          {/* 3 Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {appT.summaryTotalSpent}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight">
                {formatCurrency(totalSpent, activeGroup.currency, language)}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {appT.summaryExpensesCount}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                  <Receipt className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight">
                {regularExpenses.length}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {appT.summaryUnsettled}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    settlements.length === 0
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                      : 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                  }`}
                >
                  {settlements.length === 0 ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
              </div>
              <p
                className={`mt-3 text-xl font-bold tracking-tight ${
                  settlements.length === 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : ''
                }`}
              >
                {unsettledLabel}
              </p>
            </div>
          </section>

          {/* Tabs */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setActiveTab('expenses')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                  activeTab === 'expenses'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Receipt className="h-4 w-4" aria-hidden="true" />
                <span>{appT.tabExpenses}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('balances')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                  activeTab === 'balances'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                <span>{appT.tabBalances}</span>
              </button>
            </div>

            {activeTab === 'expenses' ? (
              <button
                type="button"
                onClick={() => {
                  setEditingExpense(null);
                  setIsExpenseModalOpen(true);
                }}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{appT.addExpense}</span>
                <span className="sm:hidden">{t.add}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 sm:text-sm cursor-pointer"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{appT.copySummary}</span>
              </button>
            )}
          </div>

          {/* Active Tab Content */}
          {activeTab === 'expenses' ? (
            <section>
              {expenses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                    <Receipt className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold">
                    {appT.noExpensesTitle}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                    {appT.noExpensesDescription}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExpense(null);
                      setIsExpenseModalOpen(true);
                    }}
                    className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{appT.addExpense}</span>
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {expenses.map((expense) => {
                    const payerName =
                      memberNameMap.get(expense.paidByMemberId) ?? '?';
                    const splitInfo =
                      expense.splitType === 'equal'
                        ? appT.splitEquallyAmong.replace(
                            '{count}',
                            String(expense.splits.length),
                          )
                        : appT.splitExactAmong.replace(
                            '{count}',
                            String(expense.splits.length),
                          );

                    const isSettlement = Boolean(expense.isSettlement);

                    return (
                      <li
                        key={expense.id}
                        className={`rounded-2xl border p-4 shadow-xs transition-colors sm:p-5 ${
                          isSettlement
                            ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/15'
                            : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {isSettlement ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                                  <Handshake
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  {appT.settlementBadge}
                                </span>
                              ) : null}
                              <h3 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                                {expense.title}
                              </h3>
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                              <span className="inline-flex items-center gap-1">
                                <CalendarDays
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                {formatDisplayDate(expense.date, language)}
                              </span>
                              {!isSettlement ? (
                                <>
                                  <span>
                                    {appT.paidBy.replace('{name}', payerName)}
                                  </span>
                                  <span>{splitInfo}</span>
                                </>
                              ) : null}
                            </div>

                            {expense.notes ? (
                              <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                {expense.notes}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-2">
                            <p
                              className={`text-lg font-bold tracking-tight ${
                                isSettlement
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-zinc-900 dark:text-zinc-100'
                              }`}
                            >
                              {formatCurrency(
                                expense.amount,
                                activeGroup.currency,
                                language,
                              )}
                            </p>

                            <div className="flex items-center gap-1.5">
                              {!isSettlement ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingExpense(expense);
                                    setIsExpenseModalOpen(true);
                                  }}
                                  aria-label={`${t.edit}: ${expense.title}`}
                                  title={t.edit}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                                >
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              ) : null}

                              <button
                                type="button"
                                onClick={() => setDeletingExpense(expense)}
                                aria-label={`${t.delete}: ${expense.title}`}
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
              )}
            </section>
          ) : (
            <div className="space-y-6">
              {/* Member Balances */}
              <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {appT.memberBalancesTitle}
                </h2>
                <ul className="mt-4 space-y-3">
                  {balances.map((entry) => {
                    const isSettled = Math.abs(entry.netCents) < 1;
                    const isPositive = entry.netCents >= 1;
                    const barWidth = isSettled
                      ? 0
                      : Math.max(
                          6,
                          Math.round(
                            (Math.abs(entry.netCents) / maxAbsNetCents) * 100,
                          ),
                        );

                    return (
                      <li
                        key={entry.memberId}
                        className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/50"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                              {entry.name}
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              {appT.paidLabel.replace(
                                '{amount}',
                                formatCurrency(
                                  entry.paid,
                                  activeGroup.currency,
                                  language,
                                ),
                              )}{' '}
                              ·{' '}
                              {appT.owedLabel.replace(
                                '{amount}',
                                formatCurrency(
                                  entry.owed,
                                  activeGroup.currency,
                                  language,
                                ),
                              )}
                            </p>
                          </div>

                          <div className="text-right">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-bold ${
                                isSettled
                                  ? 'bg-zinc-200/70 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                  : isPositive
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                              }`}
                            >
                              {isSettled
                                ? appT.settledLabel
                                : `${isPositive ? '+' : '-'}${formatCurrency(
                                    Math.abs(entry.net),
                                    activeGroup.currency,
                                    language,
                                  )}`}
                            </span>
                            {!isSettled ? (
                              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                                {isPositive ? appT.getsBack : appT.owes}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {!isSettled ? (
                          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isPositive ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Suggested Settlements */}
              <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {appT.suggestedSettlementsTitle}
                  </h2>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    {appT.copySummary}
                  </button>
                </div>

                {settlements.length === 0 ? (
                  <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 px-4 py-8 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    <CheckCircle2
                      className="h-8 w-8 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                      {appT.allSettled}
                    </p>
                    <p className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-400/80">
                      {appT.allSettledDescription}
                    </p>
                  </div>
                ) : (
                  <ul className="mt-4 space-y-2.5">
                    {settlements.map((settlement) => {
                      const fromName =
                        memberNameMap.get(settlement.fromMemberId) ?? '?';
                      const toName =
                        memberNameMap.get(settlement.toMemberId) ?? '?';
                      const key = `${settlement.fromMemberId}-${settlement.toMemberId}`;

                      return (
                        <li
                          key={key}
                          className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/50 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {fromName}
                            </span>
                            <ArrowRight
                              className="h-4 w-4 text-zinc-400"
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {toName}
                            </span>
                            <span className="ml-1 font-bold text-amber-700 dark:text-amber-400">
                              {formatCurrency(
                                settlement.amount,
                                activeGroup.currency,
                                language,
                              )}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSettle(settlement)}
                            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 cursor-pointer"
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {appT.settleButton}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* Group Create / Manage Modal */}
      {groupModalMode !== 'closed' ? (
        <GroupModal
          key={
            groupModalMode === 'create'
              ? 'create-group'
              : `manage-${activeGroup?.id ?? 'none'}`
          }
          initialGroup={groupModalMode === 'manage' ? activeGroup : null}
          initialMembers={groupModalMode === 'manage' ? members : []}
          memberIdsWithExpenses={
            groupModalMode === 'manage' ? memberIdsWithExpenses : new Set()
          }
          onClose={() => setGroupModalMode('closed')}
          onSave={handleSaveGroup}
          onRequestDelete={
            groupModalMode === 'manage'
              ? () => setIsDeleteGroupOpen(true)
              : undefined
          }
        />
      ) : null}

      {/* Expense Add / Edit Modal */}
      {isExpenseModalOpen && activeGroup ? (
        <ExpenseModal
          key={editingExpense?.id ?? 'new-expense'}
          currency={activeGroup.currency}
          members={members}
          initialExpense={editingExpense}
          onClose={() => setIsExpenseModalOpen(false)}
          onSave={handleSaveExpense}
        />
      ) : null}

      {/* Delete Expense Confirm Modal */}
      <ConfirmModal
        isOpen={deletingExpense !== null}
        title={appT.deleteExpenseConfirmTitle}
        description={appT.deleteExpenseConfirmDescription.replace(
          '{name}',
          deletingExpense?.title ?? '',
        )}
        confirmLabel={t.delete}
        onCancel={() => setDeletingExpense(null)}
        onConfirm={handleDeleteExpense}
      />

      {/* Delete Group Confirm Modal */}
      <ConfirmModal
        isOpen={isDeleteGroupOpen}
        title={appT.deleteGroupConfirmTitle}
        description={appT.deleteGroupConfirmDescription.replace(
          '{name}',
          activeGroup?.name ?? '',
        )}
        confirmLabel={t.delete}
        onCancel={() => setIsDeleteGroupOpen(false)}
        onConfirm={handleDeleteGroup}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <BillSplitterContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Check, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type {
  Currency,
  Expense,
  ExpenseSplit,
  Member,
  SplitType,
} from '../db';
import { appTranslations } from '../i18n';
import { computeEqualSplits, fromCents, toCents } from '../utils/balances';
import {
  formatCurrency,
  getTodayDateString,
  isValidDateString,
  parseDecimalInput,
} from '../utils/format';

export interface ExpenseFormData {
  title: string;
  amount: number;
  paidByMemberId: number;
  splitType: SplitType;
  splits: ExpenseSplit[];
  date: string;
  notes?: string;
}

export interface ExpenseModalProps {
  currency: Currency;
  members: Member[];
  initialExpense: Expense | null;
  onClose: () => void;
  onSave: (data: ExpenseFormData, existingId?: number) => Promise<void>;
}

interface FormErrors {
  title?: string;
  amount?: string;
  paidBy?: string;
  date?: string;
  splits?: string;
}

export function ExpenseModal({
  currency,
  members,
  initialExpense,
  onClose,
  onSave,
}: ExpenseModalProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = initialExpense !== null;

  const validMembers = members.filter(
    (m): m is Member & { id: number } => m.id !== undefined,
  );

  const [title, setTitle] = useState(initialExpense?.title ?? '');
  const [amount, setAmount] = useState(
    initialExpense ? String(initialExpense.amount) : '',
  );
  const [paidByMemberId, setPaidByMemberId] = useState<number>(
    initialExpense?.paidByMemberId ?? validMembers[0]?.id ?? 0,
  );
  const [date, setDate] = useState(
    () => initialExpense?.date ?? getTodayDateString(),
  );
  const [splitType, setSplitType] = useState<SplitType>(
    initialExpense?.splitType ?? 'equal',
  );
  const [selectedMemberIds, setSelectedMemberIds] = useState<number[]>(() => {
    if (initialExpense && initialExpense.splitType === 'equal') {
      return initialExpense.splits.map((s) => s.memberId);
    }
    return validMembers.map((m) => m.id);
  });
  const [exactInputs, setExactInputs] = useState<Record<number, string>>(() => {
    const map: Record<number, string> = {};
    for (const member of validMembers) {
      map[member.id] = '';
    }
    if (initialExpense) {
      for (const split of initialExpense.splits) {
        map[split.memberId] = String(split.amount);
      }
    }
    return map;
  });
  const [notes, setNotes] = useState(initialExpense?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSaving, onClose]);

  const parsedAmount = parseDecimalInput(amount);
  const isAmountValid = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const totalCents = isAmountValid ? toCents(parsedAmount) : 0;

  const exactSumCents = validMembers.reduce((sum, member) => {
    const val = parseDecimalInput(exactInputs[member.id] ?? '');
    if (!Number.isFinite(val) || val < 0) {
      return sum;
    }
    return sum + toCents(val);
  }, 0);

  const exactDiffCents = totalCents - exactSumCents;

  const toggleEqualMember = (memberId: number) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
    if (errors.splits) {
      setErrors((prev) => ({ ...prev, splits: undefined }));
    }
  };

  const handleSelectAllMembers = () => {
    setSelectedMemberIds(validMembers.map((m) => m.id));
    if (errors.splits) {
      setErrors((prev) => ({ ...prev, splits: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      nextErrors.title = appT.validationExpenseTitle;
    }
    if (!isAmountValid) {
      nextErrors.amount = appT.validationExpenseAmount;
    }
    if (!validMembers.some((m) => m.id === paidByMemberId)) {
      nextErrors.paidBy = appT.validationExpensePayer;
    }
    if (!isValidDateString(date)) {
      nextErrors.date = appT.validationExpenseDate;
    }

    let computedSplits: ExpenseSplit[] = [];

    if (splitType === 'equal') {
      const activeIds = validMembers
        .map((m) => m.id)
        .filter((id) => selectedMemberIds.includes(id));

      if (activeIds.length === 0) {
        nextErrors.splits = appT.validationEqualMembers;
      } else if (isAmountValid) {
        computedSplits = computeEqualSplits(fromCents(totalCents), activeIds);
      }
    } else {
      let hasNegative = false;
      const rawSplits: ExpenseSplit[] = [];
      let runningCents = 0;

      for (const member of validMembers) {
        const raw = (exactInputs[member.id] ?? '').trim();
        if (!raw) {
          continue;
        }
        const val = parseDecimalInput(raw);
        if (!Number.isFinite(val) || val < 0) {
          hasNegative = true;
          break;
        }
        const cents = toCents(val);
        if (cents > 0) {
          rawSplits.push({ memberId: member.id, amount: fromCents(cents) });
          runningCents += cents;
        }
      }

      if (hasNegative || (isAmountValid && Math.abs(totalCents - runningCents) > 1)) {
        nextErrors.splits = appT.validationExactSum;
      } else {
        computedSplits = rawSplits;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          title: trimmedTitle,
          amount: fromCents(totalCents),
          paidByMemberId,
          splitType,
          splits: computedSplits,
          date,
          notes: notes.trim() || undefined,
        },
        initialExpense?.id,
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const equalPreviewAmount =
    isAmountValid && selectedMemberIds.length > 0
      ? fromCents(totalCents) / selectedMemberIds.length
      : 0;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
      onClick={() => {
        if (!isSaving) {
          onClose();
        }
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="expense-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editExpenseTitle : appT.addExpenseTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label={t.close}
            className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="expense-title"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldTitle}
            </label>
            <input
              id="expense-title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (errors.title) {
                  setErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              placeholder={appT.fieldTitlePlaceholder}
              autoFocus
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
            />
            {errors.title ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.title}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="expense-amount"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldAmount} ({currency})
              </label>
              <input
                id="expense-amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  if (errors.amount) {
                    setErrors((prev) => ({ ...prev, amount: undefined }));
                  }
                }}
                placeholder="45.00"
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
              />
              {errors.amount ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.amount}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="expense-date"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldDate}
              </label>
              <input
                id="expense-date"
                type="date"
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  if (errors.date) {
                    setErrors((prev) => ({ ...prev, date: undefined }));
                  }
                }}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
              />
              {errors.date ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.date}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="expense-payer"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldPaidBy}
            </label>
            <select
              id="expense-payer"
              value={paidByMemberId}
              onChange={(event) => {
                setPaidByMemberId(Number(event.target.value));
                if (errors.paidBy) {
                  setErrors((prev) => ({ ...prev, paidBy: undefined }));
                }
              }}
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
            >
              {validMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
            {errors.paidBy ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.paidBy}
              </p>
            ) : null}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {appT.fieldSplitType}
              </span>
              {splitType === 'equal' &&
              selectedMemberIds.length < validMembers.length ? (
                <button
                  type="button"
                  onClick={handleSelectAllMembers}
                  className="text-xs font-medium text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                >
                  {appT.selectAll}
                </button>
              ) : null}
            </div>

            <div className="grid h-10 grid-cols-2 gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-700 dark:bg-zinc-950">
              {(['equal', 'exact'] as const).map((mode) => {
                const active = splitType === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setSplitType(mode);
                      setErrors((prev) => ({ ...prev, splits: undefined }));
                    }}
                    className={`rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {mode === 'equal' ? appT.splitEqual : appT.splitExact}
                  </button>
                );
              })}
            </div>

            {splitType === 'equal' ? (
              <ul className="mt-3 space-y-1.5">
                {validMembers.map((member) => {
                  const checked = selectedMemberIds.includes(member.id);
                  return (
                    <li key={member.id}>
                      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:bg-zinc-800/70">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleEqualMember(member.id)}
                            className="h-4 w-4 rounded border-zinc-300 accent-zinc-900 dark:border-zinc-600 dark:accent-zinc-100"
                          />
                          <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {member.name}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                          {checked && isAmountValid
                            ? formatCurrency(
                                equalPreviewAmount,
                                currency,
                                language,
                              )
                            : '—'}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-3 space-y-2">
                {validMembers.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                  >
                    <label
                      htmlFor={`exact-${member.id}`}
                      className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-900 dark:text-zinc-100"
                    >
                      {member.name}
                    </label>
                    <input
                      id={`exact-${member.id}`}
                      type="text"
                      inputMode="decimal"
                      value={exactInputs[member.id] ?? ''}
                      onChange={(event) => {
                        const value = event.target.value;
                        setExactInputs((prev) => ({
                          ...prev,
                          [member.id]: value,
                        }));
                        if (errors.splits) {
                          setErrors((prev) => ({ ...prev, splits: undefined }));
                        }
                      }}
                      placeholder="0.00"
                      className="h-8 w-24 rounded-md border border-zinc-200 bg-white px-2.5 text-right text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                ))}

                {isAmountValid ? (
                  <div
                    className={`flex items-center justify-end gap-1.5 text-xs font-medium ${
                      Math.abs(exactDiffCents) <= 1
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {Math.abs(exactDiffCents) <= 1 ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{appT.exactBalanced}</span>
                      </>
                    ) : exactDiffCents > 0 ? (
                      <span>
                        {appT.exactRemaining.replace(
                          '{amount}',
                          formatCurrency(
                            fromCents(exactDiffCents),
                            currency,
                            language,
                          ),
                        )}
                      </span>
                    ) : (
                      <span>
                        {appT.exactOver.replace(
                          '{amount}',
                          formatCurrency(
                            fromCents(Math.abs(exactDiffCents)),
                            currency,
                            language,
                          ),
                        )}
                      </span>
                    )}
                  </div>
                ) : null}
              </div>
            )}

            {errors.splits ? (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                {errors.splits}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="expense-notes"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldNotes}
            </label>
            <textarea
              id="expense-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={appT.fieldNotesPlaceholder}
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

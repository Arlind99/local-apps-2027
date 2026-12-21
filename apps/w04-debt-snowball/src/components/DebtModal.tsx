import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  DEBT_CATEGORIES,
  type Currency,
  type Debt,
  type DebtCategory,
} from '../db';
import { appTranslations } from '../i18n';
import { parseDecimalInput } from '../utils/format';

export type DebtFormData = Omit<Debt, 'id' | 'createdAt'>;

export interface DebtModalProps {
  currency: Currency;
  initialDebt: Debt | null;
  onClose: () => void;
  onSave: (data: DebtFormData, existingId?: number) => Promise<void>;
}

interface FormErrors {
  name?: string;
  balance?: string;
  annualRate?: string;
  minPayment?: string;
}

export function DebtModal({
  currency,
  initialDebt,
  onClose,
  onSave,
}: DebtModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = initialDebt !== null;

  const [name, setName] = useState(initialDebt?.name ?? '');
  const [category, setCategory] = useState<DebtCategory>(
    initialDebt?.category ?? 'loan',
  );
  const [balance, setBalance] = useState(
    initialDebt ? String(initialDebt.balance) : '',
  );
  const [annualRate, setAnnualRate] = useState(
    initialDebt !== null ? String(initialDebt.annualRate) : '0',
  );
  const [minPayment, setMinPayment] = useState(
    initialDebt ? String(initialDebt.minPayment) : '',
  );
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const trimmedName = name.trim();
    const parsedBalance = parseDecimalInput(balance);
    const parsedRate = parseDecimalInput(annualRate);
    const parsedMin = parseDecimalInput(minPayment);

    if (!trimmedName) {
      nextErrors.name = appT.validationName;
    }
    if (!Number.isFinite(parsedBalance) || parsedBalance <= 0) {
      nextErrors.balance = appT.validationBalance;
    }
    if (!Number.isFinite(parsedRate) || parsedRate < 0 || parsedRate > 100) {
      nextErrors.annualRate = appT.validationRate;
    }
    if (!Number.isFinite(parsedMin) || parsedMin <= 0) {
      nextErrors.minPayment = appT.validationMinPayment;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          name: trimmedName,
          category,
          balance: Math.round(parsedBalance * 100) / 100,
          annualRate: Math.round(parsedRate * 100) / 100,
          minPayment: Math.round(parsedMin * 100) / 100,
          currency,
        },
        initialDebt?.id,
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="debt-modal-title"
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
            id="debt-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editDebtTitle : appT.addDebtTitle}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="debt-name"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldName}
              </label>
              <input
                id="debt-name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (errors.name) {
                    setErrors((prev) => ({ ...prev, name: undefined }));
                  }
                }}
                placeholder={appT.fieldNamePlaceholder}
                autoFocus
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
              {errors.name ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="debt-category"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldCategory}
              </label>
              <select
                id="debt-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as DebtCategory)
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {DEBT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {appT.categories[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="debt-balance"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldBalance} ({currency})
              </label>
              <input
                id="debt-balance"
                type="text"
                inputMode="decimal"
                value={balance}
                onChange={(event) => {
                  setBalance(event.target.value);
                  if (errors.balance) {
                    setErrors((prev) => ({ ...prev, balance: undefined }));
                  }
                }}
                placeholder="5000"
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
              {errors.balance ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.balance}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="debt-min-payment"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldMinPayment} ({currency})
              </label>
              <input
                id="debt-min-payment"
                type="text"
                inputMode="decimal"
                value={minPayment}
                onChange={(event) => {
                  setMinPayment(event.target.value);
                  if (errors.minPayment) {
                    setErrors((prev) => ({ ...prev, minPayment: undefined }));
                  }
                }}
                placeholder="150"
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
              {errors.minPayment ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.minPayment}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="debt-rate"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldAnnualRate}
            </label>
            <input
              id="debt-rate"
              type="text"
              inputMode="decimal"
              value={annualRate}
              onChange={(event) => {
                setAnnualRate(event.target.value);
                if (errors.annualRate) {
                  setErrors((prev) => ({ ...prev, annualRate: undefined }));
                }
              }}
              placeholder="6.5"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {appT.fieldAnnualRateHint}
            </p>
            {errors.annualRate ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.annualRate}
              </p>
            ) : null}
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

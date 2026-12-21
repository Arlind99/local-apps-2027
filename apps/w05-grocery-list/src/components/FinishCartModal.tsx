import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { CheckCircle2, Store, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type { Currency, GroceryItem } from '../db';
import { appTranslations } from '../i18n';
import {
  computeCheckoutSummary,
  formatCurrency,
  formatDefaultCartName,
  parseDecimalInput,
  roundMoney,
} from '../utils/grocery';

export interface FinishCartPayload {
  name: string;
  storeName?: string;
  note?: string;
  actualTotal?: number;
  itemsToArchive: GroceryItem[];
}

export interface FinishCartModalProps {
  items: GroceryItem[];
  currency: Currency;
  storeSuggestions: string[];
  onClose: () => void;
  onConfirm: (payload: FinishCartPayload) => Promise<void>;
}

interface FormErrors {
  name?: string;
  actualTotal?: string;
  scope?: string;
}

export function FinishCartModal({
  items,
  currency,
  storeSuggestions,
  onClose,
  onConfirm,
}: FinishCartModalProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const checkedItems = useMemo(
    () => items.filter((item) => item.checked),
    [items],
  );
  const hasCheckedItems = checkedItems.length > 0;

  const [cartName, setCartName] = useState(() => formatDefaultCartName());
  const [storeName, setStoreName] = useState('');
  const [note, setNote] = useState('');
  const [actualTotalRaw, setActualTotalRaw] = useState('');
  const [checkedOnly, setCheckedOnly] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const targetItems = checkedOnly ? checkedItems : items;
  const targetSummary = useMemo(
    () => computeCheckoutSummary(targetItems),
    [targetItems],
  );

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

    const trimmedName = cartName.trim();
    if (!trimmedName) {
      nextErrors.name = appT.validationCartName;
    }

    let parsedActual: number | undefined;
    if (actualTotalRaw.trim() !== '') {
      const value = parseDecimalInput(actualTotalRaw);
      if (!Number.isFinite(value) || value < 0) {
        nextErrors.actualTotal = appT.validationActualTotal;
      } else {
        parsedActual = roundMoney(value);
      }
    }

    if (targetItems.length === 0) {
      nextErrors.scope = appT.validationNoItemsToArchive;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onConfirm({
        name: trimmedName,
        storeName: storeName.trim() || undefined,
        note: note.trim() || undefined,
        actualTotal: parsedActual,
        itemsToArchive: targetItems,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const archiveCountLabel =
    targetItems.length === 1
      ? appT.archiveItemCountSingle
      : appT.archiveItemCountPlural.replace(
          '{count}',
          String(targetItems.length),
        );

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finish-cart-title"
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
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="finish-cart-title"
                className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
              >
                {appT.finishCartTitle}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {appT.finishCartSubtitle}
              </p>
            </div>
          </div>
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
              htmlFor="cart-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldCartName}
            </label>
            <input
              id="cart-name"
              type="text"
              value={cartName}
              onChange={(event) => {
                setCartName(event.target.value);
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
              placeholder={appT.fieldCartNamePlaceholder}
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="cart-store"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldStoreName}
            </label>
            <div className="relative">
              <Store
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                id="cart-store"
                type="text"
                list="grocery-store-suggestions"
                value={storeName}
                onChange={(event) => setStoreName(event.target.value)}
                placeholder={appT.fieldStoreNamePlaceholder}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {storeSuggestions.length > 0 ? (
                <datalist id="grocery-store-suggestions">
                  {storeSuggestions.map((store) => (
                    <option key={store} value={store} />
                  ))}
                </datalist>
              ) : null}
            </div>
            {storeSuggestions.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {storeSuggestions.slice(0, 5).map((store) => (
                  <button
                    key={store}
                    type="button"
                    onClick={() => setStoreName(store)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      storeName.trim().toLowerCase() === store.toLowerCase()
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {store}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="cart-note"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldCartNote}
            </label>
            <textarea
              id="cart-note"
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={appT.fieldCartNotePlaceholder}
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-center rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.fieldEstimatedTotal}
              </span>
              <span className="mt-0.5 text-lg font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatCurrency(
                  targetSummary.totalEstimated,
                  currency,
                  language,
                )}
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {archiveCountLabel}
              </span>
            </div>

            <div>
              <label
                htmlFor="cart-actual-total"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldActualTotal.replace('{currency}', currency)}
              </label>
              <input
                id="cart-actual-total"
                type="text"
                inputMode="decimal"
                value={actualTotalRaw}
                onChange={(event) => {
                  setActualTotalRaw(event.target.value);
                  if (errors.actualTotal) {
                    setErrors((prev) => ({ ...prev, actualTotal: undefined }));
                  }
                }}
                placeholder={appT.fieldActualTotalPlaceholder}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                {appT.fieldActualTotalHint}
              </p>
              {errors.actualTotal ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.actualTotal}
                </p>
              ) : null}
            </div>
          </div>

          <label
            className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
              hasCheckedItems
                ? 'cursor-pointer border-zinc-200 bg-zinc-50/70 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:bg-zinc-800/40'
                : 'cursor-not-allowed border-zinc-200/70 bg-zinc-50/40 opacity-60 dark:border-zinc-800/70 dark:bg-zinc-950/20'
            }`}
          >
            <input
              type="checkbox"
              checked={checkedOnly}
              disabled={!hasCheckedItems}
              onChange={(event) => {
                setCheckedOnly(event.target.checked);
                if (errors.scope) {
                  setErrors((prev) => ({ ...prev, scope: undefined }));
                }
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
            />
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                {appT.archiveScopeCheckedOnly.replace(
                  '{count}',
                  String(checkedItems.length),
                )}
              </p>
              <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                {checkedOnly
                  ? appT.archiveScopeHintChecked
                  : `${appT.archiveScopeEntireList.replace('{count}', String(items.length))} — ${appT.archiveScopeHintEntire}`}
              </p>
            </div>
          </label>
          {errors.scope ? (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {errors.scope}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {appT.finishCartConfirm}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

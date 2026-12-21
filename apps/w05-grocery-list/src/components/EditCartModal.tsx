import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Store, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type { ShoppingCart } from '../db';
import { appTranslations } from '../i18n';
import {
  formatCurrency,
  parseDecimalInput,
  roundMoney,
} from '../utils/grocery';

export interface EditCartPayload {
  id: number;
  name: string;
  storeName?: string;
  note?: string;
  actualTotal?: number;
}

export interface EditCartModalProps {
  cart: ShoppingCart;
  storeSuggestions: string[];
  onClose: () => void;
  onSave: (payload: EditCartPayload) => Promise<void>;
}

interface FormErrors {
  name?: string;
  actualTotal?: string;
}

export function EditCartModal({
  cart,
  storeSuggestions,
  onClose,
  onSave,
}: EditCartModalProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [name, setName] = useState(cart.name);
  const [storeName, setStoreName] = useState(cart.storeName ?? '');
  const [note, setNote] = useState(cart.note ?? '');
  const [actualTotalRaw, setActualTotalRaw] = useState(
    cart.actualTotal !== undefined ? String(cart.actualTotal) : '',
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
    if (cart.id === undefined) return;

    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();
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

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: cart.id,
        name: trimmedName,
        storeName: storeName.trim() || undefined,
        note: note.trim() || undefined,
        actualTotal: parsedActual,
      });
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
      aria-labelledby="edit-cart-title"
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
            id="edit-cart-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {appT.editCartTitle}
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
              htmlFor="edit-cart-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldCartName}
            </label>
            <input
              id="edit-cart-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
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
              htmlFor="edit-cart-store"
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
                id="edit-cart-store"
                type="text"
                list="edit-cart-store-suggestions"
                value={storeName}
                onChange={(event) => setStoreName(event.target.value)}
                placeholder={appT.fieldStoreNamePlaceholder}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {storeSuggestions.length > 0 ? (
                <datalist id="edit-cart-store-suggestions">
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
              htmlFor="edit-cart-note"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldCartNote}
            </label>
            <textarea
              id="edit-cart-note"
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
                {formatCurrency(cart.estimatedTotal, cart.currency, language)}
              </span>
            </div>

            <div>
              <label
                htmlFor="edit-cart-actual"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldActualTotal.replace('{currency}', cart.currency)}
              </label>
              <input
                id="edit-cart-actual"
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
              className="inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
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

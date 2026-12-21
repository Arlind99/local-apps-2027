import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  GROCERY_CATEGORIES,
  ITEM_UNITS,
  type CatalogItem,
  type Currency,
  type GroceryCategory,
  type ItemUnit,
} from '../db';
import { appTranslations } from '../i18n';
import { parseDecimalInput, roundMoney } from '../utils/grocery';

export interface CatalogItemPayload {
  existingId?: number;
  displayName: string;
  lastPrice: number;
  defaultUnit: ItemUnit;
  category: GroceryCategory;
}

export interface CatalogItemModalProps {
  initialItem: CatalogItem | null;
  currency: Currency;
  onClose: () => void;
  onSave: (payload: CatalogItemPayload) => Promise<void>;
}

interface FormErrors {
  displayName?: string;
  lastPrice?: string;
}

export function CatalogItemModal({
  initialItem,
  currency,
  onClose,
  onSave,
}: CatalogItemModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = initialItem !== null;

  const [displayName, setDisplayName] = useState(
    initialItem?.displayName ?? '',
  );
  const [price, setPrice] = useState(
    initialItem && initialItem.lastPrice > 0
      ? String(initialItem.lastPrice)
      : '',
  );
  const [defaultUnit, setDefaultUnit] = useState<ItemUnit>(
    initialItem?.defaultUnit ?? 'pcs',
  );
  const [category, setCategory] = useState<GroceryCategory>(
    initialItem?.category ?? 'other',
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

    const trimmedName = displayName.trim();
    const parsedPrice = price.trim() === '' ? 0 : parseDecimalInput(price);

    if (!trimmedName) {
      nextErrors.displayName = appT.validationName;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.lastPrice = appT.validationPrice;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        existingId: initialItem?.id,
        displayName: trimmedName,
        lastPrice: roundMoney(parsedPrice),
        defaultUnit,
        category,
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
      aria-labelledby="catalog-modal-title"
      onClick={() => {
        if (!isSaving) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="catalog-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editCatalogTitle : appT.newCatalogTitle}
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
              htmlFor="catalog-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldName}
            </label>
            <input
              id="catalog-name"
              type="text"
              value={displayName}
              onChange={(event) => {
                setDisplayName(event.target.value);
                if (errors.displayName) {
                  setErrors((prev) => ({ ...prev, displayName: undefined }));
                }
              }}
              autoFocus
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {errors.displayName ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.displayName}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="catalog-price"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldLastPrice.replace('{currency}', currency)}
              </label>
              <input
                id="catalog-price"
                type="text"
                inputMode="decimal"
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  if (errors.lastPrice) {
                    setErrors((prev) => ({ ...prev, lastPrice: undefined }));
                  }
                }}
                placeholder="0.00"
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.lastPrice ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.lastPrice}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="catalog-unit"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldDefaultUnit}
              </label>
              <select
                id="catalog-unit"
                value={defaultUnit}
                onChange={(event) =>
                  setDefaultUnit(event.target.value as ItemUnit)
                }
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {ITEM_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {appT.units[u]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="catalog-category"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldCategory}
            </label>
            <select
              id="catalog-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as GroceryCategory)
              }
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              {GROCERY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {appT.categories[cat]}
                </option>
              ))}
            </select>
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

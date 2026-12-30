import type { ChangeEvent } from 'react';
import { compressImageToWebpDataUrl } from '../shared/utils/imageCompressor';
import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  GROCERY_CATEGORIES,
  ITEM_UNITS,
  type Currency,
  type GroceryCategory,
  type GroceryItem,
  type ItemUnit,
} from '../db';
import { appTranslations } from '../i18n';
import {
  formatCurrency,
  getLineTotal,
  parseDecimalInput,
  roundMoney,
} from '../utils/grocery';

export interface SaveItemPayload {
  id?: number;
  name: string;
  quantity: number;
  unit: ItemUnit;
  estimatedPrice: number;
  category: GroceryCategory;
  notes?: string;
  discountPercent?: number;
  promoPrice?: number | null;
  imageDataUrl?: string;
}

export interface EditItemModalProps {
  item: GroceryItem | null;
  initialName?: string;
  initialDefaults?: {
    unit?: ItemUnit;
    estimatedPrice?: number;
    category?: GroceryCategory;
  };
  currency: Currency;
  onClose: () => void;
  onSave: (payload: SaveItemPayload) => Promise<void>;
}

interface FormErrors {
  name?: string;
  quantity?: string;
  estimatedPrice?: string;
}

export function EditItemModal({
  item,
  initialName,
  initialDefaults,
  currency,
  onClose,
  onSave,
}: EditItemModalProps) {
  const { language, t } = useLanguage();
  const isSq = language === 'sq';
  const appT = useAppTranslations(appTranslations);
  const isEditing = item !== null;

  const [name, setName] = useState(item?.name ?? initialName ?? '');
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1));
  const [unit, setUnit] = useState<ItemUnit>(
    item?.unit ?? initialDefaults?.unit ?? 'pcs',
  );
  const initialPrice = item?.estimatedPrice ?? initialDefaults?.estimatedPrice ?? 0;
  const [price, setPrice] = useState(
    initialPrice > 0 ? String(initialPrice) : '',
  );
  const [category, setCategory] = useState<GroceryCategory>(
    item?.category ?? initialDefaults?.category ?? 'other',
  );
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [discountInput, setDiscountInput] = useState(
    item?.discountPercent ? String(item.discountPercent) : '',
  );
  const [promoInput, setPromoInput] = useState(
    item?.promoPrice != null ? String(item.promoPrice) : '',
  );
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(
    item?.imageDataUrl,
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

  const parsedQty = parseDecimalInput(quantity);
  const parsedPrice = price.trim() === '' ? 0 : parseDecimalInput(price);
  const parsedDiscountRaw = discountInput.trim()
    ? parseDecimalInput(discountInput)
    : 0;
  const parsedDiscount =
    Number.isFinite(parsedDiscountRaw) && parsedDiscountRaw > 0
      ? Math.min(99, Math.max(0, parsedDiscountRaw))
      : 0;
  const parsedPromoRaw = promoInput.trim() ? parseDecimalInput(promoInput) : NaN;
  const parsedPromo =
    Number.isFinite(parsedPromoRaw) && parsedPromoRaw >= 0
      ? roundMoney(parsedPromoRaw)
      : null;

  const previewTotal = getLineTotal({
    quantity: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0,
    estimatedPrice:
      Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0,
    discountPercent: parsedDiscount,
    promoPrice: parsedPromo,
  });

  const stepQuantity = (delta: number) => {
    const current = parseDecimalInput(quantity);
    const stepSize = unit === 'kg' || unit === 'L' ? 0.5 : unit === 'g' ? 100 : 1;
    const base = Number.isFinite(current) && current > 0 ? current : 0;
    const next = Math.max(
      stepSize === 0.5 ? 0.5 : stepSize === 100 ? 50 : 1,
      Math.round((base + delta * stepSize) * 1000) / 1000,
    );
    setQuantity(String(next));
    if (errors.quantity) {
      setErrors((prev) => ({ ...prev, quantity: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = appT.validationName;
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      nextErrors.quantity = appT.validationQuantity;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.estimatedPrice = appT.validationPrice;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: item?.id,
        name: trimmedName,
        quantity: Math.round(parsedQty * 1000) / 1000,
        unit,
        estimatedPrice: roundMoney(parsedPrice),
        category,
        notes: notes.trim() || undefined,
        discountPercent: parsedDiscount,
        promoPrice: parsedPromo,
        imageDataUrl,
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
      aria-labelledby="edit-grocery-title"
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
            id="edit-grocery-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editItemTitle : appT.addItemTitle}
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
              htmlFor="item-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldName}
            </label>
            <input
              id="item-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
              autoFocus={!isEditing && !initialName}
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="item-qty"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldQuantity}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepQuantity(-1)}
                  aria-label={isSq ? 'Zbrit sasinë' : 'Decrease quantity'}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  id="item-qty"
                  type="text"
                  inputMode="decimal"
                  value={quantity}
                  onChange={(event) => {
                    setQuantity(event.target.value);
                    if (errors.quantity) {
                      setErrors((prev) => ({ ...prev, quantity: undefined }));
                    }
                  }}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-center text-sm font-semibold text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => stepQuantity(1)}
                  aria-label={isSq ? 'Rrit sasinë' : 'Increase quantity'}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {errors.quantity ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.quantity}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="item-unit"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldUnit}
              </label>
              <select
                id="item-unit"
                value={unit}
                onChange={(event) => setUnit(event.target.value as ItemUnit)}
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
              htmlFor="item-price"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldUnitPrice.replace('{currency}', currency)}
            </label>
            <input
              id="item-price"
              type="text"
              inputMode="decimal"
              value={price}
              onChange={(event) => {
                setPrice(event.target.value);
                if (errors.estimatedPrice) {
                  setErrors((prev) => ({
                    ...prev,
                    estimatedPrice: undefined,
                  }));
                }
              }}
              placeholder="0.00"
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {appT.fieldUnitPriceHint}
            </p>
            {errors.estimatedPrice ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.estimatedPrice}
              </p>
            ) : null}
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {appT.fieldCategory}
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={appT.fieldCategory}>
              {GROCERY_CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setCategory(cat)}
                    className={`h-9 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {appT.categories[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="text-zinc-600 dark:text-zinc-400">
              {appT.lineTotalLabel}
            </span>
            <span className="font-bold text-zinc-900 dark:text-zinc-100">
              {formatCurrency(previewTotal, currency, language)}
            </span>
          </div>

          <div>
            <label
              htmlFor="item-notes"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldNotes}
            </label>
            <textarea
              id="item-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={appT.fieldNotesPlaceholder}
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>


          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {isSq ? 'Zbritje (%)' : 'Discount (%)'}
              </label>
              <input
                type="number"
                min={0}
                max={99}
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {isSq ? 'Çmim Aksioni' : 'Promo Price'}
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="—"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {isSq ? 'Foto Lokale (WebP)' : 'Local Photo (WebP)'}
            </label>
            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="image/*"
                onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const dataUrl = await compressImageToWebpDataUrl(f);
                    setImageDataUrl(dataUrl);
                  } catch {
                    // ignore
                  }
                }}
                className="text-xs text-zinc-500 file:mr-2 file:rounded-lg file:border-0 file:bg-emerald-500/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-emerald-700 dark:file:text-emerald-300"
              />
              {imageDataUrl ? (
                <div className="flex items-center gap-2">
                  <img
                    src={imageDataUrl}
                    alt={isSq ? 'Parapamje' : 'Preview'}
                    className="h-10 w-10 rounded-lg border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageDataUrl(undefined)}
                    className="text-xs text-rose-500 hover:underline"
                  >
                    ×
                  </button>
                </div>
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

import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  BILLING_CYCLES,
  CATEGORY_KEYS,
  CURRENCIES,
  type BillingCycle,
  type Currency,
  type Subscription,
} from '../db';
import { appTranslations } from '../i18n';
import {
  getTodayDateString,
  isValidDateString,
  normalizeManageUrl,
} from '../utils';

export type SubscriptionFormData = Omit<Subscription, 'id' | 'createdAt'>;

export interface SubscriptionModalProps {
  isOpen: boolean;
  initialSubscription: Subscription | null;
  onClose: () => void;
  onSave: (data: SubscriptionFormData, existingId?: number) => Promise<void>;
}

interface FormErrors {
  name?: string;
  price?: string;
  nextBillingDate?: string;
  manageUrl?: string;
}

const QUICK_PRESETS = [
  { name: 'Netflix', category: 'entertainment', url: 'https://www.netflix.com/account' },
  { name: 'Spotify', category: 'music', url: 'https://www.spotify.com/account' },
  { name: 'iCloud+', category: 'cloud', url: 'https://www.icloud.com' },
  { name: 'YouTube', category: 'entertainment', url: 'https://www.youtube.com/paid_memberships' },
  { name: 'ChatGPT', category: 'software', url: 'https://chatgpt.com/#settings/Subscription' },
] as const;

export function SubscriptionModal({
  isOpen,
  initialSubscription,
  onClose,
  onSave,
}: SubscriptionModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [name, setName] = useState(initialSubscription?.name ?? '');
  const [price, setPrice] = useState(
    initialSubscription ? String(initialSubscription.price) : '',
  );
  const [currency, setCurrency] = useState<Currency>(
    initialSubscription?.currency ?? 'EUR',
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    initialSubscription?.billingCycle ?? 'monthly',
  );
  const [category, setCategory] = useState<string>(
    initialSubscription?.category ?? 'entertainment',
  );
  const [nextBillingDate, setNextBillingDate] = useState(
    () => initialSubscription?.nextBillingDate ?? getTodayDateString(),
  );
  const [active, setActive] = useState(initialSubscription?.active ?? true);
  const [manageUrl, setManageUrl] = useState(
    initialSubscription?.manageUrl ?? '',
  );
  const [notes, setNotes] = useState(initialSubscription?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const normalizedPrice = price.trim().replace(',', '.');
    const parsedPrice = Number(normalizedPrice);
    const nextErrors: FormErrors = {};

    if (!trimmedName) {
      nextErrors.name = appT.validationNameRequired;
    }
    if (
      !normalizedPrice ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0
    ) {
      nextErrors.price = appT.validationPriceInvalid;
    }
    if (!isValidDateString(nextBillingDate)) {
      nextErrors.nextBillingDate = appT.validationDateInvalid;
    }
    const normalizedUrl = manageUrl.trim()
      ? normalizeManageUrl(manageUrl)
      : undefined;
    if (manageUrl.trim() && !normalizedUrl) {
      nextErrors.manageUrl = appT.validationUrlInvalid;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      const trimmedNotes = notes.trim();
      await onSave(
        {
          name: trimmedName,
          price: Math.round(parsedPrice * 100) / 100,
          currency,
          billingCycle,
          category,
          nextBillingDate,
          active,
          manageUrl: normalizedUrl,
          notes: trimmedNotes || undefined,
        },
        initialSubscription?.id,
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const isEditing = initialSubscription !== null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-modal-title"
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
            id="subscription-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editModalTitle : appT.addModalTitle}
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
          {!isEditing ? (
            <div>
              <span className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {appT.quickPresetsLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setName(preset.name);
                      setCategory(preset.category);
                      setManageUrl(preset.url);
                      setErrors((prev) => ({
                        ...prev,
                        name: undefined,
                        manageUrl: undefined,
                      }));
                    }}
                    className="inline-flex h-7 items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    {preset.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setName(appT.presetGym);
                    setCategory('fitness');
                    setManageUrl('');
                    setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  className="inline-flex h-7 items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  {appT.presetGym}
                </button>
              </div>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="sub-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldName}
            </label>
            <input
              id="sub-name"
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
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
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
                htmlFor="sub-price"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldPrice}
              </label>
              <div className="flex gap-2">
                <input
                  id="sub-price"
                  type="text"
                  inputMode="decimal"
                  value={price}
                  onChange={(event) => {
                    setPrice(event.target.value);
                    if (errors.price) {
                      setErrors((prev) => ({ ...prev, price: undefined }));
                    }
                  }}
                  placeholder="9.99"
                  className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
                />
                <select
                  aria-label={appT.fieldCurrency}
                  value={currency}
                  onChange={(event) =>
                    setCurrency(event.target.value as Currency)
                  }
                  className="h-10 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-sm font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
              {errors.price ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.price}
                </p>
              ) : null}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {appT.fieldCycle}
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 sm:grid-cols-4 dark:border-zinc-700 dark:bg-zinc-950">
                {BILLING_CYCLES.map((cycle) => {
                  const selected = billingCycle === cycle;
                  const cycleLabel =
                    cycle === 'weekly'
                      ? appT.cycleWeekly
                      : cycle === 'monthly'
                        ? appT.cycleMonthly
                        : cycle === 'quarterly'
                          ? appT.cycleQuarterly
                          : appT.cycleYearly;
                  return (
                    <button
                      key={cycle}
                      type="button"
                      onClick={() => setBillingCycle(cycle)}
                      className={`h-8 rounded-md px-1 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      {cycleLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sub-category"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldCategory}
              </label>
              <select
                id="sub-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
              >
                {CATEGORY_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {appT.categories[key]}
                  </option>
                ))}
                {!CATEGORY_KEYS.includes(category as (typeof CATEGORY_KEYS)[number]) ? (
                  <option value={category}>{category}</option>
                ) : null}
              </select>
            </div>

            <div>
              <label
                htmlFor="sub-next-date"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldNextDate}
              </label>
              <input
                id="sub-next-date"
                type="date"
                value={nextBillingDate}
                onChange={(event) => {
                  setNextBillingDate(event.target.value);
                  if (errors.nextBillingDate) {
                    setErrors((prev) => ({
                      ...prev,
                      nextBillingDate: undefined,
                    }));
                  }
                }}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
              />
              {errors.nextBillingDate ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.nextBillingDate}
                </p>
              ) : null}
            </div>
          </div>

          {isEditing ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
              <input
                type="checkbox"
                checked={active}
                onChange={(event) => setActive(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-zinc-900 dark:border-zinc-600 dark:accent-zinc-100"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {appT.fieldActive}
                </span>
                <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                  {appT.fieldActiveHint}
                </span>
              </span>
            </label>
          ) : null}

          <div>
            <label
              htmlFor="sub-manage-url"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldManageUrl}
            </label>
            <input
              id="sub-manage-url"
              type="url"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              value={manageUrl}
              onChange={(event) => {
                setManageUrl(event.target.value);
                if (errors.manageUrl) {
                  setErrors((prev) => ({ ...prev, manageUrl: undefined }));
                }
              }}
              placeholder={appT.fieldManageUrlPlaceholder}
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
            />
            {errors.manageUrl ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.manageUrl}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="sub-notes"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldNotes}
            </label>
            <textarea
              id="sub-notes"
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

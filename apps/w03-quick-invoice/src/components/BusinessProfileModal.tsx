import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Building2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  CURRENCIES,
  VAT_RATE_PRESETS,
  type BusinessProfile,
  type Currency,
} from '../db';
import { appTranslations } from '../i18n';
import { parseDecimalInput } from '../utils/invoice';

export type BusinessProfileFormData = Omit<BusinessProfile, 'id' | 'updatedAt'>;

export interface BusinessProfileModalProps {
  initialProfile: BusinessProfile | null;
  onClose: () => void;
  onSave: (data: BusinessProfileFormData) => Promise<void>;
}

interface FormErrors {
  companyName?: string;
  address?: string;
  defaultVatRate?: string;
}

export function BusinessProfileModal({
  initialProfile,
  onClose,
  onSave,
}: BusinessProfileModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [companyName, setCompanyName] = useState(
    initialProfile?.companyName ?? '',
  );
  const [address, setAddress] = useState(initialProfile?.address ?? '');
  const [taxId, setTaxId] = useState(initialProfile?.taxId ?? '');
  const [email, setEmail] = useState(initialProfile?.email ?? '');
  const [phone, setPhone] = useState(initialProfile?.phone ?? '');
  const [bankDetails, setBankDetails] = useState(
    initialProfile?.bankDetails ?? '',
  );
  const [defaultCurrency, setDefaultCurrency] = useState<Currency>(
    initialProfile?.defaultCurrency ?? 'EUR',
  );
  const [defaultVatRate, setDefaultVatRate] = useState(
    initialProfile !== null ? String(initialProfile.defaultVatRate) : '0',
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

    const trimmedName = companyName.trim();
    const trimmedAddress = address.trim();
    const parsedVat = parseDecimalInput(defaultVatRate);

    if (!trimmedName) {
      nextErrors.companyName = appT.validationCompanyName;
    }
    if (!trimmedAddress) {
      nextErrors.address = appT.validationAddress;
    }
    if (!Number.isFinite(parsedVat) || parsedVat < 0 || parsedVat > 100) {
      nextErrors.defaultVatRate = appT.validationVat;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        companyName: trimmedName,
        address: trimmedAddress,
        taxId: taxId.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        bankDetails: bankDetails.trim() || undefined,
        defaultCurrency,
        defaultVatRate: parsedVat,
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
      aria-labelledby="profile-modal-title"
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
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="profile-modal-title"
                className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
              >
                {appT.profileModalTitle}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {appT.profileModalHint}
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
              htmlFor="profile-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldCompanyName}
            </label>
            <input
              id="profile-name"
              type="text"
              value={companyName}
              onChange={(event) => {
                setCompanyName(event.target.value);
                if (errors.companyName) {
                  setErrors((prev) => ({ ...prev, companyName: undefined }));
                }
              }}
              placeholder={appT.fieldCompanyNamePlaceholder}
              autoFocus
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            {errors.companyName ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.companyName}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="profile-address"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldAddress}
            </label>
            <textarea
              id="profile-address"
              rows={2}
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
                if (errors.address) {
                  setErrors((prev) => ({ ...prev, address: undefined }));
                }
              }}
              placeholder={appT.fieldAddressPlaceholder}
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            {errors.address ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.address}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-tax-id"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldTaxId}
              </label>
              <input
                id="profile-tax-id"
                type="text"
                value={taxId}
                onChange={(event) => setTaxId(event.target.value)}
                placeholder={appT.fieldTaxIdPlaceholder}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldPhone}
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder={appT.fieldPhonePlaceholder}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldEmail}
            </label>
            <input
              id="profile-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={appT.fieldEmailPlaceholder}
              className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>

          <div>
            <label
              htmlFor="profile-bank"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldBankDetails}
            </label>
            <textarea
              id="profile-bank"
              rows={2}
              value={bankDetails}
              onChange={(event) => setBankDetails(event.target.value)}
              placeholder={appT.fieldBankDetailsPlaceholder}
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-currency"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldDefaultCurrency}
              </label>
              <select
                id="profile-currency"
                value={defaultCurrency}
                onChange={(event) =>
                  setDefaultCurrency(event.target.value as Currency)
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-vat"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldDefaultVat}
              </label>
              <input
                id="profile-vat"
                type="text"
                inputMode="decimal"
                value={defaultVatRate}
                onChange={(event) => {
                  setDefaultVatRate(event.target.value);
                  if (errors.defaultVatRate) {
                    setErrors((prev) => ({
                      ...prev,
                      defaultVatRate: undefined,
                    }));
                  }
                }}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {VAT_RATE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setDefaultVatRate(String(preset));
                      setErrors((prev) => ({
                        ...prev,
                        defaultVatRate: undefined,
                      }));
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      defaultVatRate.trim() === String(preset)
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
              {errors.defaultVatRate ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.defaultVatRate}
                </p>
              ) : null}
            </div>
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

import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  CURRENCIES,
  INVOICE_STATUSES,
  VAT_RATE_PRESETS,
  type BusinessProfile,
  type Currency,
  type Invoice,
  type InvoiceItem,
  type InvoiceStatus,
} from '../db';
import { appTranslations } from '../i18n';
import {
  addDaysToDateString,
  computeInvoiceTotals,
  computeLineTotal,
  createItemId,
  formatCurrency,
  getTodayDateString,
  isValidDateString,
  parseDecimalInput,
  roundMoney,
} from '../utils/invoice';

export type InvoiceFormData = Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>;

interface ItemDraft {
  id: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

interface FormErrors {
  invoiceNumber?: string;
  clientName?: string;
  issueDate?: string;
  dueDate?: string;
  vatRate?: string;
  items?: string;
}

export interface InvoiceEditorModalProps {
  initialInvoice: Invoice | null;
  suggestedNumber: string;
  profile: BusinessProfile | null;
  onClose: () => void;
  onSave: (data: InvoiceFormData, existingId?: number) => Promise<void>;
}

function makeEmptyDraft(): ItemDraft {
  return { id: createItemId(), description: '', quantity: '1', unitPrice: '' };
}

export function InvoiceEditorModal({
  initialInvoice,
  suggestedNumber,
  profile,
  onClose,
  onSave,
}: InvoiceEditorModalProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = initialInvoice !== null;

  const [invoiceNumber, setInvoiceNumber] = useState(
    initialInvoice?.invoiceNumber ?? suggestedNumber,
  );
  const [status, setStatus] = useState<InvoiceStatus>(
    initialInvoice?.status ?? 'draft',
  );
  const [issueDate, setIssueDate] = useState(
    () => initialInvoice?.issueDate ?? getTodayDateString(),
  );
  const [dueDate, setDueDate] = useState(
    () =>
      initialInvoice?.dueDate ?? addDaysToDateString(getTodayDateString(), 14),
  );
  const [currency, setCurrency] = useState<Currency>(
    initialInvoice?.currency ?? profile?.defaultCurrency ?? 'EUR',
  );
  const [vatRate, setVatRate] = useState(
    initialInvoice !== null
      ? String(initialInvoice.vatRate)
      : String(profile?.defaultVatRate ?? 0),
  );

  const [clientName, setClientName] = useState(
    initialInvoice?.clientName ?? '',
  );
  const [clientAddress, setClientAddress] = useState(
    initialInvoice?.clientAddress ?? '',
  );
  const [clientTaxId, setClientTaxId] = useState(
    initialInvoice?.clientTaxId ?? '',
  );
  const [clientEmail, setClientEmail] = useState(
    initialInvoice?.clientEmail ?? '',
  );

  const [itemDrafts, setItemDrafts] = useState<ItemDraft[]>(() => {
    if (initialInvoice && initialInvoice.items.length > 0) {
      return initialInvoice.items.map((item) => ({
        id: item.id,
        description: item.description,
        quantity: String(item.quantity),
        unitPrice: String(item.unitPrice),
      }));
    }
    return [makeEmptyDraft()];
  });

  const [notes, setNotes] = useState(initialInvoice?.notes ?? '');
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

  const parsedVat = parseDecimalInput(vatRate);
  const previewVat =
    Number.isFinite(parsedVat) && parsedVat >= 0 && parsedVat <= 100
      ? parsedVat
      : 0;

  const previewItems = itemDrafts.map((draft) => {
    const qty = parseDecimalInput(draft.quantity);
    const price = parseDecimalInput(draft.unitPrice);
    return {
      quantity: Number.isFinite(qty) && qty > 0 ? qty : 0,
      unitPrice: Number.isFinite(price) && price >= 0 ? price : 0,
    };
  });

  const totals = computeInvoiceTotals(previewItems, previewVat);

  const updateDraft = (id: string, patch: Partial<ItemDraft>) => {
    setItemDrafts((prev) =>
      prev.map((draft) => (draft.id === id ? { ...draft, ...patch } : draft)),
    );
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: undefined }));
    }
  };

  const removeDraft = (id: string) => {
    setItemDrafts((prev) =>
      prev.length <= 1 ? prev : prev.filter((draft) => draft.id !== id),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const trimmedNumber = invoiceNumber.trim();
    const trimmedClient = clientName.trim();

    if (!trimmedNumber) {
      nextErrors.invoiceNumber = appT.validationInvoiceNumber;
    }
    if (!trimmedClient) {
      nextErrors.clientName = appT.validationClientName;
    }
    if (!isValidDateString(issueDate)) {
      nextErrors.issueDate = appT.validationIssueDate;
    }
    if (!isValidDateString(dueDate)) {
      nextErrors.dueDate = appT.validationDueDate;
    } else if (isValidDateString(issueDate) && dueDate < issueDate) {
      nextErrors.dueDate = appT.validationDueBeforeIssue;
    }
    if (!Number.isFinite(parsedVat) || parsedVat < 0 || parsedVat > 100) {
      nextErrors.vatRate = appT.validationVat;
    }

    const validatedItems: InvoiceItem[] = [];
    let itemInvalid = false;

    for (const draft of itemDrafts) {
      const desc = draft.description.trim();
      const qty = parseDecimalInput(draft.quantity);
      const price = parseDecimalInput(draft.unitPrice);

      const isBlankRow =
        !desc && !draft.unitPrice.trim() && itemDrafts.length > 1;
      if (isBlankRow) {
        continue;
      }

      if (
        !desc ||
        !Number.isFinite(qty) ||
        qty <= 0 ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        itemInvalid = true;
        break;
      }

      validatedItems.push({
        id: draft.id,
        description: desc,
        quantity: qty,
        unitPrice: roundMoney(price),
      });
    }

    if (itemInvalid) {
      nextErrors.items = appT.validationItemFields;
    } else if (validatedItems.length === 0) {
      nextErrors.items = appT.validationItemsRequired;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          invoiceNumber: trimmedNumber,
          status,
          issueDate,
          dueDate,
          currency,
          clientName: trimmedClient,
          clientAddress: clientAddress.trim() || undefined,
          clientTaxId: clientTaxId.trim() || undefined,
          clientEmail: clientEmail.trim() || undefined,
          items: validatedItems,
          vatRate: parsedVat,
          notes: notes.trim() || undefined,
        },
        initialInvoice?.id,
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusLabel = (s: InvoiceStatus) => {
    if (s === 'paid') return appT.statusPaid;
    if (s === 'sent') return appT.statusSent;
    return appT.statusDraft;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-editor-title"
      onClick={() => {
        if (!isSaving) {
          onClose();
        }
      }}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="invoice-editor-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editInvoiceTitle : appT.createInvoiceTitle}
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-6" noValidate>
          {/* Invoice Metadata */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="inv-number"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldInvoiceNumber}
              </label>
              <input
                id="inv-number"
                type="text"
                value={invoiceNumber}
                onChange={(event) => {
                  setInvoiceNumber(event.target.value);
                  if (errors.invoiceNumber) {
                    setErrors((prev) => ({
                      ...prev,
                      invoiceNumber: undefined,
                    }));
                  }
                }}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.invoiceNumber ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.invoiceNumber}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="inv-status"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldStatus}
              </label>
              <select
                id="inv-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as InvoiceStatus)
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {INVOICE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {getStatusLabel(s)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="inv-issue-date"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldIssueDate}
              </label>
              <input
                id="inv-issue-date"
                type="date"
                value={issueDate}
                onChange={(event) => {
                  setIssueDate(event.target.value);
                  if (errors.issueDate) {
                    setErrors((prev) => ({ ...prev, issueDate: undefined }));
                  }
                }}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.issueDate ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.issueDate}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="inv-due-date"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldDueDate}
              </label>
              <input
                id="inv-due-date"
                type="date"
                value={dueDate}
                onChange={(event) => {
                  setDueDate(event.target.value);
                  if (errors.dueDate) {
                    setErrors((prev) => ({ ...prev, dueDate: undefined }));
                  }
                }}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.dueDate ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.dueDate}
                </p>
              ) : null}
            </div>
          </div>

          {/* Client Section */}
          <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {appT.sectionClient}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="inv-client-name"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {appT.fieldClientName}
                </label>
                <input
                  id="inv-client-name"
                  type="text"
                  value={clientName}
                  onChange={(event) => {
                    setClientName(event.target.value);
                    if (errors.clientName) {
                      setErrors((prev) => ({ ...prev, clientName: undefined }));
                    }
                  }}
                  placeholder={appT.fieldClientNamePlaceholder}
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                {errors.clientName ? (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.clientName}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="inv-client-email"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {appT.fieldClientEmail}
                </label>
                <input
                  id="inv-client-email"
                  type="email"
                  value={clientEmail}
                  onChange={(event) => setClientEmail(event.target.value)}
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label
                  htmlFor="inv-client-address"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {appT.fieldClientAddress}
                </label>
                <input
                  id="inv-client-address"
                  type="text"
                  value={clientAddress}
                  onChange={(event) => setClientAddress(event.target.value)}
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label
                  htmlFor="inv-client-tax"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {appT.fieldClientTaxId}
                </label>
                <input
                  id="inv-client-tax"
                  type="text"
                  value={clientTaxId}
                  onChange={(event) => setClientTaxId(event.target.value)}
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.sectionItems}
              </h3>

              <div className="flex items-center gap-2">
                <select
                  aria-label={appT.fieldCurrency}
                  value={currency}
                  onChange={(event) =>
                    setCurrency(event.target.value as Currency)
                  }
                  className="h-8 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              {itemDrafts.map((draft, index) => {
                const rowTotal = computeLineTotal(previewItems[index]!);
                return (
                  <div
                    key={draft.id}
                    className="grid grid-cols-12 items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/50"
                  >
                    <div className="col-span-12 sm:col-span-6">
                      <input
                        type="text"
                        aria-label={appT.itemDescription}
                        value={draft.description}
                        onChange={(event) =>
                          updateDraft(draft.id, {
                            description: event.target.value,
                          })
                        }
                        placeholder={appT.itemDescriptionPlaceholder}
                        className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="col-span-4 sm:col-span-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={appT.itemQty}
                        value={draft.quantity}
                        onChange={(event) =>
                          updateDraft(draft.id, {
                            quantity: event.target.value,
                          })
                        }
                        placeholder={appT.itemQty}
                        className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-right text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="col-span-4 sm:col-span-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={appT.itemUnitPrice}
                        value={draft.unitPrice}
                        onChange={(event) =>
                          updateDraft(draft.id, {
                            unitPrice: event.target.value,
                          })
                        }
                        placeholder="0.00"
                        className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-right text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="col-span-3 flex items-center justify-end sm:col-span-1">
                      <span className="truncate text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                        {formatCurrency(rowTotal, currency, language)}
                      </span>
                    </div>

                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeDraft(draft.id)}
                        disabled={itemDrafts.length <= 1}
                        aria-label={appT.removeItem}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {errors.items ? (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {errors.items}
              </p>
            ) : null}

            <button
              type="button"
              onClick={() =>
                setItemDrafts((prev) => [...prev, makeEmptyDraft()])
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {appT.addItem}
            </button>
          </div>

          {/* VAT + Live Totals */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="inv-vat"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldVatRate}
              </label>
              <input
                id="inv-vat"
                type="text"
                inputMode="decimal"
                value={vatRate}
                onChange={(event) => {
                  setVatRate(event.target.value);
                  if (errors.vatRate) {
                    setErrors((prev) => ({ ...prev, vatRate: undefined }));
                  }
                }}
                className="h-9 w-28 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {VAT_RATE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setVatRate(String(preset));
                      setErrors((prev) => ({ ...prev, vatRate: undefined }));
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer ${
                      vatRate.trim() === String(preset)
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
              {errors.vatRate ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.vatRate}
                </p>
              ) : null}
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
                <span>{appT.subtotalHeading}</span>
                <span>{formatCurrency(totals.subtotal, currency, language)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
                <span>
                  {appT.vatHeading} ({previewVat}%)
                </span>
                <span>
                  {formatCurrency(totals.vatAmount, currency, language)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-zinc-200 pt-2 text-base font-bold text-zinc-900 dark:border-zinc-800 dark:text-zinc-100">
                <span>{appT.totalHeading}</span>
                <span>{formatCurrency(totals.total, currency, language)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="inv-notes"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldNotes}
            </label>
            <textarea
              id="inv-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={appT.fieldNotesPlaceholder}
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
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

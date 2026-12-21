import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Printer, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { BusinessProfile, Invoice } from '../db';
import { appTranslations } from '../i18n';
import {
  computeInvoiceTotals,
  computeLineTotal,
  formatCurrency,
  formatDisplayDate,
} from '../utils/invoice';

export interface InvoicePreviewModalProps {
  invoice: Invoice | null;
  profile: BusinessProfile | null;
  onClose: () => void;
}

export function InvoicePreviewModal({
  invoice,
  profile,
  onClose,
}: InvoicePreviewModalProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  useEffect(() => {
    if (!invoice) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [invoice, onClose]);

  if (!invoice) {
    return null;
  }

  const totals = computeInvoiceTotals(invoice.items, invoice.vatRate);

  const handlePrint = () => {
    const previousTitle = document.title;
    document.title = `${invoice.invoiceNumber} - ${invoice.clientName}`;
    window.print();
    window.setTimeout(() => {
      document.title = previousTitle;
    }, 300);
  };

  return createPortal(
    <div
      className="invoice-print-portal fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-preview-title"
      onClick={onClose}
    >
      <div
        className="invoice-print-shell flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Toolbar (hidden during print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900 sm:px-6">
          <div className="min-w-0">
            <h2
              id="invoice-preview-title"
              className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {appT.printPreviewTitle} · {invoice.invoiceNumber}
            </h2>
            <p className="hidden text-xs text-zinc-500 dark:text-zinc-400 sm:block">
              {appT.printLanguageNote}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:text-sm cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{appT.printSavePdf}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          {/* Always white / high-contrast dark text regardless of app dark mode */}
          <article className="invoice-paper mx-auto w-full max-w-[210mm] rounded-xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-sm sm:p-10">
            {/* Header */}
            <header className="flex flex-col justify-between gap-6 border-b border-zinc-200 pb-6 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                  {appT.fromHeading}
                </p>
                {profile ? (
                  <>
                    <h1 className="mt-1 text-xl font-bold tracking-tight text-zinc-950">
                      {profile.companyName}
                    </h1>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-zinc-600">
                      {profile.address}
                    </p>
                    <div className="mt-2 space-y-0.5 text-xs text-zinc-600">
                      {profile.taxId ? (
                        <p>
                          <span className="font-medium text-zinc-800">
                            {appT.taxIdPrefix}:
                          </span>{' '}
                          {profile.taxId}
                        </p>
                      ) : null}
                      {profile.email ? <p>{profile.email}</p> : null}
                      {profile.phone ? <p>{profile.phone}</p> : null}
                    </div>
                  </>
                ) : (
                  <p className="mt-1 text-sm italic text-zinc-400">
                    {appT.senderNotSet}
                  </p>
                )}
              </div>

              <div className="sm:text-right">
                <h2 className="text-3xl font-black tracking-tight text-zinc-950">
                  {appT.invoiceHeading}
                </h2>
                <p className="mt-1 font-mono text-sm font-semibold text-zinc-700">
                  {invoice.invoiceNumber}
                </p>
                <dl className="mt-3 space-y-1 text-xs text-zinc-600">
                  <div className="flex justify-between gap-4 sm:justify-end">
                    <dt className="font-medium text-zinc-500">
                      {appT.issueLabel}:
                    </dt>
                    <dd className="font-medium text-zinc-900">
                      {formatDisplayDate(invoice.issueDate, language)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 sm:justify-end">
                    <dt className="font-medium text-zinc-500">
                      {appT.dueLabel}:
                    </dt>
                    <dd className="font-medium text-zinc-900">
                      {formatDisplayDate(invoice.dueDate, language)}
                    </dd>
                  </div>
                </dl>
              </div>
            </header>

            {/* Bill To */}
            <section className="mt-6">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                {appT.billToHeading}
              </p>
              <p className="mt-1 text-base font-semibold text-zinc-950">
                {invoice.clientName}
              </p>
              {invoice.clientAddress ? (
                <p className="mt-0.5 whitespace-pre-line text-sm text-zinc-600">
                  {invoice.clientAddress}
                </p>
              ) : null}
              <div className="mt-1 space-y-0.5 text-xs text-zinc-600">
                {invoice.clientTaxId ? (
                  <p>
                    <span className="font-medium text-zinc-800">
                      {appT.taxIdPrefix}:
                    </span>{' '}
                    {invoice.clientTaxId}
                  </p>
                ) : null}
                {invoice.clientEmail ? <p>{invoice.clientEmail}</p> : null}
              </div>
            </section>

            {/* Items Table */}
            <section className="mt-8 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-y border-zinc-300 bg-zinc-50 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    <th className="py-2.5 pr-4 pl-2">{appT.itemDescription}</th>
                    <th className="w-20 px-2 py-2.5 text-right">
                      {appT.itemQty}
                    </th>
                    <th className="w-32 px-2 py-2.5 text-right">
                      {appT.itemUnitPrice}
                    </th>
                    <th className="w-32 py-2.5 pr-2 pl-2 text-right">
                      {appT.itemTotal}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4 pl-2 text-zinc-900">
                        {item.description}
                      </td>
                      <td className="px-2 py-3 text-right tabular-nums text-zinc-700">
                        {item.quantity}
                      </td>
                      <td className="px-2 py-3 text-right tabular-nums text-zinc-700">
                        {formatCurrency(
                          item.unitPrice,
                          invoice.currency,
                          language,
                        )}
                      </td>
                      <td className="py-3 pr-2 pl-2 text-right font-medium tabular-nums text-zinc-950">
                        {formatCurrency(
                          computeLineTotal(item),
                          invoice.currency,
                          language,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Totals */}
            <section className="mt-6 flex justify-end">
              <div className="w-full max-w-xs space-y-2 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>{appT.subtotalHeading}</span>
                  <span className="tabular-nums">
                    {formatCurrency(
                      totals.subtotal,
                      invoice.currency,
                      language,
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>
                    {appT.vatHeading} ({invoice.vatRate}%)
                  </span>
                  <span className="tabular-nums">
                    {formatCurrency(
                      totals.vatAmount,
                      invoice.currency,
                      language,
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t-2 border-zinc-900 pt-2.5 text-base font-bold text-zinc-950">
                  <span>{appT.totalHeading}</span>
                  <span className="tabular-nums">
                    {formatCurrency(totals.total, invoice.currency, language)}
                  </span>
                </div>
              </div>
            </section>

            {/* Bank Details & Notes */}
            {profile?.bankDetails || invoice.notes ? (
              <footer className="mt-10 grid grid-cols-1 gap-6 border-t border-zinc-200 pt-6 sm:grid-cols-2">
                {profile?.bankDetails ? (
                  <div>
                    <h3 className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                      {appT.bankDetailsHeading}
                    </h3>
                    <p className="mt-1 whitespace-pre-line font-mono text-xs leading-relaxed text-zinc-700">
                      {profile.bankDetails}
                    </p>
                  </div>
                ) : null}

                {invoice.notes ? (
                  <div>
                    <h3 className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                      {appT.notesHeading}
                    </h3>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-zinc-700">
                      {invoice.notes}
                    </p>
                  </div>
                ) : null}
              </footer>
            ) : null}
          </article>
        </div>
      </div>
    </div>,
    document.body,
  );
}

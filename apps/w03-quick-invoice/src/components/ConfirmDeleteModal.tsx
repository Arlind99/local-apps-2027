import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Invoice } from '../db';
import { appTranslations } from '../i18n';

export interface ConfirmDeleteModalProps {
  invoice: Invoice | null;
  onCancel: () => void;
  onConfirm: (invoice: Invoice) => Promise<void>;
}

export function ConfirmDeleteModal({
  invoice,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  useEffect(() => {
    if (!invoice) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [invoice, onCancel]);

  if (!invoice) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-invoice-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2
              id="delete-invoice-title"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {appT.deleteInvoiceTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.close}
            className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {appT.deleteInvoiceDescription.replace(
            '{number}',
            invoice.invoiceNumber,
          )}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(invoice)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-4 text-sm font-medium text-white transition-colors hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t.delete}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

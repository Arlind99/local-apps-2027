import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import {
  BusinessProfileModal,
  type BusinessProfileFormData,
} from './components/BusinessProfileModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import {
  InvoiceEditorModal,
  type InvoiceFormData,
} from './components/InvoiceEditorModal';
import { InvoicePreviewModal } from './components/InvoicePreviewModal';
import {
  APP_ID,
  BUSINESS_PROFILE_ID,
  db,
  type Invoice,
  type InvoiceStatus,
} from './db';
import { appTranslations } from './i18n';
import {
  addDaysToDateString,
  computeCurrencySummary,
  computeInvoiceTotals,
  createItemId,
  formatCurrency,
  formatDisplayDate,
  getTodayDateString,
  suggestNextInvoiceNumber,
} from './utils/invoice';

type StatusFilter = 'all' | InvoiceStatus;

const STATUS_BADGE_STYLES: Record<InvoiceStatus, string> = {
  draft: 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700',
  sent: 'bg-sky-100 text-sky-800 hover:bg-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:hover:bg-sky-900/70',
  paid: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:hover:bg-emerald-900/70',
};

const NEXT_STATUS: Record<InvoiceStatus, InvoiceStatus> = {
  draft: 'sent',
  sent: 'paid',
  paid: 'draft',
};

function QuickInvoiceContent() {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const profileRaw = useLiveQuery(
    () => db.businessProfiles.get(BUSINESS_PROFILE_ID),
    [],
  );
  const invoicesRaw = useLiveQuery(() => db.invoices.toArray(), []);

  const profile = profileRaw ?? null;
  const allInvoices = useMemo(() => {
    const list = invoicesRaw ?? [];
    return [...list].sort(
      (a, b) =>
        b.issueDate.localeCompare(a.issueDate) ||
        b.createdAt.localeCompare(a.createdAt),
    );
  }, [invoicesRaw]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null);

  const summary = useMemo(
    () => computeCurrencySummary(allInvoices),
    [allInvoices],
  );

  const suggestedNumber = useMemo(
    () => suggestNextInvoiceNumber(allInvoices),
    [allInvoices],
  );

  const filteredInvoices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allInvoices.filter((invoice) => {
      if (statusFilter !== 'all' && invoice.status !== statusFilter) {
        return false;
      }

      if (query) {
        const matchesNumber = invoice.invoiceNumber
          .toLowerCase()
          .includes(query);
        const matchesClient = invoice.clientName.toLowerCase().includes(query);
        if (!matchesNumber && !matchesClient) {
          return false;
        }
      }

      return true;
    });
  }, [allInvoices, searchQuery, statusFilter]);

  const hasFilters = searchQuery.trim() !== '' || statusFilter !== 'all';

  const getStatusLabel = (status: InvoiceStatus) => {
    if (status === 'paid') return appT.statusPaid;
    if (status === 'sent') return appT.statusSent;
    return appT.statusDraft;
  };

  const handleSaveProfile = async (data: BusinessProfileFormData) => {
    try {
      await db.businessProfiles.put({
        id: BUSINESS_PROFILE_ID,
        ...data,
        updatedAt: new Date().toISOString(),
      });
      toast.success(appT.toastProfileSaved);
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleSaveInvoice = async (
    data: InvoiceFormData,
    existingId?: number,
  ) => {
    const now = new Date().toISOString();
    try {
      if (existingId !== undefined) {
        await db.invoices.update(existingId, {
          invoiceNumber: data.invoiceNumber,
          status: data.status,
          issueDate: data.issueDate,
          dueDate: data.dueDate,
          currency: data.currency,
          clientName: data.clientName,
          clientAddress: data.clientAddress,
          clientTaxId: data.clientTaxId,
          clientEmail: data.clientEmail,
          items: data.items,
          vatRate: data.vatRate,
          notes: data.notes,
          updatedAt: now,
        });
        toast.success(
          appT.toastInvoiceUpdated.replace('{number}', data.invoiceNumber),
        );
      } else {
        await db.invoices.add({
          ...data,
          createdAt: now,
          updatedAt: now,
        });
        toast.success(
          appT.toastInvoiceCreated.replace('{number}', data.invoiceNumber),
        );
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleCycleStatus = async (invoice: Invoice) => {
    if (invoice.id === undefined) return;
    const nextStatus = NEXT_STATUS[invoice.status];
    try {
      await db.invoices.update(invoice.id, {
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      });
      toast.success(
        appT.toastStatusChanged.replace('{status}', getStatusLabel(nextStatus)),
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleDuplicate = async (invoice: Invoice) => {
    const now = new Date().toISOString();
    const today = getTodayDateString();
    const nextNumber = suggestNextInvoiceNumber(allInvoices);

    try {
      await db.invoices.add({
        invoiceNumber: nextNumber,
        status: 'draft',
        issueDate: today,
        dueDate: addDaysToDateString(today, 14),
        currency: invoice.currency,
        clientName: invoice.clientName,
        clientAddress: invoice.clientAddress,
        clientTaxId: invoice.clientTaxId,
        clientEmail: invoice.clientEmail,
        items: invoice.items.map((item) => ({
          ...item,
          id: createItemId(),
        })),
        vatRate: invoice.vatRate,
        notes: invoice.notes,
        createdAt: now,
        updatedAt: now,
      });
      toast.success(
        appT.toastInvoiceDuplicated.replace('{number}', nextNumber),
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleDeleteConfirm = async (invoice: Invoice) => {
    if (invoice.id === undefined) return;
    try {
      await db.invoices.delete(invoice.id);
      setDeletingInvoice(null);
      if (previewInvoice?.id === invoice.id) {
        setPreviewInvoice(null);
      }
      toast.success(appT.toastInvoiceDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const invoicesCountLabel =
    allInvoices.length === 1
      ? appT.invoicesCountSingle
      : appT.invoicesCountPlural.replace('{count}', String(allInvoices.length));

  const statusFilters: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: appT.statusAll },
    { id: 'draft', label: appT.statusDraft },
    { id: 'sent', label: appT.statusSent },
    { id: 'paid', label: appT.statusPaid },
  ];

  const renderAmountGroup = (
    field: 'totalInvoiced' | 'paid' | 'pending',
    emptyCurrency: 'EUR' | 'USD' | 'GBP',
  ) => {
    if (summary.length === 0) {
      return (
        <p className="text-2xl font-bold tracking-tight text-zinc-400 dark:text-zinc-600">
          {formatCurrency(0, emptyCurrency, language)}
        </p>
      );
    }

    return summary.map((group) => (
      <div
        key={group.currency}
        className="flex items-baseline justify-between gap-2"
      >
        <p
          className={`font-bold tracking-tight ${
            summary.length === 1 ? 'text-2xl' : 'text-lg'
          }`}
        >
          {formatCurrency(group[field], group.currency, language)}
        </p>
        {summary.length > 1 ? (
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {group.currency}
          </span>
        ) : null}
      </div>
    ));
  };

  const defaultSummaryCurrency = profile?.defaultCurrency ?? 'EUR';

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-6">
        {/* Missing Company Profile Banner */}
        {!profile ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Building2
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200 sm:text-sm">
                {appT.profileMissingBanner}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(true)}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-amber-600 px-3 text-xs font-medium text-white transition-colors hover:bg-amber-700 dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400 cursor-pointer"
            >
              {appT.setupProfileCta}
            </button>
          </div>
        ) : null}

        {/* 3 Summary Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryTotal}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 space-y-1">
              {renderAmountGroup('totalInvoiced', defaultSummaryCurrency)}
            </div>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              {invoicesCountLabel}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryPaid}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 space-y-1">
              {renderAmountGroup('paid', defaultSummaryCurrency)}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.summaryPending}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 space-y-1">
              {renderAmountGroup('pending', defaultSummaryCurrency)}
            </div>
          </div>
        </section>

        {/* Controls Bar */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={appT.searchPlaceholder}
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 sm:flex-none cursor-pointer"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <span>{appT.companyProfile}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingInvoice(null);
                  setIsEditorOpen(true);
                }}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:flex-none cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.newInvoice}</span>
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {statusFilters.map((filter) => {
              const selected = statusFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setStatusFilter(filter.id)}
                  className={`inline-flex h-8 items-center rounded-full px-3 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Invoices List */}
        <section>
          {allInvoices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold">
                {appT.emptyTitle}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                {appT.emptyDescription}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingInvoice(null);
                  setIsEditorOpen(true);
                }}
                className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.emptyAddCta}</span>
              </button>
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-base font-semibold">
                {appT.noMatchesTitle}
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {appT.noMatchesDescription}
              </p>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                  className="mt-4 inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {appT.resetFilters}
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredInvoices.map((invoice) => {
                const { total } = computeInvoiceTotals(
                  invoice.items,
                  invoice.vatRate,
                );
                const itemsLabel =
                  invoice.items.length === 1
                    ? appT.itemsCountSingle
                    : appT.itemsCountPlural.replace(
                        '{count}',
                        String(invoice.items.length),
                      );

                return (
                  <li
                    key={invoice.id}
                    className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition-colors dark:border-zinc-800 dark:bg-zinc-900 sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                            {invoice.invoiceNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCycleStatus(invoice)}
                            title={appT.changeStatusTitle}
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer ${STATUS_BADGE_STYLES[invoice.status]}`}
                          >
                            {getStatusLabel(invoice.status)}
                          </button>
                        </div>

                        <p className="mt-1 truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                          {invoice.clientName}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {appT.issueLabel}:{' '}
                            {formatDisplayDate(invoice.issueDate, language)}
                          </span>
                          <span>
                            {appT.dueLabel}:{' '}
                            {formatDisplayDate(invoice.dueDate, language)}
                          </span>
                          <span>{itemsLabel}</span>
                          {invoice.vatRate > 0 ? (
                            <span>
                              {appT.vatHeading} {invoice.vatRate}%
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-end sm:gap-1">
                        <p className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                          {formatCurrency(total, invoice.currency, language)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => setPreviewInvoice(invoice)}
                        title={appT.previewPrintTitle}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{appT.previewPrintTitle}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingInvoice(invoice);
                            setIsEditorOpen(true);
                          }}
                          aria-label={`${t.edit}: ${invoice.invoiceNumber}`}
                          title={t.edit}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">{t.edit}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDuplicate(invoice)}
                          aria-label={`${appT.duplicate}: ${invoice.invoiceNumber}`}
                          title={appT.duplicate}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">
                            {appT.duplicate}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingInvoice(invoice)}
                          aria-label={`${t.delete}: ${invoice.invoiceNumber}`}
                          title={t.delete}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {isProfileModalOpen ? (
        <BusinessProfileModal
          key={profile?.updatedAt ?? 'new-profile'}
          initialProfile={profile}
          onClose={() => setIsProfileModalOpen(false)}
          onSave={handleSaveProfile}
        />
      ) : null}

      {isEditorOpen ? (
        <InvoiceEditorModal
          key={editingInvoice?.id ?? `new-${suggestedNumber}`}
          initialInvoice={editingInvoice}
          suggestedNumber={suggestedNumber}
          profile={profile}
          onClose={() => setIsEditorOpen(false)}
          onSave={handleSaveInvoice}
        />
      ) : null}

      <InvoicePreviewModal
        invoice={previewInvoice}
        profile={profile}
        onClose={() => setPreviewInvoice(null)}
      />

      <ConfirmDeleteModal
        invoice={deletingInvoice}
        onCancel={() => setDeletingInvoice(null)}
        onConfirm={handleDeleteConfirm}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <QuickInvoiceContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}

import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  NO_PROJECT_ID,
  type Currency,
  type Project,
  type TimeEntry,
} from '../db';
import { appTranslations } from '../i18n';
import {
  calculateAmount,
  combineLocalDateAndTime,
  formatCurrency,
  formatDurationShort,
  formatTimeHHMM,
  getTodayKey,
  parseDecimalInput,
  roundMoney,
} from '../utils/time';

export interface EntryPayload {
  id?: number;
  projectId: number;
  description: string;
  startTime: string;
  endTime: string;
  durationSeconds: number;
  billable: boolean;
  hourlyRateSnapshot: number;
  date: string;
}

export interface EntryModalProps {
  entry: TimeEntry | null;
  projects: Project[];
  currency: Currency;
  onClose: () => void;
  onSave: (payload: EntryPayload) => Promise<void>;
}

interface FormErrors {
  date?: string;
  timeRange?: string;
  rate?: string;
}

function getDefaultTimes(): { start: string; end: string } {
  const now = new Date();
  const endH = String(now.getHours()).padStart(2, '0');
  const endM = String(now.getMinutes()).padStart(2, '0');
  const startDate = new Date(now.getTime() - 60 * 60 * 1000);
  const startH = String(startDate.getHours()).padStart(2, '0');
  const startM = String(startDate.getMinutes()).padStart(2, '0');
  if (startDate.getDate() !== now.getDate()) {
    return { start: '00:00', end: `${endH}:${endM}` };
  }
  return { start: `${startH}:${startM}`, end: `${endH}:${endM}` };
}

export function EntryModal({
  entry,
  projects,
  currency,
  onClose,
  onSave,
}: EntryModalProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = entry !== null;

  const selectableProjects = useMemo(
    () =>
      projects.filter(
        (p) => !p.archived || (entry !== null && p.id === entry.projectId),
      ),
    [projects, entry],
  );

  const defaultTimes = useMemo(() => getDefaultTimes(), []);
  const firstActiveProject = selectableProjects[0] ?? null;

  const [projectId, setProjectId] = useState<number>(
    entry?.projectId ?? firstActiveProject?.id ?? NO_PROJECT_ID,
  );
  const [description, setDescription] = useState(entry?.description ?? '');
  const [date, setDate] = useState(entry?.date ?? getTodayKey());
  const [startTime, setStartTime] = useState(
    entry ? formatTimeHHMM(entry.startTime) : defaultTimes.start,
  );
  const [endTime, setEndTime] = useState(
    entry ? formatTimeHHMM(entry.endTime) : defaultTimes.end,
  );
  const [billable, setBillable] = useState(
    entry?.billable ?? firstActiveProject?.billable ?? false,
  );
  const [rateRaw, setRateRaw] = useState(() => {
    const initialRate =
      entry?.hourlyRateSnapshot ?? firstActiveProject?.hourlyRate ?? 0;
    return initialRate > 0 ? String(initialRate) : '';
  });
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

  const handleProjectChange = (nextProjectId: number) => {
    setProjectId(nextProjectId);
    const matched = projects.find((p) => p.id === nextProjectId);
    if (matched) {
      setBillable(matched.billable);
      setRateRaw(matched.hourlyRate > 0 ? String(matched.hourlyRate) : '');
    } else {
      setBillable(false);
      setRateRaw('');
    }
  };

  const preview = useMemo(() => {
    if (!date || !startTime || !endTime) {
      return { seconds: 0, amount: 0 };
    }
    const startDate = combineLocalDateAndTime(date, startTime);
    const endDate = combineLocalDateAndTime(date, endTime);
    const seconds = Math.floor((endDate.getTime() - startDate.getTime()) / 1000);
    if (seconds <= 0) {
      return { seconds: 0, amount: 0 };
    }
    const rate = rateRaw.trim() === '' ? 0 : parseDecimalInput(rateRaw);
    const safeRate = Number.isFinite(rate) && rate >= 0 ? rate : 0;
    return {
      seconds,
      amount: calculateAmount(seconds, safeRate, billable),
    };
  }, [date, startTime, endTime, rateRaw, billable]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = appT.validationDate;
    }

    const startDate = combineLocalDateAndTime(date, startTime);
    const endDate = combineLocalDateAndTime(date, endTime);
    const durationSeconds = Math.floor(
      (endDate.getTime() - startDate.getTime()) / 1000,
    );

    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      nextErrors.timeRange = appT.validationEndAfterStart;
    }

    const parsedRate = rateRaw.trim() === '' ? 0 : parseDecimalInput(rateRaw);
    if (!Number.isFinite(parsedRate) || parsedRate < 0) {
      nextErrors.rate = appT.validationRate;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: entry?.id,
        projectId,
        description: description.trim(),
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        durationSeconds,
        billable,
        hourlyRateSnapshot: roundMoney(parsedRate),
        date,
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
      aria-labelledby="entry-modal-title"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="entry-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editEntryTitle : appT.createEntryTitle}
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
              htmlFor="entry-project"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldProject}
            </label>
            <select
              id="entry-project"
              value={projectId}
              onChange={(event) =>
                handleProjectChange(Number(event.target.value))
              }
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value={NO_PROJECT_ID}>{appT.noProject}</option>
              {selectableProjects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                  {project.client ? ` (${project.client})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="entry-desc"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldDescription}
            </label>
            <input
              id="entry-desc"
              type="text"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={appT.fieldDescriptionPlaceholder}
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="entry-date"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldDate}
              </label>
              <input
                id="entry-date"
                type="date"
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  if (errors.date) {
                    setErrors((prev) => ({ ...prev, date: undefined }));
                  }
                }}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.date ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.date}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="entry-start"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldStartTime}
              </label>
              <input
                id="entry-start"
                type="time"
                value={startTime}
                onChange={(event) => {
                  setStartTime(event.target.value);
                  if (errors.timeRange) {
                    setErrors((prev) => ({ ...prev, timeRange: undefined }));
                  }
                }}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm tabular-nums text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="entry-end"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldEndTime}
              </label>
              <input
                id="entry-end"
                type="time"
                value={endTime}
                onChange={(event) => {
                  setEndTime(event.target.value);
                  if (errors.timeRange) {
                    setErrors((prev) => ({ ...prev, timeRange: undefined }));
                  }
                }}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm tabular-nums text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>

          {errors.timeRange ? (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {errors.timeRange}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="entry-rate"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldRateSnapshot.replace('{currency}', currency)}
              </label>
              <input
                id="entry-rate"
                type="text"
                inputMode="decimal"
                value={rateRaw}
                onChange={(event) => {
                  setRateRaw(event.target.value);
                  if (errors.rate) {
                    setErrors((prev) => ({ ...prev, rate: undefined }));
                  }
                }}
                placeholder="0.00"
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm tabular-nums text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.rate ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.rate}
                </p>
              ) : null}
            </div>

            <div className="flex items-end">
              <label className="flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100">
                <span className="text-xs font-medium">
                  {appT.fieldBillable}
                </span>
                <input
                  type="checkbox"
                  checked={billable}
                  onChange={(event) => setBillable(event.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
              </label>
            </div>
          </div>

          {/* Live Duration & Earnings Preview */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.previewDuration}
              </span>
              <span className="mt-0.5 block text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                {preview.seconds > 0
                  ? formatDurationShort(preview.seconds)
                  : '—'}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {appT.previewEarnings}
              </span>
              <span className="mt-0.5 block text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatCurrency(preview.amount, currency, language)}
              </span>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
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
              className="inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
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

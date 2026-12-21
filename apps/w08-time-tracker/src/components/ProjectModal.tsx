import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  PROJECT_COLOR_STYLES,
  PROJECT_COLORS,
  type Currency,
  type Project,
  type ProjectColor,
} from '../db';
import { appTranslations } from '../i18n';
import { parseDecimalInput, roundMoney } from '../utils/time';

export interface ProjectPayload {
  id?: number;
  name: string;
  client?: string;
  color: ProjectColor;
  hourlyRate: number;
  billable: boolean;
}

export interface ProjectModalProps {
  project: Project | null;
  currency: Currency;
  onClose: () => void;
  onSave: (payload: ProjectPayload) => Promise<void>;
}

interface FormErrors {
  name?: string;
  hourlyRate?: string;
}

export function ProjectModal({
  project,
  currency,
  onClose,
  onSave,
}: ProjectModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = project !== null;

  const [name, setName] = useState(project?.name ?? '');
  const [client, setClient] = useState(project?.client ?? '');
  const [color, setColor] = useState<ProjectColor>(project?.color ?? 'emerald');
  const [rateRaw, setRateRaw] = useState(
    project && project.hourlyRate > 0 ? String(project.hourlyRate) : '',
  );
  const [billable, setBillable] = useState(project?.billable ?? true);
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

    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = appT.validationProjectName;
    }

    const parsedRate = rateRaw.trim() === '' ? 0 : parseDecimalInput(rateRaw);
    if (!Number.isFinite(parsedRate) || parsedRate < 0) {
      nextErrors.hourlyRate = appT.validationRate;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: project?.id,
        name: trimmedName,
        client: client.trim() || undefined,
        color,
        hourlyRate: roundMoney(parsedRate),
        billable,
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
      aria-labelledby="project-modal-title"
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
            id="project-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editProjectTitle : appT.createProjectTitle}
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
              htmlFor="project-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldProjectName}
            </label>
            <input
              id="project-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
              placeholder={appT.fieldProjectNamePlaceholder}
              autoFocus={!isEditing}
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="project-client"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldClient}
            </label>
            <input
              id="project-client"
              type="text"
              value={client}
              onChange={(event) => setClient(event.target.value)}
              placeholder={appT.fieldClientPlaceholder}
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {appT.fieldColor}
            </span>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={appT.fieldColor}
            >
              {PROJECT_COLORS.map((swatch) => {
                const styles = PROJECT_COLOR_STYLES[swatch];
                const isSelected = color === swatch;
                return (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={appT.colors[swatch]}
                    aria-pressed={isSelected}
                    onClick={() => setColor(swatch)}
                    className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-all cursor-pointer ${
                      isSelected
                        ? `${styles.borderActive} ${styles.softBg} ${styles.softText} ring-2 ${styles.ring}`
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span
                      className={`h-3 w-3 rounded-full ${styles.dot}`}
                      aria-hidden="true"
                    />
                    <span>{appT.colors[swatch]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="project-rate"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldHourlyRate.replace('{currency}', currency)}
              </label>
              <input
                id="project-rate"
                type="text"
                inputMode="decimal"
                value={rateRaw}
                onChange={(event) => {
                  setRateRaw(event.target.value);
                  if (errors.hourlyRate) {
                    setErrors((prev) => ({ ...prev, hourlyRate: undefined }));
                  }
                }}
                placeholder="0.00"
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm tabular-nums text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.hourlyRate ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.hourlyRate}
                </p>
              ) : null}
            </div>

            <div className="flex items-end">
              <label className="flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100">
                <span className="text-xs font-medium">
                  {appT.fieldBillableDefault}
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

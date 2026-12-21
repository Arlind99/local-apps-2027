import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  HABIT_COLOR_STYLES,
  HABIT_COLORS,
  HABIT_ICONS,
  type Habit,
  type HabitColor,
} from '../db';
import { appTranslations } from '../i18n';

export interface HabitPayload {
  id?: number;
  name: string;
  color: HabitColor;
  icon: string;
  targetPerWeek: number;
  notes?: string;
}

export interface HabitModalProps {
  habit: Habit | null;
  onClose: () => void;
  onSave: (payload: HabitPayload) => Promise<void>;
}

interface FormErrors {
  name?: string;
  targetPerWeek?: string;
}

export function HabitModal({ habit, onClose, onSave }: HabitModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = habit !== null;

  const [name, setName] = useState(habit?.name ?? '');
  const [color, setColor] = useState<HabitColor>(habit?.color ?? 'emerald');
  const [icon, setIcon] = useState<string>(habit?.icon ?? HABIT_ICONS[0]);
  const [targetPerWeek, setTargetPerWeek] = useState<number>(
    habit?.targetPerWeek ?? 7,
  );
  const [notes, setNotes] = useState(habit?.notes ?? '');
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
      nextErrors.name = appT.validationName;
    }
    if (targetPerWeek < 1 || targetPerWeek > 7) {
      nextErrors.targetPerWeek = appT.validationTarget;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: habit?.id,
        name: trimmedName,
        color,
        icon,
        targetPerWeek,
        notes: notes.trim() || undefined,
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
      aria-labelledby="habit-modal-title"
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
            id="habit-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editHabitTitle : appT.createHabitTitle}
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
          {/* Name */}
          <div>
            <label
              htmlFor="habit-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldName}
            </label>
            <input
              id="habit-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
              placeholder={appT.fieldNamePlaceholder}
              autoFocus={!isEditing}
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.name}
              </p>
            ) : null}
          </div>

          {/* Color Swatches */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {appT.fieldColor}
            </span>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={appT.fieldColor}
            >
              {HABIT_COLORS.map((swatch) => {
                const styles = HABIT_COLOR_STYLES[swatch];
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

          {/* Icon Picker */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {appT.fieldIcon}
            </span>
            <div
              className="grid grid-cols-8 gap-1.5"
              role="group"
              aria-label={appT.fieldIcon}
            >
              {HABIT_ICONS.map((emoji) => {
                const isSelected = icon === emoji;
                return (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={emoji}
                    aria-pressed={isSelected}
                    onClick={() => setIcon(emoji)}
                    className={`flex h-10 w-full items-center justify-center rounded-lg border text-lg transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-zinc-900 bg-zinc-100 ring-2 ring-zinc-400/40 dark:border-zinc-100 dark:bg-zinc-800'
                        : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Per Week */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {appT.fieldTargetPerWeek}
              </span>
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {targetPerWeek === 7
                  ? appT.dailyLabel
                  : appT.perWeekLabel.replace('{count}', String(targetPerWeek))}
              </span>
            </div>
            <div
              className="grid grid-cols-7 gap-1.5"
              role="group"
              aria-label={appT.fieldTargetPerWeek}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((dayCount) => {
                const isSelected = targetPerWeek === dayCount;
                return (
                  <button
                    key={dayCount}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setTargetPerWeek(dayCount);
                      if (errors.targetPerWeek) {
                        setErrors((prev) => ({
                          ...prev,
                          targetPerWeek: undefined,
                        }));
                      }
                    }}
                    className={`h-10 rounded-lg border text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {dayCount}
                  </button>
                );
              })}
            </div>
            {errors.targetPerWeek ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.targetPerWeek}
              </p>
            ) : null}
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="habit-notes"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldNotes}
            </label>
            <textarea
              id="habit-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={appT.fieldNotesPlaceholder}
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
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

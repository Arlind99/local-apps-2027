import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Volume2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { SETTINGS_ID, type TimerSettings } from '../db';
import { appTranslations } from '../i18n';
import { playCompletionChime } from '../utils/sound';

export interface SettingsModalProps {
  settings: TimerSettings;
  onClose: () => void;
  onSave: (next: TimerSettings) => Promise<void>;
}

interface FormErrors {
  focusMinutes?: string;
  shortBreakMinutes?: string;
  longBreakMinutes?: string;
  longBreakInterval?: string;
}

export function SettingsModal({
  settings,
  onClose,
  onSave,
}: SettingsModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [focusMinutes, setFocusMinutes] = useState(
    String(settings.focusMinutes),
  );
  const [shortBreakMinutes, setShortBreakMinutes] = useState(
    String(settings.shortBreakMinutes),
  );
  const [longBreakMinutes, setLongBreakMinutes] = useState(
    String(settings.longBreakMinutes),
  );
  const [longBreakInterval, setLongBreakInterval] = useState(
    String(settings.longBreakInterval),
  );
  const [autoStartBreaks, setAutoStartBreaks] = useState(
    settings.autoStartBreaks,
  );
  const [autoStartFocus, setAutoStartFocus] = useState(settings.autoStartFocus);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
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

  const parseWhole = (raw: string): number => {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return NaN;
    return Number.parseInt(trimmed, 10);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const focusVal = parseWhole(focusMinutes);
    const shortVal = parseWhole(shortBreakMinutes);
    const longVal = parseWhole(longBreakMinutes);
    const intervalVal = parseWhole(longBreakInterval);

    if (!Number.isInteger(focusVal) || focusVal < 1 || focusVal > 180) {
      nextErrors.focusMinutes = appT.validationDuration;
    }
    if (!Number.isInteger(shortVal) || shortVal < 1 || shortVal > 180) {
      nextErrors.shortBreakMinutes = appT.validationDuration;
    }
    if (!Number.isInteger(longVal) || longVal < 1 || longVal > 180) {
      nextErrors.longBreakMinutes = appT.validationDuration;
    }
    if (
      !Number.isInteger(intervalVal) ||
      intervalVal < 2 ||
      intervalVal > 12
    ) {
      nextErrors.longBreakInterval = appT.validationInterval;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: SETTINGS_ID,
        focusMinutes: focusVal,
        shortBreakMinutes: shortVal,
        longBreakMinutes: longVal,
        longBreakInterval: intervalVal,
        autoStartBreaks,
        autoStartFocus,
        soundEnabled,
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
      aria-labelledby="settings-modal-title"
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
            id="settings-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {appT.settingsTitle}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="set-focus"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldFocusMinutes}
              </label>
              <input
                id="set-focus"
                type="number"
                min={1}
                max={180}
                value={focusMinutes}
                onChange={(event) => {
                  setFocusMinutes(event.target.value);
                  if (errors.focusMinutes) {
                    setErrors((prev) => ({ ...prev, focusMinutes: undefined }));
                  }
                }}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm tabular-nums text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.focusMinutes ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.focusMinutes}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="set-short"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldShortBreakMinutes}
              </label>
              <input
                id="set-short"
                type="number"
                min={1}
                max={180}
                value={shortBreakMinutes}
                onChange={(event) => {
                  setShortBreakMinutes(event.target.value);
                  if (errors.shortBreakMinutes) {
                    setErrors((prev) => ({
                      ...prev,
                      shortBreakMinutes: undefined,
                    }));
                  }
                }}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm tabular-nums text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.shortBreakMinutes ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.shortBreakMinutes}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="set-long"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldLongBreakMinutes}
              </label>
              <input
                id="set-long"
                type="number"
                min={1}
                max={180}
                value={longBreakMinutes}
                onChange={(event) => {
                  setLongBreakMinutes(event.target.value);
                  if (errors.longBreakMinutes) {
                    setErrors((prev) => ({
                      ...prev,
                      longBreakMinutes: undefined,
                    }));
                  }
                }}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm tabular-nums text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.longBreakMinutes ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.longBreakMinutes}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="set-interval"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldLongBreakInterval}
              </label>
              <input
                id="set-interval"
                type="number"
                min={2}
                max={12}
                value={longBreakInterval}
                onChange={(event) => {
                  setLongBreakInterval(event.target.value);
                  if (errors.longBreakInterval) {
                    setErrors((prev) => ({
                      ...prev,
                      longBreakInterval: undefined,
                    }));
                  }
                }}
                className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm tabular-nums text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.longBreakInterval ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.longBreakInterval}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {appT.fieldAutoStartBreaks}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {appT.fieldAutoStartBreaksHint}
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoStartBreaks}
                onChange={(event) => setAutoStartBreaks(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
              />
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {appT.fieldAutoStartFocus}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {appT.fieldAutoStartFocusHint}
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoStartFocus}
                onChange={(event) => setAutoStartFocus(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
              />
            </label>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/50">
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {appT.fieldSoundEnabled}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {appT.fieldSoundEnabledHint}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(event) => setSoundEnabled(event.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
                />
              </label>

              <button
                type="button"
                onClick={() => playCompletionChime('focus')}
                className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {appT.testSound}
              </button>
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

import { exportDatabase, importDatabase } from '@local-apps/storage';
import type { Dexie } from 'dexie';
import { AlertTriangle, Download, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { useLanguage } from '../i18n/LanguageContext';

export interface DataBackupBarProps {
  db: Dexie;
  appId: string;
}

export function DataBackupBar({ db, appId }: DataBackupBarProps) {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    if (!isConfirmOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isImporting) {
        setIsConfirmOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isConfirmOpen, isImporting]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await exportDatabase(db, appId);
      toast.success(t.exportSuccess);
    } catch (error) {
      const message = error instanceof Error ? error.message : t.exportError;
      toast.error(message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    setIsImporting(true);
    try {
      const { importedRows } = await importDatabase(db, file, appId);
      toast.success(t.importSuccess.replace('{count}', String(importedRows)));
      setIsConfirmOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : t.importError;
      toast.error(message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <>
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting || isImporting}
          title={t.exportJson}
          aria-label={t.exportJson}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isExporting ? t.exporting : t.export}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsConfirmOpen(true)}
          disabled={isExporting || isImporting}
          title={t.importJson}
          aria-label={t.importJson}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isImporting ? t.importing : t.import}
          </span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {isConfirmOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-backup-title"
            onClick={() => {
              if (!isImporting) {
                setIsConfirmOpen(false);
              }
            }}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2
                    id="import-backup-title"
                    className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
                  >
                    {t.importWarningTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsConfirmOpen(false)}
                  disabled={isImporting}
                  aria-label={t.close}
                  className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {t.importWarningDescription}
              </p>

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsConfirmOpen(false)}
                  disabled={isImporting}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isImporting}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-4 text-sm font-medium text-white transition-colors hover:bg-amber-700 disabled:opacity-50 dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400 cursor-pointer"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {isImporting ? t.importing : t.chooseJsonFile}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

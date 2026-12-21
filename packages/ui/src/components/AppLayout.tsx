import type { Dexie } from 'dexie';
import { ArrowLeft, Globe, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { DataBackupBar } from './DataBackupBar';
import { DonateButton } from './DonateButton';
import { ThemeToggle } from './ThemeToggle';

export interface AppLayoutProps {
  appTitle: string;
  appId: string;
  db?: Dexie;
  hubUrl?: string;
  children: ReactNode;
}

export function AppLayout({
  appTitle,
  appId,
  db,
  hubUrl,
  children,
}: AppLayoutProps) {
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/85 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {hubUrl ? (
              <a
                href={hubUrl}
                title={t.backToHub}
                aria-label={t.backToHub}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
            <h1 className="min-w-0 truncate text-base font-semibold tracking-tight sm:text-lg">
              {appTitle}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {db ? <DataBackupBar db={db} appId={appId} /> : null}

            <button
              type="button"
              onClick={toggleLanguage}
              title={t.toggleLanguage}
              aria-label={t.toggleLanguage}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-semibold uppercase text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{language}</span>
            </button>

            <ThemeToggle />
            <DonateButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        {children}
      </main>

      <footer className="border-t border-zinc-200 bg-white/60 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-center gap-2 px-4 py-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{t.privacyNotice}</span>
        </div>
      </footer>
    </div>
  );
}

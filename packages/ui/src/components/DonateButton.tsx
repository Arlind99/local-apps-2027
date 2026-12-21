import { Check, Coffee, Copy, ExternalLink, Heart, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { donateConfig } from '../config/donate';
import { useLanguage } from '../i18n/LanguageContext';

export function DonateButton() {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleCopy = async (label: string, address: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(address);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = address;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!ok) {
          throw new Error('Copy command failed');
        }
      }

      setCopiedLabel(label);
      toast.success(t.copiedAddress.replace('{label}', label));
      window.setTimeout(() => {
        setCopiedLabel((current) => (current === label ? null : current));
      }, 2000);
    } catch {
      toast.error(t.copyFailed);
    }
  };

  const hasLinks = Boolean(donateConfig.buyMeACoffeeUrl || donateConfig.kofiUrl);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title={t.support}
        aria-label={t.support}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 cursor-pointer"
      >
        <Heart className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">{t.donate}</span>
      </button>

      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="donate-modal-title"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                    <Heart className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2
                    id="donate-modal-title"
                    className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
                  >
                    {t.donateTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label={t.close}
                  className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {t.donateDescription}
              </p>

              {hasLinks && (
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {donateConfig.buyMeACoffeeUrl && (
                    <a
                      href={donateConfig.buyMeACoffeeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-amber-400 px-3 text-sm font-medium text-zinc-950 transition-colors hover:bg-amber-300"
                    >
                      <Coffee className="h-4 w-4" aria-hidden="true" />
                      <span className="truncate">{t.buyMeACoffee}</span>
                      <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                    </a>
                  )}

                  {donateConfig.kofiUrl && (
                    <a
                      href={donateConfig.kofiUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-sky-500 px-3 text-sm font-medium text-white transition-colors hover:bg-sky-400"
                    >
                      <Heart className="h-4 w-4" aria-hidden="true" />
                      <span className="truncate">{t.kofi}</span>
                      <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}

              {donateConfig.cryptoAddresses.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t.cryptoHeading}
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {donateConfig.cryptoAddresses.map((entry) => {
                      const isCopied = copiedLabel === entry.label;
                      return (
                        <div
                          key={entry.label}
                          className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                              {entry.label}
                              {entry.symbol ? (
                                <span className="ml-1.5 font-normal text-zinc-500 dark:text-zinc-400">
                                  {entry.symbol}
                                </span>
                              ) : null}
                            </div>
                            <div className="truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">
                              {entry.address}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(entry.label, entry.address)}
                            aria-label={`${t.copyAddress}: ${entry.label}`}
                            title={t.copyAddress}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            {isCopied ? (
                              <Check
                                className="h-3.5 w-3.5 text-emerald-500"
                                aria-hidden="true"
                              />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

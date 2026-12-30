import { useLanguage } from '@local-apps/ui';
import { Download, Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function InstallAppButton() {
  const { language, t } = useLanguage();
  const isSq = language === 'sq';
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isStandaloneMode);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt,
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (installed) return null;

  const isIos = isIosDevice();
  const canShow = deferredPrompt !== null || isIos;
  if (!canShow) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    if (isIos) {
      setShowIosGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg transition hover:bg-emerald-500 active:scale-95"
      >
        <Download className="h-4 w-4" />
        <span>{isSq ? 'Instalo' : 'Install'}</span>
      </button>

      {showIosGuide ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-5 text-zinc-100 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {isSq ? 'Instalo në iPhone' : 'Install on iPhone'}
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                aria-label={t.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-zinc-300">
              {isSq
                ? 'Për ta instaluar këtë aplikacion në ekranin e telefonit:'
                : 'To install this app on your phone home screen:'}
            </p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-zinc-200">
              <li>
                {isSq ? 'Shtyp butonin ' : 'Tap the '}
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Share className="h-3.5 w-3.5" /> Share
                </span>
                {isSq ? ' në fund të Safari.' : ' button at the bottom of Safari.'}
              </li>
              <li>
                {isSq ? 'Zgjidh ' : 'Select '}
                <span className="font-semibold">Add to Home Screen</span>.
              </li>
            </ol>
          </div>
        </div>
      ) : null}
    </>
  );
}

import { useLanguage } from '@local-apps/ui';
import { RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export function PwaUpdateBanner() {
  const { language, t } = useLanguage();
  const isSq = language === 'sq';
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(
    null,
  );
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let isMounted = true;

    const inspectRegistration = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting && navigator.serviceWorker.controller && isMounted) {
        setWaitingWorker(reg.waiting);
      }
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (
            newWorker.state === 'installed' &&
            navigator.serviceWorker.controller &&
            isMounted
          ) {
            setWaitingWorker(newWorker);
          }
        });
      });
    };

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg) inspectRegistration(reg);
    });

    const onControllerChange = () => {
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      onControllerChange,
    );

    return () => {
      isMounted = false;
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        onControllerChange,
      );
    };
  }, []);

  if (!waitingWorker || dismissed) return null;

  const handleRefresh = () => {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  return (
    <div
      role="status"
      className="fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-zinc-900/95 px-4 py-3 text-sm text-zinc-100 shadow-2xl backdrop-blur"
    >
      <div className="min-w-0">
        <p className="font-semibold">
          {isSq ? 'Version i ri i disponueshëm' : 'New version available'}
        </p>
        <p className="text-xs text-zinc-400">
          {isSq
            ? 'Rifresko kur të jesh gati — lista jote mbetet e ruajtur.'
            : 'Refresh when you are ready — your list stays saved.'}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{isSq ? 'Rifresko' : 'Refresh'}</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t.close}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

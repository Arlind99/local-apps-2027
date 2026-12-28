import { useLanguage } from '@local-apps/ui';
import {
  LayoutList,
  Rows3,
  Share2,
  Sliders,
  Store,
  Sun,
} from 'lucide-react';
import type { Currency } from '../../db';
import { formatCurrency } from '../../utils/grocery';

interface StickySummaryHeaderProps {
  checkedCount: number;
  totalCount: number;
  inCartTotal: number;
  totalEstimated: number;
  budgetLimit: number | null;
  currency: Currency;
  showPrices: boolean;
  inStoreMode: boolean;
  wakeLockActive: boolean;
  compactView: boolean;
  onToggleInStore: () => void;
  onToggleCompact: () => void;
  onOpenSettings: () => void;
  onOpenShare: () => void;
}

export function StickySummaryHeader({
  checkedCount,
  totalCount,
  inCartTotal,
  totalEstimated,
  budgetLimit,
  currency,
  showPrices,
  inStoreMode,
  wakeLockActive,
  compactView,
  onToggleInStore,
  onToggleCompact,
  onOpenSettings,
  onOpenShare,
}: StickySummaryHeaderProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  return (
    <div className="sticky top-[57px] z-30 -mx-4 mb-4 border-b border-zinc-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/90 sm:mx-0 sm:rounded-2xl sm:border">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold tabular-nums sm:text-sm">
          <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
            {checkedCount}/{totalCount} {isSq ? 'produkte' : 'items'}
          </span>
          {showPrices ? (
            <span className="text-zinc-700 dark:text-zinc-200">
              {formatCurrency(inCartTotal, currency, language)}
              <span className="mx-1 text-zinc-400">/</span>
              {formatCurrency(
                budgetLimit ?? totalEstimated,
                currency,
                language,
              )}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleInStore}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
              inStoreMode
                ? 'bg-emerald-600 text-white shadow'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200'
            }`}
            title={isSq ? 'Modaliteti Në Market (Ekran i ndezur)' : 'In-Store Mode (Keep screen awake)'}
          >
            <Store className="h-3.5 w-3.5" />
            <span>{isSq ? 'Në Market' : 'In-Store'}</span>
            {inStoreMode && wakeLockActive ? (
              <Sun className="h-3 w-3 animate-pulse text-amber-200" />
            ) : null}
          </button>

          {!inStoreMode ? (
            <>
              <button
                type="button"
                onClick={onToggleCompact}
                title={
                  compactView
                    ? isSq
                      ? 'Pamje e Zgjeruar'
                      : 'Expanded View'
                    : isSq
                      ? 'Pamje Kompakte'
                      : 'Compact View'
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                {compactView ? (
                  <LayoutList className="h-4 w-4" />
                ) : (
                  <Rows3 className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenShare}
                title={isSq ? 'Ndaj Listën (WhatsApp / QR)' : 'Share List (WhatsApp / QR)'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                <Share2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                title={isSq ? 'Qendra e Moduleve & Cilësimet' : 'Modular Settings'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                <Sliders className="h-4 w-4" />
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

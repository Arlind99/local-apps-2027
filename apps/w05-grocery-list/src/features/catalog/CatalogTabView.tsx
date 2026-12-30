import { useLanguage } from '@local-apps/ui';
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowUpDown,
  Pencil,
  Plus,
  Search,
  Star,
  Store,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CatalogItem, Currency } from '../../db';
import { formatCurrency } from '../../utils/grocery';

interface CatalogTabViewProps {
  catalog: CatalogItem[];
  currency: Currency;
  showPrices: boolean;
  showPriceHistory: boolean;
  getCategoryLabel: (key: string) => string;
  onQuickAdd: (entry: CatalogItem) => Promise<void>;
  onToggleFavorite: (entry: CatalogItem) => Promise<void>;
  onEditCatalogItem: (entry: CatalogItem) => void;
  onDeleteCatalogItem: (entry: CatalogItem) => Promise<void>;
  onNewCatalogItem: () => void;
  onOpenAisleOrder: () => void;
}

const PAGE_SIZE = 40;

export function CatalogTabView({
  catalog,
  currency,
  showPrices,
  showPriceHistory,
  getCategoryLabel,
  onQuickAdd,
  onToggleFavorite,
  onEditCatalogItem,
  onDeleteCatalogItem,
  onNewCatalogItem,
  onOpenAisleOrder,
}: CatalogTabViewProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((entry) => {
      if (onlyFavorites && !entry.isFavorite) return false;
      if (q && !entry.displayName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catalog, query, onlyFavorites]);

  const sliced = filtered.slice(0, visibleCount);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">
          {isSq
            ? 'Katalogu Quick-Pick & Gjurmimi i Çmimeve'
            : 'Quick-Pick Catalog & Price Tracker'}
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAisleOrder}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{isSq ? 'Radhitja e Rafteve' : 'Aisle Order'}</span>
          </button>
          <button
            type="button"
            onClick={onNewCatalogItem}
            className="btn-accent inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isSq ? 'Produkt i ri' : 'New Item'}</span>
          </button>
        </div>
      </div>

      {/* Search + Favorites filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder={isSq ? 'Kërko në katalog...' : 'Search catalog...'}
            className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm dark:border-zinc-800 dark:bg-zinc-900"
          />
        </div>
        <button
          type="button"
          onClick={() => setOnlyFavorites((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
            onlyFavorites
              ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
              : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
          }`}
        >
          <Star className="h-3.5 w-3.5" />
          <span>{isSq ? 'Të preferuarat' : 'Favorites'}</span>
        </button>
      </div>

      {/* Quick-Pick Grid (REQ-44) with Price Trend (REQ-03) & Cheapest Store (REQ-15) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
        {sliced.map((entry) => {
          const history = entry.priceHistory ?? [];
          const prevPrice =
            history.length >= 2 ? history[history.length - 2].price : null;
          const trend =
            prevPrice !== null && entry.lastPrice > 0
              ? entry.lastPrice > prevPrice
                ? 'up'
                : entry.lastPrice < prevPrice
                  ? 'down'
                  : 'same'
              : 'same';

          // Cheapest store from priceHistory (REQ-15)
          const storeEntries = history.filter((h) => h.storeName && h.price > 0);
          const cheapest =
            storeEntries.length > 0
              ? storeEntries.reduce((min, cur) =>
                  cur.price < min.price ? cur : min,
                )
              : null;

          return (
            <div
              key={entry.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-3 transition hover:border-emerald-500/60 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-start justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onQuickAdd(entry)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-bold">
                    {entry.displayName}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {getCategoryLabel(entry.category)} • {entry.useCount}x
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(entry)}
                  aria-label={isSq ? 'E preferuar' : 'Favorite'}
                  className="p-1"
                >
                  <Star
                    className={`h-4 w-4 ${
                      entry.isFavorite
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-zinc-300 dark:text-zinc-600'
                    }`}
                  />
                </button>
              </div>

              {showPriceHistory && cheapest ? (
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <Store className="h-3 w-3 shrink-0" />
                  <span className="truncate">
                    {cheapest.storeName}:{' '}
                    {formatCurrency(cheapest.price, currency, language)}
                  </span>
                </div>
              ) : null}

              <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-zinc-100 pt-2 text-xs dark:border-zinc-800">
                <span className="inline-flex items-center gap-0.5 font-semibold tabular-nums">
                  {showPrices && entry.lastPrice > 0
                    ? formatCurrency(entry.lastPrice, currency, language)
                    : '—'}
                  {showPriceHistory && trend === 'up' ? (
                    <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" />
                  ) : null}
                  {showPriceHistory && trend === 'down' ? (
                    <ArrowDownRight className="h-3.5 w-3.5 text-emerald-500" />
                  ) : null}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditCatalogItem(entry)}
                    aria-label={isSq ? 'Edito' : 'Edit'}
                    className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCatalogItem(entry)}
                    aria-label={isSq ? 'Fshi' : 'Delete'}
                    className="rounded-lg p-1 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAdd(entry)}
                    className="rounded-lg bg-emerald-500/15 px-2 py-1 font-semibold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                  >
                    + {isSq ? 'Shto' : 'Add'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination / Virtualized Windowing for Large Catalogs (REQ-59) */}
      {visibleCount < filtered.length ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {isSq
              ? `Shfaq më shumë (${filtered.length - visibleCount} të tjera)`
              : `Load more (${filtered.length - visibleCount} remaining)`}
          </button>
        </div>
      ) : null}
    </div>
  );
}

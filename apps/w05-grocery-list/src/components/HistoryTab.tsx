import { useAppTranslations, useLanguage } from '@local-apps/ui';
import {
  ChevronDown,
  ChevronUp,
  History,
  Pencil,
  RotateCcw,
  Store,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  GROCERY_CATEGORIES,
  type CartItemSnapshot,
  type Currency,
  type GroceryCategory,
  type ShoppingCart,
} from '../db';
import { appTranslations } from '../i18n';
import {
  computeMonthlyCartStats,
  formatCartDateTime,
  formatCurrency,
  formatQuantity,
  getLineTotal,
  isGroceryCategory,
  isItemUnit,
  roundMoney,
} from '../utils/grocery';

export interface HistoryTabProps {
  carts: ShoppingCart[];
  defaultCurrency: Currency;
  storeSuggestions: string[];
  onEditCart: (cart: ShoppingCart) => void;
  onDeleteCart: (cart: ShoppingCart) => void;
  onShopAgain: (cart: ShoppingCart) => Promise<void>;
}

function groupSnapshotItemsByCategory(
  items: CartItemSnapshot[],
): { category: GroceryCategory; items: CartItemSnapshot[] }[] {
  const groups = new Map<GroceryCategory, CartItemSnapshot[]>();
  for (const item of items) {
    const category: GroceryCategory = isGroceryCategory(item.category)
      ? item.category
      : 'other';
    const list = groups.get(category) ?? [];
    list.push(item);
    groups.set(category, list);
  }
  return GROCERY_CATEGORIES.filter((cat) => groups.has(cat)).map((cat) => ({
    category: cat,
    items: groups.get(cat)!,
  }));
}

export function HistoryTab({
  carts,
  defaultCurrency,
  storeSuggestions,
  onEditCart,
  onDeleteCart,
  onShopAgain,
}: HistoryTabProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [expandedCartIds, setExpandedCartIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [storeFilter, setStoreFilter] = useState<string>('__all__');
  const [copyingId, setCopyingId] = useState<number | null>(null);

  const monthlyStats = useMemo(() => computeMonthlyCartStats(carts), [carts]);

  const effectiveStoreFilter =
    storeFilter !== '__all__' &&
    storeSuggestions.some((store) => store.toLowerCase() === storeFilter)
      ? storeFilter
      : '__all__';

  const filteredCarts = useMemo(() => {
    if (effectiveStoreFilter === '__all__') {
      return carts;
    }
    return carts.filter(
      (cart) => cart.storeName?.trim().toLowerCase() === effectiveStoreFilter,
    );
  }, [carts, effectiveStoreFilter]);

  const toggleExpanded = (id: number) => {
    setExpandedCartIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleShopAgainClick = async (cart: ShoppingCart) => {
    if (cart.id === undefined) return;
    setCopyingId(cart.id);
    try {
      await onShopAgain(cart);
    } finally {
      setCopyingId(null);
    }
  };

  const tripsLabel =
    monthlyStats.tripCount === 1
      ? appT.tripsCountSingle
      : appT.tripsCountPlural.replace(
          '{count}',
          String(monthlyStats.tripCount),
        );

  return (
    <section className="space-y-5">
      {/* Monthly Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {appT.spentThisMonth}
          </span>

          {monthlyStats.byCurrency.length === 0 ? (
            <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100">
              {formatCurrency(0, defaultCurrency, language)}
            </p>
          ) : (
            <div className="mt-1 space-y-1">
              {monthlyStats.byCurrency.map((entry) => {
                const diffRounded = roundMoney(entry.diff);
                const hasDiff = entry.hasActual && Math.abs(diffRounded) >= 0.01;
                return (
                  <div
                    key={entry.currency}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    <p className="text-xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100 sm:text-2xl">
                      {formatCurrency(entry.spent, entry.currency, language)}
                    </p>
                    {hasDiff ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          diffRounded > 0
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {diffRounded > 0 ? '+' : ''}
                        {formatCurrency(diffRounded, entry.currency, language)}{' '}
                        {appT.vsEstimated}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {appT.tripsThisMonth}
          </span>
          <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100">
            {monthlyStats.tripCount}
          </p>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {tripsLabel}
          </span>
        </div>
      </div>

      {/* Optional Store Filter */}
      {storeSuggestions.length > 0 ? (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setStoreFilter('__all__')}
            className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
              effectiveStoreFilter === '__all__'
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            {appT.storeFilterAll}
          </button>
          {storeSuggestions.map((store) => {
            const key = store.toLowerCase();
            const isActive = effectiveStoreFilter === key;
            return (
              <button
                key={store}
                type="button"
                onClick={() => setStoreFilter(key)}
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                <Store className="h-3 w-3" aria-hidden="true" />
                {store}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Past Carts List */}
      {carts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            <History className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold">
            {appT.emptyHistoryTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
            {appT.emptyHistoryDescription}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filteredCarts.map((cart) => {
            const cartId = cart.id ?? -1;
            const isExpanded = expandedCartIds.has(cartId);
            const hasActual =
              cart.actualTotal !== undefined &&
              Number.isFinite(cart.actualTotal);
            const displayTotal = hasActual
              ? cart.actualTotal!
              : cart.estimatedTotal;
            const diff = hasActual
              ? roundMoney(cart.actualTotal! - cart.estimatedTotal)
              : 0;
            const showDiff = hasActual && Math.abs(diff) >= 0.01;
            const groupedItems = isExpanded
              ? groupSnapshotItemsByCategory(cart.items)
              : [];
            const itemCountLabel =
              cart.itemCount === 1
                ? appT.itemsCountSingle
                : appT.itemsCountPlural.replace(
                    '{count}',
                    String(cart.itemCount),
                  );

            return (
              <li
                key={cart.id}
                className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100 sm:text-base">
                          {cart.name}
                        </h3>
                        {cart.storeName ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <Store className="h-3 w-3" aria-hidden="true" />
                            {cart.storeName}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        <span>
                          {formatCartDateTime(cart.completedAt, language)}
                        </span>
                        <span>·</span>
                        <span>{itemCountLabel}</span>
                      </div>

                      {cart.note ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                          {cart.note}
                        </p>
                      ) : null}
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-100 sm:text-lg">
                        {formatCurrency(displayTotal, cart.currency, language)}
                      </p>
                      {showDiff ? (
                        <div className="mt-0.5 flex flex-wrap items-center justify-end gap-1.5 text-[11px]">
                          <span className="text-zinc-400 line-through tabular-nums dark:text-zinc-500">
                            {appT.estimatedLabel}{' '}
                            {formatCurrency(
                              cart.estimatedTotal,
                              cart.currency,
                              language,
                            )}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 font-semibold tabular-nums ${
                              diff > 0
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}
                          >
                            {diff > 0 ? '+' : ''}
                            {formatCurrency(diff, cart.currency, language)}
                          </span>
                        </div>
                      ) : hasActual ? (
                        <span className="mt-0.5 inline-block text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          {appT.actualLabel}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(cartId)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                          <span>{appT.cartCollapse}</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          <span>{appT.cartExpand}</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleShopAgainClick(cart)}
                        disabled={copyingId === cart.id}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{appT.shopAgain}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditCart(cart)}
                        aria-label={`${appT.editCartAction}: ${cart.name}`}
                        title={appT.editCartAction}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteCart(cart)}
                        aria-label={`${t.delete}: ${cart.name}`}
                        title={t.delete}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Snapshot Breakdown */}
                {isExpanded ? (
                  <div className="space-y-4 border-t border-zinc-200 bg-zinc-50/70 px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-950/50">
                    {groupedItems.map((group) => (
                      <div key={group.category}>
                        <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          {appT.categories[group.category]} (
                          {group.items.length})
                        </h4>
                        <ul className="divide-y divide-zinc-200/70 rounded-xl border border-zinc-200/80 bg-white dark:divide-zinc-800/80 dark:border-zinc-800 dark:bg-zinc-900">
                          {group.items.map((item, idx) => {
                            const unitLabel = isItemUnit(item.unit)
                              ? appT.units[item.unit]
                              : item.unit;
                            const lineTotal = getLineTotal(item);
                            return (
                              <li
                                key={`${group.category}-${item.name}-${idx}`}
                                className="flex items-center justify-between gap-3 px-3 py-2 text-xs sm:text-sm"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                    {formatQuantity(item.quantity)} {unitLabel}
                                    {item.estimatedPrice > 0
                                      ? ` · ${formatCurrency(item.estimatedPrice, cart.currency, language)}${appT.perUnitSuffix.replace('{unit}', unitLabel)}`
                                      : ''}
                                    {item.notes ? ` · ${item.notes}` : ''}
                                  </p>
                                </div>
                                <span className="shrink-0 font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
                                  {item.estimatedPrice > 0
                                    ? formatCurrency(
                                        lineTotal,
                                        cart.currency,
                                        language,
                                      )
                                    : '—'}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

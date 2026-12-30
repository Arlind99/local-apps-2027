import { useLanguage } from '@local-apps/ui';
import {
  Check,
  Minus,
  Pencil,
  Percent,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useRef, useState, type TouchEvent } from 'react';
import type { Currency, GroceryItem } from '../../db';
import { triggerHaptic } from '../../shared/hooks/useHaptics';
import { getCategoryVisual } from '../../shared/utils/categoryVisuals';
import {
  formatCurrency,
  formatQuantity,
  getEffectiveUnitPrice,
  getLineTotal,
} from '../../utils/grocery';

interface SwipeableGroceryRowProps {
  item: GroceryItem;
  currency: Currency;
  categoryLabel: string;
  unitLabel: string;
  inStoreMode: boolean;
  compactView: boolean;
  showPrices: boolean;
  showNotes: boolean;
  showDiscounts: boolean;
  showSplit: boolean;
  showPhotos: boolean;
  onToggleChecked: (item: GroceryItem) => void;
  onStepQuantity: (item: GroceryItem, delta: number) => void;
  onEdit: (item: GroceryItem) => void;
  onDelete: (item: GroceryItem) => void;
  onToggleSplit?: (item: GroceryItem) => void;
}

export function SwipeableGroceryRow({
  item,
  currency,
  categoryLabel,
  unitLabel,
  inStoreMode,
  compactView,
  showPrices,
  showNotes,
  showDiscounts,
  showSplit,
  showPhotos,
  onToggleChecked,
  onStepQuantity,
  onEdit,
  onDelete,
  onToggleSplit,
}: SwipeableGroceryRowProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);
  const isHorizontalSwipe = useRef<boolean | null>(null);
  const didSwipe = useRef(false);
  const [offsetX, setOffsetX] = useState(0);

  const minQty =
    item.unit === 'kg' || item.unit === 'L'
      ? 0.5
      : item.unit === 'g'
        ? 50
        : 1;
  const canDecrement = item.quantity > minQty;

  const visual = getCategoryVisual(item.category);
  const CategoryIcon = visual.icon;

  const hasDiscountOrPromo =
    item.promoPrice != null || (item.discountPercent ?? 0) > 0;
  const effectiveUnitPrice =
    showDiscounts || hasDiscountOrPromo
      ? getEffectiveUnitPrice(item)
      : item.estimatedPrice;

  const lineTotal = getLineTotal({
    quantity: item.quantity,
    estimatedPrice: effectiveUnitPrice,
  });

  const handleTouchStart = (e: TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    isHorizontalSwipe.current = null;
    didSwipe.current = false;
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (startX.current === null || startY.current === null) return;
    const dx = e.touches[0].clientX - startX.current;
    const dy = e.touches[0].clientY - startY.current;

    if (isHorizontalSwipe.current === null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      isHorizontalSwipe.current = Math.abs(dx) > Math.abs(dy) * 1.2;
    }

    if (isHorizontalSwipe.current) {
      didSwipe.current = true;
      setOffsetX(Math.max(-96, Math.min(96, dx)));
    }
  };

  const handleTouchEnd = () => {
    if (offsetX > 65) {
      triggerHaptic(12);
      onToggleChecked(item);
    } else if (offsetX < -65 && !inStoreMode) {
      triggerHaptic([10, 30, 10]);
      onDelete(item);
    }
    setOffsetX(0);
    startX.current = null;
    startY.current = null;
    isHorizontalSwipe.current = null;
  };

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Swipe background hints */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 text-xs font-bold text-white">
        <span
          className={`inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 transition-opacity ${
            offsetX > 20 ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Check className="h-4 w-4" />
          {isSq ? 'Blerë' : 'Done'}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 transition-opacity ${
            offsetX < -20 ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Trash2 className="h-4 w-4" />
          {isSq ? 'Fshi' : 'Delete'}
        </span>
      </div>

      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ transform: `translateX(${offsetX}px)` }}
        className={`relative flex items-center gap-3 rounded-2xl border transition-all duration-150 ${
          compactView && !inStoreMode ? 'px-3 py-2' : 'px-3.5 py-3'
        } ${
          item.checked
            ? 'border-zinc-200/70 bg-zinc-50/80 opacity-65 dark:border-zinc-800/70 dark:bg-zinc-900/40'
            : 'border-zinc-200 bg-white shadow-2xs dark:border-zinc-800 dark:bg-zinc-900'
        }`}
      >
        {/* Checkbox (48x48px touch target in In-Store Mode) */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            onToggleChecked(item);
          }}
          aria-label={
            item.checked
              ? isSq
                ? 'Çshenjo artikullin'
                : 'Uncheck item'
              : isSq
                ? 'Shëno si të blerë'
                : 'Check item'
          }
          className={`flex shrink-0 items-center justify-center rounded-xl border-2 transition ${
            inStoreMode ? 'h-12 w-12' : 'h-7 w-7'
          } ${
            item.checked
              ? 'animate-check-pop border-emerald-500 bg-emerald-500 text-white'
              : 'border-zinc-300 hover:border-emerald-500 dark:border-zinc-600'
          }`}
        >
          {item.checked ? (
            <Check className={inStoreMode ? 'h-6 w-6' : 'h-4 w-4'} />
          ) : null}
        </button>

        {/* Optional local WebP thumbnail (REQ-23) */}
        {showPhotos && item.imageDataUrl && !compactView ? (
          <img
            src={item.imageDataUrl}
            alt={item.name}
            className="h-11 w-11 shrink-0 rounded-xl border border-zinc-200 object-cover dark:border-zinc-700"
          />
        ) : null}

        {/* Content (tap to edit when not in In-Store Mode) */}
        <div
          role={!inStoreMode ? 'button' : undefined}
          tabIndex={!inStoreMode ? 0 : undefined}
          onClick={() => {
            if (inStoreMode || didSwipe.current) return;
            onEdit(item);
          }}
          onKeyDown={(e) => {
            if (inStoreMode) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEdit(item);
            }
          }}
          className={`min-w-0 flex-1 ${!inStoreMode ? 'cursor-pointer' : ''}`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`truncate font-semibold ${
                inStoreMode ? 'text-base' : 'text-sm'
              } ${item.checked ? 'line-through text-zinc-500' : ''}`}
            >
              {item.name}
            </span>

            {!compactView ? (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                style={{ backgroundColor: visual.color }}
              >
                <CategoryIcon className="h-3 w-3" />
                <span>{categoryLabel}</span>
              </span>
            ) : null}

            {hasDiscountOrPromo ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                <Percent className="h-2.5 w-2.5" />
                {item.promoPrice != null
                  ? formatCurrency(item.promoPrice, currency, language)
                  : `-${item.discountPercent}%`}
              </span>
            ) : null}

            {showSplit && onToggleSplit && !inStoreMode ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSplit(item);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  item.splitTag === 'personal'
                    ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300'
                    : 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                }`}
              >
                <Users className="h-2.5 w-2.5" />
                <span>
                  {item.splitTag === 'personal'
                    ? isSq
                      ? 'Personale'
                      : 'Personal'
                    : isSq
                      ? 'Përbashkët'
                      : 'Shared'}
                </span>
              </button>
            ) : null}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="tabular-nums font-medium">
              {formatQuantity(item.quantity)} {unitLabel}
            </span>
            {showPrices && effectiveUnitPrice > 0 ? (
              <span className="tabular-nums">
                • {formatCurrency(effectiveUnitPrice, currency, language)}/{unitLabel}
              </span>
            ) : null}
            {showNotes && !compactView && item.notes ? (
              <span className="truncate italic text-zinc-400">
                — {item.notes}
              </span>
            ) : null}
          </div>
        </div>

        {/* Right: Stepper + Line Total + Edit/Delete */}
        <div className="flex shrink-0 items-center gap-1.5">
          {!inStoreMode ? (
            <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/80">
              {canDecrement ? (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    onStepQuantity(item, -1);
                  }}
                  aria-label="-"
                  className="p-1.5 text-zinc-600 hover:text-zinc-900 dark:text-zinc-300"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <span className="min-w-[1.5rem] px-1 text-center text-xs font-bold tabular-nums">
                {formatQuantity(item.quantity)}
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  onStepQuantity(item, 1);
                }}
                aria-label="+"
                className="p-1.5 text-zinc-600 hover:text-zinc-900 dark:text-zinc-300"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          {showPrices ? (
            <div className="min-w-[4.2rem] text-right text-sm font-bold tabular-nums">
              {formatCurrency(lineTotal, currency, language)}
            </div>
          ) : null}

          {!inStoreMode ? (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={isSq ? 'Edito' : 'Edit'}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic([10, 20, 10]);
                  onDelete(item);
                }}
                aria-label={isSq ? 'Fshi' : 'Delete'}
                className="hidden rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-600 sm:inline-flex"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Toaster, toast } from 'sonner';
import {
  CatalogItemModal,
  type CatalogItemPayload,
} from './components/CatalogItemModal';
import { ConfirmModal } from './components/ConfirmModal';
import { EditCartModal, type EditCartPayload } from './components/EditCartModal';
import {
  EditItemModal,
  type SaveItemPayload,
} from './components/EditItemModal';
import {
  FinishCartModal,
  type FinishCartPayload,
} from './components/FinishCartModal';
import { HistoryTab } from './components/HistoryTab';
import { InstallAppButton } from './components/InstallAppButton';
import { FeatureProvider } from './features/settings/FeatureContext';
import { ErrorBoundary } from './shared/components/ErrorBoundary';
import { PwaUpdateBanner } from './shared/components/PwaUpdateBanner';
import {
  APP_ID,
  CURRENCIES,
  DEFAULT_SETTINGS,
  GROCERY_CATEGORIES,
  SETTINGS_ID,
  db,
  type CatalogItem,
  type Currency,
  type GroceryCategory,
  type GroceryItem,
  type GrocerySettings,
  type ShoppingCart as ShoppingCartRecord,
} from './db';
import { appTranslations } from './i18n';
import {
  addSmartGroceryItem,
  archiveItemsToCart,
  computeCheckoutSummary,
  copyCartToActiveList,
  formatCurrency,
  formatQuantity,
  getLineTotal,
  getUniqueStoreNames,
  normalizeItemName,
  upsertCatalogItem,
} from './utils/grocery';

type ActiveTab = 'list' | 'history' | 'catalog';

function GroceryListContent() {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const inputRef = useRef<HTMLInputElement>(null);

  const itemsRaw = useLiveQuery(() => db.items.toArray(), []);
  const catalogRaw = useLiveQuery(() => db.catalog.toArray(), []);
  const cartsRaw = useLiveQuery(
    () => db.carts.orderBy('completedAt').reverse().toArray(),
    [],
  );
  const settingsRaw = useLiveQuery(() => db.settings.get(SETTINGS_ID), []);

  const allItems = useMemo(() => itemsRaw ?? [], [itemsRaw]);
  const allCarts = useMemo(() => cartsRaw ?? [], [cartsRaw]);
  const storeSuggestions = useMemo(
    () => getUniqueStoreNames(allCarts),
    [allCarts],
  );
  const allCatalog = useMemo(() => {
    const list = catalogRaw ?? [];
    return [...list].sort(
      (a, b) =>
        b.useCount - a.useCount || b.lastUsedAt.localeCompare(a.lastUsedAt),
    );
  }, [catalogRaw]);
  const settings: GrocerySettings = useMemo(
    () => settingsRaw ?? DEFAULT_SETTINGS,
    [settingsRaw],
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('list');
  const [quickInput, setQuickInput] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isCartExpanded, setIsCartExpanded] = useState(true);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | GroceryCategory
  >('all');

  const [itemModalState, setItemModalState] = useState<{
    mode: 'create' | 'edit';
    item: GroceryItem | null;
    initialName?: string;
    initialCatalog?: CatalogItem;
  } | null>(null);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [isFinishCartOpen, setIsFinishCartOpen] = useState(false);
  const [editingCart, setEditingCart] = useState<ShoppingCartRecord | null>(
    null,
  );
  const [deletingCart, setDeletingCart] = useState<ShoppingCartRecord | null>(
    null,
  );

  const [catalogModalMode, setCatalogModalMode] = useState<
    'closed' | 'create' | 'edit'
  >('closed');
  const [editingCatalogItem, setEditingCatalogItem] =
    useState<CatalogItem | null>(null);
  const [deletingCatalogItem, setDeletingCatalogItem] =
    useState<CatalogItem | null>(null);

  const persistSettings = async (patch: Partial<GrocerySettings>) => {
    await db.settings.put({
      ...settings,
      ...patch,
      id: SETTINGS_ID,
    });
  };

  const summary = useMemo(() => computeCheckoutSummary(allItems), [allItems]);

  const uncheckedItems = useMemo(
    () =>
      allItems
        .filter((item) => !item.checked)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [allItems],
  );

  const checkedItems = useMemo(
    () =>
      allItems
        .filter((item) => item.checked)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [allItems],
  );

  const uncheckedNormalizedNames = useMemo(
    () => new Set(uncheckedItems.map((item) => normalizeItemName(item.name))),
    [uncheckedItems],
  );

  const activeUncheckedCategories = useMemo(() => {
    const present = new Set<GroceryCategory>();
    for (const item of uncheckedItems) {
      present.add(item.category);
    }
    return GROCERY_CATEGORIES.filter((cat) => present.has(cat));
  }, [uncheckedItems]);

  const effectiveCategoryFilter =
    categoryFilter !== 'all' &&
    activeUncheckedCategories.includes(categoryFilter)
      ? categoryFilter
      : 'all';

  const visibleUncheckedItems = useMemo(
    () =>
      effectiveCategoryFilter === 'all'
        ? uncheckedItems
        : uncheckedItems.filter(
            (item) => item.category === effectiveCategoryFilter,
          ),
    [uncheckedItems, effectiveCategoryFilter],
  );

  const groupedUnchecked = useMemo(() => {
    const groups = new Map<GroceryCategory, GroceryItem[]>();
    for (const item of visibleUncheckedItems) {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return GROCERY_CATEGORIES.filter((cat) => groups.has(cat)).map((cat) => ({
      category: cat,
      items: groups.get(cat)!,
    }));
  }, [visibleUncheckedItems]);

  const autocompleteMatches = useMemo(() => {
    const query = normalizeItemName(quickInput);
    if (!query) {
      return [];
    }
    return allCatalog
      .filter((entry) => entry.normalizedName.includes(query))
      .slice(0, 6);
  }, [allCatalog, quickInput]);

  const frequentChips = useMemo(
    () =>
      allCatalog
        .filter((entry) => !uncheckedNormalizedNames.has(entry.normalizedName))
        .sort((a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt))
        .slice(0, 3),
    [allCatalog, uncheckedNormalizedNames],
  );

  const filteredCatalog = useMemo(() => {
    const query = normalizeItemName(catalogSearch);
    if (!query) {
      return allCatalog;
    }
    return allCatalog.filter(
      (entry) =>
        entry.normalizedName.includes(query) ||
        appT.categories[entry.category].toLowerCase().includes(query),
    );
  }, [allCatalog, catalogSearch, appT.categories]);

  const handleQuickAdd = async (
    rawName: string,
    fromCatalog?: CatalogItem,
  ) => {
    const cleaned = (fromCatalog?.displayName ?? rawName).trim();
    if (!cleaned) {
      return;
    }

    try {
      const { item, rememberedPrice } = await addSmartGroceryItem(
        cleaned,
        fromCatalog,
      );
      setQuickInput('');
      setIsInputFocused(false);
      if (rememberedPrice) {
        toast.success(
          appT.toastAddedWithPrice
            .replace('{name}', item.name)
            .replace(
              '{price}',
              formatCurrency(item.estimatedPrice, settings.currency, language),
            ),
        );
      } else {
        toast.success(appT.toastAdded.replace('{name}', item.name));
      }
      inputRef.current?.focus();
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleQuickFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await handleQuickAdd(quickInput);
  };

  const handleToggleChecked = async (item: GroceryItem) => {
    if (item.id === undefined) return;
    try {
      await db.items.update(item.id, { checked: !item.checked });
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleOpenCreateWithDetails = () => {
    const trimmed = quickInput.trim();
    const normalized = normalizeItemName(trimmed);
    const match = normalized
      ? allCatalog.find((entry) => entry.normalizedName === normalized)
      : undefined;

    setIsInputFocused(false);
    setItemModalState({
      mode: 'create',
      item: null,
      initialName: trimmed,
      initialCatalog: match,
    });
  };

  const handleSaveItem = async (payload: SaveItemPayload) => {
    try {
      if (payload.id !== undefined) {
        await db.transaction('rw', db.items, db.catalog, async () => {
          await db.items.update(payload.id!, {
            name: payload.name,
            quantity: payload.quantity,
            unit: payload.unit,
            estimatedPrice: payload.estimatedPrice,
            category: payload.category,
            notes: payload.notes,
          });
          await upsertCatalogItem({
            displayName: payload.name,
            price: payload.estimatedPrice,
            unit: payload.unit,
            category: payload.category,
            incrementUseCount: false,
          });
        });
        toast.success(appT.toastItemUpdated);
      } else {
        await db.transaction('rw', db.items, db.catalog, async () => {
          await db.items.add({
            name: payload.name,
            quantity: payload.quantity,
            unit: payload.unit,
            estimatedPrice: payload.estimatedPrice,
            category: payload.category,
            checked: false,
            notes: payload.notes,
            createdAt: new Date().toISOString(),
          });
          await upsertCatalogItem({
            displayName: payload.name,
            price: payload.estimatedPrice,
            unit: payload.unit,
            category: payload.category,
            incrementUseCount: true,
          });
        });
        setQuickInput('');
        if (payload.estimatedPrice > 0) {
          toast.success(
            appT.toastAddedWithPrice
              .replace('{name}', payload.name)
              .replace(
                '{price}',
                formatCurrency(
                  payload.estimatedPrice,
                  settings.currency,
                  language,
                ),
              ),
          );
        } else {
          toast.success(appT.toastAdded.replace('{name}', payload.name));
        }
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleDeleteItem = async (item: GroceryItem) => {
    if (item.id === undefined) return;
    try {
      await db.items.delete(item.id);
      toast.success(appT.toastItemDeleted);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleClearChecked = async () => {
    const ids = checkedItems
      .map((item) => item.id)
      .filter((id): id is number => id !== undefined);
    if (ids.length === 0) {
      setIsClearConfirmOpen(false);
      return;
    }
    try {
      await db.items.bulkDelete(ids);
      setIsClearConfirmOpen(false);
      toast.success(
        appT.toastClearedChecked.replace('{count}', String(ids.length)),
      );
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleUncheckAll = async () => {
    const ids = checkedItems
      .map((item) => item.id)
      .filter((id): id is number => id !== undefined);
    if (ids.length === 0) return;
    try {
      await db.transaction('rw', db.items, async () => {
        for (const id of ids) {
          await db.items.update(id, { checked: false });
        }
      });
      toast.success(appT.toastUncheckedAll);
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleSaveCatalogItem = async (payload: CatalogItemPayload) => {
    const normalizedName = normalizeItemName(payload.displayName);
    const now = new Date().toISOString();
    try {
      if (payload.existingId !== undefined) {
        await db.catalog.update(payload.existingId, {
          normalizedName,
          displayName: payload.displayName,
          lastPrice: payload.lastPrice,
          defaultUnit: payload.defaultUnit,
          category: payload.category,
          lastUsedAt: now,
        });
        toast.success(
          appT.toastCatalogUpdated.replace('{name}', payload.displayName),
        );
      } else {
        await upsertCatalogItem({
          displayName: payload.displayName,
          price: payload.lastPrice,
          unit: payload.defaultUnit,
          category: payload.category,
          incrementUseCount: false,
        });
        toast.success(
          appT.toastCatalogAdded.replace('{name}', payload.displayName),
        );
      }
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleDeleteCatalogConfirm = async () => {
    if (!deletingCatalogItem || deletingCatalogItem.id === undefined) return;
    const name = deletingCatalogItem.displayName;
    try {
      await db.catalog.delete(deletingCatalogItem.id);
      setDeletingCatalogItem(null);
      toast.success(appT.toastCatalogDeleted.replace('{name}', name));
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleFinishCart = async (payload: FinishCartPayload) => {
    try {
      const saved = await archiveItemsToCart({
        name: payload.name,
        storeName: payload.storeName,
        note: payload.note,
        currency: settings.currency,
        actualTotal: payload.actualTotal,
        itemsToArchive: payload.itemsToArchive,
      });
      setCategoryFilter('all');
      toast.success(
        appT.toastCartSaved
          .replace('{name}', saved.name)
          .replace('{count}', String(saved.itemCount)),
      );
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleSaveCartEdit = async (payload: EditCartPayload) => {
    try {
      await db.carts.update(payload.id, {
        name: payload.name,
        storeName: payload.storeName,
        note: payload.note,
        actualTotal: payload.actualTotal,
      });
      toast.success(appT.toastCartUpdated);
    } catch (error) {
      toast.error(appT.toastError);
      throw error;
    }
  };

  const handleDeleteCartConfirm = async () => {
    if (!deletingCart || deletingCart.id === undefined) return;
    const name = deletingCart.name;
    try {
      await db.carts.delete(deletingCart.id);
      setDeletingCart(null);
      toast.success(appT.toastCartDeleted.replace('{name}', name));
    } catch {
      toast.error(appT.toastError);
    }
  };

  const handleShopAgain = async (cart: ShoppingCartRecord) => {
    try {
      const count = await copyCartToActiveList(cart);
      setActiveTab('list');
      setCategoryFilter('all');
      toast.success(appT.toastShopAgain.replace('{count}', String(count)));
    } catch {
      toast.error(appT.toastError);
    }
  };

  const renderItemRow = (item: GroceryItem) => {
    const lineTotal = getLineTotal(item);
    const hasPrice = item.estimatedPrice > 0;
    const unitLabel = appT.units[item.unit];

    return (
      <li
        key={item.id}
        className={`flex min-h-[56px] items-center gap-2 rounded-2xl border px-3 py-2.5 transition-colors ${
          item.checked
            ? 'border-zinc-200/70 bg-zinc-50/70 opacity-70 dark:border-zinc-800/70 dark:bg-zinc-900/40'
            : 'border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900'
        }`}
      >
        {/* Big One-Handed Check Target */}
        <button
          type="button"
          onClick={() => handleToggleChecked(item)}
          aria-label={item.name}
          aria-pressed={item.checked}
          className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
              item.checked
                ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                : 'border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-950'
            }`}
          >
            {item.checked ? (
              <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
            ) : null}
          </span>

          <div className="min-w-0 flex-1">
            <p
              className={`truncate text-sm font-semibold sm:text-base ${
                item.checked
                  ? 'text-zinc-500 line-through dark:text-zinc-400'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {item.name}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              <span>
                {formatQuantity(item.quantity)} {unitLabel}
              </span>
              {hasPrice ? (
                <span>
                  {formatCurrency(
                    item.estimatedPrice,
                    settings.currency,
                    language,
                  )}
                  {appT.perUnitSuffix.replace('{unit}', unitLabel)}
                </span>
              ) : (
                <span className="italic text-amber-600 dark:text-amber-400">
                  {appT.tapToSetPrice}
                </span>
              )}
              {!settings.groupByCategory ? (
                <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[11px] dark:bg-zinc-800">
                  {appT.categories[item.category]}
                </span>
              ) : null}
            </div>
            {item.notes ? (
              <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                {item.notes}
              </p>
            ) : null}
          </div>
        </button>

        {/* Line Total + Compact Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          {hasPrice ? (
            <button
              type="button"
              onClick={() => setItemModalState({ mode: 'edit', item })}
              className={`rounded-lg px-1.5 py-1 text-right text-sm font-bold tabular-nums transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer ${
                item.checked
                  ? 'text-zinc-500 dark:text-zinc-400'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {formatCurrency(lineTotal, settings.currency, language)}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setItemModalState({ mode: 'edit', item })}
            aria-label={`${t.edit}: ${item.name}`}
            title={t.edit}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => handleDeleteItem(item)}
            aria-label={`${t.delete}: ${item.name}`}
            title={t.delete}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </li>
    );
  };

  const remainingLabel = appT.leftCount.replace(
    '{count}',
    String(summary.remainingCount),
  );

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db} hubUrl="../">
      <div className="space-y-5">
        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>{appT.tabList}</span>
              {summary.totalCount > 0 ? (
                <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                  {summary.remainingCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <History className="h-4 w-4" aria-hidden="true" />
              <span>{appT.tabHistory}</span>
              {allCarts.length > 0 ? (
                <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                  {allCarts.length}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>{appT.tabCatalog}</span>
              {allCatalog.length > 0 ? (
                <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                  {allCatalog.length}
                </span>
              ) : null}
            </button>
          </div>

          <select
            aria-label={appT.currencyLabel}
            value={settings.currency}
            onChange={(event) => {
              void persistSettings({
                currency: event.target.value as Currency,
              });
            }}
            className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        {activeTab === 'list' ? (
          <>
            {/* Sticky Quick-Add Bar */}
            <div className="sticky top-[61px] z-30 -mx-4 bg-zinc-50/95 px-4 pt-1 pb-2 backdrop-blur-md dark:bg-zinc-950/95">
              <div className="relative">
                <form onSubmit={handleQuickFormSubmit} className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={quickInput}
                    onChange={(event) => setQuickInput(event.target.value)}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => {
                      window.setTimeout(() => setIsInputFocused(false), 150);
                    }}
                    placeholder={appT.quickAddPlaceholder}
                    className="h-12 min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-4 text-sm text-zinc-900 shadow-xs placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                  />
                  <button
                    type="button"
                    onClick={handleOpenCreateWithDetails}
                    title={appT.addDetailsTitle}
                    aria-label={appT.addDetailsTitle}
                    className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-700 shadow-xs transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">
                      {appT.addDetailsButton}
                    </span>
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{appT.addButton}</span>
                  </button>
                </form>

                {/* Instant Autocomplete Dropdown */}
                {isInputFocused && autocompleteMatches.length > 0 ? (
                  <div className="absolute right-0 left-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
                    <div className="border-b border-zinc-100 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:border-zinc-800">
                      {appT.suggestionsLabel}
                    </div>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {autocompleteMatches.map((entry) => (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => void handleQuickAdd('', entry)}
                            className="flex min-h-[44px] w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                {entry.displayName}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                                <span>{appT.categories[entry.category]}</span>
                                <span>·</span>
                                <span>
                                  {appT.usedTimes.replace(
                                    '{count}',
                                    String(entry.useCount),
                                  )}
                                </span>
                              </div>
                            </div>
                            <span className="shrink-0 text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                              {entry.lastPrice > 0
                                ? formatCurrency(
                                    entry.lastPrice,
                                    settings.currency,
                                    language,
                                  )
                                : '—'}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              {/* Frequent Items Quick Chips */}
              {frequentChips.length > 0 ? (
                <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {appT.frequentLabel}
                  </span>
                  {frequentChips.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => void handleQuickAdd('', chip)}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <Plus className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                      <span>{chip.displayName}</span>
                      {chip.lastPrice > 0 ? (
                        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                          {formatCurrency(
                            chip.lastPrice,
                            settings.currency,
                            language,
                          )}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Checkout Summary Strip */}
            <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
              <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
                <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
                  {appT.summaryEstimated}
                </span>
                <p className="mt-1 truncate text-base font-bold tracking-tight tabular-nums sm:text-xl">
                  {formatCurrency(
                    summary.totalEstimated,
                    settings.currency,
                    language,
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
                <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 sm:text-xs">
                  {appT.summaryInCart}
                </span>
                <p className="mt-1 truncate text-base font-bold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-xl">
                  {formatCurrency(
                    summary.inCartTotal,
                    settings.currency,
                    language,
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
                <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-xs">
                  {appT.summaryRemaining}
                </span>
                <p className="mt-1 truncate text-base font-bold tracking-tight tabular-nums sm:text-xl">
                  {formatCurrency(
                    summary.remainingTotal,
                    settings.currency,
                    language,
                  )}
                </p>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {remainingLabel}
                </span>
              </div>
            </section>

            {/* List Controls */}
            {allItems.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFinishCartOpen(true)}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 sm:w-auto dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{appT.finishAndSaveCart}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void persistSettings({
                          groupByCategory: !settings.groupByCategory,
                        });
                      }}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                        settings.groupByCategory
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      {appT.groupByCategory}
                    </button>

                    {checkedItems.length > 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={handleUncheckAll}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          {appT.uncheckAll}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsClearConfirmOpen(true)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {appT.clearChecked}
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                {/* Quick Category Filter Chips */}
                {activeUncheckedCategories.length > 1 ? (
                  <div
                    className="flex items-center gap-1.5 overflow-x-auto pb-1"
                    role="group"
                    aria-label={appT.filterByCategory}
                  >
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                        effectiveCategoryFilter === 'all'
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {appT.allCategories} ({uncheckedItems.length})
                    </button>
                    {activeUncheckedCategories.map((cat) => {
                      const count = uncheckedItems.filter(
                        (item) => item.category === cat,
                      ).length;
                      const isActive = effectiveCategoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            setCategoryFilter(isActive ? 'all' : cat)
                          }
                          className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                            isActive
                              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {appT.categories[cat]} ({count})
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Shopping List Body */}
            {allItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  <ShoppingBasket className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-semibold">
                  {appT.emptyListTitle}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                  {appT.emptyListDescription}
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {visibleUncheckedItems.length > 0 ? (
                  settings.groupByCategory ? (
                    <div className="space-y-5">
                      {groupedUnchecked.map((group) => (
                        <section key={group.category} className="space-y-2">
                          <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            {appT.categories[group.category]} (
                            {group.items.length})
                          </h2>
                          <ul className="space-y-2">
                            {group.items.map(renderItemRow)}
                          </ul>
                        </section>
                      ))}
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {visibleUncheckedItems.map(renderItemRow)}
                    </ul>
                  )
                ) : null}

                {/* Collapsible In Cart / Completed Section */}
                {checkedItems.length > 0 ? (
                  <section className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setIsCartExpanded((prev) => !prev)}
                      className="flex w-full items-center justify-between rounded-xl px-1 py-1 text-xs font-semibold uppercase tracking-wider text-zinc-500 transition-colors hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {isCartExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                        {appT.inCartHeading} ({checkedItems.length})
                      </span>
                      <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(
                          summary.inCartTotal,
                          settings.currency,
                          language,
                        )}
                      </span>
                    </button>

                    {isCartExpanded ? (
                      <ul className="space-y-2">
                        {checkedItems.map(renderItemRow)}
                      </ul>
                    ) : null}
                  </section>
                ) : null}
              </div>
            )}
          </>
        ) : activeTab === 'history' ? (
          <HistoryTab
            carts={allCarts}
            defaultCurrency={settings.currency}
            storeSuggestions={storeSuggestions}
            onEditCart={(cart) => setEditingCart(cart)}
            onDeleteCart={(cart) => setDeletingCart(cart)}
            onShopAgain={handleShopAgain}
          />
        ) : (
          /* Price Memory / Catalog Tab */
          <section className="space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={catalogSearch}
                  onChange={(event) => setCatalogSearch(event.target.value)}
                  placeholder={appT.catalogSearchPlaceholder}
                  className="h-10 w-full rounded-lg border border-zinc-200 bg-white pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingCatalogItem(null);
                  setCatalogModalMode('create');
                }}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{appT.addCatalogItem}</span>
              </button>
            </div>

            {allCatalog.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  <BookOpen className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-semibold">
                  {appT.emptyCatalogTitle}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                  {appT.emptyCatalogDescription}
                </p>
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                {appT.noCatalogMatches}
              </div>
            ) : (
              <ul className="space-y-2">
                {filteredCatalog.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100 sm:text-base">
                        {entry.displayName}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">
                          {appT.categories[entry.category]}
                        </span>
                        <span>
                          {appT.usedTimes.replace(
                            '{count}',
                            String(entry.useCount),
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {entry.lastPrice > 0
                          ? `${formatCurrency(entry.lastPrice, settings.currency, language)}${appT.perUnitSuffix.replace('{unit}', appT.units[entry.defaultUnit])}`
                          : '—'}
                      </span>

                      <button
                        type="button"
                        onClick={() => void handleQuickAdd('', entry)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{appT.addToListShort}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatalogItem(entry);
                          setCatalogModalMode('edit');
                        }}
                        aria-label={`${t.edit}: ${entry.displayName}`}
                        title={t.edit}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingCatalogItem(entry)}
                        aria-label={`${t.delete}: ${entry.displayName}`}
                        title={t.delete}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      {itemModalState ? (
        <EditItemModal
          key={
            itemModalState.mode === 'edit'
              ? `edit-${itemModalState.item?.id}`
              : `create-${itemModalState.initialName ?? ''}`
          }
          item={itemModalState.item}
          initialName={itemModalState.initialName}
          initialDefaults={
            itemModalState.initialCatalog
              ? {
                  unit: itemModalState.initialCatalog.defaultUnit,
                  estimatedPrice: itemModalState.initialCatalog.lastPrice,
                  category: itemModalState.initialCatalog.category,
                }
              : undefined
          }
          currency={settings.currency}
          onClose={() => setItemModalState(null)}
          onSave={handleSaveItem}
        />
      ) : null}

      {catalogModalMode !== 'closed' ? (
        <CatalogItemModal
          key={
            catalogModalMode === 'edit'
              ? `edit-${editingCatalogItem?.id}`
              : 'create-catalog'
          }
          initialItem={
            catalogModalMode === 'edit' ? editingCatalogItem : null
          }
          currency={settings.currency}
          onClose={() => setCatalogModalMode('closed')}
          onSave={handleSaveCatalogItem}
        />
      ) : null}

      <ConfirmModal
        isOpen={isClearConfirmOpen}
        title={appT.clearCheckedTitle}
        description={appT.clearCheckedDescription.replace(
          '{count}',
          String(checkedItems.length),
        )}
        confirmLabel={appT.clearCheckedConfirm}
        onCancel={() => setIsClearConfirmOpen(false)}
        onConfirm={handleClearChecked}
      />

      <ConfirmModal
        isOpen={deletingCatalogItem !== null}
        title={appT.deleteCatalogTitle}
        description={appT.deleteCatalogDescription.replace(
          '{name}',
          deletingCatalogItem?.displayName ?? '',
        )}
        confirmLabel={t.delete}
        onCancel={() => setDeletingCatalogItem(null)}
        onConfirm={handleDeleteCatalogConfirm}
      />

      {isFinishCartOpen ? (
        <FinishCartModal
          items={allItems}
          currency={settings.currency}
          storeSuggestions={storeSuggestions}
          onClose={() => setIsFinishCartOpen(false)}
          onConfirm={handleFinishCart}
        />
      ) : null}

      {editingCart ? (
        <EditCartModal
          key={`edit-cart-${editingCart.id}`}
          cart={editingCart}
          storeSuggestions={storeSuggestions}
          onClose={() => setEditingCart(null)}
          onSave={handleSaveCartEdit}
        />
      ) : null}

      <ConfirmModal
        isOpen={deletingCart !== null}
        title={appT.deleteCartTitle}
        description={appT.deleteCartDescription.replace(
          '{name}',
          deletingCart?.name ?? '',
        )}
        confirmLabel={t.delete}
        onCancel={() => setDeletingCart(null)}
        onConfirm={handleDeleteCartConfirm}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <FeatureProvider>
          <GroceryListContent />
          <InstallAppButton />
          <PwaUpdateBanner />
          <Toaster position="bottom-center" richColors />
        </FeatureProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChefHat,
  History,
  ListPlus,
  Package,
  PartyPopper,
  RotateCcw,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  APP_ID,
  db,
  type CatalogItem,
  type GroceryCategory,
  type GroceryItem,
  type ItemUnit,
  type ShoppingCart as ShoppingCartRecord,
} from './db';
import { AisleOrderModal } from './features/catalog/AisleOrderModal';
import { CatalogTabView } from './features/catalog/CatalogTabView';
import { ListSwitcherBar } from './features/multi-list/ListSwitcherBar';
import { FeatureProvider, useFeatures } from './features/settings/FeatureContext';
import { OnboardingModal } from './features/settings/OnboardingModal';
import { SettingsModal } from './features/settings/SettingsModal';

const SpendingDashboard = lazy(() => import('./features/history-analytics/SpendingDashboard'));
const RecipesAndMealPlannerTab = lazy(() => import('./features/recipes-meals/RecipesAndMealPlannerTab'));
const PantryAndLoyaltyTab = lazy(() => import('./features/pantry-loyalty/PantryAndLoyaltyTab'));
const ProToolsTab = lazy(() => import('./features/tools/ProToolsTab'));
const BarcodeScannerModal = lazy(() => import('./features/tools/BarcodeScannerModal'));
import {
  AdvancedFilterBar,
  type QuickFilterMode,
} from './features/shopping-list/AdvancedFilterBar';
import { StickySummaryHeader } from './features/shopping-list/StickySummaryHeader';
import { SwipeableGroceryRow } from './features/shopping-list/SwipeableGroceryRow';
import { ThumbQuickAddBar } from './features/shopping-list/ThumbQuickAddBar';
import { ShareListModal } from './features/tools/ShareListModal';
import { appTranslations } from './i18n';
import {
  DynamicBottomNav,
  type AppTab,
} from './shared/components/DynamicBottomNav';
import { ErrorBoundary } from './shared/components/ErrorBoundary';
import { PwaUpdateBanner } from './shared/components/PwaUpdateBanner';
import { triggerHaptic } from './shared/hooks/useHaptics';
import { useWakeLock } from './shared/hooks/useWakeLock';
import { decodeShareHash } from './shared/utils/shareCodec';
import type { SmartParseResult } from './shared/utils/smartParser';
import {
  addOrMergeListItem,
  archiveItemsToCart,
  computeCheckoutSummary,
  copyCartToActiveList,
  copyTemplateToList,
  formatCurrency,
  normalizeItemName,
  recordStorePricesToCatalog,
  roundMoney,
  upsertCatalogItem,
} from './utils/grocery';

function GroceryListContent() {
  const { language, t } = useLanguage();
  const isSq = language === 'sq';
  const appT = useAppTranslations(appTranslations);
  const { settings, flags, updateSettings } = useFeatures();

  const [activeTab, setActiveTab] = useState<AppTab>('list');
  const [inStoreMode, setInStoreMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [aisleModalOpen, setAisleModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<QuickFilterMode>('all');

  const [editingItem, setEditingItem] = useState<GroceryItem | null>(null);
  const [addItemModalOpen, setAddItemModalOpen] = useState(false);
  const [addItemInitialName, setAddItemInitialName] = useState<string | undefined>(
    undefined,
  );
  const [editingCatalog, setEditingCatalog] = useState<CatalogItem | null>(null);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [editingCart, setEditingCart] = useState<ShoppingCartRecord | null>(null);
  const [deletingCart, setDeletingCart] = useState<ShoppingCartRecord | null>(null);

  const quickAddInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { wakeLockActive } = useWakeLock(inStoreMode);

  const lists = useLiveQuery(() => db.lists.orderBy('sortOrder').toArray(), []) ?? [];
  const categories =
    useLiveQuery(() => db.categories.orderBy('aisleOrder').toArray(), []) ?? [];
  const allItems = useLiveQuery(() => db.items.toArray(), []) ?? [];
  const catalog =
    useLiveQuery(() => db.catalog.orderBy('useCount').reverse().toArray(), []) ??
    [];
  const carts =
    useLiveQuery(() => db.carts.orderBy('completedAt').reverse().toArray(), []) ??
    [];

  const activeList = useMemo(() => {
    const regular = lists.filter((l) => !l.isTemplate);
    return (
      regular.find((l) => l.id === settings.activeListId) ??
      regular[0] ??
      lists[0]
    );
  }, [lists, settings.activeListId]);

  const activeListId = activeList?.id ?? 1;

  // Auto-import shared URL hash (#import=...) (REQ-09)
  useEffect(() => {
    const payload = decodeShareHash(window.location.hash);
    if (!payload) return;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    (async () => {
      const targetId = activeListId;
      for (const it of payload.items) {
        await addOrMergeListItem({
          listId: targetId,
          name: it.n,
          quantity: it.q || 1,
          unit: (it.u as ItemUnit) || 'pcs',
          estimatedPrice: it.p || 0,
          category: (it.c as GroceryCategory) || 'other',
          notes: it.nt,
        });
      }
      toast.success(
        isSq
          ? `U importuan ${payload.items.length} produkte nga "${payload.name}"`
          : `Imported ${payload.items.length} items from "${payload.name}"`,
      );
    })();
  }, [activeListId, isSq]);

  // Desktop keyboard shortcuts (REQ-56): N = quick add, / = search, Esc = close modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setShareOpen(false);
        setEditingItem(null);
        setAddItemModalOpen(false);
        setEditingCatalog(null);
        setFinishModalOpen(false);
        return;
      }
      if (inInput) return;

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setActiveTab('list');
        quickAddInputRef.current?.focus();
      } else if (e.key === '/') {
        e.preventDefault();
        setActiveTab('list');
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const listItems = useMemo(() => {
    if (!flags.enableMultiList) {
      return allItems;
    }
    return allItems.filter(
      (item) => (item.listId ?? activeListId) === activeListId,
    );
  }, [allItems, activeListId, flags.enableMultiList]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listItems.filter((item) => {
      if (filterMode === 'unchecked' && item.checked) return false;
      if (filterMode === 'unpriced' && item.estimatedPrice > 0) return false;
      if (filterMode === 'withNotes' && !item.notes?.trim()) return false;
      if (q) {
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesNotes = (item.notes ?? '').toLowerCase().includes(q);
        if (!matchesName && !matchesNotes) return false;
      }
      return true;
    });
  }, [listItems, searchQuery, filterMode]);

  const aisleOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    categories.forEach((c, idx) => map.set(c.key, c.aisleOrder ?? idx));
    return map;
  }, [categories]);

  const groupedUnchecked = useMemo(() => {
    const unchecked = filteredItems.filter((i) => !i.checked);
    if (!settings.groupByCategory) {
      return [{ category: 'all', items: unchecked }];
    }
    const groups = new Map<string, GroceryItem[]>();
    for (const item of unchecked) {
      const arr = groups.get(item.category) ?? [];
      arr.push(item);
      groups.set(item.category, arr);
    }
    return Array.from(groups.entries())
      .sort(
        (a, b) =>
          (aisleOrderMap.get(a[0]) ?? 99) - (aisleOrderMap.get(b[0]) ?? 99),
      )
      .map(([category, items]) => ({ category, items }));
  }, [filteredItems, settings.groupByCategory, aisleOrderMap]);

  const checkedItems = useMemo(
    () => filteredItems.filter((i) => i.checked),
    [filteredItems],
  );

  const summary = useMemo(() => {
    const base = computeCheckoutSummary(listItems);
    if (flags.enableDiscountsAndTax && settings.taxEnabled && settings.taxRate) {
      const multiplier = 1 + settings.taxRate / 100;
      return {
        ...base,
        totalEstimated: roundMoney(base.totalEstimated * multiplier),
        inCartTotal: roundMoney(base.inCartTotal * multiplier),
        remainingTotal: roundMoney(base.remainingTotal * multiplier),
      };
    }
    return base;
  }, [listItems, flags.enableDiscountsAndTax, settings.taxEnabled, settings.taxRate]);

  const storeSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const c of carts) {
      if (c.storeName?.trim()) set.add(c.storeName.trim());
    }
    return Array.from(set);
  }, [carts]);

  const getCategoryLabel = (key: string) => {
    const custom = categories.find((c) => c.key === key);
    if (custom) return isSq ? custom.labelSq : custom.labelEn;
    return (appT.categories as Record<string, string>)[key] ?? key;
  };

  const getUnitLabel = (unit: string) =>
    (appT.units as Record<string, string>)[unit] ?? unit;

  // Handlers
  const handleAddParsed = async (parsed: SmartParseResult) => {
    const res = await addOrMergeListItem({
      listId: activeListId,
      name: parsed.name,
      quantity: parsed.quantity,
      unit: parsed.unit,
      estimatedPrice: parsed.estimatedPrice,
      category: parsed.suggestedCategory,
    });
    if (res.merged) {
      toast.success(
        isSq
          ? `U bashkua sasia: ${res.item.name} (${res.item.quantity} ${res.item.unit})`
          : `Merged quantity: ${res.item.name} (${res.item.quantity} ${res.item.unit})`,
      );
    }
  };

  const handleToggleChecked = async (item: GroceryItem) => {
    if (!item.id) return;
    await db.items.update(item.id, {
      checked: !item.checked,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleStepQuantity = async (item: GroceryItem, delta: number) => {
    if (!item.id) return;
    const step =
      item.unit === 'kg' || item.unit === 'L'
        ? 0.5
        : item.unit === 'g'
          ? 100
          : 1;
    const minQty = item.unit === 'g' ? 50 : step;
    const nextQty = roundMoney(Math.max(minQty, item.quantity + delta * step));
    await db.items.update(item.id, {
      quantity: nextQty,
      updatedAt: new Date().toISOString(),
    });
  };

  // REQ-45: Actionable Undo Toast (no confirmation dialog on single delete)
  const handleDeleteItem = async (item: GroceryItem) => {
    if (!item.id) return;
    const backup = { ...item };
    await db.items.delete(item.id);
    toast(isSq ? `U fshi "${item.name}"` : `Deleted "${item.name}"`, {
      duration: 5000,
      action: {
        label: isSq ? 'Rikthe (Undo)' : 'Undo',
        onClick: async () => {
          const copy = { ...backup };
          delete copy.id;
          await db.items.add(copy);
        },
      },
    });
  };

  const handleOpenAddItemModal = (initialName?: string) => {
    setAddItemInitialName(initialName);
    setAddItemModalOpen(true);
  };

  const handleSaveItem = async (payload: SaveItemPayload) => {
    const now = new Date().toISOString();
    if (payload.id) {
      await db.items.update(payload.id, {
        name: payload.name,
        quantity: payload.quantity,
        unit: payload.unit,
        estimatedPrice: payload.estimatedPrice,
        category: payload.category,
        notes: payload.notes,
        discountPercent: payload.discountPercent,
        promoPrice: payload.promoPrice,
        imageDataUrl: payload.imageDataUrl,
        updatedAt: now,
      });
      await upsertCatalogItem({
        displayName: payload.name,
        price: payload.estimatedPrice,
        unit: payload.unit,
        category: payload.category,
        incrementUseCount: false,
      });
      setEditingItem(null);
      toast.success(isSq ? 'Produkti u ruajt' : 'Item saved');
    } else {
      await db.items.add({
        listId: activeListId,
        name: payload.name,
        quantity: payload.quantity,
        unit: payload.unit,
        estimatedPrice: payload.estimatedPrice,
        category: payload.category,
        checked: false,
        notes: payload.notes,
        discountPercent: payload.discountPercent,
        promoPrice: payload.promoPrice,
        imageDataUrl: payload.imageDataUrl,
        splitTag: 'shared',
        sortOrder: listItems.length,
        createdAt: now,
        updatedAt: now,
      });
      await upsertCatalogItem({
        displayName: payload.name,
        price: payload.estimatedPrice,
        unit: payload.unit,
        category: payload.category,
        incrementUseCount: true,
      });
      setAddItemModalOpen(false);
      setAddItemInitialName(undefined);
      toast.success(isSq ? `"${payload.name}" u shtua në listë` : `Added "${payload.name}" to list`);
    }
  };

  const handleToggleSplit = async (item: GroceryItem) => {
    if (!item.id) return;
    await db.items.update(item.id, {
      splitTag: item.splitTag === 'personal' ? 'shared' : 'personal',
    });
  };

  const handleFinishCart = async (payload: FinishCartPayload) => {
    const itemsToArchive = payload.itemsToArchive;
    if (itemsToArchive.length === 0) return;

    await archiveItemsToCart({
      name: payload.name,
      storeName: payload.storeName,
      note: payload.note,
      currency: settings.currency,
      actualTotal: payload.actualTotal,
      itemsToArchive,
    });
    await recordStorePricesToCatalog(itemsToArchive, payload.storeName);

    setFinishModalOpen(false);
    triggerHaptic([15, 40, 15]);
    toast.success(
      isSq
        ? `Shporta "${payload.name}" u arkivua!`
        : `Cart "${payload.name}" archived!`,
    );
  };

  const handleCopyCartToList = async (cart: ShoppingCartRecord) => {
    const count = await copyCartToActiveList(cart);
    // Ensure copied items belong to activeListId
    const latest = await db.items.toArray();
    for (const it of latest) {
      if (!it.listId && it.id) {
        await db.items.update(it.id, { listId: activeListId });
      }
    }
    toast.success(
      isSq
        ? `U shtuan ${count} produkte nga "${cart.name}"`
        : `Added ${count} items from "${cart.name}"`,
    );
    setActiveTab('list');
  };

  const handleSaveCartEdit = async (payload: EditCartPayload) => {
    if (!editingCart?.id) return;
    await db.carts.update(editingCart.id, {
      name: payload.name,
      storeName: payload.storeName,
      note: payload.note,
      actualTotal: payload.actualTotal,
    });
    setEditingCart(null);
  };

  const handleDeleteCartConfirm = async () => {
    if (!deletingCart?.id) return;
    await db.carts.delete(deletingCart.id);
    setDeletingCart(null);
  };

  const handleSaveCatalog = async (payload: CatalogItemPayload) => {
    if (editingCatalog?.id) {
      await db.catalog.update(editingCatalog.id, {
        normalizedName: normalizeItemName(payload.displayName),
        displayName: payload.displayName,
        lastPrice: payload.lastPrice,
        defaultUnit: payload.defaultUnit,
        category: payload.category,
      });
      toast.success(isSq ? 'Katalogu u përditësua' : 'Catalog item updated');
    } else {
      await upsertCatalogItem({
        displayName: payload.displayName,
        price: payload.lastPrice,
        unit: payload.defaultUnit,
        category: payload.category,
        incrementUseCount: false,
      });
      toast.success(isSq ? 'U shtua në katalog' : 'Added to catalog');
    }
    setEditingCatalog(null);
  };

  const handleDeleteCatalog = async (entry: CatalogItem) => {
    if (!entry.id) return;
    const backup = { ...entry };
    await db.catalog.delete(entry.id);
    toast(isSq ? `U fshi "${entry.displayName}"` : `Deleted "${entry.displayName}"`, {
      duration: 5000,
      action: {
        label: isSq ? 'Rikthe (Undo)' : 'Undo',
        onClick: async () => {
          const copy = { ...backup };
          delete copy.id;
          await db.catalog.add(copy);
        },
      },
    });
  };

  const handleQuickAddFromCatalog = async (entry: CatalogItem) => {
    triggerHaptic(10);
    await addOrMergeListItem({
      listId: activeListId,
      name: entry.displayName,
      quantity: 1,
      unit: entry.defaultUnit,
      estimatedPrice: entry.lastPrice,
      category: entry.category,
    });
    toast.success(`+ ${entry.displayName}`);
  };

  const handleToggleFavorite = async (entry: CatalogItem) => {
    if (!entry.id) return;
    await db.catalog.update(entry.id, { isFavorite: !entry.isFavorite });
  };

  const allCompleted =
    listItems.length > 0 && summary.checkedCount === summary.totalCount;

  const desktopTabs: { id: AppTab; label: string; icon: typeof ShoppingBasket }[] =
    useMemo(
      () => [
        { id: 'list', label: isSq ? 'Lista Aktive' : 'Active List', icon: ShoppingBasket },
        { id: 'catalog', label: isSq ? 'Katalogu' : 'Catalog', icon: BookOpen },
        { id: 'history', label: isSq ? 'Historiku' : 'History', icon: History },
        ...(flags.enableAnalytics
          ? [{ id: 'analytics' as AppTab, label: isSq ? 'Analitika' : 'Analytics', icon: BarChart3 }]
          : []),
        ...(flags.enableRecipes
          ? [{ id: 'recipes' as AppTab, label: isSq ? 'Receta' : 'Recipes', icon: ChefHat }]
          : []),
        ...(flags.enablePantry || flags.enableLoyaltyCards
          ? [{ id: 'pantry' as AppTab, label: isSq ? 'Qilari & Kartela' : 'Pantry & Cards', icon: Package }]
          : []),
        ...(flags.preset === 'pro' || flags.enableDiscountsAndTax || flags.enableQuickSplit
          ? [{ id: 'tools' as AppTab, label: isSq ? 'Vegla Pro' : 'Pro Tools', icon: Wrench }]
          : []),
      ],
      [
        isSq,
        flags.enableAnalytics,
        flags.enableRecipes,
        flags.enablePantry,
        flags.enableLoyaltyCards,
        flags.preset,
        flags.enableDiscountsAndTax,
        flags.enableQuickSplit,
      ],
    );

  // Fall back to 'list' if the active tab is disabled via Settings
  const effectiveActiveTab: AppTab = desktopTabs.some(
    (tab) => tab.id === activeTab,
  )
    ? activeTab
    : 'list';

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db}>
      <div className="pb-36 sm:pb-24">
        {/* Sticky Summary Header (REQ-40, REQ-31, REQ-36) */}
        <StickySummaryHeader
          checkedCount={summary.checkedCount}
          totalCount={summary.totalCount}
          inCartTotal={summary.inCartTotal}
          totalEstimated={summary.totalEstimated}
          budgetLimit={activeList?.budgetLimit ?? null}
          currency={settings.currency}
          showPrices={flags.enablePrices}
          inStoreMode={inStoreMode}
          wakeLockActive={wakeLockActive}
          compactView={Boolean(settings.compactView)}
          onToggleInStore={() => {
            triggerHaptic(12);
            setInStoreMode((prev) => !prev);
            setActiveTab('list');
          }}
          onToggleCompact={() =>
            updateSettings({ compactView: !settings.compactView })
          }
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenShare={() => setShareOpen(true)}
        />

        {/* Desktop Tab Bar */}
        {!inStoreMode ? (
          <div className="mb-4 hidden items-center gap-1.5 overflow-x-auto sm:flex">
            {desktopTabs.map((tab) => {
              const Icon = tab.icon;
              const active = effectiveActiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'btn-accent shadow-xs'
                      : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* ACTIVE LIST TAB (with Desktop Split-View REQ-46) */}
        {effectiveActiveTab === 'list' ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={inStoreMode ? 'lg:col-span-12' : 'space-y-4 lg:col-span-8'}>
              {!inStoreMode ? (
                <ListSwitcherBar
                  lists={lists}
                  activeListId={activeListId}
                  onSelectList={(id) => updateSettings({ activeListId: id })}
                  totalEstimated={summary.totalEstimated}
                  currency={settings.currency}
                  showMultiList={flags.enableMultiList}
                  showBudget={flags.enableBudget}
                  showPrices={flags.enablePrices}
                  onRefillFromTemplate={async (tplId) => {
                    const count = await copyTemplateToList(tplId, activeListId);
                    toast.success(
                      isSq
                        ? `U shtuan ${count} produkte nga shablloni`
                        : `Added ${count} items from template`,
                    );
                  }}
                />
              ) : null}

              {!inStoreMode ? (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <AdvancedFilterBar
                      searchQuery={searchQuery}
                      onSearchChange={setSearchQuery}
                      filterMode={filterMode}
                      onFilterModeChange={setFilterMode}
                      searchInputRef={searchInputRef}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenAddItemModal()}
                    className="btn-accent inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    <ListPlus className="h-4 w-4" />
                    <span>{isSq ? 'Shto me formë' : 'Add with form'}</span>
                  </button>
                </div>
              ) : null}

              {/* 100% Completion Celebration Banner (REQ-48) */}
              {allCompleted ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
                  <div className="flex items-center gap-2.5">
                    <PartyPopper className="h-6 w-6 text-emerald-500" />
                    <div>
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                        {isSq
                          ? '100% e përfunduar! Të gjitha produktet janë në shportë.'
                          : '100% Complete! All items are in your cart.'}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {isSq
                          ? 'Arkivo shportën për ta ruajtur në historik dhe analitikë.'
                          : 'Archive this cart to save it to your history & analytics.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFinishModalOpen(true)}
                    className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isSq ? 'Arkivo Shportën' : 'Archive Cart'}</span>
                  </button>
                </div>
              ) : null}

              {/* Actionable Empty State (REQ-38) */}
              {listItems.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-zinc-300 bg-white/60 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                  <ShoppingCart className="mx-auto mb-3 h-10 w-10 text-emerald-500/70" />
                  <h3 className="text-base font-bold">
                    {isSq ? 'Lista është bosh' : 'Your list is empty'}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    {isSq
                      ? 'Shkruaj poshtë (p.sh. "2 kg mollë 1.50") ose shto shpejt nga:'
                      : 'Type below (e.g. "2 kg apples 1.50") or quickly fill from:'}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAddItemModal()}
                      className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                    >
                      <ListPlus className="h-3.5 w-3.5" />
                      <span>{isSq ? 'Shto me formë' : 'Add with form'}</span>
                    </button>
                    {catalog.some((c) => c.isFavorite) ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const favs = catalog.filter((c) => c.isFavorite);
                          for (const f of favs) {
                            await handleQuickAddFromCatalog(f);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300"
                      >
                        <Star className="h-3.5 w-3.5" />
                        <span>{isSq ? 'Shto Të Preferuarat' : 'Add Favorites'}</span>
                      </button>
                    ) : null}
                    {carts[0] ? (
                      <button
                        type="button"
                        onClick={() => handleCopyCartToList(carts[0])}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>
                          {isSq
                            ? `Përsërit "${carts[0].name}"`
                            : `Reorder "${carts[0].name}"`}
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Unchecked grouped by Aisle Order */}
                  {groupedUnchecked.map((group) => (
                    <div key={group.category} className="space-y-2">
                      {settings.groupByCategory && group.category !== 'all' ? (
                        <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          {getCategoryLabel(group.category)} ({group.items.length})
                        </h3>
                      ) : null}
                      <div className="space-y-1.5">
                        {group.items.map((item) => (
                          <SwipeableGroceryRow
                            key={item.id}
                            item={item}
                            currency={settings.currency}
                            categoryLabel={getCategoryLabel(item.category)}
                            unitLabel={getUnitLabel(item.unit)}
                            inStoreMode={inStoreMode}
                            compactView={Boolean(settings.compactView)}
                            showPrices={flags.enablePrices}
                            showNotes={flags.enableNotesField}
                            showDiscounts={flags.enableDiscountsAndTax}
                            showSplit={flags.enableQuickSplit}
                            showPhotos={flags.enableItemPhotos}
                            onToggleChecked={handleToggleChecked}
                            onStepQuantity={handleStepQuantity}
                            onEdit={setEditingItem}
                            onDelete={handleDeleteItem}
                            onToggleSplit={handleToggleSplit}
                          />
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Checked items section */}
                  {checkedItems.length > 0 ? (
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                          {isSq ? 'Në shportë' : 'In cart'} ({checkedItems.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => setFinishModalOpen(true)}
                          className="btn-accent inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {isSq ? 'Përfundo Blerjen' : 'Finish Shopping'}
                          </span>
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {checkedItems.map((item) => (
                          <SwipeableGroceryRow
                            key={item.id}
                            item={item}
                            currency={settings.currency}
                            categoryLabel={getCategoryLabel(item.category)}
                            unitLabel={getUnitLabel(item.unit)}
                            inStoreMode={inStoreMode}
                            compactView={Boolean(settings.compactView)}
                            showPrices={flags.enablePrices}
                            showNotes={flags.enableNotesField}
                            showDiscounts={flags.enableDiscountsAndTax}
                            showSplit={flags.enableQuickSplit}
                            showPhotos={flags.enableItemPhotos}
                            onToggleChecked={handleToggleChecked}
                            onStepQuantity={handleStepQuantity}
                            onEdit={setEditingItem}
                            onDelete={handleDeleteItem}
                            onToggleSplit={handleToggleSplit}
                          />
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {/* Desktop Split-View Quick-Pick Sidebar (REQ-46, REQ-44) */}
            {!inStoreMode ? (
              <aside className="hidden space-y-3 lg:col-span-4 lg:block">
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                  <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                    {isSq ? 'Quick-Pick (Më të përdorurat)' : 'Quick-Pick (Most Used)'}
                  </h3>
                  {catalog.length === 0 ? (
                    <p className="text-xs text-zinc-400">
                      {isSq
                        ? 'Produktet që shton ruhen automatikisht këtu.'
                        : 'Items you add will appear here for 1-tap re-add.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {catalog.slice(0, 12).map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => handleQuickAddFromCatalog(entry)}
                          className="flex flex-col items-start rounded-xl border border-zinc-200 p-2.5 text-left transition hover:border-emerald-500 hover:bg-emerald-500/5 dark:border-zinc-800"
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="truncate text-xs font-semibold">
                              {entry.displayName}
                            </span>
                            {entry.isFavorite ? (
                              <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                            ) : null}
                          </div>
                          {flags.enablePrices && entry.lastPrice > 0 ? (
                            <span className="mt-1 text-[11px] text-zinc-500 tabular-nums">
                              {formatCurrency(
                                entry.lastPrice,
                                settings.currency,
                                language,
                              )}
                              /{getUnitLabel(entry.defaultUnit)}
                            </span>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </aside>
            ) : null}
          </div>
        ) : null}

        {/* CATALOG TAB */}
        {effectiveActiveTab === 'catalog' ? (
          <CatalogTabView
            catalog={catalog}
            currency={settings.currency}
            showPrices={flags.enablePrices}
            showPriceHistory={flags.enablePriceHistory}
            getCategoryLabel={getCategoryLabel}
            onQuickAdd={handleQuickAddFromCatalog}
            onToggleFavorite={handleToggleFavorite}
            onEditCatalogItem={setEditingCatalog}
            onDeleteCatalogItem={handleDeleteCatalog}
            onNewCatalogItem={() =>
              setEditingCatalog({
                normalizedName: '',
                displayName: '',
                lastPrice: 0,
                defaultUnit: 'pcs',
                category: 'other',
                useCount: 0,
                lastUsedAt: new Date().toISOString(),
              })
            }
            onOpenAisleOrder={() => setAisleModalOpen(true)}
          />
        ) : null}

        {/* HISTORY TAB */}
        {effectiveActiveTab === 'history' ? (
          <HistoryTab
            carts={carts}
            defaultCurrency={settings.currency}
            storeSuggestions={storeSuggestions}
            onShopAgain={handleCopyCartToList}
            onEditCart={setEditingCart}
            onDeleteCart={setDeletingCart}
          />
        ) : null}

        {/* ANALYTICS TAB (Lazy-Loaded REQ-14 & REQ-57) */}
        {effectiveActiveTab === 'analytics' ? (
          <Suspense
            fallback={
              <div className="rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
                {isSq ? 'Duke ngarkuar analitikën...' : 'Loading analytics...'}
              </div>
            }
          >
            <SpendingDashboard
              carts={carts}
              currency={settings.currency}
              getCategoryLabel={getCategoryLabel}
            />
          </Suspense>
        ) : null}

        {/* RECIPES & MEAL PLANNER TAB (REQ-08, REQ-24) */}
        {effectiveActiveTab === 'recipes' ? (
          <Suspense
            fallback={
              <div className="rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
                {isSq ? 'Duke ngarkuar recetat...' : 'Loading recipes...'}
              </div>
            }
          >
            <RecipesAndMealPlannerTab activeListId={activeListId} />
          </Suspense>
        ) : null}

        {/* PANTRY, SMART RESTOCK & LOYALTY CARDS TAB (REQ-18, REQ-19, REQ-20) */}
        {effectiveActiveTab === 'pantry' ? (
          <Suspense
            fallback={
              <div className="rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
                {isSq ? 'Duke ngarkuar qilarin...' : 'Loading pantry...'}
              </div>
            }
          >
            <PantryAndLoyaltyTab
              activeListId={activeListId}
              carts={carts}
              showPantry={flags.enablePantry}
              showLoyalty={flags.enableLoyaltyCards}
            />
          </Suspense>
        ) : null}

        {/* PRO TOOLS TAB (REQ-16, REQ-25, REQ-27) */}
        {effectiveActiveTab === 'tools' ? (
          <Suspense
            fallback={
              <div className="rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
                {isSq ? 'Duke ngarkuar veglat...' : 'Loading tools...'}
              </div>
            }
          >
            <ProToolsTab
              listName={activeList?.name ?? 'Lista Kryesore'}
              items={listItems}
              carts={carts}
              currency={settings.currency}
              showSplit={flags.enableQuickSplit}
            />
          </Suspense>
        ) : null}
      </div>

      {/* Thumb-Zone Quick-Add Bar (REQ-32, REQ-39) */}
      {effectiveActiveTab === 'list' ? (
        <ThumbQuickAddBar
          currency={settings.currency}
          showPrices={flags.enablePrices}
          enableVoice={flags.enableVoiceInput}
          enableBarcode={flags.enableBarcodeScanner}
          inStoreMode={inStoreMode}
          inputRef={quickAddInputRef}
          onAddParsed={handleAddParsed}
          onOpenAddModal={handleOpenAddItemModal}
          onOpenBarcodeScanner={() => setScannerOpen(true)}
        />
      ) : null}

      {/* Dynamic Bottom Navigation (REQ-37) */}
      {!inStoreMode ? (
        <DynamicBottomNav
          activeTab={effectiveActiveTab}
          onSelectTab={setActiveTab}
          flags={flags}
        />
      ) : null}

      {/* Modals */}
      <OnboardingModal />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <AisleOrderModal isOpen={aisleModalOpen} onClose={() => setAisleModalOpen(false)} categories={categories} />

      {scannerOpen ? (
        <Suspense fallback={null}>
          <BarcodeScannerModal
            isOpen={scannerOpen}
            onClose={() => setScannerOpen(false)}
            activeListId={activeListId}
          />
        </Suspense>
      ) : null}

      <ShareListModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        listName={activeList?.name ?? 'Lista Kryesore'}
        items={listItems}
      />

      {editingItem ? (
        <EditItemModal
          key={`edit-item-${editingItem.id}`}
          item={editingItem}
          currency={settings.currency}
          onClose={() => setEditingItem(null)}
          onSave={handleSaveItem}
        />
      ) : null}

      {addItemModalOpen ? (
        <EditItemModal
          key={`add-item-${addItemInitialName ?? 'blank'}`}
          item={null}
          initialName={addItemInitialName}
          currency={settings.currency}
          onClose={() => {
            setAddItemModalOpen(false);
            setAddItemInitialName(undefined);
          }}
          onSave={handleSaveItem}
        />
      ) : null}

      {editingCatalog ? (
        <CatalogItemModal
          key={`catalog-${editingCatalog.id ?? 'new'}`}
          initialItem={editingCatalog.id ? editingCatalog : null}
          currency={settings.currency}
          onClose={() => setEditingCatalog(null)}
          onSave={handleSaveCatalog}
        />
      ) : null}

      {finishModalOpen ? (
        <FinishCartModal
          items={listItems}
          currency={settings.currency}
          storeSuggestions={storeSuggestions}
          onClose={() => setFinishModalOpen(false)}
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

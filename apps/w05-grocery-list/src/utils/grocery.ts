import type { Language } from '@local-apps/ui';
import {
  GROCERY_CATEGORIES,
  ITEM_UNITS,
  db,
  type CartItemSnapshot,
  type CatalogItem,
  type Currency,
  type GroceryCategory,
  type GroceryItem,
  type ItemUnit,
  type ShoppingCart,
} from '../db';

export function normalizeItemName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getEffectiveUnitPrice(
  item: Pick<GroceryItem, 'estimatedPrice' | 'discountPercent' | 'promoPrice'>,
): number {
  const basePrice = Number.isFinite(item.estimatedPrice) ? item.estimatedPrice : 0;
  if (
    item.promoPrice != null &&
    Number.isFinite(item.promoPrice) &&
    item.promoPrice >= 0
  ) {
    return roundMoney(item.promoPrice);
  }
  if (
    item.discountPercent != null &&
    Number.isFinite(item.discountPercent) &&
    item.discountPercent > 0
  ) {
    const pct = Math.min(100, Math.max(0, item.discountPercent));
    return roundMoney(basePrice * (1 - pct / 100));
  }
  return basePrice;
}

export function getLineTotal(
  item: Pick<
    GroceryItem,
    'quantity' | 'estimatedPrice' | 'discountPercent' | 'promoPrice'
  >,
): number {
  const qty = Number.isFinite(item.quantity) ? item.quantity : 0;
  const price = getEffectiveUnitPrice(item);
  return roundMoney(qty * price);
}

export interface CheckoutSummary {
  totalEstimated: number;
  inCartTotal: number;
  remainingTotal: number;
  totalCount: number;
  checkedCount: number;
  remainingCount: number;
}

export function computeCheckoutSummary(items: GroceryItem[]): CheckoutSummary {
  let totalCents = 0;
  let inCartCents = 0;
  let checkedCount = 0;

  for (const item of items) {
    const lineCents = Math.round(getLineTotal(item) * 100);
    totalCents += lineCents;
    if (item.checked) {
      inCartCents += lineCents;
      checkedCount += 1;
    }
  }

  return {
    totalEstimated: totalCents / 100,
    inCartTotal: inCartCents / 100,
    remainingTotal: (totalCents - inCartCents) / 100,
    totalCount: items.length,
    checkedCount,
    remainingCount: items.length - checkedCount,
  };
}

export function formatCurrency(
  amount: number,
  currency: Currency,
  language: Language,
): string {
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatQuantity(qty: number): string {
  if (Number.isInteger(qty)) {
    return String(qty);
  }
  return String(Math.round(qty * 1000) / 1000);
}

export function parseDecimalInput(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) {
    return NaN;
  }
  return Number(normalized);
}

export interface UpsertCatalogParams {
  displayName: string;
  price: number;
  unit: ItemUnit;
  category: GroceryCategory;
  incrementUseCount: boolean;
}

/**
 * Inserts or updates an item in the remembered `catalog` table so the app
 * learns frequent items, default units, categories, and last known prices.
 */
export async function upsertCatalogItem({
  displayName,
  price,
  unit,
  category,
  incrementUseCount,
}: UpsertCatalogParams): Promise<void> {
  const cleanedName = displayName.trim().replace(/\s+/g, ' ');
  const normalizedName = normalizeItemName(cleanedName);
  if (!normalizedName) {
    return;
  }

  const now = new Date().toISOString();
  const safePrice = Number.isFinite(price) && price >= 0 ? roundMoney(price) : 0;

  const existing = await db.catalog
    .where('normalizedName')
    .equals(normalizedName)
    .first();

  if (existing && existing.id !== undefined) {
    await db.catalog.update(existing.id, {
      displayName: cleanedName,
      lastPrice: safePrice > 0 || !incrementUseCount ? safePrice : existing.lastPrice,
      defaultUnit: unit,
      category,
      useCount: incrementUseCount ? existing.useCount + 1 : existing.useCount,
      lastUsedAt: now,
    });
  } else {
  await db.catalog.add({
    normalizedName,
    displayName: cleanedName,
    lastPrice: safePrice,
    defaultUnit: unit,
    category,
    useCount: incrementUseCount ? 1 : 0,
    lastUsedAt: now,
  });
  }
}

/**
 * Adds an item to the shopping list, pulling last known price/unit/category
 * from `catalog` if available, and updating catalog memory.
 */
export async function addSmartGroceryItem(
  rawName: string,
  fromCatalog?: CatalogItem,
): Promise<{ item: GroceryItem; rememberedPrice: boolean }> {
  const cleanedName = (fromCatalog?.displayName ?? rawName)
    .trim()
    .replace(/\s+/g, ' ');
  const normalizedName = normalizeItemName(cleanedName);

  const match =
    fromCatalog ??
    (await db.catalog.where('normalizedName').equals(normalizedName).first());

  const newItem: GroceryItem = {
    name: match?.displayName ?? cleanedName,
    quantity: 1,
    unit: match?.defaultUnit ?? 'pcs',
    estimatedPrice: match?.lastPrice ?? 0,
    category: match?.category ?? 'other',
    checked: false,
    createdAt: new Date().toISOString(),
  };

  await db.transaction('rw', db.items, db.catalog, async () => {
    await db.items.add(newItem);
    await upsertCatalogItem({
      displayName: newItem.name,
      price: newItem.estimatedPrice,
      unit: newItem.unit,
      category: newItem.category,
      incrementUseCount: true,
    });
  });

  return {
    item: newItem,
    rememberedPrice: Boolean(match && match.lastPrice > 0),
  };
}

export function isGroceryCategory(value: string): value is GroceryCategory {
  return (GROCERY_CATEGORIES as readonly string[]).includes(value);
}

export function isItemUnit(value: string): value is ItemUnit {
  return (ITEM_UNITS as readonly string[]).includes(value);
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatDefaultCartName(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

export function formatCartDateTime(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function getUniqueStoreNames(carts: ShoppingCart[]): string[] {
  const seen = new Map<string, string>();
  for (const cart of carts) {
    const trimmed = cart.storeName?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, trimmed);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

export interface MonthlyCurrencySummary {
  currency: Currency;
  spent: number;
  estimated: number;
  diff: number;
  hasActual: boolean;
}

export interface MonthlyCartStats {
  tripCount: number;
  byCurrency: MonthlyCurrencySummary[];
}

export function computeMonthlyCartStats(
  carts: ShoppingCart[],
  referenceDate: Date = new Date(),
): MonthlyCartStats {
  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth();

  let tripCount = 0;
  const buckets = new Map<
    Currency,
    { spentCents: number; estimatedCents: number; hasActual: boolean }
  >();

  for (const cart of carts) {
    const completed = new Date(cart.completedAt);
    if (
      Number.isNaN(completed.getTime()) ||
      completed.getFullYear() !== refYear ||
      completed.getMonth() !== refMonth
    ) {
      continue;
    }

    tripCount += 1;
    const existing = buckets.get(cart.currency) ?? {
      spentCents: 0,
      estimatedCents: 0,
      hasActual: false,
    };

    const estimatedCents = Math.round(cart.estimatedTotal * 100);
    const hasCartActual =
      cart.actualTotal !== undefined && Number.isFinite(cart.actualTotal);
    const spentCents = hasCartActual
      ? Math.round(cart.actualTotal! * 100)
      : estimatedCents;

    existing.estimatedCents += estimatedCents;
    existing.spentCents += spentCents;
    if (hasCartActual) {
      existing.hasActual = true;
    }
    buckets.set(cart.currency, existing);
  }

  const byCurrency: MonthlyCurrencySummary[] = Array.from(
    buckets.entries(),
  ).map(([currency, totals]) => ({
    currency,
    spent: totals.spentCents / 100,
    estimated: totals.estimatedCents / 100,
    diff: (totals.spentCents - totals.estimatedCents) / 100,
    hasActual: totals.hasActual,
  }));

  return { tripCount, byCurrency };
}

export interface ArchiveCartParams {
  name: string;
  storeName?: string;
  note?: string;
  currency: Currency;
  actualTotal?: number;
  itemsToArchive: GroceryItem[];
}

/**
 * Atomically saves a full snapshot of the archived items into `db.carts`
 * and removes them from `db.items`.
 */
export async function archiveItemsToCart({
  name,
  storeName,
  note,
  currency,
  actualTotal,
  itemsToArchive,
}: ArchiveCartParams): Promise<ShoppingCart> {
  const snapshots: CartItemSnapshot[] = itemsToArchive.map((item) => ({
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    estimatedPrice: getEffectiveUnitPrice(item),
    category: item.category,
    notes: item.notes,
    discountPercent: item.discountPercent,
    promoPrice: item.promoPrice,
    splitTag: item.splitTag,
  }));

  const estimatedCents = itemsToArchive.reduce(
    (sum, item) => sum + Math.round(getLineTotal(item) * 100),
    0,
  );

  const cart: ShoppingCart = {
    name: name.trim(),
    storeName: storeName?.trim() || undefined,
    note: note?.trim() || undefined,
    currency,
    estimatedTotal: estimatedCents / 100,
    actualTotal:
      actualTotal !== undefined && Number.isFinite(actualTotal)
        ? roundMoney(actualTotal)
        : undefined,
    itemCount: snapshots.length,
    items: snapshots,
    completedAt: new Date().toISOString(),
  };

  const idsToDelete = itemsToArchive
    .map((item) => item.id)
    .filter((id): id is number => id !== undefined);

  await db.transaction('rw', db.carts, db.items, async () => {
    const id = await db.carts.add(cart);
    cart.id = id;
    if (idsToDelete.length > 0) {
      await db.items.bulkDelete(idsToDelete);
    }
  });

  return cart;
}

/**
 * Copies every item from a past cart snapshot back into the Active List as
 * unchecked, refreshing each item's price from Price Memory if available.
 */
export async function copyCartToActiveList(cart: ShoppingCart): Promise<number> {
  if (cart.items.length === 0) {
    return 0;
  }

  const catalogEntries = await db.catalog.toArray();
  const catalogByNormalized = new Map<string, CatalogItem>();
  for (const entry of catalogEntries) {
    catalogByNormalized.set(entry.normalizedName, entry);
  }

  const nowBase = Date.now();
  const newItems: GroceryItem[] = cart.items.map((snapshot, index) => {
    const normalized = normalizeItemName(snapshot.name);
    const catalogMatch = catalogByNormalized.get(normalized);
    const refreshedPrice =
      catalogMatch && catalogMatch.lastPrice > 0
        ? catalogMatch.lastPrice
        : snapshot.estimatedPrice;

    return {
      name: snapshot.name,
      quantity: snapshot.quantity,
      unit: isItemUnit(snapshot.unit)
        ? snapshot.unit
        : (catalogMatch?.defaultUnit ?? 'pcs'),
      estimatedPrice: refreshedPrice,
      category: isGroceryCategory(snapshot.category)
        ? snapshot.category
        : (catalogMatch?.category ?? 'other'),
      checked: false,
      notes: snapshot.notes,
      createdAt: new Date(nowBase + index).toISOString(),
    };
  });

  await db.items.bulkAdd(newItems);
  return newItems.length;
}

export interface AddOrMergeItemParams {
  listId: number;
  name: string;
  quantity: number;
  unit: ItemUnit;
  estimatedPrice?: number | null;
  category?: GroceryCategory;
  notes?: string;
}

/**
 * REQ-07: Detects an existing unchecked item with the same normalized name in the
 * active list and merges its quantity (e.g. 1L + 2L = 3L). Also remembers item
 * in catalog with price history.
 */
export async function addOrMergeListItem(
  params: AddOrMergeItemParams,
): Promise<{ merged: boolean; item: GroceryItem }> {
  const normalized = normalizeItemName(params.name);
  const now = new Date().toISOString();

  const existingItems = await db.items
    .where('listId')
    .equals(params.listId)
    .toArray();
  const duplicate = existingItems.find(
    (it) => !it.checked && normalizeItemName(it.name) === normalized,
  );

  const catalogMatch = await db.catalog
    .where('normalizedName')
    .equals(normalized)
    .first();

  const resolvedPrice =
    params.estimatedPrice !== undefined &&
    params.estimatedPrice !== null &&
    Number.isFinite(params.estimatedPrice)
      ? roundMoney(params.estimatedPrice)
      : (catalogMatch?.lastPrice ?? 0);

  const resolvedCategory =
    params.category && params.category !== 'other'
      ? params.category
      : (catalogMatch?.category ?? params.category ?? 'other');

  const resolvedUnit =
    params.unit !== 'pcs'
      ? params.unit
      : (catalogMatch?.defaultUnit ?? params.unit);

  if (duplicate?.id) {
    const newQty = roundMoney(duplicate.quantity + params.quantity);
    const updated: Partial<GroceryItem> = {
      quantity: newQty,
      estimatedPrice: resolvedPrice > 0 ? resolvedPrice : duplicate.estimatedPrice,
      updatedAt: now,
    };
    await db.items.update(duplicate.id, updated);
    return { merged: true, item: { ...duplicate, ...updated } };
  }

  const newItem: GroceryItem = {
    listId: params.listId,
    name: params.name.trim(),
    quantity: params.quantity,
    unit: resolvedUnit,
    estimatedPrice: resolvedPrice,
    category: resolvedCategory,
    checked: false,
    notes: params.notes,
    splitTag: 'shared',
    sortOrder: existingItems.length,
    createdAt: now,
    updatedAt: now,
  };

  const id = await db.items.add(newItem);
  newItem.id = id;

  // Update catalog & price history (useCount increments only on Finish Shopping)
  if (catalogMatch?.id) {
    const history = [...(catalogMatch.priceHistory ?? [])];
    if (resolvedPrice > 0 && resolvedPrice !== catalogMatch.lastPrice) {
      history.push({ price: resolvedPrice, date: now });
    }
    await db.catalog.update(catalogMatch.id, {
      displayName: params.name.trim(),
      lastPrice: resolvedPrice > 0 ? resolvedPrice : catalogMatch.lastPrice,
      defaultUnit: resolvedUnit,
      category: resolvedCategory,
      lastUsedAt: now,
      priceHistory: history.slice(-30),
    });
  } else {
    await db.catalog.add({
      normalizedName: normalized,
      displayName: params.name.trim(),
      lastPrice: resolvedPrice,
      defaultUnit: resolvedUnit,
      category: resolvedCategory,
      useCount: 0,
      lastUsedAt: now,
      priceHistory: resolvedPrice > 0 ? [{ price: resolvedPrice, date: now }] : [],
    });
  }

  return { merged: false, item: newItem };
}

/**
 * REQ-21 & REQ-03: Archives checked (or all) items into `db.carts` while
 * optionally carrying over unchecked items on the active list, and logs store
 * prices into `db.catalog.priceHistory`.
 */
export async function recordStorePricesToCatalog(
  items: GroceryItem[],
  storeName?: string,
): Promise<void> {
  const now = new Date().toISOString();
  for (const item of items) {
    const normalized = normalizeItemName(item.name);
    const entry = await db.catalog
      .where('normalizedName')
      .equals(normalized)
      .first();
    if (entry?.id) {
      const history = [...(entry.priceHistory ?? [])];
      if (item.estimatedPrice > 0) {
        history.push({
          price: item.estimatedPrice,
          date: now,
          storeName: storeName?.trim() || undefined,
        });
      }
      await db.catalog.update(entry.id, {
        lastPrice: item.estimatedPrice > 0 ? item.estimatedPrice : entry.lastPrice,
        useCount: (entry.useCount ?? 0) + 1,
        lastUsedAt: now,
        priceHistory: history.slice(-40),
      });
    } else {
      await db.catalog.add({
        normalizedName: normalized,
        displayName: item.name.trim(),
        lastPrice: item.estimatedPrice > 0 ? item.estimatedPrice : 0,
        defaultUnit: item.unit,
        category: item.category,
        useCount: 1,
        lastUsedAt: now,
        priceHistory:
          item.estimatedPrice > 0
            ? [
                {
                  price: item.estimatedPrice,
                  date: now,
                  storeName: storeName?.trim() || undefined,
                },
              ]
            : [],
      });
    }
  }
}

export async function copyTemplateToList(
  templateListId: number,
  targetListId: number,
): Promise<number> {
  const tplItems = await db.items
    .where('listId')
    .equals(templateListId)
    .toArray();
  let added = 0;
  for (const item of tplItems) {
    await addOrMergeListItem({
      listId: targetListId,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      estimatedPrice: item.estimatedPrice,
      category: item.category,
      notes: item.notes,
    });
    added += 1;
  }
  return added;
}

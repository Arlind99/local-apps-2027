import Dexie, { type Table } from 'dexie';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_STANDARD_FLAGS,
  DEFAULT_VISIBLE_FIELDS,
  type AccentColor,
  type CurrencyDisplayMode,
  type DateFormatMode,
  type FeatureFlags,
  type FontScale,
  type ThemeMode,
  type VisibleCardFields,
} from './db/defaults';

export * from './db/defaults';

export const APP_ID = 'w05-grocery-list';

function getDefaultListName(): string {
  if (typeof window === 'undefined') return 'Main List';
  try {
    const stored = window.localStorage.getItem('local-apps-lang');
    if (stored === 'sq') return 'Lista Kryesore';
    if (stored === 'en') return 'Main List';
  } catch {
    // ignore
  }
  return window.navigator.language?.toLowerCase().startsWith('sq')
    ? 'Lista Kryesore'
    : 'Main List';
}

export type Currency = 'EUR' | 'USD' | 'GBP';
export type ItemUnit = 'pcs' | 'kg' | 'g' | 'L' | 'pack';
export type GroceryCategory =
  | 'produce'
  | 'dairy'
  | 'meat'
  | 'bakery'
  | 'pantry'
  | 'drinks'
  | 'frozen'
  | 'household'
  | 'other';

export const CURRENCIES: readonly Currency[] = ['EUR', 'USD', 'GBP'];
export const ITEM_UNITS: readonly ItemUnit[] = ['pcs', 'kg', 'g', 'L', 'pack'];
export const GROCERY_CATEGORIES: readonly GroceryCategory[] = [
  'produce',
  'bakery',
  'dairy',
  'meat',
  'pantry',
  'drinks',
  'frozen',
  'household',
  'other',
];

export const SETTINGS_ID = 1;

export interface ShoppingList {
  id?: number;
  name: string;
  icon?: string;
  budgetLimit: number | null;
  isTemplate: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface CategoryRecord {
  id?: number;
  key: string;
  labelSq: string;
  labelEn: string;
  icon: string;
  color: string;
  aisleOrder: number;
  isCustom: boolean;
}

export interface PriceHistoryEntry {
  price: number;
  date: string;
  storeName?: string;
}

export interface GroceryItem {
  id?: number;
  listId?: number;
  name: string;
  quantity: number;
  unit: ItemUnit;
  estimatedPrice: number; // price per unit
  category: GroceryCategory;
  checked: boolean;
  notes?: string;
  discountPercent?: number;
  promoPrice?: number | null;
  splitTag?: 'shared' | 'personal' | string;
  imageDataUrl?: string;
  sortOrder?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CatalogItem {
  id?: number;
  normalizedName: string;
  displayName: string;
  lastPrice: number;
  defaultUnit: ItemUnit;
  category: GroceryCategory;
  useCount: number;
  lastUsedAt: string;
  isFavorite?: boolean;
  barcode?: string;
  priceHistory?: PriceHistoryEntry[];
}

export interface CartItemSnapshot {
  name: string;
  quantity: number;
  unit: string;
  estimatedPrice: number;
  category: string;
  notes?: string;
  discountPercent?: number;
  promoPrice?: number | null;
  splitTag?: string;
}

export interface ShoppingCart {
  id?: number;
  name: string;
  listName?: string;
  storeName?: string;
  note?: string;
  currency: Currency;
  estimatedTotal: number;
  actualTotal?: number;
  taxRate?: number;
  discountTotal?: number;
  splitSummary?: Record<string, number>;
  itemCount: number;
  items: CartItemSnapshot[];
  completedAt: string;
}

export interface GrocerySettings {
  id?: number;
  currency: Currency;
  groupByCategory: boolean;
  activeListId?: number;
  compactView?: boolean;
  theme?: ThemeMode;
  accentColor?: AccentColor;
  fontScale?: FontScale;
  dateFormat?: DateFormatMode;
  currencyDisplay?: CurrencyDisplayMode;
  customUnits?: string[];
  visibleFields?: VisibleCardFields;
  taxEnabled?: boolean;
  taxRate?: number;
  onboardingCompleted?: boolean;
  featureFlags?: FeatureFlags;
}


export interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: ItemUnit;
  category: GroceryCategory;
}

export interface RecipeRecord {
  id?: number;
  name: string;
  category: string;
  servings?: number;
  ingredients: RecipeIngredient[];
  createdAt: string;
}

export interface MealPlanEntry {
  id?: number;
  dayKey: string; // Mon..Sun
  mealSlot: 'lunch' | 'dinner';
  recipeId: number;
}

export interface PantryItem {
  id?: number;
  name: string;
  category: GroceryCategory;
  quantity: number;
  unit: ItemUnit;
  expiryDate?: string; // YYYY-MM-DD
  status: 'ok' | 'low' | 'out';
  updatedAt: string;
}

export interface LoyaltyCard {
  id?: number;
  storeName: string;
  cardNumber: string;
  color: string;
  barcodeFormat: 'QR' | 'CODE128';
  createdAt: string;
}

export const DEFAULT_SETTINGS: GrocerySettings = {
  id: SETTINGS_ID,
  currency: 'EUR',
  groupByCategory: true,
  compactView: false,
  theme: 'system',
  accentColor: 'emerald',
  fontScale: 'normal',
  dateFormat: 'DD/MM/YYYY',
  currencyDisplay: 'auto',
  customUnits: [],
  visibleFields: DEFAULT_VISIBLE_FIELDS,
  taxEnabled: false,
  taxRate: 18,
  onboardingCompleted: false,
  featureFlags: DEFAULT_STANDARD_FLAGS,
};

export class GroceryListDatabase extends Dexie {
  lists!: Table<ShoppingList, number>;
  items!: Table<GroceryItem, number>;
  catalog!: Table<CatalogItem, number>;
  settings!: Table<GrocerySettings, number>;
  carts!: Table<ShoppingCart, number>;
  categories!: Table<CategoryRecord, number>;
  recipes!: Table<RecipeRecord, number>;
  mealPlans!: Table<MealPlanEntry, number>;
  pantry!: Table<PantryItem, number>;
  loyaltyCards!: Table<LoyaltyCard, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      items: '++id, name, category, checked, createdAt',
      catalog: '++id, normalizedName, category, useCount, lastUsedAt',
      settings: 'id',
    });
    this.version(2).stores({
      items: '++id, name, category, checked, createdAt',
      catalog: '++id, normalizedName, category, useCount, lastUsedAt',
      settings: 'id',
      carts: '++id, completedAt',
    });
    this.version(3)
      .stores({
        lists: '++id, name, sortOrder, isTemplate, createdAt',
        items: '++id, listId, name, category, checked, sortOrder, createdAt',
        catalog:
          '++id, normalizedName, category, useCount, lastUsedAt, isFavorite, barcode',
        settings: 'id',
        carts: '++id, completedAt, storeName',
        categories: '++id, &key, aisleOrder, isCustom',
      })
      .upgrade(async (tx) => {
        const now = new Date().toISOString();
        const listsTable = tx.table('lists');
        let defaultListId: number;
        const existingLists = await listsTable.toArray();
        if (existingLists.length === 0) {
          defaultListId = (await listsTable.add({
            name: getDefaultListName(),
            icon: 'ShoppingCart',
            budgetLimit: null,
            isTemplate: false,
            sortOrder: 0,
            createdAt: now,
          })) as number;
        } else {
          defaultListId = existingLists[0].id as number;
        }

        await tx
          .table('items')
          .toCollection()
          .modify((item: GroceryItem) => {
            if (!item.listId) item.listId = defaultListId;
            if (item.sortOrder === undefined) item.sortOrder = item.id ?? 0;
          });

        const categoriesTable = tx.table('categories');
        const existingCats = await categoriesTable.count();
        if (existingCats === 0) {
          await categoriesTable.bulkAdd(DEFAULT_CATEGORIES);
        }

        const settingsTable = tx.table('settings');
        const currentSettings = await settingsTable.get(SETTINGS_ID);
        if (currentSettings) {
          await settingsTable.put({
            ...DEFAULT_SETTINGS,
            ...currentSettings,
            activeListId: currentSettings.activeListId ?? defaultListId,
            featureFlags:
              currentSettings.featureFlags ?? DEFAULT_STANDARD_FLAGS,
            visibleFields:
              currentSettings.visibleFields ?? DEFAULT_VISIBLE_FIELDS,
          });
        } else {
          await settingsTable.put({
            ...DEFAULT_SETTINGS,
            activeListId: defaultListId,
          });
        }
      });

    this.version(5).stores({
      lists: '++id, name, sortOrder, isTemplate, createdAt',
      items: '++id, listId, name, category, checked, sortOrder, createdAt',
      catalog:
        '++id, normalizedName, category, useCount, lastUsedAt, isFavorite, barcode',
      settings: 'id',
      carts: '++id, completedAt, storeName',
      categories: '++id, &key, aisleOrder, isCustom',
      recipes: '++id, name, category, createdAt',
      mealPlans: '++id, dayKey, mealSlot, recipeId',
      pantry: '++id, name, category, expiryDate, status',
      loyaltyCards: '++id, storeName, barcodeFormat',
    });
  }
}

export const db = new GroceryListDatabase();

/** Ensures default list, categories, and settings exist on fresh installs. */
export async function ensureDatabaseSeeded(): Promise<number> {
  const now = new Date().toISOString();
  const catCount = await db.categories.count();
  if (catCount === 0) {
    await db.categories.bulkPut(DEFAULT_CATEGORIES);
  }

  let lists = await db.lists.orderBy('sortOrder').toArray();
  let defaultListId: number;
  if (lists.length === 0) {
    defaultListId = await db.lists.add({
      name: getDefaultListName(),
      icon: 'ShoppingCart',
      budgetLimit: null,
      isTemplate: false,
      sortOrder: 0,
      createdAt: now,
    });
  } else {
    defaultListId = lists[0].id!;
  }

  const settings = await db.settings.get(SETTINGS_ID);
  if (!settings) {
    await db.settings.put({
      ...DEFAULT_SETTINGS,
      activeListId: defaultListId,
    });
  } else {
    const patch: Partial<GrocerySettings> = {};
    if (!settings.activeListId) patch.activeListId = defaultListId;
    if (!settings.featureFlags) patch.featureFlags = DEFAULT_STANDARD_FLAGS;
    if (!settings.visibleFields) patch.visibleFields = DEFAULT_VISIBLE_FIELDS;
    if (Object.keys(patch).length > 0) {
      await db.settings.update(SETTINGS_ID, patch);
    }
  }

  return defaultListId;
}

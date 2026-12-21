import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w05-grocery-list';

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
  'dairy',
  'meat',
  'bakery',
  'pantry',
  'drinks',
  'frozen',
  'household',
  'other',
];

export const SETTINGS_ID = 1;

export interface GroceryItem {
  id?: number;
  name: string;
  quantity: number;
  unit: ItemUnit;
  estimatedPrice: number; // price per unit
  category: GroceryCategory;
  checked: boolean;
  notes?: string;
  createdAt: string;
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
}

export interface CartItemSnapshot {
  name: string;
  quantity: number;
  unit: string;
  estimatedPrice: number;
  category: string;
  notes?: string;
}

export interface ShoppingCart {
  id?: number;
  name: string;
  storeName?: string;
  note?: string;
  currency: Currency;
  estimatedTotal: number;
  actualTotal?: number;
  itemCount: number;
  items: CartItemSnapshot[];
  completedAt: string;
}

export interface GrocerySettings {
  id?: number;
  currency: Currency;
  groupByCategory: boolean;
}

export const DEFAULT_SETTINGS: GrocerySettings = {
  id: SETTINGS_ID,
  currency: 'EUR',
  groupByCategory: true,
};

export class GroceryListDatabase extends Dexie {
  items!: Table<GroceryItem, number>;
  catalog!: Table<CatalogItem, number>;
  settings!: Table<GrocerySettings, number>;
  carts!: Table<ShoppingCart, number>;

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
  }
}

export const db = new GroceryListDatabase();

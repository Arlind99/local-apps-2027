export type FeaturePreset = 'minimalist' | 'standard' | 'pro' | 'custom';
export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColor =
  | 'emerald'
  | 'blue'
  | 'indigo'
  | 'amber'
  | 'rose'
  | 'sand';
export type FontScale = 'normal' | 'large';
export type DateFormatMode = 'DD/MM/YYYY' | 'MM/DD/YYYY';
export type CurrencyDisplayMode = 'auto' | 'before' | 'after';

export interface FeatureFlags {
  preset: FeaturePreset;
  enablePrices: boolean;
  enableBudget: boolean;
  enableMultiList: boolean;
  enablePriceHistory: boolean;
  enableAnalytics: boolean;
  enableRecipes: boolean;
  enablePantry: boolean;
  enableLoyaltyCards: boolean;
  enableBarcodeScanner: boolean;
  enableVoiceInput: boolean;
  enableItemPhotos: boolean;
  enableDiscountsAndTax: boolean;
  enableQuickSplit: boolean;
  enableNotesField: boolean;
}

export const PRESET_FLAGS: Record<Exclude<FeaturePreset, 'custom'>, FeatureFlags> = {
  minimalist: {
    preset: 'minimalist',
    enablePrices: false,
    enableBudget: false,
    enableMultiList: false,
    enablePriceHistory: false,
    enableAnalytics: false,
    enableRecipes: false,
    enablePantry: false,
    enableLoyaltyCards: false,
    enableBarcodeScanner: false,
    enableVoiceInput: true,
    enableItemPhotos: false,
    enableDiscountsAndTax: false,
    enableQuickSplit: false,
    enableNotesField: false,
  },
  standard: {
    preset: 'standard',
    enablePrices: true,
    enableBudget: true,
    enableMultiList: true,
    enablePriceHistory: false,
    enableAnalytics: true,
    enableRecipes: false,
    enablePantry: false,
    enableLoyaltyCards: false,
    enableBarcodeScanner: false,
    enableVoiceInput: true,
    enableItemPhotos: false,
    enableDiscountsAndTax: false,
    enableQuickSplit: false,
    enableNotesField: true,
  },
  pro: {
    preset: 'pro',
    enablePrices: true,
    enableBudget: true,
    enableMultiList: true,
    enablePriceHistory: true,
    enableAnalytics: true,
    enableRecipes: true,
    enablePantry: true,
    enableLoyaltyCards: true,
    enableBarcodeScanner: true,
    enableVoiceInput: true,
    enableItemPhotos: true,
    enableDiscountsAndTax: true,
    enableQuickSplit: true,
    enableNotesField: true,
  },
};

export const DEFAULT_STANDARD_FLAGS: FeatureFlags = PRESET_FLAGS.standard;

export interface CategoryMeta {
  key: string;
  labelSq: string;
  labelEn: string;
  icon: string;
  color: string;
  aisleOrder: number;
  isCustom: boolean;
}

export const DEFAULT_CATEGORIES: CategoryMeta[] = [
  { key: 'produce', labelSq: 'Fruta & Perime', labelEn: 'Produce', icon: 'Apple', color: '#16A34A', aisleOrder: 1, isCustom: false },
  { key: 'bakery', labelSq: 'Furrë & Bukë', labelEn: 'Bakery', icon: 'Croissant', color: '#D97706', aisleOrder: 2, isCustom: false },
  { key: 'dairy', labelSq: 'Bulmet & Vezë', labelEn: 'Dairy', icon: 'Milk', color: '#0284C7', aisleOrder: 3, isCustom: false },
  { key: 'meat', labelSq: 'Mish & Peshk', labelEn: 'Meat & Fish', icon: 'Beef', color: '#DC2626', aisleOrder: 4, isCustom: false },
  { key: 'pantry', labelSq: 'Ushqimore Bazë', labelEn: 'Pantry', icon: 'Package', color: '#9333EA', aisleOrder: 5, isCustom: false },
  { key: 'drinks', labelSq: 'Pije', labelEn: 'Drinks', icon: 'CupSoda', color: '#0891B2', aisleOrder: 6, isCustom: false },
  { key: 'frozen', labelSq: 'Të Ngrira', labelEn: 'Frozen', icon: 'Snowflake', color: '#2563EB', aisleOrder: 7, isCustom: false },
  { key: 'household', labelSq: 'Shtëpi & Higjienë', labelEn: 'Household', icon: 'Sparkles', color: '#4F46E5', aisleOrder: 8, isCustom: false },
  { key: 'other', labelSq: 'Të Tjera', labelEn: 'Other', icon: 'ShoppingBag', color: '#64748B', aisleOrder: 9, isCustom: false },
];

export interface VisibleCardFields {
  showQuantity: boolean;
  showUnitPrice: boolean;
  showLineTotal: boolean;
  showCategoryBadge: boolean;
  showNotes: boolean;
}

export const DEFAULT_VISIBLE_FIELDS: VisibleCardFields = {
  showQuantity: true,
  showUnitPrice: true,
  showLineTotal: true,
  showCategoryBadge: true,
  showNotes: true,
};

import type { GroceryCategory, ItemUnit } from '../../db';

export interface SmartParseResult {
  name: string;
  quantity: number;
  unit: ItemUnit;
  estimatedPrice: number | null;
  suggestedCategory: GroceryCategory;
}

const UNIT_ALIASES: Record<string, ItemUnit> = {
  kg: 'kg',
  kilo: 'kg',
  kilogram: 'kg',
  g: 'g',
  gr: 'g',
  gram: 'g',
  l: 'L',
  lt: 'L',
  liter: 'L',
  litra: 'L',
  pcs: 'pcs',
  cope: 'pcs',
  copë: 'pcs',
  x: 'pcs',
  pack: 'pack',
  pako: 'pack',
  paket: 'pack',
};

const CATEGORY_KEYWORDS: Record<GroceryCategory, string[]> = {
  produce: ['moll', 'banan', 'domat', 'patat', 'qep', 'trangu', 'sallat', 'portokall', 'limon', 'karrot', 'spec', 'apple', 'banana', 'tomato', 'onion', 'potato'],
  bakery: ['buk', 'simit', 'kifle', 'kroasan', 'bread', 'bakery', 'pogaç', 'burek', 'tost'],
  dairy: ['qumësht', 'qumesht', 'kos', 'djath', 'vez', 'gjalp', 'ajk', 'milk', 'cheese', 'egg', 'yogurt', 'butter'],
  meat: ['mish', 'pul', 'peshk', 'suxhuk', 'sallam', 'proshut', 'chicken', 'beef', 'meat', 'fish'],
  pantry: ['oriz', 'makaron', 'vaj', 'miell', 'sheqer', 'krip', 'kafe', 'çaj', 'caj', 'fasul', 'rice', 'pasta', 'oil', 'flour', 'sugar', 'salt', 'coffee'],
  drinks: ['ujë', 'uje', 'lëng', 'leng', 'cola', 'fanta', 'birr', 'verë', 'water', 'juice', 'soda', 'drink'],
  frozen: ['akullor', 'ngrir', 'pizza', 'frozen', 'ice cream'],
  household: ['sapun', 'shampo', 'detergjent', 'letër', 'leter', 'pecet', 'pastë', 'soap', 'shampoo', 'paper', 'detergent'],
  other: [],
};

export function inferCategory(name: string): GroceryCategory {
  const lower = name.toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return cat as GroceryCategory;
    }
  }
  return 'other';
}

/**
 * Parses natural input like:
 * - "2 kg banane 1.40"
 * - "3x qumesht 1.20€"
 * - "mollë 1.5 kg 2.50"
 * - "500g djath"
 */
export function parseSmartGroceryInput(raw: string): SmartParseResult {
  const text = raw.trim();
  if (!text) {
    return {
      name: '',
      quantity: 1,
      unit: 'pcs',
      estimatedPrice: null,
      suggestedCategory: 'other',
    };
  }

  let tokens = text.split(/\s+/);
  let quantity = 1;
  let unit: ItemUnit = 'pcs';
  let estimatedPrice: number | null = null;

  // 1. Check trailing price (e.g. "1.50", "1,50€", "€2.40", "$3")
  if (tokens.length >= 2) {
    const last = tokens[tokens.length - 1];
    const priceMatch = last.match(/^[€$£]?(\d+(?:[.,]\d{1,2})?)[€$£]?$/);
    if (priceMatch) {
      const val = Number(priceMatch[1].replace(',', '.'));
      if (Number.isFinite(val) && val >= 0) {
        estimatedPrice = val;
        tokens = tokens.slice(0, -1);
      }
    }
  }

  // 2. Check leading compact quantity+unit (e.g. "2kg", "500g", "3x", "1.5L")
  if (tokens.length >= 2) {
    const compactMatch = tokens[0].match(/^(\d+(?:[.,]\d+)?)(kg|g|gr|l|lt|x|pcs|pack|pako)$/i);
    if (compactMatch) {
      quantity = Number(compactMatch[1].replace(',', '.'));
      unit = UNIT_ALIASES[compactMatch[2].toLowerCase()] ?? 'pcs';
      tokens = tokens.slice(1);
    } else if (/^\d+(?:[.,]\d+)?$/.test(tokens[0])) {
      quantity = Number(tokens[0].replace(',', '.'));
      tokens = tokens.slice(1);
      if (tokens.length >= 2) {
        const maybeUnit = UNIT_ALIASES[tokens[0].toLowerCase()];
        if (maybeUnit) {
          unit = maybeUnit;
          tokens = tokens.slice(1);
        }
      }
    }
  }

  const name = tokens.join(' ').trim() || text;
  return {
    name,
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    unit,
    estimatedPrice,
    suggestedCategory: inferCategory(name),
  };
}

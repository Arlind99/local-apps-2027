import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import type { GroceryItem } from '../../db';

export interface SharedListPayload {
  name: string;
  items: {
    n: string;
    q: number;
    u: string;
    p: number;
    c: string;
    nt?: string;
  }[];
}

export function encodeListToShareUrl(listName: string, items: GroceryItem[]): string {
  const payload: SharedListPayload = {
    name: listName,
    items: items.map((i) => ({
      n: i.name,
      q: i.quantity,
      u: i.unit,
      p: i.estimatedPrice,
      c: i.category,
      nt: i.notes || undefined,
    })),
  };
  const compressed = compressToEncodedURIComponent(JSON.stringify(payload));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#import=${compressed}`;
}

export function decodeShareHash(hash: string): SharedListPayload | null {
  if (!hash || !hash.startsWith('#import=')) return null;
  try {
    const raw = decompressFromEncodedURIComponent(hash.slice('#import='.length));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SharedListPayload;
    if (!parsed || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

const CATEGORY_EMOJI: Record<string, string> = {
  produce: '🥬',
  bakery: '🥖',
  dairy: '🥛',
  meat: '🥩',
  pantry: '🫙',
  drinks: '🥤',
  frozen: '❄️',
  household: '🧼',
  other: '🛍️',
};

export function formatListAsWhatsAppText(
  listName: string,
  items: GroceryItem[],
  getCategoryLabel?: (category: string) => string,
  getUnitLabel?: (unit: string) => string,
): string {
  const grouped = new Map<string, GroceryItem[]>();
  for (const item of items) {
    if (item.checked) continue;
    const arr = grouped.get(item.category) ?? [];
    arr.push(item);
    grouped.set(item.category, arr);
  }

  const lines: string[] = [`🛒 *${listName}*`];
  for (const [cat, catItems] of grouped.entries()) {
    const emoji = CATEGORY_EMOJI[cat] ?? '•';
    const catLabel = getCategoryLabel ? getCategoryLabel(cat) : cat;
    lines.push(`\n${emoji} *${catLabel.toUpperCase()}*`);
    for (const item of catItems) {
      const notePart = item.notes ? ` (${item.notes})` : '';
      const unitLabel = getUnitLabel ? getUnitLabel(item.unit) : item.unit;
      lines.push(`- ${item.name} — ${item.quantity} ${unitLabel}${notePart}`);
    }
  }
  return lines.join('\n');
}

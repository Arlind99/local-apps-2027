import type { Language } from '@local-apps/ui';
import type { Bookmark } from '../db';

/**
 * Normalizes and validates an http/https URL.
 * Returns the normalized href string or null if invalid.
 */
export function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const hasProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed);
  const candidate = hasProtocol ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Extracts a clean hostname without leading `www.`.
 */
export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return url;
  }
}

/**
 * Builds a clean readable fallback title when the user saves only a URL.
 */
export function buildFallbackTitle(url: string): string {
  try {
    const parsed = new URL(url);
    const domain = parsed.hostname.replace(/^www\./i, '');
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (!cleanPath || cleanPath === '/') {
      return domain;
    }
    const truncated =
      cleanPath.length > 48 ? `${cleanPath.slice(0, 48)}…` : cleanPath;
    return `${domain}${truncated}`;
  } catch {
    return url;
  }
}

/**
 * Splits comma- or space-separated tags, lowercases, strips leading `#`,
 * and removes empty entries & duplicates while preserving order.
 */
export function parseTags(input: string): string[] {
  const parts = input.split(/[\s,]+/);
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const part of parts) {
    const clean = part.trim().replace(/^#+/, '').toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    tags.push(clean);
  }
  return tags;
}

export interface TagCount {
  tag: string;
  count: number;
}

/**
 * Computes sorted tag counts (highest count first, then alphabetical).
 */
export function getTagCounts(bookmarks: Bookmark[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const bookmark of bookmarks) {
    const uniquePerItem = new Set(bookmark.tags);
    for (const tag of uniquePerItem) {
      if (!tag) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function formatSavedDate(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year:
      date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  }).format(date);
}

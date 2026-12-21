import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w10-read-later';

export const BOOKMARK_CATEGORIES = [
  'article',
  'video',
  'tool',
  'docs',
  'podcast',
  'other',
] as const;
export type BookmarkCategory = (typeof BOOKMARK_CATEGORIES)[number];

export type BookmarkStatus = 'unread' | 'read';

export const CATEGORY_BADGE_CLASSES: Record<BookmarkCategory, string> = {
  article:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  video: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  tool: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  docs: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  podcast:
    'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  other: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

export interface Bookmark {
  id?: number;
  url: string;
  title: string;
  note?: string;
  category: BookmarkCategory;
  tags: string[];
  status: BookmarkStatus;
  favorite: boolean;
  createdAt: string; // ISO string
  readAt?: string; // ISO string
}

export class ReadLaterDatabase extends Dexie {
  bookmarks!: Table<Bookmark, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      bookmarks: '++id, status, category, *tags, createdAt',
    });
  }
}

export const db = new ReadLaterDatabase();

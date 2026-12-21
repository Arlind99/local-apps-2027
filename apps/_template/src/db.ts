import Dexie, { type Table } from 'dexie';

export const APP_ID = '__APP_ID__';

export interface StarterItem {
  id?: number;
  title: string;
  createdAt: string;
}

export class AppDatabase extends Dexie {
  items!: Table<StarterItem, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      items: '++id, title, createdAt',
    });
  }
}

export const db = new AppDatabase();

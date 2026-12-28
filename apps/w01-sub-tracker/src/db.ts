import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w01-sub-tracker';

export type Currency = 'EUR' | 'USD' | 'GBP' | 'ALL' | 'CHF';
export type BillingCycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export const CURRENCIES: readonly Currency[] = ['EUR', 'USD', 'GBP', 'ALL', 'CHF'];
export const BILLING_CYCLES: readonly BillingCycle[] = [
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
];

export const CATEGORY_KEYS = [
  'entertainment',
  'software',
  'cloud',
  'music',
  'utilities',
  'fitness',
  'news',
  'other',
] as const;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export interface Subscription {
  id?: number;
  name: string;
  price: number;
  currency: Currency;
  billingCycle: BillingCycle;
  category: string;
  nextBillingDate: string; // YYYY-MM-DD
  active: boolean;
  manageUrl?: string;
  notes?: string;
  createdAt: string;
}

export class SubTrackerDatabase extends Dexie {
  subscriptions!: Table<Subscription, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      subscriptions:
        '++id, name, currency, billingCycle, category, nextBillingDate, active, createdAt',
    });
  }
}

export const db = new SubTrackerDatabase();

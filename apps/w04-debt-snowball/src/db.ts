import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w04-debt-snowball';

export type Currency = 'EUR' | 'USD' | 'GBP';
export type PayoffStrategy = 'snowball' | 'avalanche';
export type DebtCategory =
  | 'loan'
  | 'credit-card'
  | 'car'
  | 'mortgage'
  | 'personal'
  | 'other';

export const CURRENCIES: readonly Currency[] = ['EUR', 'USD', 'GBP'];
export const DEBT_CATEGORIES: readonly DebtCategory[] = [
  'loan',
  'credit-card',
  'car',
  'mortgage',
  'personal',
  'other',
];

export const SETTINGS_ID = 1;

export interface Debt {
  id?: number;
  name: string;
  balance: number;
  annualRate: number;
  minPayment: number;
  currency: Currency;
  category: DebtCategory;
  createdAt: string;
}

export interface PlanSettings {
  id?: number;
  extraMonthlyPayment: number;
  strategy: PayoffStrategy;
  currency: Currency;
  startDate: string; // YYYY-MM
}

export function getCurrentMonthString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export const DEFAULT_SETTINGS: PlanSettings = {
  id: SETTINGS_ID,
  extraMonthlyPayment: 0,
  strategy: 'snowball',
  currency: 'EUR',
  startDate: getCurrentMonthString(),
};

export class DebtSnowballDatabase extends Dexie {
  debts!: Table<Debt, number>;
  settings!: Table<PlanSettings, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      debts: '++id, name, category, currency, createdAt',
      settings: 'id',
    });
  }
}

export const db = new DebtSnowballDatabase();

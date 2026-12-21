import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w02-bill-splitter';

export type Currency = 'EUR' | 'USD' | 'GBP';
export type SplitType = 'equal' | 'exact';

export const CURRENCIES: readonly Currency[] = ['EUR', 'USD', 'GBP'];

export interface Group {
  id?: number;
  name: string;
  currency: Currency;
  createdAt: string;
}

export interface Member {
  id?: number;
  groupId: number;
  name: string;
}

export interface ExpenseSplit {
  memberId: number;
  amount: number;
}

export interface Expense {
  id?: number;
  groupId: number;
  title: string;
  amount: number;
  paidByMemberId: number;
  splitType: SplitType;
  splits: ExpenseSplit[];
  date: string; // YYYY-MM-DD
  notes?: string;
  isSettlement?: boolean;
  createdAt: string;
}

export class BillSplitterDatabase extends Dexie {
  groups!: Table<Group, number>;
  members!: Table<Member, number>;
  expenses!: Table<Expense, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      groups: '++id, name, currency, createdAt',
      members: '++id, groupId, name',
      expenses: '++id, groupId, paidByMemberId, date, isSettlement, createdAt',
    });
  }
}

export const db = new BillSplitterDatabase();

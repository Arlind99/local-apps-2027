import Dexie, { type Table } from 'dexie';

export const APP_ID = 'w03-quick-invoice';

export type Currency = 'EUR' | 'USD' | 'GBP';
export type InvoiceStatus = 'draft' | 'sent' | 'paid';

export const CURRENCIES: readonly Currency[] = ['EUR', 'USD', 'GBP'];
export const INVOICE_STATUSES: readonly InvoiceStatus[] = [
  'draft',
  'sent',
  'paid',
];
export const VAT_RATE_PRESETS: readonly number[] = [0, 8, 18, 20];

export interface BusinessProfile {
  id?: number;
  companyName: string;
  address: string;
  taxId?: string;
  email?: string;
  phone?: string;
  bankDetails?: string;
  defaultCurrency: Currency;
  defaultVatRate: number;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id?: number;
  invoiceNumber: string;
  status: InvoiceStatus;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  currency: Currency;
  clientName: string;
  clientAddress?: string;
  clientTaxId?: string;
  clientEmail?: string;
  items: InvoiceItem[];
  vatRate: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export const BUSINESS_PROFILE_ID = 1;

export class QuickInvoiceDatabase extends Dexie {
  businessProfiles!: Table<BusinessProfile, number>;
  invoices!: Table<Invoice, number>;

  constructor() {
    super(APP_ID);
    this.version(1).stores({
      businessProfiles: 'id, updatedAt',
      invoices:
        '++id, invoiceNumber, status, issueDate, dueDate, currency, clientName, createdAt, updatedAt',
    });
  }
}

export const db = new QuickInvoiceDatabase();

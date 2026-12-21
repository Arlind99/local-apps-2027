import type { Language } from '@local-apps/ui';
import {
  CURRENCIES,
  type Currency,
  type Invoice,
  type InvoiceItem,
} from '../db';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function createItemId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function computeLineTotal(
  item: Pick<InvoiceItem, 'quantity' | 'unitPrice'>,
): number {
  const qty = Number.isFinite(item.quantity) ? item.quantity : 0;
  const price = Number.isFinite(item.unitPrice) ? item.unitPrice : 0;
  return roundMoney(qty * price);
}

export interface InvoiceTotals {
  subtotal: number;
  vatAmount: number;
  total: number;
}

export function computeInvoiceTotals(
  items: Pick<InvoiceItem, 'quantity' | 'unitPrice'>[],
  vatRate: number,
): InvoiceTotals {
  const subtotalCents = items.reduce(
    (sum, item) => sum + Math.round(computeLineTotal(item) * 100),
    0,
  );
  const subtotal = subtotalCents / 100;
  const safeVat = Number.isFinite(vatRate) && vatRate > 0 ? vatRate : 0;
  const vatAmount = roundMoney((subtotal * safeVat) / 100);
  const total = roundMoney(subtotal + vatAmount);

  return { subtotal, vatAmount, total };
}

export function suggestNextInvoiceNumber(
  existingInvoices: Pick<Invoice, 'invoiceNumber'>[],
  year: number = new Date().getFullYear(),
): string {
  const prefix = `INV-${year}-`;
  let maxSeq = 0;

  for (const inv of existingInvoices) {
    if (!inv.invoiceNumber.startsWith(prefix)) {
      continue;
    }
    const suffix = inv.invoiceNumber.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const num = Number(suffix);
      if (Number.isInteger(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export interface CurrencySummary {
  currency: Currency;
  totalInvoiced: number;
  paid: number;
  pending: number;
  count: number;
}

export function computeCurrencySummary(
  invoices: Invoice[],
): CurrencySummary[] {
  const map = new Map<Currency, CurrencySummary>();

  for (const invoice of invoices) {
    const { total } = computeInvoiceTotals(invoice.items, invoice.vatRate);
    const existing = map.get(invoice.currency) ?? {
      currency: invoice.currency,
      totalInvoiced: 0,
      paid: 0,
      pending: 0,
      count: 0,
    };

    existing.totalInvoiced = roundMoney(existing.totalInvoiced + total);
    if (invoice.status === 'paid') {
      existing.paid = roundMoney(existing.paid + total);
    } else {
      existing.pending = roundMoney(existing.pending + total);
    }
    existing.count += 1;
    map.set(invoice.currency, existing);
  }

  return CURRENCIES.filter((currency) => map.has(currency)).map(
    (currency) => map.get(currency)!,
  );
}

export function parseLocalDate(dateStr: string): Date {
  const match = DATE_RE.exec(dateStr);
  if (!match) {
    return new Date(NaN);
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const date = parseLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) {
    return getTodayDateString();
  }
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

export function isValidDateString(dateStr: string): boolean {
  const match = DATE_RE.exec(dateStr);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function formatCurrency(
  amount: number,
  currency: Currency,
  language: Language,
): string {
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDisplayDate(
  dateStr: string,
  language: Language,
): string {
  const date = parseLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) {
    return dateStr;
  }
  const locale = language === 'sq' ? 'sq-AL' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function parseDecimalInput(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) {
    return NaN;
  }
  return Number(normalized);
}

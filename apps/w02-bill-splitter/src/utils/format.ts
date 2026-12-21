import type { Language } from '@local-apps/ui';
import type { Currency } from '../db';
import type { MemberBalance, Settlement } from './balances';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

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

export async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error('Copy failed');
  }
}

export interface BuildSummaryParams {
  groupName: string;
  currency: Currency;
  totalSpent: number;
  balances: MemberBalance[];
  settlements: Settlement[];
  memberNameMap: Map<number, string>;
  language: Language;
  labels: {
    summaryHeading: string;
    totalSpentLabel: string;
    balancesHeading: string;
    settlementsHeading: string;
    allSettled: string;
    getsBack: string;
    owes: string;
    settled: string;
  };
}

export function buildSummaryText({
  groupName,
  currency,
  totalSpent,
  balances,
  settlements,
  memberNameMap,
  language,
  labels,
}: BuildSummaryParams): string {
  const lines: string[] = [
    `${labels.summaryHeading}: ${groupName}`,
    `${labels.totalSpentLabel}: ${formatCurrency(totalSpent, currency, language)}`,
    '',
    `${labels.balancesHeading}:`,
  ];

  for (const entry of balances) {
    if (Math.abs(entry.netCents) < 1) {
      lines.push(`- ${entry.name}: ${labels.settled}`);
    } else if (entry.netCents > 0) {
      lines.push(
        `- ${entry.name}: +${formatCurrency(entry.net, currency, language)} (${labels.getsBack})`,
      );
    } else {
      lines.push(
        `- ${entry.name}: -${formatCurrency(Math.abs(entry.net), currency, language)} (${labels.owes})`,
      );
    }
  }

  lines.push('');
  lines.push(`${labels.settlementsHeading}:`);

  if (settlements.length === 0) {
    lines.push(`- ${labels.allSettled}`);
  } else {
    for (const s of settlements) {
      const fromName = memberNameMap.get(s.fromMemberId) ?? '?';
      const toName = memberNameMap.get(s.toMemberId) ?? '?';
      lines.push(
        `- ${fromName} → ${toName}: ${formatCurrency(s.amount, currency, language)}`,
      );
    }
  }

  return lines.join('\n');
}

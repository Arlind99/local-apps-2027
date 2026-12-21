import type { Currency, Project, TimeEntry } from '../db';
import {
  calculateAmount,
  formatClockHMS,
  formatTimeHHMM,
  getTodayKey,
} from './time';

export interface CsvHeaders {
  date: string;
  project: string;
  client: string;
  description: string;
  startTime: string;
  endTime: string;
  durationHms: string;
  durationHours: string;
  billable: string;
  hourlyRate: string;
  currency: string;
  earnings: string;
  yes: string;
  no: string;
  noProject: string;
}

function escapeCsvField(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function buildEntriesCsv(
  entries: TimeEntry[],
  projectMap: Map<number, Project>,
  currency: Currency,
  headers: CsvHeaders,
): string {
  const headerRow = [
    headers.date,
    headers.project,
    headers.client,
    headers.description,
    headers.startTime,
    headers.endTime,
    headers.durationHms,
    headers.durationHours,
    headers.billable,
    headers.hourlyRate,
    headers.currency,
    headers.earnings,
  ]
    .map(escapeCsvField)
    .join(',');

  const rows = entries.map((entry) => {
    const project = projectMap.get(entry.projectId);
    const hours = (entry.durationSeconds / 3600).toFixed(2);
    const earnings = calculateAmount(
      entry.durationSeconds,
      entry.hourlyRateSnapshot,
      entry.billable,
    ).toFixed(2);

    return [
      entry.date,
      project?.name ?? headers.noProject,
      project?.client ?? '',
      entry.description,
      formatTimeHHMM(entry.startTime),
      formatTimeHHMM(entry.endTime),
      formatClockHMS(entry.durationSeconds),
      hours,
      entry.billable ? headers.yes : headers.no,
      entry.hourlyRateSnapshot.toFixed(2),
      currency,
      earnings,
    ]
      .map(escapeCsvField)
      .join(',');
  });

  // Include UTF-8 BOM so Excel / LibreOffice open Albanian diacritics cleanly
  return `\uFEFF${[headerRow, ...rows].join('\r\n')}`;
}

export function downloadEntriesCsv(
  entries: TimeEntry[],
  projectMap: Map<number, Project>,
  currency: Currency,
  headers: CsvHeaders,
): void {
  const csv = buildEntriesCsv(entries, projectMap, currency, headers);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `time-tracker-${getTodayKey()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

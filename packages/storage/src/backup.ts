import type { Dexie } from 'dexie';
import { z } from 'zod';

export const BackupSchema = z.object({
  appId: z.string().min(1),
  schemaVersion: z.number(),
  exportedAt: z.string(),
  tables: z.record(z.string(), z.array(z.any())),
});

export type BackupPayload = z.infer<typeof BackupSchema>;

function formatDateYYYYMMDD(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Exports all tables from the given Dexie database as a JSON backup file download.
 */
export async function exportDatabase(db: Dexie, appId: string): Promise<void> {
  if (!db.isOpen()) {
    await db.open();
  }

  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }

  const payload: BackupPayload = {
    appId,
    schemaVersion: db.verno,
    exportedAt: new Date().toISOString(),
    tables,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const filename = `${appId}-backup-${formatDateYYYYMMDD(new Date())}.json`;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  URL.revokeObjectURL(url);
}

/**
 * Parses, validates, and atomically restores a JSON backup file into the given Dexie database.
 */
export async function importDatabase(
  db: Dexie,
  file: File,
  expectedAppId: string,
): Promise<{ importedRows: number }> {
  let rawText: string;
  try {
    rawText = await file.text();
  } catch {
    throw new Error('Failed to read the selected backup file.');
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new Error('Invalid backup file: content is not valid JSON.');
  }

  const result = BackupSchema.safeParse(parsedJson);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid backup file format: ${details}`);
  }

  const payload = result.data;
  if (payload.appId !== expectedAppId) {
    throw new Error(
      `Backup app mismatch: expected "${expectedAppId}", but the file belongs to "${payload.appId}".`,
    );
  }

  if (!db.isOpen()) {
    await db.open();
  }

  const tableNames = new Set(db.tables.map((table) => table.name));
  const payloadTableNames = Object.keys(payload.tables);
  if (
    payloadTableNames.length > 0 &&
    !payloadTableNames.some((name) => tableNames.has(name))
  ) {
    throw new Error(
      `Backup does not contain any tables matching "${expectedAppId}".`,
    );
  }

  let importedRows = 0;

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
      const rows = Object.hasOwn(payload.tables, table.name)
        ? payload.tables[table.name]
        : [];
      if (rows && rows.length > 0) {
        await table.bulkPut(rows);
        importedRows += rows.length;
      }
    }
  });

  return { importedRows };
}

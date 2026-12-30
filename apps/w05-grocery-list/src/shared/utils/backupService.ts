import { APP_ID, db } from '../../db';

export interface GroceryBackupFile {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, unknown[]>;
}

export async function exportFullBackup(): Promise<GroceryBackupFile> {
  const data: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    data[table.name] = await table.toArray();
  }
  return {
    app: APP_ID,
    schemaVersion: db.verno,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function downloadBackupJson(): Promise<void> {
  const backup = await exportFullBackup();
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const datePart = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${APP_ID}-backup-${datePart}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function validateBackupPayload(
  raw: unknown,
  language: 'en' | 'sq' = 'en',
): GroceryBackupFile {
  const isSq = language === 'sq';
  if (!raw || typeof raw !== 'object') {
    throw new Error(
      isSq
        ? 'Struktura e skedarit JSON nuk është e vlefshme'
        : 'Invalid JSON backup structure',
    );
  }
  const obj = raw as Partial<GroceryBackupFile>;
  if (obj.app !== APP_ID || !obj.data || typeof obj.data !== 'object') {
    throw new Error(
      isSq
        ? 'Skedari nuk është kopje rezervë e vlefshme e Smart Grocery List'
        : 'File is not a valid Smart Grocery List backup',
    );
  }
  return obj as GroceryBackupFile;
}

export async function restoreBackupJson(
  payload: GroceryBackupFile,
  mode: 'replace' | 'merge',
): Promise<{ importedTables: number; totalRows: number }> {
  let importedTables = 0;
  let totalRows = 0;

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = payload.data[table.name];
      if (!Array.isArray(rows)) continue;

      if (mode === 'replace') {
        await table.clear();
        if (rows.length > 0) {
          await table.bulkPut(rows);
        }
      } else {
        // Merge mode: put items (strip auto-inc IDs for items/carts/lists if merging to avoid overwriting)
        if (table.name === 'settings' || table.name === 'categories') {
          if (rows.length > 0) await table.bulkPut(rows);
        } else {
          for (const row of rows) {
            const copy = { ...(row as Record<string, unknown>) };
            delete copy.id;
            await table.add(copy);
          }
        }
      }
      importedTables += 1;
      totalRows += rows.length;
    }
  });

  return { importedTables, totalRows };
}

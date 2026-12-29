import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { exportSnapshot, listTransactions } from '@/db/repository';

function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

async function shareFile(file: File, mimeType: string, title: string): Promise<void> {
  if (Platform.OS === 'web') {
    // Sur le web, on déclenche un téléchargement via un blob.
    const blob = new Blob([await file.text()], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    URL.revokeObjectURL(url);
    return;
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title });
  }
}

/** Export JSON de toutes les tables locales. */
export async function exportJson(db: SQLiteDatabase): Promise<string> {
  const snapshot = await exportSnapshot(db);
  const file = new File(Paths.cache, `suivi-export-${Date.now()}.json`);
  file.create({ overwrite: true });
  await file.write(JSON.stringify(snapshot, null, 2));
  await shareFile(file, 'application/json', 'Exporter les données');
  return file.uri;
}

/** Export CSV des transactions (ouvrable dans un tableur). */
export async function exportTransactionsCsv(db: SQLiteDatabase): Promise<string> {
  const rows = await listTransactions(db, 5000);
  const header = 'id,type,amount_cents,category_id,note,occurred_on,updated_at';
  const lines = rows.map((row) =>
    [
      row.id,
      row.type,
      String(row.amount_cents),
      row.category_id,
      csvEscape(row.note ?? ''),
      row.occurred_on,
      row.updated_at,
    ].join(','),
  );
  const file = new File(Paths.cache, `suivi-transactions-${Date.now()}.csv`);
  file.create({ overwrite: true });
  await file.write([header, ...lines].join('\n'));
  await shareFile(file, 'text/csv', 'Exporter les transactions');
  return file.uri;
}

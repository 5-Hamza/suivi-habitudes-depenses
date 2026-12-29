import type { SQLiteDatabase } from 'expo-sqlite';

import { SCHEMA_SQL } from '@/db/schema';
import { seedIfNeeded } from '@/db/seed';

const SCHEMA_VERSION = 1;

/**
 * Applique le schéma puis les données initiales.
 * `user_version` permet d'ajouter des migrations futures sans casser les données.
 */
export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  if (current < SCHEMA_VERSION) {
    await db.execAsync(SCHEMA_SQL);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  }

  await seedIfNeeded(db);
}

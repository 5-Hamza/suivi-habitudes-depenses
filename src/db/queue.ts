import type { SQLiteDatabase } from 'expo-sqlite';

import type { SyncEntity, SyncOperation } from '@/types/models';
import { createId, nowIso } from '@/utils/ids';

/**
 * Empile une mutation locale. Si la même entité est déjà en file,
 * on remplace le payload pour n'envoyer que le dernier état (coalescence).
 */
export async function enqueueMutation(
  db: SQLiteDatabase,
  entity: SyncEntity,
  entityId: string,
  operation: SyncOperation,
  payload: unknown,
): Promise<void> {
  await db.runAsync('DELETE FROM sync_queue WHERE entity = ? AND entity_id = ?', entity, entityId);
  await db.runAsync(
    `INSERT INTO sync_queue (id, entity, entity_id, operation, payload, created_at, attempts, last_error)
     VALUES (?, ?, ?, ?, ?, ?, 0, NULL)`,
    createId(),
    entity,
    entityId,
    operation,
    JSON.stringify(payload),
    nowIso(),
  );
}

export async function getMeta(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM sync_meta WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setMeta(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO sync_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

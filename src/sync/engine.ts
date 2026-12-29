import NetInfo from '@react-native-community/netinfo';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getMeta, setMeta } from '@/db/queue';
import { getSupabase } from '@/sync/client';
import { isSupabaseConfigured } from '@/sync/config';
import { resolveConflict, type Versioned } from '@/sync/conflicts';
import type { SyncEntity, SyncQueueItem } from '@/types/models';

const TABLES: SyncEntity[] = [
  'categories',
  'transactions',
  'habits',
  'habit_logs',
  'budgets',
  'settings',
];

export interface SyncResult {
  status: 'skipped' | 'offline' | 'unauthenticated' | 'ok' | 'error';
  pushed: number;
  pulled: number;
  message: string;
}

/**
 * Moteur de synchronisation local-first.
 *
 * Cycle :
 * 1. Si Supabase n'est pas configuré → on ne fait rien (mode hors ligne intégral).
 * 2. Si l'appareil est hors réseau → la file locale est conservée.
 * 3. Push : on envoie la file `sync_queue` (upsert / tombstone).
 * 4. Pull : on récupère les lignes distantes plus récentes que le curseur.
 * 5. Conflit : voir `resolveConflict`.
 */
export async function syncNow(db: SQLiteDatabase): Promise<SyncResult> {
  if (!isSupabaseConfigured()) {
    return {
      status: 'skipped',
      pushed: 0,
      pulled: 0,
      message: 'Supabase non configuré — mode local uniquement.',
    };
  }

  const network = await NetInfo.fetch();
  if (!network.isConnected) {
    return {
      status: 'offline',
      pushed: 0,
      pulled: 0,
      message: 'Hors ligne — les modifications restent dans la file locale.',
    };
  }

  const supabase = getSupabase();
  if (!supabase) {
    return {
      status: 'skipped',
      pushed: 0,
      pulled: 0,
      message: 'Client Supabase indisponible.',
    };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) {
    return {
      status: 'unauthenticated',
      pushed: 0,
      pulled: 0,
      message: 'Connectez-vous pour synchroniser.',
    };
  }

  try {
    const pushed = await pushQueue(db, userId);
    const pulled = await pullRemote(db, userId);
    await setMeta(db, 'last_sync_at', new Date().toISOString());
    return {
      status: 'ok',
      pushed,
      pulled,
      message: `Synchronisé : ${pushed} envoi(s), ${pulled} réception(s).`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur de synchronisation';
    return { status: 'error', pushed: 0, pulled: 0, message };
  }
}

async function pushQueue(db: SQLiteDatabase, userId: string): Promise<number> {
  const supabase = getSupabase();
  if (!supabase) {
    return 0;
  }

  const items = await db.getAllAsync<SyncQueueItem>(
    'SELECT * FROM sync_queue ORDER BY created_at ASC',
  );
  let pushed = 0;

  for (const item of items) {
    const payload = JSON.parse(item.payload) as Record<string, unknown>;
    const row = { ...payload, user_id: userId };

    const { error } = await supabase.from(item.entity).upsert(row, {
      onConflict: item.entity === 'settings' ? 'user_id,key' : 'id',
    });

    if (error) {
      await db.runAsync(
        'UPDATE sync_queue SET attempts = attempts + 1, last_error = ? WHERE id = ?',
        error.message,
        item.id,
      );
      throw new Error(error.message);
    }

    await db.runAsync('DELETE FROM sync_queue WHERE id = ?', item.id);
    pushed += 1;
  }

  return pushed;
}

async function pullRemote(db: SQLiteDatabase, userId: string): Promise<number> {
  const supabase = getSupabase();
  if (!supabase) {
    return 0;
  }

  const cursor = (await getMeta(db, 'pull_cursor')) ?? '1970-01-01T00:00:00.000Z';
  let pulled = 0;
  let maxSeen = cursor;

  for (const table of TABLES) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .gt('updated_at', cursor);

    if (error) {
      throw new Error(error.message);
    }

    for (const remote of data ?? []) {
      const applied = await applyRemoteRow(db, table, remote as Record<string, unknown>);
      if (applied) {
        pulled += 1;
      }
      const stamp = String((remote as { updated_at?: string }).updated_at ?? '');
      if (stamp > maxSeen) {
        maxSeen = stamp;
      }
    }
  }

  await setMeta(db, 'pull_cursor', maxSeen);
  return pulled;
}

/** Convertit une valeur distante en paramètre SQLite autorisé. */
function toBindValue(value: unknown): string | number | null | boolean {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  return JSON.stringify(value);
}

async function applyRemoteRow(
  db: SQLiteDatabase,
  table: SyncEntity,
  remote: Record<string, unknown>,
): Promise<boolean> {
  const idKey = table === 'settings' ? 'key' : 'id';
  const id = String(remote[idKey] ?? '');
  if (!id) {
    return false;
  }

  const local = await db.getFirstAsync<Versioned & Record<string, unknown>>(
    `SELECT * FROM ${table} WHERE ${idKey} = ?`,
    id,
  );

  if (local) {
    const winner = resolveConflict(local, remote as Versioned);
    if (winner === 'local') {
      // La copie locale est plus récente : elle reste en file pour le prochain push.
      return false;
    }
  }

  if (table === 'settings') {
    await db.runAsync(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      String(remote.key),
      String(remote.value ?? ''),
      String(remote.updated_at ?? ''),
    );
    return true;
  }

  const columns = Object.keys(remote).filter((key) => key !== 'user_id');
  const placeholders = columns.map(() => '?').join(', ');
  const updates = columns
    .filter((key) => key !== 'id')
    .map((key) => `${key} = excluded.${key}`)
    .join(', ');
  const values = columns.map((key) => toBindValue(remote[key]));

  await db.runAsync(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})
     ON CONFLICT(id) DO UPDATE SET ${updates}`,
    ...values,
  );
  return true;
}

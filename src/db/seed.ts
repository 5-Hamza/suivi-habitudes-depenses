import type { SQLiteDatabase } from 'expo-sqlite';

import { createId, nowIso } from '@/utils/ids';

const DEFAULT_CATEGORIES: Array<{
  name: string;
  kind: 'expense' | 'income' | 'habit';
  color: string;
  icon: string;
}> = [
  { name: 'Alimentation', kind: 'expense', color: '#34D399', icon: 'cart' },
  { name: 'Transport', kind: 'expense', color: '#38BDF8', icon: 'bus' },
  { name: 'Logement', kind: 'expense', color: '#A78BFA', icon: 'home' },
  { name: 'Loisirs', kind: 'expense', color: '#FBBF24', icon: 'sparkles' },
  { name: 'Santé', kind: 'expense', color: '#FB7185', icon: 'heart' },
  { name: 'Salaire', kind: 'income', color: '#4ADE80', icon: 'cash' },
  { name: 'Sport', kind: 'habit', color: '#22D3EE', icon: 'fitness' },
  { name: 'Lecture', kind: 'habit', color: '#F472B6', icon: 'book' },
];

/** Insère les catégories et réglages par défaut au premier lancement. */
export async function seedIfNeeded(db: SQLiteDatabase): Promise<void> {
  const existing = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM categories',
  );
  if ((existing?.count ?? 0) > 0) {
    return;
  }

  const stamp = nowIso();
  for (const [index, category] of DEFAULT_CATEGORIES.entries()) {
    await db.runAsync(
      `INSERT INTO categories
        (id, name, kind, color, icon, sort_order, created_at, updated_at, deleted_at, revision)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 1)`,
      createId(),
      category.name,
      category.kind,
      category.color,
      category.icon,
      index,
      stamp,
      stamp,
    );
  }

  const defaults: Array<[string, string]> = [
    ['currency', 'EUR'],
    ['reminder_enabled', '1'],
    ['reminder_hour', '20'],
    ['reminder_minute', '0'],
    ['habit_reminder_enabled', '1'],
    ['budget_alerts_enabled', '1'],
  ];

  for (const [key, value] of defaults) {
    await db.runAsync(
      'INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)',
      key,
      value,
      stamp,
    );
  }
}

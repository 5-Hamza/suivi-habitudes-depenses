import type { SQLiteDatabase } from 'expo-sqlite';

import { enqueueMutation } from '@/db/queue';
import type {
  Budget,
  Category,
  CategoryKind,
  CategorySpend,
  DashboardKpis,
  DaySpend,
  Habit,
  HabitDay,
  HabitLog,
  SettingRow,
  Transaction,
  TransactionType,
} from '@/types/models';
import { currentYearMonth, lastNDays, shortDayLabel, toDayKey } from '@/utils/dates';
import { createId, nowIso } from '@/utils/ids';

const ALIVE = 'deleted_at IS NULL';

export async function listCategories(
  db: SQLiteDatabase,
  kind?: CategoryKind,
): Promise<Category[]> {
  if (kind) {
    return db.getAllAsync<Category>(
      `SELECT * FROM categories WHERE ${ALIVE} AND kind = ? ORDER BY sort_order, name`,
      kind,
    );
  }
  return db.getAllAsync<Category>(
    `SELECT * FROM categories WHERE ${ALIVE} ORDER BY kind, sort_order, name`,
  );
}

export async function upsertCategory(
  db: SQLiteDatabase,
  input: { id?: string; name: string; kind: CategoryKind; color: string; icon: string },
): Promise<Category> {
  const stamp = nowIso();
  if (input.id) {
    const current = await db.getFirstAsync<Category>('SELECT * FROM categories WHERE id = ?', input.id);
    if (!current) {
      throw new Error('Catégorie introuvable');
    }
    const next: Category = {
      ...current,
      name: input.name,
      kind: input.kind,
      color: input.color,
      icon: input.icon,
      updated_at: stamp,
      revision: current.revision + 1,
      deleted_at: null,
    };
    await db.runAsync(
      `UPDATE categories SET name = ?, kind = ?, color = ?, icon = ?, updated_at = ?, revision = ?, deleted_at = NULL
       WHERE id = ?`,
      next.name,
      next.kind,
      next.color,
      next.icon,
      next.updated_at,
      next.revision,
      next.id,
    );
    await enqueueMutation(db, 'categories', next.id, 'upsert', next);
    return next;
  }

  const created: Category = {
    id: createId(),
    name: input.name,
    kind: input.kind,
    color: input.color,
    icon: input.icon,
    sort_order: 99,
    created_at: stamp,
    updated_at: stamp,
    deleted_at: null,
    revision: 1,
  };
  await db.runAsync(
    `INSERT INTO categories
      (id, name, kind, color, icon, sort_order, created_at, updated_at, deleted_at, revision)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 1)`,
    created.id,
    created.name,
    created.kind,
    created.color,
    created.icon,
    created.sort_order,
    created.created_at,
    created.updated_at,
  );
  await enqueueMutation(db, 'categories', created.id, 'upsert', created);
  return created;
}

export async function deleteCategory(db: SQLiteDatabase, id: string): Promise<void> {
  const current = await db.getFirstAsync<Category>('SELECT * FROM categories WHERE id = ?', id);
  if (!current) {
    return;
  }
  const stamp = nowIso();
  const next = { ...current, deleted_at: stamp, updated_at: stamp, revision: current.revision + 1 };
  await db.runAsync(
    'UPDATE categories SET deleted_at = ?, updated_at = ?, revision = ? WHERE id = ?',
    stamp,
    stamp,
    next.revision,
    id,
  );
  await enqueueMutation(db, 'categories', id, 'delete', next);
}

export async function listTransactions(db: SQLiteDatabase, limit = 200): Promise<Transaction[]> {
  return db.getAllAsync<Transaction>(
    `SELECT * FROM transactions WHERE ${ALIVE} ORDER BY occurred_on DESC, created_at DESC LIMIT ?`,
    limit,
  );
}

export async function addTransaction(
  db: SQLiteDatabase,
  input: {
    type: TransactionType;
    amount_cents: number;
    category_id: string;
    note?: string;
    occurred_on?: string;
  },
): Promise<Transaction> {
  const stamp = nowIso();
  const created: Transaction = {
    id: createId(),
    type: input.type,
    amount_cents: input.amount_cents,
    category_id: input.category_id,
    note: input.note?.trim() ? input.note.trim() : null,
    occurred_on: input.occurred_on ?? toDayKey(),
    created_at: stamp,
    updated_at: stamp,
    deleted_at: null,
    revision: 1,
  };
  await db.runAsync(
    `INSERT INTO transactions
      (id, type, amount_cents, category_id, note, occurred_on, created_at, updated_at, deleted_at, revision)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 1)`,
    created.id,
    created.type,
    created.amount_cents,
    created.category_id,
    created.note,
    created.occurred_on,
    created.created_at,
    created.updated_at,
  );
  await enqueueMutation(db, 'transactions', created.id, 'upsert', created);
  return created;
}

export async function deleteTransaction(db: SQLiteDatabase, id: string): Promise<void> {
  const current = await db.getFirstAsync<Transaction>('SELECT * FROM transactions WHERE id = ?', id);
  if (!current) {
    return;
  }
  const stamp = nowIso();
  const next = { ...current, deleted_at: stamp, updated_at: stamp, revision: current.revision + 1 };
  await db.runAsync(
    'UPDATE transactions SET deleted_at = ?, updated_at = ?, revision = ? WHERE id = ?',
    stamp,
    stamp,
    next.revision,
    id,
  );
  await enqueueMutation(db, 'transactions', id, 'delete', next);
}

export async function listHabits(db: SQLiteDatabase): Promise<Habit[]> {
  return db.getAllAsync<Habit>(`SELECT * FROM habits WHERE ${ALIVE} ORDER BY name`);
}

export async function addHabit(
  db: SQLiteDatabase,
  input: {
    name: string;
    category_id?: string | null;
    color: string;
    target_per_week?: number;
    reminder_hour?: number | null;
    reminder_minute?: number | null;
  },
): Promise<Habit> {
  const stamp = nowIso();
  const created: Habit = {
    id: createId(),
    name: input.name.trim(),
    category_id: input.category_id ?? null,
    color: input.color,
    target_per_week: input.target_per_week ?? 7,
    reminder_hour: input.reminder_hour ?? null,
    reminder_minute: input.reminder_minute ?? null,
    created_at: stamp,
    updated_at: stamp,
    deleted_at: null,
    revision: 1,
  };
  await db.runAsync(
    `INSERT INTO habits
      (id, name, category_id, color, target_per_week, reminder_hour, reminder_minute, created_at, updated_at, deleted_at, revision)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1)`,
    created.id,
    created.name,
    created.category_id,
    created.color,
    created.target_per_week,
    created.reminder_hour,
    created.reminder_minute,
    created.created_at,
    created.updated_at,
  );
  await enqueueMutation(db, 'habits', created.id, 'upsert', created);
  return created;
}

export async function deleteHabit(db: SQLiteDatabase, id: string): Promise<void> {
  const current = await db.getFirstAsync<Habit>('SELECT * FROM habits WHERE id = ?', id);
  if (!current) {
    return;
  }
  const stamp = nowIso();
  const next = { ...current, deleted_at: stamp, updated_at: stamp, revision: current.revision + 1 };
  await db.runAsync(
    'UPDATE habits SET deleted_at = ?, updated_at = ?, revision = ? WHERE id = ?',
    stamp,
    stamp,
    next.revision,
    id,
  );
  await enqueueMutation(db, 'habits', id, 'delete', next);
}

export async function listHabitLogsForDay(db: SQLiteDatabase, day: string): Promise<HabitLog[]> {
  return db.getAllAsync<HabitLog>(
    `SELECT * FROM habit_logs WHERE ${ALIVE} AND logged_on = ?`,
    day,
  );
}

/** Coche ou décoche une habitude pour un jour donné. */
export async function toggleHabitLog(
  db: SQLiteDatabase,
  habitId: string,
  day: string,
): Promise<boolean> {
  const existing = await db.getFirstAsync<HabitLog>(
    'SELECT * FROM habit_logs WHERE habit_id = ? AND logged_on = ?',
    habitId,
    day,
  );
  const stamp = nowIso();

  if (!existing) {
    const created: HabitLog = {
      id: createId(),
      habit_id: habitId,
      logged_on: day,
      completed: 1,
      created_at: stamp,
      updated_at: stamp,
      deleted_at: null,
      revision: 1,
    };
    await db.runAsync(
      `INSERT INTO habit_logs
        (id, habit_id, logged_on, completed, created_at, updated_at, deleted_at, revision)
       VALUES (?, ?, ?, 1, ?, ?, NULL, 1)`,
      created.id,
      created.habit_id,
      created.logged_on,
      created.created_at,
      created.updated_at,
    );
    await enqueueMutation(db, 'habit_logs', created.id, 'upsert', created);
    return true;
  }

  const completed = existing.deleted_at || existing.completed === 0 ? 1 : 0;
  const next: HabitLog = {
    ...existing,
    completed,
    deleted_at: completed === 1 ? null : stamp,
    updated_at: stamp,
    revision: existing.revision + 1,
  };
  await db.runAsync(
    'UPDATE habit_logs SET completed = ?, deleted_at = ?, updated_at = ?, revision = ? WHERE id = ?',
    next.completed,
    next.deleted_at,
    next.updated_at,
    next.revision,
    next.id,
  );
  await enqueueMutation(
    db,
    'habit_logs',
    next.id,
    next.deleted_at ? 'delete' : 'upsert',
    next,
  );
  return completed === 1;
}

export async function getBudget(
  db: SQLiteDatabase,
  year: number,
  month: number,
): Promise<Budget | null> {
  return db.getFirstAsync<Budget>(
    `SELECT * FROM budgets WHERE ${ALIVE} AND year = ? AND month = ?`,
    year,
    month,
  );
}

export async function upsertBudget(
  db: SQLiteDatabase,
  input: { year: number; month: number; amount_cents: number; alert_threshold: number },
): Promise<Budget> {
  const stamp = nowIso();
  const existing = await db.getFirstAsync<Budget>(
    'SELECT * FROM budgets WHERE year = ? AND month = ?',
    input.year,
    input.month,
  );

  if (existing) {
    const next: Budget = {
      ...existing,
      amount_cents: input.amount_cents,
      alert_threshold: input.alert_threshold,
      deleted_at: null,
      updated_at: stamp,
      revision: existing.revision + 1,
    };
    await db.runAsync(
      `UPDATE budgets SET amount_cents = ?, alert_threshold = ?, deleted_at = NULL, updated_at = ?, revision = ?
       WHERE id = ?`,
      next.amount_cents,
      next.alert_threshold,
      next.updated_at,
      next.revision,
      next.id,
    );
    await enqueueMutation(db, 'budgets', next.id, 'upsert', next);
    return next;
  }

  const created: Budget = {
    id: createId(),
    year: input.year,
    month: input.month,
    amount_cents: input.amount_cents,
    alert_threshold: input.alert_threshold,
    created_at: stamp,
    updated_at: stamp,
    deleted_at: null,
    revision: 1,
  };
  await db.runAsync(
    `INSERT INTO budgets
      (id, year, month, amount_cents, alert_threshold, created_at, updated_at, deleted_at, revision)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 1)`,
    created.id,
    created.year,
    created.month,
    created.amount_cents,
    created.alert_threshold,
    created.created_at,
    created.updated_at,
  );
  await enqueueMutation(db, 'budgets', created.id, 'upsert', created);
  return created;
}

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<SettingRow>('SELECT * FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  const stamp = nowIso();
  await db.runAsync(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    key,
    value,
    stamp,
  );
  await enqueueMutation(db, 'settings', key, 'upsert', { key, value, updated_at: stamp });
}

export async function getAllSettings(db: SQLiteDatabase): Promise<Record<string, string>> {
  const rows = await db.getAllAsync<SettingRow>('SELECT * FROM settings');
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export async function monthSpendCents(
  db: SQLiteDatabase,
  year: number,
  month: number,
): Promise<{ spent: number; income: number }> {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const spent = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount_cents), 0) as total FROM transactions
     WHERE ${ALIVE} AND type = 'expense' AND occurred_on LIKE ?`,
    `${prefix}%`,
  );
  const income = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount_cents), 0) as total FROM transactions
     WHERE ${ALIVE} AND type = 'income' AND occurred_on LIKE ?`,
    `${prefix}%`,
  );
  return { spent: spent?.total ?? 0, income: income?.total ?? 0 };
}

export async function loadDashboard(db: SQLiteDatabase): Promise<{
  kpis: DashboardKpis;
  weekSpend: DaySpend[];
  habitWeek: HabitDay[];
}> {
  const { year, month } = currentYearMonth();
  const today = toDayKey();
  const { spent, income } = await monthSpendCents(db, year, month);
  const budget = await getBudget(db, year, month);
  const budgetCents = budget?.amount_cents ?? 0;
  const habits = await listHabits(db);
  const logs = await listHabitLogsForDay(db, today);
  const doneIds = new Set(logs.filter((log) => log.completed === 1).map((log) => log.habit_id));

  const days = lastNDays(7);
  const weekSpend: DaySpend[] = [];
  const habitWeek: HabitDay[] = [];

  for (const day of days) {
    const row = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount_cents), 0) as total FROM transactions
       WHERE ${ALIVE} AND type = 'expense' AND occurred_on = ?`,
      day,
    );
    weekSpend.push({
      day,
      label: shortDayLabel(day),
      amount: (row?.total ?? 0) / 100,
    });

    const dayLogs = await listHabitLogsForDay(db, day);
    const done = dayLogs.filter((log) => log.completed === 1).length;
    habitWeek.push({
      day,
      label: shortDayLabel(day),
      rate: habits.length === 0 ? 0 : Math.round((done / habits.length) * 100),
    });
  }

  return {
    kpis: {
      spentCents: spent,
      incomeCents: income,
      budgetCents,
      remainingCents: budgetCents - spent,
      budgetRatio: budgetCents > 0 ? spent / budgetCents : 0,
      habitsDoneToday: doneIds.size,
      habitsTotal: habits.length,
      streakDays: await computeStreak(db, habits.length),
    },
    weekSpend,
    habitWeek,
  };
}

async function computeStreak(db: SQLiteDatabase, habitCount: number): Promise<number> {
  if (habitCount === 0) {
    return 0;
  }
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 60; i += 1) {
    const day = toDayKey(cursor);
    const logs = await listHabitLogsForDay(db, day);
    const done = logs.filter((log) => log.completed === 1).length;
    if (done === 0) {
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export async function categorySpendThisMonth(db: SQLiteDatabase): Promise<CategorySpend[]> {
  const { year, month } = currentYearMonth();
  const prefix = `${year}-${String(month).padStart(2, '0')}%`;
  return db.getAllAsync<CategorySpend>(
    `SELECT c.name as name, c.color as color, COALESCE(SUM(t.amount_cents), 0) / 100.0 as amount
     FROM categories c
     LEFT JOIN transactions t
       ON t.category_id = c.id AND t.deleted_at IS NULL AND t.type = 'expense' AND t.occurred_on LIKE ?
     WHERE c.deleted_at IS NULL AND c.kind = 'expense'
     GROUP BY c.id
     HAVING amount > 0
     ORDER BY amount DESC`,
    prefix,
  );
}

export async function monthlyTotals(
  db: SQLiteDatabase,
  months = 6,
): Promise<Array<{ label: string; amount: number }>> {
  const result: Array<{ label: string; amount: number }> = [];
  const cursor = new Date();
  cursor.setDate(1);
  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(cursor.getFullYear(), cursor.getMonth() - i, 1);
    const { spent } = await monthSpendCents(db, date.getFullYear(), date.getMonth() + 1);
    result.push({
      label: date.toLocaleDateString('fr-FR', { month: 'short' }),
      amount: spent / 100,
    });
  }
  return result;
}

/** Instantané complet pour l'export JSON. */
export async function exportSnapshot(db: SQLiteDatabase): Promise<Record<string, unknown>> {
  const [categories, transactions, habits, habitLogs, budgets, settings] = await Promise.all([
    db.getAllAsync('SELECT * FROM categories'),
    db.getAllAsync('SELECT * FROM transactions'),
    db.getAllAsync('SELECT * FROM habits'),
    db.getAllAsync('SELECT * FROM habit_logs'),
    db.getAllAsync('SELECT * FROM budgets'),
    db.getAllAsync('SELECT * FROM settings'),
  ]);
  return {
    exported_at: nowIso(),
    categories,
    transactions,
    habits,
    habit_logs: habitLogs,
    budgets,
    settings,
  };
}

export async function pendingSyncCount(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM sync_queue');
  return row?.count ?? 0;
}

/**
 * Types métier partagés par SQLite, la synchronisation et l'interface.
 */

export type CategoryKind = 'expense' | 'income' | 'habit';
export type TransactionType = 'expense' | 'income';
export type SyncEntity =
  | 'categories'
  | 'transactions'
  | 'habits'
  | 'habit_logs'
  | 'budgets'
  | 'settings';
export type SyncOperation = 'upsert' | 'delete';

/** Champs communs à toutes les lignes synchronisables. */
export interface SyncableRow {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  revision: number;
}

export interface Category extends SyncableRow {
  name: string;
  kind: CategoryKind;
  color: string;
  icon: string;
  sort_order: number;
}

export interface Transaction extends SyncableRow {
  type: TransactionType;
  amount_cents: number;
  category_id: string;
  note: string | null;
  occurred_on: string;
}

export interface Habit extends SyncableRow {
  name: string;
  category_id: string | null;
  color: string;
  target_per_week: number;
  reminder_hour: number | null;
  reminder_minute: number | null;
}

export interface HabitLog extends SyncableRow {
  habit_id: string;
  logged_on: string;
  completed: number;
}

export interface Budget extends SyncableRow {
  year: number;
  month: number;
  amount_cents: number;
  alert_threshold: number;
}

export interface SettingRow {
  key: string;
  value: string;
  updated_at: string;
}

export interface SyncQueueItem {
  id: string;
  entity: SyncEntity;
  entity_id: string;
  operation: SyncOperation;
  payload: string;
  created_at: string;
  attempts: number;
  last_error: string | null;
}

export interface DashboardKpis {
  spentCents: number;
  incomeCents: number;
  budgetCents: number;
  remainingCents: number;
  budgetRatio: number;
  habitsDoneToday: number;
  habitsTotal: number;
  streakDays: number;
}

export interface DaySpend {
  day: string;
  label: string;
  amount: number;
}

export interface CategorySpend {
  name: string;
  color: string;
  amount: number;
}

export interface HabitDay {
  day: string;
  label: string;
  rate: number;
}

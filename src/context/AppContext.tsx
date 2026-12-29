import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  addHabit,
  addTransaction,
  categorySpendThisMonth,
  deleteCategory,
  deleteHabit,
  deleteTransaction,
  getAllSettings,
  getBudget,
  listCategories,
  listHabitLogsForDay,
  listHabits,
  listTransactions,
  loadDashboard,
  monthlyTotals,
  pendingSyncCount,
  setSetting,
  toggleHabitLog,
  upsertBudget,
  upsertCategory,
} from '@/db/repository';
import { notifyBudgetAlert, scheduleDailyReminder, scheduleHabitReminder } from '@/notifications/reminders';
import { getSupabase } from '@/sync/client';
import { isSupabaseConfigured } from '@/sync/config';
import { syncNow, type SyncResult } from '@/sync/engine';
import type {
  Budget,
  Category,
  CategoryKind,
  CategorySpend,
  DashboardKpis,
  DaySpend,
  Habit,
  HabitDay,
  Transaction,
  TransactionType,
} from '@/types/models';
import { currentYearMonth, toDayKey } from '@/utils/dates';
import { hapticSuccess, hapticWarning } from '@/utils/haptics';

interface AppContextValue {
  ready: boolean;
  categories: Category[];
  transactions: Transaction[];
  habits: Habit[];
  completedHabitIds: Set<string>;
  settings: Record<string, string>;
  budget: Budget | null;
  kpis: DashboardKpis | null;
  weekSpend: DaySpend[];
  habitWeek: HabitDay[];
  categorySpend: CategorySpend[];
  monthly: Array<{ label: string; amount: number }>;
  pendingSync: number;
  lastSyncMessage: string;
  supabaseReady: boolean;
  userEmail: string | null;
  refresh: () => Promise<void>;
  saveTransaction: (input: {
    type: TransactionType;
    amount_cents: number;
    category_id: string;
    note?: string;
  }) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  saveHabit: (input: { name: string; color: string; category_id?: string | null }) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
  toggleHabit: (habitId: string) => Promise<void>;
  saveCategory: (input: {
    id?: string;
    name: string;
    kind: CategoryKind;
    color: string;
    icon: string;
  }) => Promise<void>;
  removeCategory: (id: string) => Promise<void>;
  saveBudget: (amountCents: number, threshold: number) => Promise<void>;
  updateSetting: (key: string, value: string) => Promise<void>;
  runSync: () => Promise<SyncResult>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedHabitIds, setCompletedHabitIds] = useState<Set<string>>(new Set());
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [budget, setBudget] = useState<Budget | null>(null);
  const [kpis, setKpis] = useState<DashboardKpis | null>(null);
  const [weekSpend, setWeekSpend] = useState<DaySpend[]>([]);
  const [habitWeek, setHabitWeek] = useState<HabitDay[]>([]);
  const [categorySpend, setCategorySpend] = useState<CategorySpend[]>([]);
  const [monthly, setMonthly] = useState<Array<{ label: string; amount: number }>>([]);
  const [pendingSync, setPendingSync] = useState(0);
  const [lastSyncMessage, setLastSyncMessage] = useState('Mode local');
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const today = toDayKey();
    const { year, month } = currentYearMonth();
    const [
      nextCategories,
      nextTransactions,
      nextHabits,
      logs,
      nextSettings,
      nextBudget,
      dashboard,
      spend,
      months,
      pending,
    ] = await Promise.all([
      listCategories(db),
      listTransactions(db),
      listHabits(db),
      listHabitLogsForDay(db, today),
      getAllSettings(db),
      getBudget(db, year, month),
      loadDashboard(db),
      categorySpendThisMonth(db),
      monthlyTotals(db),
      pendingSyncCount(db),
    ]);

    setCategories(nextCategories);
    setTransactions(nextTransactions);
    setHabits(nextHabits);
    setCompletedHabitIds(
      new Set(logs.filter((log) => log.completed === 1).map((log) => log.habit_id)),
    );
    setSettings(nextSettings);
    setBudget(nextBudget);
    setKpis(dashboard.kpis);
    setWeekSpend(dashboard.weekSpend);
    setHabitWeek(dashboard.habitWeek);
    setCategorySpend(spend);
    setMonthly(months);
    setPendingSync(pending);
    setReady(true);
  }, [db]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Replanifie le rappel quotidien à partir des réglages locaux.
  useEffect(() => {
    if (!ready) {
      return;
    }
    void scheduleDailyReminder(
      (settings.reminder_enabled ?? '1') === '1',
      Number(settings.reminder_hour ?? '20'),
      Number(settings.reminder_minute ?? '0'),
    );
  }, [ready, settings.reminder_enabled, settings.reminder_hour, settings.reminder_minute]);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      return;
    }
    void supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user.email ?? null);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const maybeBudgetAlert = useCallback(
    async (nextBudget: Budget | null, spentCents: number) => {
      if (!nextBudget || nextBudget.amount_cents <= 0) {
        return;
      }
      if ((settings.budget_alerts_enabled ?? '1') !== '1') {
        return;
      }
      const ratio = spentCents / nextBudget.amount_cents;
      if (ratio >= nextBudget.alert_threshold) {
        await hapticWarning();
        await notifyBudgetAlert(ratio, nextBudget.alert_threshold);
      }
    },
    [settings.budget_alerts_enabled],
  );

  const saveTransaction = useCallback<AppContextValue['saveTransaction']>(
    async (input) => {
      await addTransaction(db, input);
      await hapticSuccess();
      await refresh();
      if (input.type === 'expense') {
        const { year, month } = currentYearMonth();
        const currentBudget = await getBudget(db, year, month);
        const dashboard = await loadDashboard(db);
        await maybeBudgetAlert(currentBudget, dashboard.kpis.spentCents);
      }
      if (isSupabaseConfigured()) {
        void syncNow(db).then((result) => setLastSyncMessage(result.message));
      }
    },
    [db, maybeBudgetAlert, refresh],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      categories,
      transactions,
      habits,
      completedHabitIds,
      settings,
      budget,
      kpis,
      weekSpend,
      habitWeek,
      categorySpend,
      monthly,
      pendingSync,
      lastSyncMessage,
      supabaseReady: isSupabaseConfigured(),
      userEmail,
      refresh,
      saveTransaction,
      removeTransaction: async (id) => {
        await deleteTransaction(db, id);
        await refresh();
      },
      saveHabit: async (input) => {
        const habit = await addHabit(db, input);
        await scheduleHabitReminder(habit.id, habit.name, 8, 0);
        await hapticSuccess();
        await refresh();
      },
      removeHabit: async (id) => {
        await deleteHabit(db, id);
        await refresh();
      },
      toggleHabit: async (habitId) => {
        await toggleHabitLog(db, habitId, toDayKey());
        await hapticSuccess();
        await refresh();
      },
      saveCategory: async (input) => {
        await upsertCategory(db, input);
        await hapticSuccess();
        await refresh();
      },
      removeCategory: async (id) => {
        await deleteCategory(db, id);
        await refresh();
      },
      saveBudget: async (amountCents, threshold) => {
        const { year, month } = currentYearMonth();
        await upsertBudget(db, {
          year,
          month,
          amount_cents: amountCents,
          alert_threshold: threshold,
        });
        await hapticSuccess();
        await refresh();
      },
      updateSetting: async (key, value) => {
        await setSetting(db, key, value);
        const next = { ...settings, [key]: value };
        if (
          key === 'reminder_enabled' ||
          key === 'reminder_hour' ||
          key === 'reminder_minute'
        ) {
          await scheduleDailyReminder(
            (next.reminder_enabled ?? '1') === '1',
            Number(next.reminder_hour ?? '20'),
            Number(next.reminder_minute ?? '0'),
          );
        }
        await refresh();
      },
      runSync: async () => {
        const result = await syncNow(db);
        setLastSyncMessage(result.message);
        await refresh();
        return result;
      },
      signIn: async (email, password) => {
        const supabase = getSupabase();
        if (!supabase) {
          return 'Supabase non configuré.';
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error?.message ?? null;
      },
      signUp: async (email, password) => {
        const supabase = getSupabase();
        if (!supabase) {
          return 'Supabase non configuré.';
        }
        const { error } = await supabase.auth.signUp({ email, password });
        return error?.message ?? null;
      },
      signOut: async () => {
        await getSupabase()?.auth.signOut();
        setUserEmail(null);
      },
    }),
    [
      budget,
      categories,
      categorySpend,
      completedHabitIds,
      db,
      habitWeek,
      habits,
      kpis,
      lastSyncMessage,
      monthly,
      pendingSync,
      ready,
      refresh,
      saveTransaction,
      settings,
      transactions,
      userEmail,
      weekSpend,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp doit être utilisé dans AppProvider');
  }
  return ctx;
}

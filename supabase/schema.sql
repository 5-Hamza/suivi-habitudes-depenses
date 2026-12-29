-- Schéma cloud Supabase pour la synchronisation.
-- À exécuter dans l'éditeur SQL du projet. Aucun secret n'est inclus ici.

create table if not exists public.categories (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  kind text not null,
  color text not null,
  icon text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1
);

create table if not exists public.transactions (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  amount_cents integer not null,
  category_id text not null,
  note text,
  occurred_on text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1
);

create table if not exists public.habits (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category_id text,
  color text not null,
  target_per_week integer not null default 7,
  reminder_hour integer,
  reminder_minute integer,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1
);

create table if not exists public.habit_logs (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id text not null,
  logged_on text not null,
  completed integer not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1
);

create table if not exists public.budgets (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  year integer not null,
  month integer not null,
  amount_cents integer not null,
  alert_threshold real not null default 0.8,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1
);

create table if not exists public.settings (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  value text not null,
  updated_at timestamptz not null,
  primary key (user_id, key)
);

alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.budgets enable row level security;
alter table public.settings enable row level security;

-- Chaque utilisateur ne voit et n'écrit que ses propres lignes.
create policy "own categories" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own transactions" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own habits" on public.habits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own habit_logs" on public.habit_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own budgets" on public.budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own settings" on public.settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

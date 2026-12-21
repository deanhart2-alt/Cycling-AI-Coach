-- DAG Coach v1.0 — Permanent Cloud Storage Schema (Supabase Postgres)
-- Ready to apply once Supabase authentication/project access is restored.
-- All tables enforce Row-Level Security (RLS) scoped to auth.uid().

-- 1. Rider profiles
create table if not exists public.rider_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.rider_profiles enable row level security;

create policy "Users manage own rider profile"
  on public.rider_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Planned workouts (one slot per user + date)
create table if not exists public.planned_workouts (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_date date not null,
  workout_type text not null,
  duration_mins integer not null default 0,
  tss integer not null default 0,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, workout_date)
);

create index if not exists idx_planned_workouts_user_date
  on public.planned_workouts (user_id, workout_date);

alter table public.planned_workouts enable row level security;

create policy "Users manage own planned workouts"
  on public.planned_workouts
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Completed & historical rides (supports multiple rides per day)
create table if not exists public.completed_rides (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id text not null,
  ride_date date not null,
  title text,
  workout_type text,
  duration_mins integer,
  distance_km numeric(6,2),
  avg_power_watts integer,
  avg_heart_rate integer,
  tss integer,
  rpe integer,
  structured_feeling text,
  feeling text not null default '',
  notes text not null default '',
  source text not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_completed_rides_user_date
  on public.completed_rides (user_id, ride_date desc);

alter table public.completed_rides enable row level security;

create policy "Users manage own completed rides"
  on public.completed_rides
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Daily check-ins
create table if not exists public.daily_checkins (
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, checkin_date)
);

alter table public.daily_checkins enable row level security;

create policy "Users manage own daily check-ins"
  on public.daily_checkins
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

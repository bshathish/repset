-- RepSets schema — run this in Supabase SQL Editor once.
-- Safe to re-run (uses IF NOT EXISTS where possible).

create extension if not exists "pgcrypto";

-- PROFILES
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  unit        text not null default 'kg' check (unit in ('kg', 'lb')),
  created_at  timestamptz not null default now()
);

-- Body composition & calorie targets (for TDEE / BMR calculations on the Energy page)
alter table public.profiles
  add column if not exists sex                text check (sex is null or sex in ('male','female')),
  add column if not exists birth_year         int  check (birth_year is null or (birth_year between 1900 and 2100)),
  add column if not exists height_cm          numeric(5,1) check (height_cm is null or (height_cm between 50 and 250)),
  add column if not exists weight_kg          numeric(5,1) check (weight_kg is null or (weight_kg between 20 and 300)),
  add column if not exists body_fat_pct       numeric(4,1) check (body_fat_pct is null or (body_fat_pct between 2 and 60)),
  add column if not exists activity_goal      text check (activity_goal is null or activity_goal in ('cut','maintain','bulk')),
  add column if not exists intake_target_kcal int  check (intake_target_kcal is null or intake_target_kcal > 0),
  add column if not exists onboarded_at       timestamptz;

-- WORKOUTS (one per user per day)
create table if not exists public.workouts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  notes       text,
  created_at  timestamptz not null default now(),
  unique (user_id, date)
);
create index if not exists workouts_user_date_idx on public.workouts (user_id, date desc);

-- EXERCISES
create table if not exists public.exercises (
  id          uuid primary key default gen_random_uuid(),
  workout_id  uuid not null references public.workouts(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  position    int not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists exercises_workout_idx on public.exercises (workout_id, position);
create index if not exists exercises_user_idx on public.exercises (user_id);

-- Muscle group tag (chest / shoulder / triceps / back / biceps / leg)
alter table public.exercises
  add column if not exists muscle_group text
  check (muscle_group is null or muscle_group in ('chest','shoulder','triceps','back','biceps','leg'));
create index if not exists exercises_user_muscle_idx on public.exercises (user_id, muscle_group);

-- SETS
create table if not exists public.sets (
  id           uuid primary key default gen_random_uuid(),
  exercise_id  uuid not null references public.exercises(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  position     int not null default 0,
  reps         int not null check (reps > 0),
  weight_kg    numeric(6,2),
  created_at   timestamptz not null default now()
);
create index if not exists sets_exercise_idx on public.sets (exercise_id, position);

-- DAILY STEPS (count + hit-10k flag per day)
create table if not exists public.daily_steps (
  user_id    uuid not null references auth.users(id) on delete cascade,
  date       date not null,
  hit_10k    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- Step count (synced from Google Fit; null means "unknown / manual toggle only")
alter table public.daily_steps
  add column if not exists steps int check (steps is null or steps >= 0);

-- FOOD ENTRIES (per-meal calorie + macro log; multiple rows per day)
create table if not exists public.food_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  time_of_day time,
  title       text not null,
  note        text,
  kcal        int not null check (kcal >= 0),
  protein_g   int check (protein_g is null or protein_g >= 0),
  carbs_g     int check (carbs_g is null or carbs_g >= 0),
  fat_g       int check (fat_g is null or fat_g >= 0),
  tag         text,
  position    int not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists food_entries_user_date_idx on public.food_entries (user_id, date desc);

-- RLS
alter table public.profiles     enable row level security;
alter table public.workouts     enable row level security;
alter table public.exercises    enable row level security;
alter table public.sets         enable row level security;
alter table public.daily_steps  enable row level security;
alter table public.food_entries enable row level security;

-- Policies: a user may only read/write their own rows.
drop policy if exists profiles_self on public.profiles;
create policy profiles_self on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists workouts_self on public.workouts;
create policy workouts_self on public.workouts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists exercises_self on public.exercises;
create policy exercises_self on public.exercises
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists sets_self on public.sets;
create policy sets_self on public.sets
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists daily_steps_self on public.daily_steps;
create policy daily_steps_self on public.daily_steps
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists food_entries_self on public.food_entries;
create policy food_entries_self on public.food_entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

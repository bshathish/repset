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

-- CUSTOM FOODS (per-user food library used by the Dish Builder search)
-- Mirrors the shape of the built-in FOODS entries in src/lib/food-db.js:
--   kcal/protein/carbs/fat are "per 100 unit" when unit in ('g','ml'),
--   or "per 1 unit" for piece/cup/tbsp/tsp.
create table if not exists public.custom_foods (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  aliases      text[] not null default '{}',
  category     text,
  unit         text not null default 'g'
                 check (unit in ('g','piece','cup','tbsp','tsp','ml')),
  kcal         numeric(6,2) not null check (kcal >= 0),
  protein_g    numeric(6,2) not null default 0 check (protein_g >= 0),
  carbs_g      numeric(6,2) not null default 0 check (carbs_g >= 0),
  fat_g        numeric(6,2) not null default 0 check (fat_g >= 0),
  piece_grams  numeric(7,2) check (piece_grams is null or piece_grams > 0),
  default_qty  numeric(7,2) check (default_qty is null or default_qty > 0),
  created_at   timestamptz not null default now(),
  unique (name)
);
create index if not exists custom_foods_user_idx on public.custom_foods (user_id, name);
create index if not exists custom_foods_name_idx on public.custom_foods (name);

-- DAILY BIOMETRICS (one row per user per day; everything optional so partial logs are fine)
create table if not exists public.daily_biometrics (
  user_id         uuid not null references auth.users(id) on delete cascade,
  date            date not null,
  weight_kg       numeric(5,1) check (weight_kg is null or (weight_kg between 20 and 300)),
  body_fat_pct    numeric(4,1) check (body_fat_pct is null or (body_fat_pct between 2 and 60)),
  resting_hr_bpm  int          check (resting_hr_bpm is null or (resting_hr_bpm between 20 and 220)),
  sleep_hours     numeric(3,1) check (sleep_hours is null or (sleep_hours between 0 and 24)),
  soreness        int          check (soreness is null or (soreness between 1 and 5)),
  mood            int          check (mood is null or (mood between 1 and 5)),
  notes           text,
  updated_at      timestamptz not null default now(),
  primary key (user_id, date)
);

-- RLS
alter table public.profiles         enable row level security;
alter table public.workouts         enable row level security;
alter table public.exercises        enable row level security;
alter table public.sets             enable row level security;
alter table public.daily_steps      enable row level security;
alter table public.food_entries     enable row level security;
alter table public.custom_foods     enable row level security;
alter table public.daily_biometrics enable row level security;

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

-- Custom foods are a shared library: any signed-in user can read every row
-- and add their own, but only the creator can update or delete their rows.
drop policy if exists custom_foods_self on public.custom_foods;
drop policy if exists custom_foods_read_all on public.custom_foods;
drop policy if exists custom_foods_insert_own on public.custom_foods;
drop policy if exists custom_foods_update_own on public.custom_foods;
drop policy if exists custom_foods_delete_own on public.custom_foods;

create policy custom_foods_read_all on public.custom_foods
  for select using (auth.uid() is not null);
create policy custom_foods_insert_own on public.custom_foods
  for insert with check (user_id = auth.uid());
create policy custom_foods_update_own on public.custom_foods
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy custom_foods_delete_own on public.custom_foods
  for delete using (user_id = auth.uid());

drop policy if exists daily_biometrics_self on public.daily_biometrics;
create policy daily_biometrics_self on public.daily_biometrics
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- WEEKLY PLAN (exercises planned ahead of time, per weekday and split; used by the Plan page)
create table if not exists public.plan_exercises (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  day           smallint not null check (day between 1 and 7), -- 1 = Monday … 7 = Sunday
  split         text not null,
  name          text not null,
  muscle_group  text check (muscle_group is null or muscle_group in ('chest','shoulder','triceps','back','biceps','leg')),
  max_sets      int not null check (max_sets between 1 and 20),
  max_reps      int not null check (max_reps between 1 and 100),
  position      int not null default 0,
  created_at    timestamptz not null default now()
);
-- Rep range floor and rest between sets. Null only on rows planned before these existed.
alter table public.plan_exercises
  add column if not exists min_reps int,
  add column if not exists rest_seconds int check (rest_seconds is null or rest_seconds between 1 and 3600);
alter table public.plan_exercises drop constraint if exists plan_exercises_min_reps_check;
alter table public.plan_exercises add constraint plan_exercises_min_reps_check
  check (min_reps is null or min_reps between 1 and max_reps);

-- An exercise appears once per day + split.
create unique index if not exists plan_exercises_unique_idx
  on public.plan_exercises (user_id, day, lower(split), lower(name));

-- Completing a planned exercise logs an ordinary exercise that points back at the plan.
-- target_reps is the max reps at the time, so past differences survive later plan edits.
-- Deleting a planned exercise keeps its logged workouts.
alter table public.exercises
  add column if not exists plan_exercise_id uuid references public.plan_exercises(id) on delete set null,
  add column if not exists target_reps int check (target_reps is null or target_reps > 0);
create index if not exists exercises_plan_idx on public.exercises (plan_exercise_id);

alter table public.plan_exercises enable row level security;

drop policy if exists plan_exercises_self on public.plan_exercises;
create policy plan_exercises_self on public.plan_exercises
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Let the API see the new table and columns straight away.
notify pgrst, 'reload schema';

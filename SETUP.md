# RepSets — Setup Guide

A minimalistic workout tracker. Log exercises, sets & reps, and whether you hit 10k steps.
Built with **React + Vite + Tailwind v4 + Supabase + TanStack Query + Recharts + Framer Motion**.

---

## 1. Install dependencies

```bash
npm install
```

## 2. Create a Supabase project

1. Go to <https://supabase.com> → **New project** → name it (e.g. `repsets`).
2. Wait ~1 minute for it to provision.
3. Go to **Project Settings → API**. Copy:
   - **Project URL** → this is `VITE_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_…`) → this is `VITE_SUPABASE_PUBLISHABLE_KEY`
     *(Supabase recently renamed "anon public" → "publishable" — same thing, safe to expose in the browser.)*

## 3. Run the SQL schema

In your Supabase project:

1. Open **SQL Editor → New query**
2. Paste the contents of [`supabase/schema.sql`](./supabase/schema.sql)
3. Click **Run**

This creates the `profiles`, `workouts`, `exercises`, `sets`, and `daily_steps` tables, plus row-level security policies so users can only see their own data.

## 4. Enable Google login

### A. In Google Cloud Console
1. Go to <https://console.cloud.google.com> → create a project (or reuse one).
2. **APIs & Services → OAuth consent screen** → External → fill the required fields (app name, support email).
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized redirect URIs: `https://<your-supabase-project>.supabase.co/auth/v1/callback`
   - Copy the **Client ID** and **Client secret**.

### B. In Supabase
1. **Authentication → Providers → Google** → Enable.
2. Paste the Client ID & Secret.
3. Save.
4. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:5173` (and your prod URL when deployed)
   - **Redirect URLs**: add `http://localhost:5173` and your prod URL.

## 5. Add env vars

Copy the example and fill in your values:

```bash
cp .env.example .env
```

Then edit `.env`:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxxxx
```

## 6. Run the dev server

```bash
npm run dev
```

Open <http://localhost:5173> and sign in with Google.

### Weekly plan

The Plan page lists exercises per weekday and split. Ticking one logs its sets to that day's workout. If you set up the database before this page existed, run `supabase/schema.sql` again (it is safe to re-run).

**Import JSON** on that page takes a list like this:

```json
[
  {
    "exer": "Bench Press",
    "split": "Push",
    "day": "Monday",
    "muscle": "chest",
    "max_set": 4,
    "min_rep": 8,
    "max_rep": 12,
    "rest_minute": 2
  }
]
```

`muscle` is `chest`, `shoulder`, `triceps`, `back`, `biceps`, `leg` or `other`. `day` can also be a list of days. For rest, use either `rest_minute` or `rest_seconds`.

### Steps tracking

The 10k-steps card on Today is a manual tap toggle. The `daily_steps` table also has a `steps int` column reserved for a future companion app (e.g. a smartwatch/Android app that reads Health Connect and writes daily totals via the Supabase REST API). When `steps` is populated for a day, the Today card and Stats chart automatically switch to showing the actual count and progress toward 10k.

---

## Project structure

```
src/
  main.jsx                 app entry
  App.jsx                  router
  index.css                Tailwind v4 theme tokens
  lib/
    supabase.js            Supabase client
    query-client.js        TanStack Query instance
    utils.js               cn(), date helpers, kg<->lb
  providers/
    auth-provider.jsx      Supabase session context
  hooks/
    use-profile.js         profile fetch/update (auto-creates on first login)
    use-workouts.js        workouts, exercises, sets
    use-steps.js           daily 10k-steps toggle
  components/
    icons.jsx              inline SVG icon set
    ui/                    Button, Input, Card, Toast, Spinner, EmptyState
    layout/app-shell.jsx   sidebar + mobile bottom nav
    workout/               ExerciseCard, AddExercise, StepsToggle
  pages/
    login.jsx              Google sign-in
    today.jsx              log today's workout + steps
    plan.jsx               weekly plan checklist + JSON import
    history.jsx            calendar + past workouts
    stats.jsx              30-day KPIs, volume chart, streak
    exercises.jsx          per-exercise history & PRs
    settings.jsx           units (kg/lb), sign out
supabase/schema.sql        tables + RLS policies
```

## Theme

Defined in `src/index.css` using Tailwind v4 `@theme`:

| Token              | Hex       | Role                        |
|--------------------|-----------|-----------------------------|
| `primary` (500)    | `#5E6C5D` | sidebar / primary buttons   |
| `secondary` (500)  | `#8FAC5C` | success, workout markers    |
| `tertiary` (500)   | `#A34261` | CTAs / highlights           |
| `success`          | `#A7D3A3` | subtle positive states      |
| `warm`             | `#BC8B63` | reserved                    |
| `blush`            | `#EBBBA3` | decorative accents          |
| `ink`              | `#332D2D` | body text                   |

Use via classes like `bg-primary-700`, `text-tertiary-500`, etc.

## Performance notes

- Routes are code-split with `React.lazy` → initial JS is small.
- Vite `manualChunks` splits `react`, `supabase`, and `recharts` into cacheable chunks.
- TanStack Query caches server state (30s stale, 5min gc); no refetch on focus.
- Tailwind v4 (Oxide) compiles to tiny atomic CSS.
- Framer Motion is used only for a few micro-interactions (page transitions, toast, set edits) — CSS transitions handle the rest.
- All icons are inline SVGs (no icon library bundled).

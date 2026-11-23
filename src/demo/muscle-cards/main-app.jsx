/* eslint-disable react-refresh/only-export-components -- throwaway demo entry */
/**
 * Throwaway demo: design C (training telemetry register) with two dialog-free ways
 * to log exercises and sets — inline expansion and a docked panel — on mock data.
 * Open http://localhost:5173/muscle-cards-demo.html with `npm run dev`.
 * URL params: ?view=all|inline|docked|current  &width=desktop|phone  &unit=kg|lb
 *             ?embed=inline|docked|current renders a single variant full-bleed (used by the phone frames).
 * Delete src/demo/ and muscle-cards-demo.html once a direction is picked.
 */
import { StrictMode, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { format, subDays } from 'date-fns'
import { MUSCLE_GROUPS, MuscleCard as CurrentCard } from '@/components/workout/muscle-card'
import { MuscleLog as LogC } from '@/components/workout/muscle-log/muscle-log'
import { meta as metaC } from './ledger-c.meta'
import { cn, todayISO } from '@/lib/utils'
import './demo.css'

/* ------------------------------------------------------------------ data */

let seq = 0
const uid = () => `demo-${++seq}`
const daysAgo = (n) => format(subDays(new Date(), n), 'yyyy-MM-dd')
const mkEx = (name, muscle_group, pairs, position = 0) => ({
  id: uid(),
  name,
  muscle_group,
  position,
  sets: pairs.map(([weight_kg, reps], i) => ({ id: uid(), position: i, weight_kg, reps })),
})

const TODAY = todayISO()

/** Training plan used to fabricate 30 days of history. `days` = days ago. */
const PLAN = {
  chest: {
    days: [2, 6, 9, 13, 16, 20, 23, 27],
    exercises: [
      ['Bench press', [[60, 8], [60, 8], [62.5, 6], [62.5, 5]]],
      ['Incline dumbbell press', [[22, 10], [22, 10], [24, 8]]],
    ],
  },
  shoulder: {
    days: [5, 12, 19, 26],
    exercises: [
      ['Overhead press', [[40, 8], [40, 8], [42.5, 6]]],
      ['Lateral raise', [[10, 15], [10, 15], [10, 12]]],
    ],
  },
  triceps: {
    days: [2, 9, 16, 23],
    exercises: [
      ['Dips', [[null, 12], [null, 10], [null, 9]]],
      ['Rope pushdown', [[25, 12], [25, 12], [27.5, 10]]],
    ],
  },
  back: {
    days: [3, 7, 10, 14, 17, 21, 24, 28],
    exercises: [
      ['Pull-up', [[null, 10], [null, 8], [null, 8]]],
      [
        'Chest-supported T-bar row (neutral grip)',
        [[50, 10], [55, 8], [60, 8], [60, 7], [60, 6], [55, 8]],
      ],
      ['Lat pulldown', [[55, 12], [60, 10], [60, 10]]],
    ],
  },
  // biceps: no history (today-only case). leg: nothing at all (empty case).
}

/** 30 days of history, most recent first — same shape as useWorkoutsRange(). Never includes today. */
const RECENT = (() => {
  const out = []
  for (let d = 1; d <= 30; d++) {
    const exercises = []
    for (const [key, p] of Object.entries(PLAN)) {
      const k = p.days.indexOf(d)
      if (k === -1) continue
      const drop = 2.5 * Math.floor(k / 2) // older sessions were a little lighter
      for (const [name, pairs] of p.exercises) {
        exercises.push(
          mkEx(
            name,
            key,
            pairs.map(([w, r]) => [w == null ? null : Math.max(2.5, w - drop), r]),
            exercises.length,
          ),
        )
      }
    }
    if (exercises.length) out.push({ id: uid(), date: daysAgo(d), exercises })
  }
  return out
})()

/** Same derivation as lastByMuscle in src/pages/today.jsx. */
const LAST = (() => {
  const result = {}
  for (const w of RECENT) {
    for (const ex of w.exercises) {
      const existing = result[ex.muscle_group]
      if (!existing) result[ex.muscle_group] = { date: w.date, exercises: [ex] }
      else if (existing.date === w.date) existing.exercises.push(ex)
    }
  }
  return result
})()

/** Stand-in for useExerciseNameSuggestions(muscle): names used before, most recent first. */
const SUGGESTIONS = (() => {
  const extra = {
    chest: ['Cable fly', 'Machine chest press', 'Push-up'],
    shoulder: ['Arnold press', 'Rear delt fly'],
    triceps: ['Skull crusher', 'Overhead cable extension'],
    back: ['Barbell row', 'Seated cable row'],
    biceps: ['Incline dumbbell curl', 'EZ-bar curl', 'Hammer curl'],
    leg: [],
  }
  const out = {}
  for (const m of MUSCLE_GROUPS) {
    const names = []
    for (const w of RECENT) {
      for (const ex of w.exercises) {
        if (ex.muscle_group === m.key && !names.includes(ex.name)) names.push(ex.name)
      }
    }
    for (const n of extra[m.key] ?? []) if (!names.includes(n)) names.push(n)
    out[m.key] = names
  }
  return out
})()

const suggestionsFor = (muscleKey) => SUGGESTIONS[muscleKey] ?? []

const initialToday = () => ({
  chest: [mkEx('Bench press', 'chest', [[60, 8], [62.5, 6]], 0)],
  shoulder: [],
  triceps: [
    mkEx('Dips', 'triceps', [[null, 12], [null, 11], [null, 10]], 1),
    mkEx('Rope pushdown', 'triceps', [[25, 12], [27.5, 10], [27.5, 10]], 2),
  ],
  back: [],
  biceps: [mkEx('Incline dumbbell curl', 'biceps', [[12, 10], [12, 9]], 3)],
  leg: [],
})

/* Immutable helpers over the { muscleKey: exercises[] } map. */
const mapExercises = (t, fn) =>
  Object.fromEntries(Object.entries(t).map(([k, list]) => [k, fn(list, k)]))
const updateExercise = (t, id, fn) =>
  mapExercises(t, (list) => list.map((ex) => (ex.id === id ? fn(ex) : ex)))
const updateSetIn = (t, setId, fn) =>
  mapExercises(t, (list) =>
    list.map((ex) =>
      ex.sets.some((s) => s.id === setId) ? { ...ex, sets: fn(ex.sets) } : ex,
    ),
  )

/** Old card only: a tap simulates logging the next planned set (it has no inline logging). */
function simulateNextSet(today, key) {
  const list = today[key].map((e) => ({ ...e, sets: [...e.sets] }))
  for (const r of LAST[key]?.exercises ?? []) {
    const mine = list.find((e) => e.name === r.name)
    if (!mine) {
      list.push(mkEx(r.name, key, [[r.sets[0].weight_kg, r.sets[0].reps]]))
      return { ...today, [key]: list }
    }
    if (mine.sets.length < r.sets.length) {
      const s = r.sets[mine.sets.length]
      mine.sets.push({ id: uid(), position: mine.sets.length, weight_kg: s.weight_kg, reps: s.reps })
      return { ...today, [key]: list }
    }
  }
  const tail = list[list.length - 1]
  if (tail) {
    const s = tail.sets[tail.sets.length - 1]
    tail.sets.push({ id: uid(), position: tail.sets.length, weight_kg: s?.weight_kg ?? null, reps: s?.reps ?? 10 })
  } else {
    list.push(mkEx(key === 'leg' ? 'Back squat' : 'Incline dumbbell curl', key, [[key === 'leg' ? 80 : 12, 10]]))
  }
  return { ...today, [key]: list }
}

/**
 * Local stand-in for the real optimistic mutations in src/hooks/use-workouts.js:
 *   addExercise    ↔ useAddExercise(date).mutate({ id: newId(), name, muscleGroup })
 *   renameExercise ↔ useRenameExercise(date).mutate({ id, name })
 *   removeExercise ↔ useDeleteExercise(date).mutate(id)
 *   addSet         ↔ useAddSet(date).mutate({ id: newId(), exerciseId, reps, weightKg })
 *   updateSet      ↔ useUpdateSet(date).mutate({ id, reps, weightKg })
 *   deleteSet      ↔ useDeleteSet(date).mutate(id)
 * Ids are generated outside the state updaters so StrictMode's double-invoke stays consistent.
 */
function useDemoData() {
  const [today, setToday] = useState(initialToday)

  const actions = useMemo(
    () => ({
      addExercise: ({ muscleGroup, name }) => {
        const id = uid()
        setToday((t) => {
          const position = Object.values(t).reduce((n, list) => n + list.length, 0)
          return {
            ...t,
            [muscleGroup]: [
              ...t[muscleGroup],
              { id, name: name.trim(), muscle_group: muscleGroup, position, sets: [] },
            ],
          }
        })
        return id
      },
      renameExercise: ({ id, name }) =>
        setToday((t) => updateExercise(t, id, (ex) => ({ ...ex, name: name.trim() }))),
      removeExercise: (id) =>
        setToday((t) => mapExercises(t, (list) => list.filter((ex) => ex.id !== id))),
      addSet: ({ exerciseId, reps, weightKg }) => {
        const id = uid()
        setToday((t) =>
          updateExercise(t, exerciseId, (ex) => ({
            ...ex,
            sets: [...ex.sets, { id, position: ex.sets.length, reps, weight_kg: weightKg }],
          })),
        )
        return id
      },
      updateSet: ({ id, reps, weightKg }) =>
        setToday((t) =>
          updateSetIn(t, id, (sets) =>
            sets.map((s) => (s.id === id ? { ...s, reps, weight_kg: weightKg } : s)),
          ),
        ),
      deleteSet: (id) =>
        setToday((t) =>
          updateSetIn(t, id, (sets) =>
            sets.filter((s) => s.id !== id).map((s, i) => ({ ...s, position: i })),
          ),
        ),
    }),
    [],
  )

  const rows = useMemo(
    () =>
      MUSCLE_GROUPS.map((m) => ({
        muscle: m,
        exercises: today[m.key] ?? [],
        lastSession: LAST[m.key] ?? null,
      })),
    [today],
  )

  return {
    rows,
    actions,
    simulate: (key) => setToday((t) => simulateNextSet(t, key)),
    reset: () => setToday(initialToday()),
  }
}

/* --------------------------------------------------------------- designs */

/** ledger-c.meta.js exports { inline, docked } (falls back to a single shared meta). */
const metaFor = (layout) => metaC[layout] ?? metaC

const DESIGNS = [
  { id: 'inline', label: 'C1', Log: LogC, layout: 'inline', meta: metaFor('inline') },
  { id: 'docked', label: 'C2', Log: LogC, layout: 'docked', meta: metaFor('docked') },
  {
    id: 'current',
    meta: {
      name: 'Current',
      summary:
        "The card grid you have today, for reference. Its logging dialog needs your account, so here a tap just simulates a set.",
      motion: ['Press: slight scale-down', 'Hover: border darkens, arrow nudges'],
    },
  },
]

function Render({ id, data, unit }) {
  if (id === 'current') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.rows.map((r) => (
          <CurrentCard
            key={r.muscle.key}
            muscle={r.muscle}
            exercises={r.exercises}
            lastSession={r.lastSession}
            unit={unit}
            onClick={() => data.simulate(r.muscle.key)}
          />
        ))}
      </div>
    )
  }
  const { Log, layout } = DESIGNS.find((d) => d.id === id)
  return (
    <Log
      layout={layout}
      rows={data.rows}
      unit={unit}
      recent={RECENT}
      today={TODAY}
      actions={data.actions}
      suggestionsFor={suggestionsFor}
    />
  )
}

/* -------------------------------------------------------------------- ui */

const params = new URLSearchParams(window.location.search)
const pick = (key, allowed, fallback) =>
  allowed.includes(params.get(key)) ? params.get(key) : fallback
const IDS = DESIGNS.map((d) => d.id)

function Segmented({ label, value, onChange, options }) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-label-sm uppercase tracking-wider text-outline">{label}</span>
      <div className="flex rounded-lg border border-outline-variant bg-surface-container-lowest p-0.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-md px-2.5 py-1 font-label-md transition-colors',
              value === o.value
                ? 'bg-primary-container text-on-primary'
                : 'text-on-surface-variant hover:bg-surface-container',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function SectionHeader({ design }) {
  const { meta } = design
  return (
    <header className="flex flex-col gap-1.5">
      <div className="flex items-baseline gap-2.5">
        <span className="font-data-sm text-outline">{design.label ?? '—'}</span>
        <h2 className="font-headline-sm text-on-surface">{meta.name}</h2>
      </div>
      <p className="max-w-[72ch] font-body-sm text-on-surface-variant">{meta.summary}</p>
      {meta.motion?.length ? (
        <details>
          <summary className="cursor-pointer select-none font-label-sm uppercase tracking-wider text-outline hover:text-on-surface-variant">
            Animations
          </summary>
          <ul className="mt-1.5 flex list-disc flex-col gap-0.5 pl-4 font-body-sm text-on-surface-variant marker:text-outline-variant">
            {meta.motion.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </header>
  )
}

/** Phone preview: a real 360×760 viewport, so breakpoints, sheets and fixed overlays behave as on a phone. */
function PhoneFrame({ id, unit, epoch }) {
  return (
    <iframe
      key={`${id}-${unit}-${epoch}`}
      title={`Design ${id} at 360px`}
      src={`/muscle-log-check.html?embed=${id}&unit=${unit}`}
      className="block h-[762px] w-[362px] shrink-0 rounded-2xl border border-outline-variant bg-surface"
    />
  )
}

function Demo() {
  const [view, setView] = useState(() => pick('view', ['all', ...IDS], 'all'))
  const [width, setWidth] = useState(() => pick('width', ['desktop', 'phone'], 'desktop'))
  const [unit, setUnit] = useState(() => pick('unit', ['kg', 'lb'], 'kg'))
  const [epoch, setEpoch] = useState(0)
  const data = useDemoData()

  const phone = width === 'phone'
  const shown = view === 'all' ? DESIGNS : DESIGNS.filter((d) => d.id === view)

  return (
    <div className="min-h-full">
      <div className="sticky top-0 z-10 border-b border-outline-variant bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-5 gap-y-2.5 px-4 py-3 md:px-8">
          <Segmented
            label="Design"
            value={view}
            onChange={setView}
            options={[
              { value: 'all', label: 'All' },
              { value: 'inline', label: 'Inline' },
              { value: 'docked', label: 'Docked' },
              { value: 'current', label: 'Current' },
            ]}
          />
          <Segmented
            label="Width"
            value={width}
            onChange={setWidth}
            options={[
              { value: 'desktop', label: 'Desktop' },
              { value: 'phone', label: 'Phone' },
            ]}
          />
          <Segmented
            label="Unit"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'kg', label: 'kg' },
              { value: 'lb', label: 'lb' },
            ]}
          />
          <div className="flex items-center gap-2 sm:ml-auto">
            <button
              type="button"
              onClick={() => setEpoch((e) => e + 1)}
              className="h-8 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 font-label-md text-on-surface transition-colors hover:bg-surface-container"
            >
              Replay entrance
            </button>
            <button
              type="button"
              onClick={() => {
                data.reset()
                setEpoch((e) => e + 1)
              }}
              className="h-8 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 font-label-md text-on-surface transition-colors hover:bg-surface-container"
            >
              Reset data
            </button>
          </div>
        </div>
      </div>

      <main className={cn('mx-auto px-4 py-8 md:px-8 md:py-10', phone ? 'max-w-[1640px]' : 'max-w-[1120px]')}>
        <div className="mb-8 flex flex-col gap-1">
          <span className="font-data-sm uppercase tracking-wider text-outline">
            Today page · design C · logging without a dialog
          </span>
          <h1 className="font-headline-lg text-on-surface">Inline or docked?</h1>
          <p className="max-w-[72ch] font-body-md text-on-surface-variant">
            Both variants share the same register and set ledger; only where the ledger opens
            differs. Logging really works here (nothing is saved — use <em>Reset data</em> to start
            over): open a muscle, load last session or add an exercise, and log sets with weight
            and reps. <em>Chest</em> is part-way through last session, <em>Shoulders</em>{' '}
            and <em>Back</em> aren't trained yet (Back has a 6-set exercise and a long name),{' '}
            <em>Triceps</em> already matched last session, <em>Biceps</em> has today's work but no
            history, and <em>Legs</em> has never been logged.
          </p>
        </div>

        <div
          className={cn(
            phone && view === 'all'
              ? 'mx-auto flex w-max max-w-full gap-6 overflow-x-auto pb-4'
              : phone
                ? 'flex justify-center'
                : 'flex flex-col gap-16',
          )}
        >
          {shown.map((d) => (
            <section key={d.id} className={cn('flex flex-col gap-4', phone && 'w-[362px] shrink-0')}>
              <SectionHeader design={d} />
              {phone ? (
                <PhoneFrame id={d.id} unit={unit} epoch={epoch} />
              ) : (
                <div key={epoch}>
                  <Render id={d.id} data={data} unit={unit} />
                </div>
              )}
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}

/** Inside a phone iframe (or standalone for testing): just the design at the app's mobile gutter. */
function Embed({ id, unit }) {
  const data = useDemoData()
  return (
    <div className="px-4 py-5">
      <Render id={id} data={data} unit={unit} />
    </div>
  )
}

const embedId = pick('embed', IDS, null)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {embedId ? <Embed id={embedId} unit={pick('unit', ['kg', 'lb'], 'kg')} /> : <Demo />}
  </StrictMode>,
)

/**
 * Muscle register helpers: date window, history index, set formatting and suggestions.
 * Pure functions only — shared by the muscle-log components.
 */
import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns'
import { kgToLb, lbToKg } from '@/lib/utils'

export const WINDOW_DAYS = 14

export const norm = (s) => (s ?? '').trim().toLowerCase()
export const pad2 = (n) => String(n).padStart(2, '0')

/** The 14 local dates of the window, oldest first; the last entry is `today`. */
export function windowDays(today, n = WINDOW_DAYS) {
  const t = parseISO(today)
  return Array.from({ length: n }, (_, i) => format(subDays(t, n - 1 - i), 'yyyy-MM-dd'))
}

export const daysSince = (today, date) =>
  differenceInCalendarDays(parseISO(today), parseISO(date))
export const shortDate = (date) => format(parseISO(date), 'MMM d')
export const longDate = (date) => format(parseISO(date), 'EEEE, MMM d')

export function agoLabel(today, date) {
  if (!date) return '30d+' // `recent` covers 30 days, so 'never' would overclaim
  const d = daysSince(today, date)
  return d <= 0 ? 'Today' : `${d}d ago`
}

/** Shade level for a day's set count: 0 · 1–3 · 4–6 · 7–9 · 10+. */
export function shadeLevel(count) {
  if (!count) return 0
  if (count <= 3) return 1
  if (count <= 6) return 2
  if (count <= 9) return 3
  return 4
}
export const SHADE_KEY = ['0', '1–3', '4–6', '7–9', '10+']

/**
 * One pass over `recent` (most recent first):
 *   byMuscleDate[muscle][date] = sets that day
 *   byName.get(normalisedName) = [{ date, sets }] most recent first
 */
export function buildIndex(recent) {
  const sorted = [...recent].sort((a, b) => b.date.localeCompare(a.date))
  const byMuscleDate = {}
  const byName = new Map()
  for (const w of sorted) {
    for (const ex of w.exercises ?? []) {
      if (ex.muscle_group) {
        const m = (byMuscleDate[ex.muscle_group] ??= {})
        m[w.date] = (m[w.date] ?? 0) + ex.sets.length
      }
      const k = norm(ex.name)
      if (!byName.has(k)) byName.set(k, [])
      byName.get(k).push({ date: w.date, sets: ex.sets })
    }
  }
  return { byMuscleDate, byName }
}

/** Sets per day across the window; the final cell is today's live count. */
export function traceFor(index, muscleKey, days, todaySets) {
  const m = index.byMuscleDate[muscleKey] ?? {}
  return days.map((d, i) => (i === days.length - 1 ? todaySets : (m[d] ?? 0)))
}

/** Heavier load wins; on equal load, more reps. Bodyweight ranks below any load. */
export function isBetter(a, b) {
  if (!b) return true
  const aw = a.weight_kg ?? -1
  const bw = b.weight_kg ?? -1
  return aw > bw || (aw === bw && a.reps > b.reps)
}

export function topSet(sets) {
  let best = null
  for (const s of sets ?? []) if (isBetter(s, best)) best = s
  return best
}

export function topOfExercises(exercises) {
  let best = null
  for (const ex of exercises ?? []) {
    for (const s of ex.sets) if (!best || isBetter(s, best.set)) best = { set: s, name: ex.name }
  }
  return best
}

export function historyBest(history) {
  let best = null
  for (const h of history ?? []) for (const s of h.sets) if (isBetter(s, best)) best = s
  return best
}

export const countSets = (exercises) => (exercises ?? []).reduce((n, e) => n + e.sets.length, 0)
export const volumeKg = (exercises) =>
  (exercises ?? []).reduce(
    (v, e) => v + e.sets.reduce((w, s) => w + (s.weight_kg ?? 0) * s.reps, 0),
    0,
  )

/* ------------------------------------------------------------- units */

export const round1 = (n) => Math.round(n * 10) / 10
/** weight_kg is numeric(6,2): keep kg at two decimals so 1.25 kg micro-plates survive. */
export const round2 = (n) => Math.round(n * 100) / 100

/**
 * kg → display units via kgToLb. Pounds are converted with lbToKg (0.1 kg), so a typed "115 lb"
 * comes back as 115.1; within 0.15 lb of a half-pound we show the half-pound actually entered.
 */
export function toUnit(kg, unit) {
  if (kg == null) return null
  if (unit !== 'lb') return round2(kg)
  const lb = kgToLb(kg)
  const half = Math.round(lb * 2) / 2
  return Math.abs(half - lb) <= 0.15 ? half : lb
}
export const fromUnit = (v, unit) => (unit === 'lb' ? lbToKg(v) : round2(v))
export const stepFor = (unit) => (unit === 'lb' ? 5 : 2.5)

/** Step a load along the plate grid: on-grid values move one step, off-grid values snap to the next grid line. */
export function stepLoadValue(cur, dir, step) {
  const k = cur / step
  const onGrid = Math.abs(k - Math.round(k)) < 0.01
  const next = onGrid ? (Math.round(k) + dir) * step : (dir > 0 ? Math.ceil(k) : Math.floor(k)) * step
  return round1(next)
}
export const fmtLoad = (kg, unit) => (kg == null ? 'BW' : String(toUnit(kg, unit)))
export const fmtSet = (s, unit) => (s ? `${fmtLoad(s.weight_kg, unit)} × ${s.reps}` : '—')
/** "60 × 12, 60 × 10" — lines only break between sets. */
export const fmtSets = (sets, unit) =>
  sets.map((s) => fmtSet(s, unit).replaceAll(' ', ' ')).join(', ')
export const fmtVolume = (kg, unit) =>
  Math.round(unit === 'lb' ? kg * 2.2046226218 : kg).toLocaleString('en-US')

/** Load delta vs PREV, in display units; null when not comparable or unchanged. */
export function loadDelta(set, prev, unit) {
  if (!prev || set.weight_kg == null || prev.weight_kg == null) return null
  const d = round2(toUnit(set.weight_kg, unit) - toUnit(prev.weight_kg, unit))
  return d === 0 ? null : d
}
export function repsDelta(set, prev) {
  if (!prev) return null
  const d = set.reps - prev.reps
  return d === 0 ? null : d
}

/** Parse a typed load (display units). Returns a positive number or null. */
export function parseLoad(text) {
  // Plain decimals only ("62.5", "62,5", ".5", "5.") — parseFloat alone would accept "42.5abc" or "1e3".
  const t = String(text).trim().replace(',', '.')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null
  const v = Number(t)
  return Number.isFinite(v) && v > 0 ? round2(v) : null
}
export function parseReps(text) {
  const v = parseInt(String(text), 10)
  return Number.isFinite(v) && v > 0 && v < 1000 ? v : null
}

/** Draft values for an entry row from a stored set (kg → display units). */
export function draftFrom(set, unit) {
  if (!set) return { load: '', reps: '', bw: false, kg: null }
  return {
    load: set.weight_kg == null ? '' : String(toUnit(set.weight_kg, unit)),
    reps: String(set.reps),
    bw: set.weight_kg == null,
    // The stored kg this draft was copied from: reused on commit while the load text still shows
    // it, so copying 80 kg viewed as "176.5 lb" stores 80 kg, not lbToKg(176.5) = 80.1 kg.
    kg: set.weight_kg ?? null,
  }
}

/** Next-set suggestion: PREV for that set number, else today's last logged set. */
export function suggestNext(prevSets, logged) {
  const p = prevSets?.[logged.length]
  if (p) return { set: p, source: 'prev' }
  const l = logged[logged.length - 1]
  if (l) return { set: l, source: 'last' }
  return null
}

export const sameDraft = (a, b) =>
  !!a && !!b && a.bw === b.bw && a.reps.trim() === b.reps.trim() &&
  (a.bw || parseLoad(a.load) === parseLoad(b.load))

/** "Nov 18 · top 62.5 × 6" for a suggestion, or null when not in the 30-day window. */
export function annotate(index, name, unit) {
  const h = index.byName.get(norm(name))?.[0]
  if (!h) return null
  const t = topSet(h.sets)
  return t ? `${shortDate(h.date)} · top ${fmtSet(t, unit)}` : shortDate(h.date)
}

/** True when the pointer is a mouse/trackpad — used to avoid popping a phone keyboard uninvited. */
export const finePointer = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches

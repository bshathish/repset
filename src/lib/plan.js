/**
 * Weekly plan helpers: days, splits, JSON import, progress against max reps.
 * Pure functions, apart from the localStorage draft at the bottom.
 */
import { MUSCLE_KEYS } from '@/lib/muscles'

/** `value` is the ISO weekday stored in plan_exercises.day. */
export const DAYS = [
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
  { value: 7, label: 'Sunday', short: 'Sun' },
]
export const dayLabel = (value) => DAYS[value - 1]?.label ?? ''

export const SPLIT_GROUPS = [
  { label: 'Main splits', splits: ['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Full Body'] },
  { label: 'Body part', splits: ['Chest', 'Back', 'Shoulders', 'Arms', 'Core', 'Glutes & Hamstrings'] },
  {
    label: 'Combined',
    splits: ['Chest & Triceps', 'Back & Biceps', 'Chest & Back', 'Shoulders & Arms', 'Legs & Core'],
  },
  { label: 'Other', splits: ['Torso', 'Limbs', 'Anterior', 'Posterior', 'Cardio', 'Mobility'] },
]
export const SPLITS = SPLIT_GROUPS.flatMap((g) => g.splits)

export const LIMITS = { sets: 20, reps: 100, name: 120, split: 40, restSeconds: 3600 }

const tidy = (s) => String(s ?? '').trim().replace(/\s+/g, ' ')
const norm = (s) => tidy(s).toLowerCase()

/** Loose form for matching split names: "full-body" = "Full Body", "Chest and Back" = "Chest & Back". */
const looseSplit = (s) =>
  norm(s)
    .replace(/\band\b|[+/]/g, '&')
    .replace(/[^\p{L}\p{N}&]/gu, '')
const SPLIT_ALIASES = { leg: 'Legs', upperbody: 'Upper', lowerbody: 'Lower', shoulder: 'Shoulders', arm: 'Arms', abs: 'Core' }

/** The list's (or the user's own) spelling of a split name; unknown names are kept as typed. */
export function canonicalSplit(input, ownSplits = []) {
  const key = looseSplit(input)
  if (!key) return tidy(input)
  return [...SPLITS, ...ownSplits].find((s) => looseSplit(s) === key) ?? SPLIT_ALIASES[key] ?? tidy(input)
}

export const groupKey = (row) => `${row.day}|${norm(row.split)}`
export const planKey = (row) => `${groupKey(row)}|${norm(row.name)}`

/** [{ split, items }] for one day, in plan order. */
export function groupBySplit(rows) {
  const groups = new Map()
  for (const row of [...rows].sort((a, b) => a.position - b.position)) {
    const k = norm(row.split)
    if (!groups.has(k)) groups.set(k, { split: row.split, items: [] })
    groups.get(k).items.push(row)
  }
  return [...groups.values()]
}

/* ------------------------------------------------------------- JSON import */

export const JSON_EXAMPLE = `[
  {
    "exer": "Bench Press",
    "split": "Push",
    "day": "Monday",
    "muscle": "chest",
    "max_set": 4,
    "min_rep": 8,
    "max_rep": 12,
    "rest_minute": 2
  },
  {
    "exer": "Barbell Row",
    "split": "Pull",
    "day": "Tuesday",
    "muscle": "back",
    "max_set": 4,
    "min_rep": 6,
    "max_rep": 10,
    "rest_seconds": 90
  }
]`

const MUSCLE_ALIASES = {
  shoulders: 'shoulder',
  delts: 'shoulder',
  tricep: 'triceps',
  bicep: 'biceps',
  legs: 'leg',
  lats: 'back',
}

const FIELDS = {
  name: ['exer', 'exercise', 'name'],
  split: ['split'],
  day: ['day'],
  muscle: ['muscle', 'muscle_group'],
  sets: ['max_set', 'max_sets', 'sets'],
  minReps: ['min_rep', 'min_reps'],
  reps: ['max_rep', 'max_reps', 'reps'],
  restMin: ['rest_minute', 'rest_minutes'],
  restSec: ['rest_seconds', 'rest_second'],
}
const pick = (row, field) => {
  for (const k of FIELDS[field]) if (row[k] != null && row[k] !== '') return row[k]
  return undefined
}

function parseDay(v) {
  const t = norm(v)
  // "Monday", "mon", "thurs" — at least three letters, so "t" or "s" can't match the wrong day.
  return t.length >= 3 ? (DAYS.find((d) => d.label.toLowerCase().startsWith(t))?.value ?? null) : null
}

/** A whole number from 1 to `max` (as a number or digits), else null. */
export function parseCount(v, max) {
  const t = String(v ?? '').trim()
  if (!/^\d+$/.test(t)) return null
  const n = Number(t)
  return n >= 1 && n <= max ? n : null
}

/** Rest typed in 'min' (decimals allowed: 1.5) or 'sec' (whole), as seconds; null if invalid. */
export function parseRest(v, unit) {
  if (unit === 'sec') return parseCount(v, LIMITS.restSeconds)
  const t = String(v ?? '').trim().replace(',', '.')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null
  const s = Math.round(Number(t) * 60)
  return s >= 1 && s <= LIMITS.restSeconds ? s : null
}
export const REST_HELP = { min: 'up to 60 minutes', sec: 'a whole number up to 3600 seconds' }

/** "2 min", "90 sec", "2 min 30 sec" */
export function fmtRest(s) {
  if (s % 60 === 0) return `${s / 60} min`
  return s < 120 ? `${s} sec` : `${Math.floor(s / 60)} min ${s % 60} sec`
}

/** "4 sets, 8–12 reps, rest 2 min" */
export function fmtTarget({ max_sets: sets, min_reps: min, max_reps: max, rest_seconds: rest }) {
  const reps = min == null ? `max ${max} reps` : min === max ? `${max} reps` : `${min}–${max} reps`
  return [`${sets} set${sets === 1 ? '' : 's'}`, reps, rest != null && `rest ${fmtRest(rest)}`]
    .filter(Boolean)
    .join(', ')
}

/**
 * Parse pasted or uploaded JSON: an array of exercises, { "exercises": [...] }, or one object.
 * `day` may be a list to plan the same exercise on several days. Returns { items, errors }.
 */
export function parsePlanJson(text, ownSplits = []) {
  const src = text.replace(/^\uFEFF/, '').trim()
  if (!src) return { items: [], errors: [] }
  let data
  try {
    data = JSON.parse(src)
  } catch (err) {
    return { items: [], errors: [`This isn't valid JSON. ${err.message}`] }
  }
  const list = Array.isArray(data) ? data : Array.isArray(data?.exercises) ? data.exercises : [data]
  if (!list.length) return { items: [], errors: ['The list is empty.'] }

  const items = []
  const errors = []
  const firstAt = new Map()
  // Custom splits earlier in the file also set the spelling for later rows.
  const splitNames = [...ownSplits]

  list.forEach((row, i) => {
    const n = i + 1
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      errors.push(`Item ${n}: should be an object like { "exer": "Bench Press", … }.`)
      return
    }
    const name = tidy(pick(row, 'name'))
    const at = name ? `Item ${n} (${name})` : `Item ${n}`
    const problems = []

    if (!name) problems.push('"exer" is missing')
    else if (name.length > LIMITS.name) problems.push(`"exer" is longer than ${LIMITS.name} characters`)

    const split = canonicalSplit(pick(row, 'split'), splitNames)
    if (!split) problems.push('"split" is missing')
    else if (split.length > LIMITS.split) problems.push(`"split" is longer than ${LIMITS.split} characters`)

    const rawDay = pick(row, 'day')
    const rawDays = Array.isArray(rawDay) ? rawDay : rawDay == null ? [] : [rawDay]
    const days = rawDays.map(parseDay)
    if (!days.length) problems.push('"day" is missing')
    else if (days.includes(null))
      problems.push(`"${rawDays[days.indexOf(null)]}" isn't a day (use Monday to Sunday)`)

    const rawMuscle = norm(pick(row, 'muscle'))
    const muscle = MUSCLE_ALIASES[rawMuscle] ?? rawMuscle
    if (!MUSCLE_KEYS.includes(muscle) && muscle !== 'other')
      problems.push(
        `${rawMuscle ? `"${rawMuscle}" isn't a known muscle` : '"muscle" is missing'} (use ${MUSCLE_KEYS.join(', ')} or other)`,
      )

    const maxSets = parseCount(pick(row, 'sets'), LIMITS.sets)
    if (maxSets == null) problems.push(`"max_set" must be a whole number from 1 to ${LIMITS.sets}`)
    const maxReps = parseCount(pick(row, 'reps'), LIMITS.reps)
    if (maxReps == null) problems.push(`"max_rep" must be a whole number from 1 to ${LIMITS.reps}`)

    const minReps = parseCount(pick(row, 'minReps'), LIMITS.reps)
    if (minReps == null) problems.push(`"min_rep" must be a whole number from 1 to ${LIMITS.reps}`)
    else if (maxReps != null && minReps > maxReps) problems.push('"min_rep" is higher than "max_rep"')

    const restMin = pick(row, 'restMin')
    const restSec = pick(row, 'restSec')
    let rest = null
    if (restMin != null && restSec != null)
      problems.push('use only one of "rest_minute" and "rest_seconds"')
    else if (restMin == null && restSec == null)
      problems.push('add either "rest_minute" or "rest_seconds"')
    else {
      const unit = restMin != null ? 'min' : 'sec'
      rest = parseRest(restMin ?? restSec, unit)
      if (rest == null)
        problems.push(`"${unit === 'min' ? 'rest_minute' : 'rest_seconds'}" must be ${REST_HELP[unit]}`)
    }

    if (problems.length) {
      errors.push(`${at}: ${problems.join('; ')}.`)
      return
    }
    splitNames.push(split)
    for (const day of new Set(days)) {
      const item = {
        name,
        split,
        day,
        muscle_group: muscle === 'other' ? null : muscle,
        max_sets: maxSets,
        min_reps: minReps,
        max_reps: maxReps,
        rest_seconds: rest,
      }
      const key = planKey(item)
      if (firstAt.has(key)) {
        errors.push(`${at}: repeats item ${firstAt.get(key)} (same exercise, day and split).`)
        continue
      }
      firstAt.set(key, n)
      items.push(item)
    }
  })
  return { items, errors }
}

/**
 * What importing `items` over the `existing` plan would do.
 *   mode 'merge'   — add new exercises, update ones already on the same day + split.
 *   mode 'replace' — same, and also remove whatever else is in the day + splits the file covers.
 * Matching exercises keep their id in both modes, so ticks and logged workouts stay attached.
 */
export function planImport(items, existing, mode) {
  const byKey = new Map(existing.map((r) => [planKey(r), r]))
  let position = existing.reduce((m, r) => Math.max(m, r.position), -1)
  const upserts = []
  let added = 0
  const kept = new Set()
  for (const item of items) {
    const match = byKey.get(planKey(item))
    if (match) {
      kept.add(match.id)
      upserts.push({ ...item, id: match.id, position: match.position })
    } else {
      added++
      upserts.push({ ...item, id: null, position: ++position })
    }
  }
  const covered = new Set(items.map(groupKey))
  const overlap = existing.filter((r) => covered.has(groupKey(r)))
  const removed = mode === 'replace' ? overlap.filter((r) => !kept.has(r.id)) : []
  return { upserts, removed, added, updated: kept.size, overlap }
}

/* ------------------------------------------------------------- progress */

/** "0", "+2", "−3" — reps done compared with max reps. */
export const fmtDiff = (n) => (n === 0 ? '0' : n > 0 ? `+${n}` : `−${Math.abs(n)}`)

/** Colour for reps done: max reached, inside the rep range, or below it. */
export function diffTone(reps, min, max) {
  if (reps >= max) return 'text-secondary-700'
  return min != null && reps >= min ? 'text-on-surface-variant' : 'text-tertiary-600'
}

/** This week's log entry for a planned exercise, if it has been completed. */
export const completionOf = (log, item, from, to) =>
  log.find((e) => e.planId === item.id && e.date >= from && e.date <= to) ?? null

/** An exercise already logged by hand (Today page) that day under the same name. */
export const loggedByHand = (log, item, date) =>
  log.find((e) => e.date === date && !e.planId && norm(e.name) === norm(item.name)) ?? null

/** The most recent earlier session of this exercise, under any day or split. */
export function lastSession(log, item, beforeDate) {
  let best = null
  for (const e of log) {
    if (e.date >= beforeDate || !e.sets.length) continue
    if (e.planId !== item.id && norm(e.name) !== norm(item.name)) continue
    if (!best || e.date > best.date) best = e
  }
  return best
}

/** True when every planned set reached max reps: time to add weight. */
export const hitMax = (session, item) =>
  !!session && session.sets.length >= item.max_sets && session.sets.every((s) => s.reps >= item.max_reps)

/* ------------------------------------------------------------- drafts */

// Sets get typed over a whole workout, so half-filled entries survive closing the dialog or the
// phone reloading the page. Only the current week's drafts are kept.
const DRAFT_KEY = 'repsets:plan-drafts'

function readDrafts(week) {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY))
    return d?.week === week && d.items ? d.items : {}
  } catch {
    return {}
  }
}
function writeDrafts(week, items) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ week, items }))
  } catch {
    // Storage blocked or full: drafts are only a convenience.
  }
}
export function loadDraft(week, planId, unit) {
  const d = readDrafts(week)[planId]
  return d?.unit === unit && Array.isArray(d.rows) && d.rows.length ? d.rows : null
}
export function saveDraft(week, planId, unit, rows) {
  writeDrafts(week, { ...readDrafts(week), [planId]: { unit, rows } })
}
export function clearDraft(week, planId) {
  const items = readDrafts(week)
  delete items[planId]
  writeDrafts(week, items)
}

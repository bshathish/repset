import { useEffect, useMemo, useRef } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, parseISO, subDays } from 'date-fns'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'

async function fetchWorkoutFull(userId, date) {
  const { data: w, error } = await supabase
    .from('workouts')
    .select('*')
    .eq('user_id', userId)
    .eq('date', date)
    .maybeSingle()
  if (error) throw error
  if (!w) return null

  const { data: exs, error: exErr } = await supabase
    .from('exercises')
    .select('*')
    .eq('workout_id', w.id)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })
  if (exErr) throw exErr

  const exIds = (exs ?? []).map((e) => e.id)
  let sets = []
  if (exIds.length) {
    const { data: s, error: sErr } = await supabase
      .from('sets')
      .select('*')
      .in('exercise_id', exIds)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true })
    if (sErr) throw sErr
    sets = s ?? []
  }
  return {
    ...w,
    exercises: (exs ?? []).map((e) => ({
      ...e,
      sets: sets.filter((s) => s.exercise_id === e.id),
    })),
  }
}

export function useWorkoutByDate(date) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['workout', user?.id, date],
    enabled: !!user,
    queryFn: () => fetchWorkoutFull(user.id, date),
  })
}

export function useWorkoutsRange(fromISO, toISO) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['workouts-range', user?.id, fromISO, toISO],
    enabled: !!user,
    queryFn: async () => {
      const { data: ws, error } = await supabase
        .from('workouts')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', fromISO)
        .lte('date', toISO)
        .order('date', { ascending: false })
      if (error) throw error
      const workouts = ws ?? []
      if (!workouts.length) return []

      const wIds = workouts.map((w) => w.id)
      const { data: exs, error: exErr } = await supabase
        .from('exercises')
        .select('*')
        .in('workout_id', wIds)
        .order('position', { ascending: true })
        .order('created_at', { ascending: true })
      if (exErr) throw exErr

      const exIds = (exs ?? []).map((e) => e.id)
      let sets = []
      if (exIds.length) {
        const { data: s, error: sErr } = await supabase
          .from('sets')
          .select('*')
          .in('exercise_id', exIds)
          .order('position', { ascending: true })
          .order('created_at', { ascending: true })
        if (sErr) throw sErr
        sets = s ?? []
      }

      return workouts.map((w) => ({
        ...w,
        exercises: (exs ?? [])
          .filter((e) => e.workout_id === w.id)
          .map((e) => ({ ...e, sets: sets.filter((s) => s.exercise_id === e.id) })),
      }))
    },
  })
}

async function ensureWorkoutForDate(userId, date) {
  const { data: existing } = await supabase
    .from('workouts')
    .select('*')
    .eq('user_id', userId)
    .eq('date', date)
    .maybeSingle()
  if (existing) return existing
  const { data, error } = await supabase
    .from('workouts')
    .insert({ user_id: userId, date })
    .select('*')
    .single()
  if (error) throw error
  return data
}

function tmpId(prefix) {
  return `tmp-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

// Client-generated UUID so optimistic rows and server rows share the same id,
// keeping React/AnimatePresence keys stable across the mutate → settle refetch.
export function newId() {
  const c = typeof crypto !== 'undefined' ? crypto : undefined
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  // crypto.randomUUID only exists in secure contexts (https / localhost). Over plain http on a LAN
  // address (e.g. `vite --host` to test on a phone) build an RFC 4122 v4 UUID ourselves — the id
  // columns are uuid, so anything else would make every insert fail.
  const b = new Uint8Array(16)
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(b)
  else for (let i = 0; i < 16; i++) b[i] = (Math.random() * 256) | 0
  b[6] = (b[6] & 0x0f) | 0x40 // version 4
  b[8] = (b[8] & 0x3f) | 0x80 // RFC 4122 variant
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const isTmp = (id) => typeof id === 'string' && id.startsWith('tmp-')

/** Next free position (max + 1, not count — counts repeat a position after a delete). */
const nextPosition = (rows) => rows.reduce((m, r) => Math.max(m, r.position ?? -1), -1) + 1

async function nextPositionIn(table, column, value) {
  const { data, error } = await supabase
    .from(table)
    .select('position')
    .eq(column, value)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return (data?.position ?? -1) + 1
}

/** Put `row` back before the first row with a higher position (stable under concurrent edits). */
function insertByPosition(rows, row) {
  const at = rows.findIndex((r) => (r.position ?? 0) > (row.position ?? 0))
  const out = [...rows]
  out.splice(at < 0 ? out.length : at, 0, row)
  return out
}

function findSet(workout, setId) {
  for (const ex of workout?.exercises ?? []) {
    const index = ex.sets.findIndex((s) => s.id === setId)
    if (index >= 0) return { ex, set: ex.sets[index], index }
  }
  return null
}

function useOptimisticWorkout(date) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const key = ['workout', user?.id, date]
  const mutationKey = ['workout-write', user?.id, date]

  // Refetch only once the last write for this day has finished. Refetching earlier would briefly
  // drop the optimistic rows of writes still queued behind it (rows flicker out and back in).
  const settle = () => {
    if (qc.isMutating({ mutationKey }) > 1) return
    qc.invalidateQueries({ queryKey: key })
    // Name suggestions are only marked stale by each addExercise; refetch them once per burst.
    qc.refetchQueries({
      queryKey: ['exercise-names'],
      type: 'active',
      predicate: (q) => q.state.isInvalidated,
    })
  }

  return {
    user,
    qc,
    key,
    settle,
    // Every write to one day's workout shares a scope, so TanStack sends them one at a time while
    // their optimistic updates still apply instantly. This stops ensureWorkoutForDate racing itself
    // (workouts are unique per user + date — e.g. "load last session" adds several exercises at
    // once), keeps positions sequential, and guarantees an exercise row exists before its sets.
    write: { mutationKey, scope: { id: `workout-write:${user?.id}:${date}` } },
    // `apply(old, vars, user)` makes the optimistic change. If the write fails, `undo(current, vars,
    // before)` reverses only that write's own change on top of the current cache — restoring a
    // whole-day snapshot instead would also wipe the optimistic rows of writes queued behind it.
    patch: (apply, undo) => ({
      onMutate: async (vars) => {
        await qc.cancelQueries({ queryKey: key })
        const before = qc.getQueryData(key)
        qc.setQueryData(key, (old) => apply(old, vars, user))
        return { before }
      },
      onError: (_err, vars, context) => {
        qc.setQueryData(key, (cur) => (cur == null ? cur : undo(cur, vars, context?.before)))
      },
      onSettled: settle,
    }),
  }
}

export function useAddExercise(date) {
  const { user, qc, settle, write, patch } = useOptimisticWorkout(date)
  const optimistic = patch(
    (old, input, u) => {
      const { id, name, muscleGroup } = input
      const now = new Date().toISOString()
      const optimisticEx = {
        id,
        workout_id: old?.id ?? tmpId('w'),
        user_id: u.id,
        name: name.trim(),
        muscle_group: muscleGroup ?? null,
        position: nextPosition(old?.exercises ?? []),
        created_at: now,
        sets: [],
      }
      if (!old) {
        return {
          id: optimisticEx.workout_id,
          user_id: u.id,
          date,
          notes: null,
          created_at: now,
          exercises: [optimisticEx],
        }
      }
      return { ...old, exercises: [...old.exercises, optimisticEx] }
    },
    (cur, { id }) => {
      const exercises = cur.exercises.filter((ex) => ex.id !== id)
      // A brand-new day's optimistic workout shell goes too once nothing else is left in it.
      if (!exercises.length && isTmp(cur.id) && cur.notes == null) return null
      return { ...cur, exercises }
    },
  )

  return useMutation({
    mutationFn: async (input) => {
      const { id, name, muscleGroup } = input
      const workout = await ensureWorkoutForDate(user.id, date)
      const position = await nextPositionIn('exercises', 'workout_id', workout.id)
      const { error } = await supabase.from('exercises').insert({
        id,
        workout_id: workout.id,
        user_id: user.id,
        name: name.trim(),
        muscle_group: muscleGroup ?? null,
        position,
      })
      if (error) throw error
    },
    ...write,
    ...optimistic,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['exercise-names'], refetchType: 'none' })
      settle()
    },
  })
}

export function useRenameExercise(date) {
  const { write, patch } = useOptimisticWorkout(date)
  return useMutation({
    ...write,
    mutationFn: async ({ id, name }) => {
      const { error } = await supabase
        .from('exercises')
        .update({ name: name.trim() })
        .eq('id', id)
      if (error) throw error
    },
    ...patch(
      (old, { id, name }) => {
        if (!old) return old
        return {
          ...old,
          exercises: old.exercises.map((ex) =>
            ex.id === id ? { ...ex, name: name.trim() } : ex,
          ),
        }
      },
      (cur, { id, name }, before) => {
        const prev = before?.exercises.find((ex) => ex.id === id)
        if (!prev) return cur
        // Only revert while the row still shows this write's name (a later rename may be queued).
        return {
          ...cur,
          exercises: cur.exercises.map((ex) =>
            ex.id === id && ex.name === name.trim() ? { ...ex, name: prev.name } : ex,
          ),
        }
      },
    ),
  })
}

export function useDeleteExercise(date) {
  const { write, patch } = useOptimisticWorkout(date)
  return useMutation({
    ...write,
    mutationFn: async (id) => {
      const { error } = await supabase.from('exercises').delete().eq('id', id)
      if (error) throw error
    },
    ...patch(
      (old, id) => {
        if (!old) return old
        return { ...old, exercises: old.exercises.filter((ex) => ex.id !== id) }
      },
      (cur, id, before) => {
        if (cur.exercises.some((ex) => ex.id === id)) return cur
        const removed = before?.exercises.find((ex) => ex.id === id)
        if (!removed) return cur
        return { ...cur, exercises: insertByPosition(cur.exercises, removed) }
      },
    ),
  })
}

export function useAddSet(date) {
  const { user, write, patch } = useOptimisticWorkout(date)
  return useMutation({
    ...write,
    mutationFn: async ({ id, exerciseId, reps, weightKg }) => {
      const position = await nextPositionIn('sets', 'exercise_id', exerciseId)
      const { error } = await supabase.from('sets').insert({
        id,
        exercise_id: exerciseId,
        user_id: user.id,
        reps,
        weight_kg: weightKg,
        position,
      })
      if (error) throw error
    },
    ...patch(
      (old, { id, exerciseId, reps, weightKg }, u) => {
        if (!old) return old
        return {
          ...old,
          exercises: old.exercises.map((ex) => {
            if (ex.id !== exerciseId) return ex
            return {
              ...ex,
              sets: [
                ...ex.sets,
                {
                  id,
                  exercise_id: exerciseId,
                  user_id: u.id,
                  position: nextPosition(ex.sets),
                  reps,
                  weight_kg: weightKg,
                  created_at: new Date().toISOString(),
                },
              ],
            }
          }),
        }
      },
      (cur, { id }) => ({
        ...cur,
        exercises: cur.exercises.map((ex) =>
          ex.sets.some((s) => s.id === id) ? { ...ex, sets: ex.sets.filter((s) => s.id !== id) } : ex,
        ),
      }),
    ),
  })
}

export function useUpdateSet(date) {
  const { write, patch } = useOptimisticWorkout(date)
  return useMutation({
    ...write,
    mutationFn: async ({ id, reps, weightKg }) => {
      const { error } = await supabase
        .from('sets')
        .update({ reps, weight_kg: weightKg })
        .eq('id', id)
      if (error) throw error
    },
    ...patch(
      (old, { id, reps, weightKg }) => {
        if (!old) return old
        return {
          ...old,
          exercises: old.exercises.map((ex) => ({
            ...ex,
            sets: ex.sets.map((s) =>
              s.id === id ? { ...s, reps, weight_kg: weightKg } : s,
            ),
          })),
        }
      },
      (cur, { id, reps, weightKg }, before) => {
        const prev = findSet(before, id)?.set
        if (!prev) return cur
        // Only revert while the set still shows this write's values (a later edit may be queued).
        return {
          ...cur,
          exercises: cur.exercises.map((ex) => ({
            ...ex,
            sets: ex.sets.map((s) =>
              s.id === id && s.reps === reps && s.weight_kg === weightKg
                ? { ...s, reps: prev.reps, weight_kg: prev.weight_kg }
                : s,
            ),
          })),
        }
      },
    ),
  })
}

export function useDeleteSet(date) {
  const { write, patch } = useOptimisticWorkout(date)
  return useMutation({
    ...write,
    mutationFn: async (id) => {
      const { error } = await supabase.from('sets').delete().eq('id', id)
      if (error) throw error
    },
    ...patch(
      (old, id) => {
        if (!old) return old
        return {
          ...old,
          exercises: old.exercises.map((ex) => ({
            ...ex,
            sets: ex.sets.filter((s) => s.id !== id),
          })),
        }
      },
      (cur, id, before) => {
        const hit = findSet(before, id)
        if (!hit || findSet(cur, id)) return cur
        return {
          ...cur,
          exercises: cur.exercises.map((ex) =>
            ex.id === hit.ex.id ? { ...ex, sets: insertByPosition(ex.sets, hit.set) } : ex,
          ),
        }
      },
    ),
  })
}

export function useUpdateWorkoutNotes(date) {
  const { user, qc, settle, write, patch } = useOptimisticWorkout(date)
  const optimistic = patch(
    (old, notes, u) => {
      if (!old) {
        return {
          id: tmpId('w'),
          user_id: u.id,
          date,
          notes,
          created_at: new Date().toISOString(),
          exercises: [],
        }
      }
      return { ...old, notes }
    },
    (cur, _notes, before) => {
      if (before) return { ...cur, notes: before.notes ?? null }
      return isTmp(cur.id) && !cur.exercises.length ? null : { ...cur, notes: null }
    },
  )
  return useMutation({
    mutationFn: async (notes) => {
      const workout = await ensureWorkoutForDate(user.id, date)
      const { error } = await supabase
        .from('workouts')
        .update({ notes: notes ?? null })
        .eq('id', workout.id)
      if (error) throw error
    },
    ...write,
    ...optimistic,
    onSettled: () => {
      settle()
      qc.invalidateQueries({ queryKey: ['workouts-range'] })
    },
  })
}

export function useExerciseNameSuggestions(muscleGroup) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['exercise-names', user?.id, muscleGroup ?? 'all'],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      let q = supabase.from('exercises').select('name').eq('user_id', user.id)
      if (muscleGroup) q = q.eq('muscle_group', muscleGroup)
      const { data, error } = await q
        .order('created_at', { ascending: false })
        .limit(500)
      if (error) throw error
      const seen = new Set()
      const out = []
      for (const row of data ?? []) {
        const n = row.name.trim()
        const k = n.toLowerCase()
        if (!seen.has(k)) {
          seen.add(k)
          out.push(n)
        }
      }
      return out
    },
  })
}

/**
 * An exact, case-insensitive ILIKE operand inside a Postgres array literal ({...}): escape the
 * LIKE wildcards first, then quote for the array literal so commas, parentheses and quotes in
 * names survive. (PostgREST also treats `*` as a wildcard; a name containing one may over-match.)
 */
const likeExact = (name) =>
  `"${name.replace(/[\\%_]/g, '\\$&').replace(/["\\]/g, '\\$&')}"`

/**
 * Every set of the named exercises in the 365 days before `today` (today excluded), keyed by
 * lower-cased trimmed name — the same window the Exercises page uses for PRs. Lets the Today
 * ledger mark true PRs without loading a year of every exercise.
 */
export function useExerciseYearSets(names, today) {
  const { user } = useAuth()
  const list = useMemo(
    () => [...new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean))].sort(),
    [names],
  )
  return useQuery({
    queryKey: ['exercise-year-sets', user?.id, today, list],
    enabled: !!user && list.length > 0,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const from = format(subDays(parseISO(today), 365), 'yyyy-MM-dd')
      // Case-insensitive exact match, like the rest of the register (names compared lower-cased).
      const patterns = list.map(likeExact)
      const out = {}
      // Page in a stable order: PostgREST caps responses (max-rows, 1000 by default on Supabase).
      let total = Infinity
      for (let at = 0; at < total; ) {
        const { data, error, count } = await supabase
          .from('exercises')
          .select('id, name, workouts!inner(date), sets(weight_kg, reps)', {
            count: at === 0 ? 'exact' : undefined,
          })
          .eq('user_id', user.id)
          .ilikeAnyOf('name', patterns)
          .gte('workouts.date', from)
          .lt('workouts.date', today)
          .order('id')
          .range(at, at + 999)
        if (error) throw error
        if (at === 0) total = count ?? 0
        if (!data?.length) break
        for (const row of data) {
          const k = row.name.trim().toLowerCase()
          ;(out[k] ??= []).push(...(row.sets ?? []))
        }
        at += data.length
      }
      return out
    },
  })
}

/** Matches the exercises.muscle_group check constraint in supabase/schema.sql. */
const MUSCLE_KEYS = ['chest', 'shoulder', 'triceps', 'back', 'biceps', 'leg']

/**
 * Exercise names used before, grouped by muscle group, most recent first — one cache entry for
 * all six groups (feeds the Today register's add-exercise suggestions).
 */
export function useExerciseNamesByMuscle() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['exercise-names', user?.id, 'by-muscle'],
    enabled: !!user,
    staleTime: 60_000,
    // One query per group (in parallel) so each keeps its own 500-row window — a rarely trained
    // group isn't crowded out by frequently trained ones. Served by exercises_user_muscle_idx.
    queryFn: async () => {
      const entries = await Promise.all(
        MUSCLE_KEYS.map(async (group) => {
          const { data, error } = await supabase
            .from('exercises')
            .select('name')
            .eq('user_id', user.id)
            .eq('muscle_group', group)
            .order('created_at', { ascending: false })
            .limit(500)
          if (error) throw error
          const seen = new Set()
          const names = []
          for (const row of data ?? []) {
            const name = row.name.trim()
            const k = name.toLowerCase()
            if (seen.has(k)) continue
            seen.add(k)
            names.push(name)
          }
          return [group, names]
        }),
      )
      return Object.fromEntries(entries)
    },
  })
}

/**
 * The day's six write operations as plain functions with client-generated ids — the `actions`
 * shape the Today page's muscle register (MuscleLog) expects. Each is optimistic (the UI updates
 * immediately; writes are sent one at a time, see useOptimisticWorkout). `onError(title, err)` is
 * called when a write fails, after its optimistic change has been rolled back.
 */
export function useWorkoutActions(date, { onError } = {}) {
  // mutateAsync (the observer's bound mutate) returns a promise per call. Per-call `mutate(vars,
  // { onError })` callbacks only fire for the latest call on a hook, so a failure of an earlier,
  // still-queued write (quick set logging, "load last session") would otherwise go unreported.
  const { mutateAsync: addExercise } = useAddExercise(date)
  const { mutateAsync: renameExercise } = useRenameExercise(date)
  const { mutateAsync: deleteExercise } = useDeleteExercise(date)
  const { mutateAsync: addSet } = useAddSet(date)
  const { mutateAsync: updateSet } = useUpdateSet(date)
  const { mutateAsync: deleteSet } = useDeleteSet(date)

  const onErrorRef = useRef(onError)
  useEffect(() => {
    onErrorRef.current = onError
  })

  return useMemo(() => {
    const run = (promise, title) => {
      promise.catch((err) => onErrorRef.current?.(title, err))
    }
    return {
      addExercise: ({ muscleGroup, name }) => {
        const id = newId()
        run(addExercise({ id, name, muscleGroup }), 'Could not add exercise')
        return id
      },
      renameExercise: ({ id, name }) => run(renameExercise({ id, name }), 'Could not rename exercise'),
      removeExercise: (id) => run(deleteExercise(id), 'Could not remove exercise'),
      addSet: ({ exerciseId, reps, weightKg }) => {
        const id = newId()
        run(addSet({ id, exerciseId, reps, weightKg }), 'Could not save set')
        return id
      },
      updateSet: ({ id, reps, weightKg }) => run(updateSet({ id, reps, weightKg }), 'Could not update set'),
      deleteSet: (id) => run(deleteSet(id), 'Could not delete set'),
    }
  }, [addExercise, renameExercise, deleteExercise, addSet, updateSet, deleteSet])
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
  if (exErr) throw exErr

  const exIds = (exs ?? []).map((e) => e.id)
  let sets = []
  if (exIds.length) {
    const { data: s, error: sErr } = await supabase
      .from('sets')
      .select('*')
      .in('exercise_id', exIds)
      .order('position', { ascending: true })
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
      if (exErr) throw exErr

      const exIds = (exs ?? []).map((e) => e.id)
      let sets = []
      if (exIds.length) {
        const { data: s, error: sErr } = await supabase
          .from('sets')
          .select('*')
          .in('exercise_id', exIds)
          .order('position', { ascending: true })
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

function useOptimisticWorkout(date) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const key = ['workout', user?.id, date]

  return {
    user,
    qc,
    key,
    patch: (mutator) => ({
      onMutate: async (vars) => {
        await qc.cancelQueries({ queryKey: key })
        const previous = qc.getQueryData(key)
        qc.setQueryData(key, (old) => mutator(old, vars, user))
        return { previous }
      },
      onError: (_err, _vars, context) => {
        if (context && 'previous' in context) qc.setQueryData(key, context.previous)
      },
      onSettled: () => qc.invalidateQueries({ queryKey: key }),
    }),
  }
}

export function useAddExercise(date) {
  const { user, qc, key, patch } = useOptimisticWorkout(date)
  const optimistic = patch((old, input, u) => {
    const { name, muscleGroup } =
      typeof input === 'string' ? { name: input, muscleGroup: null } : input
    const now = new Date().toISOString()
    const optimisticEx = {
      id: tmpId('e'),
      workout_id: old?.id ?? tmpId('w'),
      user_id: u.id,
      name: name.trim(),
      muscle_group: muscleGroup ?? null,
      position: old?.exercises.length ?? 0,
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
  })

  return useMutation({
    mutationFn: async (input) => {
      const { name, muscleGroup } =
        typeof input === 'string' ? { name: input, muscleGroup: null } : input
      const workout = await ensureWorkoutForDate(user.id, date)
      const { count } = await supabase
        .from('exercises')
        .select('*', { count: 'exact', head: true })
        .eq('workout_id', workout.id)
      const { data, error } = await supabase
        .from('exercises')
        .insert({
          workout_id: workout.id,
          user_id: user.id,
          name: name.trim(),
          muscle_group: muscleGroup ?? null,
          position: count ?? 0,
        })
        .select('*')
        .single()
      if (error) throw error
      return data
    },
    ...optimistic,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key })
      qc.invalidateQueries({ queryKey: ['exercise-names'] })
    },
  })
}

export function useRenameExercise(date) {
  const { patch } = useOptimisticWorkout(date)
  return useMutation({
    mutationFn: async ({ id, name }) => {
      const { error } = await supabase
        .from('exercises')
        .update({ name: name.trim() })
        .eq('id', id)
      if (error) throw error
    },
    ...patch((old, { id, name }) => {
      if (!old) return old
      return {
        ...old,
        exercises: old.exercises.map((ex) =>
          ex.id === id ? { ...ex, name: name.trim() } : ex,
        ),
      }
    }),
  })
}

export function useDeleteExercise(date) {
  const { patch } = useOptimisticWorkout(date)
  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('exercises').delete().eq('id', id)
      if (error) throw error
    },
    ...patch((old, id) => {
      if (!old) return old
      return { ...old, exercises: old.exercises.filter((ex) => ex.id !== id) }
    }),
  })
}

export function useAddSet(date) {
  const { user, patch } = useOptimisticWorkout(date)
  return useMutation({
    mutationFn: async ({ exerciseId, reps, weightKg }) => {
      const { count } = await supabase
        .from('sets')
        .select('*', { count: 'exact', head: true })
        .eq('exercise_id', exerciseId)
      const { error } = await supabase.from('sets').insert({
        exercise_id: exerciseId,
        user_id: user.id,
        reps,
        weight_kg: weightKg,
        position: count ?? 0,
      })
      if (error) throw error
    },
    ...patch((old, { exerciseId, reps, weightKg }, u) => {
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
                id: tmpId('s'),
                exercise_id: exerciseId,
                user_id: u.id,
                position: ex.sets.length,
                reps,
                weight_kg: weightKg,
                created_at: new Date().toISOString(),
              },
            ],
          }
        }),
      }
    }),
  })
}

export function useUpdateSet(date) {
  const { patch } = useOptimisticWorkout(date)
  return useMutation({
    mutationFn: async ({ id, reps, weightKg }) => {
      const { error } = await supabase
        .from('sets')
        .update({ reps, weight_kg: weightKg })
        .eq('id', id)
      if (error) throw error
    },
    ...patch((old, { id, reps, weightKg }) => {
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
    }),
  })
}

export function useDeleteSet(date) {
  const { patch } = useOptimisticWorkout(date)
  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('sets').delete().eq('id', id)
      if (error) throw error
    },
    ...patch((old, id) => {
      if (!old) return old
      return {
        ...old,
        exercises: old.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.filter((s) => s.id !== id),
        })),
      }
    }),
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

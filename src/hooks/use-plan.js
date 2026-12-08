import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { ensureWorkoutForDate, newId, nextPositionIn } from '@/hooks/use-workouts'

/** The plan table or columns don't exist yet: supabase/schema.sql hasn't been re-run. */
export const isMissingSchema = (err) =>
  ['PGRST204', 'PGRST205', '42P01', '42703'].includes(err?.code)
export const saveErrorText = (err) =>
  isMissingSchema(err)
    ? 'Your database needs an update. Run supabase/schema.sql in the Supabase SQL Editor, then try again.'
    : `Couldn't save: ${err.message}`
/** The exercise is already planned for that day + split (plan_exercises_unique_idx). */
export const isDuplicate = (err) => err?.code === '23505'

export function usePlan() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['plan', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plan_exercises')
        .select('*')
        .eq('user_id', user.id)
        .order('position', { ascending: true })
        .order('created_at', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })
}

/**
 * Logged exercises with their sets between two dates, newest first: this week's ticks plus earlier
 * sessions to compare against. Always refetched on mount, as Today edits the same rows.
 */
export function usePlanLog(from, to) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['plan-log', user?.id, from, to],
    enabled: !!user,
    refetchOnMount: 'always',
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercises')
        .select(
          'id, name, plan_exercise_id, target_reps, workouts!inner(date), sets(id, position, reps, weight_kg, created_at)',
        )
        .eq('user_id', user.id)
        .gte('workouts.date', from)
        .lte('workouts.date', to)
        .order('created_at', { ascending: false })
        .limit(1000)
      if (error) throw error
      return (data ?? []).map((e) => ({
        id: e.id,
        name: e.name,
        planId: e.plan_exercise_id,
        targetReps: e.target_reps,
        date: e.workouts.date,
        sets: [...e.sets].sort(
          (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
        ),
      }))
    },
  })
}

function usePlanMutation(mutationFn) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars) => mutationFn(vars, user),
    onSettled: () => qc.invalidateQueries({ queryKey: ['plan'] }),
  })
}

/** Add (no id) or edit a planned exercise. */
export function useSavePlanExercise() {
  return usePlanMutation(async ({ id, ...fields }, user) => {
    const { error } = id
      ? await supabase.from('plan_exercises').update(fields).eq('id', id)
      : await supabase.from('plan_exercises').insert({
          ...fields,
          user_id: user.id,
          position: await nextPositionIn('plan_exercises', 'user_id', user.id),
        })
    if (error) throw error
  })
}

export function useDeletePlanExercise() {
  return usePlanMutation(async (id) => {
    const { error } = await supabase.from('plan_exercises').delete().eq('id', id)
    if (error) throw error
  })
}

/** Apply the result of planImport(): one upsert for everything, then any removals. */
export function useImportPlan() {
  return usePlanMutation(async ({ upserts, removed }, user) => {
    const rows = upserts.map((r) => ({ ...r, id: r.id ?? newId(), user_id: user.id }))
    const { error } = await supabase.from('plan_exercises').upsert(rows)
    if (error) throw error
    if (removed.length) {
      const { error: delErr } = await supabase
        .from('plan_exercises')
        .delete()
        .in('id', removed.map((r) => r.id))
      if (delErr) throw delErr
    }
  })
}

function useLogMutation(mutationFn) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars) => mutationFn(vars, user),
    // Refresh everything that reads logged workouts. Only the plan's own log is awaited, so the
    // tick is already up to date when the dialog closes.
    onSettled: () => {
      for (const k of ['workout', 'workouts-range', 'exercise-names', 'exercise-year-sets'])
        qc.invalidateQueries({ queryKey: [k] })
      return qc.invalidateQueries({ queryKey: ['plan-log'] })
    },
  })
}

/**
 * Log a planned exercise's sets on `date`, which is what ticks it. `target` is the log entry to
 * save over (an existing tick, or the same exercise logged by hand that day); null logs a new one.
 * `sets` is [{ id?, reps, weightKg }] in order.
 */
export function useCompleteExercise() {
  return useLogMutation(async ({ item, date, target, sets }, user) => {
    const workout = await ensureWorkoutForDate(user.id, date)
    const exerciseId = target?.id ?? newId()

    if (!target || target.date !== date) {
      const position = await nextPositionIn('exercises', 'workout_id', workout.id)
      const { error } = target
        ? await supabase
            .from('exercises')
            .update({ workout_id: workout.id, position })
            .eq('id', exerciseId)
        : await supabase.from('exercises').insert({
            id: exerciseId,
            workout_id: workout.id,
            user_id: user.id,
            name: item.name,
            muscle_group: item.muscle_group,
            position,
          })
      if (error) throw error
    }

    try {
      const rows = sets.map((s, position) => ({
        id: s.id ?? newId(),
        exercise_id: exerciseId,
        user_id: user.id,
        position,
        reps: s.reps,
        weight_kg: s.weightKg,
      }))
      const { error } = await supabase.from('sets').upsert(rows)
      if (error) throw error

      const keep = new Set(rows.map((r) => r.id))
      const dropped = (target?.sets ?? []).filter((s) => !keep.has(s.id)).map((s) => s.id)
      if (dropped.length) {
        const { error: delErr } = await supabase.from('sets').delete().in('id', dropped)
        if (delErr) throw delErr
      }

      // Linking to the plan is the tick itself, so it comes last, once the sets are saved.
      const { error: linkErr } = await supabase
        .from('exercises')
        .update({ plan_exercise_id: item.id, target_reps: target?.targetReps ?? item.max_reps })
        .eq('id', exerciseId)
      if (linkErr) throw linkErr
    } catch (err) {
      // Don't leave a half-logged exercise behind; a retry would log it twice.
      if (!target) await supabase.from('exercises').delete().eq('id', exerciseId)
      throw err
    }
  })
}

/** Untick: removes the logged exercise and its sets. */
export function useUncompleteExercise() {
  return useLogMutation(async (exerciseId) => {
    const { error } = await supabase.from('exercises').delete().eq('id', exerciseId)
    if (error) throw error
  })
}

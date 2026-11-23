import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'

/**
 * Per-day biometric log (weight, body-fat, resting HR, sleep, soreness, mood, notes).
 * One row per (user_id, date) — upserted on save.
 */
export function useBiometricsForDate(date) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['biometrics', user?.id, date],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('daily_biometrics')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date)
        .maybeSingle()
      if (error) throw error
      return data ?? null
    },
  })
}

export function useBiometricsRange(fromISO, toISO) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['biometrics-range', user?.id, fromISO, toISO],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('daily_biometrics')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', fromISO)
        .lte('date', toISO)
      if (error) throw error
      return data ?? []
    },
  })
}

export function useUpsertBiometrics(date) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const key = ['biometrics', user?.id, date]

  return useMutation({
    mutationFn: async (input) => {
      const payload = {
        user_id: user.id,
        date,
        weight_kg: nullIfBlank(input.weightKg),
        body_fat_pct: nullIfBlank(input.bodyFatPct),
        resting_hr_bpm: nullIfBlank(input.restingHrBpm, true),
        sleep_hours: nullIfBlank(input.sleepHours),
        soreness: nullIfBlank(input.soreness, true),
        mood: nullIfBlank(input.mood, true),
        updated_at: new Date().toISOString(),
      }
      const { error } = await supabase
        .from('daily_biometrics')
        .upsert(payload, { onConflict: 'user_id,date' })
      if (error) throw error
    },
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData(key)
      qc.setQueryData(key, (old) => ({
        ...(old ?? { user_id: user.id, date }),
        weight_kg: nullIfBlank(input.weightKg),
        body_fat_pct: nullIfBlank(input.bodyFatPct),
        resting_hr_bpm: nullIfBlank(input.restingHrBpm, true),
        sleep_hours: nullIfBlank(input.sleepHours),
        soreness: nullIfBlank(input.soreness, true),
        mood: nullIfBlank(input.mood, true),
        updated_at: new Date().toISOString(),
      }))
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx && 'previous' in ctx) qc.setQueryData(key, ctx.previous)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key })
      qc.invalidateQueries({ queryKey: ['biometrics-range'] })
    },
  })
}

function nullIfBlank(v, asInt = false) {
  if (v === null || v === undefined) return null
  if (typeof v === 'string' && v.trim() === '') return null
  const n = asInt ? parseInt(v, 10) : parseFloat(v)
  return Number.isFinite(n) ? n : null
}

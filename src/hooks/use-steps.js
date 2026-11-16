import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'

export function useStepsForDate(date) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['steps', user?.id, date],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('daily_steps')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function useStepsRange(fromISO, toISO) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['steps-range', user?.id, fromISO, toISO],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('daily_steps')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', fromISO)
        .lte('date', toISO)
      if (error) throw error
      return data ?? []
    },
  })
}

export function useToggleSteps(date) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (hit) => {
      const { error } = await supabase.from('daily_steps').upsert(
        { user_id: user.id, date, hit_10k: hit },
        { onConflict: 'user_id,date' },
      )
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['steps', user?.id, date] })
      qc.invalidateQueries({ queryKey: ['steps-range'] })
    },
  })
}

export function useSetStepsCount(date) {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (count) => {
      const payload = {
        user_id: user.id,
        date,
        steps: count,
        hit_10k: count != null && count >= 10_000,
      }
      const { error } = await supabase
        .from('daily_steps')
        .upsert(payload, { onConflict: 'user_id,date' })
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['steps', user?.id, date] })
      qc.invalidateQueries({ queryKey: ['steps-range'] })
    },
  })
}

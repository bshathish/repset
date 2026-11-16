import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'

function tmpId() {
  return `tmp-f-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function useFoodEntriesForDate(date) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['food', user?.id, date],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('food_entries')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date)
        .order('time_of_day', { ascending: true, nullsFirst: false })
        .order('position', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })
}

export function useFoodEntriesRange(fromISO, toISO) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['food-range', user?.id, fromISO, toISO],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('food_entries')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', fromISO)
        .lte('date', toISO)
      if (error) throw error
      return data ?? []
    },
  })
}

export function useAddFoodEntry(date) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const key = ['food', user?.id, date]

  return useMutation({
    mutationFn: async (input) => {
      const { count } = await supabase
        .from('food_entries')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('date', date)
      const { error } = await supabase.from('food_entries').insert({
        user_id: user.id,
        date,
        time_of_day: input.timeOfDay ?? null,
        title: input.title,
        note: input.note ?? null,
        kcal: input.kcal,
        protein_g: input.proteinG ?? null,
        carbs_g: input.carbsG ?? null,
        fat_g: input.fatG ?? null,
        tag: input.tag ?? null,
        position: count ?? 0,
      })
      if (error) throw error
    },
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData(key)
      const now = new Date().toISOString()
      const optimistic = {
        id: tmpId(),
        user_id: user.id,
        date,
        time_of_day: input.timeOfDay ?? null,
        title: input.title,
        note: input.note ?? null,
        kcal: input.kcal,
        protein_g: input.proteinG ?? null,
        carbs_g: input.carbsG ?? null,
        fat_g: input.fatG ?? null,
        tag: input.tag ?? null,
        position: previous?.length ?? 0,
        created_at: now,
      }
      qc.setQueryData(key, (old) => [...(old ?? []), optimistic])
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx && 'previous' in ctx) qc.setQueryData(key, ctx.previous)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key })
      qc.invalidateQueries({ queryKey: ['food-range'] })
    },
  })
}

export function useDeleteFoodEntry(date) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const key = ['food', user?.id, date]

  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('food_entries').delete().eq('id', id)
      if (error) throw error
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData(key)
      qc.setQueryData(key, (old) => (old ?? []).filter((m) => m.id !== id))
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx && 'previous' in ctx) qc.setQueryData(key, ctx.previous)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key })
      qc.invalidateQueries({ queryKey: ['food-range'] })
    },
  })
}

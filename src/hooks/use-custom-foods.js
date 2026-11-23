import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'

/**
 * Shared food library — every signed-in user sees every row, but only the
 * creator can edit or delete their own. Rows map 1-to-1 to entries in the
 * built-in FOODS list (see src/lib/food-db.js). The Dish Builder merges this
 * list with FOODS so searches surface both.
 */
export function useCustomFoods() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['custom-foods'],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('custom_foods')
        .select('*')
        .order('name', { ascending: true })
      if (error) throw error
      return (data ?? []).map((row) => rowToFood(row, user.id))
    },
  })
}

export function useAddCustomFood() {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input) => {
      const { data, error } = await supabase
        .from('custom_foods')
        .insert({
          user_id: user.id,
          name: input.name,
          aliases: input.aliases ?? [],
          category: input.category ?? null,
          unit: input.unit,
          kcal: input.kcal,
          protein_g: input.protein ?? 0,
          carbs_g: input.carbs ?? 0,
          fat_g: input.fat ?? 0,
          piece_grams: input.pieceGrams ?? null,
          default_qty: input.defaultQty ?? null,
        })
        .select('*')
        .single()
      if (error) throw error
      return rowToFood(data, user.id)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['custom-foods'] })
    },
  })
}

export function useDeleteCustomFood() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('custom_foods').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['custom-foods'] })
    },
  })
}

function rowToFood(row, viewerId) {
  return {
    id: `custom:${row.id}`,
    rowId: row.id,
    custom: true,
    ownedByViewer: row.user_id === viewerId,
    name: row.name,
    aliases: row.aliases ?? [],
    category: row.category ?? 'My foods',
    unit: row.unit,
    per: {
      kcal: Number(row.kcal),
      p: Number(row.protein_g ?? 0),
      c: Number(row.carbs_g ?? 0),
      f: Number(row.fat_g ?? 0),
    },
    pieceGrams: row.piece_grams != null ? Number(row.piece_grams) : undefined,
    defaultQty: row.default_qty != null ? Number(row.default_qty) : undefined,
  }
}

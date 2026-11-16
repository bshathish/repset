import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { IconPlus } from '@/components/icons'
import { useAddExercise, useExerciseNameSuggestions } from '@/hooks/use-workouts'

const PLACEHOLDERS = {
  chest: 'Bench Press',
  shoulder: 'Overhead Press',
  triceps: 'Cable Pushdown',
  back: 'Barbell Row',
  biceps: 'Dumbbell Curl',
  leg: 'Back Squat',
}

export function AddExercise({ date, muscleGroup }) {
  const add = useAddExercise(date)
  const { data: suggestions = [] } = useExerciseNameSuggestions(muscleGroup)
  const [name, setName] = useState('')
  const [focused, setFocused] = useState(false)

  const filtered = useMemo(() => {
    const q = name.trim().toLowerCase()
    if (!q) return suggestions.slice(0, 6)
    return suggestions.filter((s) => s.toLowerCase().includes(q)).slice(0, 6)
  }, [suggestions, name])

  const submit = (value) => {
    const v = (value ?? name).trim()
    if (!v) return
    add.mutate(
      { name: v, muscleGroup: muscleGroup ?? null },
      { onSuccess: () => setName('') },
    )
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            value={name}
            placeholder={
              muscleGroup
                ? `Add ${muscleGroup} exercise — e.g. ${PLACEHOLDERS[muscleGroup] ?? 'Bench Press'}`
                : 'Add exercise — e.g. Bench Press'
            }
            onChange={(e) => setName(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 120)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            className="h-10"
          />
          {focused && filtered.length > 0 ? (
            <div className="absolute z-20 left-0 right-0 mt-1 rounded-lg border border-[color:var(--color-border-strong)] bg-surface-container-lowest p-1 slide-up">
              {filtered.map((s) => (
                <button
                  key={s}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => submit(s)}
                  className="w-full text-left px-3 py-1.5 font-body-md rounded hover:bg-surface-container-low transition-colors text-on-surface"
                >
                  {s}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <Button
          size="lg"
          onClick={() => submit()}
          disabled={!name.trim()}
          loading={add.isPending}
        >
          <IconPlus className="h-4 w-4" />
          Add
        </Button>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Pending } from '@/components/ui/pending'
import { IconCheck, IconPlus, IconTrash, IconX } from '@/components/icons'
import {
  useAddSet,
  useDeleteExercise,
  useDeleteSet,
  useRenameExercise,
  useUpdateSet,
} from '@/hooks/use-workouts'
import { useProfile } from '@/hooks/use-profile'
import { cn, kgToLb, lbToKg } from '@/lib/utils'

export function ExerciseCard({ ex, date, muscle, position }) {
  const { data: profile } = useProfile()
  const unit = profile?.unit ?? 'kg'

  const addSet = useAddSet(date)
  const updateSet = useUpdateSet(date)
  const deleteSet = useDeleteSet(date)
  const rename = useRenameExercise(date)
  const removeExercise = useDeleteExercise(date)

  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(ex.name)

  const [newReps, setNewReps] = useState('')
  const [newWeight, setNewWeight] = useState('')

  const commitName = () => {
    const v = nameDraft.trim()
    if (v && v !== ex.name) rename.mutate({ id: ex.id, name: v })
    setEditingName(false)
  }

  const addSetSubmit = () => {
    const r = parseInt(newReps, 10)
    if (!Number.isFinite(r) || r <= 0) return
    const w = newWeight.trim() === '' ? null : parseFloat(newWeight)
    const weightKg = w == null ? null : unit === 'kg' ? w : lbToKg(w)
    addSet.mutate(
      { exerciseId: ex.id, reps: r, weightKg },
      {
        onSuccess: () => {
          setNewReps('')
          setNewWeight('')
        },
      },
    )
  }

  const onNewKey = (e) => {
    if (e.key === 'Enter') addSetSubmit()
  }

  const bestKg = ex.sets.reduce((m, s) => Math.max(m, s.weight_kg ?? 0), 0)
  const bestSet = ex.sets.reduce(
    (best, s) => ((s.weight_kg ?? 0) > (best?.weight_kg ?? 0) ? s : best),
    null,
  )

  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-1">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="font-data-sm text-outline">
            {String(position ?? 1).padStart(2, '0')}
          </span>
          {editingName ? (
            <Input
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitName()
                if (e.key === 'Escape') {
                  setNameDraft(ex.name)
                  setEditingName(false)
                }
              }}
              className="h-8 font-headline-md"
            />
          ) : (
            <button
              onClick={() => {
                setNameDraft(ex.name)
                setEditingName(true)
              }}
              className="font-headline-md text-on-surface tracking-tight hover:text-primary-container transition-colors truncate"
            >
              {ex.name}
            </button>
          )}
          {muscle ? (
            <span
              className={`px-2 py-0.5 rounded-full font-label-sm uppercase tracking-wider font-semibold ${muscle.tag}`}
            >
              {muscle.label}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {bestSet ? (
            <div className="font-label-sm text-outline flex items-center gap-1">
              <span>Best so far:</span>
              <span className="font-data-sm text-on-surface font-semibold">
                {unit === 'kg' ? bestKg : kgToLb(bestKg)} {unit} × {bestSet.reps}
              </span>
            </div>
          ) : null}
          <Pending inline label="BASELINE" />
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-outline hover:text-tertiary-500"
            onClick={() => removeExercise.mutate(ex.id)}
            title="Remove exercise"
          >
            <IconTrash className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <div className="min-w-[620px] flex flex-col">
          <div className="grid grid-cols-12 gap-2 py-1 px-2 text-outline font-label-sm uppercase tracking-wider">
            <span className="col-span-1">Set</span>
            <span className="col-span-2">Previous</span>
            <span className="col-span-2 text-center">Weight ({unit})</span>
            <span className="col-span-2 text-center">Reps</span>
            <span className="col-span-2">
              RPE / Notes <Pending inline label="TBD" />
            </span>
            <span className="col-span-3 text-right">Status</span>
          </div>
          <div className="flex flex-col gap-1.5 mt-1">
            <AnimatePresence initial={false}>
              {ex.sets.map((s, idx) => (
                <SetRowEdit
                  key={s.id}
                  index={idx + 1}
                  reps={s.reps}
                  weightKg={s.weight_kg}
                  unit={unit}
                  onUpdate={(reps, weightKg) =>
                    updateSet.mutateAsync({ id: s.id, reps, weightKg })
                  }
                  onDelete={() => deleteSet.mutate(s.id)}
                />
              ))}
            </AnimatePresence>

            <div className="grid grid-cols-12 gap-2 items-center px-2 py-2 rounded bg-surface-container">
              <span className="col-span-1 font-data-sm text-primary-container font-bold">
                {ex.sets.length + 1}
              </span>
              <span className="col-span-2 font-data-sm text-outline truncate">
                {bestSet
                  ? `${unit === 'kg' ? bestKg : kgToLb(bestKg)} × ${bestSet.reps}`
                  : '—'}
              </span>
              <div className="col-span-2 flex justify-center">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  placeholder="weight"
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  onKeyDown={onNewKey}
                  className="w-20 text-center font-data-md font-semibold bg-surface-container-lowest text-on-surface py-1 rounded border border-outline-variant focus:outline-none focus:border-primary-container"
                />
              </div>
              <div className="col-span-2 flex justify-center">
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="reps"
                  value={newReps}
                  onChange={(e) => setNewReps(e.target.value)}
                  onKeyDown={onNewKey}
                  className="w-16 text-center font-data-md font-semibold bg-surface-container-lowest text-on-surface py-1 rounded border border-outline-variant focus:outline-none focus:border-primary-container"
                />
              </div>
              <div className="col-span-2">
                <input
                  disabled
                  placeholder="RPE / note…"
                  className="w-full font-body-sm bg-transparent text-on-surface placeholder:text-outline focus:outline-none opacity-60 cursor-not-allowed"
                />
              </div>
              <div className="col-span-3 flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={addSetSubmit}
                  disabled={!newReps.trim()}
                  loading={addSet.isPending}
                >
                  <IconPlus className="h-3.5 w-3.5" />
                  Commit
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1 px-2">
        <span className="font-label-sm text-outline">
          {ex.sets.length} {ex.sets.length === 1 ? 'set' : 'sets'} logged
        </span>
        <Pending inline label="REST TIMER 01:45" />
      </div>
    </motion.section>
  )
}

function SetRowEdit({ index, reps, weightKg, unit, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const displayW =
    weightKg == null ? '' : unit === 'kg' ? String(weightKg) : String(kgToLb(weightKg))
  const [draftReps, setDraftReps] = useState(String(reps))
  const [draftW, setDraftW] = useState(displayW)

  const commit = async () => {
    const r = parseInt(draftReps, 10)
    if (!Number.isFinite(r) || r <= 0) {
      setDraftReps(String(reps))
      setEditing(false)
      return
    }
    const wIn = draftW.trim()
    const w = wIn === '' ? null : parseFloat(wIn)
    const kg = w == null ? null : unit === 'kg' ? w : lbToKg(w)
    if (r !== reps || kg !== weightKg) {
      setIsSaving(true)
      try {
        await onUpdate(r, kg)
      } finally {
        setIsSaving(false)
      }
    }
    setEditing(false)
  }

  if (editing) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="grid grid-cols-12 gap-2 items-center px-2 py-2 rounded bg-surface-container"
      >
        <span className="col-span-1 font-data-sm text-on-surface font-semibold">{index}</span>
        <span className="col-span-2 font-data-sm text-outline truncate">—</span>
        <div className="col-span-2 flex justify-center">
          <input
            type="number"
            step="0.5"
            value={draftW}
            onChange={(e) => setDraftW(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit()}
            autoFocus
            className="w-20 text-center font-data-md font-semibold bg-surface-container-lowest text-on-surface py-1 rounded border border-outline-variant focus:outline-none focus:border-primary-container"
          />
        </div>
        <div className="col-span-2 flex justify-center">
          <input
            type="number"
            value={draftReps}
            onChange={(e) => setDraftReps(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit()}
            className="w-16 text-center font-data-md font-semibold bg-surface-container-lowest text-on-surface py-1 rounded border border-outline-variant focus:outline-none focus:border-primary-container"
          />
        </div>
        <div className="col-span-2 font-body-sm text-outline italic">—</div>
        <div className="col-span-3 flex justify-end">
          <Button variant="primary" size="sm" onClick={commit} loading={isSaving}>
            <IconCheck className="h-3.5 w-3.5" />
            Save
          </Button>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, height: 0 }}
      className="group grid grid-cols-12 gap-2 items-center px-2 py-2 rounded bg-surface-container-low transition-colors"
    >
      <span className="col-span-1 font-data-sm text-on-surface font-semibold">{index}</span>
      <span className="col-span-2 font-data-sm text-outline truncate">—</span>
      <button
        className="col-span-2 text-center font-data-md text-on-surface font-medium hover:bg-surface-container-lowest rounded py-1 transition-colors"
        onClick={() => {
          setDraftReps(String(reps))
          setDraftW(displayW)
          setEditing(true)
        }}
      >
        {weightKg == null ? (
          <span className="text-outline">BW</span>
        ) : (
          <>
            {displayW} <span className="text-outline text-[11px]">{unit}</span>
          </>
        )}
      </button>
      <button
        className="col-span-2 text-center font-data-md text-on-surface font-medium hover:bg-surface-container-lowest rounded py-1 transition-colors"
        onClick={() => {
          setDraftReps(String(reps))
          setDraftW(displayW)
          setEditing(true)
        }}
      >
        {reps}
      </button>
      <span className="col-span-2 font-body-sm text-outline italic truncate">—</span>
      <div className="col-span-3 flex justify-end items-center gap-1">
        <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed-variant">
          <IconCheck className="h-3 w-3 text-secondary" />
          <span className="font-data-sm">Done</span>
        </div>
        <button
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 h-7 w-7 rounded flex items-center justify-center text-outline hover:text-tertiary-500 transition-all"
          aria-label="Delete set"
        >
          <IconX className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  )
}

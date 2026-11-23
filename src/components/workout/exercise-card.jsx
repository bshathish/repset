import { forwardRef, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Pending } from '@/components/ui/pending'
import {
  IconArrowRight,
  IconCheck,
  IconEdit,
  IconTrash,
  IconX,
} from '@/components/icons'
import {
  newId,
  useAddSet,
  useDeleteExercise,
  useDeleteSet,
  useRenameExercise,
  useUpdateSet,
} from '@/hooks/use-workouts'
import { useProfile } from '@/hooks/use-profile'
import { kgToLb, lbToKg } from '@/lib/utils'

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
  const repsRef = useRef(null)
  const weightRef = useRef(null)

  const commitName = () => {
    const v = nameDraft.trim()
    if (v && v !== ex.name) rename.mutate({ id: ex.id, name: v })
    setEditingName(false)
  }

  const lastSet = ex.sets[ex.sets.length - 1] ?? null
  const bestKg = ex.sets.reduce((m, s) => Math.max(m, s.weight_kg ?? 0), 0)
  const bestSet = ex.sets.reduce(
    (best, s) => ((s.weight_kg ?? 0) > (best?.weight_kg ?? 0) ? s : best),
    null,
  )
  const totalVolumeKg = ex.sets.reduce((v, s) => v + (s.weight_kg ?? 0) * s.reps, 0)

  const submit = (repsOverride, weightOverride) => {
    const rSource = repsOverride ?? newReps
    const wSource = weightOverride ?? newWeight
    const r = parseInt(rSource, 10)
    if (!Number.isFinite(r) || r <= 0) {
      repsRef.current?.focus()
      return
    }
    const w = String(wSource).trim() === '' ? null : parseFloat(wSource)
    const weightKg = w == null ? null : unit === 'kg' ? w : lbToKg(w)
    // Clear synchronously so the optimistic row + empty capture feel instant.
    setNewReps('')
    setNewWeight('')
    addSet.mutate({ id: newId(), exerciseId: ex.id, reps: r, weightKg })
    weightRef.current?.focus()
  }

  const repeatLast = () => {
    if (!lastSet) return
    const w =
      lastSet.weight_kg == null
        ? ''
        : unit === 'kg'
        ? String(lastSet.weight_kg)
        : String(kgToLb(lastSet.weight_kg))
    submit(String(lastSet.reps), w)
  }

  const onWeightKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (newReps.trim() !== '') submit()
      else repsRef.current?.focus()
    }
  }
  const onRepsKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      submit()
    }
  }

  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className="flex flex-col gap-4 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div className="flex items-start gap-3 min-w-0">
          <span className="shrink-0 mt-0.5 h-7 w-7 rounded-full bg-surface-container flex items-center justify-center font-data-sm text-outline font-semibold">
            {String(position ?? 1).padStart(2, '0')}
          </span>
          <div className="flex flex-col gap-1 min-w-0">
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
                className="font-headline-md text-on-surface tracking-tight hover:text-primary-container transition-colors truncate text-left"
              >
                {ex.name}
              </button>
            )}
            <div className="flex items-center gap-1.5 flex-wrap">
              {muscle ? (
                <span
                  className={`px-2 py-0.5 rounded-full font-label-sm uppercase tracking-wider font-semibold ${muscle.tag}`}
                >
                  {muscle.label}
                </span>
              ) : null}
              <span className="font-label-sm text-outline">
                {ex.sets.length} {ex.sets.length === 1 ? 'set' : 'sets'}
              </span>
              {totalVolumeKg > 0 ? (
                <>
                  <span className="text-outline-variant">·</span>
                  <span className="font-data-sm text-outline">
                    {unit === 'kg' ? Math.round(totalVolumeKg) : Math.round(kgToLb(totalVolumeKg))}{' '}
                    {unit} volume
                  </span>
                </>
              ) : null}
              {bestSet ? (
                <>
                  <span className="text-outline-variant">·</span>
                  <span className="font-data-sm text-outline">
                    Best{' '}
                    <span className="text-on-surface font-semibold">
                      {unit === 'kg' ? bestKg : kgToLb(bestKg)} {unit} × {bestSet.reps}
                    </span>
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 self-end sm:self-start">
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

      {/* Logged sets */}
      {ex.sets.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <AnimatePresence initial={false}>
            {ex.sets.map((s, idx) => (
              <SetRow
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
        </div>
      ) : null}

      {/* Next-set capture */}
      <div className="rounded-xl bg-surface-container/60 border border-outline-variant/40 p-3 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="font-label-sm uppercase tracking-wider text-outline">
            Next set · #{ex.sets.length + 1}
          </span>
          {lastSet ? (
            <button
              type="button"
              onClick={repeatLast}
              className="font-label-sm text-outline hover:text-on-surface flex items-center gap-1 transition-colors"
            >
              <span className="h-1 w-1 rounded-full bg-outline" />
              Repeat {lastSet.weight_kg == null
                ? 'BW'
                : `${unit === 'kg' ? lastSet.weight_kg : kgToLb(lastSet.weight_kg)} ${unit}`}{' '}
              × {lastSet.reps}
            </button>
          ) : null}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch gap-2">
          <NumberField
            ref={weightRef}
            label={`Weight (${unit})`}
            value={newWeight}
            onChange={setNewWeight}
            onKeyDown={onWeightKey}
            placeholder={lastSet?.weight_kg != null ? String(unit === 'kg' ? lastSet.weight_kg : kgToLb(lastSet.weight_kg)) : '—'}
            step="0.5"
          />
          <div className="hidden sm:flex items-end pb-2 text-outline-variant font-data-md">×</div>
          <NumberField
            ref={repsRef}
            label="Reps"
            value={newReps}
            onChange={setNewReps}
            onKeyDown={onRepsKey}
            placeholder={lastSet ? String(lastSet.reps) : '—'}
            step="1"
          />
          <div className="flex items-end sm:min-w-[140px]">
            <Button
              variant="primary"
              onClick={() => submit()}
              disabled={!newReps.trim()}
              className="w-full h-11"
            >
              Add
              <IconArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </motion.section>
  )
}

function SetRow({ index, reps, weightKg, unit, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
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
      setSaving(true)
      try {
        await onUpdate(r, kg)
      } finally {
        setSaving(false)
      }
    }
    setEditing(false)
  }

  const cancel = () => {
    setDraftReps(String(reps))
    setDraftW(displayW)
    setEditing(false)
  }

  if (editing) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container border border-primary-container/40"
      >
        <SetBadge index={index} active />
        <input
          type="number"
          step="0.5"
          inputMode="decimal"
          value={draftW}
          onChange={(e) => setDraftW(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') cancel()
          }}
          autoFocus
          placeholder="weight"
          className="w-20 text-center font-data-md font-semibold bg-surface-container-lowest text-on-surface h-8 rounded border border-outline-variant focus:outline-none focus:border-primary-container"
        />
        <span className="text-outline-variant font-data-sm">×</span>
        <input
          type="number"
          inputMode="numeric"
          value={draftReps}
          onChange={(e) => setDraftReps(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') cancel()
          }}
          placeholder="reps"
          className="w-16 text-center font-data-md font-semibold bg-surface-container-lowest text-on-surface h-8 rounded border border-outline-variant focus:outline-none focus:border-primary-container"
        />
        <div className="ml-auto flex items-center gap-1">
          <Button variant="primary" size="sm" onClick={commit} loading={saving}>
            <IconCheck className="h-3.5 w-3.5" />
            Save
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={cancel} title="Cancel">
            <IconX className="h-3.5 w-3.5" />
          </Button>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -2 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0 }}
      className="group flex items-center gap-3 px-3 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors"
    >
      <SetBadge index={index} />
      <button
        onClick={() => setEditing(true)}
        className="flex items-baseline gap-1.5 text-left hover:text-primary-container transition-colors"
      >
        {weightKg == null ? (
          <span className="font-data-md font-semibold text-on-surface">BW</span>
        ) : (
          <>
            <span className="font-data-md font-semibold text-on-surface">{displayW}</span>
            <span className="font-data-sm text-outline text-[11px]">{unit}</span>
          </>
        )}
        <span className="text-outline-variant font-data-sm mx-1">×</span>
        <span className="font-data-md font-semibold text-on-surface">{reps}</span>
        <span className="font-data-sm text-outline text-[11px]">reps</span>
      </button>

      {weightKg != null ? (
        <span className="hidden sm:inline font-data-sm text-outline text-[11px] ml-auto">
          {unit === 'kg' ? Math.round(weightKg * reps) : Math.round(kgToLb(weightKg) * reps)} {unit} vol
        </span>
      ) : (
        <span className="ml-auto" />
      )}

      <div className="flex items-center gap-0.5">
        <button
          onClick={() => setEditing(true)}
          className="opacity-0 group-hover:opacity-100 h-7 w-7 rounded flex items-center justify-center text-outline hover:text-on-surface hover:bg-surface-container-high transition-all"
          aria-label="Edit set"
        >
          <IconEdit className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 h-7 w-7 rounded flex items-center justify-center text-outline hover:text-tertiary-500 hover:bg-surface-container-high transition-all"
          aria-label="Delete set"
        >
          <IconX className="h-3.5 w-3.5" />
        </button>
        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary-fixed/70 text-on-secondary-fixed-variant">
          <IconCheck className="h-3 w-3 text-secondary" />
          <span className="font-label-sm text-[10px] uppercase tracking-wider">Done</span>
        </div>
      </div>
    </motion.div>
  )
}

function SetBadge({ index, active }) {
  return (
    <span
      className={
        'shrink-0 h-6 w-6 rounded-full flex items-center justify-center font-data-sm text-[11px] font-bold ' +
        (active
          ? 'bg-primary-container text-on-primary'
          : 'bg-surface-container-high text-outline')
      }
    >
      {index}
    </span>
  )
}

const NumberField = forwardRef(function NumberField(
  { label, value, onChange, onKeyDown, placeholder, step },
  ref,
) {
  return (
    <label className="flex flex-col gap-1 flex-1 min-w-0">
      <span className="font-label-sm uppercase tracking-wider text-outline text-[10px]">
        {label}
      </span>
      <input
        ref={ref}
        type="number"
        inputMode="decimal"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="w-full h-11 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant font-data-md font-semibold text-on-surface placeholder:text-outline/60 focus:outline-none focus:border-primary-container transition-colors text-center"
      />
    </label>
  )
})

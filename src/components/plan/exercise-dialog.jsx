import { useRef, useState } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { MUSCLE_GROUPS } from '@/components/workout/muscle-card'
import { Field, FormError, Select } from '@/components/plan/fields'
import { isDuplicate, saveErrorText, useDeletePlanExercise, useSavePlanExercise } from '@/hooks/use-plan'
import {
  canonicalSplit,
  dayLabel,
  DAYS,
  LIMITS,
  parseCount,
  parseRest,
  REST_HELP,
  SPLIT_GROUPS,
} from '@/lib/plan'

const CUSTOM = '__custom__'

/** Add or edit a planned exercise. `value` is null (closed), { day, split? } to add, or a plan row. */
export function ExerciseDialog({ value, ownSplits, onClose }) {
  const editing = !!value?.id
  return (
    <Dialog
      open={!!value}
      onClose={onClose}
      title={editing ? 'Edit exercise' : 'Add exercise'}
      description={editing ? null : 'It will show up on this day every week.'}
    >
      {value ? <ExerciseForm value={value} ownSplits={ownSplits} onClose={onClose} /> : null}
    </Dialog>
  )
}

function ExerciseForm({ value, ownSplits, onClose }) {
  const editing = !!value.id
  const { success, error: toastError } = useToast()
  const save = useSavePlanExercise()
  const remove = useDeletePlanExercise()
  const nameRef = useRef(null)

  const [name, setName] = useState(value.name ?? '')
  const [day, setDay] = useState(String(value.day))
  const [split, setSplit] = useState(value.split ?? '')
  const [customSplit, setCustomSplit] = useState('')
  const [muscle, setMuscle] = useState(editing ? (value.muscle_group ?? 'other') : '')
  const [sets, setSets] = useState(value.max_sets ? String(value.max_sets) : '')
  const [minReps, setMinReps] = useState(value.min_reps ? String(value.min_reps) : '')
  const [rest, setRest] = useState(() => {
    const s = value.rest_seconds
    return s ? String(s % 60 === 0 ? s / 60 : s) : ''
  })
  const [restUnit, setRestUnit] = useState(value.rest_seconds % 60 > 0 ? 'sec' : 'min')
  const [reps, setReps] = useState(value.max_reps ? String(value.max_reps) : '')
  const [error, setError] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const submit = async (e, keepOpen) => {
    e.preventDefault()
    const cleanName = name.trim().replace(/\s+/g, ' ')
    const cleanSplit = split === CUSTOM ? canonicalSplit(customSplit, ownSplits) : split
    const maxSets = parseCount(sets, LIMITS.sets)
    const maxReps = parseCount(reps, LIMITS.reps)
    const minRepsN = parseCount(minReps, LIMITS.reps)
    const restSeconds = parseRest(rest, restUnit)
    if (!cleanName) return setError('Enter the exercise name.')
    if (!cleanSplit) return setError('Choose a split.')
    if (maxSets == null) return setError(`Total sets must be a whole number from 1 to ${LIMITS.sets}.`)
    if (minRepsN == null) return setError(`Min reps must be a whole number from 1 to ${LIMITS.reps}.`)
    if (maxReps == null) return setError(`Max reps must be a whole number from 1 to ${LIMITS.reps}.`)
    if (minRepsN > maxReps) return setError("Min reps can't be higher than max reps.")
    if (restSeconds == null) return setError(`Rest must be ${REST_HELP[restUnit]}.`)
    if (!muscle) return setError('Choose the muscle this exercise works.')
    setError(null)
    try {
      await save.mutateAsync({
        id: value.id,
        name: cleanName,
        day: Number(day),
        split: cleanSplit,
        muscle_group: muscle === 'other' ? null : muscle,
        max_sets: maxSets,
        min_reps: minRepsN,
        max_reps: maxReps,
        rest_seconds: restSeconds,
      })
    } catch (err) {
      setError(
        isDuplicate(err)
          ? `${cleanName} is already in ${dayLabel(Number(day))} ${cleanSplit}.`
          : saveErrorText(err),
      )
      return
    }
    success(editing ? 'Exercise updated' : `${cleanName} added to ${dayLabel(Number(day))}`)
    if (!keepOpen) return onClose()
    // Day, split, sets, reps and rest usually carry over to the next exercise.
    setSplit(cleanSplit)
    setCustomSplit('')
    setName('')
    setMuscle('')
    nameRef.current?.focus()
  }

  const onDelete = async () => {
    if (!confirmDelete) return setConfirmDelete(true)
    try {
      await remove.mutateAsync(value.id)
      success(`${value.name} removed from your plan`)
      onClose()
    } catch (err) {
      toastError("Couldn't remove", err.message)
    }
  }

  return (
    <form
      onSubmit={(e) => submit(e, false)}
      onChange={() => setError(null)}
      className="flex flex-col gap-4"
      noValidate
    >
      <Field label="Exercise name">
        <Input
          ref={nameRef}
          autoFocus={!editing}
          value={name}
          maxLength={LIMITS.name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Bench Press"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Day">
          <Select value={day} onChange={(e) => setDay(e.target.value)}>
            {DAYS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Split">
          <Select value={split} onChange={(e) => setSplit(e.target.value)}>
            <option value="" disabled>
              Choose…
            </option>
            {ownSplits.length ? (
              <optgroup label="Your splits">
                {ownSplits.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </optgroup>
            ) : null}
            {SPLIT_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.splits.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </optgroup>
            ))}
            <option value={CUSTOM}>Custom…</option>
          </Select>
        </Field>
        {split === CUSTOM ? (
          <Field label="Custom split name" className="col-span-2">
            <Input
              autoFocus
              value={customSplit}
              maxLength={LIMITS.split}
              onChange={(e) => setCustomSplit(e.target.value)}
              placeholder="Push A"
            />
          </Field>
        ) : null}
        <Field label="Total sets" className="col-span-2">
          <Input
            inputMode="numeric"
            value={sets}
            onChange={(e) => setSets(e.target.value)}
            placeholder="4"
          />
        </Field>
        <Field label="Min reps per set">
          <Input
            inputMode="numeric"
            value={minReps}
            onChange={(e) => setMinReps(e.target.value)}
            placeholder="8"
          />
        </Field>
        <Field label="Max reps per set">
          <Input
            inputMode="numeric"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            placeholder="12"
          />
        </Field>
        <Field label="Rest between sets">
          <Input
            inputMode="decimal"
            value={rest}
            onChange={(e) => setRest(e.target.value)}
            placeholder={restUnit === 'min' ? '2' : '90'}
          />
        </Field>
        <Field label="Rest in">
          <Select value={restUnit} onChange={(e) => setRestUnit(e.target.value)}>
            <option value="min">Minutes</option>
            <option value="sec">Seconds</option>
          </Select>
        </Field>
        <Field
          label="Muscle"
          className="col-span-2"
          hint={muscle === 'other' ? "Counts in History and PRs, but not in Today's muscle list." : null}
        >
          <Select value={muscle} onChange={(e) => setMuscle(e.target.value)}>
            <option value="" disabled>
              Choose…
            </option>
            {MUSCLE_GROUPS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
            <option value="other">Other (core, cardio…)</option>
          </Select>
        </Field>
      </div>

      <FormError>{error}</FormError>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {editing ? (
          <Button
            type="button"
            variant={confirmDelete ? 'danger' : 'ghost'}
            className="mr-auto"
            onClick={onDelete}
            loading={remove.isPending}
          >
            {confirmDelete ? 'Remove it? Logged sets stay' : 'Remove from plan'}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={save.isPending}
            onClick={(e) => submit(e, true)}
          >
            Add and continue
          </Button>
        )}
        <Button type="submit" loading={save.isPending}>
          {editing ? 'Save changes' : 'Add exercise'}
        </Button>
      </div>
    </form>
  )
}

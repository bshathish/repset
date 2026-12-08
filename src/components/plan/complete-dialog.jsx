import { useState } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { IconPlus, IconX } from '@/components/icons'
import { Field, FormError } from '@/components/plan/fields'
import { newId } from '@/hooks/use-workouts'
import { useCompleteExercise, useUncompleteExercise } from '@/hooks/use-plan'
import { draftFrom, fmtSets, fromUnit, parseLoad, parseReps, shortDate } from '@/components/workout/muscle-log/lib'
import {
  clearDraft,
  completionOf,
  diffTone,
  fmtDiff,
  fmtTarget,
  hitMax,
  LIMITS,
  lastSession,
  loadDraft,
  loggedByHand,
  saveDraft,
} from '@/lib/plan'
import { cn } from '@/lib/utils'

/** Fill in the sets of a planned exercise to tick it, or edit the sets of one already ticked. */
export function CompleteDialog({ item, ...rest }) {
  return (
    <Dialog
      open={!!item}
      onClose={rest.onClose}
      title={item?.name}
      tag={item?.split}
      description={item ? fmtTarget(item) : null}
    >
      {item ? <CompleteBody key={item.id} item={item} {...rest} /> : null}
    </Dialog>
  )
}

function CompleteBody({ item, log, week, today, unit, onClose }) {
  const done = completionOf(log, item, week.from, week.to)
  const scheduled = week.dates[item.day - 1]
  const [date, setDate] = useState(done?.date ?? (scheduled <= today ? scheduled : today))

  // Already logged by hand on the Today page: save over that entry instead of logging it twice.
  const byHand = done ? null : loggedByHand(log, item, date)
  const target = done ?? byHand

  return (
    <div className="flex flex-col gap-4">
      <Field label="Done on" className="max-w-44">
        <Input
          type="date"
          value={date}
          min={week.from}
          max={today}
          onChange={(e) => {
            const v = e.target.value
            if (v >= week.from && v <= today) setDate(v)
          }}
        />
      </Field>
      {byHand ? (
        <p className="rounded-lg bg-surface-container px-3 py-2 font-body-sm text-on-surface-variant">
          You already logged this on the Today page. Saving updates that entry and ticks it here.
        </p>
      ) : null}
      <SetsForm
        key={target?.id ?? 'new'}
        item={item}
        date={date}
        done={done}
        target={target}
        prev={lastSession(log, item, date)}
        week={week}
        unit={unit}
        onClose={onClose}
      />
    </div>
  )
}

/** First state of the form: saved sets, else an unfinished draft, else last session's weights. */
function initialRows({ item, target, prev, week, unit }) {
  if (target?.sets.length)
    return target.sets.map((s) => ({ key: s.id, id: s.id, ...draftFrom(s, unit) }))
  const draft = target ? null : loadDraft(week.from, item.id, unit)
  if (draft) return draft
  return Array.from({ length: item.max_sets }, (_, i) => ({
    key: newId(),
    ...draftFrom(prev?.sets[i] ?? prev?.sets.at(-1), unit),
    reps: '',
  }))
}

/** kg for a row's typed weight: null = bodyweight, undefined = not a valid weight. */
function rowKg(row, unit) {
  const t = row.load.trim()
  if (t === '' || Number(t) === 0) return null
  // Still the text this row was filled with: keep the stored kg rather than round-tripping pounds.
  if (row.kg != null && t === draftFrom({ weight_kg: row.kg, reps: 1 }, unit).load) return row.kg
  const v = parseLoad(t)
  const kg = v == null ? 0 : fromUnit(v, unit)
  return kg > 0 && kg < 10_000 ? kg : undefined
}

const rowReps = (row) => (/^\s*\d+\s*$/.test(row.reps) ? parseReps(row.reps) : null)

function SetsForm({ item, date, done, target, prev, week, unit, onClose }) {
  const { success, error: toastError } = useToast()
  const complete = useCompleteExercise()
  const uncomplete = useUncompleteExercise()
  const [rows, setRows] = useState(() => initialRows({ item, target, prev, week, unit }))
  const [error, setError] = useState(null)
  const [confirmUntick, setConfirmUntick] = useState(false)

  const max = done?.targetReps ?? item.max_reps
  const busy = complete.isPending || uncomplete.isPending

  const change = (next) => {
    setRows(next)
    setError(null)
    if (!target) saveDraft(week.from, item.id, unit, next)
  }
  const edit = (key, patch) => change(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const addRow = () => {
    const last = rows.at(-1)
    change([...rows, { key: newId(), load: last.load, kg: last.kg, reps: '' }])
  }

  const reps = rows.map(rowReps)
  const filled = reps.filter((n) => n != null)
  const diff = filled.reduce((sum, n) => sum + n - max, 0)

  const submit = async (e) => {
    e.preventDefault()
    const sets = []
    for (const [i, row] of rows.entries()) {
      const weightKg = rowKg(row, unit)
      if (weightKg === undefined) return setError(`Set ${i + 1}: that weight isn't a valid number.`)
      if (reps[i] == null) return setError(`Set ${i + 1}: enter the reps you did, or remove the set.`)
      sets.push({ id: row.id, reps: reps[i], weightKg })
    }
    setError(null)
    try {
      await complete.mutateAsync({ item, date, target, sets })
    } catch (err) {
      setError(`Couldn't save: ${err.message}`)
      return
    }
    clearDraft(week.from, item.id)
    success(done ? 'Sets updated' : `${item.name} completed`)
    onClose()
  }

  const onUntick = async () => {
    if (!confirmUntick) return setConfirmUntick(true)
    try {
      await uncomplete.mutateAsync(done.id)
      success(`${item.name} marked as not done`)
      onClose()
    } catch (err) {
      toastError("Couldn't undo", err.message)
    }
  }

  const grid = 'grid grid-cols-[1.5rem_1fr_1fr_3.25rem_1.75rem] items-center gap-x-2'

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {prev ? (
        <p className="font-body-sm text-on-surface-variant">
          Last time ({shortDate(prev.date)}):{' '}
          <span className="font-data-sm text-on-surface">
            {fmtSets(prev.sets, unit)}
          </span>
          {hitMax(prev, item) ? (
            <strong className="mt-1 block font-medium text-secondary-700">
              You hit max reps on every set. Try more weight this time.
            </strong>
          ) : null}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <div className={cn(grid, 'font-label-sm text-outline')} aria-hidden>
          <span>Set</span>
          <span>Weight ({unit})</span>
          <span>Reps</span>
          <span className="text-right">vs {max}</span>
          <span />
        </div>
        {rows.map((row, i) => (
          <div key={row.key} className={grid}>
            <span className="font-data-md text-outline">{i + 1}</span>
            <Input
              aria-label={`Set ${i + 1} weight in ${unit}, blank for bodyweight`}
              inputMode="decimal"
              value={row.load}
              onChange={(e) => edit(row.key, { load: e.target.value })}
              placeholder="BW"
              className="font-data-md"
            />
            <Input
              aria-label={`Set ${i + 1} reps`}
              inputMode="numeric"
              value={row.reps}
              onChange={(e) => edit(row.key, { reps: e.target.value })}
              placeholder={String(prev?.sets[i]?.reps ?? max)}
              className="font-data-md"
            />
            <Diff reps={reps[i]} min={item.min_reps} max={max} />
            <button
              type="button"
              aria-label={`Remove set ${i + 1}`}
              disabled={rows.length === 1}
              onClick={() => change(rows.filter((r) => r.key !== row.key))}
              className="grid h-9 place-items-center rounded-lg text-outline transition-colors hover:bg-surface-container hover:text-on-surface disabled:opacity-30"
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={addRow} disabled={rows.length >= LIMITS.sets}>
            <IconPlus className="h-3.5 w-3.5" />
            Add set
          </Button>
          {filled.length ? (
            <span className="font-body-sm text-on-surface-variant" aria-live="polite">
              {diff < 0
                ? `${-diff} rep${diff === -1 ? '' : 's'} below max`
                : diff === 0
                  ? 'At max reps'
                  : `${diff} rep${diff === 1 ? '' : 's'} above max`}
            </span>
          ) : null}
        </div>
      </div>

      <FormError>{error}</FormError>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {done ? (
          <Button
            type="button"
            variant={confirmUntick ? 'danger' : 'ghost'}
            className="mr-auto"
            onClick={onUntick}
            loading={uncomplete.isPending}
            disabled={busy}
          >
            {confirmUntick ? 'Delete these sets?' : 'Mark as not done'}
          </Button>
        ) : null}
        <Button type="submit" loading={complete.isPending} disabled={busy}>
          {done ? 'Save sets' : 'Complete'}
        </Button>
      </div>
    </form>
  )
}

function Diff({ reps, min, max }) {
  if (reps == null) return <span className="text-right font-data-md text-outline">–</span>
  return (
    <span className={cn('text-right font-data-md', diffTone(reps, min, max))}>{fmtDiff(reps - max)}</span>
  )
}

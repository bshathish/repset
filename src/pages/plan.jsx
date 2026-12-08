import { useCallback, useMemo, useState } from 'react'
import { addDays, format, getISODay, parseISO, startOfISOWeek, subDays } from 'date-fns'
import { isMissingSchema, usePlan, usePlanLog } from '@/hooks/use-plan'
import { useProfile } from '@/hooks/use-profile'
import { ExerciseDialog } from '@/components/plan/exercise-dialog'
import { ImportDialog } from '@/components/plan/import-dialog'
import { CompleteDialog } from '@/components/plan/complete-dialog'
import { MUSCLE_GROUPS } from '@/components/workout/muscle-card'
import { fmtSet, fmtSets, shortDate } from '@/components/workout/muscle-log/lib'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty'
import { PageSpinner } from '@/components/ui/spinner'
import { IconCheck, IconEdit, IconPlus } from '@/components/icons'
import {
  completionOf,
  dayLabel,
  DAYS,
  diffTone,
  fmtDiff,
  fmtTarget,
  groupBySplit,
  hitMax,
  lastSession,
  SPLITS,
} from '@/lib/plan'
import { cn, todayISO } from '@/lib/utils'

const muscleByKey = Object.fromEntries(MUSCLE_GROUPS.map((m) => [m.key, m]))
const iso = (d) => format(d, 'yyyy-MM-dd')

export default function PlanPage() {
  const today = todayISO()
  const week = useMemo(() => {
    const monday = startOfISOWeek(parseISO(today))
    const dates = DAYS.map((_, i) => iso(addDays(monday, i)))
    return { from: dates[0], to: dates[6], dates, logFrom: iso(subDays(monday, 90)) }
  }, [today])

  const { data: profile } = useProfile()
  const unit = profile?.unit ?? 'kg'
  const planQuery = usePlan()
  const logQuery = usePlanLog(week.logFrom, week.to)
  const plan = useMemo(() => planQuery.data ?? [], [planQuery.data])
  const log = useMemo(() => logQuery.data ?? [], [logQuery.data])

  const todayDay = getISODay(parseISO(today))
  const [day, setDay] = useState(todayDay)
  const [editing, setEditing] = useState(null)
  const [importing, setImporting] = useState(false)
  const [completing, setCompleting] = useState(null)

  const ownSplits = useMemo(
    () => [...new Set(plan.map((r) => r.split))].filter((s) => !SPLITS.includes(s)).sort(),
    [plan],
  )
  const doneById = useMemo(
    () => new Map(plan.map((r) => [r.id, completionOf(log, r, week.from, week.to)])),
    [plan, log, week],
  )

  const closeEdit = useCallback(() => setEditing(null), [])
  const closeComplete = useCallback(() => setCompleting(null), [])
  const closeImport = useCallback(() => setImporting(false), [])

  if (planQuery.isLoading || logQuery.isLoading) return <PageSpinner />
  // Only when there's nothing to show: a failed background refresh keeps the last good data.
  const loadError = (!planQuery.data && planQuery.error) || (!logQuery.data && logQuery.error)
  if (loadError) {
    const retry = () => {
      planQuery.refetch()
      logQuery.refetch()
    }
    return <LoadError error={loadError} onRetry={retry} />
  }

  const groups = groupBySplit(plan.filter((r) => r.day === day))
  const doneCount = plan.filter((r) => doneById.get(r.id)).length
  // New exercises usually join a split already on this day.
  const addHere = () => setEditing({ day, split: groups.at(-1)?.split })

  return (
    <div className="flex flex-col gap-6 pb-14 md:pb-0">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-on-surface tracking-tight">Plan</h1>
          <p className="font-body-md text-on-surface-variant mt-0.5">
            Week of {shortDate(week.from)}
            {plan.length ? `, ${doneCount} of ${plan.length} done` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setImporting(true)}>
            Import JSON
          </Button>
          <Button onClick={addHere}>
            <IconPlus className="h-4 w-4" />
            Add exercise
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {DAYS.map((d) => (
          <DayButton
            key={d.value}
            day={d}
            rows={plan.filter((r) => r.day === d.value)}
            doneById={doneById}
            selected={d.value === day}
            isToday={d.value === todayDay}
            onClick={() => setDay(d.value)}
          />
        ))}
      </div>

      <section className="flex flex-col gap-4" aria-label={dayLabel(day)}>
        <h2 className="font-headline-md text-on-surface">
          {dayLabel(day)}
          {day === todayDay ? <span className="font-body-md text-outline"> (today)</span> : null}
        </h2>
        {groups.length ? (
          groups.map((g) => (
            <SplitGroup
              key={g.split.toLowerCase()}
              group={g}
              doneById={doneById}
              log={log}
              week={week}
              unit={unit}
              onComplete={setCompleting}
              onEdit={setEditing}
              onAdd={() => setEditing({ day, split: g.split })}
            />
          ))
        ) : (
          <Card>
            <EmptyState
              title={plan.length ? `Nothing planned for ${dayLabel(day)}` : 'Plan your week'}
              description={
                plan.length
                  ? 'Leave it as a rest day, or add an exercise.'
                  : 'Add exercises to each day, then tick them off as you train.'
              }
              action={
                <Button variant="outline" onClick={addHere}>
                  Add exercise
                </Button>
              }
            />
          </Card>
        )}
      </section>

      <ExerciseDialog value={editing} ownSplits={ownSplits} onClose={closeEdit} />
      <ImportDialog open={importing} plan={plan} ownSplits={ownSplits} onClose={closeImport} />
      <CompleteDialog
        item={completing}
        log={log}
        week={week}
        today={today}
        unit={unit}
        onClose={closeComplete}
      />
    </div>
  )
}

function DayButton({ day, rows, doneById, selected, isToday, onClick }) {
  const done = rows.filter((r) => doneById.get(r.id)).length
  const all = rows.length > 0 && done === rows.length
  const splits = groupBySplit(rows).map((g) => g.split)
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${day.label}${isToday ? ', today' : ''}: ${
        rows.length ? `${splits.join(', ')}, ${done} of ${rows.length} done` : 'nothing planned'
      }`}
      onClick={onClick}
      className={cn(
        'flex min-w-0 flex-col items-center gap-0.5 rounded-lg border px-1 py-2 transition-colors sm:items-start sm:px-3',
        selected
          ? 'border-primary-container bg-primary-fixed text-on-primary-fixed'
          : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container',
      )}
    >
      <span className={cn('font-label-md', isToday && 'underline decoration-2 underline-offset-4')}>
        {day.short}
      </span>
      <span className="hidden w-full truncate text-left font-label-sm text-on-surface-variant sm:block">
        {splits.join(', ') || 'Rest'}
      </span>
      <span className={cn('font-data-sm', all ? 'font-semibold text-secondary-700' : 'text-outline')}>
        {rows.length ? `${done}/${rows.length}` : '–'}
      </span>
    </button>
  )
}

function SplitGroup({ group, doneById, log, week, unit, onComplete, onEdit, onAdd }) {
  const done = group.items.filter((r) => doneById.get(r.id)).length
  return (
    <Card>
      <header className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-2.5">
        <h3 className="font-headline-sm text-on-surface min-w-0 break-words">{group.split}</h3>
        <div className="flex items-center gap-2">
          <span className="font-data-sm text-outline">
            {done}/{group.items.length}
          </span>
          <button
            type="button"
            aria-label={`Add exercise to ${group.split}`}
            onClick={onAdd}
            className="grid h-8 w-8 place-items-center rounded-lg text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
          >
            <IconPlus className="h-4 w-4" />
          </button>
        </div>
      </header>
      <ul className="divide-y divide-outline-variant">
        {group.items.map((item) => (
          <PlanRow
            key={item.id}
            item={item}
            done={doneById.get(item.id)}
            prev={lastSession(log, item, week.from)}
            unit={unit}
            onComplete={() => onComplete(item)}
            onEdit={() => onEdit(item)}
          />
        ))}
      </ul>
    </Card>
  )
}

function PlanRow({ item, done, prev, unit, onComplete, onEdit }) {
  const muscle = muscleByKey[item.muscle_group]
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <button
        type="button"
        role="checkbox"
        aria-checked={!!done}
        aria-label={done ? `${item.name}, completed. Edit sets` : `Complete ${item.name}`}
        onClick={onComplete}
        className={cn(
          'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[6px] border-2 transition-colors',
          done
            ? 'border-secondary-600 bg-secondary-600 text-white'
            : 'border-outline-variant hover:border-primary-container',
        )}
      >
        {done ? <IconCheck className="h-4 w-4" strokeWidth={3} /> : null}
      </button>

      <button type="button" onClick={onComplete} tabIndex={-1} className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-headline-sm text-on-surface break-words min-w-0">{item.name}</span>
          {muscle ? (
            <span className={`rounded px-1.5 py-0.5 font-label-sm ${muscle.tag}`}>{muscle.label}</span>
          ) : null}
        </span>
        <span className="mt-0.5 block font-body-sm text-on-surface-variant">
          {fmtTarget(item)}
        </span>
        {done ? (
          <DoneSets done={done} min={item.min_reps} max={done.targetReps ?? item.max_reps} unit={unit} />
        ) : prev ? (
          <span className="mt-1 block font-body-sm text-outline">
            Last ({shortDate(prev.date)}):{' '}
            <span className="font-data-sm">{fmtSets(prev.sets, unit)}</span>
            {hitMax(prev, item) ? (
              <span className="block font-medium text-secondary-700">Hit max reps. Try more weight.</span>
            ) : null}
          </span>
        ) : null}
      </button>

      <button
        type="button"
        aria-label={`Edit ${item.name} in plan`}
        onClick={onEdit}
        className="-mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
      >
        <IconEdit className="h-4 w-4" />
      </button>
    </li>
  )
}

/** Logged sets, each with its difference from max reps. */
function DoneSets({ done, min, max, unit }) {
  return (
    <span className="mt-1.5 flex flex-wrap gap-1.5">
      {done.sets.map((s) => (
        <span key={s.id} className="rounded bg-surface-container px-2 py-0.5 font-data-sm text-on-surface">
          {fmtSet(s, unit)}{' '}
          <span className={cn('font-semibold', diffTone(s.reps, min, max))}>{fmtDiff(s.reps - max)}</span>
        </span>
      ))}
    </span>
  )
}

function LoadError({ error, onRetry }) {
  const missing = isMissingSchema(error)
  return (
    <Card>
      <EmptyState
        title={missing ? 'One setup step left' : "Couldn't load your plan"}
        description={
          missing
            ? 'Run supabase/schema.sql in the Supabase SQL Editor to add the plan tables, then try again.'
            : error.message
        }
        action={
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        }
      />
    </Card>
  )
}

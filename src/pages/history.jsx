import { useMemo, useState } from 'react'
import {
  addDays,
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addMonths,
} from 'date-fns'
import { useWorkoutsRange } from '@/hooks/use-workouts'
import { useStepsRange } from '@/hooks/use-steps'
import { useBiometricsForDate } from '@/hooks/use-biometrics'
import { useProfile } from '@/hooks/use-profile'
import { MUSCLE_GROUPS } from '@/components/workout/muscle-card'
import { cn, displayWeight, formatDate, kgToLb } from '@/lib/utils'
import { EmptyState } from '@/components/ui/empty'
import { PageSpinner } from '@/components/ui/spinner'
import { Pending } from '@/components/ui/pending'
import { Button } from '@/components/ui/button'
import { IconCalendar, IconChevronLeft, IconChevronRight, IconDownload, IconEdit, IconTrash, IconTrophy, IconVerified } from '@/components/icons'

const muscleByKey = Object.fromEntries(MUSCLE_GROUPS.map((m) => [m.key, m]))

export default function HistoryPage() {
  const [month, setMonth] = useState(() => new Date())
  const [selected, setSelected] = useState(null)
  const { data: profile } = useProfile()
  const unit = profile?.unit ?? 'kg'

  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const fromISO = format(gridStart, 'yyyy-MM-dd')
  const toISO = format(gridEnd, 'yyyy-MM-dd')

  const { data: workouts = [], isLoading } = useWorkoutsRange(fromISO, toISO)
  const { data: steps = [] } = useStepsRange(fromISO, toISO)

  const days = useMemo(() => {
    const d = []
    let cur = gridStart
    while (cur <= gridEnd) {
      d.push(cur)
      cur = addDays(cur, 1)
    }
    return d
  }, [gridStart, gridEnd])

  const workoutsByDate = useMemo(() => {
    const m = new Map()
    workouts.forEach((w) => m.set(w.date, w))
    return m
  }, [workouts])
  const stepsByDate = useMemo(() => {
    const m = new Map()
    steps.forEach((s) => m.set(s.date, s.hit_10k))
    return m
  }, [steps])

  const monthWorkoutCount = useMemo(
    () =>
      workouts.filter(
        (w) => w.exercises.length > 0 && isSameMonth(new Date(w.date + 'T00:00:00'), month),
      ).length,
    [workouts, month],
  )
  const monthStepHitPct = useMemo(() => {
    const monthSteps = steps.filter((s) => isSameMonth(new Date(s.date + 'T00:00:00'), month))
    if (!monthSteps.length) return 0
    const hits = monthSteps.filter((s) => s.hit_10k).length
    return Math.round((hits / monthSteps.length) * 100)
  }, [steps, month])

  const selectedWorkout = selected ? workoutsByDate.get(selected) : null
  const selectedTonnageKg = useMemo(() => {
    if (!selectedWorkout) return 0
    let v = 0
    for (const ex of selectedWorkout.exercises) {
      for (const s of ex.sets) v += (s.weight_kg ?? 0) * s.reps
    }
    return Math.round(v)
  }, [selectedWorkout])
  const selectedSetCount = useMemo(() => {
    if (!selectedWorkout) return 0
    return selectedWorkout.exercises.reduce((n, e) => n + e.sets.length, 0)
  }, [selectedWorkout])

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between pb-5 border-b border-outline-variant/60 gap-3">
        <div>
          <div className="flex items-center gap-2 text-outline font-data-sm uppercase tracking-wider mb-1">
            <span>Archive Ledger</span>
            <span>/</span>
            <span>Vol. {format(month, 'yy')}</span>
          </div>
          <h1 className="font-headline-lg text-on-surface tracking-tight">Workout History</h1>
          <p className="font-body-md text-on-surface-variant mt-0.5">
            {monthWorkoutCount} workouts logged in {format(month, 'MMMM')}
            <span className="mx-1.5 text-outline">·</span>
            {monthStepHitPct}% 10k-step consistency
          </p>
        </div>

        <div className="flex items-center bg-surface-container rounded-lg px-1 py-1 border border-outline-variant">
          <button
            onClick={() => setMonth(addMonths(month, -1))}
            className="w-7 h-7 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-lowest hover:text-on-surface transition-colors"
            aria-label="Previous month"
          >
            <IconChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-data-md font-semibold px-3 text-on-surface select-none">
            {format(month, 'MMMM yyyy')}
          </span>
          <button
            onClick={() => setMonth(addMonths(month, 1))}
            className="w-7 h-7 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-lowest hover:text-on-surface transition-colors"
            aria-label="Next month"
          >
            <IconChevronRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
            <div className="grid grid-cols-7 border-b border-outline-variant bg-surface-container-low text-center">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
                <div
                  key={d}
                  className={cn(
                    'py-2.5 font-label-sm uppercase tracking-wider',
                    i >= 5 ? 'text-secondary font-semibold' : 'text-outline',
                  )}
                >
                  {d}
                </div>
              ))}
            </div>
            {isLoading ? (
              <PageSpinner />
            ) : (
              <div className="grid grid-cols-7 divide-x divide-y divide-[color:var(--color-outline-variant)]/60">
                {days.map((d) => {
                  const iso = format(d, 'yyyy-MM-dd')
                  const w = workoutsByDate.get(iso)
                  const stepped = stepsByDate.get(iso)
                  const inMonth = isSameMonth(d, month)
                  const isSel = selected === iso
                  const isToday = isSameDay(d, new Date())
                  const hasWork = !!w && w.exercises.length > 0
                  const title = hasWork ? w.exercises[0].name : null
                  const extraCount = hasWork ? w.exercises.length - 1 : 0
                  return (
                    <button
                      key={iso}
                      onClick={() => setSelected(iso)}
                      className={cn(
                        'relative min-h-[96px] p-2 flex flex-col justify-between text-left transition-colors cursor-pointer',
                        !inMonth
                          ? 'bg-surface-container-low/40 opacity-60'
                          : 'bg-surface-container-lowest hover:bg-surface-container-low/60',
                        isSel && 'bg-surface-container-high/60 ring-2 ring-primary-container z-10',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        {isSel ? (
                          <span className="w-5 h-5 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-data-sm text-[11px] font-semibold">
                            {format(d, 'd')}
                          </span>
                        ) : (
                          <span
                            className={cn(
                              'font-data-sm',
                              isToday
                                ? 'text-primary-container font-bold'
                                : inMonth
                                ? 'text-on-surface'
                                : 'text-outline-variant',
                            )}
                          >
                            {format(d, 'd')}
                          </span>
                        )}
                        {stepped ? (
                          <span className="inline-flex items-center text-[10px] font-data-sm text-secondary bg-secondary-fixed px-1 rounded">
                            10k
                          </span>
                        ) : null}
                      </div>
                      {hasWork ? (
                        <div className="bg-surface-container p-1 rounded border border-outline-variant text-[11px] leading-tight mt-1">
                          <p className="font-medium text-on-surface truncate">{title}</p>
                          <p className="text-outline font-data-sm text-[10px]">
                            {w.exercises.length} ex
                            {extraCount > 0 ? ` · +${extraCount}` : ''}
                          </p>
                        </div>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <div className="flex items-center gap-4 text-outline font-label-sm px-1">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary-container" /> workout
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-secondary" /> 10k steps hit
            </span>
          </div>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
            {!selected ? (
              <EmptyState
                icon={<IconCalendar className="h-5 w-5" />}
                title="Pick a day"
                description="Select any date on the calendar to see what you did."
              />
            ) : !selectedWorkout || selectedWorkout.exercises.length === 0 ? (
              <EmptyState
                icon={<IconCalendar className="h-5 w-5" />}
                title={formatDate(selected, 'long')}
                description="No workout logged this day."
              />
            ) : (
              <>
                <div className="border-b border-outline-variant/70 pb-3">
                  <div className="flex items-center justify-between text-outline font-data-sm">
                    <div className="flex items-center gap-1.5">
                      <IconVerified className="h-3.5 w-3.5 text-secondary" />
                      <span className="uppercase tracking-wider">Entry</span>
                    </div>
                    <span>{formatDate(selected)}</span>
                  </div>
                  <h2 className="font-headline-md text-on-surface mt-1.5 tracking-tight">
                    {formatDate(selected, 'long')}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    {stepsByDate.get(selected) ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed-variant font-data-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                        10k steps hit
                      </span>
                    ) : null}
                    <Pending inline label="LOCATION" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 py-4 border-b border-outline-variant/70">
                  <div className="flex flex-col bg-surface-container-low p-2.5 rounded">
                    <span className="font-label-sm text-outline uppercase tracking-wider">
                      Volume
                    </span>
                    <span className="font-data-md font-semibold text-on-surface mt-0.5">
                      {unit === 'kg' ? selectedTonnageKg : Math.round(selectedTonnageKg * 2.2046)}{' '}
                      <span className="text-outline">{unit}</span>
                    </span>
                  </div>
                  <div className="flex flex-col bg-surface-container-low p-2.5 rounded">
                    <span className="font-label-sm text-outline uppercase tracking-wider">
                      Sets
                    </span>
                    <span className="font-data-md font-semibold text-on-surface mt-0.5">
                      {selectedSetCount}
                    </span>
                  </div>
                  <Pending inline label="PR" className="self-stretch">
                    <div className="flex flex-col bg-tertiary-fixed/40 p-2.5 rounded h-full">
                      <span className="font-label-sm text-on-tertiary-fixed-variant uppercase tracking-wider">
                        Records
                      </span>
                      <span className="font-data-md font-semibold text-tertiary mt-0.5 flex items-center gap-1">
                        <IconTrophy className="h-3.5 w-3.5" />
                        —
                      </span>
                    </div>
                  </Pending>
                </div>

                <div className="py-4 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md font-semibold text-outline uppercase tracking-wider">
                      Executed Movements
                    </span>
                    <span className="font-data-sm text-outline">
                      {selectedWorkout.exercises.length} exercises
                    </span>
                  </div>
                  {selectedWorkout.exercises.map((ex, i) => {
                    const muscle = ex.muscle_group ? muscleByKey[ex.muscle_group] : null
                    return (
                      <div key={ex.id} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-data-sm font-semibold text-outline">
                              {i + 1}.
                            </span>
                            <span className="font-body-md font-medium text-on-surface truncate">
                              {ex.name}
                            </span>
                          </div>
                          {muscle ? (
                            <span
                              className={`px-1.5 py-0.5 rounded font-label-sm text-[10px] ${muscle.tag}`}
                            >
                              {muscle.label}
                            </span>
                          ) : null}
                        </div>
                        {ex.sets.length ? (
                          <div className="grid grid-cols-4 gap-1.5 font-data-sm text-on-surface-variant">
                            {ex.sets.slice(0, 8).map((s) => (
                              <div
                                key={s.id}
                                className="bg-surface-container px-1.5 py-1 rounded text-center"
                              >
                                {displayWeight(s.weight_kg, unit)} × {s.reps}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="font-label-sm text-outline italic">no sets</div>
                        )}
                      </div>
                    )
                  })}
                </div>

                <SessionLog date={selected} notes={selectedWorkout.notes} unit={unit} />

                <div className="flex items-center justify-between pt-4">
                  <Pending inline label="EDIT">
                    <Button variant="outline" size="sm" disabled className="opacity-60">
                      <IconEdit className="h-3.5 w-3.5" />
                      Edit Workout
                    </Button>
                  </Pending>
                  <Pending inline label="DELETE">
                    <button
                      disabled
                      className="px-2.5 py-1.5 rounded text-tertiary font-label-md flex items-center gap-1 opacity-60 cursor-not-allowed"
                    >
                      <IconTrash className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </Pending>
                </div>
              </>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between px-3 py-2.5 bg-surface-container-low rounded-lg border border-outline-variant text-outline font-data-sm">
            <span>{selectedWorkout ? 'CSV Export Ready' : 'Select a day to export'}</span>
            <button
              onClick={() => selectedWorkout && downloadWorkoutCsv(selectedWorkout, unit)}
              disabled={!selectedWorkout || selectedSetCount === 0}
              className="text-on-surface font-medium flex items-center gap-1 hover:text-primary-container disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:text-on-surface transition-colors"
            >
              <span>ledger_{selected ?? 'day'}.csv</span>
              <IconDownload className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

function SessionLog({ date, notes, unit }) {
  const { data: bio } = useBiometricsForDate(date)

  const hasBio =
    bio &&
    (bio.weight_kg != null ||
      bio.body_fat_pct != null ||
      bio.resting_hr_bpm != null ||
      bio.sleep_hours != null ||
      bio.soreness != null ||
      bio.mood != null)
  const hasNotes = notes && notes.trim() !== ''

  if (!hasNotes && !hasBio) {
    return (
      <div className="font-body-sm text-outline bg-surface-container-low/50 p-3 rounded border border-outline-variant/40 border-dashed italic">
        No notes or biometrics logged for this session. Add them on the Today page.
      </div>
    )
  }

  const displayWeightValue = (kg) => {
    if (kg == null) return null
    return unit === 'lb' ? `${(+kg * 2.2046).toFixed(1)} lb` : `${(+kg).toFixed(1)} kg`
  }

  return (
    <div className="flex flex-col gap-2 mt-1">
      {hasNotes ? (
        <div className="font-body-sm text-on-surface-variant bg-surface-container-low/50 p-3 rounded border border-outline-variant/40 whitespace-pre-wrap">
          <span className="font-medium text-on-surface">Athlete Log:</span>{' '}
          {notes}
        </div>
      ) : null}

      {hasBio ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {bio.weight_kg != null ? (
            <Stat label="Weight" value={displayWeightValue(bio.weight_kg)} />
          ) : null}
          {bio.body_fat_pct != null ? (
            <Stat label="Body fat" value={`${bio.body_fat_pct}%`} />
          ) : null}
          {bio.resting_hr_bpm != null ? (
            <Stat label="Rest HR" value={`${bio.resting_hr_bpm} bpm`} />
          ) : null}
          {bio.sleep_hours != null ? (
            <Stat label="Sleep" value={`${bio.sleep_hours} h`} />
          ) : null}
          {bio.soreness != null ? <Stat label="Soreness" value={`${bio.soreness}/5`} /> : null}
          {bio.mood != null ? <Stat label="Mood" value={`${bio.mood}/5`} /> : null}
        </div>
      ) : null}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="flex flex-col bg-surface-container-low p-2 rounded">
      <span className="font-label-sm text-outline uppercase tracking-wider text-[10px]">
        {label}
      </span>
      <span className="font-data-md font-semibold text-on-surface mt-0.5">{value}</span>
    </div>
  )
}

function csvCell(v) {
  if (v == null) return ''
  const s = String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function downloadWorkoutCsv(workout, unit) {
  const toW = (kg) => (kg == null ? '' : unit === 'kg' ? kg : kgToLb(kg))
  const header = ['date', 'exercise', 'muscle_group', 'set', 'reps', `weight_${unit}`, `volume_${unit}`]
  const rows = [header]
  for (const ex of workout.exercises) {
    if (ex.sets.length === 0) {
      rows.push([workout.date, ex.name, ex.muscle_group ?? '', '', '', '', ''])
      continue
    }
    ex.sets.forEach((s, i) => {
      const w = toW(s.weight_kg)
      const volume = s.weight_kg == null ? '' : toW(s.weight_kg * s.reps)
      rows.push([workout.date, ex.name, ex.muscle_group ?? '', i + 1, s.reps, w, volume])
    })
  }
  if (workout.notes) rows.push([], ['notes', workout.notes])
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ledger_${workout.date}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

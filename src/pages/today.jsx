import { useCallback, useEffect, useMemo, useState } from 'react'
import { addDays, format, isValid, parseISO, subDays } from 'date-fns'
import { useSearchParams } from 'react-router-dom'
import {
  useExerciseNamesByMuscle,
  useExerciseYearSets,
  useUpdateWorkoutNotes,
  useWorkoutActions,
  useWorkoutByDate,
  useWorkoutsRange,
} from '@/hooks/use-workouts'
import { useBiometricsForDate, useUpsertBiometrics } from '@/hooks/use-biometrics'
import { useProfile } from '@/hooks/use-profile'
import { StepsToggle } from '@/components/workout/steps-toggle'
import { MUSCLE_GROUPS } from '@/components/workout/muscle-card'
import { MuscleLog } from '@/components/workout/muscle-log/muscle-log'
import { useToast } from '@/components/ui/toast'
import { PageSpinner, Spinner } from '@/components/ui/spinner'
import { Pending } from '@/components/ui/pending'
import { Button } from '@/components/ui/button'
import { IconCheckCircle, IconChevronLeft, IconChevronRight, IconPlus } from '@/components/icons'
import { todayISO } from '@/lib/utils'

export default function TodayPage() {
  const realToday = useMemo(() => todayISO(), [])
  const [searchParams, setSearchParams] = useSearchParams()
  // `?date=YYYY-MM-DD` opens a past day for back-filling; anything invalid or in the future → today.
  const date = useMemo(() => {
    const p = searchParams.get('date')
    if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(p) || !isValid(parseISO(p)) || p > realToday) return realToday
    return p
  }, [searchParams, realToday])
  const isToday = date === realToday
  const goTo = useCallback(
    (iso) => {
      if (!iso || iso > realToday) return
      setSearchParams(iso === realToday ? {} : { date: iso }, { replace: true })
    },
    [realToday, setSearchParams],
  )
  const { data: workout, isLoading, isFetching } = useWorkoutByDate(date)
  const { data: profile } = useProfile()
  const unit = profile?.unit ?? 'kg'
  const { error: toastError } = useToast()
  const actions = useWorkoutActions(date, { onError: (title) => toastError(title, 'Please try again.') })
  const { data: namesByMuscle } = useExerciseNamesByMuscle()

  // The 30 days before the selected day (that day excluded) feed PREV values and the traces.
  const rangeFrom = useMemo(() => format(subDays(parseISO(date), 30), 'yyyy-MM-dd'), [date])
  const rangeTo = useMemo(() => format(subDays(parseISO(date), 1), 'yyyy-MM-dd'), [date])
  const { data: recentWorkouts = [], isLoading: recentLoading } = useWorkoutsRange(rangeFrom, rangeTo)

  const byMuscle = useMemo(() => {
    const m = new Map(MUSCLE_GROUPS.map((g) => [g.key, []]))
    for (const ex of workout?.exercises ?? []) {
      if (ex.muscle_group && m.has(ex.muscle_group)) {
        m.get(ex.muscle_group).push(ex)
      }
    }
    return m
  }, [workout])

  const lastByMuscle = useMemo(() => {
    const result = {}
    for (const w of recentWorkouts) {
      for (const ex of w.exercises) {
        if (!ex.muscle_group) continue
        const existing = result[ex.muscle_group]
        if (!existing) {
          result[ex.muscle_group] = { date: w.date, exercises: [ex] }
        } else if (existing.date === w.date) {
          existing.exercises.push(ex)
        }
      }
    }
    return result
  }, [recentWorkouts])

  const totalExercises = workout?.exercises.filter((e) => e.muscle_group).length ?? 0
  const totalSets = workout?.exercises.reduce((n, e) => n + e.sets.length, 0) ?? 0
  const totalTonnageKg = useMemo(() => {
    let v = 0
    for (const ex of workout?.exercises ?? []) {
      for (const s of ex.sets) v += (s.weight_kg ?? 0) * s.reps
    }
    return Math.round(v)
  }, [workout])

  const muscleRows = useMemo(
    () =>
      MUSCLE_GROUPS.map((m) => ({
        muscle: m,
        exercises: byMuscle.get(m.key) ?? [],
        lastSession: lastByMuscle[m.key] ?? null,
      })),
    [byMuscle, lastByMuscle],
  )
  const suggestionsFor = useCallback((key) => namesByMuscle?.[key] ?? [], [namesByMuscle])

  // 365-day history of today's exercises, for the ledger's PR mark. While it loads, an empty map
  // means "no PR yet" rather than a false PR measured against only the 30-day window.
  const todayNames = useMemo(() => (workout?.exercises ?? []).map((e) => e.name), [workout])
  const { data: yearSetsData } = useExerciseYearSets(todayNames, date)
  const yearSets = todayNames.length ? (yearSetsData ?? {}) : undefined

  // True while a newly selected day has no data yet; header stats and notes wait for it.
  const dayLoading = isLoading || recentLoading
  const shown = parseISO(date)
  const weekday = shown.toLocaleDateString(undefined, { weekday: 'long' })
  const dateLong = shown.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    ...(shown.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  })
  const elapsed = useElapsedSince(isToday ? workout?.created_at : null)

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-data-sm text-outline tracking-wider uppercase">
              Archival Record
            </span>
            {isToday ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                <span className="font-data-sm text-secondary font-medium">Active Session</span>
              </>
            ) : (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-[color:var(--color-tertiary-400)]" />
                <span className="font-data-sm text-on-surface-variant font-medium">Back-filling past day</span>
                <button
                  type="button"
                  onClick={() => goTo(realToday)}
                  className="font-data-sm text-primary underline underline-offset-2"
                >
                  Back to today
                </button>
              </>
            )}
          </div>
          <div className="flex items-center gap-1 mt-1">
            <button
              type="button"
              aria-label="Previous day"
              onClick={() => goTo(format(subDays(shown, 1), 'yyyy-MM-dd'))}
              className="h-8 w-8 grid place-items-center rounded-lg text-outline hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <IconChevronLeft className="h-5 w-5" />
            </button>
            <label className="relative cursor-pointer">
              <h1 className="font-headline-lg text-on-surface tracking-tight">
                {weekday}, {dateLong}
              </h1>
              <input
                type="date"
                aria-label="Pick a day"
                value={date}
                max={realToday}
                onChange={(e) => goTo(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
            {isFetching ? <Spinner className="ml-1" /> : null}
            <button
              type="button"
              aria-label="Next day"
              disabled={isToday}
              onClick={() => goTo(format(addDays(shown, 1), 'yyyy-MM-dd'))}
              className="h-8 w-8 grid place-items-center rounded-lg text-outline hover:bg-surface-container hover:text-on-surface transition-colors disabled:opacity-30 disabled:pointer-events-none"
            >
              <IconChevronRight className="h-5 w-5" />
            </button>
          </div>
          {dayLoading ? (
            <p className="font-body-md text-outline flex items-center gap-2 mt-1">
              <Spinner className="h-3.5 w-3.5" />
              Loading {weekday}…
            </p>
          ) : (
            <p className="font-body-md text-on-surface-variant flex items-center gap-1.5 mt-1 flex-wrap">
              <Pending inline label="SESSION #" />
              <span className="text-outline">/</span>
              <span className="font-medium text-on-surface">{totalExercises} exercises</span>
              <span className="text-outline">·</span>
              <span>{totalSets} sets</span>
              <span className="text-outline">·</span>
              <span className="font-data-sm">
                {unit === 'kg' ? totalTonnageKg : Math.round(totalTonnageKg * 2.2046)} {unit}
              </span>
              {elapsed ? (
                <>
                  <span className="text-outline">·</span>
                  <span className="font-data-sm text-outline">Elapsed {elapsed}</span>
                </>
              ) : null}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-72">
            <StepsToggle date={date} />
          </div>
          <Pending inline label="+ STEPS">
            <button
              disabled
              className="h-9 px-3 rounded-lg bg-surface-container text-outline border border-outline-variant font-data-sm opacity-60 cursor-not-allowed"
            >
              +2,500
            </button>
          </Pending>
          <Pending inline label="FINISH">
            <Button variant="primary" disabled className="opacity-60">
              <IconCheckCircle className="h-4 w-4" />
              Finish &amp; Save
            </Button>
          </Pending>
        </div>
      </section>

      {/* Wait for the 30-day history too: the register's strips, PREV values and the docked
          panel's default muscle are all derived from it on mount. */}
      {dayLoading ? (
        <PageSpinner />
      ) : (
        <MuscleLog
          key={date}
          layout="docked"
          rows={muscleRows}
          unit={unit}
          recent={recentWorkouts}
          today={date}
          actions={actions}
          suggestionsFor={suggestionsFor}
          yearSets={yearSets}
        />
      )}

      {dayLoading ? (
        <div className="bg-surface-container-low rounded-xl h-32 animate-pulse" aria-hidden />
      ) : (
        <SessionNotesAndBiometrics key={date} date={date} unit={unit} notes={workout?.notes ?? ''} />
      )}
    </div>
  )
}

function useElapsedSince(iso) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!iso) return
    const t = setInterval(() => setTick((v) => v + 1), 60_000)
    return () => clearInterval(t)
  }, [iso])
  if (!iso) return null
  const started = new Date(iso).getTime()
  const now = Date.now() + tick * 0
  const diffMin = Math.max(0, Math.floor((now - started) / 60_000))
  const h = Math.floor(diffMin / 60)
  const m = diffMin % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}

function SessionNotesAndBiometrics({ date, unit, notes: serverNotes }) {
  const { data: bio } = useBiometricsForDate(date)
  const upsertBio = useUpsertBiometrics(date)
  const updateNotes = useUpdateWorkoutNotes(date)

  const [notes, setNotes] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [bodyFat, setBodyFat] = useState('')
  const [restHr, setRestHr] = useState('')
  const [sleep, setSleep] = useState('')
  const [soreness, setSoreness] = useState('')
  const [mood, setMood] = useState('')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (dirty) return
    setNotes(serverNotes ?? '')
  }, [serverNotes, dirty])

  useEffect(() => {
    if (dirty) return
    setWeightKg(bio?.weight_kg != null ? String(bio.weight_kg) : '')
    setBodyFat(bio?.body_fat_pct != null ? String(bio.body_fat_pct) : '')
    setRestHr(bio?.resting_hr_bpm != null ? String(bio.resting_hr_bpm) : '')
    setSleep(bio?.sleep_hours != null ? String(bio.sleep_hours) : '')
    setSoreness(bio?.soreness != null ? String(bio.soreness) : '')
    setMood(bio?.mood != null ? String(bio.mood) : '')
  }, [bio, dirty])

  const markDirty = () => setDirty(true)

  const save = async () => {
    const weightKgNum =
      weightKg === ''
        ? ''
        : unit === 'lb'
        ? String(+(parseFloat(weightKg) / 2.2046).toFixed(1))
        : weightKg
    await Promise.all([
      updateNotes.mutateAsync(notes.trim() === '' ? null : notes.trim()),
      upsertBio.mutateAsync({
        weightKg: weightKgNum,
        bodyFatPct: bodyFat,
        restingHrBpm: restHr,
        sleepHours: sleep,
        soreness,
        mood,
      }),
    ])
    setDirty(false)
  }

  const saving = updateNotes.isPending || upsertBio.isPending
  const weightLabel = unit === 'lb' ? 'Weight (lb)' : 'Weight (kg)'
  const displayedWeight =
    weightKg === ''
      ? ''
      : unit === 'lb' && !dirty
      ? String(+(parseFloat(weightKg) * 2.2046).toFixed(1))
      : weightKg

  return (
    <div className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-on-surface">
          <IconPlus className="h-4 w-4 text-outline" />
          <span className="font-label-md font-medium">Session Notes &amp; Biometrics</span>
        </div>
        <div className="flex items-center gap-2">
          {dirty ? (
            <span className="font-data-sm text-outline flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[color:var(--color-tertiary-400)]" />
              Unsaved
            </span>
          ) : null}
          <Button size="sm" variant="outline" onClick={save} loading={saving} disabled={!dirty}>
            Save
          </Button>
        </div>
      </div>

      <textarea
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value)
          markDirty()
        }}
        placeholder="Qualitative notes about this session… (e.g. form cues, RPE, pain, environment)"
        rows={2}
        className="w-full bg-surface-container-lowest rounded p-3 font-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container border border-outline-variant resize-y"
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <BioInput
          label={weightLabel}
          value={displayedWeight}
          onChange={(v) => {
            setWeightKg(v)
            markDirty()
          }}
          step="0.1"
          placeholder={unit === 'lb' ? '165' : '75'}
        />
        <BioInput
          label="Body fat %"
          value={bodyFat}
          onChange={(v) => {
            setBodyFat(v)
            markDirty()
          }}
          step="0.1"
          placeholder="18"
        />
        <BioInput
          label="Resting HR"
          suffix="bpm"
          value={restHr}
          onChange={(v) => {
            setRestHr(v)
            markDirty()
          }}
          step="1"
          placeholder="58"
        />
        <BioInput
          label="Sleep"
          suffix="h"
          value={sleep}
          onChange={(v) => {
            setSleep(v)
            markDirty()
          }}
          step="0.1"
          placeholder="7.5"
        />
        <RatingInput
          label="Soreness"
          value={soreness}
          onChange={(v) => {
            setSoreness(v)
            markDirty()
          }}
        />
        <RatingInput
          label="Mood"
          value={mood}
          onChange={(v) => {
            setMood(v)
            markDirty()
          }}
        />
      </div>
    </div>
  )
}

function BioInput({ label, value, onChange, step, placeholder, suffix }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-label-sm text-outline uppercase tracking-wider text-[10px]">
        {label}
      </span>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-9 pl-3 pr-10 rounded-lg bg-surface-container-lowest border border-outline-variant font-data-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container transition-colors"
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-data-sm text-outline text-[11px]">
            {suffix}
          </span>
        ) : null}
      </div>
    </label>
  )
}

function RatingInput({ label, value, onChange }) {
  const current = value === '' ? null : parseInt(value, 10)
  return (
    <div className="flex flex-col gap-1">
      <span className="font-label-sm text-outline uppercase tracking-wider text-[10px]">
        {label}
      </span>
      <div className="flex items-center gap-0.5 h-9 bg-surface-container-lowest border border-outline-variant rounded-lg px-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(current === n ? '' : String(n))}
            className={
              'flex-1 h-7 rounded font-data-sm text-[11px] transition-colors ' +
              (current != null && n <= current
                ? 'bg-primary-container text-on-primary font-semibold'
                : 'text-outline hover:bg-surface-container')
            }
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { format, subDays } from 'date-fns'
import { useWorkoutByDate, useWorkoutsRange } from '@/hooks/use-workouts'
import { useProfile } from '@/hooks/use-profile'
import { StepsToggle } from '@/components/workout/steps-toggle'
import { MuscleCard, MUSCLE_GROUPS } from '@/components/workout/muscle-card'
import { MuscleDialog } from '@/components/workout/muscle-dialog'
import { PageSpinner } from '@/components/ui/spinner'
import { Pending } from '@/components/ui/pending'
import { Button } from '@/components/ui/button'
import { IconCheckCircle, IconPlus } from '@/components/icons'
import { todayISO } from '@/lib/utils'

export default function TodayPage() {
  const date = useMemo(() => todayISO(), [])
  const { data: workout, isLoading } = useWorkoutByDate(date)
  const { data: profile } = useProfile()
  const unit = profile?.unit ?? 'kg'
  const [openKey, setOpenKey] = useState(null)

  const rangeFrom = useMemo(() => format(subDays(new Date(), 30), 'yyyy-MM-dd'), [])
  const rangeTo = useMemo(() => format(subDays(new Date(), 1), 'yyyy-MM-dd'), [])
  const { data: recentWorkouts = [] } = useWorkoutsRange(rangeFrom, rangeTo)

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

  const openMuscle = openKey ? MUSCLE_GROUPS.find((m) => m.key === openKey) : null

  const now = new Date()
  const weekday = now.toLocaleDateString(undefined, { weekday: 'long' })
  const dateLong = now.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
  const elapsed = useElapsedSince(workout?.created_at)

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-data-sm text-outline tracking-wider uppercase">
              Archival Record
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
            <span className="font-data-sm text-secondary font-medium">Active Session</span>
          </div>
          <h1 className="font-headline-lg text-on-surface tracking-tight mt-1">
            {weekday}, {dateLong}
          </h1>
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

      {isLoading ? (
        <PageSpinner />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MUSCLE_GROUPS.map((m) => (
            <MuscleCard
              key={m.key}
              muscle={m}
              exercises={byMuscle.get(m.key) ?? []}
              lastSession={lastByMuscle[m.key] ?? null}
              unit={unit}
              onClick={() => setOpenKey(m.key)}
            />
          ))}
        </div>
      )}

      <Pending label="SESSION NOTES & BIOMETRICS">
        <div className="bg-surface-container-low rounded-xl p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-on-surface">
              <IconPlus className="h-4 w-4 text-outline" />
              <span className="font-label-md font-medium">Session Notes &amp; Biometrics</span>
            </div>
            <span className="font-data-sm text-outline">no schema</span>
          </div>
          <div className="mt-2">
            <textarea
              disabled
              className="w-full bg-surface-container-lowest rounded p-3 font-body-md text-on-surface placeholder:text-outline focus:outline-none opacity-50 cursor-not-allowed"
              placeholder="Qualitative notes about this session…"
              rows={2}
            />
          </div>
        </div>
      </Pending>

      <footer className="mt-2 pt-4 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2 text-outline font-label-sm">
        <div className="flex items-center gap-3">
          <KeyHint k="↵">commit set</KeyHint>
          <KeyHint k="Esc">cancel edit</KeyHint>
          <Pending inline label="⌘N · SPACE SHORTCUTS" />
        </div>
        <span className="font-data-sm">Local-first · synced to Supabase</span>
      </footer>

      <MuscleDialog
        open={!!openMuscle}
        onClose={() => setOpenKey(null)}
        muscle={openMuscle}
        exercises={openMuscle ? byMuscle.get(openMuscle.key) ?? [] : []}
        date={date}
      />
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

function KeyHint({ k, children }) {
  return (
    <span className="flex items-center gap-1">
      <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface font-data-sm text-[11px]">
        {k}
      </kbd>
      <span>{children}</span>
    </span>
  )
}

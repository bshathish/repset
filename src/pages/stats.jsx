import { useMemo, useState } from 'react'
import { format, subDays } from 'date-fns'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useWorkoutsRange } from '@/hooks/use-workouts'
import { useStepsRange } from '@/hooks/use-steps'
import { useProfile } from '@/hooks/use-profile'
import { MUSCLE_GROUPS } from '@/components/workout/muscle-card'
import { PageSpinner } from '@/components/ui/spinner'
import { Pending } from '@/components/ui/pending'
import { cn, kgToLb, todayISO } from '@/lib/utils'
import { IconArrowUp, IconCalendar, IconFlame, IconFootsteps, IconTrophy } from '@/components/icons'

const RANGES = [
  { key: 7, label: 'Last 7 Days' },
  { key: 30, label: 'Last 30 Days' },
  { key: 90, label: 'Last 90 Days' },
]

export default function StatsPage() {
  const { data: profile } = useProfile()
  const unit = profile?.unit ?? 'kg'
  const today = todayISO()
  const [rangeDays, setRangeDays] = useState(30)
  const start = format(subDays(new Date(), rangeDays - 1), 'yyyy-MM-dd')

  const { data: workouts = [], isLoading } = useWorkoutsRange(start, today)
  const { data: steps = [] } = useStepsRange(start, today)

  const dailyVolume = useMemo(() => {
    const byDate = new Map()
    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd')
      byDate.set(d, 0)
    }
    for (const w of workouts) {
      let v = 0
      for (const ex of w.exercises) for (const s of ex.sets) v += (s.weight_kg ?? 0) * s.reps
      byDate.set(w.date, (byDate.get(w.date) ?? 0) + v)
    }
    return Array.from(byDate, ([date, volume]) => ({
      date: format(new Date(date), 'MMM d'),
      volume: unit === 'kg' ? Math.round(volume) : Math.round(kgToLb(volume)),
    }))
  }, [workouts, unit, rangeDays])

  const streak = useMemo(() => {
    const set = new Set(workouts.filter((w) => w.exercises.length).map((w) => w.date))
    let count = 0
    for (let i = 0; i < 400; i++) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd')
      if (set.has(d)) count++
      else if (i !== 0) break
    }
    return count
  }, [workouts])

  const totals = useMemo(() => {
    let sets = 0, reps = 0, volume = 0
    for (const w of workouts)
      for (const ex of w.exercises)
        for (const s of ex.sets) {
          sets++
          reps += s.reps
          volume += (s.weight_kg ?? 0) * s.reps
        }
    return {
      sets,
      reps,
      volume: unit === 'kg' ? Math.round(volume) : Math.round(kgToLb(volume)),
    }
  }, [workouts, unit])

  const sessionCount = workouts.filter((w) => w.exercises.length > 0).length
  const stepsHit = steps.filter((s) => s.hit_10k).length

  const muscleSplit = useMemo(() => {
    const counts = new Map(MUSCLE_GROUPS.map((m) => [m.key, 0]))
    let total = 0
    for (const w of workouts) {
      for (const ex of w.exercises) {
        if (!ex.muscle_group || !counts.has(ex.muscle_group)) continue
        const n = ex.sets.length
        counts.set(ex.muscle_group, counts.get(ex.muscle_group) + n)
        total += n
      }
    }
    return MUSCLE_GROUPS.map((m) => ({
      ...m,
      sets: counts.get(m.key),
      pct: total ? Math.round((counts.get(m.key) / total) * 100) : 0,
    })).sort((a, b) => b.sets - a.sets)
  }, [workouts])

  const totalSetsAll = muscleSplit.reduce((n, m) => n + m.sets, 0)

  const stepsSeries = useMemo(() => {
    const byDate = new Map()
    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd')
      byDate.set(d, null)
    }
    for (const s of steps) {
      if (byDate.has(s.date)) byDate.set(s.date, s.steps ?? null)
    }
    return Array.from(byDate, ([date, value]) => ({
      date: format(new Date(date), 'MMM d'),
      steps: value,
    }))
  }, [steps, rangeDays])

  const hasLiveSteps = stepsSeries.some((d) => d.steps != null)
  const avgSteps = useMemo(() => {
    const live = stepsSeries.filter((d) => d.steps != null)
    if (!live.length) return 0
    return Math.round(live.reduce((a, b) => a + b.steps, 0) / live.length)
  }, [stepsSeries])

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-outline font-data-sm uppercase tracking-wider mb-1">
            <span>Archival Performance Log</span>
            <span>·</span>
            <span className="text-secondary">
              {rangeDays === 7 ? 'Week' : rangeDays === 30 ? 'Cycle' : 'Quarter'}
            </span>
          </div>
          <h1 className="font-headline-lg text-on-surface tracking-tight">Training Analytics</h1>
          <p className="font-body-md text-on-surface-variant mt-0.5">
            Volume, session consistency, and muscle-group distribution.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-surface-container-high self-start md:self-auto">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRangeDays(r.key)}
              className={cn(
                'px-3 py-1.5 rounded-lg font-label-md transition-colors',
                rangeDays === r.key
                  ? 'bg-primary-container text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </section>

      {isLoading ? (
        <PageSpinner />
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total Volume"
              value={totals.volume.toLocaleString()}
              suffix={unit}
              icon={<IconFlame className="h-4 w-4 text-outline" />}
              barPct={totals.volume ? 78 : 10}
              barTone="primary"
            />
            <KpiCard
              label="Completed Sessions"
              value={sessionCount}
              suffix="sessions"
              icon={<IconCalendar className="h-4 w-4 text-outline" />}
              barPct={Math.min(100, (sessionCount / (rangeDays / 2)) * 100)}
              barTone="secondary"
            />
            <KpiCard
              label="10k Step Adherence"
              value={`${steps.length ? Math.round((stepsHit / steps.length) * 100) : 0}%`}
              suffix="success"
              icon={<IconFootsteps className="h-4 w-4 text-outline" />}
              barPct={steps.length ? (stepsHit / steps.length) * 100 : 0}
              barTone="secondary-dim"
            />
            <Pending inline label="PR COUNT" className="self-start">
              <KpiCard
                label="Current Streak"
                value={`${streak}d`}
                suffix="in a row"
                icon={<IconTrophy className="h-4 w-4 text-tertiary-500" />}
                barPct={Math.min(100, streak * 7)}
                barTone="tertiary"
              />
            </Pending>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 bg-surface-container-lowest p-5 rounded-xl border border-outline-variant">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
                <div>
                  <h2 className="font-headline-sm text-on-surface">Daily Volume</h2>
                  <p className="font-body-sm text-outline">
                    Weight × reps per day · {unit}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-outline font-label-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-primary-container inline-block" />
                    <span>Tonnage ({unit})</span>
                  </div>
                  <Pending inline label="4-WK ROLLING AVG" />
                </div>
              </div>
              <div className="h-64 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyVolume} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
                    <CartesianGrid vertical={false} stroke="var(--color-surface-container-high)" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: 'var(--color-outline)' }}
                      interval={Math.max(0, Math.floor(rangeDays / 10))}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: 'var(--color-outline)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--color-surface-container)' }}
                      contentStyle={{
                        borderRadius: 8,
                        border: '1px solid var(--color-outline-variant)',
                        background: 'var(--color-surface-container-lowest)',
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="volume"
                      fill="var(--color-primary-container)"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface-container-lowest p-5 rounded-xl border border-outline-variant">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h2 className="font-headline-sm text-on-surface">Muscle Distribution</h2>
                  <p className="font-body-sm text-outline">
                    Working sets by muscle group
                  </p>
                </div>
                <span className="font-data-md text-on-surface bg-surface-container px-2 py-0.5 rounded">
                  {totalSetsAll} sets
                </span>
              </div>

              <div className="w-full h-3 rounded-full flex overflow-hidden mt-3 bg-surface-container">
                {muscleSplit.map((m) =>
                  m.pct > 0 ? (
                    <div
                      key={m.key}
                      style={{ width: `${m.pct}%`, background: m.accent }}
                      title={`${m.label}: ${m.pct}%`}
                    />
                  ) : null,
                )}
              </div>

              <div className="flex flex-col gap-2.5 mt-5">
                {muscleSplit.map((m) => (
                  <div key={m.key} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: m.accent }}
                      />
                      <span className="font-label-md text-on-surface">{m.label}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-data-sm text-outline">{m.sets} sets</span>
                      <span className="font-data-sm font-semibold text-on-surface w-8 text-right">
                        {m.pct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant">
            <div className="flex items-center justify-between pb-3">
              <div>
                <h2 className="font-headline-sm text-on-surface">Daily Steps</h2>
                <p className="font-body-sm text-outline">
                  {hasLiveSteps
                    ? `Avg ${avgSteps.toLocaleString()} · ${stepsHit} of ${steps.length} days hit 10k`
                    : `${stepsHit} of last ${steps.length || rangeDays} days hit 10k`}
                </p>
              </div>
              {hasLiveSteps ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed-variant font-data-sm">
                  <IconArrowUp className="h-3 w-3" />
                  Tracked
                </span>
              ) : null}
            </div>
            {hasLiveSteps ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stepsSeries} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
                    <defs>
                      <linearGradient id="stepsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-secondary)" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="var(--color-secondary)" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--color-surface-container-high)" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: 'var(--color-outline)' }}
                      interval={Math.max(0, Math.floor(rangeDays / 10))}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: 'var(--color-outline)' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                    />
                    <Tooltip
                      cursor={{ stroke: 'var(--color-outline-variant)' }}
                      contentStyle={{
                        borderRadius: 8,
                        border: '1px solid var(--color-outline-variant)',
                        background: 'var(--color-surface-container-lowest)',
                        fontSize: 12,
                      }}
                      formatter={(value) => [value?.toLocaleString() ?? '—', 'Steps']}
                    />
                    <ReferenceLine
                      y={10000}
                      stroke="var(--color-secondary)"
                      strokeDasharray="3 3"
                      label={{
                        value: '10k',
                        position: 'right',
                        fill: 'var(--color-outline)',
                        fontSize: 10,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="steps"
                      stroke="var(--color-secondary)"
                      strokeWidth={2}
                      fill="url(#stepsFill)"
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <>
                <div className="h-3 rounded-full overflow-hidden bg-surface-container">
                  <div
                    className="h-full bg-secondary transition-all"
                    style={{
                      width: `${steps.length ? (stepsHit / steps.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <div className="mt-2 font-label-sm text-outline">
                  {steps.length
                    ? `${Math.round((stepsHit / steps.length) * 100)}% of tracked days`
                    : 'No step toggles yet'}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  )
}

function KpiCard({ label, value, suffix, icon, barPct = 0, barTone = 'primary' }) {
  const barColor =
    barTone === 'primary'
      ? 'var(--color-primary-container)'
      : barTone === 'secondary'
      ? 'var(--color-secondary)'
      : barTone === 'secondary-dim'
      ? 'var(--color-secondary-fixed-dim)'
      : 'var(--color-tertiary-container)'
  return (
    <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="font-label-md text-outline uppercase tracking-wider">{label}</span>
        {icon}
      </div>
      <div className="mt-4">
        <div className="font-data-lg text-on-surface tracking-tight" style={{ fontSize: 24 }}>
          {value}{' '}
          {suffix ? <span className="font-data-sm text-outline">{suffix}</span> : null}
        </div>
      </div>
      <div className="w-full bg-surface-container h-1 rounded-full mt-4 overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${Math.min(100, Math.max(0, barPct))}%`, background: barColor }}
        />
      </div>
    </div>
  )
}

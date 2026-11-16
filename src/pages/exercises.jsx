import { useMemo, useState } from 'react'
import { format, subDays, differenceInDays } from 'date-fns'
import { useWorkoutsRange } from '@/hooks/use-workouts'
import { useProfile } from '@/hooks/use-profile'
import { MUSCLE_GROUPS } from '@/components/workout/muscle-card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty'
import { PageSpinner } from '@/components/ui/spinner'
import { Pending } from '@/components/ui/pending'
import { IconArrowRight, IconChevronRight, IconDownload, IconList, IconSearch, IconTrophy, IconVerified } from '@/components/icons'
import { cn, displayWeight, formatDate, kgToLb } from '@/lib/utils'

const muscleByKey = Object.fromEntries(MUSCLE_GROUPS.map((m) => [m.key, m]))
const FILTERS = [
  { key: 'all', label: 'All' },
  ...MUSCLE_GROUPS.map((m) => ({ key: m.key, label: m.label })),
]

export default function ExercisesPage() {
  const { data: profile } = useProfile()
  const unit = profile?.unit ?? 'kg'
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)

  const start = format(subDays(new Date(), 365), 'yyyy-MM-dd')
  const end = format(new Date(), 'yyyy-MM-dd')
  const { data: workouts = [], isLoading } = useWorkoutsRange(start, end)

  const summary = useMemo(() => {
    const m = new Map()
    for (const w of workouts) {
      for (const ex of w.exercises) {
        const name = ex.name.trim()
        if (!m.has(name)) {
          m.set(name, {
            name,
            muscle_group: ex.muscle_group,
            lastDate: w.date,
            sessions: 0,
            bestKg: 0,
            bestSet: null,
            history: [],
          })
        }
        const s = m.get(name)
        s.sessions++
        if (w.date > s.lastDate) s.lastDate = w.date
        for (const set of ex.sets) {
          if ((set.weight_kg ?? 0) > s.bestKg) {
            s.bestKg = set.weight_kg ?? 0
            s.bestSet = { weightKg: set.weight_kg, reps: set.reps, date: w.date }
          }
        }
        s.history.push({ date: w.date, sets: ex.sets })
      }
    }
    return Array.from(m.values()).sort((a, b) => (a.lastDate < b.lastDate ? 1 : -1))
  }, [workouts])

  const counts = useMemo(() => {
    const c = { all: summary.length }
    for (const g of MUSCLE_GROUPS) c[g.key] = 0
    for (const s of summary) if (s.muscle_group && c[s.muscle_group] != null) c[s.muscle_group]++
    return c
  }, [summary])

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return summary.filter((s) => {
      if (filter !== 'all' && s.muscle_group !== filter) return false
      if (term && !s.name.toLowerCase().includes(term)) return false
      return true
    })
  }, [summary, q, filter])

  const detail = selected ? summary.find((s) => s.name === selected) : null

  const totalIndexed = summary.length
  const todayIso = format(new Date(), 'yyyy-MM-dd')

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-outline-variant gap-2">
        <div className="flex items-center gap-2 font-data-sm text-outline tracking-wider uppercase">
          <span>Archive Ref: EX-CAT</span>
          <span className="w-1 h-1 rounded-full bg-outline-variant" />
          <span className="text-secondary font-medium">Index Updated: Today</span>
        </div>
        <div className="flex items-center gap-4 font-data-sm text-on-surface-variant">
          <span>
            Indexed: <strong className="text-on-surface font-semibold">{totalIndexed} movements</strong>
          </span>
          <span className="hidden sm:inline-block w-px h-3 bg-outline-variant" />
          <Pending inline label="COMPLIANCE %" />
        </div>
      </div>

      <section className="flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-label-sm text-primary-container tracking-widest uppercase font-semibold">
                Directory &amp; Telemetry
              </span>
              <span className="text-outline font-data-sm">· Section 04</span>
            </div>
            <h1 className="font-headline-lg text-on-surface tracking-tight">
              Exercise Library &amp; PRs
            </h1>
            <p className="font-body-md text-on-surface-variant max-w-2xl">
              Track personal records, progression, and historical sets per movement.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <div className="inline-flex p-0.5 rounded-lg bg-surface-container border border-outline-variant">
              {['kg', 'lb'].map((u) => (
                <button
                  key={u}
                  disabled
                  className={cn(
                    'px-2.5 py-1 rounded font-label-md transition-all',
                    unit === u
                      ? 'bg-surface-container-lowest text-on-surface'
                      : 'text-on-surface-variant',
                  )}
                >
                  {u === 'kg' ? 'Metric (kg)' : 'Imperial (lbs)'}
                </button>
              ))}
            </div>
            <Pending inline label="CSV">
              <button className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-outline-variant text-on-surface font-label-md opacity-50 cursor-not-allowed">
                <IconDownload className="h-4 w-4 text-outline" />
                Export CSV
              </button>
            </Pending>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-outline pointer-events-none" />
            <Input
              placeholder="Filter exercises by name..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9 pr-10"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-surface-container text-outline font-data-sm text-[10px] border border-outline-variant">
              /
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  'px-2.5 py-1 rounded font-label-md whitespace-nowrap transition-colors',
                  filter === f.key
                    ? 'bg-primary-container text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container border border-outline-variant',
                )}
              >
                {f.label} ({counts[f.key] ?? 0})
              </button>
            ))}
          </div>
        </div>
      </section>

      {isLoading ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconList className="h-5 w-5" />}
          title="No exercises yet"
          description="Log one on the Today page to see it here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 flex flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <span className="font-label-sm uppercase tracking-wider text-outline">
                Movement Register
              </span>
              <span className="font-data-sm text-outline">Sort: Recency</span>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
              {filtered.map((s) => {
                const muscle = s.muscle_group ? muscleByKey[s.muscle_group] : null
                const daysAgo = differenceInDays(new Date(), new Date(s.lastDate))
                const isToday = s.lastDate === todayIso
                const isSelected = selected === s.name
                return (
                  <article
                    key={s.name}
                    onClick={() => setSelected(s.name)}
                    className={cn(
                      'group p-3 cursor-pointer transition-colors border-l-4',
                      isSelected
                        ? 'bg-surface-container-low border-l-primary-container'
                        : 'border-l-transparent hover:bg-surface-container-low/60',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {muscle ? (
                            <span
                              className={`px-2 py-0.5 rounded font-label-sm text-[11px] font-medium tracking-wide ${muscle.tag}`}
                            >
                              {muscle.label}
                            </span>
                          ) : null}
                          <span className="font-data-sm text-outline">
                            · {s.sessions} session{s.sessions === 1 ? '' : 's'}
                          </span>
                        </div>
                        <h3
                          className={cn(
                            'font-headline-sm transition-colors truncate',
                            isSelected ? 'text-primary-container' : 'text-on-surface group-hover:text-primary-container',
                          )}
                        >
                          {s.name}
                        </h3>
                      </div>
                      <IconChevronRight
                        className={cn(
                          'h-4 w-4 transition-all',
                          isSelected
                            ? 'text-primary-container'
                            : 'text-outline-variant group-hover:text-primary-container group-hover:translate-x-0.5',
                        )}
                      />
                    </div>
                    <div className="mt-2 pt-1.5 flex items-center justify-between font-data-sm text-on-surface-variant border-t border-outline-variant/60">
                      <div className="flex items-center gap-1">
                        <span className="text-outline">PR:</span>
                        <span className="font-semibold text-on-surface">
                          {s.bestSet
                            ? `${unit === 'kg' ? s.bestKg : kgToLb(s.bestKg)} ${unit} × ${s.bestSet.reps}`
                            : '—'}
                        </span>
                      </div>
                      <div
                        className={cn(
                          'flex items-center gap-1',
                          isToday ? 'text-secondary font-medium' : 'text-outline',
                        )}
                      >
                        {isToday ? <span className="w-1.5 h-1.5 rounded-full bg-secondary" /> : null}
                        <span>
                          {isToday ? 'Last: Today' : `Last: ${daysAgo}d ago`}
                        </span>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
            <div className="p-3 rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest/50 flex items-center justify-between text-on-surface-variant font-label-md">
              <span className="flex items-center gap-1.5">
                <IconArrowRight className="h-4 w-4 text-outline" />
                Define new exercise from the Today page
              </span>
              <kbd className="px-1.5 py-0.5 bg-surface-container border border-outline-variant rounded font-data-sm text-[10px] text-outline">
                N
              </kbd>
            </div>
          </div>

          <div className="lg:col-span-7">
            {!detail ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6">
                <EmptyState
                  icon={<IconList className="h-5 w-5" />}
                  title="Pick an exercise"
                  description="Select one from the register to see its full history and PRs."
                />
              </div>
            ) : (
              <ExerciseDetail detail={detail} unit={unit} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function ExerciseDetail({ detail, unit }) {
  const muscle = detail.muscle_group ? muscleByKey[detail.muscle_group] : null

  const sortedHistory = useMemo(
    () => [...detail.history].sort((a, b) => (a.date < b.date ? 1 : -1)),
    [detail.history],
  )

  const bestPoint = detail.bestSet
  const estimatedOneRm = bestPoint
    ? Math.round(bestPoint.weightKg * (1 + bestPoint.reps / 30) * 10) / 10
    : null

  const chartPoints = useMemo(() => {
    const chronological = [...detail.history].sort((a, b) => (a.date < b.date ? -1 : 1))
    return chronological.map((h) => {
      let best = 0
      for (const s of h.sets) {
        const est = (s.weight_kg ?? 0) * (1 + s.reps / 30)
        if (est > best) best = est
      }
      return { date: h.date, estOneRm: best }
    })
  }, [detail.history])

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-outline-variant gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-headline-md text-on-surface tracking-tight">{detail.name}</h2>
          {muscle ? (
            <span
              className={`px-2 py-0.5 rounded font-label-sm text-[11px] font-medium tracking-wide ${muscle.tag}`}
            >
              {muscle.label}
            </span>
          ) : null}
        </div>
        <Pending inline label="EQUIPMENT" />
      </div>

      {bestPoint ? (
        <div className="mt-4 p-4 rounded-lg bg-surface-container border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
              <IconTrophy className="h-5 w-5 text-secondary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-label-sm uppercase tracking-wider text-outline font-semibold">
                  All-Time Best Set
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed-variant font-data-sm text-[10px]">
                  <IconVerified className="h-3 w-3" />
                  Verified
                </span>
              </div>
              <div className="font-data-lg text-on-surface font-semibold mt-0.5">
                {unit === 'kg' ? bestPoint.weightKg : kgToLb(bestPoint.weightKg)} {unit} ×{' '}
                {bestPoint.reps} reps
              </div>
              <div className="font-data-sm text-on-surface-variant flex items-center gap-2 mt-0.5 flex-wrap">
                <span>
                  Est. 1RM:{' '}
                  <strong className="text-on-surface font-medium">
                    {unit === 'kg' ? estimatedOneRm : kgToLb(estimatedOneRm)} {unit}
                  </strong>
                </span>
                <span className="text-outline-variant">·</span>
                <span className="text-outline">Epley formula</span>
              </div>
            </div>
          </div>
          <div className="sm:text-right shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-outline-variant/60 font-data-sm">
            <span className="text-outline block text-[11px] uppercase tracking-wider">
              Logged
            </span>
            <span className="text-on-surface font-medium">{formatDate(bestPoint.date, 'long')}</span>
          </div>
        </div>
      ) : null}

      <div className="mt-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="font-headline-sm text-on-surface">Est. 1RM Trendline</h4>
            <p className="font-body-sm text-on-surface-variant">
              Progression across logged sessions
            </p>
          </div>
          <Pending inline label="MESOCYCLE" />
        </div>
        <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant">
          <OneRmChart points={chartPoints} unit={unit} />
          <div className="mt-2 pt-2 border-t border-outline-variant/60 flex items-center justify-between font-data-sm text-[11px] text-on-surface-variant">
            <span className="uppercase tracking-wider">
              First log · {chartPoints[0]?.date ?? '—'}
            </span>
            <span className="uppercase tracking-wider">
              Peak · {estimatedOneRm ?? '—'} kg
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="font-headline-sm text-on-surface">Historical Session Log</h4>
            <p className="font-body-sm text-on-surface-variant">
              Working sets per session
            </p>
          </div>
          <span className="font-data-sm text-outline">
            Showing {Math.min(10, sortedHistory.length)} of {sortedHistory.length}
          </span>
        </div>
        <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface-container-lowest">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low font-data-sm text-[11px] text-outline uppercase tracking-wider">
                <th className="py-2.5 px-3 font-medium">Session Date</th>
                <th className="py-2.5 px-3 font-medium">Sets</th>
                <th className="py-2.5 px-3 font-medium">Top Set</th>
                <th className="py-2.5 px-3 font-medium text-right">Total Work</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-data-sm">
              {sortedHistory.slice(0, 10).map((h, idx) => {
                const top = h.sets.reduce(
                  (best, s) => ((s.weight_kg ?? 0) > (best?.weight_kg ?? 0) ? s : best),
                  null,
                )
                const vol = h.sets.reduce((v, s) => v + (s.weight_kg ?? 0) * s.reps, 0)
                const isPr = top && detail.bestSet && top.weight_kg === detail.bestSet.weightKg && h.date === detail.bestSet.date
                return (
                  <tr key={h.date + idx} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-2 px-3 font-medium text-on-surface whitespace-nowrap">
                      {formatDate(h.date)}
                      <span className="block text-[10px] text-outline font-normal">
                        {differenceInDays(new Date(), new Date(h.date)) === 0
                          ? 'Today'
                          : `${differenceInDays(new Date(), new Date(h.date))}d ago`}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-on-surface-variant whitespace-nowrap">
                      {h.sets.length} sets
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {top ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-semibold text-on-surface">
                            {displayWeight(top.weight_kg, unit)} × {top.reps}
                          </span>
                          {isPr ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-secondary-fixed text-on-secondary-fixed-variant font-medium">
                              PR
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-outline">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right text-on-surface whitespace-nowrap">
                      {unit === 'kg' ? Math.round(vol) : Math.round(kgToLb(vol))} {unit}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Pending label="BAR PATH · SAFETY PIN · TECH NOTES" className="mt-6">
        <div className="pt-4 border-t border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-outline font-data-sm text-[11px] px-2 pb-2">
          <div className="flex items-center gap-2">
            <span>Bar path: —</span>
            <span>·</span>
            <span>Safety pins: —</span>
          </div>
          <button className="text-primary-container font-medium flex items-center gap-1 opacity-50 cursor-not-allowed">
            <span>Full telemetry</span>
            <IconArrowRight className="h-3 w-3" />
          </button>
        </div>
      </Pending>
    </div>
  )
}

function OneRmChart({ points, unit }) {
  if (!points.length) {
    return (
      <div className="h-32 flex items-center justify-center text-outline font-body-sm">
        Not enough data to plot yet.
      </div>
    )
  }

  const W = 540
  const H = 120
  const PAD = 6
  const values = points.map((p) => p.estOneRm)
  const minV = Math.min(...values)
  const maxV = Math.max(...values)
  const span = Math.max(1, maxV - minV)
  const xStep = (W - PAD * 2) / Math.max(1, points.length - 1)

  const toPath = (i) => ({
    x: PAD + i * xStep,
    y: H - PAD - ((values[i] - minV) / span) * (H - PAD * 2),
  })

  const path = points
    .map((_, i) => {
      const { x, y } = toPath(i)
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
  const fill = `${path} L ${toPath(points.length - 1).x.toFixed(1)} ${H} L ${toPath(0).x.toFixed(1)} ${H} Z`

  const first = points[0]
  const last = points[points.length - 1]
  const toDisp = (v) => (unit === 'kg' ? Math.round(v) : Math.round(kgToLb(v)))

  return (
    <>
      <div className="flex justify-between text-outline font-data-sm text-[11px] pb-1 border-b border-outline-variant/40 mb-2">
        <span>
          {formatDate(first.date)} ({toDisp(first.estOneRm)} {unit})
        </span>
        <span>
          {formatDate(last.date)} ({toDisp(last.estOneRm)} {unit})
        </span>
      </div>
      <div className="relative w-full h-32">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="curveGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--color-secondary)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="var(--color-secondary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line stroke="var(--color-surface-container-high)" strokeDasharray="3 3" strokeWidth="1" x1="0" x2={W} y1={H / 4} y2={H / 4} />
          <line stroke="var(--color-surface-container-high)" strokeDasharray="3 3" strokeWidth="1" x1="0" x2={W} y1={H / 2} y2={H / 2} />
          <line stroke="var(--color-surface-container-high)" strokeDasharray="3 3" strokeWidth="1" x1="0" x2={W} y1={(H * 3) / 4} y2={(H * 3) / 4} />
          <path d={fill} fill="url(#curveGradient)" />
          <path d={path} fill="none" stroke="var(--color-primary-container)" strokeLinecap="round" strokeWidth="2" />
          {points.map((_, i) => {
            const { x, y } = toPath(i)
            const isLast = i === points.length - 1
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={isLast ? 4 : 3}
                fill={isLast ? 'var(--color-secondary)' : 'var(--color-surface-container-lowest)'}
                stroke="var(--color-primary-container)"
                strokeWidth="2"
              />
            )
          })}
        </svg>
      </div>
    </>
  )
}

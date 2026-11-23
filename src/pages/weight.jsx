import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import { useProfile } from '@/hooks/use-profile'
import {
  useBiometricsForDate,
  useBiometricsRange,
  useUpsertBiometrics,
} from '@/hooks/use-biometrics'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PageSpinner } from '@/components/ui/spinner'
import { useToast } from '@/components/ui/toast'
import { cn, kgToLb, lbToKg, todayISO } from '@/lib/utils'
import { IconCheckCircle } from '@/components/icons'

export default function WeightPage() {
  const { data: profile } = useProfile()
  const unit = profile?.unit ?? 'kg'
  const today = todayISO()

  const week = useMemo(() => weekBounds(today), [today])
  const historyStartISO = useMemo(() => isoDaysAgo(730), [])
  const { data: history = [], isLoading } = useBiometricsRange(historyStartISO, week.endISO)
  const { data: todayBio } = useBiometricsForDate(today)

  const weighIns = useMemo(() => history.filter((r) => r.weight_kg != null), [history])
  const existingThisWeek = useMemo(
    () =>
      weighIns
        .filter((r) => r.date >= week.startISO && r.date <= week.endISO)
        .sort((a, b) => (a.date < b.date ? -1 : 1))[0] ?? null,
    [weighIns, week],
  )
  const hasPriorWeighIn = useMemo(
    () => weighIns.some((r) => r.date < week.startISO),
    [weighIns, week.startISO],
  )

  const upsertFirst = useUpsertBiometrics(today)
  const seededRef = useRef(false)
  useEffect(() => {
    if (
      isLoading ||
      seededRef.current ||
      existingThisWeek ||
      hasPriorWeighIn ||
      profile?.weight_kg == null
    )
      return
    seededRef.current = true
    upsertFirst.mutate({
      weightKg: profile.weight_kg,
      bodyFatPct: todayBio?.body_fat_pct ?? profile?.body_fat_pct ?? null,
      restingHrBpm: todayBio?.resting_hr_bpm ?? null,
      sleepHours: todayBio?.sleep_hours ?? null,
      soreness: todayBio?.soreness ?? null,
      mood: todayBio?.mood ?? null,
    })
  }, [isLoading, existingThisWeek, hasPriorWeighIn, profile, todayBio, upsertFirst])

  return (
    <div className="flex flex-col gap-8">
      <section>
        <div className="flex items-center gap-2 text-outline font-data-sm uppercase tracking-wider mb-1">
          <span>Weekly Body-Weight Log</span>
          <span>·</span>
          <span className="text-secondary">Week of {format(new Date(week.startISO), 'MMM d')}</span>
        </div>
        <h1 className="font-headline-lg text-on-surface tracking-tight">Weight</h1>
        <p className="font-body-md text-on-surface-variant mt-0.5">
          One check-in per week. The entry locks until next Monday once confirmed.
        </p>
      </section>

      {isLoading ? (
        <PageSpinner />
      ) : (
        <WeeklyEntryCard
          unit={unit}
          today={today}
          existing={existingThisWeek}
          todayBio={todayBio}
          nextUnlockISO={week.nextMondayISO}
        />
      )}

      <section>
        <WeightTrendCard weighIns={weighIns} unit={unit} isLoading={isLoading} />
      </section>
    </div>
  )
}

function WeeklyEntryCard({ unit, today, existing, todayBio, nextUnlockISO }) {
  const { success, error: toastError } = useToast()
  const upsert = useUpsertBiometrics(today)
  const [value, setValue] = useState('')

  const locked = !!existing
  const existingDisplay = existing
    ? unit === 'kg'
      ? `${existing.weight_kg} kg`
      : `${kgToLb(existing.weight_kg)} lb`
    : null

  const onConfirm = async (e) => {
    e.preventDefault()
    const parsed = parseFloat(value)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toastError('Enter a valid weight')
      return
    }
    const weightKg = unit === 'kg' ? parsed : lbToKg(parsed)
    try {
      await upsert.mutateAsync({
        weightKg,
        bodyFatPct: todayBio?.body_fat_pct ?? null,
        restingHrBpm: todayBio?.resting_hr_bpm ?? null,
        sleepHours: todayBio?.sleep_hours ?? null,
        soreness: todayBio?.soreness ?? null,
        mood: todayBio?.mood ?? null,
      })
      success('Weight logged for the week')
      setValue('')
    } catch (err) {
      toastError('Could not save', err.message)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-1">
        <CardTitle>This Week's Check-in</CardTitle>
        <CardDescription>
          {locked
            ? `Locked. Next entry unlocks ${format(new Date(nextUnlockISO), 'EEEE, MMM d')}.`
            : `Enter your current weight in ${unit}. You can log once between Monday and Sunday.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {locked ? (
          <div className="flex items-center justify-between gap-4 rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3">
            <div className="flex items-center gap-2">
              <IconCheckCircle className="h-5 w-5 text-secondary" />
              <div>
                <div className="font-headline-sm text-on-surface">{existingDisplay}</div>
                <div className="font-label-sm text-outline">
                  Logged {format(new Date(existing.date), 'EEE, MMM d')}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-label-sm text-outline uppercase tracking-wider">Unlocks</div>
              <div className="font-data-sm text-on-surface-variant">
                {format(new Date(nextUnlockISO), 'EEE, MMM d')}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={onConfirm} className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <label className="block font-label-sm text-outline mb-1 uppercase tracking-wider">
                Current weight ({unit})
              </label>
              <Input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                autoFocus
                placeholder={unit === 'kg' ? 'e.g. 72.4' : 'e.g. 159.6'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </div>
            <Button type="submit" loading={upsert.isPending} disabled={!value.trim()}>
              Confirm for this week
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

const TREND_RANGES = [
  { key: 12, label: '12W' },
  { key: 26, label: '6M' },
  { key: 52, label: '1Y' },
  { key: 0, label: 'All' },
]

function WeightTrendCard({ weighIns, unit, isLoading }) {
  const [rangeWeeks, setRangeWeeks] = useState(12)

  // One point per week (Mon–Sun), using the earliest entry of each week —
  // same rule the check-in card uses to decide the week is locked.
  const allPoints = useMemo(() => {
    const byWeek = new Map()
    const sorted = [...weighIns].sort((a, b) => (a.date < b.date ? -1 : 1))
    for (const r of sorted) {
      const wk = weekBounds(r.date).startISO
      if (!byWeek.has(wk)) byWeek.set(wk, r)
    }
    return [...byWeek.entries()].map(([weekStart, r]) => {
      const kg = Number(r.weight_kg)
      return {
        weekStart,
        date: r.date,
        label: format(new Date(weekStart), 'MMM d'),
        weight: unit === 'kg' ? round1(kg) : round1(kgToLb(kg)),
      }
    })
  }, [weighIns, unit])

  const points = useMemo(() => {
    if (!rangeWeeks) return allPoints
    const cutoff = weekBounds(isoDaysAgo((rangeWeeks - 1) * 7)).startISO
    return allPoints.filter((p) => p.weekStart >= cutoff)
  }, [allPoints, rangeWeeks])

  const stats = useMemo(() => {
    if (points.length === 0) return null
    const first = points[0]
    const last = points[points.length - 1]
    const change = round1(last.weight - first.weight)
    const weeksSpan =
      (new Date(last.weekStart) - new Date(first.weekStart)) / (7 * 86_400_000)
    const perWeek = weeksSpan > 0 ? round1(change / weeksSpan) : null
    const weights = points.map((p) => p.weight)
    return {
      latest: last.weight,
      change,
      perWeek,
      min: Math.min(...weights),
      max: Math.max(...weights),
    }
  }, [points])

  const yDomain = useMemo(() => {
    if (!stats) return ['auto', 'auto']
    const pad = Math.max(1, (stats.max - stats.min) * 0.15)
    return [Math.floor(stats.min - pad), Math.ceil(stats.max + pad)]
  }, [stats])

  const signed = (v) => (v > 0 ? `+${v}` : `${v}`)

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>Trend</CardTitle>
          <CardDescription>Weekly check-ins over time.</CardDescription>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-surface-container-high self-start">
          {TREND_RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRangeWeeks(r.key)}
              className={cn(
                'px-3 py-1 rounded-lg font-label-md transition-colors',
                rangeWeeks === r.key
                  ? 'bg-primary-container text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {stats && (
          <div className="grid grid-cols-3 gap-3">
            <TrendStat label="Latest" value={`${stats.latest} ${unit}`} />
            <TrendStat
              label="Change"
              value={points.length > 1 ? `${signed(stats.change)} ${unit}` : '—'}
            />
            <TrendStat
              label="Per week"
              value={stats.perWeek != null ? `${signed(stats.perWeek)} ${unit}` : '—'}
            />
          </div>
        )}

        <div className="h-56">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-outline font-label-sm">
              Loading…
            </div>
          ) : points.length < 2 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-1 rounded-lg border border-dashed border-outline-variant">
              <span className="font-label-md text-on-surface-variant">
                {points.length === 0 ? 'No check-ins yet' : 'One check-in so far'}
              </span>
              <span className="font-label-sm text-outline">
                The trend line appears after your second weekly check-in.
              </span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke="var(--color-surface-container-high)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: 'var(--color-outline)' }}
                  interval="preserveStartEnd"
                  minTickGap={16}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={yDomain}
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: 'var(--color-outline)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ stroke: 'var(--color-outline-variant)' }}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--color-outline-variant)',
                    background: 'var(--color-surface-container-lowest)',
                    fontSize: 12,
                  }}
                  labelFormatter={(_, payload) => {
                    const d = payload?.[0]?.payload?.date
                    return d ? format(new Date(d), 'EEE, MMM d, yyyy') : ''
                  }}
                  formatter={(value) => [`${value} ${unit}`, 'Weight']}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="var(--color-secondary)"
                  strokeWidth={2}
                  dot={{ r: 3, fill: 'var(--color-secondary)', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function TrendStat({ label, value }) {
  return (
    <div className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2">
      <div className="font-label-sm text-outline uppercase tracking-wider">{label}</div>
      <div className="font-data-sm text-on-surface mt-0.5">{value}</div>
    </div>
  )
}

function round1(n) {
  return Math.round(n * 10) / 10
}

function isoDaysAgo(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  const tz = d.getTimezoneOffset() * 60_000
  return new Date(d.getTime() - tz).toISOString().slice(0, 10)
}

function weekBounds(iso) {
  const d = new Date(iso)
  const day = d.getDay()
  const offsetToMonday = (day + 6) % 7
  const monday = new Date(d)
  monday.setDate(d.getDate() - offsetToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const nextMonday = new Date(monday)
  nextMonday.setDate(monday.getDate() + 7)
  const toISO = (x) => {
    const tz = x.getTimezoneOffset() * 60_000
    return new Date(x.getTime() - tz).toISOString().slice(0, 10)
  }
  return {
    startISO: toISO(monday),
    endISO: toISO(sunday),
    nextMondayISO: toISO(nextMonday),
  }
}

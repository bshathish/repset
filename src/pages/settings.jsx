import { useState } from 'react'
import { useProfile, useUpdateProfile } from '@/hooks/use-profile'
import { useAuth } from '@/providers/auth-provider'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { PageSpinner } from '@/components/ui/spinner'
import { BodyCompositionCard } from '@/components/settings/body-composition-card'
import { IconDownload, IconLogOut, IconVerified } from '@/components/icons'
import { useToast } from '@/components/ui/toast'
import { cn, kgToLb, todayISO } from '@/lib/utils'

function csvEscape(v) {
  if (v == null) return ''
  const s = String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv(rows, headers) {
  const head = headers.join(',')
  const body = rows.map((r) => headers.map((h) => csvEscape(r[h])).join(',')).join('\n')
  return `${head}\n${body}\n`
}

async function fetchTrainingLog(userId) {
  const { data: workouts, error: wErr } = await supabase
    .from('workouts')
    .select('id, date, notes')
    .eq('user_id', userId)
    .order('date', { ascending: true })
  if (wErr) throw wErr
  if (!workouts?.length) return []

  const wIds = workouts.map((w) => w.id)
  const { data: exercises, error: eErr } = await supabase
    .from('exercises')
    .select('id, workout_id, name, muscle_group, position')
    .in('workout_id', wIds)
    .order('position', { ascending: true })
  if (eErr) throw eErr

  const exIds = (exercises ?? []).map((e) => e.id)
  let sets = []
  if (exIds.length) {
    const { data: s, error: sErr } = await supabase
      .from('sets')
      .select('id, exercise_id, reps, weight_kg, position, created_at')
      .in('exercise_id', exIds)
      .order('position', { ascending: true })
    if (sErr) throw sErr
    sets = s ?? []
  }

  const exById = new Map(exercises.map((e) => [e.id, e]))
  const wById = new Map(workouts.map((w) => [w.id, w]))

  const rows = []
  for (const s of sets) {
    const ex = exById.get(s.exercise_id)
    if (!ex) continue
    const w = wById.get(ex.workout_id)
    if (!w) continue
    rows.push({
      date: w.date,
      workout_notes: w.notes,
      exercise_position: ex.position + 1,
      exercise_name: ex.name,
      muscle_group: ex.muscle_group,
      set_position: s.position + 1,
      reps: s.reps,
      weight_kg: s.weight_kg,
      weight_lb: s.weight_kg == null ? '' : kgToLb(s.weight_kg),
      set_created_at: s.created_at,
    })
  }
  return rows
}

export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const { data: profile, isLoading } = useProfile()
  const update = useUpdateProfile()
  const { success, error: toastError } = useToast()
  const [exporting, setExporting] = useState(false)

  if (isLoading || !profile) return <PageSpinner />

  const setUnit = (unit) => {
    if (profile.unit === unit) return
    update.mutate(
      { unit },
      {
        onSuccess: () => success('Preference saved', `Weights will show in ${unit}.`),
      },
    )
  }

  const handleExportCsv = async () => {
    if (exporting) return
    setExporting(true)
    try {
      const rows = await fetchTrainingLog(user.id)
      if (!rows.length) {
        toastError('Nothing to export', 'Log at least one set before exporting.')
        return
      }
      const csv = toCsv(rows, [
        'date',
        'workout_notes',
        'exercise_position',
        'exercise_name',
        'muscle_group',
        'set_position',
        'reps',
        'weight_kg',
        'weight_lb',
        'set_created_at',
      ])
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `repset-training-log-${todayISO()}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 0)
      success('Export ready', `${rows.length} set${rows.length === 1 ? '' : 's'} downloaded.`)
    } catch (err) {
      toastError('Export failed', err?.message ?? 'Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <section className="pb-5 border-b border-outline-variant">
        <div className="flex items-center gap-2 text-outline font-data-sm uppercase tracking-wider mb-1">
          <span>Profile &amp; Preferences</span>
          <span>·</span>
          <span className="text-secondary">Section 05</span>
        </div>
        <h1 className="font-headline-lg text-on-surface tracking-tight">Profile</h1>
        <p className="font-body-md text-on-surface-variant mt-0.5">
          Manage your account, display preferences, and session.
        </p>
      </section>

      <BodyCompositionCard />

      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-outline-variant/70">
          <div className="flex items-center gap-2">
            <span className="font-label-sm uppercase tracking-wider text-outline font-semibold">
              Account
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed-variant font-data-sm text-[10px]">
              <IconVerified className="h-3 w-3" />
              Verified
            </span>
          </div>
          <span className="font-data-sm text-outline">Signed via Google</span>
        </div>
        <div className="flex items-center gap-4">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt=""
              className="h-14 w-14 rounded-lg object-cover border border-outline-variant"
            />
          ) : (
            <div className="h-14 w-14 rounded-lg bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed-variant font-semibold border border-outline-variant">
              {(profile.full_name ?? user?.email ?? '?').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-headline-sm text-on-surface">
              {profile.full_name ?? 'Unnamed athlete'}
            </div>
            <div className="font-data-sm text-outline">{user?.email}</div>
          </div>
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
        <div className="pb-3 mb-4 border-b border-outline-variant/70">
          <span className="font-label-sm uppercase tracking-wider text-outline font-semibold">
            Display
          </span>
          <h2 className="font-headline-sm text-on-surface mt-1">Units</h2>
          <p className="font-body-sm text-on-surface-variant mt-0.5">
            Weights are stored in kg; this toggle controls how they're displayed.
          </p>
        </div>
        <div className="inline-flex p-0.5 rounded-lg bg-surface-container border border-outline-variant">
          {['kg', 'lb'].map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={cn(
                'px-4 h-8 rounded font-label-md transition-colors',
                profile.unit === u
                  ? 'bg-surface-container-lowest text-on-surface'
                  : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              {u === 'kg' ? 'Metric (kg)' : 'Imperial (lbs)'}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
        <div className="pb-3 mb-4 border-b border-outline-variant/70">
          <span className="font-label-sm uppercase tracking-wider text-outline font-semibold">
            Data
          </span>
          <h2 className="font-headline-sm text-on-surface mt-1">Export</h2>
        </div>
        <p className="font-body-sm text-on-surface-variant mb-3">
          Download your training log as CSV for backup or external analysis.
        </p>
        <Button variant="outline" onClick={handleExportCsv} disabled={exporting}>
          <IconDownload className="h-4 w-4" />
          {exporting ? 'Preparing…' : 'Export as CSV'}
        </Button>
      </section>

      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
        <div className="pb-3 mb-4 border-b border-outline-variant/70">
          <span className="font-label-sm uppercase tracking-wider text-outline font-semibold">
            Session
          </span>
          <h2 className="font-headline-sm text-on-surface mt-1">Sign out</h2>
          <p className="font-body-sm text-on-surface-variant mt-0.5">
            Ends this browser's session. Your logs stay saved to your account.
          </p>
        </div>
        <Button variant="danger" onClick={signOut}>
          <IconLogOut className="h-4 w-4" />
          Sign out
        </Button>
      </section>

      <footer className="pt-4 border-t border-outline-variant flex items-center justify-end text-outline font-data-sm">
        <span>v1.0</span>
      </footer>
    </div>
  )
}

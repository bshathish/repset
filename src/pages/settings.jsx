import { useProfile, useUpdateProfile } from '@/hooks/use-profile'
import { useAuth } from '@/providers/auth-provider'
import { Button } from '@/components/ui/button'
import { PageSpinner } from '@/components/ui/spinner'
import { Pending } from '@/components/ui/pending'
import { BodyCompositionCard } from '@/components/settings/body-composition-card'
import { IconDownload, IconLogOut, IconVerified } from '@/components/icons'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'

export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const { data: profile, isLoading } = useProfile()
  const update = useUpdateProfile()
  const { success } = useToast()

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

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <section className="pb-5 border-b border-outline-variant">
        <div className="flex items-center gap-2 text-outline font-data-sm uppercase tracking-wider mb-1">
          <span>Preferences &amp; Account</span>
          <span>·</span>
          <span className="text-secondary">Section 05</span>
        </div>
        <h1 className="font-headline-lg text-on-surface tracking-tight">Settings</h1>
        <p className="font-body-md text-on-surface-variant mt-0.5">
          Manage your profile, display preferences, and session.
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
        <div className="pb-3 mb-4 border-b border-outline-variant/70 flex items-center justify-between">
          <div>
            <span className="font-label-sm uppercase tracking-wider text-outline font-semibold">
              Data
            </span>
            <h2 className="font-headline-sm text-on-surface mt-1">Export</h2>
          </div>
          <Pending inline />
        </div>
        <p className="font-body-sm text-on-surface-variant mb-3">
          Download your training log as CSV for backup or external analysis.
        </p>
        <Button variant="outline" disabled className="opacity-60">
          <IconDownload className="h-4 w-4" />
          Export as CSV
        </Button>
      </section>

      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
        <div className="pb-3 mb-4 border-b border-outline-variant/70">
          <span className="font-label-sm uppercase tracking-wider text-outline font-semibold">
            Session
          </span>
          <h2 className="font-headline-sm text-on-surface mt-1">Sign out</h2>
          <p className="font-body-sm text-on-surface-variant mt-0.5">
            Ends this browser's session. Your logs stay safe in Supabase.
          </p>
        </div>
        <Button variant="danger" onClick={signOut}>
          <IconLogOut className="h-4 w-4" />
          Sign out
        </Button>
      </section>

      <footer className="pt-4 border-t border-outline-variant flex items-center justify-between text-outline font-data-sm">
        <span className="uppercase tracking-wider">Local Precision · Zero Latency</span>
        <span>v1.0</span>
      </footer>
    </div>
  )
}

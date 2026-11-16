import { Suspense } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { cn, todayISO } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import { useProfile } from '@/hooks/use-profile'
import { useStepsForDate } from '@/hooks/use-steps'
import { Pending } from '@/components/ui/pending'
import { PageSpinner } from '@/components/ui/spinner'
import { ErrorBoundary } from '@/components/ui/error-boundary'
import { OnboardingDialog } from '@/components/onboarding/onboarding-dialog'
import { IconCheckCircle, IconChevronDown, IconFootsteps } from '@/components/icons'

const nav = [
  { to: '/', label: 'Today', end: true },
  { to: '/history', label: 'History' },
  { to: '/stats', label: 'Stats' },
  { to: '/energy', label: 'Energy' },
  { to: '/exercises', label: 'Exercises' },
  { to: '/settings', label: 'Settings' },
]

export function AppShell() {
  const { user } = useAuth()
  const { data: profile } = useProfile()
  const location = useLocation()
  const today = todayISO()
  const { data: stepsToday } = useStepsForDate(today)

  const initials = (profile?.full_name ?? user?.email ?? '?')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const hit = stepsToday?.hit_10k ?? false

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body-md flex flex-col">
      <header className="sticky top-0 z-30 w-full bg-surface/95 backdrop-blur-md border-b border-outline-variant">
        <div className="h-14 max-w-[1120px] mx-auto px-4 md:px-8 flex items-center justify-between gap-3">
          <NavLink to="/" className="flex items-center gap-2 shrink-0">
            <div className="h-7 w-7 rounded bg-primary-container text-on-primary flex items-center justify-center text-[11px] font-bold tracking-wider">
              RS
            </div>
            <span className="font-headline-sm tracking-tight">RepSets</span>
            <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-surface-container font-data-sm text-outline border border-outline-variant text-[10px]">
              v1.0
            </span>
          </NavLink>

          <nav className="hidden md:flex items-center gap-1">
            {nav.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'px-3 py-1.5 rounded-lg font-label-md transition-colors',
                    isActive
                      ? 'bg-primary-fixed text-on-primary-fixed font-medium'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <StepsPill hit={hit} />
            <Pending inline label="⌘K">
              <div className="hidden lg:flex items-center gap-0.5 px-1.5 py-1 rounded bg-surface-container border border-outline-variant text-outline font-data-sm opacity-60">
                <span className="text-[11px]">⌘</span>
                <span>K</span>
              </div>
            </Pending>
            <div className="flex items-center gap-1 cursor-pointer">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt=""
                  className="w-8 h-8 rounded-full object-cover border border-outline-variant"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-semibold flex items-center justify-center border border-outline-variant">
                  {initials}
                </div>
              )}
              <IconChevronDown className="h-4 w-4 text-outline hidden sm:block" />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">
        <div className="max-w-[1120px] mx-auto px-4 md:px-8 py-6 md:py-10">
          <div key={location.pathname} className="fade-in">
            <ErrorBoundary key={location.pathname}>
              <Suspense fallback={<PageSpinner />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-outline-variant">
        <div className="grid grid-cols-6">
          {nav.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center justify-center py-2.5 font-label-sm transition-colors',
                  isActive
                    ? 'text-primary-container font-semibold'
                    : 'text-outline',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-b-full bg-primary-container" />
                  ) : null}
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <footer className="hidden md:block w-full border-t border-outline-variant bg-surface-container-low">
        <div className="max-w-[1120px] mx-auto px-8 py-4 flex items-center justify-between text-outline font-label-sm">
          <span>RepSets Archival Training Log</span>
          <span>Local Precision · Zero Latency</span>
        </div>
      </footer>

      <OnboardingDialog />
    </div>
  )
}

function StepsPill({ hit }) {
  return (
    <div
      className={cn(
        'hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded border',
        hit
          ? 'bg-secondary-fixed text-on-secondary-fixed border-outline-variant'
          : 'bg-surface-container text-outline border-outline-variant',
      )}
    >
      {hit ? (
        <IconCheckCircle className="h-3.5 w-3.5 text-on-secondary-fixed-variant" />
      ) : (
        <IconFootsteps className="h-3.5 w-3.5" />
      )}
      <span className="font-data-sm tracking-tight">{hit ? '10k hit' : '10k'}</span>
    </div>
  )
}

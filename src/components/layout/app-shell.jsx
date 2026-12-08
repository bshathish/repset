import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { cn, todayISO } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import { useProfile } from '@/hooks/use-profile'
import { useStepsForDate } from '@/hooks/use-steps'
import { Pending } from '@/components/ui/pending'
import { PageSpinner } from '@/components/ui/spinner'
import { ErrorBoundary } from '@/components/ui/error-boundary'
import { OnboardingDialog } from '@/components/onboarding/onboarding-dialog'
import {
  IconCheckCircle,
  IconChevronDown,
  IconFootsteps,
  IconLogOut,
  IconSettings,
} from '@/components/icons'

const nav = [
  { to: '/', label: 'Today', end: true },
  { to: '/plan', label: 'Plan' },
  { to: '/history', label: 'History' },
  { to: '/stats', label: 'Stats' },
  { to: '/energy', label: 'Energy' },
  { to: '/weight', label: 'Weight' },
  { to: '/exercises', label: 'Exercises' },
]

export function AppShell() {
  const { user, signOut } = useAuth()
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
            <img
              src="/favicon_io/android-chrome-192x192.png"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 rounded"
            />
            <span className="font-headline-sm tracking-tight">RepSets</span>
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
            <ProfileMenu
              profile={profile}
              initials={initials}
              onSignOut={signOut}
            />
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
        <div className="grid grid-cols-7">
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
        <div className="max-w-[1120px] mx-auto px-8 py-4 flex items-center text-outline font-label-sm">
          <span>RepSets Archival Training Log</span>
        </div>
      </footer>

      <OnboardingDialog />
    </div>
  )
}

function ProfileMenu({ profile, initials, onSignOut }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const go = (to) => {
    setOpen(false)
    navigate(to)
  }

  const handleSignOut = () => {
    setOpen(false)
    onSignOut()
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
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
        <IconChevronDown
          className={cn(
            'h-4 w-4 text-outline hidden sm:block transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-44 rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg py-1 z-40"
        >
          <button
            role="menuitem"
            onClick={() => go('/settings')}
            className="w-full flex items-center gap-2 px-3 py-2 font-label-md text-on-surface hover:bg-surface-container-high text-left"
          >
            <IconSettings className="h-4 w-4 text-on-surface-variant" />
            Profile
          </button>
          <button
            role="menuitem"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 font-label-md text-error hover:bg-surface-container-high text-left"
          >
            <IconLogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      ) : null}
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

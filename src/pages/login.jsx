import { motion } from 'framer-motion'
import { IconArrowRight, IconCheckCircle, IconDownload, IconEdit, IconGoogle, IconVerified } from '@/components/icons'
import { Pending } from '@/components/ui/pending'
import { useAuth } from '@/providers/auth-provider'
import { hasSupabaseConfig } from '@/lib/supabase'

export default function LoginPage() {
  const { signInWithGoogle } = useAuth()

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <header className="w-full border-b border-outline-variant bg-surface/95 backdrop-blur-md">
        <div className="h-14 max-w-[1120px] mx-auto px-4 md:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded bg-primary-container text-on-primary flex items-center justify-center text-[11px] font-bold tracking-wider">
              RS
            </div>
            <span className="font-headline-sm tracking-tight">RepSets</span>
            <span className="px-1.5 py-0.5 rounded bg-surface-container font-data-sm text-outline border border-outline-variant text-[10px]">
              v1.0
            </span>
          </div>
          <div className="font-label-sm text-outline hidden sm:block">Local Precision · Zero Latency</div>
        </div>
      </header>

      <main className="flex-1 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-40">
          <div
            className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, color-mix(in oklab, var(--color-secondary-fixed) 60%, transparent), color-mix(in oklab, var(--color-primary-fixed) 40%, transparent) 50%, transparent 75%)',
            }}
          />
          <div
            className="absolute bottom-10 right-10 w-[420px] h-[420px] rounded-full blur-2xl opacity-60"
            style={{ background: 'var(--color-surface-container-high)' }}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="relative max-w-[1120px] mx-auto px-4 md:px-8 py-10 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
        >
          <section className="lg:col-span-6 flex flex-col items-start">
            <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-surface-container-low mb-5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-secondary" />
              <span className="font-data-sm text-on-surface-variant">
                Archival Ledger · Release 1.0
              </span>
            </div>
            <h1 className="font-headline-lg text-on-surface tracking-tight mb-3 max-w-lg">
              A quiet, precise log for your strength &amp; movement.
            </h1>
            <p className="font-body-lg text-on-surface-variant mb-8 max-w-md">
              Fast, distraction-free logging of sets, personal records, and daily volume.
              Built like bespoke stationery, not a loud gym app.
            </p>

            <div className="w-full max-w-md bg-surface-container-lowest rounded-xl p-5 border border-outline-variant">
              {!hasSupabaseConfig ? (
                <div className="mb-3 rounded border border-[color:var(--color-tertiary-200)] bg-tertiary-50 p-3 font-body-sm text-tertiary-700">
                  Supabase isn't configured. Copy <code>.env.example</code> to <code>.env</code> and
                  fill in <code>VITE_SUPABASE_URL</code> + <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
                </div>
              ) : null}

              <button
                onClick={signInWithGoogle}
                disabled={!hasSupabaseConfig}
                className="group relative w-full h-12 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low transition-colors flex items-center justify-center gap-3 disabled:opacity-50 disabled:pointer-events-none"
              >
                <IconGoogle className="shrink-0" />
                <span className="font-headline-sm text-on-surface font-medium">
                  Continue with Google
                </span>
                <IconArrowRight className="h-4 w-4 text-outline ml-auto group-hover:translate-x-0.5 transition-transform" />
              </button>

              <div className="mt-3 flex items-center justify-between gap-2 text-outline font-label-sm">
                <span className="flex items-center gap-1">
                  <IconVerified className="h-3.5 w-3.5 text-secondary" />
                  Long-lived OAuth via Supabase
                </span>
                <span className="text-on-surface-variant font-data-sm">No passwords</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-y-2 gap-x-6 text-outline font-label-md">
              <Pill icon={<IconEdit className="h-4 w-4 text-primary-container" />}>
                Zero-latency inputs
              </Pill>
              <Pill icon={<IconCheckCircle className="h-4 w-4 text-primary-container" />}>
                Private by default
              </Pill>
              <Pill icon={<IconDownload className="h-4 w-4 text-primary-container" />}>
                Export anytime
              </Pill>
            </div>
          </section>

          <section className="lg:col-span-6 flex flex-col items-center justify-center">
            <PreviewCard />
          </section>
        </motion.div>
      </main>

      <footer className="w-full border-t border-outline-variant bg-surface-container-low">
        <div className="max-w-[1120px] mx-auto px-4 md:px-8 py-4 flex items-center justify-between text-outline font-label-sm">
          <span>RepSets Archival Training Log</span>
          <span>Local Precision · Zero Latency</span>
        </div>
      </footer>
    </div>
  )
}

function Pill({ icon, children }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <span>{children}</span>
    </div>
  )
}

function PreviewCard() {
  return (
    <Pending label="LOGIN PREVIEW · ILLUSTRATIVE ONLY" className="w-full max-w-lg">
      <div className="w-full bg-surface-container-lowest rounded-xl p-5 border border-outline-variant">
        <div className="flex items-center justify-between pb-3 mb-3 bg-surface-container-low rounded-lg p-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
            <div>
              <span className="font-data-md text-on-surface font-semibold block">
                Thursday Session · Upper Push
              </span>
              <span className="font-label-sm text-outline">Thursday · Olympic Barbell</span>
            </div>
          </div>
          <div className="text-right">
            <span className="font-data-lg text-on-surface">
              14,820 <span className="font-label-sm text-outline">kg</span>
            </span>
            <span className="block font-label-sm text-secondary font-medium">Vol +4.2%</span>
          </div>
        </div>

      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className="px-1.5 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm">
            Chest
          </span>
          <span className="font-headline-sm text-on-surface">Barbell Bench Press</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="grid grid-cols-12 gap-2 text-outline font-label-sm px-2 py-1 bg-surface-container-low rounded">
          <div className="col-span-2">SET</div>
          <div className="col-span-3 text-right">PREV</div>
          <div className="col-span-3 text-right">LOAD</div>
          <div className="col-span-2 text-right">REPS</div>
          <div className="col-span-2 text-center">OK</div>
        </div>
        <PreviewRow set="01" prev="85.0 × 8" load="87.5" reps="8" />
        <PreviewRow set="02" prev="90.0 × 6" load="92.5" reps="6" />
        <PreviewRow set="03" prev="92.5 × 4" load="95.0" reps="5" pr />
      </div>

        <div className="mt-3 pt-3 bg-surface-container-low rounded-lg p-3 grid grid-cols-3 gap-2">
          <Stat label="Daily steps" value="10,240" tone="primary" />
          <Stat label="Sets" value="12" />
          <Stat label="Tonnage" value="14.8k" tone="secondary" />
        </div>
      </div>
    </Pending>
  )
}

function PreviewRow({ set, prev, load, reps, pr }) {
  return (
    <div
      className={
        'grid grid-cols-12 gap-2 items-center px-2 py-2 rounded ' +
        (pr ? 'bg-[color:var(--color-secondary-fixed)]/40' : 'bg-surface-container')
      }
    >
      <div className={'col-span-2 font-data-sm ' + (pr ? 'text-secondary font-semibold' : 'text-outline')}>
        {set}
        {pr ? (
          <span className="ml-1 px-1 rounded bg-secondary text-on-secondary font-label-sm text-[9px]">PR</span>
        ) : null}
      </div>
      <div className="col-span-3 text-right font-data-sm text-outline">{prev}</div>
      <div className={'col-span-3 text-right font-data-md ' + (pr ? 'text-secondary font-semibold' : 'text-on-surface font-medium')}>
        {load}
      </div>
      <div className={'col-span-2 text-right font-data-md ' + (pr ? 'text-secondary font-semibold' : 'text-on-surface font-medium')}>
        {reps}
      </div>
      <div className="col-span-2 flex justify-center">
        <span
          className={
            'w-6 h-6 rounded flex items-center justify-center font-data-sm ' +
            (pr
              ? 'bg-secondary text-on-secondary'
              : 'bg-secondary-fixed text-on-secondary-fixed-variant')
          }
        >
          ✓
        </span>
      </div>
    </div>
  )
}

function Stat({ label, value, tone }) {
  const toneClass =
    tone === 'primary'
      ? 'text-primary-container'
      : tone === 'secondary'
      ? 'text-secondary'
      : 'text-on-surface'
  return (
    <div className="flex flex-col">
      <span className="font-label-sm text-outline uppercase tracking-wider">{label}</span>
      <span className={`font-data-md font-semibold ${toneClass}`}>{value}</span>
    </div>
  )
}

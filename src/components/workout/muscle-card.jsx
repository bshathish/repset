import { motion } from 'framer-motion'
import { formatDate, kgToLb } from '@/lib/utils'
import { IconArrowRight } from '@/components/icons'

/** Muscle group definitions — tag styling uses soft bg + darker text per Linen & Iron spec. */
export const MUSCLE_GROUPS = [
  {
    key: 'chest',
    label: 'Chest',
    tag: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
    accent: 'var(--color-tertiary-500)',
    monogram: 'CH',
  },
  {
    key: 'shoulder',
    label: 'Shoulders',
    tag: 'bg-[color:var(--color-surface-container-highest)] text-on-surface-variant',
    accent: 'var(--color-warm)',
    monogram: 'SH',
  },
  {
    key: 'triceps',
    label: 'Triceps',
    tag: 'bg-[color:var(--color-blush)]/40 text-on-surface-variant',
    accent: 'var(--color-blush)',
    monogram: 'TR',
  },
  {
    key: 'back',
    label: 'Back',
    tag: 'bg-primary-fixed text-on-primary-fixed-variant',
    accent: 'var(--color-primary-container)',
    monogram: 'BK',
  },
  {
    key: 'biceps',
    label: 'Biceps',
    tag: 'bg-secondary-container text-on-secondary-container',
    accent: 'var(--color-secondary-fixed-dim)',
    monogram: 'BI',
  },
  {
    key: 'leg',
    label: 'Legs',
    tag: 'bg-secondary-fixed text-on-secondary-fixed-variant',
    accent: 'var(--color-secondary)',
    monogram: 'LG',
  },
]

function displayWeight(kg, unit) {
  if (kg == null) return null
  return unit === 'kg' ? kg : kgToLb(kg)
}

export function MuscleCard({ muscle, exercises, lastSession, unit = 'kg', onClick }) {
  const loggedToday = exercises.length > 0
  const showingToday = !lastSession && loggedToday
  const displaySession = lastSession ?? (showingToday ? { exercises } : null)

  return (
    <motion.button
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className="group relative text-left w-full rounded-xl border border-outline-variant bg-surface-container-lowest hover:border-[color:var(--color-border-strong)] transition-colors overflow-hidden"
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded font-data-sm font-bold text-[11px] tracking-wider ${muscle.tag}`}
            >
              {muscle.monogram}
            </span>
            <div>
              <div className="font-headline-sm text-on-surface leading-tight">
                {muscle.label}
              </div>
              <div className="font-label-sm text-outline uppercase tracking-wider mt-0.5">
                {lastSession
                  ? `Last · ${formatDate(lastSession.date)}`
                  : showingToday
                  ? "Today's session"
                  : 'No history yet'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {lastSession && loggedToday ? (
              <span className="inline-flex items-center gap-1 rounded bg-secondary-fixed text-on-secondary-fixed-variant px-2 py-0.5 font-label-sm font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                Today
              </span>
            ) : null}
            <IconArrowRight className="h-4 w-4 text-outline group-hover:text-primary-container group-hover:translate-x-0.5 transition-all" />
          </div>
        </div>

        <div className="mt-3">
          {displaySession ? (
            <div className="space-y-2.5">
              {displaySession.exercises.map((ex) => (
                <div key={ex.id}>
                  <div className="font-label-md text-on-surface truncate">{ex.name}</div>
                  {ex.sets.length === 0 ? (
                    <div className="mt-0.5 font-label-sm text-outline">no sets logged</div>
                  ) : (
                    <div className="mt-1 grid grid-cols-4 gap-1.5 font-data-sm">
                      {ex.sets.slice(0, 4).map((s, i) => {
                        const w = displayWeight(s.weight_kg, unit)
                        return (
                          <div
                            key={s.id}
                            className="bg-surface-container px-1.5 py-1 rounded text-center text-on-surface-variant"
                          >
                            <span className="text-outline">{i + 1}·</span>{' '}
                            {w == null ? 'BW' : `${w}`}
                            <span className="text-outline">×{s.reps}</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded border border-dashed border-outline-variant px-3 py-5 text-center">
              <div className="font-label-sm text-outline">No previous session yet</div>
              <div className="mt-0.5 font-label-sm text-outline">Tap to log your first set</div>
            </div>
          )}
        </div>
      </div>
    </motion.button>
  )
}

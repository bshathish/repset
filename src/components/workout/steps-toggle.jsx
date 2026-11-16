import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { IconCheckCircle, IconEdit, IconFootsteps } from '@/components/icons'
import { useSetStepsCount, useStepsForDate, useToggleSteps } from '@/hooks/use-steps'
import { cn } from '@/lib/utils'

const GOAL = 10_000

export function StepsToggle({ date }) {
  const { data } = useStepsForDate(date)
  const toggle = useToggleSteps(date)
  const setCount = useSetStepsCount(date)

  const hit = data?.hit_10k ?? false
  const steps = data?.steps ?? null

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  const commit = () => {
    const n = parseInt(draft, 10)
    if (Number.isFinite(n) && n >= 0) setCount.mutate(n)
    setEditing(false)
  }

  const pct = steps != null ? Math.min(100, Math.round((steps / GOAL) * 100)) : hit ? 100 : 0
  const displayNumber =
    steps != null
      ? steps.toLocaleString()
      : hit
      ? '10,000+'
      : '—'

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border',
            hit
              ? 'bg-secondary-fixed text-on-secondary-fixed-variant border-outline-variant'
              : 'bg-surface-container text-outline border-outline-variant',
          )}
        >
          {hit ? (
            <IconCheckCircle className="h-4 w-4 text-secondary" />
          ) : (
            <IconFootsteps className="h-4 w-4" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-label-sm text-outline uppercase tracking-wider">Daily Target</div>
          <div className="flex items-baseline gap-1 mt-0.5">
            {editing ? (
              <input
                ref={inputRef}
                type="number"
                inputMode="numeric"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commit()
                  if (e.key === 'Escape') {
                    setDraft('')
                    setEditing(false)
                  }
                }}
                placeholder="e.g. 10240"
                className="w-28 font-data-md text-on-surface font-semibold bg-surface-container-lowest border border-primary-container rounded px-2 py-0.5 focus:outline-none"
              />
            ) : (
              <button
                onClick={() => {
                  setDraft(steps != null ? String(steps) : '')
                  setEditing(true)
                }}
                className="group flex items-center gap-1.5"
                title="Edit exact step count"
              >
                <span className="font-data-md text-on-surface font-semibold">
                  {displayNumber}
                </span>
                <IconEdit className="h-3 w-3 text-outline opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            )}
            <span className="font-data-sm text-outline">/ 10,000 steps</span>
          </div>
        </div>
        <button
          onClick={() => toggle.mutate(!hit)}
          className={cn(
            'relative h-6 w-11 rounded-full transition-colors shrink-0',
            hit ? 'bg-secondary' : 'bg-outline-variant',
          )}
          aria-label="Toggle 10k steps"
        >
          <motion.span
            layout
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className={cn(
              'absolute top-0.5 h-5 w-5 rounded-full bg-surface-container-lowest border border-outline-variant',
              hit ? 'right-0.5' : 'left-0.5',
            )}
          />
        </button>
      </div>
      <div className="mt-3 h-1.5 rounded-full overflow-hidden bg-surface-container">
        <div
          className={cn('h-full transition-all duration-500', hit ? 'bg-secondary' : 'bg-secondary-fixed-dim')}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

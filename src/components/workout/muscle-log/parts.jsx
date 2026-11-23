import { useState } from 'react'
import { cn } from '@/lib/utils'
import { SHADE_KEY, shadeLevel } from './lib'

/** Sage ramp for 0 · 1–3 · 4–6 · 7–9 · 10+ sets in a day. */
const SHADES = [
  'bg-surface-container-high',
  'bg-primary-200',
  'bg-primary-300',
  'bg-primary-500',
  'bg-primary-700',
]

/** Remembers whether `value` has changed since mount, so first paint never animates. */
function useChanged(value) {
  const [state, setState] = useState({ value, changed: false })
  if (state.value !== value) setState({ value, changed: true })
  return state.value !== value || state.changed
}

/** A number that rolls in when it changes (not on first render). */
export function Tick({ value, className }) {
  const changed = useChanged(value)
  return (
    <span key={String(value)} className={cn(changed && 'c-tick', className)}>
      {value}
    </span>
  )
}

/**
 * 14-day trace, oldest → today (right edge). Decorative: callers give the
 * surrounding control an accessible summary. A wider gap splits the two weeks.
 */
export function Strip({ trace, size = 'sm', className }) {
  const last = trace.length - 1
  const todayLevel = shadeLevel(trace[last])
  const changed = useChanged(todayLevel)
  const cell = size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3'
  return (
    <span aria-hidden="true" className={cn('flex items-center gap-[3px]', className)}>
      {trace.map((n, i) => {
        const isToday = i === last
        const lvl = shadeLevel(n)
        return (
          <span
            key={isToday ? `t-${lvl}` : i}
            className={cn(
              cell,
              'shrink-0 rounded-[2px]',
              i === trace.length - 7 && 'ml-[4px]',
              isToday
                ? lvl === 0
                  ? 'border border-dashed border-outline bg-transparent'
                  : cn(SHADES[lvl], 'outline outline-1 outline-offset-1 outline-on-surface-variant', changed && 'c-cell-in')
                : SHADES[lvl],
            )}
          />
        )
      })}
    </span>
  )
}

/** Legend for the shade ramp. */
export function ShadeKey({ className }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      {SHADE_KEY.map((label, i) => (
        <span key={label} className="flex items-center gap-1">
          <span aria-hidden="true" className={cn('h-2.5 w-2.5 rounded-[2px]', SHADES[i])} />
          <span>{label}</span>
        </span>
      ))}
    </span>
  )
}

/** Small toggle/fill chip used under the entry row (BW · Prev · Last). */
export function Chip({ pressed, className, children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        'inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-md border px-2.5 font-data-sm text-[11px] transition-colors sm:h-7 sm:min-w-0',
        // Pressed is a quiet sage tint: the ✓ / Log set button stays the only filled control in a row.
        pressed
          ? 'border-primary-300 bg-primary-100 font-medium text-primary-800'
          : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-outline hover:text-on-surface',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/**
 * Signed delta vs PREV — olive when up, muted when down; never alarm-red.
 * It hangs off the right edge of its (relative) number, so logged values stay on the column axis.
 */
export function Delta({ value, kind }) {
  if (value == null) return null
  const up = value > 0
  const abs = Math.abs(value)
  // Keep the visual short so it never runs into the reps column on narrow phones.
  const shown = kind === 'load' ? (abs >= 10 ? Math.round(abs) : Math.round(abs * 10) / 10) : abs
  const text = kind === 'load' ? `${up ? '▲' : '▼'}${shown}` : `${up ? '+' : '−'}${abs}`
  return (
    <span
      key={text}
      className={cn(
        'c-fade-late absolute left-full top-1/2 ml-1 -translate-y-1/2 whitespace-nowrap font-data-sm text-[10px] leading-none',
        up ? 'text-secondary-700' : 'text-outline',
      )}
    >
      {text}
    </span>
  )
}

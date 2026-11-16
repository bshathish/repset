import { cn } from '@/lib/utils'

/**
 * Pending — visible marker for design-complete UI that's not yet wired to real data.
 * Wrap any element to tag it with a small "PENDING" chip and a dashed outline.
 * Pass `label` to override the default text, or `inline` for a compact label-only chip.
 */
export function Pending({ label = 'PENDING WIRING', inline, children, className }) {
  if (inline) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-label-sm text-[10px] uppercase tracking-wider',
          'bg-tertiary-fixed/60 text-on-tertiary-fixed-variant border border-[color:var(--color-tertiary-300)]/60',
          className,
        )}
      >
        <span className="w-1 h-1 rounded-full bg-tertiary-500" />
        {label}
      </span>
    )
  }

  return (
    <div
      className={cn(
        'relative rounded-md outline-dashed outline-1 outline-offset-2 outline-[color:var(--color-tertiary-400)]/50',
        className,
      )}
    >
      <span className="absolute -top-2 left-2 z-10 px-1.5 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-[10px] uppercase tracking-wider border border-[color:var(--color-tertiary-300)]/60 leading-none">
        <span className="inline-block w-1 h-1 rounded-full bg-tertiary-500 mr-1 -translate-y-px" />
        {label}
      </span>
      {children}
    </div>
  )
}

import { cn } from '@/lib/utils'

export function Field({ label, hint, className, children }) {
  return (
    <label className={cn('flex flex-col gap-1', className)}>
      <span className="font-label-sm text-on-surface-variant">{label}</span>
      {children}
      {hint ? <span className="font-label-sm text-outline">{hint}</span> : null}
    </label>
  )
}

export function Select({ className, ...rest }) {
  return (
    <select
      className={cn(
        'h-9 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 font-body-md text-on-surface',
        'transition-colors focus:border-primary-container focus:outline-none',
        className,
      )}
      {...rest}
    />
  )
}

export function FormError({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-lg bg-error-container px-3 py-2 font-body-sm text-on-error-container">
      {children}
    </p>
  )
}

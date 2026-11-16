import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

const base =
  'inline-flex items-center justify-center gap-1.5 font-label-md rounded-lg transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none select-none'

const variants = {
  primary:
    'bg-primary-container text-on-primary hover:bg-[color:var(--color-primary-700)] active:bg-[color:var(--color-primary-800)]',
  secondary:
    'bg-secondary text-on-secondary hover:bg-[color:var(--color-secondary-700)]',
  ghost:
    'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
  outline:
    'bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container hover:border-[color:var(--color-border-strong)]',
  danger:
    'bg-tertiary-fixed/60 text-on-tertiary-fixed-variant border border-[color:var(--color-tertiary-200)] hover:bg-tertiary-fixed',
}

const sizes = {
  sm: 'h-8 px-3 font-label-sm',
  md: 'h-9 px-3.5',
  lg: 'h-11 px-5',
  icon: 'h-9 w-9 p-0',
}

export const Button = forwardRef(function Button(
  { className, variant = 'primary', size = 'md', loading, disabled, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(base, variants[variant], sizes[size], className)}
      {...rest}
    >
      {loading ? (
        <span className="inline-block h-3.5 w-3.5 rounded-full border-2 border-current/30 border-t-current animate-spin" />
      ) : (
        children
      )}
    </button>
  )
})

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

export const Input = forwardRef(function Input({ className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 font-body-md text-on-surface',
        'placeholder:text-outline',
        'transition-colors focus:border-primary-container focus:outline-none',
        'disabled:opacity-50',
        className,
      )}
      {...rest}
    />
  )
})

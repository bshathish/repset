import { cn } from '@/lib/utils'

export function Spinner({ className }) {
  return (
    <span
      className={cn(
        'inline-block h-4 w-4 rounded-full border-2 border-[color:var(--color-secondary-500)]/30 border-t-[color:var(--color-secondary-600)] animate-spin',
        className,
      )}
    />
  )
}

export function PageSpinner() {
  return (
    <div className="h-full w-full flex items-center justify-center py-20">
      <Spinner className="h-6 w-6" />
    </div>
  )
}

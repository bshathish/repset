import { cn } from '@/lib/utils'

export function Card({ className, ...rest }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-outline-variant bg-surface-container-lowest',
        className,
      )}
      {...rest}
    />
  )
}

export function CardHeader({ className, ...rest }) {
  return <div className={cn('px-5 pt-5 pb-3', className)} {...rest} />
}

export function CardTitle({ className, ...rest }) {
  return (
    <div
      className={cn('font-headline-sm text-on-surface tracking-tight', className)}
      {...rest}
    />
  )
}

export function CardDescription({ className, ...rest }) {
  return <div className={cn('font-body-sm text-outline', className)} {...rest} />
}

export function CardContent({ className, ...rest }) {
  return <div className={cn('px-5 pb-5', className)} {...rest} />
}

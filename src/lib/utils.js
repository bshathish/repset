import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatDate(date, pattern = 'short') {
  const d = typeof date === 'string' ? new Date(date) : date
  if (pattern === 'iso') return d.toISOString().slice(0, 10)
  if (pattern === 'long')
    return d.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function todayISO() {
  const d = new Date()
  const tz = d.getTimezoneOffset() * 60_000
  return new Date(d.getTime() - tz).toISOString().slice(0, 10)
}

export function kgToLb(kg) {
  return Math.round(kg * 2.2046226218 * 10) / 10
}

export function lbToKg(lb) {
  return Math.round((lb / 2.2046226218) * 10) / 10
}

export function displayWeight(kg, unit) {
  if (kg == null) return '—'
  return unit === 'kg' ? `${kg} kg` : `${kgToLb(kg)} lb`
}

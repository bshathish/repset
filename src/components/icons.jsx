/** Inline SVG icons — avoids adding an icon library. */

const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export function IconDumbbell(p) {
  return (
    <svg {...base} {...p}>
      <path d="M6 7v10" />
      <path d="M3 10v4" />
      <path d="M18 7v10" />
      <path d="M21 10v4" />
      <path d="M6 12h12" />
    </svg>
  )
}
export function IconCalendar(p) {
  return (
    <svg {...base} {...p}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  )
}
export function IconChart(p) {
  return (
    <svg {...base} {...p}>
      <path d="M3 3v18h18" />
      <path d="M7 15l4-4 3 3 5-6" />
    </svg>
  )
}
export function IconList(p) {
  return (
    <svg {...base} {...p}>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="4" cy="6" r="1" />
      <circle cx="4" cy="12" r="1" />
      <circle cx="4" cy="18" r="1" />
    </svg>
  )
}
export function IconSettings(p) {
  return (
    <svg {...base} {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}
export function IconPlus(p) {
  return (
    <svg {...base} {...p}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}
export function IconPlusCircle(p) {
  return (
    <svg {...base} {...p}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  )
}
export function IconTrash(p) {
  return (
    <svg {...base} {...p}>
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  )
}
export function IconCheck(p) {
  return (
    <svg {...base} {...p}>
      <path d="M20 6L9 17l-5-5" />
    </svg>
  )
}
export function IconCheckCircle(p) {
  return (
    <svg {...base} {...p}>
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12l3 3 5-6" />
    </svg>
  )
}
export function IconX(p) {
  return (
    <svg {...base} {...p}>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  )
}
export function IconFlame(p) {
  return (
    <svg {...base} {...p}>
      <path d="M12 22c4-1 7-4 7-9 0-3-2-5-3-6 0 2-2 3-3 3 1-3-1-6-4-8-1 4-4 5-4 10 0 5 3 9 7 10z" />
    </svg>
  )
}
export function IconFootsteps(p) {
  return (
    <svg {...base} {...p}>
      <path d="M4 11c0-2 1-5 3-5s2 3 2 5-1 4-2 4-3-2-3-4z" />
      <path d="M3 17c0-1 1-2 2-2s3 1 3 2-1 3-2 3-3-2-3-3z" />
      <path d="M13 8c0-2 1-5 3-5s2 3 2 5-1 4-2 4-3-2-3-4z" />
      <path d="M12 14c0-1 1-2 2-2s3 1 3 2-1 3-2 3-3-2-3-3z" />
    </svg>
  )
}
export function IconLogOut(p) {
  return (
    <svg {...base} {...p}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5M21 12H9" />
    </svg>
  )
}
export function IconChevronLeft(p) {
  return (
    <svg {...base} {...p}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}
export function IconChevronRight(p) {
  return (
    <svg {...base} {...p}>
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}
export function IconChevronDown(p) {
  return (
    <svg {...base} {...p}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}
export function IconArrowRight(p) {
  return (
    <svg {...base} {...p}>
      <path d="M5 12h14M13 5l7 7-7 7" />
    </svg>
  )
}
export function IconArrowUp(p) {
  return (
    <svg {...base} {...p}>
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  )
}
export function IconSearch(p) {
  return (
    <svg {...base} {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  )
}
export function IconDownload(p) {
  return (
    <svg {...base} {...p}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="M7 10l5 5 5-5M12 15V3" />
    </svg>
  )
}
export function IconVerified(p) {
  return (
    <svg {...base} {...p}>
      <path d="M12 2l2.4 2 3.2-.3.7 3.1 2.7 1.7-1.3 2.9 1.3 2.9-2.7 1.7-.7 3.1-3.2-.3L12 22l-2.4-2-3.2.3-.7-3.1-2.7-1.7 1.3-2.9-1.3-2.9 2.7-1.7.7-3.1 3.2.3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  )
}
export function IconTrophy(p) {
  return (
    <svg {...base} {...p}>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M17 4h3v2a3 3 0 0 1-3 3M7 4H4v2a3 3 0 0 0 3 3" />
    </svg>
  )
}
export function IconTrendUp(p) {
  return (
    <svg {...base} {...p}>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M14 7h7v7" />
    </svg>
  )
}
export function IconEdit(p) {
  return (
    <svg {...base} {...p}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z" />
    </svg>
  )
}
export function IconUtensils(p) {
  return (
    <svg {...base} {...p}>
      <path d="M3 2v7a3 3 0 0 0 3 3v10M9 2v7a3 3 0 0 1-3 3M6 2v4" />
      <path d="M17 22V14a4 4 0 0 1 4-4V2a4 4 0 0 0-4 4z" />
    </svg>
  )
}
export function IconMoon(p) {
  return (
    <svg {...base} {...p}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  )
}
export function IconTune(p) {
  return (
    <svg {...base} {...p}>
      <path d="M3 6h11M18 6h3M3 12h6M13 12h8M3 18h14M20 18h1" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="11" cy="12" r="2" />
      <circle cx="18" cy="18" r="2" />
    </svg>
  )
}
export function IconBolt(p) {
  return (
    <svg {...base} {...p}>
      <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
    </svg>
  )
}
export function IconGoogle(p) {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" {...p}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.6 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16.1 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 34.9 26.7 36 24 36c-5.3 0-9.7-3.4-11.3-8l-6.5 5C9.5 39.6 16.1 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.3 4.2-4.1 5.6l6.2 5.2C41.5 35.3 44 30 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  )
}

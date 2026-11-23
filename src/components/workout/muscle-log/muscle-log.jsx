import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { IconChevronRight, IconX } from '@/components/icons'
import { cn, todayISO } from '@/lib/utils'
import { SessionSheet } from './session-sheet'
import { ShadeKey, Strip, Tick } from './parts'
import {
  WINDOW_DAYS,
  agoLabel,
  buildIndex,
  countSets,
  daysSince,
  fmtSet,
  longDate,
  pad2,
  shortDate,
  topOfExercises,
  traceFor,
  windowDays,
} from './lib'
import './muscle-log.css'

const EASE = [0.16, 1, 0.3, 1]
// Docking needs ~590px for the condensed register beside the 27rem panel; inside the app shell
// (max 1120px, md:px-8) that only fits from ~1110px, so below 1152px it stays inline.
const WIDE = '(min-width: 1152px)'

/**
 * Today page muscle register ("Training Telemetry").
 * One row per muscle: a 14-day trace of sets/day (today at the right edge), recency, today's sets
 * against last session, and last session's top set. Logging never opens a dialog:
 *   layout="inline" — a row expands its session ledger in place, directly beneath it.
 *   layout="docked" — on wide screens the selected muscle's ledger is docked beside the register;
 *                     below lg it falls back to the inline behaviour.
 */
export function MuscleLog({
  rows,
  unit = 'kg',
  recent = [],
  today,
  actions,
  suggestionsFor,
  layout = 'docked',
  yearSets,
}) {
  const day = today ?? todayISO()
  const index = useMemo(() => buildIndex(recent), [recent])
  const days = useMemo(() => windowDays(day), [day])

  const model = useMemo(
    () =>
      rows.map((r, i) => {
        const todaySets = countSets(r.exercises)
        const trace = traceFor(index, r.muscle.key, days, todaySets)
        return {
          ...r,
          position: i + 1,
          todaySets,
          lastSets: r.lastSession ? countSets(r.lastSession.exercises) : null,
          trace,
          activeDays: trace.filter(Boolean).length,
          top: r.lastSession ? topOfExercises(r.lastSession.exercises) : null,
        }
      }),
    [rows, index, days],
  )

  const sectionRef = useRef(null)
  const wide = useMediaQuery(WIDE)
  // Px media queries can't see an enlarged browser font size, while the docked grid is sized in
  // rem — so also require that the register's own box can hold it (37rem + 21rem + gap).
  const fits = useFitsRem(sectionRef, 59.25)
  const docked = layout === 'docked' && wide && fits

  // Inline expansion (also used by the docked layout below lg).
  const [openKey, setOpenKey] = useState(null)
  // Docked selection: picked once on mount so it never jumps while sets are being logged.
  const [selectedKey, setSelectedKey] = useState(() => defaultKey(model))
  const [userPicked, setUserPicked] = useState(false)

  const triggers = useRef({})
  const scrollTimer = useRef(0)
  useEffect(() => () => clearTimeout(scrollTimer.current), [])

  /** After an expansion settles, bring the row up if it sits low in the viewport. */
  const settleRow = useCallback((key) => {
    clearTimeout(scrollTimer.current)
    scrollTimer.current = setTimeout(() => {
      const row = triggers.current[key]
      if (!row) return
      const { top } = row.getBoundingClientRect()
      if (top > window.innerHeight * 0.45 || top < 0) {
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        row.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
      }
    }, 340)
  }, [])

  const toggle = (key) => {
    const opening = openKey !== key
    setOpenKey(opening ? key : null)
    if (opening) settleRow(key)
  }

  const closeInline = (key) => {
    setOpenKey(null)
    requestAnimationFrame(() => triggers.current[key]?.focus({ preventScroll: true }))
  }

  const select = (key) => {
    setSelectedKey(key)
    setUserPicked(true)
  }

  const totalToday = model.reduce((n, m) => n + m.todaySets, 0)
  const groupsToday = model.filter((m) => m.todaySets > 0).length
  const selected = model.find((m) => m.muscle.key === selectedKey) ?? model[0]

  const sheetFor = (m, autoFocus) => (
    <SessionSheet
      key={m.muscle.key}
      row={m}
      unit={unit}
      today={day}
      index={index}
      actions={actions}
      suggestions={suggestionsFor?.(m.muscle.key) ?? []}
      yearSets={yearSets}
      autoFocus={autoFocus}
    />
  )

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        aria-labelledby={`c-register-title-${layout}`}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2
            id={`c-register-title-${layout}`}
            className="flex items-center gap-2 font-data-sm uppercase tracking-wider text-outline"
          >
            <span>Training Telemetry</span>
            <span aria-hidden="true">/</span>
            <span>{WINDOW_DAYS}-Day Window</span>
          </h2>
          <p className="font-data-sm text-on-surface-variant">
            Today <span className="text-outline-variant">·</span>{' '}
            <Tick value={totalToday} className="font-semibold text-on-surface" /> sets{' '}
            <span className="text-outline-variant">·</span>{' '}
            <span className="font-semibold text-on-surface">{groupsToday}</span>/{model.length} groups
          </p>
        </div>

        {/* The docked register needs ~37rem for its columns; below that the panel gives way (down to 21rem). */}
        <div className={cn(docked && 'grid grid-cols-[minmax(37rem,1fr)_minmax(21rem,27rem)] items-start gap-5')}>
          <div
            className={cn(
              'overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest',
              docked && 'c-docked',
            )}
          >
            <div aria-hidden="true" className="hidden border-b border-outline-variant bg-surface-container-low sm:block">
              <div className="c-reg-row px-4 py-2 font-data-sm text-[11px] uppercase tracking-wider text-outline">
                <span className="c-a-name">Group</span>
                <span className="c-a-trace flex justify-between normal-case tracking-normal">
                  <span>−13d</span>
                  <span>Today</span>
                </span>
                <span className="c-a-last">Last</span>
                <span className="c-a-today">Sets</span>
                <span className="c-a-ref">Last top set</span>
                <span className="c-a-chev" />
              </div>
            </div>

            <ul className="c-list-in divide-y divide-outline-variant">
              {model.map((m, i) => {
                const key = m.muscle.key
                const panelId = `c-panel-${layout}-${key}`
                const expanded = !docked && openKey === key
                return (
                  <li key={key} style={{ '--c-i': i }}>
                    <RegisterRow
                      m={m}
                      unit={unit}
                      today={day}
                      buttonRef={(el) => {
                        triggers.current[key] = el
                      }}
                      mode={docked ? 'select' : 'expand'}
                      expanded={expanded}
                      selected={docked && selected?.muscle.key === key}
                      controls={docked ? 'c-dock-panel' : panelId}
                      onActivate={() => (docked ? select(key) : toggle(key))}
                    />
                    <AnimatePresence initial={false}>
                      {expanded ? (
                        <motion.div
                          key="panel"
                          id={panelId}
                          role="region"
                          aria-label={`${m.muscle.label} session ledger`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ height: { duration: 0.32, ease: EASE }, opacity: { duration: 0.2 } }}
                          className="overflow-hidden"
                        >
                          <InlineBand m={m} day={day} onClose={() => closeInline(key)}>
                            {sheetFor(m, true)}
                          </InlineBand>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </li>
                )
              })}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-outline-variant bg-surface-container-low px-4 py-2 font-data-sm text-[10px] text-outline">
              <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="uppercase tracking-wider">Sets / day</span>
                <ShadeKey />
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[2px] border border-dashed border-outline" />
                <span>Today</span>
                <span className="sm:hidden">· trace −13d → today</span>
              </span>
            </div>
          </div>

          {docked && selected ? (
            <aside
              id="c-dock-panel"
              aria-labelledby="c-dock-title"
              className="sticky top-20 flex max-h-[calc(100dvh-6rem)] flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest"
            >
              <header className="flex items-start justify-between gap-3 border-b border-outline-variant bg-surface-container-low px-4 py-3">
                <div className="min-w-0">
                  <p className="font-data-sm text-[11px] uppercase tracking-wider text-outline">
                    Entry {pad2(selected.position)} <span aria-hidden="true">·</span> Session ledger
                  </p>
                  <h3
                    id="c-dock-title"
                    className="mt-0.5 flex items-center gap-2 font-headline-sm text-on-surface"
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: selected.muscle.accent }}
                    />
                    <span className="truncate">{selected.muscle.label}</span>
                  </h3>
                </div>
                <span className="shrink-0 pt-px font-data-sm text-[11px] text-outline">
                  {longDate(day)}
                </span>
              </header>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-4">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={selected.muscle.key}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16, ease: EASE }}
                  >
                    {sheetFor(selected, userPicked)}
                  </motion.div>
                </AnimatePresence>
              </div>
            </aside>
          ) : null}
        </div>
      </section>
    </MotionConfig>
  )
}

/** First muscle part-way through last session's plan, else the first untrained one with history. */
function defaultKey(model) {
  const pick =
    model.find((m) => m.todaySets > 0 && m.lastSets && m.todaySets < m.lastSets) ??
    model.find((m) => m.todaySets === 0 && m.lastSession) ??
    model[0]
  return pick?.muscle.key ?? null
}

/** Whether `ref`'s width can hold `minRem` root ems (true until first measured). */
function useFitsRem(ref, minRem) {
  const [fits, setFits] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    // ResizeObserver reports once right after observe(), then on every size change.
    const ro = new ResizeObserver(() => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      setFits(el.clientWidth >= minRem * rem)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, minRem])
  return fits
}

function useMediaQuery(query) {
  const subscribe = useCallback(
    (cb) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', cb)
      return () => mql.removeEventListener('change', cb)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

/** The expanded ledger: a ruled inset band inside the register, aligned with the group-name column. */
function InlineBand({ m, day, onClose, children }) {
  return (
    <div className="border-t border-outline-variant bg-surface-container-low/50 px-3 pb-5 pt-3 sm:pl-16 sm:pr-6">
      <div className="max-w-3xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate font-data-sm text-[11px] uppercase tracking-wider text-outline">
            Entry {pad2(m.position)} <span aria-hidden="true">·</span> Session ledger
            <span className="max-sm:hidden">
              {' '}
              <span aria-hidden="true">·</span> {longDate(day)}
            </span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${m.muscle.label} session ledger`}
            className="-mr-1.5 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md px-2.5 font-label-sm text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface sm:h-8"
          >
            <IconX aria-hidden="true" className="h-3.5 w-3.5" />
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function RegisterRow({ m, unit, today, buttonRef, mode, expanded, selected, controls, onActivate }) {
  const { muscle, todaySets, lastSets, lastSession, top, activeDays } = m
  const trainedToday = todaySets > 0
  const lastDate = lastSession?.date ?? null
  const recency = trainedToday ? 'Today' : agoLabel(today, lastDate)
  const recencySub = trainedToday
    ? lastDate
      ? `prev ${shortDate(lastDate)}`
      : 'first in 30d'
    : lastDate
      ? shortDate(lastDate)
      : 'none in 30d'
  const matched = lastSets && todaySets >= lastSets
  const stale = !trainedToday && (!lastDate || daysSince(today, lastDate) >= 7)

  const spoken = [
    `${muscle.label}.`,
    lastSets != null
      ? `${todaySets} of ${lastSets} sets today.`
      : `${todaySets} ${todaySets === 1 ? 'set' : 'sets'} today.`,
    trainedToday
      ? 'Trained today.'
      : lastDate
        ? `Last trained ${agoLabel(today, lastDate)}, ${shortDate(lastDate)}.`
        : 'Not trained in the last 30 days.',
    `Active ${activeDays} of the last ${WINDOW_DAYS} days.`,
    mode === 'select' ? 'Show session ledger' : 'Session ledger',
  ].join(' ')

  const active = mode === 'select' ? selected : expanded

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onActivate}
      aria-label={spoken}
      aria-controls={controls}
      aria-expanded={mode === 'expand' ? expanded : undefined}
      aria-current={mode === 'select' && selected ? 'true' : undefined}
      className={cn(
        'c-reg-row group w-full scroll-mt-20 px-4 py-3 text-left transition-[background-color,box-shadow] duration-200 focus-visible:outline-offset-[-2px] sm:py-2.5',
        active
          ? 'bg-surface-container-low shadow-[inset_2px_0_0_var(--color-primary-container)]'
          : 'hover:bg-surface-container-low/60',
      )}
    >
      <span className="c-a-name flex min-w-0 items-center gap-2.5">
        <span className="w-5 shrink-0 font-data-sm text-outline">{pad2(m.position)}</span>
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: muscle.accent }} />
        <span className="truncate text-[14px] font-medium text-on-surface">{muscle.label}</span>
      </span>

      <Strip trace={m.trace} className="c-a-trace" />

      <span className="c-a-last text-right sm:text-left">
        <span className={cn('block font-data-sm', stale ? 'font-medium text-on-surface' : 'text-on-surface-variant')}>
          {recency}
        </span>
        <span className="hidden font-data-sm text-[10px] text-outline sm:block">{recencySub}</span>
      </span>

      <span className="c-a-today text-right font-data-sm sm:text-left">
        <span className="whitespace-nowrap">
          <Tick value={todaySets} className={cn('font-semibold', trainedToday ? 'text-on-surface' : 'text-outline')} />
          <span className="text-outline"> / {lastSets ?? '—'}</span>
          <span className="text-outline sm:hidden"> sets</span>
        </span>
        <span className={cn('hidden text-[10px] sm:block', matched ? 'text-secondary-700' : 'text-outline')}>
          {matched ? 'matched' : lastSets == null ? 'none in 30d' : 'vs last'}
        </span>
      </span>

      <span className="c-a-ref min-w-0">
        {top ? (
          <>
            <span className="block whitespace-nowrap font-data-sm text-on-surface">{fmtSet(top.set, unit)}</span>
            <span className="block truncate text-[10px] text-outline">{top.name}</span>
          </>
        ) : (
          <span className="font-data-sm text-outline">—</span>
        )}
      </span>

      <IconChevronRight
        aria-hidden="true"
        className={cn(
          // Tailwind v4 rotate-*/translate-* set the `rotate`/`translate` properties, not `transform`.
          'c-a-chev h-4 w-4 transition-[rotate,translate,color] duration-200 motion-reduce:transition-none',
          mode === 'expand' && expanded
            ? 'rotate-90 text-on-surface'
            : mode === 'select' && selected
              ? 'text-primary-container'
              : 'text-outline group-hover:translate-x-0.5 group-hover:text-on-surface',
        )}
      />
    </button>
  )
}

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { IconDownload, IconPlus } from '@/components/icons'
import { cn } from '@/lib/utils'
import { ExerciseLedger } from './exercise-ledger'
import { Strip, Tick } from './parts'
import {
  agoLabel,
  annotate,
  finePointer,
  fmtVolume,
  norm,
  shortDate,
  volumeKg,
} from './lib'

const PLACEHOLDERS = {
  chest: 'Cable fly',
  shoulder: 'Arnold press',
  triceps: 'Skullcrusher',
  back: 'Barbell row',
  biceps: 'Hammer curl',
  leg: 'Back squat',
}

/**
 * Session ledger for one muscle group. Lives in the page itself (an inline band under its register
 * row, or the docked panel) — never in a dialog. Its column layout follows its own width (a CSS
 * size container, see .c-sheet in muscle-log.css), not the viewport, so it fits both containers.
 * `autoFocus`: move focus to the first useful field on mount — only when the user opened it.
 */
export function SessionSheet({
  row,
  unit,
  today,
  index,
  actions,
  suggestions,
  yearSets,
  autoFocus = false,
}) {
  const { muscle, exercises, lastSession } = row
  const rootRef = useRef(null)
  const addRef = useRef(null)
  const [initialIds] = useState(() => new Set(exercises.map((e) => e.id)))
  const [focusReq, setFocusReq] = useState(null)

  useEffect(() => {
    if (!autoFocus || !finePointer()) return
    const root = rootRef.current
    const target =
      root?.querySelector('[data-c-focus="entry"]') ??
      root?.querySelector('[data-c-focus="load-last"]') ??
      root?.querySelector('[data-c-focus="add"]')
    target?.focus({ preventScroll: true })
  }, [autoFocus])

  const taken = useMemo(() => new Set(exercises.map((e) => norm(e.name))), [exercises])
  const loadable = useMemo(() => {
    const seen = new Set(taken)
    const out = []
    for (const ex of lastSession?.exercises ?? []) {
      const k = norm(ex.name)
      if (!seen.has(k)) {
        seen.add(k)
        out.push(ex.name)
      }
    }
    return out
  }, [lastSession, taken])

  const requestFocus = (id, focus) => setFocusReq((r) => ({ id, focus, n: (r?.n ?? 0) + 1 }))

  const addByName = (raw) => {
    const name = raw.trim()
    if (!name) return
    const existing = exercises.find((e) => norm(e.name) === norm(name))
    if (existing) return requestFocus(existing.id, true)
    const id = actions.addExercise({ muscleGroup: muscle.key, name })
    requestFocus(id, true)
  }

  const loadLast = () => {
    let first = null
    for (const name of loadable) {
      const id = actions.addExercise({ muscleGroup: muscle.key, name })
      first ??= id
    }
    if (first) requestFocus(first, finePointer())
  }

  const afterRemove = () =>
    requestAnimationFrame(() => {
      if (finePointer()) addRef.current?.focus()
      else rootRef.current?.focus({ preventScroll: true })
    })

  // `relative` keeps absolutely positioned descendants (sr-only text) inside a scrolling parent.
  return (
    <div ref={rootRef} tabIndex={-1} className="c-sheet relative flex flex-col gap-5 outline-none">
      <Summary row={row} unit={unit} today={today} />

      <div className="flex flex-col gap-2">
        {loadable.length ? (
          <button
            type="button"
            data-c-focus="load-last"
            onClick={loadLast}
            className="group flex min-h-12 w-full items-center gap-3 rounded-lg border border-dashed border-outline-variant px-3.5 py-2 text-left transition-colors hover:border-outline hover:bg-surface-container-low"
          >
            <IconDownload className="h-4 w-4 shrink-0 text-outline transition-colors group-hover:text-on-surface" />
            <span className="min-w-0 flex-1">
              <span className="block font-label-md text-on-surface">
                Load last session ({shortDate(lastSession.date)})
              </span>
              <span className="block truncate font-data-sm text-[11px] text-outline">
                {loadable.join(' · ')}
              </span>
            </span>
            <span className="shrink-0 font-data-sm text-[11px] text-outline">
              +{loadable.length}
            </span>
          </button>
        ) : null}
        <AddExercise
          inputRef={addRef}
          muscle={muscle}
          suggestions={suggestions}
          taken={taken}
          index={index}
          unit={unit}
          onAdd={addByName}
        />
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-3 font-data-sm text-[11px] uppercase tracking-wider text-outline">
          <span>
            Set Ledger <span aria-hidden="true">·</span> {exercises.length}{' '}
            {exercises.length === 1 ? 'exercise' : 'exercises'}
          </span>
          {exercises.some((e) => e.sets.length) ? (
            <span className="c-hint normal-case tracking-normal">Select a set to edit</span>
          ) : null}
        </div>
        {exercises.length === 0 ? (
          <div className="rounded-lg border border-dashed border-outline-variant px-4 py-6 text-center">
            <p className="font-label-md text-on-surface-variant">No entries yet today</p>
            <p className="mt-0.5 font-body-sm text-outline">
              {loadable.length
                ? 'Load last session, or name an exercise to open its set ledger.'
                : 'Name an exercise above to open its set ledger.'}
            </p>
          </div>
        ) : (
          exercises.map((ex, i) => (
            <ExerciseLedger
              key={ex.id}
              ex={ex}
              position={i + 1}
              unit={unit}
              history={index.byName.get(norm(ex.name)) ?? null}
              yearSets={yearSets === undefined ? undefined : (yearSets[norm(ex.name)] ?? [])}
              actions={actions}
              focusToken={focusReq?.id === ex.id ? focusReq : null}
              animateIn={!initialIds.has(ex.id)}
              onRemoved={afterRemove}
              nameTaken={(name, id) =>
                exercises.some((e) => e.id !== id && norm(e.name) === norm(name))
              }
            />
          ))
        )}
      </div>
    </div>
  )
}

/* --------------------------------------------------------------- summary */

function Summary({ row, unit, today }) {
  const { lastSession, trace, todaySets, lastSets, exercises } = row
  const vol = volumeKg(exercises)
  const lastVol = lastSession ? volumeKg(lastSession.exercises) : 0
  const matched = lastSets != null && lastSets > 0 && todaySets >= lastSets

  return (
    <div className="c-summary grid grid-cols-3 gap-x-4 gap-y-3 rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-3">
      <div className="c-summary-trace col-span-3">
        <Label>Trace · 14 days</Label>
        <Strip trace={trace} size="md" className="mt-1.5" />
        <span aria-hidden="true" className="mt-1 flex justify-between font-data-sm text-[10px] text-outline">
          <span>−13d</span>
          <span>Today</span>
        </span>
        <span className="sr-only">
          Trained on {trace.slice(0, -1).filter(Boolean).length} of the previous 13 days.
        </span>
      </div>
      <Stat
        label="Last session"
        value={lastSession ? shortDate(lastSession.date) : '30d+'}
        sub={lastSession ? agoLabel(today, lastSession.date) : 'none in 30d'}
      />
      <Stat
        label="Sets"
        value={
          <>
            <Tick value={todaySets} />
            <span className="font-normal text-outline"> / {lastSets ?? '—'}</span>
          </>
        }
        sub={matched ? 'matched' : lastSets ? 'vs last' : 'today'}
        subTone={matched ? 'text-secondary-700' : undefined}
      />
      <Stat
        label={`Volume · ${unit}`}
        value={<Tick value={vol ? fmtVolume(vol, unit) : '0'} />}
        sub={lastVol ? `last ${fmtVolume(lastVol, unit)}` : '—'}
      />
    </div>
  )
}

function Label({ children }) {
  return (
    <span className="block font-label-sm text-[10px] uppercase tracking-wider text-outline">
      {children}
    </span>
  )
}

function Stat({ label, value, sub, subTone }) {
  return (
    <div className="min-w-0">
      <Label>{label}</Label>
      <span className="mt-0.5 block whitespace-nowrap font-data-md font-semibold text-on-surface">
        {value}
      </span>
      <span className={cn('block truncate font-data-sm text-[10px] text-outline', subTone)}>{sub}</span>
    </div>
  )
}

/* ------------------------------------------------------- add exercise */

/** A ref that is true while a pointer is pressed anywhere in the document. */
function usePointerPressing() {
  const pressing = useRef(false)
  useEffect(() => {
    const down = () => {
      pressing.current = true
    }
    const up = () => {
      pressing.current = false
    }
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', up, true)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', up, true)
    }
  }, [])
  return pressing
}

/** Combobox: suggestions filter as you type, each annotated with its last appearance in the 30-day window. */
function AddExercise({ inputRef, muscle, suggestions, taken, index, unit, onAdd }) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()
  const inputId = useId()

  const q = norm(text)
  const options = useMemo(() => {
    const list = suggestions
      .filter((name) => !taken.has(norm(name)) && (!q || norm(name).includes(q)))
      .slice(0, 6)
      .map((name) => ({ name, note: annotate(index, name, unit) ?? 'earlier', isNew: false }))
    const exact = list.some((o) => norm(o.name) === q) || taken.has(q)
    if (q && !exact) list.push({ name: text.trim(), note: 'new entry', isNew: true })
    return list
  }, [suggestions, taken, q, text, index, unit])

  const showList = open && options.length > 0
  const activeIdx = showList && active < options.length ? active : -1
  const pressing = usePointerPressing()

  const pick = (name) => {
    // A known name typed in other casing ("cable fly") keeps the casing it was logged with.
    onAdd(suggestions.find((s) => norm(s) === norm(name)) ?? name)
    setText('')
    setActive(-1)
    setOpen(false)
  }

  /**
   * The list sits in the flow, so collapsing it moves everything below it. A mouse press elsewhere
   * blurs the input on pointerdown; collapsing right then would slide the pressed control away before
   * the release and the click would be lost. Collapse once that press (and its click) is over.
   */
  const collapseOnBlur = () => {
    const later = () =>
      setTimeout(() => {
        if (document.activeElement !== inputRef.current) {
          setOpen(false)
          setActive(-1)
        }
      })
    if (!pressing.current) return later()
    const done = () => {
      document.removeEventListener('pointerup', done, true)
      document.removeEventListener('pointercancel', done, true)
      later()
    }
    document.addEventListener('pointerup', done, true)
    document.addEventListener('pointercancel', done, true)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!options.length) return
      setOpen(true)
      const len = options.length
      setActive((a) => {
        const cur = a < len ? a : -1
        if (e.key === 'ArrowDown') return cur + 1 >= len ? 0 : cur + 1
        return cur <= 0 ? len - 1 : cur - 1
      })
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (activeIdx >= 0) pick(options[activeIdx].name)
      else if (text.trim()) pick(text)
    } else if (e.key === 'Escape') {
      if (showList) {
        e.stopPropagation()
        setOpen(false)
        setActive(-1)
      } else if (text) {
        e.stopPropagation()
        setText('')
      }
    }
  }

  return (
    <div>
      <div className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          Add a {muscle.label.toLowerCase()} exercise
        </label>
        <input
          ref={inputRef}
          id={inputId}
          data-c-focus="add"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined}
          autoComplete="off"
          enterKeyHint="go"
          value={text}
          placeholder={`Add exercise, e.g. ${PLACEHOLDERS[muscle.key] ?? 'Bench press'}`}
          onChange={(e) => {
            setText(e.target.value)
            setActive(-1)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={collapseOnBlur}
          onKeyDown={onKeyDown}
          className="h-11 min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-[16px] text-on-surface transition-colors placeholder:text-outline focus:border-primary-container sm:h-10 sm:text-[13px]"
        />
        <Button
          variant="outline"
          onClick={() => pick(text)}
          disabled={!text.trim()}
          className="h-11 w-11 shrink-0 px-0 sm:h-10 sm:w-auto sm:px-3.5"
        >
          <IconPlus className="h-4 w-4" />
          <span className="max-sm:sr-only">Add</span>
        </Button>
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label={`${muscle.label} exercises used before`}
        hidden={!showList}
        className="c-drop mt-1.5 divide-y divide-outline-variant/60 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest"
      >
        {showList
          ? options.map((o, i) => (
              <li
                key={`${o.isNew ? 'new' : 'opt'}-${o.name}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === activeIdx}
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => i !== activeIdx && setActive(i)}
                onClick={() => pick(o.name)}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-1.5 sm:min-h-9',
                  i === activeIdx ? 'bg-surface-container' : 'hover:bg-surface-container-low',
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {o.isNew ? <IconPlus className="h-3.5 w-3.5 shrink-0 text-outline" /> : null}
                  <span className="truncate font-body-md text-on-surface">
                    {o.isNew ? `Add “${o.name}”` : o.name}
                  </span>
                </span>
                <span className="shrink-0 font-data-sm text-[11px] text-outline">{o.note}</span>
              </li>
            ))
          : null}
      </ul>
    </div>
  )
}


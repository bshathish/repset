import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { IconCheck, IconEdit, IconTrash } from '@/components/icons'
import { cn } from '@/lib/utils'
import { Chip, Delta, Tick } from './parts'
import {
  draftFrom,
  finePointer,
  fmtSet,
  fromUnit,
  historyBest,
  isBetter,
  loadDelta,
  pad2,
  parseLoad,
  parseReps,
  repsDelta,
  sameDraft,
  shortDate,
  stepFor,
  stepLoadValue,
  suggestNext,
  toUnit,
  topSet,
} from './lib'

const unitWord = (unit) => (unit === 'lb' ? 'lb' : 'kg')

/** Reps must be a whole number: parseReps alone reads "2.5" as 2 and would log it. */
const parseWholeReps = (text) => (/^\s*\d+\s*$/.test(String(text)) ? parseReps(text) : null)

/** Spoken form of a set: "62.5 kg × 6" / "bodyweight × 12". */
const speak = (s, unit) =>
  s ? `${s.weight_kg == null ? 'bodyweight' : `${fmtSet(s, unit).split(' × ')[0]} ${unitWord(unit)}`} × ${s.reps}` : ''

/**
 * One exercise as a set ledger: SET · PREV · LOAD · REPS · OK.
 * Logged rows edit inline; the entry row logs the next set; remaining PREV sets show as faint rows.
 */
export function ExerciseLedger({
  ex,
  position,
  unit,
  history,
  yearSets,
  actions,
  focusToken,
  animateIn,
  onRemoved,
  nameTaken,
}) {
  const prev = history?.[0] ?? null
  // PR = beats the best of the last 365 days (same window as the Exercises page) when the owner
  // passes `yearSets`; otherwise fall back to the 30-day `history`.
  const best = yearSets !== undefined ? topSet(yearSets) : historyBest(history)
  const todayTop = topSet(ex.sets)
  const prSetId = best && todayTop && isBetter(todayTop, best) ? todayTop.id : null
  const prevTop = prev ? topSet(prev.sets) : null

  const [initialIds] = useState(() => new Set(ex.sets.map((s) => s.id)))
  const [editingId, setEditingId] = useState(null)
  const [renaming, setRenaming] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const sectionRef = useRef(null)
  const entryLoadRef = useRef(null)
  const nameBtnRef = useRef(null)
  const keepRef = useRef(null)

  // Requested focus (new exercise, "load last session", duplicate name typed).
  useEffect(() => {
    if (!focusToken) return
    if (focusToken.focus && entryLoadRef.current) entryLoadRef.current.focus()
    else sectionRef.current?.focus()
  }, [focusToken])

  useEffect(() => {
    if (confirming) keepRef.current?.focus()
  }, [confirming])

  const closeEdit = (setId) => {
    setEditingId(null)
    requestAnimationFrame(() =>
      sectionRef.current?.querySelector(`[data-set-id="${setId}"]`)?.focus({ preventScroll: true }),
    )
  }

  const focusAfterRowChange = () =>
    requestAnimationFrame(() =>
      (finePointer() ? entryLoadRef.current : nameBtnRef.current)?.focus({ preventScroll: true }),
    )

  const ghosts = prev ? prev.sets.slice(ex.sets.length + 1) : []
  const tally = (
    <>
      <Tick value={ex.sets.length} className="font-semibold text-on-surface" />
      <span className="text-outline">
        {prev ? ` / ${prev.sets.length} sets` : ex.sets.length === 1 ? ' set' : ' sets'}
      </span>
    </>
  )

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-label={ex.name}
      className={cn(
        'rounded-lg border border-outline-variant bg-surface-container-lowest',
        animateIn && 'c-row-in',
      )}
    >
      <header className="flex items-start gap-2.5 px-3 pb-2 pt-2.5">
        <span className="w-6 shrink-0 pt-[3px] font-data-sm text-outline">{pad2(position)}</span>
        <div className="min-w-0 flex-1">
          {renaming ? (
            <RenameField
              name={ex.name}
              onDone={(next) => {
                // Adding already refuses a name used today; renaming onto one is refused too.
                if (next && next !== ex.name && !nameTaken?.(next, ex.id))
                  actions.renameExercise({ id: ex.id, name: next })
                setRenaming(false)
                // Back to the name only if focus left with the field (Enter / Esc) — a blur from
                // clicking or tabbing to another control must not pull focus back here.
                requestAnimationFrame(() => {
                  const a = document.activeElement
                  if (!a || a === document.body) nameBtnRef.current?.focus()
                })
              }}
            />
          ) : (
            <h3 className="min-w-0">
              <button
                ref={nameBtnRef}
                type="button"
                onClick={() => setRenaming(true)}
                aria-label={`Rename ${ex.name}`}
                className="group/name relative inline-flex max-w-full items-start gap-1.5 rounded text-left font-headline-sm text-on-surface transition-colors after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:text-primary-container"
              >
                <span className="min-w-0 break-words">{ex.name}</span>
                <IconEdit className="mt-[4px] h-3.5 w-3.5 shrink-0 text-outline-variant transition-colors group-hover/name:text-outline" />
              </button>
            </h3>
          )}
          {/* Two unbreakable chunks separated by space, not a dot, so a wrap never strands a "·". */}
          <p className="mt-0.5 flex flex-wrap gap-x-3 font-data-sm text-[11px] text-outline">
            <span className="whitespace-nowrap text-on-surface-variant sm:hidden">{tally}</span>
            <span className="whitespace-nowrap">
              {prev ? (
                <>
                  Prev {shortDate(prev.date)} <span aria-hidden="true">·</span> top {fmtSet(prevTop, unit)}
                </>
              ) : (
                'None in last 30 days'
              )}
            </span>
          </p>
        </div>
        <span className="hidden shrink-0 pt-[3px] font-data-sm text-on-surface sm:block">{tally}</span>
        <button
          type="button"
          onClick={() => {
            if (ex.sets.length === 0) {
              actions.removeExercise(ex.id)
              onRemoved()
            } else setConfirming(true)
          }}
          aria-label={`Remove ${ex.name}`}
          className="-mr-1.5 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-outline sm:-mt-1.5 sm:h-9 sm:w-9 transition-colors hover:bg-surface-container hover:text-tertiary-600"
        >
          <IconTrash className="h-4 w-4" />
        </button>
      </header>

      {confirming ? (
        <div
          role="group"
          aria-label={`Confirm removing ${ex.name}`}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              setConfirming(false)
              requestAnimationFrame(() => nameBtnRef.current?.focus())
            }
          }}
          className="c-fade mx-3 mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-tertiary-200 bg-tertiary-fixed/30 px-3 py-2"
        >
          <span className="font-body-sm text-on-surface">
            Remove this exercise and its {ex.sets.length} logged {ex.sets.length === 1 ? 'set' : 'sets'}?
          </span>
          <span className="flex gap-1.5">
            <Button
              ref={keepRef}
              size="sm"
              variant="ghost"
              onClick={() => {
                setConfirming(false)
                requestAnimationFrame(() => nameBtnRef.current?.focus())
              }}
            >
              Keep
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                actions.removeExercise(ex.id)
                onRemoved()
              }}
            >
              Remove
            </Button>
          </span>
        </div>
      ) : null}

      <div className="border-t border-outline-variant">
        <div
          aria-hidden="true"
          className="c-set-grid bg-surface-container-low px-2.5 py-1.5 font-data-sm text-[10px] uppercase tracking-wider text-outline sm:px-3 sm:text-[11px]"
        >
          <span>Set</span>
          <span>Prev</span>
          <span className="text-center">Load · {unitWord(unit)}</span>
          <span className="text-center">Reps</span>
          <span className="text-center">OK</span>
        </div>
        <ol aria-label={`${ex.name} sets`} className="divide-y divide-outline-variant/70">
          {ex.sets.map((s, i) => {
            const prevSet = prev?.sets[i] ?? null
            return editingId === s.id ? (
              <EditRow
                key={s.id}
                n={i + 1}
                set={s}
                prevSet={prevSet}
                unit={unit}
                onSave={(reps, weightKg) => {
                  if (reps !== s.reps || weightKg !== s.weight_kg)
                    actions.updateSet({ id: s.id, reps, weightKg })
                  closeEdit(s.id)
                }}
                onCancel={() => closeEdit(s.id)}
                onDelete={() => {
                  actions.deleteSet(s.id)
                  setEditingId(null)
                  focusAfterRowChange()
                }}
              />
            ) : (
              <LoggedRow
                key={s.id}
                n={i + 1}
                set={s}
                prevSet={prevSet}
                unit={unit}
                pr={s.id === prSetId}
                isNew={!initialIds.has(s.id)}
                onEdit={() => setEditingId(s.id)}
              />
            )
          })}
          <EntryRow
            key="entry"
            ex={ex}
            prevSets={prev?.sets ?? null}
            unit={unit}
            loadRef={entryLoadRef}
            onLog={(reps, weightKg) => actions.addSet({ exerciseId: ex.id, reps, weightKg })}
          />
          {ghosts.map((p, i) => {
            const n = ex.sets.length + 2 + i
            return (
              <li
                key={`ghost-${n}`}
                className="c-set-grid min-h-8 px-2.5 py-0.5 sm:px-3"
              >
                <span aria-hidden="true" className="font-data-sm text-outline/60">{pad2(n)}</span>
                <span aria-hidden="true" className="whitespace-nowrap font-data-sm text-outline/80">
                  {fmtSet(p, unit)}
                </span>
                <span aria-hidden="true" className="text-center font-data-sm text-outline-variant">·</span>
                <span aria-hidden="true" className="text-center font-data-sm text-outline-variant">·</span>
                <span aria-hidden="true" className="flex justify-center">
                  <span className="h-5 w-5 rounded border border-dashed border-outline-variant" />
                </span>
                <span className="sr-only">
                  Set {pad2(n)} not logged yet; previous {speak(p, unit)}.
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ rows */

function LoggedRow({ n, set, prevSet, unit, pr, isNew, onEdit }) {
  const ld = loadDelta(set, prevSet, unit)
  const rd = repsDelta(set, prevSet)
  return (
    <li className={cn(isNew && 'c-row-in', pr && 'bg-secondary-fixed/25')}>
      <button
        type="button"
        data-set-id={set.id}
        onClick={onEdit}
        aria-label={`Set ${pad2(n)}: ${speak(set, unit)}${prevSet ? `, previous ${speak(prevSet, unit)}` : ''}${pr ? ', personal record' : ''}. Edit`}
        className="c-set-grid min-h-11 w-full px-2.5 py-1.5 text-left transition-colors hover:bg-surface-container-low focus-visible:outline-offset-[-2px] sm:min-h-10 sm:px-3"
      >
        <span className={cn('flex items-center gap-1 font-data-sm', pr ? 'font-semibold text-secondary-700' : 'text-outline')}>
          {pad2(n)}
          {pr ? (
            <span className="c-fade-late rounded-[3px] bg-secondary px-1 font-label-sm text-[9px] leading-[14px] text-on-secondary">
              PR
            </span>
          ) : null}
        </span>
        <span className="whitespace-nowrap font-data-sm text-outline">{prevSet ? fmtSet(prevSet, unit) : '—'}</span>
        <span className="whitespace-nowrap text-center">
          <span className="relative font-data-md text-on-surface">
            {fmtSet(set, unit).split(' × ')[0]}
            <Delta value={ld} kind="load" />
          </span>
        </span>
        <span className="whitespace-nowrap text-center">
          <span className="relative font-data-md text-on-surface">
            {set.reps}
            <Delta value={rd} kind="reps" />
          </span>
        </span>
        <span className="flex justify-center">
          <span
            className={cn(
              'flex h-6 w-6 items-center justify-center rounded',
              pr ? 'bg-secondary text-on-secondary' : 'bg-secondary-fixed text-on-secondary-fixed-variant',
            )}
          >
            <IconCheck className="h-3.5 w-3.5" />
          </span>
        </span>
      </button>
    </li>
  )
}

function EditRow({ n, set, prevSet, unit, onSave, onCancel, onDelete }) {
  const [initial] = useState(() => draftFrom(set, unit))
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState(null)
  const loadRef = useRef(null)
  const repsRef = useRef(null)
  const hintId = useId()

  useEffect(() => {
    const el = draft.bw ? repsRef.current : loadRef.current
    el?.focus()
    el?.select()
    // Focus only when the row opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const save = () => {
    const reps = parseWholeReps(draft.reps)
    const load = draft.bw ? null : parseLoad(draft.load)
    if (!draft.bw && load == null) {
      setError('Enter a load, or mark BW')
      loadRef.current?.focus()
      return
    }
    if (reps == null) {
      setError('Enter reps')
      repsRef.current?.focus()
      return
    }
    // An untouched load keeps its stored value exactly — re-deriving it from the display string
    // (lb rounding, half-pound snapping) would silently rewrite the weight on a reps-only edit.
    const loadUntouched = draft.bw === initial.bw && draft.load.trim() === initial.load.trim()
    onSave(reps, loadUntouched ? set.weight_kg : load == null ? null : fromUnit(load, unit))
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault()
      if (!e.repeat) save()
    } else if (e.key === 'Escape') {
      e.stopPropagation()
      onCancel()
    }
  }

  return (
    <li className="c-fade bg-surface-container-low" onKeyDown={onKeyDown}>
      <div className="c-set-grid px-2.5 pt-2 sm:px-3">
        <span className="font-data-sm font-semibold text-on-surface">{pad2(n)}</span>
        <span className="whitespace-nowrap font-data-sm text-outline">{prevSet ? fmtSet(prevSet, unit) : '—'}</span>
        <input
          ref={loadRef}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="done"
          aria-label={`Load in ${unitWord(unit)}, set ${pad2(n)}`}
          aria-describedby={hintId}
          aria-invalid={error?.startsWith('Enter a load') || undefined}
          value={draft.bw ? '' : draft.load}
          placeholder={draft.bw ? 'BW' : '—'}
          onChange={(e) => {
            setError(null)
            setDraft((d) => ({ ...d, load: e.target.value, bw: e.target.value.trim() === '' ? d.bw : false }))
          }}
          className={cn(
            'h-10 w-full min-w-0 rounded-md border border-outline-variant bg-surface-container-lowest px-1 text-center font-mono text-[16px] tabular-nums text-on-surface focus-visible:outline-offset-0 sm:h-9 sm:text-[14px]',
            draft.bw ? 'placeholder:font-semibold placeholder:text-on-surface' : 'placeholder:text-outline',
          )}
        />
        <input
          ref={repsRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="done"
          aria-label={`Reps, set ${pad2(n)}`}
          aria-describedby={hintId}
          aria-invalid={error === 'Enter reps' || undefined}
          value={draft.reps}
          onChange={(e) => {
            setError(null)
            setDraft((d) => ({ ...d, reps: e.target.value }))
          }}
          className="h-10 w-full min-w-0 rounded-md border border-outline-variant bg-surface-container-lowest px-1 text-center font-mono text-[16px] tabular-nums text-on-surface focus-visible:outline-offset-0 sm:h-9 sm:text-[14px]"
        />
        <span className="flex justify-center">
          <button
            type="button"
            onClick={save}
            aria-label={`Save set ${pad2(n)}`}
            className="flex h-10 w-10 items-center justify-center rounded-md bg-primary-container text-on-primary transition-colors hover:bg-primary-700 sm:h-9 sm:w-9"
          >
            <IconCheck className="h-4 w-4" />
          </button>
        </span>
      </div>
      <div className="c-set-grid px-2.5 pb-2 pt-1.5 sm:px-3">
        <div className="flex flex-wrap items-center gap-1.5 [grid-column:2/-1]">
          <Chip
            pressed={draft.bw}
            onClick={() => {
              setError(null)
              setDraft((d) => ({ ...d, bw: !d.bw }))
            }}
            aria-label="BW (bodyweight, no load)"
          >
            BW
          </Chip>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex h-9 items-center gap-1 rounded-md px-2 font-label-sm text-tertiary-600 transition-colors hover:bg-tertiary-fixed/50 sm:h-7"
          >
            <IconTrash className="h-3.5 w-3.5" />
            Delete set
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 items-center rounded-md px-2 font-label-sm text-on-surface-variant transition-colors hover:bg-surface-container sm:h-7"
          >
            Cancel
          </button>
          <span id={hintId} className={cn('ml-auto font-data-sm text-[10px]', error ? 'text-tertiary-600' : 'hidden text-outline sm:inline')} aria-live="polite">
            {error ?? 'Enter saves · Esc cancels'}
          </span>
        </div>
      </div>
    </li>
  )
}

/**
 * The next-set entry row. Pre-filled from PREV for this set number (else the last logged set).
 * Enter in LOAD → REPS, Enter in REPS logs and returns to LOAD. ↑/↓ step the focused field.
 */
function EntryRow({ ex, prevSets, unit, loadRef, onLog }) {
  const n = ex.sets.length + 1
  const prevSet = prevSets?.[ex.sets.length] ?? null
  const lastLogged = ex.sets[ex.sets.length - 1] ?? null
  const suggestion = suggestNext(prevSets, ex.sets)
  const sugKey = `${n}|${unit}|${suggestion ? fmtSet(suggestion.set, unit) : ''}`

  const [state, setState] = useState(() => ({ key: sugKey, draft: draftFrom(suggestion?.set, unit), dirty: false }))
  if (state.key !== sugKey && !state.dirty) {
    setState({ key: sugKey, draft: draftFrom(suggestion?.set, unit), dirty: false })
  }
  const draft = state.draft
  const [error, setError] = useState(null)
  const repsRef = useRef(null)
  const hintId = useId()

  const prevDraft = prevSet ? draftFrom(prevSet, unit) : null
  const lastDraft = lastLogged ? draftFrom(lastLogged, unit) : null
  const showLast = lastDraft && !(prevDraft && sameDraft(prevDraft, lastDraft))

  const edit = (patch) => {
    setError(null)
    setState((s) => ({ ...s, draft: { ...s.draft, ...patch }, dirty: true }))
  }
  const fill = (d) => {
    setError(null)
    setState((s) => ({ ...s, draft: d, dirty: true }))
  }

  const step = stepFor(unit)
  const stepLoad = (dir) => {
    const cur = draft.bw ? null : parseLoad(draft.load)
    if (cur == null) {
      if (dir > 0) edit({ load: String(step), bw: false })
      return
    }
    const next = stepLoadValue(cur, dir, step)
    if (next > 0) edit({ load: String(next), bw: false })
  }
  const stepReps = (dir) => {
    const cur = parseReps(draft.reps) ?? 0
    if (cur + dir >= 1) edit({ reps: String(cur + dir) })
  }

  const commit = (fromKeyboard) => {
    const reps = parseWholeReps(draft.reps)
    const load = draft.bw ? null : parseLoad(draft.load)
    if (!draft.bw && load == null) {
      setError('Enter a load, or tap BW')
      loadRef.current?.focus()
      return
    }
    if (reps == null) {
      setError('Enter reps')
      repsRef.current?.focus()
      return
    }
    const srcKg = draft.kg ?? null
    const copied = !draft.bw && srcKg != null && draft.load.trim() === String(toUnit(srcKg, unit))
    onLog(reps, load == null ? null : copied ? srcKg : fromUnit(load, unit))
    setError(null)
    setState((s) => ({ ...s, dirty: false }))
    if (fromKeyboard || finePointer()) {
      requestAnimationFrame(() => {
        loadRef.current?.focus({ preventScroll: true })
        loadRef.current?.select()
        loadRef.current?.closest('li')?.scrollIntoView({ block: 'nearest' })
      })
    }
  }

  // A held Enter auto-repeats: act on the first press only, or it would log a set every two repeats.
  const loadKeys = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (e.repeat) return
      repsRef.current?.focus()
      repsRef.current?.select()
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      stepLoad(e.key === 'ArrowUp' ? 1 : -1)
    }
  }
  const repsKeys = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) commit(true)
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      stepReps(e.key === 'ArrowUp' ? 1 : -1)
    }
  }

  return (
    <li className="bg-surface-container-low/70">
      <div className="c-entry px-2.5 py-2.5 sm:px-3">
        <span className="c-e-set font-data-sm font-semibold text-on-surface">
          {pad2(n)}
          <span className="block font-label-sm text-[9px] font-medium uppercase tracking-wider text-outline max-sm:hidden">
            Next
          </span>
        </span>
        <span className="c-e-prev whitespace-nowrap font-data-sm text-outline">
          <span className="sm:hidden">Next set{prevSet ? ' · prev ' : ''}</span>
          {prevSet ? fmtSet(prevSet, unit) : <span className="max-sm:hidden">—</span>}
        </span>

        <div className="c-e-fields grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 sm:grid-cols-2 sm:gap-2">
          <StepField
            inputRef={loadRef}
            focusTarget
            label={`Load in ${unitWord(unit)}, set ${pad2(n)}`}
            stepLabel={`${step} ${unitWord(unit)}`}
            inputMode="decimal"
            enterKeyHint="next"
            value={draft.bw ? '' : draft.load}
            placeholder={draft.bw ? 'BW' : '—'}
            strongPlaceholder={draft.bw}
            invalid={error?.startsWith('Enter a load')}
            describedBy={hintId}
            onChange={(v) => edit(v.trim() === '' ? { load: v } : { load: v, bw: false })}
            onKeyDown={loadKeys}
            onStep={stepLoad}
            canDecrease={!draft.bw && (parseLoad(draft.load) ?? 0) > step}
          />
          <span aria-hidden="true" className="font-data-sm text-outline-variant sm:hidden">×</span>
          <StepField
            inputRef={repsRef}
            label={`Reps, set ${pad2(n)}`}
            stepLabel="1 rep"
            inputMode="numeric"
            enterKeyHint="done"
            value={draft.reps}
            placeholder="—"
            invalid={error === 'Enter reps'}
            describedBy={hintId}
            onChange={(v) => edit({ reps: v })}
            onKeyDown={repsKeys}
            onStep={stepReps}
            canDecrease={(parseReps(draft.reps) ?? 0) > 1}
          />
        </div>

        <div className="c-e-tools flex min-w-0 flex-wrap items-center gap-1.5">
          <Chip
            pressed={draft.bw}
            onClick={() => edit({ bw: !draft.bw })}
            aria-label="BW (bodyweight, no load)"
          >
            BW
          </Chip>
          {prevDraft ? (
            <Chip
              pressed={sameDraft(draft, prevDraft)}
              onClick={() => fill(prevDraft)}
              aria-label={`Same as previous set ${pad2(n)}: ${speak(prevSet, unit)}`}
              title={`Fill with PREV · ${fmtSet(prevSet, unit)}`}
            >
              Prev
            </Chip>
          ) : null}
          {showLast ? (
            <Chip
              pressed={sameDraft(draft, lastDraft)}
              onClick={() => fill(lastDraft)}
              aria-label={`Same as last logged set: ${speak(lastLogged, unit)}`}
              title={`Fill with last logged · ${fmtSet(lastLogged, unit)}`}
            >
              Last
            </Chip>
          ) : null}
          <span
            id={hintId}
            aria-live="polite"
            className={cn('font-data-sm text-[10px]', error ? 'text-tertiary-600' : 'sr-only')}
          >
            {error ?? `Arrow keys adjust by ${step} ${unitWord(unit)} or 1 rep.`}
          </span>
        </div>

        <div className="c-e-ok flex justify-end sm:justify-center">
          <button
            type="button"
            // detail > 1: second click of a double-click — one set, not two.
            onClick={(e) => e.detail > 1 || commit(false)}
            aria-label={`Log set ${pad2(n)}`}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary-container px-4 text-on-primary transition-colors hover:bg-primary-700 active:bg-primary-800 sm:h-9 sm:w-9 sm:justify-center sm:px-0"
          >
            <IconCheck className="h-4 w-4" />
            <span className="font-label-md sm:hidden">Log set</span>
          </button>
        </div>
      </div>
    </li>
  )
}

/**
 * [−][ input ][+] — steppers are touch conveniences (keyboard users get ↑/↓), so they skip the tab order.
 * No unit suffix inside: the column header carries it, and the value stays centred on the column axis.
 * The focus ring is drawn around the whole field (same colour and offset as the global ring).
 */
function StepField({
  inputRef,
  focusTarget,
  label,
  stepLabel,
  inputMode,
  enterKeyHint,
  value,
  placeholder,
  strongPlaceholder,
  invalid,
  describedBy,
  onChange,
  onKeyDown,
  onStep,
  canDecrease,
}) {
  // With a mouse, hand focus back to the field: Enter then acts on it (→ reps / log) instead of
  // stepping again, and a − that disables itself can't drop focus to <body>. Touch keeps the
  // keyboard down (no refocus).
  const press = (dir) => {
    onStep(dir)
    if (finePointer()) inputRef.current?.focus({ preventScroll: true })
  }
  return (
    <div
      className={cn(
        'flex h-11 min-w-0 items-stretch rounded-lg border bg-surface-container-lowest sm:h-9',
        'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primary-container',
        invalid ? 'border-tertiary-400' : 'border-outline-variant',
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        onClick={() => press(-1)}
        disabled={!canDecrease}
        aria-label={`Decrease by ${stepLabel}`}
        className="flex w-10 shrink-0 items-center justify-center rounded-l-[13px] font-data-md text-outline transition-colors hover:bg-surface-container hover:text-on-surface active:bg-surface-container-high disabled:opacity-35 sm:w-8"
      >
        −
      </button>
      <input
        ref={inputRef}
        data-c-focus={focusTarget ? 'entry' : undefined}
        type="text"
        inputMode={inputMode}
        enterKeyHint={enterKeyHint}
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className={cn(
          'w-full min-w-0 flex-1 bg-transparent text-center font-mono text-[16px] font-medium tabular-nums text-on-surface focus-visible:outline-none sm:text-[14px]',
          strongPlaceholder ? 'placeholder:font-semibold placeholder:text-on-surface' : 'placeholder:text-outline',
        )}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => press(1)}
        aria-label={`Increase by ${stepLabel}`}
        className="flex w-10 shrink-0 items-center justify-center rounded-r-[13px] font-data-md text-outline transition-colors hover:bg-surface-container hover:text-on-surface active:bg-surface-container-high sm:w-8"
      >
        +
      </button>
    </div>
  )
}

function RenameField({ name, onDone }) {
  const [value, setValue] = useState(name)
  const done = useRef(false)
  const finish = (next) => {
    if (done.current) return
    done.current = true
    onDone(next)
  }
  return (
    <input
      autoFocus
      aria-label="Exercise name"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={() => finish(value.trim())}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          finish(value.trim())
        } else if (e.key === 'Escape') {
          e.stopPropagation()
          finish(null)
        }
      }}
      className="h-10 w-full rounded-md border border-primary-container bg-surface-container-lowest px-2 font-sans text-[16px] font-semibold text-on-surface sm:h-8 sm:text-[15px]"
    />
  )
}

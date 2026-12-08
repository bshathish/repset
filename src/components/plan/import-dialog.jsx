import { useMemo, useState } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { FormError } from '@/components/plan/fields'
import { saveErrorText, useImportPlan } from '@/hooks/use-plan'
import { dayLabel, groupKey, JSON_EXAMPLE, parsePlanJson, planImport, planKey, SPLITS } from '@/lib/plan'
import { MUSCLE_KEYS } from '@/lib/muscles'

const count = (n) => `${n} exercise${n === 1 ? '' : 's'}`

export function ImportDialog({ open, plan, ownSplits, onClose }) {
  // While set, the dialog asks what to do about exercises or splits that already exist.
  const [clash, setClash] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState(null)
  const { success } = useToast()
  const importPlan = useImportPlan()

  const close = () => {
    setClash(null)
    setText('')
    setError(null)
    onClose()
  }

  const apply = async (result) => {
    setError(null)
    try {
      await importPlan.mutateAsync(result)
    } catch (err) {
      setError(saveErrorText(err))
      return
    }
    const parts = [
      result.added && `${result.added} added`,
      result.updated && `${result.updated} updated`,
      result.removed.length && `${result.removed.length} removed`,
    ].filter(Boolean)
    success('Plan imported', parts.join(', '))
    close()
  }

  const start = (items) => {
    const merge = planImport(items, plan, 'merge')
    if (merge.overlap.length) setClash({ items, merge, replace: planImport(items, plan, 'replace') })
    else apply(merge)
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={clash ? 'Already in your plan' : 'Import exercises'}
      description={clash ? null : 'Paste JSON or choose a .json file to add many exercises at once.'}
    >
      {clash ? (
        <ClashStep
          clash={clash}
          error={error}
          pending={importPlan.isPending}
          onBack={() => {
            setClash(null)
            setError(null)
          }}
          onApply={apply}
        />
      ) : (
        <InputStep
          text={text}
          setText={setText}
          ownSplits={ownSplits}
          error={error}
          setError={setError}
          pending={importPlan.isPending}
          onImport={start}
        />
      )}
    </Dialog>
  )
}

function InputStep({ text, setText, ownSplits, error, setError, pending, onImport }) {
  const { items, errors } = useMemo(() => parsePlanJson(text, ownSplits), [text, ownSplits])

  const onFile = async (e) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      setText(await file.text())
      setError(null)
    } catch {
      setError("Couldn't read that file.")
    }
    input.value = '' // so choosing the same file again after fixing it still fires
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 font-label-md text-on-surface transition-colors hover:bg-surface-container focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary-container">
          Choose file
          <input type="file" accept=".json,application/json" onChange={onFile} className="sr-only" />
        </label>
        {text ? (
          <Button variant="ghost" onClick={() => setText('')}>
            Clear
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => setText(JSON_EXAMPLE)}>
            Fill in an example
          </Button>
        )}
      </div>

      <textarea
        aria-label="JSON to import"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setError(null)
        }}
        placeholder={JSON_EXAMPLE}
        rows={11}
        spellCheck={false}
        className="w-full resize-y rounded-lg border border-outline-variant bg-surface-container-low p-3 font-data-sm text-on-surface placeholder:text-outline/70 focus:border-primary-container focus:outline-none"
      />

      <details className="font-body-sm text-on-surface-variant">
        <summary className="cursor-pointer font-label-md text-on-surface">Accepted values</summary>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="font-data-sm">day</dt>
          <dd>Monday to Sunday, or a list such as ["Monday", "Thursday"]</dd>
          <dt className="font-data-sm">split</dt>
          <dd>{SPLITS.join(', ')}, or any name of your own</dd>
          <dt className="font-data-sm">muscle</dt>
          <dd>{MUSCLE_KEYS.join(', ')}, other</dd>
          <dt className="font-data-sm">rest</dt>
          <dd>Either "rest_minute" (such as 2 or 1.5) or "rest_seconds" (such as 90), not both</dd>
        </dl>
      </details>

      {errors.length ? (
        <div role="alert" className="rounded-lg bg-error-container px-3 py-2 font-body-sm text-on-error-container">
          <p className="font-medium">Fix these to import:</p>
          <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-4">
            {errors.map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <FormError>{error}</FormError>

      <div className="flex justify-end">
        <Button
          disabled={!items.length || errors.length > 0}
          loading={pending}
          onClick={() => onImport(items)}
        >
          {items.length && !errors.length ? `Import ${count(items.length)}` : 'Import'}
        </Button>
      </div>
    </div>
  )
}

function ClashStep({ clash, error, pending, onBack, onApply }) {
  const { items, merge, replace } = clash
  const groups = useMemo(() => {
    const incoming = new Set(items.map(planKey))
    const out = new Map()
    for (const row of merge.overlap) {
      const k = groupKey(row)
      if (!out.has(k)) out.set(k, { title: `${dayLabel(row.day)} · ${row.split}`, same: [], others: [] })
      out.get(k)[incoming.has(planKey(row)) ? 'same' : 'others'].push(row.name)
    }
    return [...out.values()]
  }, [items, merge])

  return (
    <div className="flex flex-col gap-4">
      <p className="font-body-md text-on-surface-variant">
        Some of these exercises or splits already exist. Do you want to replace them, or add and update?
      </p>
      <ul className="flex flex-col divide-y divide-outline-variant rounded-lg border border-outline-variant">
        {groups.map((g) => (
          <li key={g.title} className="px-3 py-2">
            <div className="font-label-md text-on-surface">{g.title}</div>
            {g.same.length ? (
              <div className="font-body-sm text-on-surface-variant">
                Also in the import: {g.same.join(', ')}
              </div>
            ) : null}
            {g.others.length ? (
              <div className="font-body-sm text-on-surface-variant">
                Only in your plan: {g.others.join(', ')}
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="grid gap-2 sm:grid-cols-2">
        <Choice
          title="Add and update"
          detail={`Adds ${merge.added}, updates ${merge.updated}. Nothing is removed.`}
          disabled={pending}
          onClick={() => onApply(merge)}
        />
        <Choice
          title="Replace"
          detail={`Adds ${replace.added}, updates ${replace.updated}, removes ${replace.removed.length} from the splits above. Logged workouts stay.`}
          disabled={pending}
          onClick={() => onApply(replace)}
        />
      </div>
      <FormError>{error}</FormError>
      <div>
        <Button variant="ghost" onClick={onBack} disabled={pending}>
          Back
        </Button>
      </div>
    </div>
  )
}

function Choice({ title, detail, ...rest }) {
  return (
    <button
      type="button"
      className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-left transition-colors hover:border-primary-container hover:bg-surface-container-low disabled:opacity-50"
      {...rest}
    >
      <span className="block font-headline-sm text-on-surface">{title}</span>
      <span className="mt-0.5 block font-body-sm text-on-surface-variant">{detail}</span>
    </button>
  )
}

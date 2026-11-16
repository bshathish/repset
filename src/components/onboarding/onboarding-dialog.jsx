import { useMemo, useState } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useProfile, useUpdateProfile } from '@/hooks/use-profile'
import { bmrMethod, computeBmr, isProfileCompleteForEnergy } from '@/lib/energy'
import { cn, kgToLb, lbToKg } from '@/lib/utils'

/**
 * Shows automatically for signed-in users whose profile hasn't been onboarded.
 * Writes to the same columns as the Body Composition card in Settings.
 */
export function OnboardingDialog() {
  const { data: profile } = useProfile()
  const update = useUpdateProfile()

  const open = !!profile && profile.onboarded_at == null
  const unit = profile?.unit ?? 'kg'

  const [sex, setSex] = useState('')
  const [birthYear, setBirthYear] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [bodyFat, setBodyFat] = useState('')
  const [goal, setGoal] = useState('maintain')

  const parsedWeightKg = useMemo(() => {
    const n = parseFloat(weight)
    if (!Number.isFinite(n) || n <= 0) return null
    return unit === 'kg' ? n : lbToKg(n)
  }, [weight, unit])

  const preview = {
    sex: sex || null,
    birth_year: birthYear === '' ? null : parseInt(birthYear, 10),
    height_cm: height === '' ? null : parseFloat(height),
    weight_kg: parsedWeightKg,
    body_fat_pct: bodyFat === '' ? null : parseFloat(bodyFat),
  }
  const previewBmr = computeBmr(preview)
  const previewMethod = bmrMethod(preview)
  const ready = isProfileCompleteForEnergy(preview)

  const canSubmit = parsedWeightKg != null && height !== '' && birthYear !== '' && sex

  const complete = (payload) => {
    update.mutate({
      ...payload,
      onboarded_at: new Date().toISOString(),
    })
  }

  const skip = () => complete({})

  const save = (e) => {
    e.preventDefault()
    if (!canSubmit) return
    complete({
      sex,
      birth_year: parseInt(birthYear, 10),
      height_cm: parseFloat(height),
      weight_kg: parsedWeightKg,
      body_fat_pct: bodyFat === '' ? null : parseFloat(bodyFat),
      activity_goal: goal,
    })
  }

  return (
    <Dialog
      open={open}
      onClose={skip}
      title="Set up your body stats"
      tag="One-time"
      description="Takes 30 seconds. Powers accurate BMR, TDEE, and net calorie math on the Energy page."
    >
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 p-3 rounded-lg bg-surface-container-low border border-outline-variant">
          <div>
            <span className="font-label-sm text-outline uppercase tracking-wider">
              Estimated BMR
            </span>
            <div className="font-data-md text-on-surface font-semibold mt-0.5">
              {previewBmr != null ? `${previewBmr.toLocaleString()} kcal` : '—'}
            </div>
            <span className="font-label-sm text-outline">{previewMethod}</span>
          </div>
          <div className={cn(
            'px-2 py-0.5 rounded-full font-label-sm font-medium',
            ready
              ? 'bg-secondary-fixed text-on-secondary-fixed-variant'
              : 'bg-surface-container text-outline',
          )}>
            {ready ? 'Ready' : 'Fill the four required fields'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Sex" required>
            <div className="inline-flex p-0.5 rounded-lg bg-surface-container border border-outline-variant w-full">
              {['male', 'female'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSex(s)}
                  className={cn(
                    'flex-1 px-3 h-8 rounded font-label-md transition-colors capitalize',
                    sex === s
                      ? 'bg-surface-container-lowest text-on-surface'
                      : 'text-on-surface-variant hover:text-on-surface',
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Birth year" required>
            <Num value={birthYear} onChange={setBirthYear} placeholder="1995" />
          </Field>
          <Field label={`Weight (${unit})`} required>
            <Num
              value={weight}
              onChange={setWeight}
              placeholder={unit === 'kg' ? '78.0' : '172.0'}
              step="0.1"
              suffix={unit}
            />
          </Field>
          <Field label="Height (cm)" required>
            <Num value={height} onChange={setHeight} placeholder="178" step="0.1" suffix="cm" />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Body fat %" hint="Optional · more accurate BMR">
            <Num value={bodyFat} onChange={setBodyFat} placeholder="14" step="0.1" suffix="%" />
          </Field>
          <Field label="Goal" hint="Shapes your intake target">
            <div className="inline-flex p-0.5 rounded-lg bg-surface-container border border-outline-variant w-full">
              {[
                { key: 'cut', label: 'Cut' },
                { key: 'maintain', label: 'Maintain' },
                { key: 'bulk', label: 'Bulk' },
              ].map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setGoal(g.key)}
                  className={cn(
                    'flex-1 px-2 h-8 rounded font-label-sm transition-colors',
                    goal === g.key
                      ? 'bg-surface-container-lowest text-on-surface'
                      : 'text-on-surface-variant hover:text-on-surface',
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant/60">
          <button
            type="button"
            onClick={skip}
            className="font-label-md text-outline hover:text-on-surface transition-colors underline-offset-2 hover:underline"
            disabled={update.isPending}
          >
            Skip for now
          </button>
          <Button type="submit" variant="primary" disabled={!canSubmit} loading={update.isPending}>
            Save and continue
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function Field({ label, hint, required, children }) {
  return (
    <label className="flex flex-col gap-1 min-w-0">
      <span className="font-label-md text-on-surface flex items-center gap-1.5">
        {label}
        {required ? <span className="text-tertiary-500">·</span> : null}
      </span>
      {children}
      {hint ? <span className="font-label-sm text-outline">{hint}</span> : null}
    </label>
  )
}

function Num({ value, onChange, placeholder, step, suffix }) {
  return (
    <div className="relative">
      <input
        type="number"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        step={step}
        className="w-full h-9 bg-surface-container-lowest border border-outline-variant rounded-lg pl-3 pr-10 font-data-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container transition-colors"
      />
      {suffix ? (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-data-sm text-outline">
          {suffix}
        </span>
      ) : null}
    </div>
  )
}

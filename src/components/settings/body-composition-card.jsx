import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useProfile, useUpdateProfile } from '@/hooks/use-profile'
import { useToast } from '@/components/ui/toast'
import { bmrMethod, computeBmr, isProfileCompleteForEnergy } from '@/lib/energy'
import { cn, kgToLb, lbToKg } from '@/lib/utils'

const GOALS = [
  { key: 'cut', label: 'Cut', hint: '-300 kcal' },
  { key: 'maintain', label: 'Maintain', hint: '≈ TDEE' },
  { key: 'bulk', label: 'Bulk', hint: '+300 kcal' },
]

export function BodyCompositionCard() {
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const { success } = useToast()
  const unit = profile?.unit ?? 'kg'

  const [sex, setSex] = useState(profile?.sex ?? '')
  const [birthYear, setBirthYear] = useState(profile?.birth_year ?? '')
  const [height, setHeight] = useState(profile?.height_cm ?? '')
  const [weight, setWeight] = useState(() => {
    if (profile?.weight_kg == null) return ''
    return unit === 'kg' ? profile.weight_kg : kgToLbUtil(profile.weight_kg)
  })
  const [bodyFat, setBodyFat] = useState(profile?.body_fat_pct ?? '')
  const [goal, setGoal] = useState(profile?.activity_goal ?? 'maintain')
  const [intakeTarget, setIntakeTarget] = useState(profile?.intake_target_kcal ?? '')

  useEffect(() => {
    if (!profile) return
    setSex(profile.sex ?? '')
    setBirthYear(profile.birth_year ?? '')
    setHeight(profile.height_cm ?? '')
    setWeight(() => {
      if (profile.weight_kg == null) return ''
      return unit === 'kg' ? profile.weight_kg : kgToLbUtil(profile.weight_kg)
    })
    setBodyFat(profile.body_fat_pct ?? '')
    setGoal(profile.activity_goal ?? 'maintain')
    setIntakeTarget(profile.intake_target_kcal ?? '')
  }, [profile, unit])

  const parsedWeightKg = useMemo(() => {
    const n = parseFloat(weight)
    if (!Number.isFinite(n) || n <= 0) return null
    return unit === 'kg' ? n : lbToKgUtil(n)
  }, [weight, unit])

  const previewProfile = {
    ...profile,
    sex: sex || null,
    birth_year: birthYear === '' ? null : parseInt(birthYear, 10),
    height_cm: height === '' ? null : parseFloat(height),
    weight_kg: parsedWeightKg,
    body_fat_pct: bodyFat === '' ? null : parseFloat(bodyFat),
  }
  const previewBmr = computeBmr(previewProfile)
  const previewMethod = bmrMethod(previewProfile)
  const willBeComplete = isProfileCompleteForEnergy(previewProfile)

  const canSave =
    parsedWeightKg != null &&
    height !== '' &&
    birthYear !== '' &&
    sex

  const submit = (e) => {
    e.preventDefault()
    if (!canSave) return
    update.mutate(
      {
        sex: sex || null,
        birth_year: parseInt(birthYear, 10),
        height_cm: parseFloat(height),
        weight_kg: parsedWeightKg,
        body_fat_pct: bodyFat === '' ? null : parseFloat(bodyFat),
        activity_goal: goal,
        intake_target_kcal: intakeTarget === '' ? null : parseInt(intakeTarget, 10),
        onboarded_at: profile?.onboarded_at ?? new Date().toISOString(),
      },
      {
        onSuccess: () => success('Body stats saved', 'Calorie calculations now use your profile.'),
      },
    )
  }

  const weightSuffix = unit === 'kg' ? 'kg' : 'lb'
  const weightPlaceholder = unit === 'kg' ? '78.0' : '172.0'

  return (
    <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
      <div className="pb-3 mb-4 border-b border-outline-variant/70 flex items-start justify-between gap-3">
        <div>
          <span className="font-label-sm uppercase tracking-wider text-outline font-semibold">
            Body Composition
          </span>
          <h2 className="font-headline-sm text-on-surface mt-1">Stats for calorie math</h2>
          <p className="font-body-sm text-on-surface-variant mt-0.5">
            Used by the Energy page to compute BMR, TDEE, and your net balance accurately.
          </p>
        </div>
        <ReadoutPill bmr={previewBmr} method={previewMethod} ready={willBeComplete} />
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4">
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
            <NumericInput
              value={birthYear}
              onChange={setBirthYear}
              placeholder="e.g. 1995"
              min={1900}
              max={new Date().getFullYear() - 10}
            />
          </Field>
          <Field label={`Weight (${weightSuffix})`} required>
            <NumericInput
              value={weight}
              onChange={setWeight}
              placeholder={weightPlaceholder}
              step="0.1"
              suffix={weightSuffix}
            />
          </Field>
          <Field label="Height (cm)" required>
            <NumericInput
              value={height}
              onChange={setHeight}
              placeholder="e.g. 178"
              step="0.1"
              suffix="cm"
            />
          </Field>
        </div>

        <div className="pt-1 border-t border-outline-variant/50" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field
            label="Body fat %"
            hint="Optional · enables Katch-McArdle BMR (more accurate)"
          >
            <NumericInput
              value={bodyFat}
              onChange={setBodyFat}
              placeholder="e.g. 14"
              step="0.1"
              suffix="%"
            />
          </Field>
          <Field label="Activity goal" hint="Shapes your default intake target">
            <div className="inline-flex p-0.5 rounded-lg bg-surface-container border border-outline-variant w-full">
              {GOALS.map((g) => (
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
                  title={g.hint}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </Field>
          <Field
            label="Daily intake target (kcal)"
            hint="Optional · auto-computed from TDEE + goal when empty"
          >
            <NumericInput
              value={intakeTarget}
              onChange={setIntakeTarget}
              placeholder="auto"
              suffix="kcal"
            />
          </Field>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-outline-variant/50">
          <span className="font-label-sm text-outline">
            {willBeComplete
              ? 'Ready — full accuracy'
              : 'Fill the required fields to unlock accurate calorie math'}
          </span>
          <Button
            type="submit"
            variant="primary"
            disabled={!canSave}
            loading={update.isPending}
          >
            Save body stats
          </Button>
        </div>
      </form>
    </section>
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

function NumericInput({ value, onChange, placeholder, min, max, step, suffix }) {
  return (
    <div className="relative">
      <input
        type="number"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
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

function ReadoutPill({ bmr, method, ready }) {
  return (
    <div
      className={cn(
        'shrink-0 flex flex-col items-end gap-0.5 px-3 py-2 rounded-lg border',
        ready
          ? 'bg-secondary-fixed/50 border-[color:var(--color-secondary-300)]/60'
          : 'bg-surface-container-low border-outline-variant',
      )}
    >
      <span className="font-label-sm text-outline uppercase tracking-wider">
        Estimated BMR
      </span>
      <span className="font-data-md text-on-surface font-semibold">
        {bmr != null ? `${bmr.toLocaleString()} kcal` : '—'}
      </span>
      <span className="font-label-sm text-outline">{method}</span>
    </div>
  )
}

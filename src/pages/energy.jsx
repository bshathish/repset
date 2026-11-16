import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { format, subDays } from 'date-fns'
import { useWorkoutByDate, useWorkoutsRange } from '@/hooks/use-workouts'
import { useStepsForDate, useStepsRange } from '@/hooks/use-steps'
import {
  useAddFoodEntry,
  useDeleteFoodEntry,
  useFoodEntriesForDate,
  useFoodEntriesRange,
} from '@/hooks/use-food'
import { useProfile } from '@/hooks/use-profile'
import { PageSpinner } from '@/components/ui/spinner'
import { Pending } from '@/components/ui/pending'
import { Button } from '@/components/ui/button'
import { DishBuilder } from '@/components/food/dish-builder'
import {
  IconArrowRight,
  IconCalendar,
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconDumbbell,
  IconFlame,
  IconFootsteps,
  IconMoon,
  IconPlus,
  IconTrendUp,
  IconTune,
  IconUtensils,
  IconVerified,
  IconX,
} from '@/components/icons'
import { todayISO } from '@/lib/utils'
import {
  LIFTING_MET,
  bmrMethod,
  countSets,
  effectiveBmr,
  effectiveIntakeTarget,
  estimateLiftingKcal,
  estimateLiftingMinutes,
  isProfileCompleteForEnergy,
  kcalPerStepFor,
  macroSplit,
  profileBodyMass,
  profileLbm,
  stepKcal as stepKcalFn,
  sumMacros,
} from '@/lib/energy'

export default function EnergyPage() {
  const date = useMemo(() => todayISO(), [])
  const { data: profile } = useProfile()
  const { data: workout, isLoading: workoutLoading } = useWorkoutByDate(date)
  const { data: stepsRow } = useStepsForDate(date)
  const { data: entries = [], isLoading: foodLoading } = useFoodEntriesForDate(date)
  const addEntry = useAddFoodEntry(date)
  const removeEntry = useDeleteFoodEntry(date)

  const profileComplete = isProfileCompleteForEnergy(profile)
  const bodyMass = profileBodyMass(profile)
  const lbm = profileLbm(profile)
  const bmr = effectiveBmr(profile)
  const method = bmrMethod(profile)
  const kcalPerStep = kcalPerStepFor(profile)

  const totalSets = countSets(workout)
  const totalTonnageKg = useMemo(() => {
    let v = 0
    for (const ex of workout?.exercises ?? [])
      for (const s of ex.sets) v += (s.weight_kg ?? 0) * s.reps
    return Math.round(v)
  }, [workout])

  const liftKcal = estimateLiftingKcal(totalSets, profile)
  const liftMinutes = estimateLiftingMinutes(totalSets)
  const rawStepCount = stepsRow?.steps ?? null
  // Fall back to 10k when the user flipped the 10k toggle but didn't enter an exact count.
  const stepCount = rawStepCount ?? (stepsRow?.hit_10k ? 10_000 : null)
  const stepCountAssumed = rawStepCount == null && stepsRow?.hit_10k === true
  const stepKcal = stepKcalFn(stepCount, profile)
  const expenditure = bmr + liftKcal + stepKcal

  const macros = sumMacros(entries)
  const grossIntake = macros.kcal
  const split = macroSplit(macros)

  const intakeTarget = effectiveIntakeTarget(profile, expenditure)
  const net = grossIntake - expenditure
  const bmrPct = expenditure ? Math.round((bmr / expenditure) * 100) : 0
  const liftPct = expenditure ? Math.round((liftKcal / expenditure) * 100) : 0
  const stepPct = Math.max(0, 100 - bmrPct - liftPct)

  const sevenDay = useSevenDayData(profile, bmr)

  const handleExportJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      date,
      profile: profile
        ? {
            full_name: profile.full_name ?? null,
            sex: profile.sex ?? null,
            birth_year: profile.birth_year ?? null,
            height_cm: profile.height_cm ?? null,
            weight_kg: profile.weight_kg ?? null,
            body_fat_pct: profile.body_fat_pct ?? null,
            activity_goal: profile.activity_goal ?? null,
            intake_target_kcal: profile.intake_target_kcal ?? null,
            effective_body_mass_kg: bodyMass,
            bmr_method: method,
            unit: profile.unit ?? 'kg',
          }
        : null,
      today: {
        expenditure: {
          bmr_kcal: bmr,
          lift_kcal: liftKcal,
          step_kcal: stepKcal,
          tdee_kcal: expenditure,
          lift_sets: totalSets,
          lift_minutes_est: liftMinutes,
          lift_volume_kg: totalTonnageKg,
          step_count: stepCount,
          step_count_assumed_from_toggle: stepCountAssumed,
          kcal_per_step: kcalPerStep,
          met_lifting: LIFTING_MET,
        },
        intake: {
          target_kcal: intakeTarget,
          total_kcal: grossIntake,
          macros_g: { protein: macros.p, carbs: macros.c, fat: macros.f },
          macro_split_pct: split,
          entries: entries.map((e) => ({
            id: e.id,
            time_of_day: e.time_of_day,
            title: e.title,
            note: e.note,
            kcal: e.kcal,
            protein_g: e.protein_g,
            carbs_g: e.carbs_g,
            fat_g: e.fat_g,
            tag: e.tag,
            created_at: e.created_at,
          })),
        },
        net_kcal: net,
      },
      seven_day: sevenDay.map((d) => ({
        date: d.date,
        intake_kcal: d.intake_kcal,
        bmr_kcal: d.bmr_kcal,
        lift_kcal: d.lift_kcal,
        step_kcal: d.step_kcal,
        tdee_kcal: d.tdee_kcal,
        net_kcal: d.net_kcal,
      })),
      calibration: {
        lbm_formula: 'Weight × (1 - body_fat_pct/100)',
        bmr_formulas: {
          katch_mcardle: '370 + 21.6 × LBM_kg',
          mifflin_st_jeor: '10 × weight_kg + 6.25 × height_cm - 5 × age ± sex_offset',
        },
        lifting_kcal_formula: 'MET × body_mass_kg × hours',
        step_kcal_formula: '0.037 × (body_mass_kg / 78) × step_count',
      },
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `repsets-energy-${date}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  const now = new Date()
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })

  if (workoutLoading || foodLoading) return <PageSpinner />

  return (
    <div className="flex flex-col gap-5">
      {!profileComplete ? <IncompleteProfileBanner /> : null}

      <header className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-1">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-label-sm uppercase tracking-wider text-secondary font-semibold">
              Archive Ledger
            </span>
            <span className="text-outline font-label-sm">·</span>
            <span className="font-data-sm text-outline uppercase">Daily Metabolic Flux</span>
          </div>
          <h1 className="font-headline-lg text-on-surface tracking-tight">
            Energy &amp; Caloric Balance
          </h1>
          <p className="font-body-md text-on-surface-variant">
            Thermodynamic ledger tracking daily caloric intake against expenditure from resistance
            training, step cadence, and basal metabolism.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Pending inline label="DATE SWITCHER">
            <div className="flex items-center bg-surface-container-low p-0.5 rounded-lg opacity-80">
              <button
                disabled
                className="p-1 text-outline rounded cursor-not-allowed"
                title="Previous day"
              >
                <IconChevronLeft className="h-4 w-4" />
              </button>
              <div className="px-2 py-1 flex items-center gap-1.5 font-label-md text-on-surface">
                <IconCalendar className="h-3.5 w-3.5 text-outline" />
                <span>{dateLabel}</span>
                <span className="bg-secondary-fixed text-on-secondary-fixed-variant text-[10px] font-semibold px-1.5 py-0.5 rounded font-data-sm">
                  TODAY
                </span>
              </div>
              <button
                disabled
                className="p-1 text-outline rounded opacity-50 cursor-not-allowed"
                title="Next day"
              >
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>
          </Pending>
          <Button
            variant="outline"
            onClick={handleExportJson}
            title="Download today's intake + expenditure + 7-day data as JSON"
          >
            <IconDownload className="h-4 w-4" />
            Export JSON
          </Button>
          <Button
            variant="primary"
            onClick={() =>
              document
                .getElementById('fast-intake-form')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          >
            <IconPlus className="h-4 w-4" />
            Log Intake
          </Button>
        </div>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Gross Intake"
          value={grossIntake.toLocaleString()}
          unit="kcal"
          icon={<IconUtensils className="h-4 w-4 text-outline" />}
          barPct={Math.min(100, (grossIntake / intakeTarget) * 100)}
          barTone="primary"
          footerLeft={`Target ${intakeTarget.toLocaleString()} kcal`}
          footerRight={
            grossIntake <= intakeTarget
              ? `${intakeTarget - grossIntake} left`
              : `+${grossIntake - intakeTarget} over`
          }
        />

        <KpiCard
          label="Expenditure (TDEE)"
          value={expenditure.toLocaleString()}
          unit="kcal"
          icon={<IconFlame className="h-4 w-4 text-secondary" />}
          chips={[`BMR ${bmr}`, `Lift ${liftKcal}`, `Steps ${stepKcal}`]}
          footerLeft={
            <span className="flex items-center gap-1">
              <IconTrendUp className="h-3 w-3 text-secondary" />
              Live calc
            </span>
          }
          footerRight={<Pending inline label="7D DELTA" />}
        />

        <KpiCard
          label="Net Thermodynamic"
          value={(net >= 0 ? '+' : '') + net.toLocaleString()}
          unit="kcal"
          valueTone={net <= 0 ? 'text-secondary' : 'text-tertiary-500'}
          badge={entries.length === 0 ? null : net <= 0 ? 'Deficit' : 'Surplus'}
          description={
            entries.length === 0
              ? 'Log an intake to see your net balance.'
              : 'Based on today’s logged intake and expenditure.'
          }
          footerLeft={
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              Targeting -250 to -350
            </span>
          }
        />

        <KpiCard
          label="Ambulation &amp; Steps"
          value={(stepCount ?? 0).toLocaleString()}
          unit="steps"
          icon={<IconFootsteps className="h-4 w-4 text-outline" />}
          metaRow={
            <div className="flex items-center justify-between font-data-sm text-on-surface-variant mt-1.5 gap-1">
              <span>{stepCount ? (stepCount * 0.00076).toFixed(1) + ' km' : '— km'}</span>
              <span className="text-outline">·</span>
              <span className="text-on-surface font-medium">{stepKcal} kcal</span>
            </div>
          }
          footerLeft={
            <span className="flex items-center gap-1 text-secondary">
              <IconVerified className="h-3 w-3" />
              {stepCount && stepCount >= 10000
                ? 'Goal met'
                : stepCount
                ? `${Math.round((stepCount / 10000) * 100)}% of goal`
                : 'No step count yet'}
            </span>
          }
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl border border-outline-variant flex flex-col gap-4">
            <div className="flex flex-col gap-2 pb-1">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-headline-sm text-on-surface">Intake Ledger</h2>
                  <span className="font-label-sm text-outline">
                    Nutritional logs for today
                  </span>
                </div>
                <span className="font-data-sm text-outline font-medium">
                  {entries.length} {entries.length === 1 ? 'event' : 'events'}
                </span>
              </div>

              <div className="flex flex-col gap-1.5 p-2.5 rounded-lg bg-surface-container-low">
                <div className="flex items-center justify-between font-label-sm">
                  <span className="text-on-surface font-medium">Macronutrient Split</span>
                  <span className="font-data-sm text-outline">
                    P {macros.p}g · C {macros.c}g · F {macros.f}g
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden flex bg-surface-container gap-0.5">
                  <div className="bg-primary-container h-full" style={{ width: `${split.p}%` }} />
                  <div className="bg-secondary h-full" style={{ width: `${split.c}%` }} />
                  <div
                    className="bg-[color:var(--color-warm)] h-full opacity-80"
                    style={{ width: `${split.f}%` }}
                  />
                </div>
                <div className="flex items-center justify-between font-label-sm text-[11px] text-on-surface-variant pt-0.5 flex-wrap gap-y-1">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded bg-primary-container" />
                    Protein {macros.p}g ({split.p}%)
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded bg-secondary" />
                    Carbs {macros.c}g ({split.c}%)
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded bg-[color:var(--color-warm)] opacity-80" />
                    Fats {macros.f}g ({split.f}%)
                  </span>
                </div>
              </div>
            </div>

            {entries.length === 0 ? (
              <div className="rounded-lg border border-dashed border-outline-variant py-10 px-4 text-center">
                <div className="font-label-sm text-outline uppercase tracking-wider">
                  Empty ledger
                </div>
                <div className="font-body-md text-on-surface-variant mt-1">
                  No food logged today. Add your first entry below.
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {entries.map((m) => (
                  <IntakeRow
                    key={m.id}
                    entry={m}
                    onDelete={() => removeEntry.mutate(m.id)}
                    deleting={removeEntry.isPending}
                  />
                ))}
              </div>
            )}

            <div id="fast-intake-form">
              <DishBuilder
                onSubmit={(payload) => addEntry.mutate(payload)}
                submitting={addEntry.isPending}
              />
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl border border-outline-variant flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline-sm text-on-surface">Caloric Vector</h2>
                <span className="font-label-sm text-outline">
                  Breakdown of today's expenditure
                </span>
              </div>
              <span className="font-data-md font-bold text-on-surface">
                {expenditure.toLocaleString()} kcal
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="w-full h-3 rounded-full overflow-hidden flex bg-surface-container gap-0.5">
                <div
                  className="bg-outline h-full"
                  style={{ width: `${bmrPct}%` }}
                  title={`BMR ${bmrPct}%`}
                />
                <div
                  className="bg-secondary h-full"
                  style={{ width: `${liftPct}%` }}
                  title={`Lifting ${liftPct}%`}
                />
                <div
                  className="bg-[color:var(--color-surface-tint)] h-full"
                  style={{ width: `${stepPct}%` }}
                  title={`Steps ${stepPct}%`}
                />
              </div>
              <div className="flex items-center justify-between font-label-sm text-outline">
                <span>Basal ({bmrPct}%)</span>
                <span>Lifting ({liftPct}%)</span>
                <span>Ambulation ({stepPct}%)</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <VectorRow
                icon={<IconDumbbell className="h-4 w-4 text-secondary" />}
                title={workout ? 'Strength Session (today)' : 'Strength Session (none logged)'}
                value={`${liftKcal} kcal`}
                meta={
                  workout
                    ? `${totalSets} sets · ${totalTonnageKg.toLocaleString()} kg volume`
                    : 'Log on the Today page'
                }
                sub={
                  <span className="flex items-center gap-2 flex-wrap">
                    <span>
                      MET {LIFTING_MET} · ~{liftMinutes} min · {bodyMass.toFixed(1)} kg
                      {profile?.weight_kg == null ? ' (assumed)' : ''}
                    </span>
                    <Pending inline label="DURATION FROM SETS" />
                  </span>
                }
              />
              <VectorRow
                icon={<IconFootsteps className="h-4 w-4 text-[color:var(--color-surface-tint)]" />}
                title="Step Cadence & Ambulation"
                value={`${stepKcal} kcal`}
                meta={
                  stepCount
                    ? stepCountAssumed
                      ? '10,000+ steps (from 10k toggle · add exact count on Today for precision)'
                      : `${stepCount.toLocaleString()} steps`
                    : 'Toggle 10k on the Today page, or enter an exact count'
                }
                sub={
                  <span className="flex items-center gap-2">
                    <span>
                      {kcalPerStep} kcal/step · {bodyMass.toFixed(1)} kg
                      {profile?.weight_kg == null ? ' (assumed)' : ''}
                    </span>
                    {stepCount == null ? <Pending inline label="STEP #" /> : null}
                  </span>
                }
              />
              <VectorRow
                icon={<IconMoon className="h-4 w-4 text-outline" />}
                title="Basal Metabolism (BMR)"
                value={`${bmr.toLocaleString()} kcal`}
                meta={`${method} · passive baseline`}
                sub={
                  <span className="flex items-center gap-2 flex-wrap">
                    {lbm != null ? (
                      <span>
                        {lbm.toFixed(1)} kg LBM · {profile.body_fat_pct}% BF
                      </span>
                    ) : profileComplete ? (
                      <span>
                        {profile.weight_kg} kg · {profile.height_cm} cm ·{' '}
                        {new Date().getFullYear() - profile.birth_year} y
                      </span>
                    ) : (
                      <>
                        <span>Assumed baseline</span>
                        <Pending inline label="COMPLETE PROFILE" />
                      </>
                    )}
                  </span>
                }
              />
            </div>
          </div>

          <SevenDayEquilibrium days={sevenDay} />
        </section>
      </div>

      <div className="p-3 rounded-xl bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-outline font-label-sm">
        <div className="flex items-center gap-2">
          <IconTune className="h-4 w-4 text-secondary" />
          <span>
            Calibration: MET {LIFTING_MET} for lifting, {method} BMR, {kcalPerStep} kcal/step
            {profile?.weight_kg ? ` @ ${bodyMass.toFixed(0)} kg` : ' (assumed body mass)'}.{' '}
            <Link
              to="/settings"
              className="text-primary-container font-medium hover:underline underline-offset-2"
            >
              Edit in Settings
            </Link>
          </span>
        </div>
        <div className="flex items-center gap-3 font-data-sm shrink-0">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
            Live from Supabase
          </span>
        </div>
      </div>
    </div>
  )
}

function IncompleteProfileBanner() {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-outline-variant bg-tertiary-fixed/30">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="h-8 w-8 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
          <IconTune className="h-4 w-4 text-tertiary-500" />
        </div>
        <div className="min-w-0">
          <div className="font-label-md text-on-surface font-medium">
            Calories are using assumed body stats
          </div>
          <p className="font-body-sm text-on-surface-variant mt-0.5">
            Enter your weight, height, sex, and birth year to make BMR and TDEE accurate for you.
          </p>
        </div>
      </div>
      <Link
        to="/settings"
        className="shrink-0 inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-primary-container text-on-primary font-label-md hover:bg-[color:var(--color-primary-700)] transition-colors"
      >
        Complete profile
        <IconArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  )
}

function IntakeRow({ entry, onDelete, deleting }) {
  return (
    <div className="group p-2.5 rounded-lg hover:bg-surface-container-low transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-1">
      <div className="flex flex-col min-w-0 pr-2">
        <div className="flex items-center gap-2 flex-wrap">
          {entry.time_of_day ? (
            <span className="font-data-sm text-outline">{entry.time_of_day.slice(0, 5)}</span>
          ) : null}
          <span className="font-label-md font-semibold text-on-surface">{entry.title}</span>
          {entry.tag ? (
            <span className="px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant text-[10px] font-data-sm">
              {entry.tag}
            </span>
          ) : null}
        </div>
        {entry.note ? (
          <p className="font-body-sm text-on-surface-variant truncate mt-0.5">{entry.note}</p>
        ) : null}
      </div>
      <div className="flex items-center gap-3 shrink-0 justify-between sm:justify-end">
        <div className="flex items-center gap-2 font-data-sm">
          <span className="text-on-surface font-semibold">
            {entry.kcal} <span className="text-outline font-normal text-[11px]">kcal</span>
          </span>
          {entry.protein_g != null || entry.carbs_g != null || entry.fat_g != null ? (
            <>
              <span className="text-outline text-xs">·</span>
              <span className="text-on-surface-variant text-[11px]">
                {entry.protein_g ?? 0}P {entry.carbs_g ?? 0}C {entry.fat_g ?? 0}F
              </span>
            </>
          ) : null}
        </div>
        <button
          onClick={onDelete}
          disabled={deleting}
          className="opacity-40 group-hover:opacity-100 p-1 rounded text-outline hover:text-tertiary-500 transition-colors disabled:opacity-20"
          title="Remove entry"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

function useSevenDayData(profile, bmr) {
  const today = todayISO()
  const start = useMemo(() => format(subDays(new Date(), 6), 'yyyy-MM-dd'), [])
  const { data: foodRange = [] } = useFoodEntriesRange(start, today)
  const { data: workoutsRange = [] } = useWorkoutsRange(start, today)
  const { data: stepsRange = [] } = useStepsRange(start, today)

  return useMemo(() => {
    const intakeByDate = new Map()
    for (const f of foodRange) {
      intakeByDate.set(f.date, (intakeByDate.get(f.date) ?? 0) + (f.kcal ?? 0))
    }
    const liftByDate = new Map()
    for (const w of workoutsRange) {
      liftByDate.set(w.date, estimateLiftingKcal(countSets(w), profile))
    }
    const stepByDate = new Map()
    for (const s of stepsRange) {
      // Same fallback as today's calc: hit_10k without an exact count = 10k
      const count = s.steps ?? (s.hit_10k ? 10_000 : null)
      stepByDate.set(s.date, stepKcalFn(count, profile))
    }

    const out = []
    for (let i = 6; i >= 0; i--) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd')
      const intake = intakeByDate.get(d) ?? 0
      const lift = liftByDate.get(d) ?? 0
      const step = stepByDate.get(d) ?? 0
      const tdee = bmr + lift + step
      const net = intake ? intake - tdee : null
      out.push({
        date: d,
        day: format(new Date(d), 'EEEEE'),
        intake_kcal: intake,
        bmr_kcal: bmr,
        lift_kcal: lift,
        step_kcal: step,
        tdee_kcal: tdee,
        net_kcal: net,
        today: d === today,
      })
    }
    return out
  }, [foodRange, workoutsRange, stepsRange, today, bmr, profile])
}

function SevenDayEquilibrium({ days }) {

  const weeklyNet = days.reduce((n, d) => n + (d.net_kcal ?? 0), 0)
  const loggedDays = days.filter((d) => d.net_kcal != null).length
  const maxAbs = Math.max(400, ...days.map((d) => Math.abs(d.net_kcal ?? 0)))

  return (
    <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl border border-outline-variant flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-headline-sm text-on-surface">7-Day Equilibrium</h2>
          <span className="font-label-sm text-outline">Net balance across the last 7 days</span>
        </div>
        <span
          className={
            'font-label-sm px-2 py-0.5 rounded-full font-medium ' +
            (weeklyNet <= 0
              ? 'text-secondary bg-secondary-fixed'
              : 'text-tertiary-500 bg-tertiary-fixed/60')
          }
        >
          {weeklyNet >= 0 ? '+' : ''}
          {weeklyNet.toLocaleString()} kcal
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1.5 items-end h-28 bg-surface-container-low p-2.5 rounded-lg">
        {days.map((d, i) => {
          const empty = d.net_kcal == null
          const magnitude = empty ? 4 : Math.min(60, (Math.abs(d.net_kcal) / maxAbs) * 100)
          const tone = empty
            ? 'bg-surface-container'
            : d.today
            ? 'bg-primary-container ring-1 ring-primary-fixed'
            : d.net_kcal < 0
            ? 'bg-secondary'
            : 'bg-surface-container-highest'
          return (
            <div
              key={i}
              className={`flex flex-col items-center gap-1 h-full justify-end ${empty ? 'opacity-40' : ''}`}
            >
              <span
                className={`font-data-sm text-[10px] ${d.today ? 'font-bold text-on-surface' : 'text-outline'}`}
              >
                {empty ? '—' : d.net_kcal > 0 ? `+${d.net_kcal}` : d.net_kcal}
              </span>
              <div className={`w-full ${tone} rounded-t`} style={{ height: `${magnitude}%` }} />
              <span
                className={`font-label-sm text-[11px] ${d.today ? 'font-bold text-on-surface' : 'text-outline'}`}
              >
                {d.day}
              </span>
            </div>
          )
        })}
      </div>
      <div className="flex items-center justify-between font-body-sm text-on-surface-variant px-1">
        <span>
          {loggedDays} of 7 days with intake logged
        </span>
        <span className="font-data-sm text-on-surface font-semibold">
          {(weeklyNet / 7700).toFixed(2)} kg est.
        </span>
      </div>
    </div>
  )
}

function KpiCard({
  label,
  value,
  unit,
  icon,
  valueTone,
  badge,
  description,
  chips,
  metaRow,
  barPct,
  barTone,
  footerLeft,
  footerRight,
}) {
  const barColor =
    barTone === 'primary'
      ? 'var(--color-primary-container)'
      : barTone === 'secondary'
      ? 'var(--color-secondary)'
      : 'var(--color-tertiary-container)'
  return (
    <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant flex flex-col justify-between h-full">
      <div className="flex items-start justify-between">
        <span className="font-label-sm text-outline uppercase tracking-wider">{label}</span>
        {badge ? (
          <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm font-medium">
            {badge}
          </span>
        ) : icon ? (
          icon
        ) : null}
      </div>
      <div className="my-2">
        <div className="flex items-baseline gap-1.5">
          <span
            className={`font-data-lg tracking-tight font-bold ${valueTone ?? 'text-on-surface'}`}
            style={{ fontSize: 24 }}
          >
            {value}
          </span>
          <span className="font-data-sm text-outline">{unit}</span>
        </div>
        {description ? (
          <p className="font-body-sm text-on-surface-variant mt-1">{description}</p>
        ) : null}
        {chips ? (
          <div className="flex items-center gap-1 mt-2 font-data-sm text-[11px] text-on-surface-variant flex-wrap">
            {chips.map((c) => (
              <span key={c} className="px-1.5 py-0.5 rounded bg-surface-container">
                {c}
              </span>
            ))}
          </div>
        ) : null}
        {metaRow}
        {barPct != null ? (
          <div className="mt-2 w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(0, barPct))}%`, background: barColor }}
            />
          </div>
        ) : null}
      </div>
      {footerLeft || footerRight ? (
        <div className="flex items-center justify-between font-label-sm text-on-surface-variant pt-1 gap-2">
          <span className="min-w-0 truncate">{footerLeft}</span>
          <span className="font-data-sm text-secondary font-medium shrink-0">{footerRight}</span>
        </div>
      ) : null}
    </div>
  )
}

function VectorRow({ icon, title, value, meta, sub }) {
  return (
    <div className="p-2.5 rounded-lg bg-surface-container-low flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {icon}
          <span className="font-label-md font-medium text-on-surface truncate">{title}</span>
        </div>
        <span className="font-data-sm text-on-surface font-bold shrink-0">{value}</span>
      </div>
      <div className="flex items-center justify-between font-body-sm text-on-surface-variant gap-2">
        <span className="min-w-0 truncate">{meta}</span>
      </div>
      <div className="font-data-sm text-[11px] text-outline">{sub}</div>
    </div>
  )
}

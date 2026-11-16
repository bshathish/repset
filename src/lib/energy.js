/**
 * Shared calorie math.
 *
 * When a profile is provided and complete, every value scales to the user's body stats.
 * When profile fields are missing, we fall back to the ASSUMED_* constants and surface a
 * Pending marker in the UI so the number is clearly flagged as an estimate.
 */

export const ASSUMED_BODY_MASS_KG = 78
export const ASSUMED_BODY_FAT_PCT = 14
export const ASSUMED_LBM_KG = ASSUMED_BODY_MASS_KG * (1 - ASSUMED_BODY_FAT_PCT / 100)

/** Fallback BMR when profile is incomplete. Katch-McArdle with assumed LBM. */
export const BMR_KCAL = Math.round(370 + 21.6 * ASSUMED_LBM_KG)

/** Baseline kcal per step at 78 kg body mass. Scales linearly with weight. */
export const KCAL_PER_STEP_BASE = 0.037
export const INTAKE_TARGET_KCAL = 2600
export const LIFTING_MET = 6.0

/* ------------------------------------------------------------------------- */
/* Profile-derived values                                                    */
/* ------------------------------------------------------------------------- */

export function profileBodyMass(profile) {
  return profile?.weight_kg ?? ASSUMED_BODY_MASS_KG
}

export function profileLbm(profile) {
  const w = profile?.weight_kg
  const bf = profile?.body_fat_pct
  if (w == null || bf == null) return null
  return w * (1 - bf / 100)
}

/**
 * Compute BMR from profile. Prefers Katch-McArdle when body fat is known,
 * falls back to Mifflin-St Jeor when sex / height / birth_year are present.
 * Returns null if not enough data.
 */
export function computeBmr(profile) {
  const lbm = profileLbm(profile)
  if (lbm != null) {
    return Math.round(370 + 21.6 * lbm)
  }
  if (
    profile?.weight_kg != null &&
    profile?.height_cm != null &&
    profile?.birth_year != null &&
    profile?.sex
  ) {
    const age = new Date().getFullYear() - profile.birth_year
    const base = 10 * profile.weight_kg + 6.25 * profile.height_cm - 5 * age
    return Math.round(profile.sex === 'male' ? base + 5 : base - 161)
  }
  return null
}

export function effectiveBmr(profile) {
  return computeBmr(profile) ?? BMR_KCAL
}

export function bmrMethod(profile) {
  if (profileLbm(profile) != null) return 'Katch-McArdle'
  if (
    profile?.weight_kg != null &&
    profile?.height_cm != null &&
    profile?.birth_year != null &&
    profile?.sex
  )
    return 'Mifflin-St Jeor'
  return 'Assumed baseline'
}

export function isProfileCompleteForEnergy(profile) {
  if (!profile) return false
  if (profile.weight_kg == null) return false
  // Need either body fat (Katch-McArdle) OR sex + height + birth year (Mifflin-St Jeor)
  if (profile.body_fat_pct != null) return true
  return profile.sex && profile.height_cm != null && profile.birth_year != null
}

/* ------------------------------------------------------------------------- */
/* Expenditure estimates                                                     */
/* ------------------------------------------------------------------------- */

/** Lifting kcal via MET: MET × body_mass_kg × hours. Duration inferred from set count. */
export function estimateLiftingKcal(totalSets, profile) {
  if (!totalSets) return 0
  const mass = profileBodyMass(profile)
  const estMinutes = Math.min(90, 18 + totalSets * 3.5)
  return Math.round(LIFTING_MET * mass * (estMinutes / 60))
}

export function estimateLiftingMinutes(totalSets) {
  if (!totalSets) return 0
  return Math.round(Math.min(90, 18 + totalSets * 3.5))
}

/** Kcal per step scales linearly with body mass vs 78 kg baseline. */
export function stepKcal(stepCount, profile) {
  if (!stepCount) return 0
  const mass = profileBodyMass(profile)
  return Math.round(stepCount * KCAL_PER_STEP_BASE * (mass / ASSUMED_BODY_MASS_KG))
}

export function kcalPerStepFor(profile) {
  const mass = profileBodyMass(profile)
  return +(KCAL_PER_STEP_BASE * (mass / ASSUMED_BODY_MASS_KG)).toFixed(4)
}

/* ------------------------------------------------------------------------- */
/* Target recommendation                                                     */
/* ------------------------------------------------------------------------- */

export function recommendIntakeTarget(tdee, goal = 'maintain') {
  if (!tdee) return INTAKE_TARGET_KCAL
  if (goal === 'cut') return Math.round(tdee - 300)
  if (goal === 'bulk') return Math.round(tdee + 300)
  return Math.round(tdee)
}

export function effectiveIntakeTarget(profile, tdee) {
  if (profile?.intake_target_kcal) return profile.intake_target_kcal
  return recommendIntakeTarget(tdee, profile?.activity_goal ?? 'maintain')
}

/* ------------------------------------------------------------------------- */
/* Workout + macro helpers                                                   */
/* ------------------------------------------------------------------------- */

export function countSets(workout) {
  if (!workout) return 0
  return workout.exercises?.reduce((n, e) => n + e.sets.length, 0) ?? 0
}

export function sumMacros(entries) {
  return entries.reduce(
    (acc, m) => ({
      kcal: acc.kcal + (m.kcal ?? 0),
      p: acc.p + (m.protein_g ?? 0),
      c: acc.c + (m.carbs_g ?? 0),
      f: acc.f + (m.fat_g ?? 0),
    }),
    { kcal: 0, p: 0, c: 0, f: 0 },
  )
}

export function macroSplit(macros) {
  const pc = macros.p * 4
  const cc = macros.c * 4
  const fc = macros.f * 9
  const total = pc + cc + fc
  if (!total) return { p: 0, c: 0, f: 0 }
  return {
    p: Math.round((pc / total) * 100),
    c: Math.round((cc / total) * 100),
    f: Math.round((fc / total) * 100),
  }
}

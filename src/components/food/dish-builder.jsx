import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { IconPlus, IconPlusCircle, IconSearch, IconTrash, IconUtensils, IconX } from '@/components/icons'
import { cn } from '@/lib/utils'
import {
  computeItem,
  defaultMealName,
  pluralizeUnit,
  searchFoods,
  UNIT_LABEL,
} from '@/lib/food-db'
import {
  useAddCustomFood,
  useCustomFoods,
  useDeleteCustomFood,
} from '@/hooks/use-custom-foods'

const UNIT_OPTIONS = [
  { value: 'g', label: 'grams (per 100 g)' },
  { value: 'ml', label: 'millilitres (per 100 ml)' },
  { value: 'piece', label: 'piece (per 1 piece)' },
  { value: 'cup', label: 'cup (per 1 cup)' },
  { value: 'tbsp', label: 'tablespoon (per 1 tbsp)' },
  { value: 'tsp', label: 'teaspoon (per 1 tsp)' },
]

/**
 * Lets the user build a meal from the food database (or add a custom item),
 * previews running kcal + macros, and saves the whole meal as one food_entries row.
 */
export function DishBuilder({ onSubmit, submitting }) {
  const [mealName, setMealName] = useState(() => defaultMealName())
  const [items, setItems] = useState([])
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(null)
  const [qty, setQty] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const inputRef = useRef(null)

  const { data: customFoods = [] } = useCustomFoods()
  const addCustomFood = useAddCustomFood()

  const matches = useMemo(() => searchFoods(query, 6, customFoods), [query, customFoods])

  const totals = useMemo(
    () =>
      items.reduce(
        (acc, it) => ({
          kcal: acc.kcal + it.kcal,
          p: +(acc.p + it.protein).toFixed(1),
          c: +(acc.c + it.carbs).toFixed(1),
          f: +(acc.f + it.fat).toFixed(1),
        }),
        { kcal: 0, p: 0, c: 0, f: 0 },
      ),
    [items],
  )

  useEffect(() => {
    if (picked && qty === '') setQty(String(picked.defaultQty ?? ''))
  }, [picked, qty])

  const pickFood = (food) => {
    setPicked(food)
    setQuery(food.name)
    setQty(String(food.defaultQty ?? ''))
    setShowDropdown(false)
  }

  const addItem = () => {
    const n = parseFloat(qty)
    if (!picked || !Number.isFinite(n) || n <= 0) return
    const nutri = computeItem(picked, n)
    setItems((xs) => [
      ...xs,
      {
        key: `${picked.id}-${Date.now()}`,
        foodId: picked.id,
        name: picked.name,
        qty: n,
        unit: picked.unit,
        pieceLabel: picked.unit === 'piece' ? pluralizeUnit(picked.unit, n) : UNIT_LABEL[picked.unit],
        ...nutri,
      },
    ])
    setPicked(null)
    setQuery('')
    setQty('')
    inputRef.current?.focus()
  }

  const removeItem = (key) => setItems((xs) => xs.filter((x) => x.key !== key))

  const save = () => {
    if (!items.length || submitting) return
    const noteParts = items.map((it) => {
      const unitLabel = it.unit === 'g' || it.unit === 'ml' ? it.unit : ' ' + it.pieceLabel
      return `${it.name} ${it.qty}${it.unit === 'g' || it.unit === 'ml' ? it.unit : unitLabel}`
    })
    const nowHMS = new Date().toTimeString().slice(0, 8)
    onSubmit({
      title: mealName.trim() || 'Meal',
      note: noteParts.join(' · '),
      kcal: totals.kcal,
      proteinG: Math.round(totals.p),
      carbsG: Math.round(totals.c),
      fatG: Math.round(totals.f),
      timeOfDay: nowHMS,
    })
    setItems([])
    setMealName(defaultMealName())
  }

  const handleSaveNewFood = async (payload) => {
    const saved = await addCustomFood.mutateAsync(payload)
    pickFood(saved)
    setLibraryOpen(false)
  }

  return (
    <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <IconUtensils className="h-4 w-4 text-outline shrink-0" />
          <span className="font-label-sm text-outline uppercase tracking-wider">
            Dish Builder
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLibraryOpen(true)}
            title="Add a new food (with full nutrients) to your personal library"
          >
            <IconPlusCircle className="h-3.5 w-3.5" />
            New food
          </Button>
          <input
            value={mealName}
            onChange={(e) => setMealName(e.target.value)}
            placeholder="Meal name (e.g. Breakfast)"
            className="h-8 px-3 rounded bg-surface-container-lowest border border-outline-variant font-label-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container transition-colors min-w-[160px]"
          />
        </div>
      </div>

      <div className="relative">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_84px_auto] gap-2 items-start">
          <div className="relative">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-outline pointer-events-none" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPicked(null)
                setShowDropdown(true)
              }}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (!picked && matches[0]) pickFood(matches[0])
                  else if (picked) addItem()
                }
              }}
              placeholder="Search food (e.g. roasted channa, pulao, curd, egg…)"
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-surface-container-lowest border border-outline-variant font-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container transition-colors"
            />
          </div>
          <div className="relative">
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addItem()}
              placeholder="qty"
              className="w-full h-9 pl-3 pr-10 rounded-lg bg-surface-container-lowest border border-outline-variant font-data-md text-on-surface placeholder:text-outline text-center focus:outline-none focus:border-primary-container transition-colors"
              disabled={!picked}
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-data-sm text-outline">
              {picked ? (picked.unit === 'piece' ? pluralizeUnit(picked.unit, parseFloat(qty) || 1) : UNIT_LABEL[picked.unit]) : ''}
            </span>
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={addItem}
            disabled={!picked || !qty}
          >
            <IconPlus className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>

        {showDropdown && (query || !picked) ? (
          <div className="absolute z-20 left-0 right-0 mt-1 rounded-lg border border-[color:var(--color-border-strong)] bg-surface-container-lowest p-1 slide-up">
            {matches.length ? (
              matches.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickFood(f)}
                  className="w-full text-left px-3 py-2 rounded hover:bg-surface-container-low transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-md text-on-surface truncate flex items-center gap-1.5">
                      {f.name}
                      {f.custom ? (
                        <span className="px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant text-[9px] font-data-sm uppercase tracking-wider">
                          {f.ownedByViewer ? 'Mine' : 'Shared'}
                        </span>
                      ) : null}
                    </span>
                    <span className="font-label-sm text-outline">{f.category}</span>
                  </div>
                  <span className="font-data-sm text-outline shrink-0">
                    {Math.round(f.per.kcal)} kcal /{' '}
                    {f.unit === 'g' || f.unit === 'ml' ? `100${f.unit}` : f.unit}
                  </span>
                </button>
              ))
            ) : (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setShowDropdown(false)
                  setLibraryOpen(true)
                }}
                className="w-full text-left px-3 py-2 rounded hover:bg-surface-container-low transition-colors flex items-center justify-between gap-2"
              >
                <span className="font-body-md text-on-surface-variant">
                  No match for “{query}”
                </span>
                <span className="font-label-md text-primary-container">
                  + Add to my library
                </span>
              </button>
            )}
          </div>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant py-4 px-3 text-center">
          <div className="font-body-sm text-outline">
            Add ingredients to build this meal. Press Enter to pick the top match, then Enter again to add it.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {items.map((it) => (
            <div
              key={it.key}
              className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-surface-container-lowest border border-outline-variant"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="font-body-md text-on-surface truncate">{it.name}</span>
                <span className="font-data-sm text-outline shrink-0">
                  {it.qty}
                  {it.unit === 'g' || it.unit === 'ml' ? ` ${it.unit}` : ` ${it.pieceLabel}`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-data-sm text-on-surface font-semibold">{it.kcal} kcal</span>
                <span className="font-data-sm text-outline text-[11px]">
                  {Math.round(it.protein)}P {Math.round(it.carbs)}C {Math.round(it.fat)}F
                </span>
                <button
                  onClick={() => removeItem(it.key)}
                  className="opacity-40 group-hover:opacity-100 p-1 rounded text-outline hover:text-tertiary-500 transition-colors"
                  aria-label="Remove"
                >
                  <IconX className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant/60">
        <div className="flex items-center gap-3 font-data-sm text-on-surface-variant flex-wrap">
          <span>
            <span className="text-outline">Total:</span>{' '}
            <span className="font-semibold text-on-surface">{totals.kcal} kcal</span>
          </span>
          <span className="text-outline text-xs">·</span>
          <span>
            {Math.round(totals.p)}P {Math.round(totals.c)}C {Math.round(totals.f)}F
          </span>
        </div>
        <Button
          variant="primary"
          onClick={save}
          disabled={!items.length || !mealName.trim()}
          loading={submitting}
        >
          Save meal
        </Button>
      </div>

      <FoodLibraryDialog
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        initialName={query}
        onSave={handleSaveNewFood}
        saving={addCustomFood.isPending}
      />
    </div>
  )
}

function FoodLibraryDialog({ open, onClose, initialName, onSave, saving }) {
  const { data: customFoods = [] } = useCustomFoods()
  const removeFood = useDeleteCustomFood()

  const [name, setName] = useState('')
  const [aliases, setAliases] = useState('')
  const [category, setCategory] = useState('')
  const [unit, setUnit] = useState('g')
  const [kcal, setKcal] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fat, setFat] = useState('')
  const [pieceGrams, setPieceGrams] = useState('')
  const [defaultQty, setDefaultQty] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setName(initialName ?? '')
      setAliases('')
      setCategory('')
      setUnit('g')
      setKcal('')
      setProtein('')
      setCarbs('')
      setFat('')
      setPieceGrams('')
      setDefaultQty('')
      setError('')
    }
  }, [open, initialName])

  const perUnitLabel =
    unit === 'g' ? 'per 100 g' : unit === 'ml' ? 'per 100 ml' : `per 1 ${UNIT_LABEL[unit] ?? unit}`

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const trimmed = name.trim()
    const kcalNum = parseFloat(kcal)
    if (!trimmed) return setError('Name is required.')
    if (!Number.isFinite(kcalNum) || kcalNum < 0) return setError('Enter a valid kcal value.')
    try {
      await onSave({
        name: trimmed,
        aliases: aliases
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        category: category.trim() || null,
        unit,
        kcal: kcalNum,
        protein: protein === '' ? 0 : parseFloat(protein) || 0,
        carbs: carbs === '' ? 0 : parseFloat(carbs) || 0,
        fat: fat === '' ? 0 : parseFloat(fat) || 0,
        pieceGrams:
          unit !== 'g' && unit !== 'ml' && pieceGrams !== ''
            ? parseFloat(pieceGrams) || null
            : null,
        defaultQty: defaultQty === '' ? null : parseFloat(defaultQty) || null,
      })
    } catch (err) {
      setError(err?.message ?? 'Could not save food.')
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add food to the shared library"
      description="Foods you save appear in search for everyone — add pulao, biryani, your protein shake, anything."
      tag="Dish Builder"
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Name" required>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Veg pulao"
              className={inputClass}
              autoFocus
            />
          </Field>
          <Field label="Category" hint="Optional, e.g. Rice, Dal, Snack">
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Rice"
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Aliases" hint="Comma-separated extra search names (optional)">
          <input
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            placeholder="pulav, pilaf, veg pulao"
            className={inputClass}
          />
        </Field>

        <Field label="Unit" hint={`Nutrients below are ${perUnitLabel}`}>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className={inputClass}
          >
            {UNIT_OPTIONS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </Field>

        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-outline uppercase tracking-wider">
              Nutrition
            </span>
            <span className="font-data-sm text-outline">{perUnitLabel}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Field label="kcal" required>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={kcal}
                onChange={(e) => setKcal(e.target.value)}
                placeholder="e.g. 170"
                className={inputClass}
              />
            </Field>
            <Field label="Protein (g)">
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Carbs (g)">
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Fat (g)">
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {unit !== 'g' && unit !== 'ml' ? (
            <Field label="Piece weight (g)" hint="Informational, e.g. 150 g per cup">
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={pieceGrams}
                onChange={(e) => setPieceGrams(e.target.value)}
                className={inputClass}
              />
            </Field>
          ) : null}
          <Field
            label="Default quantity"
            hint={`Pre-filled in search, in ${unit === 'g' || unit === 'ml' ? unit : unit + 's'}`}
          >
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={defaultQty}
              onChange={(e) => setDefaultQty(e.target.value)}
              placeholder={unit === 'g' || unit === 'ml' ? '150' : '1'}
              className={inputClass}
            />
          </Field>
        </div>

        {error ? (
          <div className="font-label-sm text-tertiary-500 bg-tertiary-fixed/40 border border-[color:var(--color-tertiary-200)] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            <IconPlus className="h-3.5 w-3.5" />
            Save food
          </Button>
        </div>

        {customFoods.length ? (
          <div className="pt-4 border-t border-outline-variant flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-outline uppercase tracking-wider">
                Shared library ({customFoods.length})
              </span>
            </div>
            <div className="flex flex-col gap-1 max-h-48 overflow-y-auto">
              {customFoods.map((f) => (
                <div
                  key={f.id}
                  className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-surface-container-lowest border border-outline-variant"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-md text-on-surface truncate flex items-center gap-1.5">
                      {f.name}
                      {f.ownedByViewer ? (
                        <span className="px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant text-[9px] font-data-sm uppercase tracking-wider">
                          Mine
                        </span>
                      ) : null}
                    </span>
                    <span className="font-label-sm text-outline">
                      {f.category} · {Math.round(f.per.kcal)} kcal /{' '}
                      {f.unit === 'g' || f.unit === 'ml' ? `100${f.unit}` : f.unit}
                    </span>
                  </div>
                  {f.ownedByViewer ? (
                    <button
                      type="button"
                      onClick={() => removeFood.mutate(f.rowId)}
                      className="opacity-40 group-hover:opacity-100 p-1 rounded text-outline hover:text-tertiary-500 transition-colors"
                      aria-label={`Remove ${f.name}`}
                    >
                      <IconTrash className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </form>
    </Dialog>
  )
}

const inputClass = cn(
  'w-full h-9 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant',
  'font-body-md text-on-surface placeholder:text-outline',
  'focus:outline-none focus:border-primary-container transition-colors',
)

function Field({ label, hint, required, children }) {
  return (
    <label className="flex flex-col gap-1 min-w-0">
      <span className="font-label-sm text-on-surface-variant">
        {label}
        {required ? <span className="text-tertiary-500 ml-0.5">*</span> : null}
      </span>
      {children}
      {hint ? <span className="font-label-sm text-outline text-[11px]">{hint}</span> : null}
    </label>
  )
}

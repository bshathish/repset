import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { IconPlus, IconSearch, IconUtensils, IconX } from '@/components/icons'
import { cn } from '@/lib/utils'
import {
  computeItem,
  defaultMealName,
  pluralizeUnit,
  searchFoods,
  UNIT_LABEL,
} from '@/lib/food-db'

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
  const [showCustom, setShowCustom] = useState(false)
  const inputRef = useRef(null)

  const matches = useMemo(() => searchFoods(query, 6), [query])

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

  const addCustomItem = ({ name, kcal, protein, carbs, fat }) => {
    setItems((xs) => [
      ...xs,
      {
        key: `custom-${Date.now()}`,
        foodId: null,
        name,
        qty: 1,
        unit: 'piece',
        pieceLabel: 'item',
        kcal,
        protein,
        carbs,
        fat,
      },
    ])
    setShowCustom(false)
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

  return (
    <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <IconUtensils className="h-4 w-4 text-outline shrink-0" />
          <span className="font-label-sm text-outline uppercase tracking-wider">
            Dish Builder
          </span>
        </div>
        <input
          value={mealName}
          onChange={(e) => setMealName(e.target.value)}
          placeholder="Meal name (e.g. Breakfast)"
          className="h-8 px-3 rounded bg-surface-container-lowest border border-outline-variant font-label-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container transition-colors min-w-[160px]"
        />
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
                setShowCustom(false)
              }}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (!picked && matches[0]) pickFood(matches[0])
                  else if (picked) addItem()
                }
              }}
              placeholder="Search food (e.g. roasted channa, curd, egg…)"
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
                    <span className="font-label-md text-on-surface truncate">{f.name}</span>
                    <span className="font-label-sm text-outline">{f.category}</span>
                  </div>
                  <span className="font-data-sm text-outline shrink-0">
                    {f.per.kcal} kcal /{' '}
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
                  setShowCustom(true)
                }}
                className="w-full text-left px-3 py-2 rounded hover:bg-surface-container-low transition-colors flex items-center justify-between gap-2"
              >
                <span className="font-body-md text-on-surface-variant">
                  No match for “{query}”
                </span>
                <span className="font-label-md text-primary-container">
                  + Add as custom item
                </span>
              </button>
            )}
          </div>
        ) : null}
      </div>

      {showCustom ? <CustomItemForm initialName={query} onAdd={addCustomItem} onCancel={() => setShowCustom(false)} /> : null}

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
    </div>
  )
}

function CustomItemForm({ initialName, onAdd, onCancel }) {
  const [name, setName] = useState(initialName ?? '')
  const [kcal, setKcal] = useState('')
  const [p, setP] = useState('')
  const [c, setC] = useState('')
  const [f, setF] = useState('')

  const canAdd = name.trim() && Number.isFinite(parseInt(kcal, 10))

  const add = (e) => {
    e.preventDefault()
    if (!canAdd) return
    onAdd({
      name: name.trim(),
      kcal: parseInt(kcal, 10),
      protein: p === '' ? 0 : parseFloat(p),
      carbs: c === '' ? 0 : parseFloat(c),
      fat: f === '' ? 0 : parseFloat(f),
    })
  }

  return (
    <form
      onSubmit={add}
      className="p-3 rounded-lg bg-surface-container border border-outline-variant flex flex-col gap-2"
    >
      <div className="flex items-center justify-between">
        <span className="font-label-sm text-outline uppercase tracking-wider">
          Custom item (not in the database)
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-outline hover:text-on-surface"
          aria-label="Cancel"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Item name"
          className="sm:col-span-5 h-9 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant font-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container transition-colors"
        />
        <input
          type="number"
          value={kcal}
          onChange={(e) => setKcal(e.target.value)}
          placeholder="kcal"
          className="sm:col-span-2 h-9 px-2 rounded-lg bg-surface-container-lowest border border-outline-variant font-data-md text-on-surface placeholder:text-outline text-center focus:outline-none focus:border-primary-container transition-colors"
        />
        <input
          type="number"
          value={p}
          onChange={(e) => setP(e.target.value)}
          placeholder="P"
          className="sm:col-span-1 h-9 px-1 rounded-lg bg-surface-container-lowest border border-outline-variant font-data-md text-on-surface placeholder:text-outline text-center focus:outline-none focus:border-primary-container transition-colors"
        />
        <input
          type="number"
          value={c}
          onChange={(e) => setC(e.target.value)}
          placeholder="C"
          className="sm:col-span-1 h-9 px-1 rounded-lg bg-surface-container-lowest border border-outline-variant font-data-md text-on-surface placeholder:text-outline text-center focus:outline-none focus:border-primary-container transition-colors"
        />
        <input
          type="number"
          value={f}
          onChange={(e) => setF(e.target.value)}
          placeholder="F"
          className="sm:col-span-1 h-9 px-1 rounded-lg bg-surface-container-lowest border border-outline-variant font-data-md text-on-surface placeholder:text-outline text-center focus:outline-none focus:border-primary-container transition-colors"
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={!canAdd}
          className={cn('sm:col-span-2 w-full')}
        >
          <IconPlus className="h-3.5 w-3.5" />
          Add
        </Button>
      </div>
    </form>
  )
}

/**
 * Food database — curated set of common Indian + global staples with
 * approximate nutrition per 100 g (for weighed foods) or per piece / cup
 * (for discrete items).
 *
 * All values are approximations drawn from widely available public nutrition
 * tables. Treat them as reasonable estimates, not clinical references.
 *
 * Schema:
 *   { id, name, aliases, category, unit: 'g' | 'piece' | 'cup' | 'tbsp' | 'tsp' | 'ml',
 *     per: { kcal, p, c, f },        // per 100 g if unit='g', else per 1 unit
 *     pieceGrams?: number,            // informational, for piece/cup foods
 *     defaultQty?: number }           // sensible default qty when user adds
 */

export const FOODS = [
  // ---- Indian breakfast / snack ----
  { id: 'roasted-channa', name: 'Roasted channa', aliases: ['chickpeas', 'chana', 'roasted chickpeas'], category: 'Snack', unit: 'g', per: { kcal: 380, p: 19, c: 59, f: 6 }, defaultQty: 70 },
  { id: 'curd', name: 'Curd (plain, full-fat)', aliases: ['dahi', 'yogurt', 'yoghurt', 'plain yogurt'], category: 'Dairy', unit: 'g', per: { kcal: 98, p: 11, c: 4, f: 5 }, defaultQty: 150 },
  { id: 'egg-boiled', name: 'Boiled egg', aliases: ['egg', 'eggs', 'hard-boiled egg', 'boiled eggs'], category: 'Protein', unit: 'piece', per: { kcal: 72, p: 6.3, c: 0.4, f: 4.8 }, pieceGrams: 50, defaultQty: 2 },
  { id: 'idli', name: 'Idli', aliases: ['idly'], category: 'Breakfast', unit: 'piece', per: { kcal: 40, p: 2, c: 7, f: 0.3 }, pieceGrams: 40, defaultQty: 3 },
  { id: 'dosa-plain', name: 'Dosa (plain)', aliases: ['plain dosa', 'sada dosa'], category: 'Breakfast', unit: 'piece', per: { kcal: 130, p: 3, c: 25, f: 2 }, pieceGrams: 70, defaultQty: 2 },
  { id: 'masala-dosa', name: 'Masala dosa', aliases: [], category: 'Breakfast', unit: 'piece', per: { kcal: 250, p: 5, c: 36, f: 9 }, pieceGrams: 120, defaultQty: 1 },
  { id: 'vada', name: 'Medu vada', aliases: ['vada', 'vade'], category: 'Breakfast', unit: 'piece', per: { kcal: 120, p: 4, c: 12, f: 6 }, pieceGrams: 40, defaultQty: 2 },
  { id: 'poha', name: 'Poha (cooked)', aliases: ['pohe', 'beaten rice'], category: 'Breakfast', unit: 'g', per: { kcal: 130, p: 2.7, c: 23, f: 3 }, defaultQty: 150 },
  { id: 'upma', name: 'Upma', aliases: [], category: 'Breakfast', unit: 'g', per: { kcal: 140, p: 3, c: 22, f: 5 }, defaultQty: 150 },
  { id: 'chapati', name: 'Chapati / Roti', aliases: ['chapati', 'roti', 'phulka', 'chapatis', 'rotis'], category: 'Staple', unit: 'piece', per: { kcal: 95, p: 3, c: 15, f: 3 }, pieceGrams: 40, defaultQty: 2 },
  { id: 'paratha-plain', name: 'Paratha (plain)', aliases: ['plain paratha'], category: 'Staple', unit: 'piece', per: { kcal: 180, p: 5, c: 26, f: 6 }, pieceGrams: 70, defaultQty: 1 },
  { id: 'aloo-paratha', name: 'Aloo paratha', aliases: [], category: 'Staple', unit: 'piece', per: { kcal: 230, p: 6, c: 32, f: 9 }, pieceGrams: 100, defaultQty: 1 },
  { id: 'puri', name: 'Puri', aliases: ['poori'], category: 'Staple', unit: 'piece', per: { kcal: 85, p: 2, c: 11, f: 4 }, pieceGrams: 30, defaultQty: 2 },

  // ---- Indian lunch / dinner ----
  { id: 'rice-boiled-white', name: 'Boiled rice (white)', aliases: ['white rice', 'rice', 'boiled rice', 'plain rice'], category: 'Staple', unit: 'g', per: { kcal: 130, p: 2.7, c: 28, f: 0.3 }, defaultQty: 150 },
  { id: 'rice-boiled-brown', name: 'Boiled rice (brown)', aliases: ['brown rice'], category: 'Staple', unit: 'g', per: { kcal: 123, p: 2.6, c: 26, f: 1 }, defaultQty: 150 },
  { id: 'sambar', name: 'Sambar', aliases: ['sambhar', 'sambar dal'], category: 'Dal', unit: 'g', per: { kcal: 55, p: 3, c: 7, f: 2 }, defaultQty: 150 },
  { id: 'dal-tadka', name: 'Dal (toor/moong, cooked)', aliases: ['dal', 'toor dal', 'moong dal', 'lentil curry'], category: 'Dal', unit: 'g', per: { kcal: 110, p: 7, c: 15, f: 2 }, defaultQty: 150 },
  { id: 'rajma', name: 'Rajma (cooked)', aliases: ['kidney beans'], category: 'Dal', unit: 'g', per: { kcal: 127, p: 9, c: 23, f: 0.5 }, defaultQty: 150 },
  { id: 'chole', name: 'Chole / chana masala', aliases: ['chickpea curry', 'channa masala'], category: 'Dal', unit: 'g', per: { kcal: 164, p: 9, c: 27, f: 3 }, defaultQty: 150 },
  { id: 'paneer-raw', name: 'Paneer (raw)', aliases: ['cottage cheese'], category: 'Protein', unit: 'g', per: { kcal: 265, p: 18, c: 1.2, f: 21 }, defaultQty: 60 },
  { id: 'palak-paneer', name: 'Palak paneer', aliases: ['spinach paneer'], category: 'Curry', unit: 'g', per: { kcal: 160, p: 9, c: 7, f: 11 }, defaultQty: 150 },
  { id: 'chicken-curry', name: 'Chicken curry (home-style)', aliases: ['chicken masala', 'chicken gravy'], category: 'Curry', unit: 'g', per: { kcal: 170, p: 14, c: 6, f: 10 }, defaultQty: 150 },
  { id: 'veg-sabzi', name: 'Mixed vegetable sabzi', aliases: ['sabji', 'veg curry', 'vegetable curry'], category: 'Curry', unit: 'g', per: { kcal: 95, p: 3, c: 10, f: 5 }, defaultQty: 150 },
  { id: 'aloo-gobi', name: 'Aloo gobi', aliases: [], category: 'Curry', unit: 'g', per: { kcal: 110, p: 3, c: 15, f: 5 }, defaultQty: 150 },
  { id: 'biryani-chicken', name: 'Chicken biryani', aliases: ['biryani'], category: 'Rice', unit: 'g', per: { kcal: 190, p: 9, c: 25, f: 7 }, defaultQty: 200 },
  { id: 'curd-rice', name: 'Curd rice', aliases: ['dahi chawal'], category: 'Rice', unit: 'g', per: { kcal: 125, p: 4, c: 20, f: 3 }, defaultQty: 200 },

  // ---- Proteins ----
  { id: 'chicken-breast-cooked', name: 'Chicken breast (grilled/boiled)', aliases: ['chicken breast', 'grilled chicken'], category: 'Protein', unit: 'g', per: { kcal: 165, p: 31, c: 0, f: 3.6 }, defaultQty: 100 },
  { id: 'fish-grilled', name: 'Fish (grilled, white)', aliases: ['fish', 'grilled fish'], category: 'Protein', unit: 'g', per: { kcal: 130, p: 22, c: 0, f: 4 }, defaultQty: 120 },
  { id: 'tuna-canned', name: 'Tuna (canned, in water)', aliases: ['tuna'], category: 'Protein', unit: 'g', per: { kcal: 116, p: 26, c: 0, f: 1 }, defaultQty: 80 },
  { id: 'salmon-cooked', name: 'Salmon (cooked)', aliases: ['salmon'], category: 'Protein', unit: 'g', per: { kcal: 208, p: 20, c: 0, f: 13 }, defaultQty: 120 },
  { id: 'whey-isolate', name: 'Whey isolate (scoop)', aliases: ['whey protein', 'whey'], category: 'Protein', unit: 'piece', per: { kcal: 110, p: 25, c: 1, f: 0.5 }, pieceGrams: 30, defaultQty: 1 },

  // ---- Grains / breads ----
  { id: 'oats-dry', name: 'Oats (dry)', aliases: ['rolled oats', 'oatmeal'], category: 'Grain', unit: 'g', per: { kcal: 389, p: 17, c: 66, f: 7 }, defaultQty: 40 },
  { id: 'bread-white', name: 'Bread slice (white)', aliases: ['white bread'], category: 'Grain', unit: 'piece', per: { kcal: 80, p: 3, c: 14, f: 1 }, pieceGrams: 30, defaultQty: 2 },
  { id: 'bread-brown', name: 'Bread slice (brown / whole-wheat)', aliases: ['brown bread', 'whole wheat bread'], category: 'Grain', unit: 'piece', per: { kcal: 75, p: 4, c: 13, f: 1 }, pieceGrams: 30, defaultQty: 2 },

  // ---- Dairy ----
  { id: 'milk-whole', name: 'Milk (whole)', aliases: ['full fat milk'], category: 'Dairy', unit: 'ml', per: { kcal: 62, p: 3.2, c: 4.8, f: 3.3 }, pieceGrams: 100, defaultQty: 200 },
  { id: 'milk-skim', name: 'Milk (skimmed)', aliases: ['skim milk', 'toned milk'], category: 'Dairy', unit: 'ml', per: { kcal: 34, p: 3.4, c: 5, f: 0.1 }, pieceGrams: 100, defaultQty: 200 },
  { id: 'cheese-cheddar', name: 'Cheese (cheddar)', aliases: ['cheese'], category: 'Dairy', unit: 'g', per: { kcal: 402, p: 25, c: 1.3, f: 33 }, defaultQty: 30 },

  // ---- Fruit ----
  { id: 'banana', name: 'Banana (medium)', aliases: [], category: 'Fruit', unit: 'piece', per: { kcal: 105, p: 1.3, c: 27, f: 0.4 }, pieceGrams: 120, defaultQty: 1 },
  { id: 'apple', name: 'Apple (medium)', aliases: [], category: 'Fruit', unit: 'piece', per: { kcal: 95, p: 0.5, c: 25, f: 0.3 }, pieceGrams: 180, defaultQty: 1 },
  { id: 'orange', name: 'Orange (medium)', aliases: [], category: 'Fruit', unit: 'piece', per: { kcal: 62, p: 1.2, c: 15, f: 0.2 }, pieceGrams: 130, defaultQty: 1 },
  { id: 'mango', name: 'Mango (medium)', aliases: [], category: 'Fruit', unit: 'piece', per: { kcal: 200, p: 2.8, c: 50, f: 1.3 }, pieceGrams: 200, defaultQty: 1 },

  // ---- Vegetables ----
  { id: 'potato-boiled', name: 'Potato (boiled)', aliases: ['boiled potato'], category: 'Vegetable', unit: 'g', per: { kcal: 87, p: 2, c: 20, f: 0.1 }, defaultQty: 150 },
  { id: 'sweet-potato-boiled', name: 'Sweet potato (boiled)', aliases: [], category: 'Vegetable', unit: 'g', per: { kcal: 76, p: 1.4, c: 18, f: 0.1 }, defaultQty: 150 },
  { id: 'spinach-cooked', name: 'Spinach (cooked)', aliases: ['palak'], category: 'Vegetable', unit: 'g', per: { kcal: 23, p: 3, c: 3.8, f: 0.3 }, defaultQty: 100 },
  { id: 'broccoli-cooked', name: 'Broccoli (cooked)', aliases: [], category: 'Vegetable', unit: 'g', per: { kcal: 35, p: 2.4, c: 7, f: 0.4 }, defaultQty: 100 },

  // ---- Nuts / fats ----
  { id: 'almonds', name: 'Almonds', aliases: [], category: 'Nuts', unit: 'g', per: { kcal: 579, p: 21, c: 22, f: 50 }, defaultQty: 20 },
  { id: 'peanuts', name: 'Peanuts', aliases: ['groundnut'], category: 'Nuts', unit: 'g', per: { kcal: 567, p: 26, c: 16, f: 49 }, defaultQty: 20 },
  { id: 'walnuts', name: 'Walnuts', aliases: [], category: 'Nuts', unit: 'g', per: { kcal: 654, p: 15, c: 14, f: 65 }, defaultQty: 20 },
  { id: 'peanut-butter', name: 'Peanut butter', aliases: [], category: 'Nuts', unit: 'tbsp', per: { kcal: 90, p: 4, c: 3, f: 8 }, pieceGrams: 16, defaultQty: 1 },
  { id: 'butter', name: 'Butter', aliases: [], category: 'Fat', unit: 'tsp', per: { kcal: 36, p: 0, c: 0, f: 4 }, pieceGrams: 5, defaultQty: 1 },
  { id: 'ghee', name: 'Ghee', aliases: ['clarified butter'], category: 'Fat', unit: 'tsp', per: { kcal: 45, p: 0, c: 0, f: 5 }, pieceGrams: 5, defaultQty: 1 },
  { id: 'olive-oil', name: 'Olive oil', aliases: [], category: 'Fat', unit: 'tsp', per: { kcal: 40, p: 0, c: 0, f: 4.5 }, pieceGrams: 5, defaultQty: 1 },

  // ---- Sweeteners ----
  { id: 'sugar', name: 'Sugar', aliases: ['white sugar'], category: 'Sweetener', unit: 'tsp', per: { kcal: 16, p: 0, c: 4, f: 0 }, pieceGrams: 4, defaultQty: 1 },
  { id: 'honey', name: 'Honey', aliases: [], category: 'Sweetener', unit: 'tbsp', per: { kcal: 64, p: 0, c: 17, f: 0 }, pieceGrams: 21, defaultQty: 1 },
  { id: 'jaggery', name: 'Jaggery', aliases: ['gur'], category: 'Sweetener', unit: 'g', per: { kcal: 383, p: 0, c: 97, f: 0 }, defaultQty: 10 },

  // ---- Beverages ----
  { id: 'tea-milk-sugar', name: 'Tea (with milk + sugar)', aliases: ['chai', 'chai with sugar'], category: 'Beverage', unit: 'piece', per: { kcal: 60, p: 2, c: 8, f: 2 }, pieceGrams: 200, defaultQty: 1 },
  { id: 'coffee-black', name: 'Coffee (black, no sugar)', aliases: ['black coffee'], category: 'Beverage', unit: 'piece', per: { kcal: 2, p: 0.3, c: 0, f: 0 }, pieceGrams: 200, defaultQty: 1 },
  { id: 'coffee-milk', name: 'Coffee (with milk + sugar)', aliases: ['filter coffee', 'coffee'], category: 'Beverage', unit: 'piece', per: { kcal: 70, p: 2, c: 10, f: 2 }, pieceGrams: 200, defaultQty: 1 },
  { id: 'coconut-water', name: 'Coconut water', aliases: [], category: 'Beverage', unit: 'ml', per: { kcal: 19, p: 0.7, c: 3.7, f: 0.2 }, pieceGrams: 100, defaultQty: 250 },
  { id: 'orange-juice', name: 'Orange juice', aliases: ['OJ'], category: 'Beverage', unit: 'ml', per: { kcal: 45, p: 0.7, c: 10, f: 0.2 }, pieceGrams: 100, defaultQty: 200 },
]

/** Unit → human label for display. */
export const UNIT_LABEL = {
  g: 'g',
  piece: 'piece',
  cup: 'cup',
  tbsp: 'tbsp',
  tsp: 'tsp',
  ml: 'ml',
}

export function pluralizeUnit(unit, qty) {
  if (unit === 'piece') return qty === 1 ? 'piece' : 'pieces'
  return unit
}

export function getFoodById(id) {
  return FOODS.find((f) => f.id === id) ?? null
}

/** Compute nutrition for a given food + quantity. */
export function computeItem(food, qty) {
  if (!food || !Number.isFinite(qty) || qty <= 0) {
    return { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  }
  const factor = food.unit === 'g' || food.unit === 'ml' ? qty / 100 : qty
  return {
    kcal: Math.round(food.per.kcal * factor),
    protein: +(food.per.p * factor).toFixed(1),
    carbs: +(food.per.c * factor).toFixed(1),
    fat: +(food.per.f * factor).toFixed(1),
  }
}

/**
 * Loose match: splits the query into tokens and scores each food by how many
 * of its name/aliases tokens match. Best matches first.
 *
 * `extras` lets callers mix in additional foods (e.g. the user's saved custom
 * library) without mutating FOODS. Custom foods are nudged ahead of built-ins
 * on equal score so the user's own entries win.
 */
export function searchFoods(query, limit = 8, extras = []) {
  const pool = extras.length ? [...extras, ...FOODS] : FOODS
  const q = (query ?? '').trim().toLowerCase()
  if (!q) {
    return pool.slice().sort((a, b) => a.name.localeCompare(b.name)).slice(0, limit)
  }
  const tokens = q.split(/\s+/).filter(Boolean)
  const scored = []
  for (const food of pool) {
    const haystack = [food.name, ...(food.aliases ?? [])].join(' ').toLowerCase()
    let score = 0
    for (const t of tokens) {
      if (haystack.includes(t)) score += 2
      if (food.name.toLowerCase().startsWith(t)) score += 3
    }
    if (score > 0) {
      if (food.custom) score += 0.5
      scored.push({ food, score })
    }
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.food)
}

/** Default meal name based on time of day. */
export function defaultMealName(now = new Date()) {
  const h = now.getHours()
  if (h < 11) return 'Breakfast'
  if (h < 15) return 'Lunch'
  if (h < 17) return 'Snack'
  return 'Dinner'
}

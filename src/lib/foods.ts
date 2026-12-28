// Common foods with macros built in, for one tap logging.
// Values are per the listed serving, from USDA FoodData Central or typical US
// package labels (marked check: brands differ, so compare with your label).
export type FoodItem = {
  id: string;
  name: string;
  serving: string; // what 1 serving means
  grams?: number; // weight of 1 serving, so amounts can be typed in grams
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  check?: boolean;
  tags?: string;
};

export const FOODS: FoodItem[] = [
  { id: 'egg-whites', name: 'Egg whites (liquid)', serving: '1/2 cup', grams: 122, kcal: 63, protein: 13.3, carbs: 0.9, fat: 0.2, tags: 'egg' },
  { id: 'whole-egg', name: 'Whole egg, large', serving: '1 egg', grams: 50, kcal: 72, protein: 6.3, carbs: 0.4, fat: 4.8, tags: 'egg' },
  { id: 'spinach', name: 'Spinach, raw', serving: '2 cups', grams: 60, kcal: 14, protein: 1.7, carbs: 2.2, fat: 0.2, tags: 'greens veggies' },
  { id: 'beef-96', name: 'Ground beef 96/4 (raw weight)', serving: '4 oz', grams: 112, kcal: 140, protein: 24, carbs: 0, fat: 4.5, check: true, tags: 'lean beef meat' },
  { id: 'minute-rice', name: 'Minute white rice (cooked)', serving: '1 cup cooked (1/2 cup dry)', kcal: 160, protein: 3, carbs: 36, fat: 0, check: true, tags: 'instant rice carbs' },
  { id: 'white-rice', name: 'White rice, cooked', serving: '1 cup', grams: 158, kcal: 205, protein: 4.3, carbs: 44.5, fat: 0.4, tags: 'carbs' },
  { id: 'chicken-breast', name: 'Chicken breast (raw weight)', serving: '4 oz', grams: 112, kcal: 134, protein: 25, carbs: 0, fat: 2.9, tags: 'meat' },
  { id: 'tilapia', name: 'Tilapia (raw weight)', serving: '6 oz', grams: 170, kcal: 163, protein: 34, carbs: 0, fat: 2.9, tags: 'fish' },
  { id: 'shrimp', name: 'Shrimp (raw weight)', serving: '4 oz', grams: 112, kcal: 95, protein: 22.5, carbs: 0, fat: 0.6, tags: 'fish seafood' },
  { id: 'tuna-can', name: 'Tuna in water, drained', serving: '1 can (5 oz)', kcal: 120, protein: 27, carbs: 0, fat: 1, check: true, tags: 'fish' },
  { id: 'cottage-2', name: 'Cottage cheese 2%', serving: '1/2 cup', grams: 113, kcal: 90, protein: 12, carbs: 5, fat: 2.5, tags: 'dairy' },
  { id: 'greek-yogurt-0', name: 'Greek yogurt, nonfat plain', serving: '1 cup (170 g)', grams: 170, kcal: 100, protein: 17, carbs: 6, fat: 0.7, tags: 'dairy' },
  { id: 'string-cheese', name: 'String cheese', serving: '1 stick', grams: 28, kcal: 80, protein: 7, carbs: 1, fat: 6, tags: 'dairy snack' },
  { id: 'potato', name: 'Potatoes, roasted', serving: '100 g', grams: 100, kcal: 93, protein: 2.5, carbs: 21, fat: 0.1, tags: 'carbs' },
  { id: 'olive-oil', name: 'Olive oil', serving: '1 tsp', grams: 4.5, kcal: 40, protein: 0, carbs: 0, fat: 4.5, tags: 'fat' },
  { id: 'avocado', name: 'Avocado', serving: '1/2 avocado', grams: 68, kcal: 109, protein: 1.3, carbs: 5.8, fat: 10, tags: 'fat' },
  { id: 'strawberries', name: 'Strawberries', serving: '1 cup', grams: 152, kcal: 49, protein: 1, carbs: 11.7, fat: 0.5, tags: 'fruit' },
  { id: 'banana', name: 'Banana, medium', serving: '1 banana', grams: 118, kcal: 105, protein: 1.3, carbs: 27, fat: 0.4, tags: 'fruit' },
  { id: 'honey', name: 'Honey', serving: '1 tbsp', grams: 21, kcal: 64, protein: 0, carbs: 17, fat: 0, tags: 'sweet' },
  { id: 'broccoli', name: 'Broccoli, cooked', serving: '1 cup', grams: 156, kcal: 55, protein: 3.7, carbs: 11, fat: 0.6, tags: 'veggies' },
  { id: 'greens', name: 'Mixed greens and veggies', serving: '2 cups', grams: 85, kcal: 20, protein: 1.5, carbs: 4, fat: 0.2, tags: 'salad' },
  { id: 'low-carb-toast', name: 'Low-carb bread', serving: '1 slice', kcal: 45, protein: 5, carbs: 9, fat: 1, check: true, tags: 'toast fiber' },
  { id: 'protein-bar', name: 'Protein bar (no peanuts)', serving: '1 bar', kcal: 200, protein: 20, carbs: 22, fat: 7, check: true, tags: 'snack fiber' },
];

export type Amount = { mult: number; label: string };

/** Macros for an amount of a food, rounded the way labels are. */
export function scaleFood(f: FoodItem, a: Amount) {
  const r = (x: number) => Math.round(x * a.mult * 10) / 10;
  return { name: `${f.name}, ${a.label}`, calories: Math.round(f.kcal * a.mult), protein: r(f.protein), carbs: r(f.carbs), fat: r(f.fat) };
}

/** "2 x 1/2 cup" style label for a number of servings. */
export function servingsLabel(f: FoodItem, mult: number): string {
  return mult === 1 ? f.serving : `${mult} x ${f.serving}`;
}

export function searchFoods(q: string): FoodItem[] {
  const t = q.trim().toLowerCase();
  if (!t) return FOODS;
  return FOODS.filter((f) => `${f.name} ${f.tags ?? ''}`.toLowerCase().includes(t));
}

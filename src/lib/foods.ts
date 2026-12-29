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
  { id: 'chicken-cooked', name: 'Chicken breast (cooked weight)', serving: '3 oz', grams: 85, kcal: 140, protein: 26.4, carbs: 0, fat: 3.1, tags: 'meat meal plan' },
  { id: 'mozzarella', name: 'Mozzarella, part skim', serving: '28 g (1 oz)', grams: 28, kcal: 72, protein: 6.9, carbs: 0.8, fat: 4.5, tags: 'cheese dairy' },
  { id: 'mixed-berries', name: 'Mixed berries', serving: '1 cup', grams: 140, kcal: 70, protein: 1, carbs: 17, fat: 0.5, check: true, tags: 'fruit berry' },
  { id: 'blueberries', name: 'Blueberries', serving: '1 cup', grams: 148, kcal: 84, protein: 1.1, carbs: 21.4, fat: 0.5, tags: 'fruit berry' },
  { id: 'raspberries', name: 'Raspberries', serving: '1 cup', grams: 123, kcal: 64, protein: 1.5, carbs: 14.7, fat: 0.8, tags: 'fruit berry fiber' },
  { id: 'blackberries', name: 'Blackberries', serving: '1 cup', grams: 144, kcal: 62, protein: 2, carbs: 13.8, fat: 0.7, tags: 'fruit berry fiber' },
  { id: 'oats-dry', name: 'Oats (dry weight)', serving: '40 g (1/2 cup)', grams: 40, kcal: 152, protein: 5.3, carbs: 27.1, fat: 2.6, tags: 'oatmeal carbs' },
  { id: 'protein-powder', name: 'Whey protein powder', serving: '1 scoop (30 g)', grams: 30, kcal: 120, protein: 24, carbs: 3, fat: 1.5, check: true, tags: 'shake' },
  { id: 'brown-rice', name: 'Brown rice, cooked', serving: '1 cup', grams: 195, kcal: 248, protein: 5.5, carbs: 51.7, fat: 2, tags: 'carbs' },
  { id: 'sweet-potato', name: 'Sweet potato, baked', serving: '100 g', grams: 100, kcal: 90, protein: 2, carbs: 20.7, fat: 0.2, tags: 'carbs potatoes' },
  { id: 'cream-of-rice', name: 'Cream of rice (dry)', serving: '1/4 cup (45 g)', grams: 45, kcal: 170, protein: 3, carbs: 38, fat: 0, check: true, tags: 'carbs cereal' },
  { id: 'rice-cake', name: 'Rice cake, plain', serving: '1 cake', grams: 9, kcal: 35, protein: 0.7, carbs: 7.3, fat: 0.3, tags: 'carbs snack' },
  { id: 'apple', name: 'Apple, medium', serving: '1 apple', grams: 182, kcal: 95, protein: 0.5, carbs: 25, fat: 0.3, tags: 'fruit' },
  { id: 'whole-grain-bread', name: 'Whole grain bread', serving: '1 slice', grams: 32, kcal: 81, protein: 4, carbs: 13.8, fat: 1.1, check: true, tags: 'toast carbs' },
  { id: 'bagel', name: 'Bagel, plain', serving: '1 medium', grams: 105, kcal: 270, protein: 10.5, carbs: 53, fat: 1.7, check: true, tags: 'carbs bread' },
  { id: 'cereal', name: 'Cereal (like Cheerios)', serving: '1 1/2 cups (39 g)', grams: 39, kcal: 140, protein: 5, carbs: 29, fat: 2.5, check: true, tags: 'carbs breakfast fiber' },
  { id: 'quinoa', name: 'Quinoa, cooked', serving: '1 cup', grams: 185, kcal: 222, protein: 8.1, carbs: 39.4, fat: 3.6, tags: 'carbs' },
  { id: 'black-beans', name: 'Black beans, cooked', serving: '1/2 cup', grams: 86, kcal: 114, protein: 7.6, carbs: 20.4, fat: 0.5, tags: 'carbs beans fiber' },
  { id: 'turkey-97', name: 'Ground turkey 97/3 (raw weight)', serving: '4 oz', grams: 112, kcal: 130, protein: 25, carbs: 0, fat: 3.5, check: true, tags: 'meat lean' },
  { id: 'sirloin', name: 'Lean sirloin steak (raw weight)', serving: '4 oz', grams: 112, kcal: 160, protein: 25.5, carbs: 0, fat: 5.8, tags: 'beef meat steak' },
  { id: 'salmon-sockeye', name: 'Sockeye salmon (raw weight)', serving: '4 oz', grams: 112, kcal: 147, protein: 24.9, carbs: 0, fat: 5.3, tags: 'fish' },
  { id: 'mahi', name: 'Mahi mahi (raw weight)', serving: '4 oz', grams: 112, kcal: 95, protein: 20.7, carbs: 0, fat: 0.8, tags: 'fish' },
  { id: 'asparagus', name: 'Asparagus, cooked', serving: '100 g', grams: 100, kcal: 22, protein: 2.4, carbs: 4.1, fat: 0.2, tags: 'veggies greens' },
  { id: 'brussels', name: 'Brussels sprouts, cooked', serving: '1 cup', grams: 156, kcal: 56, protein: 4, carbs: 11, fat: 0.8, tags: 'veggies greens fiber' },
  { id: 'green-beans', name: 'Green beans, cooked', serving: '1 cup', grams: 125, kcal: 44, protein: 2.4, carbs: 9.9, fat: 0.4, tags: 'veggies greens fiber' },
  { id: 'zucchini', name: 'Zucchini, cooked', serving: '1 cup', grams: 180, kcal: 27, protein: 2, carbs: 4.9, fat: 0.7, tags: 'veggies' },
  { id: 'avocado-oil', name: 'Avocado oil', serving: '1 tsp', grams: 4.5, kcal: 40, protein: 0, carbs: 0, fat: 4.5, tags: 'fat' },
  { id: 'almond-butter', name: 'Almond butter (no peanuts)', serving: '1 tbsp', grams: 16, kcal: 98, protein: 3.4, carbs: 3, fat: 8.9, tags: 'nut butter fat' },
  { id: 'yogurt-lowfat', name: 'Yogurt, low fat plain', serving: '1 cup', grams: 245, kcal: 154, protein: 12.9, carbs: 17.2, fat: 3.8, tags: 'dairy' },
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

/** Shown first, before "Show all": the everyday meal plan foods. */
export const STAPLES = ['egg-whites', 'whole-egg', 'mozzarella', 'mixed-berries', 'oats-dry', 'protein-powder', 'chicken-cooked', 'white-rice', 'minute-rice', 'greens', 'spinach', 'olive-oil', 'beef-96', 'greek-yogurt-0'];

export function searchFoods(q: string, all = true): FoodItem[] {
  const t = q.trim().toLowerCase();
  if (!t) {
    const first = STAPLES.map((id) => FOODS.find((f) => f.id === id)!).filter(Boolean);
    return all ? [...first, ...FOODS.filter((f) => !STAPLES.includes(f.id))] : first;
  }
  return FOODS.filter((f) => `${f.name} ${f.tags ?? ''}`.toLowerCase().includes(t));
}

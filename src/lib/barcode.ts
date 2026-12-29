// Barcode lookup with Open Food Facts, a free, open food database (no account,
// no key). Foods you scan are kept on this phone so the next lookup is instant.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FoodItem } from './foods';

const r1 = (n: number) => Math.round(n * 10) / 10;
const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : typeof v === 'string' && v.trim() && isFinite(Number(v)) ? Number(v) : undefined);

/** Turn an Open Food Facts answer into a food. null when there is not enough to use. */
export function offToFood(code: string, json: unknown): FoodItem | null {
  const j = json as { status?: number; product?: Record<string, unknown> };
  const p = j?.product;
  if (!p || j.status === 0) return null;
  const n = (p.nutriments ?? {}) as Record<string, unknown>;
  const name = [p.brands ? String(p.brands).split(',')[0].trim() : '', String(p.product_name ?? '').trim()].filter(Boolean).join(' ') || `Barcode ${code}`;
  const sq = num(p.serving_quantity);
  const kcalServ = num(n['energy-kcal_serving']);
  const kcal100 = num(n['energy-kcal_100g']) ?? (num(n['energy_100g']) !== undefined ? num(n['energy_100g'])! / 4.184 : undefined);
  if (kcalServ !== undefined || (sq && kcal100 !== undefined)) {
    // Per serving: what is printed on the front of most labels.
    const f = (k: string) => num(n[`${k}_serving`]) ?? (sq && num(n[`${k}_100g`]) !== undefined ? (num(n[`${k}_100g`])! * sq) / 100 : 0);
    return {
      id: `off-${code}`,
      name,
      serving: String(p.serving_size ?? (sq ? `${sq} g` : '1 serving')),
      grams: sq || undefined,
      kcal: Math.round(kcalServ ?? (kcal100! * sq!) / 100),
      protein: r1(f('proteins')),
      carbs: r1(f('carbohydrates')),
      fat: r1(f('fat')),
      tags: 'scanned',
    };
  }
  if (kcal100 === undefined) return null;
  return {
    id: `off-${code}`,
    name,
    serving: '100 g',
    grams: 100,
    kcal: Math.round(kcal100),
    protein: r1(num(n.proteins_100g) ?? 0),
    carbs: r1(num(n.carbohydrates_100g) ?? 0),
    fat: r1(num(n.fat_100g) ?? 0),
    tags: 'scanned',
  };
}

const KEY = 'duofit:scanned';

export async function savedScans(): Promise<Record<string, FoodItem>> {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}');
  } catch {
    return {};
  }
}

export async function lookupBarcode(raw: string): Promise<FoodItem | null> {
  const code = raw.replace(/\D/g, '');
  if (code.length < 6) throw new Error('That barcode looks too short. Check the numbers under the lines.');
  const mine = await savedScans();
  if (mine[code]) return mine[code];
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,nutriments,serving_size,serving_quantity`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('The food database did not answer. Try again in a minute, or type the food in.');
  const food = offToFood(code, await res.json());
  if (food) {
    mine[code] = food;
    AsyncStorage.setItem(KEY, JSON.stringify(mine)).catch(() => {});
  }
  return food;
}

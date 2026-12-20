import { addDays, daysBetween } from './dates';

export type Point = { date: string; value: number };

/** Trailing 7 day average for each point (uses every point within the last 7 days). */
export function sevenDayAverage(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((p) => {
    const from = addDays(p.date, -6);
    const win = sorted.filter((q) => q.date >= from && q.date <= p.date);
    const avg = win.reduce((s, q) => s + q.value, 0) / win.length;
    return { date: p.date, value: Math.round(avg * 10) / 10 };
  });
}

/** Merge weigh-ins and check-in weights, one value per day (weigh-in wins). */
export function mergeWeights(weighIns: Point[], checkins: Point[]): Point[] {
  const map = new Map<string, number>();
  checkins.forEach((p) => map.set(p.date, p.value));
  weighIns.forEach((p) => map.set(p.date, p.value));
  return [...map.entries()].map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date));
}

export function sum<T>(rows: T[], key: keyof T): number {
  return rows.reduce((s, r) => s + (Number(r[key]) || 0), 0);
}

export function spanDays(points: Point[]): number {
  if (points.length < 2) return 0;
  return daysBetween(points[0].date, points[points.length - 1].date);
}

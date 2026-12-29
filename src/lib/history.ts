// What you did last time for each exercise, and your best weight, from past workouts.
import type { ExerciseRow, SetRow, Workout } from './types';

const key = (n: string) => n.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

export type Past = { date: string; sets: SetRow[]; best: number };

export function buildHistory(workouts: Workout[], skipId?: string) {
  const map = new Map<string, Past>();
  // Newest first, so the first one we see is "last time".
  const sorted = [...workouts].filter((w) => w.id !== skipId).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  for (const w of sorted) {
    for (const e of w.exercises ?? []) {
      if (e.status === 'skipped' || !e.sets?.length) continue;
      const k = key(e.name);
      const top = Math.max(0, ...e.sets.map((s) => parseFloat(s.weight ?? '') || 0));
      const have = map.get(k);
      if (!have) map.set(k, { date: w.date, sets: e.sets, best: top });
      else if (top > have.best) have.best = top;
    }
  }
  return (name: string) => map.get(key(name));
}

/** Rest time asked for in the plan, like "rest 2 min" or "rest 90 sec". */
export function restSeconds(e: ExerciseRow): number {
  const t = `${e.planned ?? ''} ${e.plan_notes ?? ''}`.toLowerCase();
  const m = t.match(/rest\s*(\d+(?:\.\d+)?)\s*(?:-\s*\d+(?:\.\d+)?\s*)?(min|m\b|minutes?|sec|s\b|seconds?)/);
  if (!m) return 90;
  const n = parseFloat(m[1]);
  return Math.round(m[2].startsWith('m') ? n * 60 : n);
}

export function pastText(sets: SetRow[]): string {
  return sets
    .map((s) => (s.reps || s.weight ? `${s.reps || '?'}${s.weight ? ` x ${s.weight}` : ''}` : [s.time, s.distance].filter(Boolean).join(' ')))
    .filter(Boolean)
    .join(', ');
}

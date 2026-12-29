// Turns health records (from Health Connect on Android) into things Duo Fit
// keeps: weigh-ins, workouts and daily steps. Pure code, so it can be tested.
import { toISO } from './dates';

/** Steps are kept in a special plans row so the coach and partner can read them. */
export const HEALTH_DATE = '2000-01-04';

export type HWeight = { id: string; time: string; lb: number };
export type HSession = { id: string; start: string; end: string; type: string; title?: string };
export type HSteps = { date: string; steps: number };

export type WorkoutDraft = { tag: string; date: string; title: string; kind: string; duration_min: number; notes: string };

/** Local date (YYYY-MM-DD) of an ISO time. */
export const localDate = (iso: string) => toISO(new Date(iso));

/** "ROWING_MACHINE" -> "Rowing machine" */
export function typeLabel(type: string): string {
  const t = type.replace(/_/g, ' ').toLowerCase().trim();
  return t ? t[0].toUpperCase() + t.slice(1) : 'Workout';
}

export function kindFor(type: string): string {
  const t = type.toUpperCase();
  if (/WEIGHT|STRENGTH|CALISTHENICS/.test(t)) return 'strength';
  if (/RUN/.test(t)) return 'run';
  if (/HIGH_INTENSITY|BOOT_CAMP|CIRCUIT/.test(t)) return 'conditioning';
  if (/YOGA|PILATES|STRETCH|FLEXIBILITY/.test(t)) return 'mobility';
  if (/WALK|BIK|ROW|ELLIPTICAL|STAIR|SWIM|HIK/.test(t)) return 'conditioning';
  return 'other';
}

export const healthTag = (id: string) => `[from health: ${id}]`;

/** Workouts from the watch or phone that are not already in Duo Fit. */
export function newWorkouts(sessions: HSession[], existingNotes: (string | null)[]): WorkoutDraft[] {
  const have = existingNotes.join('\n');
  return sessions
    .filter((s) => !have.includes(healthTag(s.id)))
    .map((s) => {
      const mins = Math.max(1, Math.round((new Date(s.end).getTime() - new Date(s.start).getTime()) / 60000));
      return { tag: healthTag(s.id), date: localDate(s.start), title: s.title?.trim() || typeLabel(s.type), kind: kindFor(s.type), duration_min: mins, notes: '' };
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** The last weight on each day that has no weigh-in in Duo Fit yet. */
export function newWeights(weights: HWeight[], haveDates: string[]): { date: string; weight: number }[] {
  const byDay = new Map<string, HWeight>();
  for (const w of weights) {
    const d = localDate(w.time);
    const cur = byDay.get(d);
    if (!cur || w.time > cur.time) byDay.set(d, w);
  }
  return [...byDay.entries()]
    .filter(([d]) => !haveDates.includes(d))
    .map(([date, w]) => ({ date, weight: Math.round(w.lb * 10) / 10 }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

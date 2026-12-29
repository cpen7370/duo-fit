// Turning a planned session into a log, and spotting where the log differs
// from the plan, so the coach can review swaps, skips and comments.
import { describeExercise, PlanExercise, PlanSession } from './plan';
import type { ExerciseMode, ExerciseRow, SetRow } from './types';

const CARDIO = /\b(run|runs|running|jog|jogging|walk|walking|bike|biking|cycle|cycling|row|rower|rowing|ski|skierg|erg|cardio|interval|intervals|swim|stair|stairmaster|elliptical|treadmill|incline)\b/i;
const LOADED = /\b(sled|carry|carries|lunge|lunges|deadlift|wall ?ball|thruster|press|squat|curl|row with|dumbbell|barbell|kettlebell|cable)\b/i;

/** Guess how an exercise is logged: reps and weight, or time and distance. */
export function guessMode(name: string, e?: Partial<PlanExercise>): ExerciseMode {
  const heavy = e && e.weight !== undefined && e.weight !== '' && /\d/.test(String(e.weight));
  if (heavy) return 'weights';
  if (e && /^\d+(-\d+)?$/.test(String(e.reps ?? '').trim())) return 'weights';
  if (CARDIO.test(name) && !LOADED.test(name)) return 'cardio';
  if (e && (e.distance || e.time) && !e.reps) return 'cardio';
  return 'weights';
}

export const blankSet = (): SetRow => ({ reps: '', weight: '', time: '', distance: '', pace: '' });

const numeric = (v: unknown) => typeof v === 'number' || /^\d+(\.\d+)?$/.test(String(v ?? '').trim());

/** Build the editable log for a planned session. Warm ups become one tick box row per warm up section. */
export function prefillFromPlan(ps: PlanSession): ExerciseRow[] {
  const rows: ExerciseRow[] = [];
  const warmups = new Map<string, PlanExercise[]>();
  for (const e of ps.exercises) {
    if (e.warmup) {
      const g = e.group || 'Warm up';
      if (!warmups.has(g)) {
        warmups.set(g, []);
        rows.push({ name: g, planned_name: g, mode: 'check', status: 'done', sets: [], group: g, planned: '' });
      }
      warmups.get(g)!.push(e);
      continue;
    }
    const mode = guessMode(e.name, e);
    const n = mode === 'cardio' ? 1 : Math.min(Math.max(Number(e.sets) || 1, 1), 10);
    rows.push({
      name: e.name,
      planned_name: e.name,
      planned: describeExercise(e) || undefined,
      plan_notes: e.notes,
      group: e.group,
      mode,
      status: 'done',
      sets: Array.from({ length: n }, () => ({
        ...blankSet(),
        reps: mode === 'weights' && numeric(e.reps) ? String(e.reps) : '',
        weight: mode === 'weights' && typeof e.weight === 'number' ? String(e.weight) : '',
        time: mode === 'cardio' && e.time && !(Number(e.sets) > 1) ? e.time : '',
        distance: mode === 'cardio' && e.distance ? e.distance : '',
      })),
    });
  }
  for (const r of rows) {
    if (r.mode === 'check' && warmups.has(r.name)) {
      r.planned = warmups.get(r.name)!.map((e) => [e.name, describeExercise(e)].filter(Boolean).join(' ')).join('; ');
    }
  }
  return rows;
}

export type Deviation = { kind: 'swapped' | 'changed' | 'skipped' | 'added'; name: string; text: string };

/** Where the log differs from the plan, in plain words. */
export function deviations(exercises: ExerciseRow[]): Deviation[] {
  const fromPlan = exercises.some((e) => e.planned_name);
  const out: Deviation[] = [];
  for (const e of exercises) {
    const note = e.comment?.trim() ? ` Note: ${e.comment.trim()}` : '';
    if (e.status === 'skipped') {
      out.push({ kind: 'skipped', name: e.planned_name || e.name, text: `Skipped ${e.planned_name || e.name}.${note}` });
    } else if (e.planned_name && e.name.trim() && e.name.trim() !== e.planned_name) {
      out.push({ kind: 'swapped', name: e.planned_name, text: `Swapped ${e.planned_name} for ${e.name.trim()}.${note}` });
    } else if (e.status === 'changed') {
      out.push({ kind: 'changed', name: e.name, text: `Did ${e.name} differently.${note}` });
    } else if (fromPlan && !e.planned_name && e.name.trim()) {
      out.push({ kind: 'added', name: e.name, text: `Added ${e.name.trim()}.${note}` });
    } else if (note) {
      out.push({ kind: 'changed', name: e.name, text: `${e.name}:${note}` });
    }
  }
  return out;
}

/** One line per set, for read only views. */
export function setText(st: SetRow, mode: ExerciseMode | undefined): string {
  if (mode === 'cardio') return [st.time, st.distance, st.pace && `pace ${st.pace}`].filter(Boolean).join(', ');
  return [st.reps && `${st.reps} reps`, st.weight && `${st.weight} lb`, st.time].filter(Boolean).join(', ');
}

/** Drop empty sets and blank rows before saving. Skipped and tick box rows are kept. */
export function cleanForSave(exercises: ExerciseRow[]): ExerciseRow[] {
  return exercises
    .filter((e) => e.name.trim())
    .map((e) => {
      const out: ExerciseRow = { ...e, name: e.name.trim(), sets: e.status === 'skipped' || e.mode === 'check' ? [] : e.sets.filter((st) => Object.entries(st).some(([k, v]) => k !== 'done' && String(v ?? '').trim())) };
      if (!out.comment?.trim()) delete out.comment;
      return out;
    });
}

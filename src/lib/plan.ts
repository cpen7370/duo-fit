// Weekly plan import. The parser is forgiving: it accepts the documented
// format (see docs/plan-format.md) plus common alternate key names.
import { addDays, dayName, isValidISO } from './dates';

export const WEEK_ONE_START = '2026-12-21';

export type PlanExercise = {
  name: string;
  sets?: number | string;
  reps?: number | string;
  weight?: number | string;
  time?: string;
  distance?: string;
  rest?: string;
  notes?: string;
};

export type PlanSession = {
  title: string;
  kind?: string;
  time?: string;
  duration_min?: number;
  exercises: PlanExercise[];
  notes?: string;
};

export type Targets = { calories?: number; protein?: number; carbs?: number; fat?: number; steps?: number };

export type PlanDay = {
  date: string;
  label: string;
  focus?: string;
  rest: boolean;
  sessions: PlanSession[];
  targets?: Targets;
  notes?: string;
};

export type Plan = {
  week: number | null;
  start_date: string;
  end_date: string;
  title: string;
  notes?: string;
  targets?: Targets;
  days: PlanDay[];
};

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function pick(o: Obj, keys: string[]): unknown {
  for (const k of keys) {
    if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
  }
  return undefined;
}
const str = (v: unknown): string | undefined =>
  v === undefined || v === null ? undefined : typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined;
const num = (v: unknown): number | undefined => {
  if (typeof v === 'number' && isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v))) return Number(v);
  return undefined;
};
const numOrStr = (v: unknown): number | string | undefined => num(v) ?? str(v);

/** Visible text must not contain em dashes. */
export const clean = (s: string | undefined) => (s === undefined ? undefined : s.replace(/\s*\u2014\s*/g, ', ').replace(/\u2013/g, '-'));

function parseTargets(v: unknown): Targets | undefined {
  if (!isObj(v)) return undefined;
  const t: Targets = {
    calories: num(pick(v, ['calories', 'kcal', 'calorie_target', 'cals'])),
    protein: num(pick(v, ['protein', 'protein_g', 'proteinG'])),
    carbs: num(pick(v, ['carbs', 'carbs_g', 'carbohydrates', 'carbsG'])),
    fat: num(pick(v, ['fat', 'fat_g', 'fats', 'fatG'])),
    steps: num(pick(v, ['steps', 'step_target'])),
  };
  (Object.keys(t) as (keyof Targets)[]).forEach((k) => t[k] === undefined && delete t[k]);
  return Object.keys(t).length ? t : undefined;
}

function parseExercise(v: unknown): PlanExercise | null {
  if (typeof v === 'string') return { name: clean(v)! };
  if (!isObj(v)) return null;
  const name = str(pick(v, ['name', 'exercise', 'movement', 'title']));
  if (!name) return null;
  return {
    name: clean(name)!,
    sets: numOrStr(pick(v, ['sets', 'rounds'])),
    reps: numOrStr(pick(v, ['reps', 'rep', 'repetitions'])),
    weight: numOrStr(pick(v, ['weight', 'load', 'weight_lb', 'weight_kg'])),
    time: clean(str(pick(v, ['time', 'duration']))),
    distance: clean(str(pick(v, ['distance', 'dist']))),
    rest: clean(str(pick(v, ['rest', 'rest_sec', 'rest_time']))),
    notes: clean(str(pick(v, ['notes', 'note', 'cue', 'cues']))),
  };
}

function parseSession(v: unknown, fallbackTitle: string): PlanSession | null {
  if (typeof v === 'string') return { title: clean(v)!, exercises: [] };
  if (!isObj(v)) return null;
  const exRaw = pick(v, ['exercises', 'movements', 'blocks', 'items']);
  const exercises = Array.isArray(exRaw) ? (exRaw.map(parseExercise).filter(Boolean) as PlanExercise[]) : [];
  return {
    title: clean(str(pick(v, ['title', 'name', 'session', 'focus'])) ?? fallbackTitle)!,
    kind: str(pick(v, ['type', 'kind', 'category'])),
    time: str(pick(v, ['time', 'start_time'])),
    duration_min: num(pick(v, ['duration_min', 'duration', 'minutes'])),
    exercises,
    notes: clean(str(pick(v, ['notes', 'note', 'description']))),
  };
}

const DAY_INDEX: Record<string, number> = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };

export function weekStartFromNumber(week: number): string {
  return addDays(WEEK_ONE_START, 7 * (week - 1));
}

export function weekNumberFromFilename(name?: string): number | undefined {
  const m = name?.match(/week[-_ ]?(\d{1,3})/i);
  return m ? Number(m[1]) : undefined;
}

export class PlanError extends Error {}

export function parsePlan(input: unknown, filename?: string): Plan {
  let raw: unknown = input;
  if (typeof input === 'string') {
    try {
      raw = JSON.parse(input);
    } catch {
      throw new PlanError('That file is not valid JSON. Check for a missing comma or bracket.');
    }
  }
  if (isObj(raw) && isObj(raw.plan)) raw = raw.plan;
  if (!isObj(raw)) throw new PlanError('The plan should be a JSON object with a list of days.');

  const week = num(pick(raw, ['week', 'week_number', 'weekNumber', 'week_no'])) ?? weekNumberFromFilename(filename) ?? null;
  let start = str(pick(raw, ['start_date', 'startDate', 'start', 'week_start', 'weekStart']));
  if (!start && week) start = weekStartFromNumber(week);
  if (!start || !isValidISO(start)) {
    throw new PlanError('Could not find the start date. Add "start_date": "YYYY-MM-DD" or a "week" number.');
  }
  let end = str(pick(raw, ['end_date', 'endDate', 'end', 'week_end', 'weekEnd']));
  if (!end || !isValidISO(end)) end = addDays(start, 6);

  const daysRaw = pick(raw, ['days', 'schedule', 'workouts', 'sessions']);
  let dayList: unknown[] = [];
  if (Array.isArray(daysRaw)) dayList = daysRaw;
  else if (isObj(daysRaw)) {
    // { "monday": {...}, "tuesday": {...} } or { "2026-12-21": {...} }
    dayList = Object.entries(daysRaw).map(([k, v]) => (isObj(v) ? { day: k, ...v } : { day: k, sessions: v }));
  }
  if (!dayList.length) throw new PlanError('The plan has no days. Add a "days" list.');

  const days: PlanDay[] = dayList
    .map((d, i): PlanDay | null => {
      if (!isObj(d)) return null;
      let date = str(pick(d, ['date']));
      if (!date || !isValidISO(date)) {
        const dayKey = str(pick(d, ['day', 'weekday', 'day_name']))?.slice(0, 3).toLowerCase();
        const dayNum = num(pick(d, ['day_number'])) ?? num(pick(d, ['day']));
        let offset = i;
        if (dayKey && dayKey in DAY_INDEX) {
          // the date within this week that falls on that weekday
          offset = [0, 1, 2, 3, 4, 5, 6].find((k) => dayName(addDays(start!, k)).toLowerCase() === dayKey) ?? i;
        } else if (dayNum !== undefined) offset = dayNum - 1;
        else if (num(pick(d, ['day_index'])) !== undefined) offset = num(pick(d, ['day_index']))!;
        date = addDays(start!, offset);
      }
      const sRaw = pick(d, ['sessions', 'workouts', 'workout', 'training']);
      const sList = Array.isArray(sRaw) ? sRaw : sRaw !== undefined ? [sRaw] : [];
      const focus = clean(str(pick(d, ['focus', 'title', 'name'])));
      let sessions = sList.map((s, j) => parseSession(s, focus || `Session ${j + 1}`)).filter(Boolean) as PlanSession[];
      // A day may list exercises directly
      const exRaw = pick(d, ['exercises', 'movements']);
      if (!sessions.length && Array.isArray(exRaw)) {
        const s = parseSession({ title: focus || 'Workout', exercises: exRaw }, 'Workout');
        if (s) sessions = [s];
      }
      const restFlag = d.rest === true || /rest|off/i.test(String(pick(d, ['type', 'kind']) ?? ''));
      return {
        date,
        label: dayName(date),
        focus,
        rest: restFlag || (!sessions.length && /rest|off|recover/i.test(focus ?? '')),
        sessions,
        targets: parseTargets(pick(d, ['targets', 'nutrition', 'macros'])),
        notes: clean(str(pick(d, ['notes', 'note']))),
      };
    })
    .filter(Boolean) as PlanDay[];

  days.sort((a, b) => a.date.localeCompare(b.date));

  return {
    week,
    start_date: start,
    end_date: end,
    title: clean(str(pick(raw, ['title', 'name', 'phase'])) ?? (week ? `Week ${week}` : 'Weekly plan'))!,
    notes: clean(str(pick(raw, ['notes', 'note', 'summary', 'description']))),
    targets: parseTargets(pick(raw, ['targets', 'nutrition', 'macros'])),
    days,
  };
}

/** Targets for a date: day level wins over week level. */
export function targetsForDay(plan: Plan | null | undefined, date: string): Targets | undefined {
  if (!plan) return undefined;
  const day = plan.days.find((d) => d.date === date);
  return { ...(plan.targets ?? {}), ...(day?.targets ?? {}) };
}

export function describeExercise(e: PlanExercise): string {
  const bits: string[] = [];
  if (e.sets && e.reps) bits.push(`${e.sets} x ${e.reps}`);
  else if (e.sets) bits.push(`${e.sets} sets`);
  else if (e.reps) bits.push(`${e.reps} reps`);
  if (e.weight !== undefined) bits.push(typeof e.weight === 'number' ? `${e.weight} lb` : e.weight);
  if (e.distance) bits.push(e.distance);
  if (e.time) bits.push(e.time);
  if (e.rest) bits.push(`rest ${e.rest}`);
  return bits.join(', ');
}

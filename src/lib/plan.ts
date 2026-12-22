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
  /** Section heading within a day, like "Warm up" or "Lower A". */
  group?: string;
  /** Notes for the whole section, on the first exercise of the section. */
  group_notes?: string;
  warmup?: boolean;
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
  /** Coach notes for the week: pain rules, food approach, sleep and so on. */
  guidance?: { title: string; items: string[] }[];
  /** Coach feedback on workouts, check-ins and the week. */
  coach_notes?: import('./types').CoachNote[];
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

/** 300 -> "5 min", 90 -> "90 s", 150 -> "2 min 30 s" */
export function secondsText(v: unknown): string | undefined {
  const n = num(v);
  if (n === undefined) return clean(str(v));
  if (n < 120 && n % 60 !== 0) return `${n} s`;
  const m = Math.floor(n / 60);
  const r = Math.round(n % 60);
  return r ? `${m} min ${r} s` : `${m} min`;
}

function parseExercise(v: unknown, group?: string, warmup = false): PlanExercise | null {
  if (typeof v === 'string') return { name: clean(v)!, group, warmup: warmup || undefined };
  if (!isObj(v)) return null;
  const name = str(pick(v, ['name', 'exercise', 'movement', 'title']));
  if (!name) return null;
  let reps = numOrStr(pick(v, ['reps', 'rep', 'repetitions']));
  if (reps !== undefined && v.per_side === true) reps = `${reps} each side`;
  const distM = num(v.distance_m);
  let distance = distM !== undefined ? `${distM} m` : clean(str(pick(v, ['distance', 'dist'])));
  if (distance && typeof reps === 'string' && reps.replace(/\s/g, '') === distance.replace(/\s/g, '')) distance = undefined;
  const effort = clean(str(pick(v, ['effort', 'intensity', 'rpe'])));
  const notes = clean(str(pick(v, ['notes', 'note', 'cue', 'cues'])));
  const swap = clean(str(pick(v, ['swap', 'alternative', 'sub'])));
  const noteText = [effort && `Effort: ${effort}`, notes, swap && `Swap: ${swap}`].filter(Boolean).join('. ').replace(/\.\./g, '.');
  const ex: PlanExercise = {
    name: clean(name)!,
    sets: numOrStr(pick(v, ['sets', 'rounds'])),
    reps,
    weight: numOrStr(pick(v, ['weight', 'load', 'weight_lb', 'weight_kg'])),
    time: v.duration_sec !== undefined && v.duration_sec !== null ? secondsText(v.duration_sec) : clean(str(pick(v, ['time', 'duration']))),
    distance,
    rest: v.rest_sec !== undefined && v.rest_sec !== null ? secondsText(v.rest_sec) : clean(str(pick(v, ['rest', 'rest_time']))),
    notes: noteText || undefined,
    group,
    warmup: warmup || undefined,
  };
  if (typeof ex.weight === 'string') ex.weight = clean(ex.weight);
  (Object.keys(ex) as (keyof PlanExercise)[]).forEach((k) => ex[k] === undefined && delete ex[k]);
  return ex;
}

/** Days written as blocks (warm up, run walk, strength...) become one session with grouped exercises. */
function sessionFromBlocks(d: Obj, blocks: unknown[], title: string): PlanSession | null {
  const exercises: PlanExercise[] = [];
  blocks.forEach((b) => {
    if (!isObj(b)) return;
    const group = clean(str(pick(b, ['name', 'title', 'block'])));
    const warm = /warm/i.test(String(b.type ?? '')) || /warm/i.test(group ?? '');
    const list = pick(b, ['exercises', 'items', 'movements']);
    const parsed = (Array.isArray(list) ? list : []).map((e) => parseExercise(e, group, warm)).filter(Boolean) as PlanExercise[];
    const gn = clean(str(b.notes));
    if (parsed.length && gn) parsed[0].group_notes = gn;
    exercises.push(...parsed);
  });
  if (!exercises.length) return null;
  const focus = Array.isArray(d.focus) ? d.focus.map(String).join(' ') : String(d.focus ?? '');
  const kind = /hyrox/.test(focus) ? 'hyrox' : /strength|bodyweight/.test(focus) ? 'strength' : /run/.test(focus) ? 'run' : undefined;
  return { title, kind, duration_min: num(pick(d, ['est_minutes', 'duration_min', 'minutes'])), exercises };
}

/** Week nutrition written as { targets: { training_day: {..., applies_to: [dates]}, rest_day: {...} } }. */
function nutritionFor(raw: Obj, date: string, dayKind?: string): Targets | undefined {
  const n = pick(raw, ['nutrition', 'targets', 'macros']);
  if (!isObj(n)) return undefined;
  const tg = isObj(n.targets) ? n.targets : n;
  if (parseTargets(tg)) return undefined; // plain week targets are handled as week targets
  for (const v of Object.values(tg)) {
    if (isObj(v) && Array.isArray(v.applies_to) && v.applies_to.includes(date)) return parseTargets(v);
  }
  if (dayKind) return parseTargets(tg[`${dayKind}_day`]) ?? parseTargets(tg[dayKind]);
  return undefined;
}

function weekTargets(raw: Obj): Targets | undefined {
  const n = pick(raw, ['targets', 'nutrition', 'macros']);
  if (!isObj(n)) return undefined;
  return parseTargets(n) ?? (isObj(n.targets) ? parseTargets(n.targets) : undefined);
}

function strings(v: unknown): string[] {
  return (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string' && x.trim()).map((x) => clean(x as string)!);
}

function targetText(t?: Targets) {
  if (!t) return '';
  return [t.calories && `${t.calories} calories`, t.protein && `protein ${t.protein} g`, t.carbs && `carbs ${t.carbs} g`, t.fat && `fat ${t.fat} g`].filter(Boolean).join(', ');
}

function parseGuidance(raw: Obj): Plan['guidance'] {
  const out: { title: string; items: string[] }[] = [];
  const add = (title: string, items: string[]) => items.length && out.push({ title, items });
  const pr = isObj(raw.pain_rules) ? raw.pain_rules : undefined;
  if (pr) add(`Knee and back rules${num(pr.knee_limit_during) !== undefined ? `, keep knee pain at ${pr.knee_limit_during} or less` : ''}`, strings(pr.rules));
  const n = isObj(raw.nutrition) ? raw.nutrition : undefined;
  if (n) {
    const items = strings(n.approach);
    if (isObj(n.targets)) {
      for (const [k, v] of Object.entries(n.targets)) {
        const t = parseTargets(v);
        if (t) items.push(`${k.replace(/_day$/, ' days').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())}: ${targetText(t)}`);
      }
    }
    if (n.protein_per_meal_g) items.push(`Protein per meal: ${clean(String(n.protein_per_meal_g))}${num(n.protein_per_meal_g) !== undefined ? ' g' : ''}`);
    if (n.water_liters) items.push(`Water: ${clean(String(n.water_liters))}${num(n.water_liters) !== undefined ? ' liters a day' : ''}`);
    items.push(...strings([n.adjust_rule, n.tracking, n.sweet_cravings, n.holiday]));
    add('Food this week', items);
    const sd = isObj(n.sample_day) ? n.sample_day : undefined;
    if (sd && Array.isArray(sd.meals)) {
      const meals = sd.meals
        .filter(isObj)
        .map((m) => `${clean(String(m.name ?? 'Meal'))}: ${strings(m.items).join(', ')}${num(m.kcal) ? ` (${num(m.kcal)} calories, ${num(m.protein_g) ?? 0} g protein)` : ''}`);
      add('Sample day of eating', [...meals, ...strings([sd.rest_day_change, sd.notes])]);
    }
  }
  add('Cardio', strings(raw.cardio_notes));
  const sl = isObj(raw.sleep) ? raw.sleep : undefined;
  if (sl) add('Sleep', [...(num(sl.target_hours) ? [`Aim for ${sl.target_hours} hours a night.`] : []), ...strings(sl.habits)]);
  const ci = isObj(raw.check_in) ? raw.check_in : undefined;
  if (ci) add('Sunday check-in', strings([ci.when && `When: ${ci.when}`]));
  add('Health', strings(raw.health_note));
  return out.length ? out : undefined;
}

function parseSession(v: unknown, fallbackTitle: string): PlanSession | null {
  if (typeof v === 'string') return { title: clean(v)!, exercises: [] };
  if (!isObj(v)) return null;
  const exRaw = pick(v, ['exercises', 'movements', 'blocks', 'items']);
  const exercises = Array.isArray(exRaw) ? (exRaw.map((e) => parseExercise(e)).filter(Boolean) as PlanExercise[]) : [];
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
      const titleText = clean(str(pick(d, ['title', 'name'])));
      const blocks = pick(d, ['blocks', 'sections', 'parts']);
      let focus = clean(str(pick(d, ['focus', 'title', 'name'])));
      let sessions = sList.map((s, j) => parseSession(s, focus || `Session ${j + 1}`)).filter(Boolean) as PlanSession[];
      if (!sessions.length && Array.isArray(blocks)) {
        const s = sessionFromBlocks(d, blocks, titleText || focus || 'Workout');
        if (s) sessions = [s];
        focus = d.optional === true ? 'Optional' : undefined;
      } else if (d.optional === true) focus = focus ? `${focus} (optional)` : 'Optional';
      // A day may list exercises directly
      const exRaw = pick(d, ['exercises', 'movements']);
      if (!sessions.length && Array.isArray(exRaw)) {
        const s = parseSession({ title: focus || 'Workout', exercises: exRaw }, 'Workout');
        if (s) sessions = [s];
      }
      const restFlag = d.rest === true || /^(rest|off)/i.test(String(pick(d, ['day_type', 'type', 'kind']) ?? ''));
      const dayTargets = parseTargets(pick(d, ['targets', 'nutrition', 'macros'])) ?? nutritionFor(raw as Obj, date, str(d.nutrition_day));
      return {
        date,
        label: dayName(date),
        rest: restFlag || (!sessions.length && /rest|off|recover/i.test(focus ?? titleText ?? '')),
        focus: focus ?? (!sessions.length ? titleText : undefined),
        sessions,
        targets: dayTargets,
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
    targets: weekTargets(raw),
    guidance: parseGuidance(raw),
    coach_notes: parseCoachNotes(raw.coach_notes),
    days,
  };
}

function parseCoachNotes(v: unknown): Plan['coach_notes'] {
  if (!Array.isArray(v)) return undefined;
  const out = v
    .filter(isObj)
    .map((n, i) => ({
      id: str(n.id) ?? `note-${i + 1}`,
      date: str(n.date) ?? '',
      about: (['workout', 'checkin', 'food', 'week'].includes(String(n.about)) ? n.about : 'week') as 'workout' | 'checkin' | 'food' | 'week',
      ref: str(n.ref),
      title: clean(str(n.title)),
      text: clean(str(n.text)) ?? '',
    }))
    .filter((n) => n.text && isValidISO(n.date));
  return out.length ? out : undefined;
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
  else if (e.sets) bits.push(Number(e.sets) === 1 ? '1 set' : `${e.sets} sets`);
  else if (e.reps) bits.push(`${e.reps} reps`);
  if (e.weight !== undefined) bits.push(typeof e.weight === 'number' ? `${e.weight} lb` : e.weight);
  if (e.distance) bits.push(e.distance);
  if (e.time) bits.push(e.time);
  if (e.rest) bits.push(`rest ${e.rest}`);
  return bits.join(', ');
}

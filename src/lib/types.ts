export type Profile = {
  id: string;
  display_name: string;
  calorie_target: number | null;
  protein_target: number | null;
  carbs_target: number | null;
  fat_target: number | null;
  show_name: string | null;
  show_date: string | null;
};

export type Team = {
  id: string;
  name: string;
  join_code: string;
  race_name: string;
  race_date: string;
};

export type SetRow = { reps?: string; weight?: string; time?: string; distance?: string; pace?: string; /** Ticked while logging. */ done?: boolean };
/** weights: reps and weight. cardio: time, distance and pace. check: just done or not (like a warm up). */
export type ExerciseMode = 'weights' | 'cardio' | 'check';
/** done: as planned. changed: did something else or did it differently. skipped: did not do it. */
export type ExerciseStatus = 'done' | 'changed' | 'skipped';
export type ExerciseRow = {
  name: string;
  sets: SetRow[];
  mode?: ExerciseMode;
  status?: ExerciseStatus;
  /** The exercise name the plan asked for, kept so swaps can be reviewed. */
  planned_name?: string;
  /** What the plan asked for, like "3 x 8-10, rest 2 min". */
  planned?: string;
  /** Coaching cues from the plan (effort, form, swaps). */
  plan_notes?: string;
  comment?: string;
  group?: string;
};

/** Feedback from the coach, stored with the week's plan. */
export type CoachNote = {
  id: string;
  date: string;
  about: 'workout' | 'checkin' | 'food' | 'week';
  /** Workout or check-in id the note is about. */
  ref?: string;
  title?: string;
  text: string;
};

export type Workout = {
  id: string;
  user_id: string;
  date: string;
  title: string;
  kind: string;
  duration_min: number | null;
  exercises: ExerciseRow[];
  notes: string | null;
  knee_pain: number | null;
  back_pain: number | null;
};

export type Food = {
  id: string;
  user_id: string;
  date: string;
  meal: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type WeighIn = { id: string; user_id: string; date: string; weight: number };

export type Checkin = {
  id: string;
  user_id: string;
  date: string;
  weight: number | null;
  waist: number | null;
  hips: number | null;
  chest: number | null;
  thigh: number | null;
  arm: number | null;
  sleep_hours: number | null;
  steps: number | null;
  energy: number | null;
  hunger: number | null;
  notes: string | null;
};

export type Goal = {
  id: string;
  user_id: string;
  kind: 'goal' | 'milestone';
  title: string;
  target_date: string | null;
  done: boolean;
  done_date: string | null;
  notes: string | null;
};

export type CalSession = {
  id: string;
  team_id: string;
  date: string;
  start_time: string | null;
  title: string;
  location: string | null;
  notes: string | null;
  created_by: string | null;
  updated_by: string | null;
};

export type PlanRow = {
  id: string;
  user_id: string;
  week_number: number | null;
  start_date: string;
  end_date: string;
  title: string | null;
  data: import('./plan').Plan;
};

export const WORKOUT_KINDS = ['strength', 'run', 'hyrox', 'conditioning', 'mobility', 'other'] as const;
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const;

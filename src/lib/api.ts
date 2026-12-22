import { supabase } from './supabase';
import { must } from './useData';
import type { CalSession, CoachNote, Checkin, Food, Goal, PlanRow, Profile, WeighIn, Workout } from './types';
import { targetsForDay, Targets } from './plan';

export async function getWorkouts(userId: string, from: string, to: string) {
  return must(
    await supabase.from('workouts').select('*').eq('user_id', userId).gte('date', from).lte('date', to).order('date', { ascending: false }).order('created_at', { ascending: false }),
  ) as Workout[];
}

export async function getRecentWorkouts(userId: string, limit = 40) {
  return must(
    await supabase.from('workouts').select('*').eq('user_id', userId).order('date', { ascending: false }).order('created_at', { ascending: false }).limit(limit),
  ) as Workout[];
}

export async function getFood(userId: string, from: string, to: string) {
  return must(await supabase.from('food_logs').select('*').eq('user_id', userId).gte('date', from).lte('date', to).order('created_at')) as Food[];
}

export async function getPlanFor(userId: string, date: string) {
  const rows = must(
    await supabase.from('plans').select('*').eq('user_id', userId).lte('start_date', date).gte('end_date', date).order('created_at', { ascending: false }).limit(1),
  ) as PlanRow[];
  return rows[0] ?? null;
}

export async function getCheckins(userId: string, limit = 60) {
  return must(await supabase.from('checkins').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(limit)) as Checkin[];
}

export async function getWeighIns(userId: string, limit = 365) {
  return must(await supabase.from('weigh_ins').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(limit)) as WeighIn[];
}

export async function getGoals(userId: string) {
  return must(await supabase.from('goals').select('*').eq('user_id', userId).order('done').order('target_date', { ascending: true, nullsFirst: false })) as Goal[];
}

export async function getSessions(teamId: string, from: string, to: string) {
  return must(
    await supabase.from('sessions').select('*').eq('team_id', teamId).gte('date', from).lte('date', to).order('date').order('start_time', { nullsFirst: true }),
  ) as CalSession[];
}

/** Daily targets: the imported plan wins, then the profile. */
export function dailyTargets(profile: Profile | null, plan: PlanRow | null, date: string): Required<Pick<Targets, 'calories' | 'protein' | 'carbs' | 'fat'>> & { steps?: number } {
  const t = targetsForDay(plan?.data, date) ?? {};
  return {
    calories: t.calories ?? profile?.calorie_target ?? 0,
    protein: t.protein ?? profile?.protein_target ?? 0,
    carbs: t.carbs ?? profile?.carbs_target ?? 0,
    fat: t.fat ?? profile?.fat_target ?? 0,
    steps: t.steps,
  };
}

export async function saveWeighIn(userId: string, date: string, weight: number) {
  must(await supabase.from('weigh_ins').upsert({ user_id: userId, date, weight }, { onConflict: 'user_id,date' }).select());
}

/** All coach feedback for a person, newest first. Stored with each week's plan. */
export async function getCoachNotes(userId: string): Promise<CoachNote[]> {
  const rows = must(await supabase.from('plans').select('start_date, data->coach_notes').eq('user_id', userId).order('start_date', { ascending: false })) as {
    coach_notes: CoachNote[] | null;
  }[];
  return rows
    .flatMap((r) => r.coach_notes ?? [])
    .sort((a, b) => b.date.localeCompare(a.date));
}

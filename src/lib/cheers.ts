// Partner cheers: a quick emoji (and maybe a few words) on your partner's workout.
// Each person keeps the cheers they GIVE in a special plans row of their own
// (start_date 2000-01-03), which their partner can read. No new table needed.
import { supabase } from './supabase';

export const CHEERS_DATE = '2000-01-03';
export const CHEER_EMOJI = ['👏', '🔥', '💪', '❤️'] as const;

export type Cheer = { id: string; at: string; workout_id: string; emoji: string; text?: string };

export async function loadCheers(userId: string): Promise<Cheer[]> {
  const { data, error } = await supabase.from('plans').select('data').eq('user_id', userId).eq('start_date', CHEERS_DATE).maybeSingle();
  if (error) throw error;
  const items = (data?.data as { items?: unknown } | undefined)?.items;
  return Array.isArray(items) ? (items as Cheer[]) : [];
}

/** Set or clear my cheer on one workout. emoji null removes it. */
export async function setCheer(myId: string, workoutId: string, emoji: string | null, text?: string): Promise<Cheer[]> {
  // Read fresh so a cheer sent from another device a moment ago is kept.
  const { data, error } = await supabase.from('plans').select('data').eq('user_id', myId).eq('start_date', CHEERS_DATE).maybeSingle();
  if (error) throw error;
  const old = (data?.data as { items?: Cheer[] } | undefined)?.items ?? [];
  const rest = old.filter((c) => c.workout_id !== workoutId);
  const prev = old.find((c) => c.workout_id === workoutId);
  const t = text?.trim() || undefined;
  const items = emoji
    ? [...rest, { id: prev?.id ?? `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), workout_id: workoutId, emoji, ...(t ? { text: t } : {}) }].slice(-300)
    : rest;
  const body = { kind: 'cheers', items };
  const res = data
    ? await supabase.from('plans').update({ data: body }).eq('user_id', myId).eq('start_date', CHEERS_DATE)
    : await supabase.from('plans').insert({ user_id: myId, week_number: 0, start_date: CHEERS_DATE, end_date: CHEERS_DATE, title: 'Cheers', data: body });
  if (res.error) throw res.error;
  return items;
}

export const cheerFor = (cheers: Cheer[], workoutId: string) => cheers.find((c) => c.workout_id === workoutId);

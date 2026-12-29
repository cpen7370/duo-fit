// App feedback: ideas, problems and likes about Duo Fit itself. Kept in a
// special plans row (start_date 2000-01-02) so no new table is needed. The
// coach reads it, replies, and turns it into app changes.
import { supabase } from './supabase';

export const FEEDBACK_DATE = '2000-01-02';

export const FEEDBACK_KINDS = ['problem', 'idea', 'confusing', 'like'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export const KIND_LABEL: Record<FeedbackKind, string> = { problem: 'Something is wrong', idea: 'Idea', confusing: 'Confusing', like: 'I like this' };

export const SCREENS = ['Today', 'Train', 'Food', 'Team', 'Coach', 'Exercise demos', 'Other'] as const;

export type FeedbackItem = {
  id: string;
  at: string;
  kind: FeedbackKind;
  screen?: string;
  text: string;
  /** Set by the coach. */
  status?: 'seen' | 'planned' | 'done' | 'not now';
  reply?: string;
};

export async function loadFeedback(userId: string): Promise<FeedbackItem[]> {
  const { data, error } = await supabase.from('plans').select('data').eq('user_id', userId).eq('start_date', FEEDBACK_DATE).maybeSingle();
  if (error) throw error;
  const items = (data?.data as { items?: FeedbackItem[] } | undefined)?.items;
  return Array.isArray(items) ? items : [];
}

export async function sendFeedback(userId: string, item: Omit<FeedbackItem, 'id' | 'at'>): Promise<FeedbackItem[]> {
  const full: FeedbackItem = { ...item, id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString() };
  // Read fresh right before writing so a reply saved a moment ago is kept.
  const { data, error } = await supabase.from('plans').select('data').eq('user_id', userId).eq('start_date', FEEDBACK_DATE).maybeSingle();
  if (error) throw error;
  if (!data) {
    const items = [full];
    const ins = await supabase
      .from('plans')
      .insert({ user_id: userId, week_number: 0, start_date: FEEDBACK_DATE, end_date: FEEDBACK_DATE, title: 'App feedback', data: { kind: 'feedback', items } });
    if (ins.error) throw ins.error;
    return items;
  }
  const d = (data.data ?? {}) as { items?: FeedbackItem[] };
  const items = [...(Array.isArray(d.items) ? d.items : []), full];
  const up = await supabase.from('plans').update({ data: { ...d, kind: 'feedback', items } }).eq('user_id', userId).eq('start_date', FEEDBACK_DATE);
  if (up.error) throw up.error;
  return items;
}

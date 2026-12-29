// Coach inbox: messages between a person and their coach, kept in a special
// plans row (start_date 2000-01-01) so no new table is needed. The coach checks
// it a few times a day, acts on each message and replies.
import { supabase } from './supabase';

export const INBOX_DATE = '2000-01-01';

export type InboxMsg = {
  id: string;
  at: string; // ISO time
  from: 'me' | 'coach';
  text: string;
  done?: boolean; // the coach has handled this message
};

export type Inbox = { messages: InboxMsg[]; checks?: string };

/** Special rows (coach inbox, app feedback) that are not weekly plans. */
export function isInboxRow(r: { start_date: string }) {
  return r.start_date < '2001-01-01';
}

/** null when this person has no coach inbox. */
export async function loadInbox(userId: string): Promise<Inbox | null> {
  const { data, error } = await supabase.from('plans').select('data').eq('user_id', userId).eq('start_date', INBOX_DATE).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const d = (data.data ?? {}) as Partial<Inbox>;
  return { messages: Array.isArray(d.messages) ? d.messages : [], checks: d.checks };
}

export async function sendToCoach(userId: string, text: string): Promise<Inbox> {
  const t = text.trim();
  // Read fresh just before writing so a reply the coach saved a moment ago is kept.
  const { data, error } = await supabase.from('plans').select('data').eq('user_id', userId).eq('start_date', INBOX_DATE).single();
  if (error) throw error;
  const d = (data.data ?? {}) as Inbox;
  const msg: InboxMsg = { id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), from: 'me', text: t };
  const next = { ...d, messages: [...(Array.isArray(d.messages) ? d.messages : []), msg] };
  const up = await supabase.from('plans').update({ data: next }).eq('user_id', userId).eq('start_date', INBOX_DATE);
  if (up.error) throw up.error;
  return next;
}

/** Coach replies newer than the person's last message, for the Today screen. */
export function latestReply(inbox: Inbox | null): InboxMsg | null {
  const m = inbox?.messages ?? [];
  const last = m[m.length - 1];
  return last && last.from === 'coach' ? last : null;
}

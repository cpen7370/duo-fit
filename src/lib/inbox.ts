// Coach inbox: messages between a person and their coach, kept in a special
// plans row (start_date 2000-01-01) so no new table is needed. The coach checks
// it a few times a day, acts on each message and replies. Messages and coach
// notes are encrypted (see vault.ts), so a partner account cannot read them.
import { supabase } from './supabase';
import type { CoachNote } from './types';
import { coachKey, isSealed, seal, Sealed, unseal } from './vault';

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

type Plain = { checks?: string; messages?: InboxMsg[]; coach_notes?: CoachNote[] };
type Row = { kind?: string; enc?: Sealed } & Plain;

/** Opens the row. Plain (old style) messages and notes are merged in, so nothing
 * an older version of the app wrote is lost. */
function openRow(d: Row, key: string): Required<Pick<Plain, 'messages' | 'coach_notes'>> & { checks?: string } {
  const inner: Plain = d.enc && isSealed(d.enc) ? unseal<Plain>(d.enc, key) : {};
  const byId = <T extends { id: string }>(a: T[] = [], b: T[] = []) => {
    const m = new Map<string, T>();
    [...a, ...b].forEach((x) => m.set(x.id, x));
    return [...m.values()];
  };
  return {
    checks: inner.checks ?? d.checks,
    messages: byId(inner.messages, d.messages).sort((x, y) => (x.at < y.at ? -1 : 1)),
    coach_notes: byId(inner.coach_notes, d.coach_notes),
  };
}

async function readRow(userId: string) {
  const key = coachKey(userId);
  if (!key) return null; // no coach for this person, or not their own inbox
  const { data, error } = await supabase.from('plans').select('data').eq('user_id', userId).eq('start_date', INBOX_DATE).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { key, ...openRow((data.data ?? {}) as Row, key) };
}

/** null when this person has no coach inbox (or is not the signed in person). */
export async function loadInbox(userId: string): Promise<Inbox | null> {
  const r = await readRow(userId);
  return r ? { messages: r.messages, checks: r.checks } : null;
}

/** Coach notes, newest first. Only for the signed in person's own coach. */
export async function loadCoachNotes(userId: string): Promise<CoachNote[]> {
  const r = await readRow(userId);
  return r ? [...r.coach_notes].sort((a, b) => b.date.localeCompare(a.date)) : [];
}

export async function sendToCoach(userId: string, text: string): Promise<Inbox> {
  const t = text.trim();
  // Read fresh just before writing so a reply the coach saved a moment ago is kept.
  const r = await readRow(userId);
  if (!r) throw new Error('Your coach inbox could not be opened. Close the app and open it again.');
  const msg: InboxMsg = { id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), from: 'me', text: t };
  const next = { checks: r.checks, messages: [...r.messages, msg], coach_notes: r.coach_notes };
  const up = await supabase.from('plans').update({ data: { kind: 'inbox', enc: seal(next, r.key) } }).eq('user_id', userId).eq('start_date', INBOX_DATE);
  if (up.error) throw up.error;
  return { messages: next.messages, checks: next.checks };
}

/** Coach replies newer than the person's last message, for the Today screen. */
export function latestReply(inbox: Inbox | null): InboxMsg | null {
  const m = inbox?.messages ?? [];
  const last = m[m.length - 1];
  return last && last.from === 'coach' ? last : null;
}

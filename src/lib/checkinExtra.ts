// Extra Sunday check-in answers. They are stored inside the check-in's notes
// as JSON, so no database change is needed. Plain text notes still work.
export type CheckinExtra = {
  glutes?: number | null;
  knee_worst?: number | null;
  knee_today?: number | null;
  back_worst?: number | null;
  sessions_done?: number | null;
  sessions_planned?: number | null;
  missed?: string;
  food?: string;
  wins?: string;
  struggles?: string;
  questions?: string;
  notes?: string;
};

export function parseCheckinNotes(notes: string | null | undefined): CheckinExtra {
  if (!notes) return {};
  const t = notes.trim();
  if (t.startsWith('{')) {
    try {
      const o = JSON.parse(t);
      if (o && typeof o === 'object' && o.v === 1) {
        const { v: _v, ...rest } = o;
        return rest as CheckinExtra;
      }
    } catch {
      // not JSON, fall through
    }
  }
  return { notes: notes };
}

export function buildCheckinNotes(x: CheckinExtra): string | null {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(x)) {
    if (v === null || v === undefined) continue;
    if (typeof v === 'string' && !v.trim()) continue;
    out[k] = typeof v === 'string' ? v.trim() : v;
  }
  if (!Object.keys(out).length) return null;
  return JSON.stringify({ v: 1, ...out });
}

export const TEXT_QUESTIONS: [keyof CheckinExtra, string, string][] = [
  ['wins', 'Wins this week', 'PRs, good days, things that felt easier'],
  ['struggles', 'What was hard', 'Cravings, missed sessions, low energy, stress'],
  ['food', 'How food went', 'Hit your targets? Any meals that did not work?'],
  ['questions', 'Questions for your coach', 'Anything you want me to change or explain'],
  ['notes', 'Anything else', ''],
];

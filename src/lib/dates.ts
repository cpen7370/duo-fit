// All dates are local calendar days stored as 'YYYY-MM-DD'.
const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function today(): string {
  return toISO(new Date());
}

export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function isValidISO(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISO(parseISO(s)) === s;
}

/** Monday of the week containing s (weeks run Monday to Sunday). */
export function weekStart(s: string): string {
  const d = parseISO(s);
  const dow = (d.getDay() + 6) % 7; // Mon=0
  return addDays(s, -dow);
}

/** The Sunday check-in day for the week containing s. */
export function weekSunday(s: string): string {
  return addDays(weekStart(s), 6);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function dayName(s: string): string {
  return DAYS[parseISO(s).getDay()];
}

/** "Mon, Dec 21" */
export function nice(s: string): string {
  const d = parseISO(s);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Dec 21, 2026" */
export function niceYear(s: string): string {
  const d = parseISO(s);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function shortDate(s: string): string {
  const d = parseISO(s);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function monthLabel(year: number, month: number): string {
  return `${LONG_MONTHS[month]} ${year}`;
}

export function rangeLabel(a: string, b: string): string {
  return `${nice(a)} to ${nice(b)}`;
}

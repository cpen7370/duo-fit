/** The name of the main script, like "entry-c5279d48.js", or null. */
export function entryName(html: string): string | null {
  const m = /\/_expo\/static\/js\/web\/(entry-[a-f0-9]+\.js)/.exec(html);
  return m ? m[1] : null;
}

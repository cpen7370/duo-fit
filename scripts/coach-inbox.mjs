// Coach tool: read or write a person's encrypted coach inbox (messages and
// coach notes). Uses their own sign in, so it only works with their access
// token, and the key comes from their account, never from this repo.
//
//   node scripts/coach-inbox.mjs read  <access-token-file>            > inbox.json
//   node scripts/coach-inbox.mjs write <access-token-file> inbox.json
//
// inbox.json is { checks, messages: [...], coach_notes: [...] }.
import fs from 'node:fs';
import { gcm } from '@noble/ciphers/aes.js';
import { bytesToHex, hexToBytes } from '@noble/ciphers/utils.js';
import { randomBytes } from 'node:crypto';

const cfg = fs.readFileSync(new URL('../app.config.ts', import.meta.url), 'utf8');
const URL_ = /https:\/\/[a-z0-9]+\.supabase\.co/.exec(cfg)[0];
const ANON = /eyJ[A-Za-z0-9._-]+/.exec(cfg)[0];
const [cmd, tokFile, inFile] = process.argv.slice(2);
const at = fs.readFileSync(tokFile, 'utf8').trim();
const H = { apikey: ANON, Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' };

const user = await (await fetch(`${URL_}/auth/v1/user`, { headers: H })).json();
if (!user.id) throw new Error(`sign in failed: ${JSON.stringify(user).slice(0, 200)}`);
const key = user.user_metadata?.coach_key;
if (!/^[0-9a-f]{64}$/.test(key ?? '')) throw new Error('this account has no coach key');
const row = `${URL_}/rest/v1/plans?user_id=eq.${user.id}&start_date=eq.2000-01-01`;

const r = await (await fetch(`${row}&select=data`, { headers: H })).json();
const d = r[0]?.data ?? {};
const inner = d.enc ? JSON.parse(Buffer.from(gcm(hexToBytes(key), hexToBytes(d.enc.iv)).decrypt(hexToBytes(d.enc.ct))).toString('utf8')) : {};
const merge = (a = [], b = []) => [...new Map([...a, ...b].map((x) => [x.id, x])).values()];
const cur = { checks: inner.checks ?? d.checks, messages: merge(inner.messages, d.messages).sort((x, y) => (x.at < y.at ? -1 : 1)), coach_notes: merge(inner.coach_notes, d.coach_notes) };

if (cmd === 'read') {
  process.stdout.write(JSON.stringify(cur, null, 2) + '\n');
} else if (cmd === 'write') {
  const next = JSON.parse(fs.readFileSync(inFile, 'utf8'));
  const iv = randomBytes(12);
  const ct = gcm(hexToBytes(key), iv).encrypt(Buffer.from(JSON.stringify(next), 'utf8'));
  const res = await fetch(row, { method: 'PATCH', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ data: { kind: 'inbox', enc: { v: 1, iv: bytesToHex(iv), ct: bytesToHex(ct) } } }) });
  if (!res.ok) throw new Error(`save failed ${res.status} ${await res.text()}`);
  console.error(`saved: ${next.messages.length} messages, ${next.coach_notes.length} notes`);
} else {
  console.error('use read or write');
  process.exit(1);
}

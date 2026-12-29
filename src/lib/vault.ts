// Keeps coach messages and notes private. They are stored encrypted (AES-GCM)
// in the person's own plans row. The key lives in their own sign-in account
// (user_metadata.coach_key), which no other account, partner included, can read.
// Only people with a key have the coach features at all.
import { gcm } from '@noble/ciphers/aes.js';
import { bytesToHex, hexToBytes } from '@noble/ciphers/utils.js';

// Plain UTF-8, so this works even where TextEncoder is missing.
export function utf8ToBytes(str: string): Uint8Array {
  const out: number[] = [];
  for (const ch of str) {
    let c = ch.codePointAt(0)!;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    c = 0;
  }
  return new Uint8Array(out);
}

export function bytesToUtf8(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; ) {
    const x = b[i++];
    let c: number;
    if (x < 0x80) c = x;
    else if (x < 0xe0) c = ((x & 31) << 6) | (b[i++] & 63);
    else if (x < 0xf0) c = ((x & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else c = ((x & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    s += String.fromCodePoint(c);
  }
  return s;
}

export type Sealed = { v: 1; iv: string; ct: string };

function random(n: number): Uint8Array {
  const a = new Uint8Array(n);
  const c = (globalThis as { crypto?: { getRandomValues?: (x: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(a);
  // Android: Hermes has no Web Crypto, so use the phone's secure random source.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('expo-crypto').getRandomValues(a);
}

export const newKey = () => bytesToHex(random(32));
export const isKey = (k: unknown): k is string => typeof k === 'string' && /^[0-9a-f]{64}$/.test(k);

export function seal(value: unknown, key: string): Sealed {
  const iv = random(12);
  const ct = gcm(hexToBytes(key), iv).encrypt(utf8ToBytes(JSON.stringify(value)));
  return { v: 1, iv: bytesToHex(iv), ct: bytesToHex(ct) };
}

export function unseal<T>(s: Sealed, key: string): T {
  const pt = gcm(hexToBytes(key), hexToBytes(s.iv)).decrypt(hexToBytes(s.ct));
  return JSON.parse(bytesToUtf8(pt)) as T;
}

export const isSealed = (x: unknown): x is Sealed => !!x && typeof x === 'object' && (x as Sealed).v === 1 && typeof (x as Sealed).ct === 'string';

// The signed-in person's key, set by auth when it loads the account.
let current: { key: string; userId: string } | null = null;
export const setCoachKey = (k: string | null, userId?: string) => {
  current = k && userId ? { key: k, userId } : null;
};
/** The key, only when asking about the signed in person's own data. */
export const coachKey = (forUser: string) => (current && current.userId === forUser ? current.key : null);

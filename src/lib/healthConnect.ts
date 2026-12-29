// Android: reads steps, weight and workouts from Health Connect, where Google Fit,
// Samsung Health, Fitbit, Garmin and most watches put their data. Read only.
import { Linking } from 'react-native';
import {
  ExerciseType,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';
import type { HSession, HSteps, HWeight } from './health';
import { addDays, today, toISO } from './dates';

const PERMS = [
  { accessType: 'read', recordType: 'Steps' },
  { accessType: 'read', recordType: 'Weight' },
  { accessType: 'read', recordType: 'ExerciseSession' },
] as const;

let ready = false;
async function init() {
  if (!ready) ready = await initialize();
  return ready;
}

export async function healthAvailable(): Promise<'yes' | 'install' | 'no'> {
  try {
    const s = await getSdkStatus();
    if (s === SdkAvailabilityStatus.SDK_AVAILABLE) return 'yes';
    if (s === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'install';
    return 'no';
  } catch {
    return 'no';
  }
}

export function installHealthConnect() {
  Linking.openURL('market://details?id=com.google.android.apps.healthdata').catch(() =>
    Linking.openURL('https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata'),
  );
}

/** Asks for read access. true when at least one kind of data was allowed. */
export async function connectHealth(): Promise<boolean> {
  if (!(await init())) return false;
  const have = await getGrantedPermissions();
  if (have.length >= PERMS.length) return true;
  const got = await requestPermission([...PERMS]);
  return got.length > 0;
}

export const openHealthSettings = () => openHealthConnectSettings();

const typeName = (n: number) => (Object.entries(ExerciseType).find(([, v]) => v === n)?.[0] ?? 'OTHER_WORKOUT');

async function all<T>(fn: (token?: string) => Promise<{ records: T[]; pageToken?: string }>): Promise<T[]> {
  const out: T[] = [];
  let token: string | undefined;
  for (let i = 0; i < 20; i++) {
    const r = await fn(token);
    out.push(...r.records);
    token = r.pageToken;
    if (!token) break;
  }
  return out;
}

export async function readHealth(days: number): Promise<{ weights: HWeight[]; sessions: HSession[]; steps: HSteps[] }> {
  await init();
  const granted = new Set((await getGrantedPermissions()).map((p) => p.recordType));
  const start = new Date(`${addDays(today(), -days + 1)}T00:00:00`);
  const filter = { operator: 'between' as const, startTime: start.toISOString(), endTime: new Date().toISOString() };

  const weights: HWeight[] = granted.has('Weight')
    ? (await all((pageToken) => readRecords('Weight', { timeRangeFilter: filter, pageToken }))).map((r) => ({
        id: r.metadata?.id ?? r.time,
        time: r.time,
        lb: r.weight.inPounds,
      }))
    : [];

  const sessions: HSession[] = granted.has('ExerciseSession')
    ? (await all((pageToken) => readRecords('ExerciseSession', { timeRangeFilter: filter, pageToken }))).map((r) => ({
        id: r.metadata?.id ?? r.startTime,
        start: r.startTime,
        end: r.endTime,
        type: typeName(r.exerciseType),
        title: r.title,
      }))
    : [];

  // Steps: add up each day. Several apps can write steps; Health Connect
  // keeps the higher priority source when apps overlap only in its own totals,
  // so we sum per source and take the biggest source each day.
  const steps: HSteps[] = [];
  if (granted.has('Steps')) {
    const recs = await all((pageToken) => readRecords('Steps', { timeRangeFilter: filter, pageToken }));
    const byDay = new Map<string, Map<string, number>>();
    for (const r of recs) {
      const d = toISO(new Date(r.startTime));
      const src = r.metadata?.dataOrigin ?? 'phone';
      const m = byDay.get(d) ?? new Map<string, number>();
      m.set(src, (m.get(src) ?? 0) + r.count);
      byDay.set(d, m);
    }
    for (const [date, m] of byDay) steps.push({ date, steps: Math.max(...m.values()) });
    steps.sort((a, b) => (a.date < b.date ? 1 : -1));
  }
  return { weights, sessions, steps };
}

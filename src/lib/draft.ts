// Unsaved form entries are kept on the phone, so leaving the app mid workout
// does not lose anything. AsyncStorage uses localStorage on the web app.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type DraftInfo = { key: string; title: string; date: string; savedAt: string; params: Record<string, string> };

const PREFIX = 'duofit:draft:';
const indexKey = (userId: string) => `${PREFIX}index:${userId}`;

async function readIndex(userId: string): Promise<DraftInfo[]> {
  try {
    const raw = await AsyncStorage.getItem(indexKey(userId));
    return raw ? (JSON.parse(raw) as DraftInfo[]) : [];
  } catch {
    return [];
  }
}

export async function loadDraft<T>(userId: string, key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(`${PREFIX}${userId}:${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function saveDraft<T>(userId: string, info: Omit<DraftInfo, 'savedAt'>, value: T) {
  const savedAt = new Date().toISOString();
  await AsyncStorage.setItem(`${PREFIX}${userId}:${info.key}`, JSON.stringify(value));
  const list = (await readIndex(userId)).filter((d) => d.key !== info.key);
  list.unshift({ ...info, savedAt });
  await AsyncStorage.setItem(indexKey(userId), JSON.stringify(list.slice(0, 10)));
}

export async function clearDraft(userId: string, key: string) {
  await AsyncStorage.removeItem(`${PREFIX}${userId}:${key}`);
  const list = (await readIndex(userId)).filter((d) => d.key !== key);
  await AsyncStorage.setItem(indexKey(userId), JSON.stringify(list));
}

/** Unfinished workouts, newest first. */
export async function listDrafts(userId: string): Promise<DraftInfo[]> {
  return readIndex(userId);
}

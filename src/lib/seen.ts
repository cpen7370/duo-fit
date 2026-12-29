// Remembers, on this device, the newest coach message and note the person has
// seen, so "new" badges go away once they have read them.
import AsyncStorage from '@react-native-async-storage/async-storage';

const key = (userId: string, what: string) => `duofit:seen:${what}:${userId}`;

export async function getSeen(userId: string, what: 'msg' | 'note' | 'cheer'): Promise<string> {
  try {
    return (await AsyncStorage.getItem(key(userId, what))) ?? '';
  } catch {
    return '';
  }
}

export async function setSeen(userId: string, what: 'msg' | 'note' | 'cheer', value: string) {
  try {
    await AsyncStorage.setItem(key(userId, what), value);
  } catch {
    // ignore: badges just stay
  }
}

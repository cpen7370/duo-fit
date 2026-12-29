// Health Connect is Android only. On the web (iPhone) there is nothing to read.
import type { HSession, HSteps, HWeight } from './health';

export const healthAvailable = async (): Promise<'yes' | 'install' | 'no'> => 'no';
export const connectHealth = async (): Promise<boolean> => false;
export const openHealthSettings = () => {};
export async function readHealth(_days: number): Promise<{ weights: HWeight[]; sessions: HSession[]; steps: HSteps[] }> {
  return { weights: [], sessions: [], steps: [] };
}
export const installHealthConnect = () => {};

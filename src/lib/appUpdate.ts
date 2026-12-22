// Android only: looks for a newer APK on the GitHub releases page.
// The web app updates itself, so this does nothing there.
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const RELEASES = 'https://api.github.com/repos/cpen7370/duo-fit/releases/latest';

export type AppUpdate = { build: number; url: string };

export function currentBuild(): number {
  const b = Number((Constants.expoConfig?.extra as { build?: unknown } | undefined)?.build);
  return Number.isFinite(b) ? b : 0;
}

/** "build-12" -> 12 */
export function buildFromTag(tag: string | undefined | null): number {
  const m = /^build-(\d+)$/.exec(tag ?? '');
  return m ? Number(m[1]) : 0;
}

export async function checkForUpdate(): Promise<AppUpdate | null> {
  if (Platform.OS !== 'android') return null;
  const mine = currentBuild();
  if (mine <= 1) return null; // local or old build without a build number
  try {
    const res = await fetch(RELEASES, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) return null;
    const r = (await res.json()) as { tag_name?: string; assets?: { name: string; browser_download_url: string }[] };
    const build = buildFromTag(r.tag_name);
    const apk = r.assets?.find((a) => a.name.endsWith('.apk'));
    return build > mine && apk ? { build, url: apk.browser_download_url } : null;
  } catch {
    return null;
  }
}

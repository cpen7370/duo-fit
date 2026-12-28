import React, { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { AppUpdate, checkForUpdate } from '../lib/appUpdate';
import { Button, C, Card, H2, Sub } from './ui';

/** Shows on Android when a newer version of the app is ready. */
export function UpdateCard() {
  const [u, setU] = useState<AppUpdate | null>(null);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    let live = true;
    const check = () => checkForUpdate().then((x) => live && setU(x));
    check();
    // Check again whenever the app comes back to the screen, so a build that
    // finished while the app was open still shows up.
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') check();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  if (!u) return null;
  return (
    <Card tint={C.goodSoft}>
      <H2>A new version of the app is ready</H2>
      <Sub style={{ marginTop: 4 }}>
        {started
          ? 'When the download finishes, tap it and choose Update. Your data stays as it is.'
          : 'Tap below to download it, then tap Update when Android asks. No need to delete the app.'}
      </Sub>
      <Button
        title="Install update"
        style={{ marginTop: 10, alignSelf: 'flex-start' }}
        onPress={() => {
          setStarted(true);
          Linking.openURL(u.url);
        }}
      />
    </Card>
  );
}

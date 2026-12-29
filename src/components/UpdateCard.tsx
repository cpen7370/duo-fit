import React, { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { AppUpdate, checkForUpdate } from '../lib/appUpdate';
import { Button, C, Card, H2, Sub } from './ui';

/** Shows when a newer version of the app is ready (Android and web). */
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
        {u.web
          ? 'Tap below to switch to it. It takes a second and your data stays as it is.'
          : started
          ? 'When the download finishes, tap it and choose Update. Your data stays as it is.'
          : 'Tap below to download it, then tap Update when Android asks. No need to delete the app.'}
      </Sub>
      <Button
        title={u.web ? 'Update now' : 'Install update'}
        style={{ marginTop: 10, alignSelf: 'flex-start' }}
        onPress={() => {
          if (u.web) {
            window.location.reload();
            return;
          }
          setStarted(true);
          Linking.openURL(u.url);
        }}
      />
    </Card>
  );
}

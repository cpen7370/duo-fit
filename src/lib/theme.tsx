// Light, dark or follow the phone. The choice is kept on this device.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyTheme, ThemeMode } from '../components/ui';

const KEY = 'duofit:theme';
type Ctx = { mode: ThemeMode; dark: boolean; setMode: (m: ThemeMode) => void };
const ThemeCtx = createContext<Ctx>({ mode: 'system', dark: false, setMode: () => {} });
export const useTheme = () => useContext(ThemeCtx);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [dark, setDark] = useState(() => applyTheme('system'));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        const m = v === 'light' || v === 'dark' ? v : 'system';
        setModeState(m);
        setDark(applyTheme(m));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const sub = Appearance.addChangeListener(() => {
      if (mode === 'system') setDark(applyTheme('system'));
    });
    return () => sub.remove();
  }, [mode]);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    setDark(applyTheme(m));
    AsyncStorage.setItem(KEY, m).catch(() => {});
  };

  if (!ready) return null;
  return <ThemeCtx.Provider value={{ mode, dark, setMode }}>{children}</ThemeCtx.Provider>;
}

/** Redraws the screens inside it when the colors change. */
export function Themed({ children }: { children: React.ReactNode }) {
  const { dark } = useTheme();
  return <React.Fragment key={dark ? 'dark' : 'light'}>{children}</React.Fragment>;
}

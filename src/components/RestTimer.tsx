// A rest timer that sits at the bottom of the workout screen.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, Vibration, View } from 'react-native';
import { C } from './ui';

export type Rest = { endAt: number; total: number; label: string } | null;

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function RestTimer({ rest, onChange }: { rest: Rest; onChange: (r: Rest) => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!rest) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [rest]);
  const left = rest ? Math.max(0, Math.ceil((rest.endAt - now) / 1000)) : 0;
  const over = !!rest && left === 0;
  useEffect(() => {
    if (over) {
      try {
        if (Platform.OS === 'web') (navigator as any).vibrate?.([200, 100, 200]);
        else Vibration.vibrate([0, 300, 150, 300]);
      } catch {}
    }
  }, [over]);
  if (!rest) return null;
  const pct = rest.total ? 1 - left / rest.total : 1;
  const add = (d: number) => onChange({ ...rest, endAt: Math.max(Date.now(), rest.endAt + d * 1000), total: Math.max(1, rest.total + d) });
  const Btn = ({ t, on, label }: { t: string; on: () => void; label: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={on} style={({ pressed }) => ({ paddingHorizontal: 12, height: 40, minWidth: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: over ? C.onPrimary : C.primarySoft, opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ color: C.primary, fontWeight: '800' }}>{t}</Text>
    </Pressable>
  );
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ position: 'absolute', left: 12, right: 12, bottom: 12, maxWidth: 616, alignSelf: 'center', borderRadius: 16, backgroundColor: over ? C.good : C.card, borderWidth: 1, borderColor: over ? C.good : C.line, padding: 12, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: over ? C.onPrimary : C.sub, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>
            {over ? 'Rest is over. Next set!' : `Rest${rest.label ? ` after ${rest.label}` : ''}`}
          </Text>
          <Text style={{ color: over ? C.onPrimary : C.text, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{mmss(left)}</Text>
        </View>
        {!over ? <Btn t="-15" label="15 seconds less" on={() => add(-15)} /> : null}
        {!over ? <Btn t="+15" label="15 seconds more" on={() => add(15)} /> : null}
        <Btn t={over ? 'Done' : 'Skip'} label={over ? 'Close timer' : 'Skip rest'} on={() => onChange(null)} />
      </View>
      {!over ? (
        <View style={{ height: 6, borderRadius: 3, backgroundColor: C.line, marginTop: 8, overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(pct * 100)}%`, height: 6, backgroundColor: C.primary }} />
        </View>
      ) : null}
    </View>
  );
}

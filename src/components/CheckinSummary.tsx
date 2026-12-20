import React from 'react';
import { View } from 'react-native';
import type { Checkin } from '../lib/types';
import { Body, C, Pill } from './ui';

export function CheckinSummary({ c }: { c: Checkin }) {
  const items: [string, string | number | null][] = [
    ['Weight', c.weight !== null ? `${c.weight} lb` : null],
    ['Waist', c.waist !== null ? `${c.waist} in` : null],
    ['Hips', c.hips !== null ? `${c.hips} in` : null],
    ['Sleep', c.sleep_hours !== null ? `${c.sleep_hours} h a night` : null],
    ['Steps', c.steps !== null ? `${c.steps.toLocaleString()} a day` : null],
    ['Energy', c.energy !== null ? `${c.energy} of 10` : null],
    ['Hunger', c.hunger !== null ? `${c.hunger} of 10` : null],
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items
        .filter(([, v]) => v !== null)
        .map(([k, v]) => (
          <Pill key={k} text={`${k}: ${v}`} color={C.text} bg={C.bg} />
        ))}
      {c.notes ? <Body style={{ width: '100%', marginTop: 6 }}>{c.notes}</Body> : null}
    </View>
  );
}

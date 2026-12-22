import React from 'react';
import { View } from 'react-native';
import type { Checkin } from '../lib/types';
import { parseCheckinNotes, TEXT_QUESTIONS } from '../lib/checkinExtra';
import { Text } from 'react-native';
import { Body, C, Pill } from './ui';

export function CheckinSummary({ c }: { c: Checkin }) {
  const x = parseCheckinNotes(c.notes);
  const items: [string, string | number | null][] = [
    ['Weight', c.weight !== null ? `${c.weight} lb` : null],
    ['Waist', c.waist !== null ? `${c.waist} in` : null],
    ['Hips', c.hips !== null ? `${c.hips} in` : null],
    ['Sleep', c.sleep_hours !== null ? `${c.sleep_hours} h a night` : null],
    ['Steps', c.steps !== null ? `${c.steps.toLocaleString()} a day` : null],
    ['Energy', c.energy !== null ? `${c.energy} of 10` : null],
    ['Hunger', c.hunger !== null ? `${c.hunger} of 10` : null],
    ['Glutes', x.glutes != null ? `${x.glutes} in` : null],
    ['Knee worst', x.knee_worst != null ? `${x.knee_worst} of 10` : null],
    ['Knee today', x.knee_today != null ? `${x.knee_today} of 10` : null],
    ['Back worst', x.back_worst != null ? `${x.back_worst} of 10` : null],
    ['Sessions', x.sessions_done != null ? `${x.sessions_done}${x.sessions_planned != null ? ` of ${x.sessions_planned}` : ''}` : null],
  ];
  const texts: [string, string | undefined][] = [['Missed or changed', x.missed], ...TEXT_QUESTIONS.map(([k, label]) => [label, x[k] as string | undefined] as [string, string | undefined])];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items
        .filter(([, v]) => v !== null)
        .map(([k, v]) => (
          <Pill key={k} text={`${k}: ${v}`} color={C.text} bg={C.bg} />
        ))}
      {texts
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <Body key={k} style={{ width: '100%', marginTop: 6 }}>
            <Text style={{ fontWeight: '700' }}>{k}: </Text>
            {v}
          </Body>
        ))}
    </View>
  );
}

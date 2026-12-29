import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { C } from './ui';

export type RingItem = { label: string; value: number; target: number; unit?: string; color: string; text?: string };

function Ring({ r }: { r: RingItem }) {
  const size = 76;
  const sw = 9;
  const rad = (size - sw) / 2;
  const circ = 2 * Math.PI * rad;
  const pct = r.target > 0 ? Math.min(1, r.value / r.target) : 0;
  return (
    <View style={{ flex: 1, alignItems: 'center' }} accessible accessibilityLabel={`${r.label}: ${r.text ?? `${Math.round(r.value)} of ${r.target}`}`}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={rad} stroke={C.line} strokeWidth={sw} fill="none" />
          {pct > 0 ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={rad}
              stroke={r.color}
              strokeWidth={sw}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${circ * pct} ${circ}`}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          ) : null}
        </Svg>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '800', fontSize: 15, color: C.text }}>{r.target > 0 ? `${Math.round(pct * 100)}%` : '-'}</Text>
        </View>
      </View>
      <Text style={{ fontWeight: '700', color: C.text, marginTop: 4, fontSize: 13 }}>{r.text ?? `${Math.round(r.value)} / ${r.target}${r.unit ?? ''}`}</Text>
      <Text style={{ color: C.sub, fontSize: 12 }}>{r.label}</Text>
    </View>
  );
}

export function Rings({ items }: { items: RingItem[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {items.map((r) => (
        <Ring key={r.label} r={r} />
      ))}
    </View>
  );
}

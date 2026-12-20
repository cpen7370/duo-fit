import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { daysBetween, shortDate } from '../lib/dates';
import type { Point } from '../lib/stats';
import { C } from './ui';

export type Series = { label: string; points: Point[]; color: string; dots?: boolean; width?: number };

export function LineChart({ series, height = 200, unit = '' }: { series: Series[]; height?: number; unit?: string }) {
  const [w, setW] = useState(0);
  const all = series.flatMap((s) => s.points);
  if (all.length === 0) {
    return <Text style={{ color: C.sub, textAlign: 'center', padding: 24 }}>No data yet</Text>;
  }
  const dates = all.map((p) => p.date).sort();
  const first = dates[0];
  const last = dates[dates.length - 1];
  const span = Math.max(daysBetween(first, last), 1);
  let min = Math.min(...all.map((p) => p.value));
  let max = Math.max(...all.map((p) => p.value));
  if (max - min < 1) {
    min -= 1;
    max += 1;
  }
  const padY = (max - min) * 0.1;
  min -= padY;
  max += padY;

  const left = 44;
  const right = 12;
  const top = 10;
  const bottom = 24;
  const iw = Math.max(w - left - right, 1);
  const ih = height - top - bottom;
  const x = (d: string) => left + (daysBetween(first, d) / span) * iw;
  const y = (v: number) => top + (1 - (v - min) / (max - min)) * ih;
  const ticks = [0, 0.5, 1].map((t) => min + (max - min) * t);

  return (
    <View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
        {w > 0 && (
          <Svg width={w} height={height}>
            {ticks.map((t, i) => (
              <React.Fragment key={i}>
                <Line x1={left} x2={w - right} y1={y(t)} y2={y(t)} stroke={C.line} strokeWidth={1} />
                <SvgText x={left - 6} y={y(t) + 4} fontSize={11} fill={C.sub} textAnchor="end">
                  {t.toFixed(max - min < 10 ? 1 : 0)}
                </SvgText>
              </React.Fragment>
            ))}
            <SvgText x={left} y={height - 6} fontSize={11} fill={C.sub}>
              {shortDate(first)}
            </SvgText>
            <SvgText x={w - right} y={height - 6} fontSize={11} fill={C.sub} textAnchor="end">
              {shortDate(last)}
            </SvgText>
            {series.map((s) => {
              const pts = [...s.points].sort((a, b) => a.date.localeCompare(b.date));
              const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
              return (
                <React.Fragment key={s.label}>
                  {pts.length > 1 && <Path d={d} stroke={s.color} strokeWidth={s.width ?? 2.5} fill="none" strokeLinejoin="round" />}
                  {(s.dots || pts.length === 1) &&
                    pts.map((p) => <Circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={3.5} fill={s.color} />)}
                </React.Fragment>
              );
            })}
          </Svg>
        )}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 }}>
        {series
          .filter((s) => s.points.length)
          .map((s) => {
            const lastPt = [...s.points].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!;
            return (
              <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: s.color }} />
                <Text style={{ color: C.sub, fontSize: 13 }}>
                  {s.label}: {lastPt.value}
                  {unit ? ` ${unit}` : ''}
                </Text>
              </View>
            );
          })}
      </View>
    </View>
  );
}

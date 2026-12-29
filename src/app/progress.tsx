import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/useData';
import { getCheckins, getWeighIns, getWorkouts } from '../lib/api';
import { addDays, today } from '../lib/dates';
import { mergeWeights, Point, sevenDayAverage } from '../lib/stats';
import type { Checkin, WeighIn, Workout } from '../lib/types';
import { Body, C, Card, Chips, ErrorText, H2, Screen, Sub } from '../components/ui';
import { LineChart } from '../components/LineChart';

type Range = '4w' | '12w' | '6m' | 'all';
const RANGE_DAYS: Record<Range, number> = { '4w': 28, '12w': 84, '6m': 183, all: 100000 };

export default function Progress() {
  const { userId, partner } = useAuth();
  const params = useLocalSearchParams<{ user?: string }>();
  const who = params.user || userId!;
  const isPartner = who !== userId;
  const [range, setRange] = useState<Range>('12w');

  const { data, error } = useData<{ weighIns: WeighIn[]; checkins: Checkin[]; workouts: Workout[] }>(
    async () => {
      const [weighIns, checkins, workouts] = await Promise.all([getWeighIns(who, 1000), getCheckins(who, 200), getWorkouts(who, addDays(today(), -365), today())]);
      return { weighIns, checkins, workouts };
    },
    [who],
    { weighIns: [], checkins: [], workouts: [] },
  );

  const from = range === 'all' ? '0000-01-01' : addDays(today(), -RANGE_DAYS[range]);
  const inRange = (p: Point) => p.date >= from;

  const allWeights = mergeWeights(
    data.weighIns.map((w) => ({ date: w.date, value: Number(w.weight) })),
    data.checkins.filter((c) => c.weight !== null).map((c) => ({ date: c.date, value: Number(c.weight) })),
  );
  const avg = sevenDayAverage(allWeights).filter(inRange);
  const weights = allWeights.filter(inRange);

  const measure = (k: keyof Checkin, label: string, color: string) => ({
    label,
    color,
    dots: true,
    points: data.checkins.filter((c) => c[k] !== null).map((c) => ({ date: c.date, value: Number(c[k]) })).filter(inRange),
  });

  const pain = (k: 'knee_pain' | 'back_pain') => {
    const byDay = new Map<string, number>();
    data.workouts.forEach((w) => {
      const v = w[k];
      if (v !== null) byDay.set(w.date, Math.max(byDay.get(w.date) ?? 0, v));
    });
    return [...byDay.entries()].map(([date, value]) => ({ date, value })).filter(inRange);
  };

  const change = avg.length > 1 ? Math.round((avg[avg.length - 1].value - avg[0].value) * 10) / 10 : null;

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: isPartner ? `${partner?.display_name ?? 'Partner'}'s progress` : 'My progress' }} />
      <Chips options={['4w', '12w', '6m', 'all'] as const} value={range} onChange={setRange} labels={{ '4w': '4 weeks', '12w': '12 weeks', '6m': '6 months', all: 'All' }} />
      <ErrorText>{error}</ErrorText>

      <Card>
        <H2>Weight</H2>
        <LineChart
          unit="lb"
          series={[
            { label: 'Weigh-ins', points: weights, color: C.dark ? '#5B4C86' : '#C9BEE8', dots: true, width: 1.5 },
            { label: '7 day average', points: avg, color: C.primary, width: 3 },
          ]}
        />
        {change !== null ? (
          <Body style={{ marginTop: 8 }}>
            7 day average {change === 0 ? 'is flat' : change < 0 ? `is down ${-change} lb` : `is up ${change} lb`} over this range.
          </Body>
        ) : (
          <Sub style={{ marginTop: 8 }}>Log a morning weigh-in on the Today screen to build this chart.</Sub>
        )}
      </Card>

      <Card>
        <H2>Measurements (inches)</H2>
        <LineChart
          unit="in"
          series={[
            measure('waist', 'Waist', C.accent),
            measure('hips', 'Hips', C.primary),
            measure('chest', 'Chest', C.partner),
            measure('thigh', 'Thigh', C.good),
            measure('arm', 'Arm', C.warn),
          ]}
        />
        <Sub style={{ marginTop: 8 }}>From Sunday check-ins.</Sub>
      </Card>

      <Card>
        <H2>Knee and back pain</H2>
        <LineChart
          series={[
            { label: 'Knee', points: pain('knee_pain'), color: C.bad, dots: true },
            { label: 'Back', points: pain('back_pain'), color: C.warn, dots: true },
          ]}
        />
        <Sub style={{ marginTop: 8 }}>Highest score logged each day, 0 to 10.</Sub>
      </Card>

      <Card>
        <H2>Sleep and energy</H2>
        <LineChart
          series={[
            measure('sleep_hours', 'Sleep hours', C.partner),
            measure('energy', 'Energy', C.good),
            measure('hunger', 'Hunger', C.accent),
          ]}
        />
      </Card>
    </Screen>
  );
}

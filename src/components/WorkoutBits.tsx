import React from 'react';
import { View } from 'react-native';
import { nice } from '../lib/dates';
import type { Workout } from '../lib/types';
import { Pill, cap, painColor } from './ui';

export function workoutSubtitle(w: Workout) {
  const bits = [nice(w.date), cap(w.kind)];
  if (w.duration_min) bits.push(`${w.duration_min} min`);
  if (w.exercises?.length) bits.push(`${w.exercises.length} exercise${w.exercises.length === 1 ? '' : 's'}`);
  return bits.join(' · ');
}

export function PainPills({ w }: { w: Workout }) {
  if (w.knee_pain === null && w.back_pain === null) return null;
  return (
    <View style={{ gap: 4, alignItems: 'flex-end' }}>
      {w.knee_pain !== null ? <Pill text={`Knee ${w.knee_pain}`} color="#fff" bg={painColor(w.knee_pain)} /> : null}
      {w.back_pain !== null ? <Pill text={`Back ${w.back_pain}`} color="#fff" bg={painColor(w.back_pain)} /> : null}
    </View>
  );
}


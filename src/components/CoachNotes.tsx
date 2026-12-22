import React from 'react';
import { Text, View } from 'react-native';
import type { CoachNote } from '../lib/types';
import { nice } from '../lib/dates';
import { C, Card, H2, Sub } from './ui';

const ABOUT: Record<CoachNote['about'], string> = {
  workout: 'Workout',
  checkin: 'Check-in',
  food: 'Food',
  week: 'Week',
};

export function CoachNoteItem({ n }: { n: CoachNote }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: C.primary, fontWeight: '700' }}>{n.title || ABOUT[n.about]}</Text>
      <Sub>
        {ABOUT[n.about]} · {nice(n.date)}
      </Sub>
      <Text style={{ color: C.text, marginTop: 4, lineHeight: 21 }}>{n.text}</Text>
    </View>
  );
}

export function CoachNotesCard({ notes, title = 'From your coach', empty }: { notes: CoachNote[]; title?: string; empty?: string }) {
  if (!notes.length && !empty) return null;
  return (
    <Card tint={C.primarySoft}>
      <H2>{title}</H2>
      {notes.length ? notes.map((n) => <CoachNoteItem key={n.id} n={n} />) : <Sub>{empty}</Sub>}
    </Card>
  );
}

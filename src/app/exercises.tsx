import React, { useState } from 'react';
import { TextInput } from 'react-native';
import { router } from 'expo-router';
import { MOVES } from '../lib/moves/library';
import { C, Card, ListItem, Screen, Sub, s } from '../components/ui';

export default function ExercisesScreen() {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const list = [...MOVES]
    .filter((m) => !term || m.name.toLowerCase().includes(term) || m.muscles.toLowerCase().includes(term))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Screen edges={[]}>
      <Sub>Tap an exercise to see a short demo and how to do it.</Sub>
      <TextInput value={q} onChangeText={setQ} placeholder="Search, for example squat or glutes" placeholderTextColor={C.sub} style={[s.input, { marginTop: 8 }]} autoCorrect={false} />
      <Card style={{ paddingVertical: 4 }}>
        {list.map((m) => (
          <ListItem key={m.id} title={m.name} subtitle={m.muscles} color={C.primary} onPress={() => router.push({ pathname: '/exercise', params: { id: m.id } })} />
        ))}
        {!list.length ? <Sub style={{ padding: 8 }}>Nothing matches that.</Sub> : null}
      </Card>
    </Screen>
  );
}

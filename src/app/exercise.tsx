import React from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { findMove, MOVE_BY_ID } from '../lib/moves/library';
import { MoveAnimation } from '../components/MoveAnimation';
import { C, Card, H1, H2, Screen, Sub } from '../components/ui';

export default function ExerciseScreen() {
  const { id, name } = useLocalSearchParams<{ id?: string; name?: string }>();
  const move = (id && MOVE_BY_ID[id]) || findMove(name);
  if (!move)
    return (
      <Screen edges={[]}>
        <Card>
          <Sub>There is no demo for {name ? `"${name}"` : 'this exercise'} yet. Ask your coach in chat and one will be added.</Sub>
        </Card>
      </Screen>
    );
  const asked = name && name.trim().toLowerCase() !== move.name.toLowerCase() ? name.trim() : '';
  return (
    <Screen edges={[]}>
      <H1>{move.name}</H1>
      {asked ? <Sub>Demo for: {asked}</Sub> : null}
      <Card>
        <MoveAnimation key={move.id} anim={move.anim} />
        {move.note ? <Sub style={{ marginTop: 8 }}>{move.note}</Sub> : null}
        <Sub style={{ marginTop: 6 }}>Dark purple is the side of the body closest to you. Light purple is the far side.</Sub>
      </Card>
      <Card>
        <H2>What it works</H2>
        <Text style={{ color: C.text, marginTop: 4 }}>{move.muscles}</Text>
      </Card>
      <Card>
        <H2>How to do it</H2>
        {move.steps.map((t, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: C.primary, fontWeight: '700' }}>{i + 1}</Text>
            </View>
            <Text style={{ flex: 1, color: C.text, fontSize: 15, lineHeight: 21 }}>{t}</Text>
          </View>
        ))}
      </Card>
      <Card tint={C.goodSoft}>
        <H2>Tips</H2>
        {move.tips.map((t, i) => (
          <Text key={i} style={{ color: C.text, marginTop: 4 }}>• {t}</Text>
        ))}
      </Card>
      <Card tint={C.badSoft}>
        <H2>Avoid</H2>
        {move.avoid.map((t, i) => (
          <Text key={i} style={{ color: C.text, marginTop: 4 }}>• {t}</Text>
        ))}
      </Card>
      <Sub style={{ marginBottom: 16 }}>If anything hurts (more than a 3 out of 10 in your knee or back), stop and note it in your log.</Sub>
    </Screen>
  );
}

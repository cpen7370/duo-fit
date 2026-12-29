import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { describeExercise, PlanDay } from '../lib/plan';
import { nice } from '../lib/dates';
import { findMove } from '../lib/moves/library';
import { MoveThumb } from './MoveAnimation';
import { Button, C, Card, H2, Pill, Sub } from './ui';

export function PlanDayCard({ day, canLog, title }: { day: PlanDay; canLog: boolean; title?: string }) {
  return (
    <Card>
      <H2>{title ?? `Plan for ${nice(day.date)}`}</H2>
      {day.focus ? <Pill text={day.focus} /> : null}
      {day.rest && !day.sessions.length ? <Sub style={{ marginTop: 8 }}>Rest and recover today.</Sub> : null}
      {day.sessions.map((s, i) => (
        <View key={i} style={{ marginTop: 12 }}>
          <Text style={{ fontWeight: '700', fontSize: 16, color: C.text }}>
            {s.title}
            {s.time ? `  ·  ${s.time}` : ''}
            {s.duration_min ? `  ·  ${s.duration_min} min` : ''}
          </Text>
          {s.exercises.map((e, j) => (
            <React.Fragment key={j}>
            {e.group && e.group !== s.exercises[j - 1]?.group ? (
              <View style={{ marginTop: 10 }}>
                <Text style={{ color: C.primary, fontWeight: '700' }}>{e.group}</Text>
                {e.group_notes ? <Sub>{e.group_notes}</Sub> : null}
              </View>
            ) : null}
            <Pressable
              accessibilityRole={findMove(e.name) ? 'button' : undefined}
              accessibilityLabel={findMove(e.name) ? `${e.name}. Show how to do it` : e.name}
              disabled={!findMove(e.name)}
              onPress={() => router.push({ pathname: '/exercise', params: { name: e.name } })}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontWeight: '600', fontSize: 15 }}>{e.name}</Text>
                {describeExercise(e) ? <Text style={{ color: C.sub, fontSize: 13 }}>{describeExercise(e)}</Text> : null}
                {e.notes ? <Text style={{ color: C.sub, fontSize: 13 }}>{e.notes}</Text> : null}
              </View>
              {findMove(e.name) ? (
                <View style={{ alignItems: 'center' }}>
                  <MoveThumb anim={findMove(e.name)!.anim} />
                  <Text style={{ color: C.primary, fontWeight: '700', fontSize: 11, marginTop: 2 }}>▶ Demo</Text>
                </View>
              ) : null}
            </Pressable>
            </React.Fragment>
          ))}
          {s.notes ? <Sub style={{ marginTop: 4 }}>{s.notes}</Sub> : null}
          {canLog ? (
            <Button
              style={{ marginTop: 10 }}
              title={day.sessions.length > 1 ? `Start: ${s.title}` : 'Start this workout'}
              onPress={() => router.push({ pathname: '/workout', params: { date: day.date, planDate: day.date, planIdx: String(i) } })}
            />
          ) : null}
        </View>
      ))}
      {day.notes ? <Sub style={{ marginTop: 8 }}>{day.notes}</Sub> : null}
    </Card>
  );
}

export function PlanGuidance({ guidance }: { guidance?: { title: string; items: string[] }[] }) {
  if (!guidance?.length) return null;
  return (
    <Card>
      <H2>Coach notes</H2>
      {guidance.map((g, i) => (
        <View key={i} style={{ marginTop: 10 }}>
          <Text style={{ color: C.primary, fontWeight: '700' }}>{g.title}</Text>
          {g.items.map((t, j) => (
            <Text key={j} style={{ color: C.text, marginTop: 3 }}>• {t}</Text>
          ))}
        </View>
      ))}
    </Card>
  );
}

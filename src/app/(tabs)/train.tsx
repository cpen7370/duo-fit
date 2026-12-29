import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { getPlanFor, getRecentWorkouts } from '../../lib/api';
import { dayName, nice, rangeLabel, today, weekStart } from '../../lib/dates';
import type { PlanRow, Workout } from '../../lib/types';
import { Button, C, Card, Empty, ErrorText, H1, H2, ListItem, Row, Screen, Sub } from '../../components/ui';
import { PlanDayCard, PlanGuidance } from '../../components/PlanDayCard';
import { PainPills, workoutSubtitle } from '../../components/WorkoutBits';

export default function Train() {
  const { userId, coached } = useAuth();
  const t = today();
  const [sel, setSel] = useState(t);
  const [notes, setNotes] = useState(false);
  const { data, error, loading, reload } = useData<{ workouts: Workout[]; plan: PlanRow | null }>(
    async () => {
      const [workouts, plan] = await Promise.all([getRecentWorkouts(userId!, 60), getPlanFor(userId!, t)]);
      return { workouts, plan };
    },
    [userId],
    { workouts: [], plan: null },
  );

  // group by week
  const groups = new Map<string, Workout[]>();
  data.workouts.forEach((w) => {
    const k = weekStart(w.date);
    groups.set(k, [...(groups.get(k) ?? []), w]);
  });

  const days = data.plan?.data.days ?? [];
  const selDay = days.find((d) => d.date === sel) ?? days.find((d) => d.date === t);
  const logged = (d: string) => data.workouts.filter((w) => w.date === d).length;

  return (
    <Screen onRefresh={reload} refreshing={loading && data.workouts.length > 0}>
      <H1>Train</H1>
      <Row style={{ marginVertical: 12 }}>
        <Button title="Log a workout" onPress={() => router.push('/workout')} style={{ flex: 1 }} />
        <Button title="Exercise guide" kind="secondary" onPress={() => router.push('/exercises')} />
      </Row>
      <ErrorText>{error}</ErrorText>

      {data.plan ? (
        <>
          <H2 style={{ marginBottom: 2 }}>{data.plan.title ?? 'This week'}</H2>
          <Sub style={{ marginBottom: 10 }}>{rangeLabel(data.plan.start_date, data.plan.end_date)}</Sub>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
            {days.map((d) => {
              const on = d.date === (selDay?.date ?? sel);
              const n = logged(d.date);
              const done = !d.rest && d.sessions.length > 0 && n >= d.sessions.length;
              const past = d.date < t;
              const state = d.rest ? 'Rest' : done ? 'Done' : past ? (n ? `${n} done` : 'Missed') : d.date === t ? 'Today' : `${d.sessions.length} plan`;
              return (
                <Pressable
                  key={d.date}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${nice(d.date)}, ${state}`}
                  onPress={() => setSel(d.date)}
                  style={{
                    width: 64,
                    paddingVertical: 10,
                    borderRadius: 14,
                    alignItems: 'center',
                    backgroundColor: on ? C.primary : C.card,
                    borderWidth: 1,
                    borderColor: on ? C.primary : d.date === t ? C.primary : C.line,
                  }}
                >
                  <Text style={{ color: on ? C.onPrimarySub : C.sub, fontSize: 12, fontWeight: '600' }}>{dayName(d.date)}</Text>
                  <Text style={{ color: on ? C.onPrimary : C.text, fontSize: 18, fontWeight: '800' }}>{Number(d.date.slice(8))}</Text>
                  <View
                    style={{
                      marginTop: 4,
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: done ? C.good : d.rest ? C.line : past && !n ? C.accent : on ? C.onPrimary : C.primarySoft,
                    }}
                  />
                  <Text style={{ color: on ? C.onPrimarySub : C.sub, fontSize: 11, marginTop: 2 }} numberOfLines={1}>
                    {state}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {selDay ? <PlanDayCard day={selDay} canLog title={selDay.date === t ? `Today, ${nice(selDay.date)}` : nice(selDay.date)} /> : null}
          {data.plan.data.guidance?.length ? (
            notes ? (
              <>
                <PlanGuidance guidance={data.plan.data.guidance} />
                <Button small kind="ghost" title="Hide coach notes" onPress={() => setNotes(false)} style={{ alignSelf: 'flex-start', marginTop: -6, marginBottom: 8 }} />
              </>
            ) : (
              <Button small kind="secondary" title="Coach notes for this week" onPress={() => setNotes(true)} style={{ alignSelf: 'flex-start', marginBottom: 12 }} />
            )
          ) : null}
        </>
      ) : (
        <Card>
          <H2>{coached ? 'No plan this week yet' : 'Ready when you are'}</H2>
          <Sub>{coached ? 'Your coach adds your plan on Sunday. You can still log anything you do.' : 'Log anything you do with Log a workout. Your rest timer, last weights and personal bests work the same.'}</Sub>
        </Card>
      )}

      <H2 style={{ marginTop: 8 }}>My log</H2>
      {!loading && data.workouts.length === 0 ? <Card><Empty>No workouts yet. Tap "Log a workout" to add your first one.</Empty></Card> : null}
      {[...groups.entries()].map(([wk, list]) => (
        <Card key={wk}>
          <Sub style={{ marginBottom: 4 }}>Week of {nice(wk)}</Sub>
          {list.map((w) => (
            <ListItem
              key={w.id}
              color={C.primary}
              title={w.title}
              subtitle={workoutSubtitle(w)}
              right={<PainPills w={w} />}
              onPress={() => router.push({ pathname: '/workout', params: { id: w.id } })}
            />
          ))}
        </Card>
      ))}
    </Screen>
  );
}

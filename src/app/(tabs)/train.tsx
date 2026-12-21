import React from 'react';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { getPlanFor, getRecentWorkouts } from '../../lib/api';
import { nice, rangeLabel, today, weekStart } from '../../lib/dates';
import type { PlanRow, Workout } from '../../lib/types';
import { Button, C, Card, Empty, ErrorText, H1, H2, ListItem, Row, Screen, Sub } from '../../components/ui';
import { PlanDayCard, PlanGuidance } from '../../components/PlanDayCard';
import { PainPills, workoutSubtitle } from '../../components/WorkoutBits';

export default function Train() {
  const { userId } = useAuth();
  const t = today();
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

  const upcoming = data.plan?.data.days.filter((d) => d.date >= t) ?? [];

  return (
    <Screen onRefresh={reload} refreshing={loading && data.workouts.length > 0}>
      <H1>Train</H1>
      <Row style={{ marginVertical: 12 }}>
        <Button title="Log a workout" onPress={() => router.push('/workout')} style={{ flex: 1 }} />
        <Button title="Plans" kind="secondary" onPress={() => router.push('/plan')} />
      </Row>
      <ErrorText>{error}</ErrorText>

      {data.plan ? (
        <>
          <H2>{data.plan.title ?? 'This week'}</H2>
          <Sub style={{ marginBottom: 8 }}>{rangeLabel(data.plan.start_date, data.plan.end_date)}</Sub>
          {upcoming.map((d) => (
            <PlanDayCard key={d.date} day={d} canLog title={d.date === t ? `Today, ${nice(d.date)}` : nice(d.date)} />
          ))}
          <PlanGuidance guidance={data.plan.data.guidance} />
        </>
      ) : null}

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

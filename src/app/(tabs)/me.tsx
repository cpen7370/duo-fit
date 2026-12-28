import { CoachInboxItem } from '../../components/CoachInboxCard';
import React from 'react';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { getCheckins, getGoals } from '../../lib/api';
import { nice, today, weekSunday } from '../../lib/dates';
import type { Checkin, Goal } from '../../lib/types';
import { Button, C, Card, ErrorText, H1, H2, ListItem, Screen, Sub } from '../../components/ui';
import { CheckinSummary } from '../../components/CheckinSummary';

export default function Me() {
  const { userId, profile, signOut, session } = useAuth();
  const { data, error, reload, loading } = useData<{ checkins: Checkin[]; goals: Goal[] }>(
    async () => {
      const [checkins, goals] = await Promise.all([getCheckins(userId!, 1), getGoals(userId!)]);
      return { checkins, goals };
    },
    [userId],
    { checkins: [], goals: [] },
  );
  const sunday = weekSunday(today());
  const last = data.checkins[0];
  const open = data.goals.filter((g) => !g.done);

  return (
    <Screen onRefresh={reload} refreshing={loading && !!last}>
      <H1>{profile?.display_name || 'Me'}</H1>
      <Sub style={{ marginBottom: 12 }}>{session?.user.email}</Sub>
      <ErrorText>{error}</ErrorText>

      <Card>
        <H2>Sunday check-in</H2>
        {last ? (
          <>
            <Sub style={{ marginBottom: 6 }}>Last one: {nice(last.date)}</Sub>
            <CheckinSummary c={last} />
          </>
        ) : (
          <Sub>No check-ins yet.</Sub>
        )}
        <Button
          style={{ marginTop: 12 }}
          title={last?.date === sunday ? 'Edit this week\'s check-in' : `Check in for ${nice(sunday)}`}
          onPress={() => router.push({ pathname: '/checkin', params: { date: sunday } })}
        />
      </Card>

      <Card>
        <CoachInboxItem userId={userId} />
        <ListItem title="Coach feedback" subtitle="Reviews of your workouts and check-ins" color={C.primary} onPress={() => router.push('/coach')} />
        <ListItem title="Exercise guide" subtitle="Short demos and how to do each exercise" color={C.good} onPress={() => router.push('/exercises')} />
        <ListItem title="Goals and milestones" subtitle={`${open.length} open, ${data.goals.length - open.length} done`} color={C.accent} onPress={() => router.push('/goals')} />
        <ListItem title="Progress charts" subtitle="Weight with 7 day average, measurements" color={C.primary} onPress={() => router.push('/progress')} />
        <ListItem title="Weekly plans" subtitle="Import a week's plan file" color={C.good} onPress={() => router.push('/plan')} />
        <ListItem title="Joint calendar" subtitle="Partner sessions" color={C.partner} onPress={() => router.push('/calendar')} />
        <ListItem title="Past check-ins" subtitle="Every Sunday check-in" color={C.warn} onPress={() => router.push({ pathname: '/checkin', params: { list: '1' } })} />
        <ListItem title="Settings" subtitle="Name, food targets, race and show dates" color={C.sub} onPress={() => router.push('/settings')} />
      </Card>

      <Button kind="ghost" title="Sign out" onPress={signOut} />
    </Screen>
  );
}

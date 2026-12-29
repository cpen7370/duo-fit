import { coachOnly } from '../../components/CoachOnly';
import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { getCheckins, getCoachNotes, getPlanFor, getWorkouts } from '../../lib/api';
import { addDays, nice, today, weekStart, weekSunday } from '../../lib/dates';
import { Inbox, loadInbox } from '../../lib/inbox';
import { getSeen, setSeen } from '../../lib/seen';
import type { Checkin, CoachNote, PlanRow, Workout } from '../../lib/types';
import { Button, C, Card, ErrorText, H1, H2, ListItem, Pill, Screen, Sub } from '../../components/ui';
import { CoachNoteItem } from '../../components/CoachNotes';
import { CheckinSummary } from '../../components/CheckinSummary';

type D = { plan: PlanRow | null; workouts: Workout[]; checkin: Checkin | null; notes: CoachNote[]; inbox: Inbox | null; seenMsg: string };

function CoachTab() {
  const { userId } = useAuth();
  const t = today();
  const sunday = weekSunday(t);
  const { data, error, loading, reload } = useData<D>(
    async () => {
      const ws = weekStart(t);
      const [plan, workouts, checkins, notes, inbox, seenMsg] = await Promise.all([
        getPlanFor(userId!, t),
        getWorkouts(userId!, ws, addDays(ws, 6)),
        getCheckins(userId!, 1),
        getCoachNotes(userId!).catch(() => [] as CoachNote[]),
        loadInbox(userId!).catch(() => null),
        getSeen(userId!, 'msg'),
      ]);
      return { plan, workouts, checkin: checkins[0] ?? null, notes, inbox, seenMsg };
    },
    [userId],
    { plan: null, workouts: [], checkin: null, notes: [], inbox: null, seenMsg: '' },
  );

  // Opening this tab counts as reading the newest feedback.
  useEffect(() => {
    if (userId && data.notes[0]) setSeen(userId, 'note', data.notes[0].id);
  }, [userId, data.notes]);

  const days = data.plan?.data.days ?? [];
  const planned = days.reduce((n, d) => n + (d.rest ? 0 : d.sessions.length), 0);
  const done = data.workouts.length;
  const thisCheckin = data.checkin?.date === sunday ? data.checkin : null;
  const msgs = data.inbox?.messages ?? [];
  const lastCoach = [...msgs].reverse().find((m) => m.from === 'coach');
  const unread = lastCoach && lastCoach.id !== data.seenMsg;
  const waiting = msgs.filter((m) => m.from === 'me' && !m.done).length;

  return (
    <Screen onRefresh={reload} refreshing={loading && !!data.plan}>
      <H1>Coach</H1>
      <Sub style={{ marginBottom: 12 }}>Your plan, check-ins and messages in one place</Sub>
      <ErrorText>{error}</ErrorText>

      <Card tint={C.hero}>
        <Text style={{ color: C.onHeroSub, fontWeight: '600' }}>This week</Text>
        <Text style={{ color: C.onHero, fontSize: 22, fontWeight: '800', marginTop: 2 }}>{data.plan?.title ?? 'No plan yet'}</Text>
        <Text style={{ color: C.onHeroSub, marginTop: 4 }}>
          {data.plan ? `${done} of ${planned} sessions logged` : 'Your coach adds your plan each Sunday.'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <Button small kind="secondary" title="See the week" onPress={() => router.push('/train')} />
          <Button small kind="secondary" title="All weekly plans" onPress={() => router.push('/plan')} />
        </View>
      </Card>

      {data.inbox ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <H2 style={{ marginBottom: 0 }}>Messages</H2>
            {unread ? <Pill text="New" color="#fff" bg={C.accent} /> : null}
          </View>
          {lastCoach ? (
            <View style={{ backgroundColor: C.primarySoft, borderRadius: 12, padding: 10, marginTop: 8 }}>
              <Text style={{ color: C.primary, fontWeight: '700' }}>Coach</Text>
              <Text style={{ color: C.text }} numberOfLines={4}>
                {lastCoach.text}
              </Text>
            </View>
          ) : null}
          <Sub style={{ marginTop: 8 }}>
            {waiting ? `${waiting} message${waiting > 1 ? 's' : ''} waiting for your coach. ` : ''}Your coach checks {data.inbox.checks || 'a few times a day'}.
          </Sub>
          <Button title="Message your coach" onPress={() => router.push('/inbox')} style={{ marginTop: 10 }} />
        </Card>
      ) : null}

      <Card tint={thisCheckin ? undefined : C.accentSoft}>
        <H2>Sunday check-in</H2>
        {thisCheckin ? (
          <>
            <Sub style={{ marginBottom: 6 }}>Done for {nice(sunday)}. Nice work.</Sub>
            <CheckinSummary c={thisCheckin} />
          </>
        ) : (
          <Sub>Due {nice(sunday)}. About five minutes: weight, sleep, energy, hunger and how training felt. Your coach uses it to set next week.</Sub>
        )}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button small title={thisCheckin ? 'Edit check-in' : 'Do my check-in'} onPress={() => router.push({ pathname: '/checkin', params: { date: sunday } })} />
          <Button small kind="secondary" title="Past check-ins" onPress={() => router.push({ pathname: '/checkin', params: { list: '1' } })} />
        </View>
      </Card>

      <Card>
        <H2>Latest feedback</H2>
        {data.notes.length ? data.notes.slice(0, 2).map((n) => <CoachNoteItem key={n.id} n={n} />) : <Sub>Feedback shows up here after your first review.</Sub>}
        {data.notes.length > 2 ? <Button small kind="ghost" title={`All feedback (${data.notes.length})`} onPress={() => router.push('/coach')} style={{ alignSelf: 'flex-start', marginTop: 8 }} /> : null}
      </Card>

      <Card>
        <ListItem title="Exercise guide" subtitle="Demos and how to do each exercise" color={C.good} onPress={() => router.push('/exercises')} />
        <ListItem title="Goals and milestones" subtitle="What you are working toward" color={C.accent} onPress={() => router.push('/goals')} />
        <ListItem title="Help improve Duo Fit" subtitle="Report a problem or share an idea" color={C.partner} onPress={() => router.push({ pathname: '/feedback', params: { screen: 'Coach' } })} />
      </Card>
    </Screen>
  );
}

export default coachOnly(CoachTab);

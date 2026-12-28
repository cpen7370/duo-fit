import React, { useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { dailyTargets, getCoachNotes, getFood, getPlanFor, getSessions, getWeighIns, getWorkouts, getCheckins, saveWeighIn } from '../../lib/api';
import { addDays, dayName, nice, today, weekStart, weekSunday } from '../../lib/dates';
import { sum } from '../../lib/stats';
import { errorText } from '../../lib/supabase';
import type { CalSession, Checkin, Food, PlanRow, WeighIn, Workout } from '../../lib/types';
import { Bar, Button, C, Card, ErrorText, H1, H2, ListItem, NumField, Row, Screen, Sub } from '../../components/ui';
import { Countdowns } from '../../components/Countdowns';
import { UpdateCard } from '../../components/UpdateCard';
import { CoachInboxCard } from '../../components/CoachInboxCard';
import { PlanDayCard } from '../../components/PlanDayCard';
import { CoachNotesCard } from '../../components/CoachNotes';
import { listDrafts, DraftInfo } from '../../lib/draft';
import type { CoachNote } from '../../lib/types';

type HomeData = {
  plan: PlanRow | null;
  food: Food[];
  weekWorkouts: Workout[];
  sessions: CalSession[];
  weighIns: WeighIn[];
  checkin: Checkin | null;
  drafts: DraftInfo[];
  coach: CoachNote[];
};

export default function Home() {
  const { userId, profile, partner, team } = useAuth();
  const t = today();
  const [weight, setWeight] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const { data, loading, error, reload } = useData<HomeData>(
    async () => {
      const ws = weekStart(t);
      const [plan, food, weekWorkouts, sessions, weighIns, checkins, drafts, coach] = await Promise.all([
        getPlanFor(userId!, t),
        getFood(userId!, t, t),
        getWorkouts(userId!, ws, addDays(ws, 6)),
        getSessions(team!.id, t, addDays(t, 14)),
        getWeighIns(userId!, 7),
        getCheckins(userId!, 1),
        listDrafts(userId!),
        getCoachNotes(userId!).catch(() => [] as CoachNote[]),
      ]);
      const checkin = checkins[0]?.date === weekSunday(t) ? checkins[0] : null;
      // feedback from the last 8 days
      const recent = coach.filter((n) => n.date >= addDays(t, -7)).slice(0, 3);
      return { plan, food, weekWorkouts, sessions, weighIns, checkin, drafts, coach: recent };
    },
    [userId, team?.id],
    { plan: null, food: [], weekWorkouts: [], sessions: [], weighIns: [], checkin: null, drafts: [], coach: [] },
  );

  const targets = dailyTargets(profile, data.plan, t);
  const todayPlan = data.plan?.data.days.find((d) => d.date === t);
  const todayWeight = data.weighIns.find((w) => w.date === t);
  const isSunday = dayName(t) === 'Sun';

  async function logWeight() {
    const v = Number(weight);
    if (!v) return;
    setSaving(true);
    setMsg('');
    try {
      await saveWeighIn(userId!, t, v);
      setWeight('');
      setMsg('Saved!');
      reload();
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading && !!data.food.length}>
      <H1>Hi {profile?.display_name || 'there'}</H1>
      <Sub style={{ marginBottom: 12 }}>{nice(t)}</Sub>
      <ErrorText>{error}</ErrorText>
      <UpdateCard />
      <CoachInboxCard userId={userId} />

      <Countdowns team={team} people={[profile, partner]} />

      {data.drafts.map((d) => (
        <Card key={d.key} tint={C.accentSoft}>
          <H2>Unfinished workout</H2>
          <Sub style={{ marginBottom: 10 }}>
            {d.title}, {nice(d.date)}. Everything you typed is still here.
          </Sub>
          <Button title="Keep going" onPress={() => router.push({ pathname: '/workout', params: d.params })} />
        </Card>
      ))}

      {data.coach.length ? (
        <>
          <CoachNotesCard notes={data.coach} />
          <Button small kind="ghost" title="All coach feedback" onPress={() => router.push('/coach')} style={{ alignSelf: 'flex-start', marginTop: -6, marginBottom: 8 }} />
        </>
      ) : null}

      {isSunday && !data.checkin ? (
        <Card tint={C.accentSoft}>
          <H2>It is Sunday check-in day</H2>
          <Sub style={{ marginBottom: 10 }}>Takes about five minutes.</Sub>
          <Button title="Do my check-in" onPress={() => router.push('/checkin')} />
        </Card>
      ) : null}

      {todayPlan ? (
        <PlanDayCard day={todayPlan} canLog title="Today's plan" />
      ) : (
        <Card>
          <H2>Today's plan</H2>
          <Sub style={{ marginBottom: 10 }}>No plan for today. Import a week or log a workout.</Sub>
          <Row>
            <Button small kind="secondary" title="Import a week" onPress={() => router.push('/plan')} />
            <Button small title="Log a workout" onPress={() => router.push('/workout')} />
          </Row>
        </Card>
      )}

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <H2 style={{ marginBottom: 0 }}>Food today</H2>
          <Button small kind="secondary" title="Add food" onPress={() => router.push({ pathname: '/food-entry', params: { date: t } })} />
        </Row>
        <Bar label="Calories" value={sum(data.food, 'calories')} target={targets.calories} unit="kcal" color={C.accent} />
        <Bar label="Protein" value={sum(data.food, 'protein')} target={targets.protein} unit="g" />
        <Bar label="Carbs" value={sum(data.food, 'carbs')} target={targets.carbs} unit="g" color={C.partner} />
        <Bar label="Fat" value={sum(data.food, 'fat')} target={targets.fat} unit="g" color={C.warn} />
        {!targets.calories ? <Sub>Set your daily targets in Me, then Settings.</Sub> : null}
      </Card>

      <Card>
        <H2>Morning weigh-in</H2>
        {todayWeight ? <Sub style={{ marginBottom: 8 }}>Today: {todayWeight.weight} lb. Enter a new number to update it.</Sub> : null}
        <Row style={{ alignItems: 'flex-start' }}>
          <NumField label="" value={weight} onChange={setWeight} placeholder="Weight in lb" style={{ flex: 1, marginBottom: 0 }} />
          <Button title="Save" onPress={logWeight} loading={saving} style={{ marginTop: 0 }} />
        </Row>
        {msg ? <Sub style={{ marginTop: 6 }}>{msg}</Sub> : null}
      </Card>

      <Card>
        <H2>This week</H2>
        <Sub>
          {data.weekWorkouts.length} workout{data.weekWorkouts.length === 1 ? '' : 's'} logged
          {data.plan ? ` · plan: ${data.plan.title ?? 'imported'}` : ''}
        </Sub>
        {data.weekWorkouts.slice(0, 4).map((w) => (
          <ListItem key={w.id} title={w.title} subtitle={nice(w.date)} onPress={() => router.push({ pathname: '/workout', params: { id: w.id } })} />
        ))}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <H2 style={{ marginBottom: 0 }}>Coming up together</H2>
          <Button small kind="ghost" title="Calendar" onPress={() => router.push('/calendar')} />
        </Row>
        {data.sessions.length === 0 ? <Sub>No partner sessions in the next two weeks.</Sub> : null}
        {data.sessions.slice(0, 4).map((s) => (
          <ListItem
            key={s.id}
            color={C.partner}
            title={s.title}
            subtitle={`${nice(s.date)}${s.start_time ? ` at ${s.start_time}` : ''}${s.location ? ` · ${s.location}` : ''}`}
            onPress={() => router.push({ pathname: '/session', params: { id: s.id } })}
          />
        ))}
      </Card>
    </Screen>
  );
}

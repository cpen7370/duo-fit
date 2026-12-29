import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { dailyTargets, getCoachNotes, getFood, getPlanFor, getSessions, getWeighIns, getWorkouts, getCheckins, saveWeighIn } from '../../lib/api';
import { addDays, dayName, nice, today, weekStart, weekSunday } from '../../lib/dates';
import { sum } from '../../lib/stats';
import { errorText } from '../../lib/supabase';
import type { CalSession, Checkin, Food, PlanRow, WeighIn, Workout } from '../../lib/types';
import { Button, C, Card, ErrorText, H2, ListItem, NumField, Row, Screen, Sub } from '../../components/ui';
import { CountdownStrip } from '../../components/Countdowns';
import { UpdateCard } from '../../components/UpdateCard';
import { CoachNewCard } from '../../components/CoachInboxCard';
import { PlanDayCard } from '../../components/PlanDayCard';
import { Rings } from '../../components/Rings';
import { listDrafts, DraftInfo } from '../../lib/draft';
import type { CoachNote } from '../../lib/types';
import { Cheer, loadCheers } from '../../lib/cheers';
import { getSeen, setSeen } from '../../lib/seen';

type HomeData = {
  plan: PlanRow | null;
  food: Food[];
  weekWorkouts: Workout[];
  sessions: CalSession[];
  weighIns: WeighIn[];
  checkin: Checkin | null;
  drafts: DraftInfo[];
  newestNote?: CoachNote;
  cheer?: Cheer;
  cheerSeen: string;
};

export default function Home() {
  const { userId, profile, partner, team, coached } = useAuth();
  const t = today();
  const [weight, setWeight] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [showPlan, setShowPlan] = useState(false);
  const [cheerGone, setCheerGone] = useState(false);

  const { data, loading, error, reload } = useData<HomeData>(
    async () => {
      const ws = weekStart(t);
      const [plan, food, weekWorkouts, sessions, weighIns, checkins, drafts, coach, cheers, cheerSeen] = await Promise.all([
        getPlanFor(userId!, t),
        getFood(userId!, t, t),
        getWorkouts(userId!, ws, addDays(ws, 6)),
        team ? getSessions(team.id, t, addDays(t, 14)) : Promise.resolve([] as CalSession[]),
        getWeighIns(userId!, 7),
        getCheckins(userId!, 1),
        listDrafts(userId!),
        getCoachNotes(userId!).catch(() => [] as CoachNote[]),
        partner ? loadCheers(partner.id).catch(() => [] as Cheer[]) : Promise.resolve([] as Cheer[]),
        getSeen(userId!, 'cheer'),
      ]);
      const checkin = checkins[0]?.date === weekSunday(t) ? checkins[0] : null;
      const cheer = [...cheers].sort((a, b) => (a.at < b.at ? 1 : -1))[0];
      return { plan, food, weekWorkouts, sessions, weighIns, checkin, drafts, newestNote: coach[0], cheer, cheerSeen };
    },
    [userId, team?.id, partner?.id],
    { plan: null, food: [], weekWorkouts: [], sessions: [], weighIns: [], checkin: null, drafts: [], cheerSeen: '' },
  );

  const targets = dailyTargets(profile, data.plan, t);
  const days = data.plan?.data.days ?? [];
  const todayPlan = days.find((d) => d.date === t);
  const plannedWeek = days.reduce((n, d) => n + (d.rest ? 0 : d.sessions.length), 0);
  const doneToday = data.weekWorkouts.filter((w) => w.date === t).length;
  const nextIdx = todayPlan && !todayPlan.rest && doneToday < todayPlan.sessions.length ? doneToday : -1;
  const next = nextIdx >= 0 ? todayPlan!.sessions[nextIdx] : null;
  const todayWeight = data.weighIns.find((w) => w.date === t);
  const dow = dayName(t);
  const checkinDue = !data.checkin && (dow === 'Sun' || dow === 'Sat');
  const name = profile?.display_name || 'there';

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
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 30, fontWeight: '800', color: C.text }}>Hi {name}</Text>
          <Sub>{nice(t)}</Sub>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Your profile and settings"
          onPress={() => router.push('/me')}
          style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: C.primary, fontWeight: '800', fontSize: 18 }}>{name[0]?.toUpperCase()}</Text>
        </Pressable>
      </View>
      <CountdownStrip team={team} people={[profile, partner]} />
      <ErrorText>{error}</ErrorText>
      <UpdateCard />

      <Card>
        <Rings
          items={[
            { label: 'Calories', value: sum(data.food, 'calories'), target: targets.calories, color: C.accent, text: `${Math.round(sum(data.food, 'calories'))} / ${targets.calories}` },
            { label: 'Protein', value: sum(data.food, 'protein'), target: targets.protein, unit: ' g', color: C.primary },
            { label: 'Workouts this week', value: data.weekWorkouts.length, target: plannedWeek, color: C.good, text: plannedWeek ? `${data.weekWorkouts.length} of ${plannedWeek}` : `${data.weekWorkouts.length} done` },
          ]}
        />
        <Row style={{ marginTop: 12 }}>
          <Button small kind="secondary" title="Add food" onPress={() => router.push({ pathname: '/food-entry', params: { date: t } })} style={{ flex: 1 }} />
          {coached ? <Button small kind="secondary" title="Message coach" onPress={() => router.push('/inbox')} style={{ flex: 1 }} /> : null}
        </Row>
      </Card>

      {data.drafts.map((d) => (
        <Card key={d.key} tint={C.accentSoft}>
          <H2>Unfinished workout</H2>
          <Sub style={{ marginBottom: 10 }}>
            {d.title}, {nice(d.date)}. Everything you typed is still here.
          </Sub>
          <Button title="Keep going" onPress={() => router.push({ pathname: '/workout', params: d.params })} />
        </Card>
      ))}

      {next ? (
        <Card tint={C.hero}>
          <Text style={{ color: C.onHeroSub, fontWeight: '600' }}>
            Next up{next.duration_min ? ` · ${next.duration_min} min` : ''}
            {todayPlan!.sessions.length > 1 ? ` · ${nextIdx + 1} of ${todayPlan!.sessions.length}` : ''}
          </Text>
          <Text style={{ color: C.onHero, fontSize: 21, fontWeight: '800', marginTop: 2 }}>{next.title}</Text>
          <Text style={{ color: C.onHeroSub, marginTop: 4 }}>{next.exercises.length} exercises</Text>
          <Button
            title="Start workout"
            kind="secondary"
            onPress={() => router.push({ pathname: '/workout', params: { date: t, planDate: t, planIdx: String(nextIdx) } })}
            style={{ marginTop: 12 }}
          />
          <Pressable accessibilityRole="button" onPress={() => setShowPlan(!showPlan)} style={{ paddingVertical: 10, alignItems: 'center' }}>
            <Text style={{ color: C.onHero, fontWeight: '700' }}>{showPlan ? 'Hide exercises' : 'See exercises'}</Text>
          </Pressable>
        </Card>
      ) : (
        <Card>
          <H2>{todayPlan?.rest ? 'Rest day' : todayPlan ? 'Done for today' : "Today's plan"}</H2>
          <Sub style={{ marginBottom: 10 }}>
            {todayPlan?.rest
              ? todayPlan.notes || 'Recover today. Easy walking and stretching are fine.'
              : todayPlan
                ? 'Every session for today is logged. Great work.'
                : 'No plan for today. Log anything you do and your coach will see it.'}
          </Sub>
          <Row>
            <Button small kind="secondary" title="Log a workout" onPress={() => router.push('/workout')} />
            {todayPlan && !todayPlan.rest ? <Button small kind="ghost" title={showPlan ? 'Hide plan' : 'See plan'} onPress={() => setShowPlan(!showPlan)} /> : null}
          </Row>
        </Card>
      )}
      {showPlan && todayPlan ? <PlanDayCard day={todayPlan} canLog title="Today's plan" /> : null}

      {coached ? <CoachNewCard userId={userId} newestNote={data.newestNote} /> : null}
      {data.cheer && data.cheer.at > data.cheerSeen && !cheerGone ? (
        <Card tint={C.partnerSoft}>
          <Row style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 32 }}>{data.cheer.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontWeight: '800', fontSize: 16 }}>{partner?.display_name ?? 'Your partner'} cheered your workout</Text>
              {data.cheer.text ? <Text style={{ color: C.text, marginTop: 2 }}>"{data.cheer.text}"</Text> : null}
            </View>
          </Row>
          <Row style={{ marginTop: 10 }}>
            <Button
              small
              kind="partner"
              title="See it"
              onPress={() => {
                setSeen(userId!, 'cheer', data.cheer!.at);
                setCheerGone(true);
                router.push({ pathname: '/workout', params: { id: data.cheer!.workout_id } });
              }}
            />
            <Button
              small
              kind="ghost"
              title="Got it"
              onPress={() => {
                setSeen(userId!, 'cheer', data.cheer!.at);
                setCheerGone(true);
              }}
            />
          </Row>
        </Card>
      ) : null}

      {checkinDue && coached ? (
        <Card tint={C.accentSoft}>
          <H2>{dow === 'Sun' ? 'Sunday check-in day' : 'Check-in is tomorrow'}</H2>
          <Sub style={{ marginBottom: 10 }}>About five minutes. Your coach uses it to set next week.</Sub>
          <Button title="Do my check-in" onPress={() => router.push({ pathname: '/checkin', params: { date: weekSunday(t) } })} />
        </Card>
      ) : null}

      <Card>
        <H2>Morning weigh-in</H2>
        <Sub style={{ marginBottom: 8 }}>
          {todayWeight ? `Today: ${todayWeight.weight} lb. Enter a new number to update it.` : coached ? 'Weigh in after waking up, before food. Your coach uses the 7 day average.' : 'Weigh in after waking up, before food. Progress shows your 7 day average.'}
        </Sub>
        <Row style={{ alignItems: 'flex-start' }}>
          <NumField label="" value={weight} onChange={setWeight} placeholder="Weight in lb" style={{ flex: 1, marginBottom: 0 }} />
          <Button title="Save" onPress={logWeight} loading={saving} style={{ marginTop: 0 }} />
        </Row>
        {msg ? <Sub style={{ marginTop: 6 }}>{msg}</Sub> : null}
      </Card>

      {data.sessions.length ? (
        <Card>
          <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <H2 style={{ marginBottom: 0 }}>Coming up together</H2>
            <Button small kind="ghost" title="Calendar" onPress={() => router.push('/calendar')} />
          </Row>
          {data.sessions.slice(0, 3).map((s) => (
            <ListItem
              key={s.id}
              color={C.partner}
              title={s.title}
              subtitle={`${nice(s.date)}${s.start_time ? ` at ${s.start_time}` : ''}${s.location ? ` · ${s.location}` : ''}`}
              onPress={() => router.push({ pathname: '/session', params: { id: s.id } })}
            />
          ))}
        </Card>
      ) : null}

      <Button small kind="ghost" title="Something not right? Send app feedback" onPress={() => router.push({ pathname: '/feedback', params: { screen: 'Today' } })} style={{ alignSelf: 'center' }} />
    </Screen>
  );
}

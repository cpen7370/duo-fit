import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { getCheckins, getFood, getGoals, getPlanFor, getSessions, getWorkouts } from '../../lib/api';
import { addDays, dayName, nice, niceYear, parseISO, rangeLabel, today, weekStart } from '../../lib/dates';
import { sum } from '../../lib/stats';
import type { CalSession, Checkin, Food, Goal, PlanRow, Workout } from '../../lib/types';
import { Body, Button, C, Card, Empty, ErrorText, H1, H2, ListItem, Row, Screen, Sub } from '../../components/ui';
import { Countdowns } from '../../components/Countdowns';
import { PainPills, workoutSubtitle } from '../../components/WorkoutBits';
import { CheerBar } from '../../components/Cheers';
import { Cheer, cheerFor, loadCheers } from '../../lib/cheers';
import { PlanDayCard } from '../../components/PlanDayCard';
import { CheckinSummary } from '../../components/CheckinSummary';

type TeamData = { workouts: Workout[]; food: Food[]; checkin: Checkin | null; goals: Goal[]; sessions: CalSession[]; plan: PlanRow | null; cheers: Cheer[] };
const EMPTY: TeamData = { workouts: [], food: [], checkin: null, goals: [], sessions: [], plan: null, cheers: [] };

export default function TeamTab() {
  const { partner, team, profile, refresh, userId } = useAuth();
  const [myCheers, setMyCheers] = useState<Cheer[] | null>(null);
  const [ws, setWs] = useState(weekStart(today()));
  const we = addDays(ws, 6);
  const t = today();

  const { data, error, loading, reload } = useData<TeamData>(
    async () => {
      if (!partner) {
        return { ...EMPTY, sessions: await getSessions(team!.id, ws, we) };
      }
      const [workouts, food, checkins, goals, sessions, plan, cheers] = await Promise.all([
        getWorkouts(partner.id, ws, we),
        getFood(partner.id, ws, we),
        getCheckins(partner.id, 10),
        getGoals(partner.id),
        getSessions(team!.id, ws, we),
        getPlanFor(partner.id, t >= ws && t <= we ? t : ws),
        loadCheers(userId!).catch(() => [] as Cheer[]),
      ]);
      const checkin = checkins.find((c) => c.date >= ws && c.date <= we) ?? null;
      setMyCheers(null);
      return { workouts, food, checkin, goals, sessions, plan, cheers };
    },
    [partner?.id, team?.id, ws],
    EMPTY,
  );

  const name = partner?.display_name || 'Your partner';
  const foodDays = new Set(data.food.map((f) => f.date)).size;
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const todayPlan = data.plan?.data.days.find((d) => d.date === t);

  return (
    <Screen onRefresh={reload} refreshing={loading && data.workouts.length > 0}>
      <H1>Team</H1>
      <Sub>{team?.name}</Sub>
      <Sub style={{ marginBottom: 12, fontSize: 12 }}>🔒 Only you, your partner and your coach can see this. Nothing is public.</Sub>
      <Countdowns team={team} people={[profile, partner]} />
      <ErrorText>{error}</ErrorText>

      {!partner ? (
        <Card tint={C.partnerSoft}>
          <H2>Waiting for your partner</H2>
          <Body>Ask her to install the app, create an account, choose "Join my partner" and enter this code:</Body>
          <Text style={{ fontSize: 34, fontWeight: '800', letterSpacing: 6, color: C.partner, marginVertical: 10, textAlign: 'center' }} selectable>
            {team?.join_code}
          </Text>
          <Button small kind="secondary" title="She joined? Tap to refresh" onPress={refresh} />
        </Card>
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Button small kind="secondary" title="< Prev" onPress={() => setWs(addDays(ws, -7))} />
          <Text style={{ fontWeight: '700', color: C.text, textAlign: 'center', flex: 1 }}>{rangeLabel(ws, we)}</Text>
          <Button small kind="secondary" title="Next >" onPress={() => setWs(addDays(ws, 7))} />
        </Row>
      </Card>

      {partner ? (
        <>
          <Card>
            <H2>{name}'s week</H2>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              {days.map((d) => {
                const n = data.workouts.filter((w) => w.date === d).length;
                return (
                  <View key={d} style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ color: C.sub, fontSize: 12 }}>{dayName(d)}</Text>
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        marginTop: 4,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: n ? C.partner : d === t ? C.partnerSoft : C.line,
                      }}
                    >
                      <Text style={{ color: n ? C.onPrimary : C.sub, fontWeight: '700' }}>{parseISO(d).getDate()}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
            <Sub>
              {data.workouts.length} workout{data.workouts.length === 1 ? '' : 's'}
              {foodDays ? ` · food logged ${foodDays} day${foodDays === 1 ? '' : 's'}, about ${Math.round(sum(data.food, 'calories') / foodDays)} kcal and ${Math.round(sum(data.food, 'protein') / foodDays)} g protein a day` : ' · no food logged'}
            </Sub>
            {data.workouts.map((w) => (
              <View key={w.id} style={{ borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 8 }}>
                <ListItem
                  noLine
                  color={C.partner}
                  title={w.title}
                  subtitle={workoutSubtitle(w)}
                  right={<PainPills w={w} />}
                  onPress={() => router.push({ pathname: '/workout', params: { id: w.id } })}
                />
                <CheerBar myId={userId!} workoutId={w.id} name={name} mine={cheerFor(myCheers ?? data.cheers, w.id)} onChange={setMyCheers} />
              </View>
            ))}
          </Card>

          {todayPlan ? <PlanDayCard day={todayPlan} canLog={false} title={`${name}'s plan today`} /> : null}

          <Card>
            <H2>{name}'s Sunday check-in</H2>
            {data.checkin ? (
              <>
                <Sub style={{ marginBottom: 6 }}>{nice(data.checkin.date)}</Sub>
                <CheckinSummary c={data.checkin} />
              </>
            ) : (
              <Sub>Not done for this week yet.</Sub>
            )}
            <Button small kind="ghost" title={`See ${name}'s progress`} style={{ alignSelf: 'flex-start', marginTop: 6 }} onPress={() => router.push({ pathname: '/progress', params: { user: partner.id } })} />
          </Card>

          <Card>
            <H2>{name}'s goals and milestones</H2>
            {data.goals.length === 0 ? <Empty>No goals yet.</Empty> : null}
            {data.goals.map((g) => (
              <ListItem
                key={g.id}
                color={g.done ? C.good : g.kind === 'milestone' ? C.accent : C.partner}
                title={`${g.done ? 'Done: ' : ''}${g.title}`}
                subtitle={[g.kind === 'milestone' ? 'Milestone' : 'Goal', g.target_date ? `by ${niceYear(g.target_date)}` : '', g.done && g.done_date ? `reached ${nice(g.done_date)}` : ''].filter(Boolean).join(' · ')}
              />
            ))}
          </Card>
        </>
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <H2 style={{ marginBottom: 0 }}>Together this week</H2>
          <Button small title="Calendar" kind="partner" onPress={() => router.push('/calendar')} />
        </Row>
        {data.sessions.length === 0 ? <Sub>No partner sessions this week.</Sub> : null}
        {data.sessions.map((s) => (
          <ListItem
            key={s.id}
            color={C.accent}
            title={s.title}
            subtitle={`${nice(s.date)}${s.start_time ? ` at ${s.start_time}` : ''}${s.location ? ` · ${s.location}` : ''}`}
            onPress={() => router.push({ pathname: '/session', params: { id: s.id } })}
          />
        ))}
      </Card>
    </Screen>
  );
}

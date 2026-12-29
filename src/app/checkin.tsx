import { coachOnly } from '../components/CoachOnly';
import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { getCheckins, getCoachNotes, getFood, getPlanFor, getWorkouts } from '../lib/api';
import { buildCheckinNotes, CheckinExtra, parseCheckinNotes, TEXT_QUESTIONS } from '../lib/checkinExtra';
import { CoachNotesCard } from '../components/CoachNotes';
import type { CoachNote } from '../lib/types';
import { addDays, dayName, isValidISO, nice, today, weekSunday } from '../lib/dates';
import type { Checkin } from '../lib/types';
import { Button, Card, DateField, ErrorText, Field, H2, ListItem, Loading, NumField, Row, Scale, Screen, Sub, C } from '../components/ui';
import { CheckinSummary } from '../components/CheckinSummary';
import { sum } from '../lib/stats';

const MEASURES = [
  ['waist', 'Waist'],
  ['hips', 'Hips'],
  ['chest', 'Chest'],
  ['glutes', 'Glutes'],
  ['thigh', 'Thigh'],
  ['arm', 'Arm'],
] as const;

function CheckinScreen() {
  const params = useLocalSearchParams<{ date?: string; list?: string; user?: string }>();
  if (params.list) return <CheckinList />;
  return <CheckinForm initialDate={params.date || weekSunday(today())} />;
}

function CheckinList() {
  const { userId } = useAuth();
  const [rows, setRows] = useState<Checkin[] | null>(null);
  useEffect(() => {
    getCheckins(userId!, 100).then(setRows).catch(() => setRows([]));
  }, [userId]);
  if (!rows) return <Screen edges={[]}><Loading /></Screen>;
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: 'Past check-ins' }} />
      {rows.length === 0 ? <Sub>No check-ins yet.</Sub> : null}
      {rows.map((c) => (
        <Card key={c.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2>{nice(c.date)}</H2>
            <Button small kind="secondary" title="Edit" onPress={() => router.push({ pathname: '/checkin', params: { date: c.date } })} />
          </Row>
          <CheckinSummary c={c} />
        </Card>
      ))}
    </Screen>
  );
}

function CheckinForm({ initialDate }: { initialDate: string }) {
  const { userId } = useAuth();
  const [date, setDate] = useState(initialDate);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [energy, setEnergy] = useState<number | null>(null);
  const [hunger, setHunger] = useState<number | null>(null);
  const [extra, setExtra] = useState<CheckinExtra>({});
  const [coach, setCoach] = useState<CoachNote[]>([]);
  const [existing, setExisting] = useState<string | null>(null);
  const [weekInfo, setWeekInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isValidISO(date)) return;
    (async () => {
      setLoading(true);
      const { data } = await supabase.from('checkins').select('*').eq('user_id', userId!).eq('date', date).maybeSingle();
      const c = data as Checkin | null;
      setExisting(c?.id ?? null);
      const v: Record<string, string> = {};
      (['weight', 'waist', 'hips', 'chest', 'thigh', 'arm', 'sleep_hours', 'steps'] as const).forEach((k) => {
        v[k] = c && c[k] !== null ? String(c[k]) : '';
      });
      setVals(v);
      setEnergy(c?.energy ?? null);
      setHunger(c?.hunger ?? null);
      const x = parseCheckinNotes(c?.notes);
      v.glutes = x.glutes != null ? String(x.glutes) : '';
      v.sessions_done = x.sessions_done != null ? String(x.sessions_done) : '';
      v.sessions_planned = x.sessions_planned != null ? String(x.sessions_planned) : '';
      setExtra(x);
      setCoach([]);
      if (c) getCoachNotes(userId!).then((ns) => setCoach(ns.filter((n) => n.ref === c.id || (n.about === 'checkin' && n.date === date)))).catch(() => {});
      // weekly summary to help fill it in
      try {
        const from = addDays(date, -6);
        const [w, f, plan] = await Promise.all([getWorkouts(userId!, from, date), getFood(userId!, from, date), getPlanFor(userId!, date)]);
        const planned = plan ? plan.data.days.reduce((n, d) => n + (d.focus === 'Optional' ? 0 : d.sessions.length), 0) : 0;
        setVals((x) => ({
          ...x,
          sessions_done: x.sessions_done || (c ? '' : String(new Set(w.map((k) => k.date)).size)),
          sessions_planned: x.sessions_planned || (c || !planned ? '' : String(planned)),
        }));
        const fd = new Set(f.map((x) => x.date)).size;
        setWeekInfo(`This week: ${w.length} workouts${fd ? `, about ${Math.round(sum(f, 'calories') / fd)} kcal and ${Math.round(sum(f, 'protein') / fd)} g protein a day` : ''}.`);
      } catch {
        setWeekInfo('');
      }
      setLoading(false);
    })();
  }, [date, userId]);

  const set = (k: string) => (v: string) => setVals((x) => ({ ...x, [k]: v }));
  const setX = (p: Partial<CheckinExtra>) => setExtra((x) => ({ ...x, ...p }));
  const n = (k: string) => (vals[k] ? Number(vals[k]) : null);

  async function save() {
    if (!isValidISO(date)) return setError('Please fix the date.');
    setBusy(true);
    setError('');
    const row = {
      user_id: userId!,
      date,
      weight: n('weight'),
      waist: n('waist'),
      hips: n('hips'),
      chest: n('chest'),
      thigh: n('thigh'),
      arm: n('arm'),
      sleep_hours: n('sleep_hours'),
      steps: vals.steps ? Math.round(Number(vals.steps)) : null,
      energy,
      hunger,
      notes: buildCheckinNotes({
        ...extra,
        glutes: n('glutes'),
        sessions_done: n('sessions_done'),
        sessions_planned: n('sessions_planned'),
      }),
    };
    const { error } = await supabase.from('checkins').upsert(row, { onConflict: 'user_id,date' });
    setBusy(false);
    if (error) return setError(errorText(error));
    router.back();
  }

  return (
    <Screen edges={[]}>
      <Card>
        <DateField label="Check-in day" value={date} onChange={setDate} />
        {isValidISO(date) && dayName(date) !== 'Sun' ? <Sub style={{ color: C.warn }}>Heads up: check-ins are usually on Sunday.</Sub> : null}
        {existing ? <Sub>You already checked in for this day. Saving will update it.</Sub> : null}
        {weekInfo ? <Sub style={{ marginTop: 4 }}>{weekInfo}</Sub> : null}
      </Card>
      {loading ? (
        <Loading />
      ) : (
        <>
          <Card>
            <H2>Body</H2>
            <NumField label="Weight (lb)" value={vals.weight ?? ''} onChange={set('weight')} />
            <Sub style={{ marginBottom: 8 }}>Measurements in inches</Sub>
            <Row style={{ flexWrap: 'wrap' }}>
              {MEASURES.map(([k, label]) => (
                <NumField key={k} label={label} value={vals[k] ?? ''} onChange={set(k)} style={{ width: '30%', flexGrow: 1 }} />
              ))}
            </Row>
          </Card>
          <Card>
            <H2>The week</H2>
            <Row>
              <NumField label="Sleep (hours a night)" value={vals.sleep_hours ?? ''} onChange={set('sleep_hours')} style={{ flex: 1 }} />
              <NumField label="Steps (daily average)" value={vals.steps ?? ''} onChange={set('steps')} decimal={false} style={{ flex: 1 }} />
            </Row>
            <Scale label="Energy" value={energy} onChange={setEnergy} min={1} max={10} lowText="1 = wiped out" highText="10 = great" danger={false} />
            <Scale label="Hunger" value={hunger} onChange={setHunger} min={1} max={10} lowText="1 = not hungry" highText="10 = starving" danger={false} />
          </Card>
          <Card>
            <H2>Pain</H2>
            <Scale label="Left knee, worst this week" value={extra.knee_worst ?? null} onChange={(v) => setX({ knee_worst: v })} lowText="0 = none" highText="10 = worst" />
            <Scale label="Left knee, today" value={extra.knee_today ?? null} onChange={(v) => setX({ knee_today: v })} lowText="0 = none" highText="10 = worst" />
            <Scale label="Low back, worst this week" value={extra.back_worst ?? null} onChange={(v) => setX({ back_worst: v })} lowText="0 = none" highText="10 = worst" />
          </Card>
          <Card>
            <H2>Training</H2>
            <Row>
              <NumField label="Sessions done" value={vals.sessions_done ?? ''} onChange={set('sessions_done')} decimal={false} style={{ flex: 1 }} />
              <NumField label="Out of" value={vals.sessions_planned ?? ''} onChange={set('sessions_planned')} decimal={false} style={{ flex: 1 }} />
            </Row>
            <Field label="Which ones did you miss or change?" value={extra.missed ?? ''} onChangeText={(t) => setX({ missed: t })} multiline placeholder="For example: skipped Saturday, danced instead of the warm up" />
          </Card>
          <Card>
            <H2>For your coach</H2>
            {TEXT_QUESTIONS.map(([k, label, ph]) => (
              <Field key={k} label={label} value={String(extra[k] ?? '')} onChangeText={(t) => setX({ [k]: t } as Partial<CheckinExtra>)} multiline placeholder={ph} />
            ))}
            <Sub>Progress photos (front, side and back): send them to your coach in your Claude chat.</Sub>
          </Card>
          <CoachNotesCard notes={coach} title="Coach feedback" />
          <ErrorText>{error}</ErrorText>
          <Button title="Save check-in" onPress={save} loading={busy} />
          {existing ? (
            <ListItem title="See all past check-ins" onPress={() => router.push({ pathname: '/checkin', params: { list: '1' } })} />
          ) : null}
        </>
      )}
    </Screen>
  );
}

export default coachOnly(CheckinScreen);

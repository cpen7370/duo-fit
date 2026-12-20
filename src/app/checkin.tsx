import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { getCheckins, getFood, getWorkouts } from '../lib/api';
import { addDays, dayName, isValidISO, nice, today, weekSunday } from '../lib/dates';
import type { Checkin } from '../lib/types';
import { Button, Card, DateField, ErrorText, Field, H2, ListItem, Loading, NumField, Row, Scale, Screen, Sub, C } from '../components/ui';
import { CheckinSummary } from '../components/CheckinSummary';
import { sum } from '../lib/stats';

const MEASURES = [
  ['waist', 'Waist'],
  ['hips', 'Hips'],
  ['chest', 'Chest'],
  ['thigh', 'Thigh'],
  ['arm', 'Arm'],
] as const;

export default function CheckinScreen() {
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
  const [notes, setNotes] = useState('');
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
      setNotes(c?.notes ?? '');
      // weekly summary to help fill it in
      try {
        const from = addDays(date, -6);
        const [w, f] = await Promise.all([getWorkouts(userId!, from, date), getFood(userId!, from, date)]);
        const fd = new Set(f.map((x) => x.date)).size;
        setWeekInfo(`This week: ${w.length} workouts${fd ? `, about ${Math.round(sum(f, 'calories') / fd)} kcal and ${Math.round(sum(f, 'protein') / fd)} g protein a day` : ''}.`);
      } catch {
        setWeekInfo('');
      }
      setLoading(false);
    })();
  }, [date, userId]);

  const set = (k: string) => (v: string) => setVals((x) => ({ ...x, [k]: v }));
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
      notes: notes.trim() || null,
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
            <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Wins, struggles, anything to remember" />
          </Card>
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

// Health data: bring in steps, weight and workouts from the phone's health app.
// Nothing is imported until the person taps Import.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { getRecentWorkouts, getWeighIns } from '../lib/api';
import { nice } from '../lib/dates';
import { HEALTH_DATE, HSteps, newWeights, newWorkouts, WorkoutDraft } from '../lib/health';
import { connectHealth, healthAvailable, installHealthConnect, openHealthSettings, readHealth } from '../lib/healthConnect';
import { Body, Button, C, Card, ErrorText, H2, Loading, Screen, Sub } from '../components/ui';


function Tick({ on, onPress, title, sub }: { on: boolean; onPress: () => void; title: string; sub?: string }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: on ? C.good : C.line, backgroundColor: on ? C.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {on ? <Text style={{ color: C.onPrimary, fontWeight: '800' }}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontWeight: '600' }}>{title}</Text>
        {sub ? <Text style={{ color: C.sub, fontSize: 13 }}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

export default function HealthScreen() {
  const { userId } = useAuth();
  const [status, setStatus] = useState<'checking' | 'yes' | 'install' | 'no'>('checking');
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [weights, setWeights] = useState<{ date: string; weight: number }[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutDraft[]>([]);
  const [steps, setSteps] = useState<HSteps[]>([]);
  const [pickW, setPickW] = useState<Set<string>>(new Set());
  const [pickX, setPickX] = useState<Set<string>>(new Set());

  useEffect(() => {
    healthAvailable().then(setStatus);
  }, []);

  async function load() {
    setBusy(true);
    setError('');
    setDone('');
    try {
      const ok = await connectHealth();
      setConnected(ok);
      if (!ok) {
        setError('Duo Fit was not allowed to read your health data. Tap Connect again and turn on Steps, Weight and Exercise.');
        return;
      }
      const [h, mine, wi] = await Promise.all([readHealth(14), getRecentWorkouts(userId!, 100), getWeighIns(userId!, 60)]);
      const nw = newWeights(h.weights, wi.map((w) => w.date));
      const nx = newWorkouts(h.sessions, mine.map((w) => w.notes));
      setWeights(nw);
      setWorkouts(nx);
      setSteps(h.steps);
      setPickW(new Set(nw.map((w) => w.date)));
      setPickX(new Set(nx.map((w) => w.tag)));
      // Steps are only shown and shared with the coach, so save them right away.
      if (h.steps.length) {
        const data = { kind: 'health', synced_at: new Date().toISOString(), steps: Object.fromEntries(h.steps.map((s) => [s.date, s.steps])) };
        const old = await supabase.from('plans').select('id').eq('user_id', userId!).eq('start_date', HEALTH_DATE).maybeSingle();
        if (old.error) throw old.error;
        const res = old.data
          ? await supabase.from('plans').update({ data }).eq('user_id', userId!).eq('start_date', HEALTH_DATE)
          : await supabase.from('plans').insert({ user_id: userId!, week_number: 0, start_date: HEALTH_DATE, end_date: HEALTH_DATE, title: 'Health data', data });
        if (res.error) throw res.error;
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function importPicked() {
    setBusy(true);
    setError('');
    try {
      const ws = weights.filter((w) => pickW.has(w.date)).map((w) => ({ user_id: userId!, date: w.date, weight: w.weight }));
      const xs = workouts
        .filter((w) => pickX.has(w.tag))
        .map((w) => ({ user_id: userId!, date: w.date, title: w.title, kind: w.kind, duration_min: w.duration_min, exercises: [], notes: `From your health app. ${w.tag}` }));
      if (ws.length) {
        const r = await supabase.from('weigh_ins').upsert(ws, { onConflict: 'user_id,date' });
        if (r.error) throw r.error;
      }
      if (xs.length) {
        const r = await supabase.from('workouts').insert(xs);
        if (r.error) throw r.error;
      }
      setWeights((o) => o.filter((w) => !pickW.has(w.date)));
      setWorkouts((o) => o.filter((w) => !pickX.has(w.tag)));
      setPickW(new Set());
      setPickX(new Set());
      setDone(`Added ${ws.length} weigh-in${ws.length === 1 ? '' : 's'} and ${xs.length} workout${xs.length === 1 ? '' : 's'}. Open a workout to add pain scores or notes for your coach.`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const toggle = (set: Set<string>, k: string, fn: (s: Set<string>) => void) => {
    const n = new Set(set);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    fn(n);
  };

  if (Platform.OS !== 'android') {
    return (
      <Screen edges={[]}>
        <Card>
          <H2>Apple Health</H2>
          <Body>
            Apple only lets apps from the App Store read Apple Health. Duo Fit on iPhone runs from the web for now, so it cannot read Apple Health yet.
          </Body>
          <Sub style={{ marginTop: 8 }}>
            When Duo Fit goes on the App Store, this screen will bring in your steps, weight and workouts. Until then, log your weight on Today and your workouts on Train.
          </Sub>
        </Card>
      </Screen>
    );
  }

  if (status === 'checking') return <Screen edges={[]}><Loading /></Screen>;

  return (
    <Screen edges={[]}>
      <Card>
        <H2>Health Connect</H2>
        <Body>
          Bring in steps, weight and workouts from Google Fit, Samsung Health, your watch and other apps. Duo Fit only reads. Nothing is added until you tap Import.
        </Body>
        {status === 'install' ? (
          <>
            <Sub style={{ marginTop: 8 }}>Your phone needs the Health Connect app first. It is free from Google.</Sub>
            <Button title="Get Health Connect" onPress={installHealthConnect} style={{ marginTop: 10 }} />
          </>
        ) : status === 'no' ? (
          <Sub style={{ marginTop: 8, color: C.bad }}>Health Connect is not available on this phone. It needs Android 9 or newer.</Sub>
        ) : (
          <>
            <Button title={connected ? 'Check again' : 'Connect and look for new data'} loading={busy} onPress={load} style={{ marginTop: 10 }} />
            {connected ? <Button small kind="ghost" title="Choose what Duo Fit can read" onPress={openHealthSettings} style={{ alignSelf: 'flex-start', marginTop: 4 }} /> : null}
          </>
        )}
        <ErrorText>{error}</ErrorText>
        {done ? <Sub style={{ marginTop: 8, color: C.good }}>{done}</Sub> : null}
      </Card>

      {connected ? (
        <>
          <Card>
            <H2>Steps</H2>
            {steps.length ? (
              steps.slice(0, 7).map((s) => (
                <View key={s.date} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
                  <Text style={{ color: C.text }}>{nice(s.date)}</Text>
                  <Text style={{ color: C.text, fontWeight: '700' }}>{s.steps.toLocaleString()}</Text>
                </View>
              ))
            ) : (
              <Sub>No steps in the last 2 weeks.</Sub>
            )}
            {steps.length ? <Sub style={{ marginTop: 6 }}>Your coach can see these.</Sub> : null}
          </Card>
          <Card>
            <H2>New weigh-ins</H2>
            {weights.length ? weights.map((w) => <Tick key={w.date} on={pickW.has(w.date)} onPress={() => toggle(pickW, w.date, setPickW)} title={`${w.weight} lb`} sub={nice(w.date)} />) : <Sub>Nothing new. Days you already logged are skipped.</Sub>}
          </Card>
          <Card>
            <H2>New workouts</H2>
            {workouts.length ? (
              workouts.map((w) => <Tick key={w.tag} on={pickX.has(w.tag)} onPress={() => toggle(pickX, w.tag, setPickX)} title={w.title} sub={`${nice(w.date)} · ${w.duration_min} min`} />)
            ) : (
              <Sub>Nothing new. Workouts you brought in before are skipped.</Sub>
            )}
          </Card>
          {pickW.size + pickX.size > 0 ? <Button title={`Import ${pickW.size + pickX.size} selected`} loading={busy} onPress={importPicked} /> : null}
        </>
      ) : null}
    </Screen>
  );
}

import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { confirm } from '../lib/confirm';
import { getPlanFor } from '../lib/api';
import { isValidISO, nice, today } from '../lib/dates';
import type { ExerciseRow, SetRow, Workout } from '../lib/types';
import { WORKOUT_KINDS } from '../lib/types';
import { Body, Button, C, Card, Chips, DateField, ErrorText, Field, H2, Loading, NumField, Row, Scale, Screen, Sub, cap, s as ui } from '../components/ui';
import { PainPills } from '../components/WorkoutBits';

type Kind = (typeof WORKOUT_KINDS)[number];

const blankSet = (): SetRow => ({ reps: '', weight: '', time: '' });

export default function WorkoutScreen() {
  const { userId, partner } = useAuth();
  const params = useLocalSearchParams<{ id?: string; date?: string; planDate?: string; planIdx?: string }>();
  const [loading, setLoading] = useState(!!params.id || !!params.planDate);
  const [owner, setOwner] = useState<string | null>(null);
  const [date, setDate] = useState(params.date || today());
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<Kind>('strength');
  const [duration, setDuration] = useState('');
  const [exercises, setExercises] = useState<ExerciseRow[]>([]);
  const [notes, setNotes] = useState('');
  const [knee, setKnee] = useState<number | null>(null);
  const [back, setBack] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        if (params.id) {
          const { data, error } = await supabase.from('workouts').select('*').eq('id', params.id).single();
          if (error) throw error;
          const w = data as Workout;
          setOwner(w.user_id);
          setDate(w.date);
          setTitle(w.title);
          setKind((WORKOUT_KINDS as readonly string[]).includes(w.kind) ? (w.kind as Kind) : 'other');
          setDuration(w.duration_min ? String(w.duration_min) : '');
          setExercises(w.exercises ?? []);
          setNotes(w.notes ?? '');
          setKnee(w.knee_pain);
          setBack(w.back_pain);
        } else if (params.planDate) {
          const plan = await getPlanFor(userId!, params.planDate);
          const day = plan?.data.days.find((d) => d.date === params.planDate);
          const ps = day?.sessions[Number(params.planIdx ?? 0)];
          if (ps) {
            setTitle(ps.title);
            const k = (ps.kind ?? '').toLowerCase();
            setKind((WORKOUT_KINDS as readonly string[]).includes(k) ? (k as Kind) : /run/.test(k) ? 'run' : /hyrox|sled|wall/.test(k) ? 'hyrox' : 'strength');
            if (ps.duration_min) setDuration(String(ps.duration_min));
            setExercises(
              ps.exercises.filter((e) => !e.warmup).map((e) => {
                const n = Math.min(Math.max(Number(e.sets) || 1, 1), 10);
                return {
                  name: e.name,
                  sets: Array.from({ length: n }, () => ({
                    reps: typeof e.reps === 'number' || /^\d+$/.test(String(e.reps ?? '')) ? String(e.reps) : '',
                    weight: typeof e.weight === 'number' ? String(e.weight) : '',
                    time: e.time ?? '',
                  })),
                };
              }),
            );
          }
        }
      } catch (e) {
        setError(errorText(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id, params.planDate, params.planIdx, userId]);

  const readOnly = !!owner && owner !== userId;

  function updateEx(i: number, patch: Partial<ExerciseRow>) {
    setExercises((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }
  function updateSet(i: number, k: number, patch: Partial<SetRow>) {
    setExercises((xs) => xs.map((x, j) => (j === i ? { ...x, sets: x.sets.map((st, m) => (m === k ? { ...st, ...patch } : st)) } : x)));
  }

  async function save() {
    if (!isValidISO(date)) return setError('Please fix the date.');
    setBusy(true);
    setError('');
    const row = {
      user_id: userId!,
      date,
      title: title.trim() || cap(kind),
      kind,
      duration_min: duration ? Number(duration) : null,
      exercises: exercises
        .filter((e) => e.name.trim())
        .map((e) => ({ name: e.name.trim(), sets: e.sets.filter((st) => st.reps || st.weight || st.time) })),
      notes: notes.trim() || null,
      knee_pain: knee,
      back_pain: back,
    };
    const res = params.id ? await supabase.from('workouts').update(row).eq('id', params.id) : await supabase.from('workouts').insert(row);
    setBusy(false);
    if (res.error) return setError(errorText(res.error));
    router.back();
  }

  async function remove() {
    if (!(await confirm('Delete this workout?', 'This cannot be undone.'))) return;
    const { error } = await supabase.from('workouts').delete().eq('id', params.id!);
    if (error) return setError(errorText(error));
    router.back();
  }

  if (loading) return <Screen edges={[]}><Loading /></Screen>;

  if (readOnly) {
    return (
      <Screen edges={[]}>
        <Stack.Screen options={{ title: `${partner?.display_name ?? 'Partner'}'s workout` }} />
        <Card>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <H2>{title}</H2>
              <Sub>
                {nice(date)} · {cap(kind)}
                {duration ? ` · ${duration} min` : ''}
              </Sub>
            </View>
            <PainPills w={{ knee_pain: knee, back_pain: back } as Workout} />
          </Row>
        </Card>
        {exercises.map((e, i) => (
          <Card key={i}>
            <Text style={{ fontWeight: '700', fontSize: 16, color: C.text }}>{e.name}</Text>
            {e.sets.map((st, k) => (
              <Sub key={k}>
                Set {k + 1}: {[st.reps && `${st.reps} reps`, st.weight && `${st.weight} lb`, st.time].filter(Boolean).join(', ')}
              </Sub>
            ))}
          </Card>
        ))}
        {notes ? (
          <Card>
            <H2>Notes</H2>
            <Body>{notes}</Body>
          </Card>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: params.id ? 'Edit workout' : 'Log a workout' }} />
      <Card>
        <DateField label="Day" value={date} onChange={setDate} />
        <Field label="Name" value={title} onChangeText={setTitle} placeholder="Lower body strength" />
        <Chips options={WORKOUT_KINDS} value={kind} onChange={setKind} labels={{ hyrox: 'HYROX' }} />
        <NumField label="How long (minutes)" value={duration} onChange={setDuration} />
      </Card>

      <H2>Exercises</H2>
      {exercises.map((e, i) => (
        <Card key={i}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Field value={e.name} onChangeText={(t) => updateEx(i, { name: t })} placeholder="Exercise name" style={{ flex: 1, marginBottom: 8 }} />
            <Button small kind="danger" title="Remove" onPress={() => setExercises((xs) => xs.filter((_, j) => j !== i))} />
          </Row>
          <Row style={{ marginBottom: 4 }}>
            <Text style={[ui.hint, { width: 40 }]}>Set</Text>
            <Text style={[ui.hint, { flex: 1 }]}>Reps</Text>
            <Text style={[ui.hint, { flex: 1 }]}>Weight (lb)</Text>
            <Text style={[ui.hint, { flex: 1 }]}>Time</Text>
            <View style={{ width: 28 }} />
          </Row>
          {e.sets.map((st, k) => (
            <Row key={k} style={{ marginBottom: 6 }}>
              <Text style={{ width: 40, fontWeight: '700', color: C.sub }}>{k + 1}</Text>
              <TextInput style={[ui.input, cell]} value={st.reps} onChangeText={(t) => updateSet(i, k, { reps: t })} inputMode="numeric" keyboardType="number-pad" placeholder="10" placeholderTextColor="#bbb" />
              <TextInput style={[ui.input, cell]} value={st.weight} onChangeText={(t) => updateSet(i, k, { weight: t.replace(/[^0-9.]/g, '') })} inputMode="decimal" keyboardType="decimal-pad" placeholder="95" placeholderTextColor="#bbb" />
              <TextInput style={[ui.input, cell]} value={st.time} onChangeText={(t) => updateSet(i, k, { time: t })} placeholder="1:30" placeholderTextColor="#bbb" />
              <Pressable accessibilityRole="button" accessibilityLabel="Remove set" onPress={() => updateEx(i, { sets: e.sets.filter((_, m) => m !== k) })} style={{ width: 28, alignItems: 'center' }}>
                <Text style={{ color: C.bad, fontSize: 18, fontWeight: '700' }}>x</Text>
              </Pressable>
            </Row>
          ))}
          <Button
            small
            kind="secondary"
            title="Add set"
            style={{ alignSelf: 'flex-start', marginTop: 4 }}
            onPress={() => updateEx(i, { sets: [...e.sets, e.sets.length ? { ...e.sets[e.sets.length - 1] } : blankSet()] })}
          />
        </Card>
      ))}
      <Button kind="secondary" title="Add exercise" onPress={() => setExercises((xs) => [...xs, { name: '', sets: [blankSet()] }])} style={{ marginBottom: 12 }} />

      <Card>
        <Scale label="Knee pain" value={knee} onChange={setKnee} lowText="0 = none" highText="10 = worst" />
        <Scale label="Back pain" value={back} onChange={setBack} lowText="0 = none" highText="10 = worst" />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="How did it feel?" />
      </Card>
      <ErrorText>{error}</ErrorText>
      <Button title={params.id ? 'Save changes' : 'Save workout'} onPress={save} loading={busy} />
      {params.id ? <Button kind="danger" title="Delete workout" onPress={remove} style={{ marginTop: 10 }} /> : null}
    </Screen>
  );
}

const cell = { flex: 1, paddingVertical: 8, paddingHorizontal: 8, textAlign: 'center' as const };

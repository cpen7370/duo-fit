import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { confirm } from '../lib/confirm';
import { getCoachNotes, getPlanFor, getRecentWorkouts } from '../lib/api';
import { buildHistory, Past, pastText, restSeconds } from '../lib/history';
import { Rest, RestTimer } from '../components/RestTimer';
import { Cheer, cheerFor, loadCheers, setCheer } from '../lib/cheers';
import { CheerBar, CheerNote } from '../components/Cheers';
import { clearDraft, loadDraft, saveDraft } from '../lib/draft';
import { isValidISO, nice, today } from '../lib/dates';
import { findMove } from '../lib/moves/library';
import { blankSet, cleanForSave, deviations, guessMode, prefillFromPlan, setText } from '../lib/workoutLog';
import type { CoachNote, ExerciseMode, ExerciseRow, ExerciseStatus, SetRow, Workout } from '../lib/types';
import { WORKOUT_KINDS } from '../lib/types';
import { Body, Button, C, Card, Chips, DateField, ErrorText, Field, H2, Loading, NumField, Pill, Row, Scale, Screen, Sub, cap, s as ui } from '../components/ui';
import { PainPills } from '../components/WorkoutBits';
import { MoveThumb } from '../components/MoveAnimation';
import { CoachNotesCard } from '../components/CoachNotes';

type Kind = (typeof WORKOUT_KINDS)[number];

type Form = {
  date: string;
  title: string;
  kind: Kind;
  duration: string;
  exercises: ExerciseRow[];
  notes: string;
  knee: number | null;
  back: number | null;
};

const STATUS: readonly ExerciseStatus[] = ['done', 'changed', 'skipped'];
const STATUS_LABEL: Record<ExerciseStatus, string> = { done: 'Done', changed: 'Did something else', skipped: 'Skipped' };
const MODES: readonly ('weights' | 'cardio')[] = ['weights', 'cardio'];
const MODE_LABEL = { weights: 'Reps and weight', cardio: 'Time and distance' };

function kindFrom(k?: string): Kind {
  const x = (k ?? '').toLowerCase();
  if ((WORKOUT_KINDS as readonly string[]).includes(x)) return x as Kind;
  return /run/.test(x) ? 'run' : /hyrox|sled|wall/.test(x) ? 'hyrox' : 'strength';
}

export default function WorkoutScreen() {
  const { userId, partner } = useAuth();
  const params = useLocalSearchParams<{ id?: string; date?: string; planDate?: string; planIdx?: string }>();
  const draftKey = params.id ? `w:${params.id}` : params.planDate ? `p:${params.planDate}:${params.planIdx ?? '0'}` : `n:${params.date || today()}`;

  const [loading, setLoading] = useState(true);
  const [owner, setOwner] = useState<string | null>(null);
  const [form, setForm] = useState<Form>({ date: params.date || today(), title: '', kind: 'strength', duration: '', exercises: [], notes: '', knee: null, back: null });
  const [restored, setRestored] = useState(false);
  const [coach, setCoach] = useState<CoachNote[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [rest, setRest] = useState<Rest>(null);
  const [cheers, setCheers] = useState<Cheer[]>([]);
  const [cheerText, setCheerText] = useState('');
  const [cheerMsg, setCheerMsg] = useState('');
  const [history, setHistory] = useState<{ fn: (n: string) => Past | undefined }>({ fn: () => undefined });

  useEffect(() => {
    if (!userId) return;
    getRecentWorkouts(userId, 80)
      .then((ws) => setHistory({ fn: buildHistory(ws, params.id) }))
      .catch(() => {});
  }, [userId, params.id]);
  const initial = useRef<string>('');
  const ready = useRef(false);

  useEffect(() => {
    ready.current = false;
    (async () => {
      try {
        let base: Form = { date: params.date || today(), title: '', kind: 'strength', duration: '', exercises: [], notes: '', knee: null, back: null };
        let who: string | null = null;
        if (params.id) {
          const { data, error } = await supabase.from('workouts').select('*').eq('id', params.id).single();
          if (error) throw error;
          const w = data as Workout;
          who = w.user_id;
          base = {
            date: w.date,
            title: w.title,
            kind: kindFrom(w.kind),
            duration: w.duration_min ? String(w.duration_min) : '',
            exercises: (w.exercises ?? []).map((e) => ({ ...e, mode: e.mode ?? guessMode(e.name) })),
            notes: w.notes ?? '',
            knee: w.knee_pain,
            back: w.back_pain,
          };
          getCoachNotes(w.user_id)
            .then((ns) => setCoach(ns.filter((n) => n.ref === w.id)))
            .catch(() => {});
        } else if (params.planDate) {
          const plan = await getPlanFor(userId!, params.planDate);
          const day = plan?.data.days.find((d) => d.date === params.planDate);
          const ps = day?.sessions[Number(params.planIdx ?? 0)];
          if (ps) {
            base = { ...base, title: ps.title, kind: kindFrom(ps.kind), duration: ps.duration_min ? String(ps.duration_min) : '', exercises: prefillFromPlan(ps) };
          }
        }
        setOwner(who);
        initial.current = JSON.stringify(base);
        const mine = !who || who === userId;
        const draft = mine && reloadKey === 0 ? await loadDraft<Form>(userId!, draftKey) : null;
        if (draft) {
          setForm(draft);
          setRestored(true);
        } else {
          setForm(base);
          setRestored(false);
        }
      } catch (e) {
        setError(errorText(e));
      } finally {
        setLoading(false);
        ready.current = true;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, params.planDate, params.planIdx, userId, reloadKey]);

  const readOnly = !!owner && owner !== userId;

  // Cheers: on a partner's workout, the ones I gave; on mine, the ones my partner gave.
  useEffect(() => {
    if (!params.id || !userId || loading) return;
    const from = readOnly ? userId : partner?.id;
    if (!from) return;
    loadCheers(from)
      .then((c) => {
        setCheers(c);
        if (readOnly) setCheerText(cheerFor(c, params.id!)?.text ?? '');
      })
      .catch(() => {});
  }, [params.id, userId, partner?.id, readOnly, loading]);

  // Keep a copy on the phone after every change, so nothing is lost if the app closes.
  useEffect(() => {
    if (!ready.current || readOnly || !userId) return;
    const json = JSON.stringify(form);
    if (json === initial.current) return;
    const t = setTimeout(() => {
      const p: Record<string, string> = {};
      if (params.id) p.id = params.id;
      if (params.planDate) {
        p.planDate = params.planDate;
        p.planIdx = params.planIdx ?? '0';
      }
      p.date = form.date;
      saveDraft(userId, { key: draftKey, title: form.title || 'Workout', date: form.date, params: p }, form).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [form, readOnly, userId, draftKey, params.id, params.planDate, params.planIdx]);

  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  function updateEx(i: number, patch: Partial<ExerciseRow>) {
    setForm((f) => ({ ...f, exercises: f.exercises.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  }
  function updateSet(i: number, k: number, patch: Partial<SetRow>) {
    setForm((f) => ({ ...f, exercises: f.exercises.map((x, j) => (j === i ? { ...x, sets: x.sets.map((st, m) => (m === k ? { ...st, ...patch } : st)) } : x)) }));
  }

  async function startOver() {
    if (!(await confirm('Start over?', 'This clears what you typed and goes back to the plan.'))) return;
    await clearDraft(userId!, draftKey);
    setLoading(true);
    setReloadKey((k) => k + 1);
  }

  async function save() {
    if (!isValidISO(form.date)) return setError('Please fix the date.');
    setBusy(true);
    setError('');
    const row = {
      user_id: userId!,
      date: form.date,
      title: form.title.trim() || cap(form.kind),
      kind: form.kind,
      duration_min: form.duration ? Number(form.duration) : null,
      exercises: cleanForSave(form.exercises),
      notes: form.notes.trim() || null,
      knee_pain: form.knee,
      back_pain: form.back,
    };
    const res = params.id ? await supabase.from('workouts').update(row).eq('id', params.id) : await supabase.from('workouts').insert(row);
    setBusy(false);
    if (res.error) return setError(errorText(res.error));
    await clearDraft(userId!, draftKey);
    router.back();
  }

  async function remove() {
    if (!(await confirm('Delete this workout?', 'This cannot be undone.'))) return;
    const { error } = await supabase.from('workouts').delete().eq('id', params.id!);
    if (error) return setError(errorText(error));
    await clearDraft(userId!, draftKey);
    router.back();
  }

  if (loading) return <Screen edges={[]}><Loading /></Screen>;

  const devs = deviations(form.exercises);

  if (readOnly) {
    return (
      <Screen edges={[]}>
        <Stack.Screen options={{ title: `${partner?.display_name ?? 'Partner'}'s workout` }} />
        <Card>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <H2>{form.title}</H2>
              <Sub>
                {nice(form.date)} · {cap(form.kind)}
                {form.duration ? ` · ${form.duration} min` : ''}
              </Sub>
            </View>
            <PainPills w={{ knee_pain: form.knee, back_pain: form.back } as Workout} />
          </Row>
        </Card>
        <Card tint={C.partnerSoft}>
          <H2>Cheer {partner?.display_name ?? 'your partner'} on</H2>
          <CheerBar myId={userId!} workoutId={params.id!} name={partner?.display_name ?? 'your partner'} mine={cheerFor(cheers, params.id!)} onChange={setCheers} />
          {cheerFor(cheers, params.id!) ? (
            <>
              <Field label="Add a few words (optional)" value={cheerText} onChangeText={(t) => { setCheerText(t); setCheerMsg(''); }} placeholder="So proud of you!" style={{ marginTop: 10, marginBottom: 6 }} />
              <Button
                small
                kind="partner"
                title="Send note"
                disabled={(cheerFor(cheers, params.id!)?.text ?? '') === cheerText.trim()}
                onPress={async () => {
                  try {
                    setCheers(await setCheer(userId!, params.id!, cheerFor(cheers, params.id!)!.emoji, cheerText));
                    setCheerMsg('Sent!');
                  } catch (x) {
                    setCheerMsg(errorText(x));
                  }
                }}
                style={{ alignSelf: 'flex-start' }}
              />
              {cheerMsg ? <Sub style={{ marginTop: 4 }}>{cheerMsg}</Sub> : null}
            </>
          ) : null}
        </Card>
        <ChangesCard devs={devs} />
        {form.exercises.map((e, i) => (
          <Card key={i}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '700', fontSize: 16, color: C.text, flex: 1 }}>{e.name}</Text>
              {e.status && e.status !== 'done' ? <Pill text={STATUS_LABEL[e.status]} color={C.warn} bg={C.bg} /> : null}
            </Row>
            {e.sets.map((st, k) => (
              <Sub key={k}>
                {e.mode === 'cardio' ? 'Round' : 'Set'} {k + 1}: {setText(st, e.mode)}
              </Sub>
            ))}
            {e.comment ? <Body style={{ marginTop: 4 }}>{e.comment}</Body> : null}
          </Card>
        ))}
        {form.notes ? (
          <Card>
            <H2>Notes</H2>
            <Body>{form.notes}</Body>
          </Card>
        ) : null}
        <CoachNotesCard notes={coach} />
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1 }}>
    <Screen edges={[]}>
      <Stack.Screen options={{ title: params.id ? 'Edit workout' : 'Log a workout' }} />
      {restored ? (
        <Card tint={C.accentSoft}>
          <Sub>We kept what you typed last time. Pick up where you left off.</Sub>
          <Button small kind="ghost" title="Start over" onPress={startOver} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
        </Card>
      ) : null}
      <CoachNotesCard notes={coach} title="Coach feedback" />
      {params.id ? <CheerNote cheer={cheerFor(cheers, params.id)} name={partner?.display_name ?? 'Your partner'} /> : null}
      <Card>
        <DateField label="Day" value={form.date} onChange={set('date')} />
        <Field label="Name" value={form.title} onChangeText={set('title')} placeholder="Lower body strength" />
        <Chips options={WORKOUT_KINDS} value={form.kind} onChange={set('kind')} labels={{ hyrox: 'HYROX' }} />
        <NumField label="How long (minutes)" value={form.duration} onChange={set('duration')} />
        <Sub>Everything you type is kept on this phone until you save, even if you leave the app.</Sub>
      </Card>

      <H2>Exercises</H2>
      {form.exercises.map((e, i) => (
        <ExerciseCard
          key={i}
          e={e}
          showGroup={!!e.group && e.group !== form.exercises[i - 1]?.group}
          onChange={(p) => updateEx(i, p)}
          onSet={(k, p) => {
            updateSet(i, k, p);
            if (p.done) setRest({ endAt: Date.now() + restSeconds(e) * 1000, total: restSeconds(e), label: e.name || 'this set' });
          }}
          past={e.name ? history.fn(e.name) : undefined}
          onRemove={() => setForm((f) => ({ ...f, exercises: f.exercises.filter((_, j) => j !== i) }))}
        />
      ))}
      <Button
        kind="secondary"
        title="Add exercise"
        onPress={() => setForm((f) => ({ ...f, exercises: [...f.exercises, { name: '', sets: [blankSet()], mode: 'weights', status: 'done' }] }))}
        style={{ marginBottom: 12 }}
      />

      <ChangesCard devs={devs} />

      <Card>
        <Scale label="Knee pain" value={form.knee} onChange={set('knee')} lowText="0 = none" highText="10 = worst" />
        <Scale label="Back pain" value={form.back} onChange={set('back')} lowText="0 = none" highText="10 = worst" />
        <Field label="Notes for your coach" value={form.notes} onChangeText={set('notes')} multiline placeholder="How did it feel? Anything you changed and why?" />
      </Card>
      <ErrorText>{error}</ErrorText>
      <Button title={params.id ? 'Save changes' : 'Save workout'} onPress={save} loading={busy} />
      {params.id ? <Button kind="danger" title="Delete workout" onPress={remove} style={{ marginTop: 10 }} /> : null}
      {rest ? <View style={{ height: 110 }} /> : null}
    </Screen>
    <RestTimer rest={rest} onChange={setRest} />
    </View>
  );
}

function ChangesCard({ devs }: { devs: ReturnType<typeof deviations> }) {
  if (!devs.length) return null;
  return (
    <Card>
      <H2>Changes from the plan</H2>
      {devs.map((d, i) => (
        <Text key={i} style={{ color: C.text, marginTop: 4 }}>
          • {d.text}
        </Text>
      ))}
      <Sub style={{ marginTop: 6 }}>Your coach reviews these.</Sub>
    </Card>
  );
}

/** Name to show a demo for: what was typed, or else the planned exercise. */
function demoFor(e: ExerciseRow): string | undefined {
  if (findMove(e.name)) return e.name;
  if (e.planned_name && findMove(e.planned_name)) return e.planned_name;
  return undefined;
}

function ExerciseCard({
  e,
  showGroup,
  onChange,
  onSet,
  onRemove,
  past,
}: {
  e: ExerciseRow;
  past?: Past;
  showGroup: boolean;
  onChange: (p: Partial<ExerciseRow>) => void;
  onSet: (k: number, p: Partial<SetRow>) => void;
  onRemove: () => void;
}) {
  const [showComment, setShowComment] = useState(!!e.comment);
  const status = e.status ?? 'done';
  const mode: ExerciseMode = e.mode ?? 'weights';
  const swapped = !!e.planned_name && e.name.trim() !== e.planned_name;
  const needsComment = status !== 'done' || swapped;
  const top = Math.max(0, ...e.sets.map((st) => parseFloat(st.weight ?? '') || 0));
  const pr = past && past.best > 0 && top > past.best ? top : 0;
  const placeholder =
    status === 'skipped' ? 'Why did you skip it?' : status === 'changed' || swapped ? 'What did you do instead, and why?' : 'Anything to tell your coach';

  return (
    <>
      {showGroup ? <Text style={{ color: C.primary, fontWeight: '700', marginBottom: 6, marginTop: 4 }}>{e.group}</Text> : null}
      <Card style={status === 'skipped' ? { opacity: 0.75 } : undefined}>
        <Row style={{ alignItems: 'flex-start' }}>
          <Field value={e.name} onChangeText={(t) => onChange({ name: t })} placeholder="Exercise name" style={{ flex: 1, marginBottom: 6 }} />
          {!e.planned_name ? <Button small kind="danger" title="Remove" onPress={onRemove} /> : null}
        </Row>
        {swapped ? (
          <Row style={{ marginBottom: 6, alignItems: 'center' }}>
            <Sub style={{ flex: 1, color: C.warn }}>Swapped from {e.planned_name}</Sub>
            <Button small kind="ghost" title="Undo swap" onPress={() => onChange({ name: e.planned_name })} />
          </Row>
        ) : null}
        {e.planned ? <Sub style={{ marginBottom: 4 }}>Plan: {e.planned}</Sub> : null}
        {e.plan_notes ? <Sub style={{ marginBottom: 8 }}>{e.plan_notes}</Sub> : null}
        {demoFor(e) ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/exercise', params: { name: demoFor(e) } })}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8, opacity: pressed ? 0.6 : 1 })}
          >
            <MoveThumb anim={findMove(demoFor(e))!.anim} size={44} />
            <Text style={{ color: C.primary, fontWeight: '700' }}>▶ How to do it</Text>
          </Pressable>
        ) : null}
        {past && status !== 'skipped' && mode !== 'check' ? (
          <View style={{ backgroundColor: C.partnerSoft, borderRadius: 10, padding: 10, marginBottom: 8 }}>
            <Text style={{ color: C.text, fontSize: 14 }}>
              <Text style={{ fontWeight: '700' }}>Last time ({nice(past.date)}): </Text>
              {pastText(past.sets) || 'logged'}
            </Text>
            {pr ? <Text style={{ color: C.good, fontWeight: '800', marginTop: 4 }}>New best! {pr} lb (was {past.best} lb)</Text> : null}
            {!e.sets.some((st) => st.reps || st.weight || st.time || st.distance) && past.sets.length ? (
              <Button
                small
                kind="ghost"
                title="Use last time's numbers"
                onPress={() => onChange({ sets: past.sets.map((x) => ({ ...x, done: false })) })}
                style={{ alignSelf: 'flex-start', marginTop: 2, paddingHorizontal: 0 }}
              />
            ) : null}
          </View>
        ) : null}

        <Chips
          options={STATUS}
          value={status}
          onChange={(v) => {
            onChange({ status: v });
            if (v !== 'done') setShowComment(true);
          }}
          labels={STATUS_LABEL}
        />

        {status !== 'skipped' && mode !== 'check' ? (
          <>
            <Chips options={MODES} value={mode === 'cardio' ? 'cardio' : 'weights'} onChange={(v) => onChange({ mode: v })} labels={MODE_LABEL} color={C.partner} />
            <SetTable e={e} mode={mode} onSet={onSet} onChange={onChange} past={past} />
          </>
        ) : null}

        {showComment || needsComment ? (
          <Field
            label={needsComment ? 'Comment for your coach' : 'Comment'}
            value={e.comment ?? ''}
            onChangeText={(t) => onChange({ comment: t })}
            multiline
            placeholder={placeholder}
            style={{ marginTop: 8, marginBottom: 0 }}
          />
        ) : (
          <Button small kind="ghost" title="Add a comment" onPress={() => setShowComment(true)} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
        )}
      </Card>
    </>
  );
}

function SetTable({ e, mode, onSet, onChange, past }: { e: ExerciseRow; mode: ExerciseMode; onSet: (k: number, p: Partial<SetRow>) => void; onChange: (p: Partial<ExerciseRow>) => void; past?: Past }) {
  const cardio = mode === 'cardio';
  const cols: { key: keyof SetRow; label: string; ph: string; numeric?: boolean }[] = cardio
    ? [
        { key: 'time', label: 'Time', ph: '20 min' },
        { key: 'distance', label: 'Distance', ph: '1 mile' },
        { key: 'pace', label: 'Pace', ph: '12:30/mi' },
      ]
    : [
        { key: 'reps', label: 'Reps', ph: '10', numeric: true },
        { key: 'weight', label: 'Weight (lb)', ph: '95', numeric: true },
      ];
  return (
    <>
      <Row style={{ marginBottom: 4 }}>
        <Text style={[ui.hint, { width: 44 }]}>{cardio ? 'Round' : 'Set'}</Text>
        {cols.map((c) => (
          <Text key={c.key} style={[ui.hint, { flex: 1 }]}>
            {c.label}
          </Text>
        ))}
        <Text style={[ui.hint, { width: 44, textAlign: 'center' }]}>Done</Text>
        <View style={{ width: 28 }} />
      </Row>
      {e.sets.map((st, k) => (
        <Row key={k} style={{ marginBottom: 6 }}>
          <Text style={{ width: 44, fontWeight: '700', color: C.sub }}>{k + 1}</Text>
          {cols.map((c) => (
            <TextInput
              key={c.key}
              style={[ui.input, cell]}
              value={(st[c.key] as string | undefined) ?? ''}
              onChangeText={(t) => onSet(k, { [c.key]: c.key === 'weight' ? t.replace(/[^0-9.]/g, '') : t })}
              inputMode={c.key === 'weight' ? 'decimal' : c.numeric ? 'numeric' : 'text'}
              keyboardType={c.key === 'weight' ? 'decimal-pad' : c.numeric ? 'number-pad' : 'default'}
              placeholder={past?.sets[k]?.[c.key] ? String(past.sets[k][c.key]) : c.ph}
              placeholderTextColor={C.dark ? '#6E6680' : '#A8A1B3'}
            />
          ))}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: !!st.done }}
            accessibilityLabel={`Set ${k + 1} done`}
            onPress={() => {
              const fill: Partial<SetRow> = {};
              // Ticking an empty set uses the numbers shown in gray (last time's).
              if (!st.done) cols.forEach((c) => { const v = past?.sets[k]?.[c.key]; if (!st[c.key] && typeof v === 'string' && v) (fill as Record<string, string>)[c.key] = v; });
              onSet(k, { ...fill, done: !st.done });
            }}
            style={({ pressed }) => ({ width: 40, height: 40, marginHorizontal: 2, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: st.done ? C.good : C.field, borderWidth: 1, borderColor: st.done ? C.good : C.line, opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ color: st.done ? C.onPrimary : C.sub, fontSize: 18, fontWeight: '800' }}>✓</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Remove set" onPress={() => onChange({ sets: e.sets.filter((_, m) => m !== k) })} style={{ width: 28, alignItems: 'center' }}>
            <Text style={{ color: C.bad, fontSize: 18, fontWeight: '700' }}>x</Text>
          </Pressable>
        </Row>
      ))}
      <Button
        small
        kind="secondary"
        title={cardio ? 'Add round' : 'Add set'}
        style={{ alignSelf: 'flex-start', marginTop: 4 }}
        onPress={() => onChange({ sets: [...e.sets, e.sets.length ? { ...e.sets[e.sets.length - 1], done: false } : blankSet()] })}
      />
    </>
  );
}

const cell = { flex: 1, minWidth: 0, width: 0, paddingVertical: 8, paddingHorizontal: 4, textAlign: 'center' as const, fontSize: 15 };

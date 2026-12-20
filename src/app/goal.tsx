import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { confirm } from '../lib/confirm';
import { isValidISO, nice, today } from '../lib/dates';
import type { Goal } from '../lib/types';
import { Button, Card, Chips, ErrorText, Field, Loading, Screen, Sub } from '../components/ui';

export default function GoalScreen() {
  const { userId } = useAuth();
  const params = useLocalSearchParams<{ id?: string; kind?: string }>();
  const [loading, setLoading] = useState(!!params.id);
  const [kind, setKind] = useState<'goal' | 'milestone'>(params.kind === 'milestone' ? 'milestone' : 'goal');
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [notes, setNotes] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params.id) return;
    supabase.from('goals').select('*').eq('id', params.id).single().then(({ data }) => {
      const g = data as Goal | null;
      if (g) {
        setKind(g.kind);
        setTitle(g.title);
        setTarget(g.target_date ?? '');
        setNotes(g.notes ?? '');
        setDone(g.done);
      }
      setLoading(false);
    });
  }, [params.id]);

  async function save() {
    if (!title.trim()) return setError('Give it a name.');
    if (target && !isValidISO(target)) return setError('Target date should look like 2027-04-04, or leave it empty.');
    setBusy(true);
    const row = { user_id: userId!, kind, title: title.trim(), target_date: target || null, notes: notes.trim() || null, done, done_date: done ? today() : null };
    const res = params.id ? await supabase.from('goals').update(row).eq('id', params.id) : await supabase.from('goals').insert(row);
    setBusy(false);
    if (res.error) return setError(errorText(res.error));
    router.back();
  }

  async function remove() {
    if (!(await confirm('Delete this?', 'This cannot be undone.'))) return;
    await supabase.from('goals').delete().eq('id', params.id!);
    router.back();
  }

  if (loading) return <Screen edges={[]}><Loading /></Screen>;
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: params.id ? 'Edit' : kind === 'goal' ? 'New goal' : 'New milestone' }} />
      <Card>
        <Chips options={['goal', 'milestone'] as const} value={kind} onChange={setKind} />
        <Field label="What is it?" value={title} onChangeText={setTitle} placeholder={kind === 'goal' ? 'Finish HYROX doubles under 1:20' : 'First 100 m sled push with no stops'} />
        <Field label="Target date (optional)" value={target} onChangeText={setTarget} placeholder="YYYY-MM-DD" autoCapitalize="none" />
        {target && isValidISO(target) ? <Sub style={{ marginTop: -6, marginBottom: 10 }}>{nice(target)}</Sub> : null}
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
        <Chips options={['open', 'done'] as const} value={done ? 'done' : 'open'} onChange={(v) => setDone(v === 'done')} labels={{ open: 'Still working on it', done: 'Done!' }} />
        <ErrorText>{error}</ErrorText>
        <Button title="Save" onPress={save} loading={busy} />
        {params.id ? <Button kind="danger" title="Delete" onPress={remove} style={{ marginTop: 10 }} /> : null}
      </Card>
    </Screen>
  );
}

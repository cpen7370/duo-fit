import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { confirm } from '../lib/confirm';
import { isValidISO, today } from '../lib/dates';
import type { CalSession } from '../lib/types';
import { Button, Card, DateField, ErrorText, Field, Loading, Screen } from '../components/ui';

export default function SessionScreen() {
  const { team } = useAuth();
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const [loading, setLoading] = useState(!!params.id);
  const [date, setDate] = useState(params.date || today());
  const [time, setTime] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params.id) return;
    supabase.from('sessions').select('*').eq('id', params.id).single().then(({ data, error }) => {
      if (error) setError(errorText(error));
      const s = data as CalSession | null;
      if (s) {
        setDate(s.date);
        setTime(s.start_time ?? '');
        setTitle(s.title);
        setLocation(s.location ?? '');
        setNotes(s.notes ?? '');
      }
      setLoading(false);
    });
  }, [params.id]);

  async function save() {
    if (!isValidISO(date)) return setError('Please fix the date.');
    if (!title.trim()) return setError('Give the session a name.');
    setBusy(true);
    const row = { team_id: team!.id, date, start_time: time.trim() || null, title: title.trim(), location: location.trim() || null, notes: notes.trim() || null };
    const res = params.id ? await supabase.from('sessions').update(row).eq('id', params.id) : await supabase.from('sessions').insert(row);
    setBusy(false);
    if (res.error) return setError(errorText(res.error));
    router.back();
  }

  async function remove() {
    if (!(await confirm('Remove this session?', 'It will be removed for both of you.', 'Remove'))) return;
    const { error } = await supabase.from('sessions').delete().eq('id', params.id!);
    if (error) return setError(errorText(error));
    router.back();
  }

  if (loading) return <Screen edges={[]}><Loading /></Screen>;
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: params.id ? 'Edit session' : 'New partner session' }} />
      <Card>
        <Field label="What are you doing?" value={title} onChangeText={setTitle} placeholder="HYROX sim, sleds and wall balls" />
        <DateField label="Day" value={date} onChange={setDate} />
        <Field label="Time (optional)" value={time} onChangeText={setTime} placeholder="6:00 AM" />
        <Field label="Where (optional)" value={location} onChangeText={setLocation} placeholder="The gym" />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
        <ErrorText>{error}</ErrorText>
        <Button title={params.id ? 'Save changes' : 'Add to calendar'} onPress={save} loading={busy} />
        {params.id ? <Button kind="danger" title="Remove session" onPress={remove} style={{ marginTop: 10 }} /> : null}
      </Card>
    </Screen>
  );
}

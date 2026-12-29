import { isInboxRow } from '../lib/inbox';
import { coachOnly } from '../components/CoachOnly';
import React, { useState } from 'react';
import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File as FSFile } from 'expo-file-system';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/useData';
import { supabase, errorText } from '../lib/supabase';
import { confirm } from '../lib/confirm';
import { parsePlan, Plan, PlanError } from '../lib/plan';
import { nice, rangeLabel, today } from '../lib/dates';
import type { PlanRow } from '../lib/types';
import { Body, Button, C, Card, ErrorText, Field, H2, ListItem, Pill, Row, Screen, Sub } from '../components/ui';
import { PlanDayCard, PlanGuidance } from '../components/PlanDayCard';

function Plans() {
  const { userId } = useAuth();
  const [preview, setPreview] = useState<Plan | null>(null);
  const [paste, setPaste] = useState('');
  const [showPaste, setShowPaste] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const { data: plans, reload } = useData<PlanRow[]>(
    async () => {
      const { data, error } = await supabase.from('plans').select('*').eq('user_id', userId!).order('start_date', { ascending: false });
      if (error) throw error;
      return (data as PlanRow[]).filter((r) => !isInboxRow(r));
    },
    [userId],
    [],
  );

  function load(text: string, filename?: string) {
    setError('');
    setMsg('');
    try {
      setPreview(parsePlan(text, filename));
    } catch (e) {
      setPreview(null);
      setError(e instanceof PlanError ? e.message : errorText(e));
    }
  }

  async function pickFile() {
    setError('');
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'text/json', '*/*'], copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.length) return;
      const a = res.assets[0];
      let text: string;
      if (Platform.OS === 'web' && a.file) text = await a.file.text();
      else text = await new FSFile(a.uri).text();
      load(text, a.name);
    } catch (e) {
      setError(`Could not read that file. ${errorText(e)}`);
    }
  }

  async function save() {
    if (!preview) return;
    const clash = plans.find((p) => p.start_date === preview.start_date);
    if (clash && !(await confirm('Replace this week?', `You already have a plan for the week of ${nice(preview.start_date)}. Replace it?`, 'Replace'))) return;
    setBusy(true);
    const { error } = await supabase.from('plans').upsert(
      { user_id: userId!, week_number: preview.week, start_date: preview.start_date, end_date: preview.end_date, title: preview.title, data: preview },
      { onConflict: 'user_id,start_date' },
    );
    setBusy(false);
    if (error) return setError(errorText(error));
    setMsg(`${preview.title} saved. It shows on Today and Train.`);
    setPreview(null);
    setPaste('');
    setShowPaste(false);
    reload();
  }

  async function remove(p: PlanRow) {
    if (!(await confirm('Delete this plan?', `${p.title ?? 'This week'} will be removed. Your logged workouts stay.`))) return;
    await supabase.from('plans').delete().eq('id', p.id);
    reload();
  }

  const t = today();

  return (
    <Screen edges={[]}>
      <Card>
        <H2>Import a week</H2>
        <Body style={{ marginBottom: 12 }}>Pick a plan file like week-01.json. You will see a preview before anything is saved.</Body>
        <Row>
          <Button title="Choose plan file" onPress={pickFile} style={{ flex: 1 }} />
          <Button kind="secondary" title={showPaste ? 'Hide' : 'Paste text'} onPress={() => setShowPaste(!showPaste)} />
        </Row>
        {showPaste ? (
          <>
            <Field label="Paste the plan JSON" value={paste} onChangeText={setPaste} multiline style={{ marginTop: 12 }} autoCapitalize="none" autoCorrect={false} />
            <Button kind="secondary" title="Check it" onPress={() => load(paste)} />
          </>
        ) : null}
        <ErrorText>{error}</ErrorText>
        {msg ? <Sub style={{ color: C.good, marginTop: 8 }}>{msg}</Sub> : null}
      </Card>

      {preview ? (
        <Card tint={C.primarySoft}>
          <H2>Preview: {preview.title}</H2>
          <Sub>{rangeLabel(preview.start_date, preview.end_date)}</Sub>
          <Sub>
            {preview.days.length} days · {preview.days.reduce((n, d) => n + d.sessions.length, 0)} sessions
          </Sub>
          {preview.targets ? (
            <Sub>
              Daily targets: {[preview.targets.calories && `${preview.targets.calories} kcal`, preview.targets.protein && `P ${preview.targets.protein} g`, preview.targets.carbs && `C ${preview.targets.carbs} g`, preview.targets.fat && `F ${preview.targets.fat} g`].filter(Boolean).join(', ')}
            </Sub>
          ) : null}
          {preview.notes ? <Body style={{ marginTop: 6 }}>{preview.notes}</Body> : null}
          <Row style={{ marginTop: 12 }}>
            <Button title="Save this week" onPress={save} loading={busy} style={{ flex: 1 }} />
            <Button kind="ghost" title="Cancel" onPress={() => setPreview(null)} />
          </Row>
          {preview.days.map((d) => (
            <PlanDayCard key={d.date} day={d} canLog={false} title={nice(d.date)} />
          ))}
          <PlanGuidance guidance={preview.guidance} />
        </Card>
      ) : null}

      <H2>My plans</H2>
      {plans.length === 0 ? <Sub>No plans yet.</Sub> : null}
      {plans.map((p) => (
        <Card key={p.id}>
          <ListItem
            title={p.title ?? `Week ${p.week_number ?? ''}`}
            subtitle={rangeLabel(p.start_date, p.end_date)}
            right={t >= p.start_date && t <= p.end_date ? <Pill text="This week" /> : null}
            onPress={() => setOpen(open === p.id ? null : p.id)}
          />
          {open === p.id ? (
            <>
              {p.data.days.map((d) => (
                <PlanDayCard key={d.date} day={d} canLog title={nice(d.date)} />
              ))}
              <PlanGuidance guidance={p.data.guidance} />
              <Button kind="danger" small title="Delete plan" onPress={() => remove(p)} style={{ alignSelf: 'flex-start' }} />
            </>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}

export default coachOnly(Plans);

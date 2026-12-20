import React from 'react';
import { router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/useData';
import { getGoals } from '../lib/api';
import { supabase } from '../lib/supabase';
import { nice, niceYear, today } from '../lib/dates';
import type { Goal } from '../lib/types';
import { Button, C, Card, Empty, ErrorText, H2, ListItem, Row, Screen, Sub } from '../components/ui';

export default function Goals() {
  const { userId } = useAuth();
  const { data, error, reload, setData } = useData<Goal[]>(() => getGoals(userId!), [userId], []);

  async function toggle(g: Goal) {
    const done = !g.done;
    setData((xs) => xs.map((x) => (x.id === g.id ? { ...x, done, done_date: done ? today() : null } : x)));
    await supabase.from('goals').update({ done, done_date: done ? today() : null }).eq('id', g.id);
    reload();
  }

  const section = (title: string, list: Goal[], color: string) => (
    <Card>
      <H2>{title}</H2>
      {list.length === 0 ? <Empty>Nothing here yet.</Empty> : null}
      {list.map((g) => (
        <ListItem
          key={g.id}
          color={g.done ? C.good : color}
          title={g.title}
          subtitle={[g.target_date ? `by ${niceYear(g.target_date)}` : '', g.done && g.done_date ? `done ${nice(g.done_date)}` : '', g.notes ?? ''].filter(Boolean).join(' · ')}
          right={<Button small kind={g.done ? 'secondary' : 'primary'} title={g.done ? 'Undo' : 'Done'} onPress={() => toggle(g)} />}
          onPress={() => router.push({ pathname: '/goal', params: { id: g.id } })}
        />
      ))}
    </Card>
  );

  return (
    <Screen edges={[]} onRefresh={reload}>
      <Row style={{ marginBottom: 12 }}>
        <Button title="Add a goal" onPress={() => router.push({ pathname: '/goal', params: { kind: 'goal' } })} style={{ flex: 1 }} />
        <Button title="Add a milestone" kind="secondary" onPress={() => router.push({ pathname: '/goal', params: { kind: 'milestone' } })} style={{ flex: 1 }} />
      </Row>
      <Sub style={{ marginBottom: 12 }}>Goals are what you are working toward. Milestones are wins along the way, like a first unbroken set of wall balls.</Sub>
      <ErrorText>{error}</ErrorText>
      {section('Goals', data.filter((g) => g.kind === 'goal' && !g.done), C.partner)}
      {section('Milestones', data.filter((g) => g.kind === 'milestone' && !g.done), C.accent)}
      {section('Done', data.filter((g) => g.done), C.good)}
    </Screen>
  );
}

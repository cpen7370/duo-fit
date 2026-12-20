import React, { useState } from 'react';
import { supabase, errorText } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Body, Button, Card, ErrorText, Field, H1, H2, Screen, Sub } from './ui';

export default function TeamSetup() {
  const { refresh, signOut, profile } = useAuth();
  const [teamName, setTeamName] = useState('Cass and Angel');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState('');

  async function create() {
    setBusy('create');
    setError('');
    const { error } = await supabase.rpc('create_team', { team_name: teamName });
    setBusy(null);
    if (error) return setError(errorText(error));
    await refresh();
  }
  async function join() {
    if (code.trim().length < 4) return setError('Enter the 6 letter team code from your partner.');
    setBusy('join');
    setError('');
    const { error } = await supabase.rpc('join_team', { code: code.trim() });
    setBusy(null);
    if (error) return setError(errorText(error));
    await refresh();
  }

  return (
    <Screen>
      <H1>Hi {profile?.display_name || 'there'}!</H1>
      <Sub style={{ marginBottom: 16 }}>Link up with your partner so you can see each other's training.</Sub>
      <Card>
        <H2>First one here?</H2>
        <Body style={{ marginBottom: 12 }}>Start the team, then send your partner the code you get.</Body>
        <Field label="Team name" value={teamName} onChangeText={setTeamName} />
        <Button title="Start our team" onPress={create} loading={busy === 'create'} />
      </Card>
      <Card>
        <H2>Have a code?</H2>
        <Field label="Team code" value={code} onChangeText={(t) => setCode(t.toUpperCase())} autoCapitalize="characters" placeholder="ABC123" />
        <Button title="Join my partner" kind="partner" onPress={join} loading={busy === 'join'} />
      </Card>
      <ErrorText>{error}</ErrorText>
      <Button kind="ghost" title="Sign out" onPress={signOut} />
    </Screen>
  );
}

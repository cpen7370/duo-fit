import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { isValidISO, niceYear } from '../lib/dates';
import { Button, C, Card, Chips, ErrorText, Field, H2, NumField, Row, Screen, Sub } from '../components/ui';
import { useTheme } from '../lib/theme';

const SHOW_PLACEHOLDER = { name: 'NPC Lonestar', date: '2027-08-28' };

export default function Settings() {
  const theme = useTheme();
  const { profile, team, userId, refresh } = useAuth();
  const [name, setName] = useState('');
  const [cal, setCal] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [f, setF] = useState('');
  const [showName, setShowName] = useState('');
  const [showDate, setShowDate] = useState('');
  const [raceName, setRaceName] = useState('');
  const [raceDate, setRaceDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.display_name);
      setCal(profile.calorie_target?.toString() ?? '');
      setP(profile.protein_target?.toString() ?? '');
      setC(profile.carbs_target?.toString() ?? '');
      setF(profile.fat_target?.toString() ?? '');
      setShowName(profile.show_name ?? '');
      setShowDate(profile.show_date ?? '');
    }
    if (team) {
      setRaceName(team.race_name);
      setRaceDate(team.race_date);
    }
  }, [profile, team]);

  const int = (v: string) => (v ? Math.round(Number(v)) : null);

  async function save() {
    setError('');
    setMsg('');
    if (showDate && !isValidISO(showDate)) return setError('Show date should look like 2027-08-28, or leave it empty.');
    if (!isValidISO(raceDate)) return setError('Race date should look like 2027-04-04.');
    setBusy(true);
    try {
      const a = await supabase
        .from('profiles')
        .update({
          display_name: name.trim(),
          calorie_target: int(cal),
          protein_target: int(p),
          carbs_target: int(c),
          fat_target: int(f),
          show_name: showDate ? showName.trim() || 'Show day' : null,
          show_date: showDate || null,
        })
        .eq('id', userId!);
      if (a.error) throw a.error;
      const b = await supabase.from('teams').update({ race_name: raceName.trim() || 'HYROX Doubles', race_date: raceDate }).eq('id', team!.id);
      if (b.error) throw b.error;
      await refresh();
      setMsg('Saved!');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={[]}>
      <Card>
        <H2>Appearance</H2>
        <Chips options={['system', 'light', 'dark'] as const} value={theme.mode} onChange={(m) => {
          if (m === theme.mode) return;
          theme.setMode(m);
          // The colors change by redrawing every screen, so come back here after.
          setTimeout(() => router.push('/settings'), 50);
        }} labels={{ system: 'Match my phone', light: 'Light', dark: 'Dark' }} />
      </Card>
      <Card>
        <H2>About me</H2>
        <Field label="First name" value={name} onChangeText={setName} />
      </Card>
      <Card>
        <H2>Daily food targets</H2>
        <Sub style={{ marginBottom: 10 }}>Used when no imported plan sets targets for the day.</Sub>
        <NumField label="Calories" value={cal} onChange={setCal} decimal={false} />
        <Row>
          <NumField label="Protein (g)" value={p} onChange={setP} decimal={false} style={{ flex: 1 }} />
          <NumField label="Carbs (g)" value={c} onChange={setC} decimal={false} style={{ flex: 1 }} />
          <NumField label="Fat (g)" value={f} onChange={setF} decimal={false} style={{ flex: 1 }} />
        </Row>
      </Card>
      <Card>
        <H2>My show countdown</H2>
        <Sub style={{ marginBottom: 10 }}>Optional. Shows a countdown on Today and Team. Leave the date empty to hide it.</Sub>
        <Field label="Show name" value={showName} onChangeText={setShowName} placeholder={SHOW_PLACEHOLDER.name} />
        <Field label="Show date" value={showDate} onChangeText={setShowDate} placeholder="YYYY-MM-DD" autoCapitalize="none" />
        {showDate && isValidISO(showDate) ? <Sub style={{ marginTop: -6, marginBottom: 8 }}>{niceYear(showDate)}</Sub> : null}
        <Row>
          {!showDate ? (
            <Button
              small
              kind="secondary"
              title={`Use ${SHOW_PLACEHOLDER.name}, Aug 28, 2027`}
              onPress={() => {
                setShowName(SHOW_PLACEHOLDER.name);
                setShowDate(SHOW_PLACEHOLDER.date);
              }}
            />
          ) : (
            <Button small kind="ghost" title="Hide show countdown" onPress={() => setShowDate('')} />
          )}
        </Row>
      </Card>
      <Card>
        <H2>Our race</H2>
        <Sub style={{ marginBottom: 10 }}>Shared with your partner.</Sub>
        <Field label="Race name" value={raceName} onChangeText={setRaceName} />
        <Field label="Race date" value={raceDate} onChangeText={setRaceDate} placeholder="YYYY-MM-DD" autoCapitalize="none" />
        <Sub>Team code for your partner:</Sub>
        <Text selectable style={{ fontSize: 24, fontWeight: '800', letterSpacing: 4, color: C.partner }}>
          {team?.join_code}
        </Text>
      </Card>
      <ErrorText>{error}</ErrorText>
      {msg ? <Sub style={{ color: C.good, marginBottom: 8 }}>{msg}</Sub> : null}
      <Button title="Save settings" onPress={save} loading={busy} />
    </Screen>
  );
}

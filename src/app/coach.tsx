import { coachOnly } from '../components/CoachOnly';
import React from 'react';
import { router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/useData';
import { getCoachNotes } from '../lib/api';
import type { CoachNote } from '../lib/types';
import { Button, Card, ErrorText, Loading, Screen, Sub } from '../components/ui';
import { CoachNoteItem } from '../components/CoachNotes';

function CoachScreen() {
  const { userId } = useAuth();
  const { data, loading, error, reload } = useData<CoachNote[]>(() => getCoachNotes(userId!), [userId], []);
  if (loading && !data.length) return <Screen edges={[]}><Loading /></Screen>;
  return (
    <Screen edges={[]} onRefresh={reload} refreshing={loading}>
      <ErrorText>{error}</ErrorText>
      <Card>
        <Sub>
          Your coach reviews your workouts, food and Sunday check-in, then leaves feedback here and updates next week's plan. Changes you log (skips, swaps and comments) are part of that review.
        </Sub>
      </Card>
      {!data.length ? (
        <Card>
          <Sub>No feedback yet. It shows up here after your first review.</Sub>
        </Card>
      ) : null}
      {data.map((n) => (
        <Card key={n.id}>
          <CoachNoteItem n={n} />
          {n.about === 'workout' && n.ref ? (
            <Button small kind="ghost" title="Open the workout" onPress={() => router.push({ pathname: '/workout', params: { id: n.ref! } })} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}

export default coachOnly(CoachScreen);

import React from 'react';
import { Text, View, Platform } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { getGoals } from '../../lib/api';
import type { Goal } from '../../lib/types';
import { Button, C, Card, ErrorText, H1, ListItem, Screen, Sub } from '../../components/ui';

export default function Me() {
  const { userId, profile, partner, signOut, session } = useAuth();
  const { data, error, reload, loading } = useData<{ goals: Goal[] }>(
    async () => ({ goals: await getGoals(userId!) }),
    [userId],
    { goals: [] },
  );
  const open = data.goals.filter((g) => !g.done);
  const name = profile?.display_name || 'Me';

  return (
    <Screen onRefresh={reload} refreshing={loading && !!data.goals.length}>
      <Button small kind="ghost" title="< Back to Today" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ alignSelf: 'flex-start', marginBottom: 4 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: C.primary, fontWeight: '800', fontSize: 22 }}>{name[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <H1>{name}</H1>
          <Sub>{session?.user.email}</Sub>
        </View>
      </View>
      <ErrorText>{error}</ErrorText>

      <Card>
        <ListItem title="Progress charts" subtitle="Weight with 7 day average, measurements" color={C.primary} onPress={() => router.push('/progress')} />
        <ListItem title="Goals and milestones" subtitle={`${open.length} open, ${data.goals.length - open.length} done`} color={C.accent} onPress={() => router.push('/goals')} />
        <ListItem title="Joint calendar" subtitle={partner ? `Sessions with ${partner.display_name}` : 'Partner sessions'} color={C.partner} onPress={() => router.push('/calendar')} />
        <ListItem title="Exercise guide" subtitle="Demos and how to do each exercise" color={C.good} onPress={() => router.push('/exercises')} />
        <ListItem
          title={Platform.OS === 'android' ? 'Health Connect' : 'Apple Health'}
          subtitle={Platform.OS === 'android' ? 'Steps, weight and workouts from Google Fit and your watch' : 'Coming when Duo Fit is on the App Store'}
          color={C.bad}
          onPress={() => router.push('/health')}
        />
      </Card>

      <Card>
        <ListItem title="Settings" subtitle="Name, food targets, race and show dates" color={C.sub} onPress={() => router.push('/settings')} />
        <ListItem title="Help improve Duo Fit" subtitle="Report a problem or share an idea" color={C.partner} onPress={() => router.push('/feedback')} />
      </Card>

      <Button kind="ghost" title="Sign out" onPress={signOut} />
    </Screen>
  );
}

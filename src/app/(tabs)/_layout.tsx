import { useAuth } from '../../lib/auth';
import React from 'react';
import { Tabs } from 'expo-router/js-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C } from '../../components/ui';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: unknown; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };

export default function TabsLayout() {
  const { coached } = useAuth();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.sub,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        sceneStyle: { backgroundColor: C.bg },
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="train" options={{ title: 'Train', tabBarIcon: icon('barbell') }} />
      <Tabs.Screen name="food" options={{ title: 'Food', tabBarIcon: icon('nutrition') }} />
      <Tabs.Screen name="team" options={{ title: 'Team', tabBarIcon: icon('people') }} />
      <Tabs.Screen name="coaching" options={{ title: 'Coach', tabBarIcon: icon('chatbubbles'), href: coached ? undefined : null }} />
      <Tabs.Screen name="me" options={{ title: 'Me', href: null }} />
    </Tabs>
  );
}

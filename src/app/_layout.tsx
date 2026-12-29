import React from 'react';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../lib/auth';
import { ThemeProvider, Themed, useTheme } from '../lib/theme';
import { isConfigured } from '../lib/supabase';
import { C, Loading, Screen, H1, Body } from '../components/ui';
import SignIn from '../components/SignIn';
import TeamSetup from '../components/TeamSetup';

function Gate() {
  const { loading, session, team } = useAuth();
  if (!isConfigured) {
    return (
      <Screen>
        <H1>Almost ready</H1>
        <Body>
          This build does not know which backend to use yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY,
          then build again. The README has the steps.
        </Body>
      </Screen>
    );
  }
  if (loading) return <Screen><Loading /></Screen>;
  if (!session) return <SignIn />;
  if (!team) return <TeamSetup />;
  return (
    <Stack
      screenOptions={{
        headerTintColor: C.primary,
        headerStyle: { backgroundColor: C.card },
        headerShadowVisible: false,
        headerTitleStyle: { color: C.text, fontWeight: '700' },
        contentStyle: { backgroundColor: C.bg },
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
      <Stack.Screen name="workout" options={{ title: 'Workout' }} />
      <Stack.Screen name="food-entry" options={{ title: 'Food' }} />
      <Stack.Screen name="checkin" options={{ title: 'Sunday check-in' }} />
      <Stack.Screen name="goals" options={{ title: 'Goals and milestones' }} />
      <Stack.Screen name="goal" options={{ title: 'Goal' }} />
      <Stack.Screen name="progress" options={{ title: 'Progress' }} />
      <Stack.Screen name="calendar" options={{ title: 'Joint calendar' }} />
      <Stack.Screen name="session" options={{ title: 'Partner session' }} />
      <Stack.Screen name="plan" options={{ title: 'Weekly plans' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      <Stack.Screen name="coach" options={{ title: 'Coach feedback' }} />
      <Stack.Screen name="exercise" options={{ title: 'How to do it' }} />
      <Stack.Screen name="exercises" options={{ title: 'Exercise guide' }} />
      <Stack.Screen name="inbox" options={{ title: 'Message your coach' }} />
      <Stack.Screen name="feedback" options={{ title: 'App feedback' }} />
      <Stack.Screen name="health" options={{ title: 'Health data' }} />
    </Stack>
  );
}

function Bar() {
  const { dark } = useTheme();
  return <StatusBar style={dark ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Bar />
        <AuthProvider>
          <Themed>
            <Gate />
          </Themed>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

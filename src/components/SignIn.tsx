import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { supabase, errorText } from '../lib/supabase';
import { Body, Button, C, Card, Chips, ErrorText, Field, H1, Screen, Sub } from './ui';

type Mode = 'signin' | 'signup' | 'reset';

export default function SignIn() {
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function submit() {
    setError('');
    setInfo('');
    const e = email.trim().toLowerCase();
    if (!e.includes('@')) return setError('Please enter your email.');
    if (mode !== 'reset' && password.length < 6) return setError('Password needs at least 6 characters.');
    setBusy(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: e, password });
        if (error) throw error;
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: e,
          password,
          options: {
            data: { display_name: name.trim() || e.split('@')[0] },
            // On the web app, the confirmation email brings you back to this same page.
            emailRedirectTo: Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin + window.location.pathname : undefined,
          },
        });
        if (error) throw error;
        if (!data.session) setInfo('Check your email for a link to confirm your account, then come back and sign in.');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(e);
        if (error) throw error;
        setInfo('If that email has an account, a reset link is on its way.');
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginTop: 24, marginBottom: 20 }}>
        <Text style={{ fontSize: 44 }}>💪</Text>
        <H1>Duo Fit</H1>
        <Sub>Train together for HYROX doubles</Sub>
        <Sub style={{ marginTop: 4, fontSize: 12 }}>Free. No ads. Only your partner and coach see your data.</Sub>
      </View>
      <Card>
        <Chips<Mode>
          options={['signin', 'signup']}
          value={mode === 'reset' ? 'signin' : mode}
          onChange={setMode}
          labels={{ signin: 'Sign in', signup: 'Create account' }}
        />
        {mode === 'signup' && <Field label="Your first name" value={name} onChangeText={setName} placeholder="Cass" />}
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          inputMode="email"
          placeholder="you@example.com"
        />
        {mode !== 'reset' && (
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            placeholder="At least 6 characters"
            onSubmitEditing={submit}
          />
        )}
        <ErrorText>{error}</ErrorText>
        {info ? <Body style={{ color: C.good, marginBottom: 8 }}>{info}</Body> : null}
        <Button
          title={mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create my account' : 'Send reset link'}
          onPress={submit}
          loading={busy}
        />
        <Button
          kind="ghost"
          small
          style={{ marginTop: 8 }}
          title={mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}
          onPress={() => setMode(mode === 'reset' ? 'signin' : 'reset')}
        />
      </Card>
    </Screen>
  );
}

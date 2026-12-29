import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '../lib/auth';
import { errorText } from '../lib/supabase';
import { FEEDBACK_KINDS, FeedbackItem, FeedbackKind, KIND_LABEL, SCREENS, loadFeedback, sendFeedback } from '../lib/feedback';
import { Button, C, Card, Chips, ErrorText, H2, Pill, Screen, Sub, s as ui } from '../components/ui';

const statusStyle = (): Record<NonNullable<FeedbackItem['status']>, [string, string, string]> => ({
  seen: ['Seen', C.primary, C.primarySoft],
  planned: ['Planned', C.partner, C.partnerSoft],
  done: ['Done', C.good, C.goodSoft],
  'not now': ['Not now', C.sub, C.line],
});

export default function FeedbackScreen() {
  const { userId } = useAuth();
  const params = useLocalSearchParams<{ screen?: string }>();
  const [kind, setKind] = useState<FeedbackKind>('idea');
  const [screen, setScreen] = useState<string>(params.screen && (SCREENS as readonly string[]).includes(params.screen) ? params.screen : 'Other');
  const [text, setText] = useState('');
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');

  useEffect(() => {
    if (userId) loadFeedback(userId).then(setItems).catch((e) => setError(errorText(e)));
  }, [userId]);

  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    setError('');
    setSent('');
    try {
      setItems(await sendFeedback(userId!, { kind, screen, text: text.trim() }));
      setText('');
      setSent('Thank you! Your coach reads every message and replies here.');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={[]}>
      <Card>
        <H2>Help make Duo Fit better</H2>
        <Sub style={{ marginBottom: 12 }}>Tell us what is broken, what is confusing, what you wish it did, or what you love. Your coach reads every message.</Sub>
        <Text style={ui.label}>What kind?</Text>
        <Chips options={FEEDBACK_KINDS} value={kind} onChange={setKind} labels={KIND_LABEL} />
        <Text style={ui.label}>Which part of the app?</Text>
        <Chips options={SCREENS} value={screen as (typeof SCREENS)[number]} onChange={setScreen} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={kind === 'problem' ? 'What happened, and what did you expect?' : 'Tell us more'}
          placeholderTextColor={C.sub}
          multiline
          style={[ui.input, { minHeight: 110, textAlignVertical: 'top' }]}
        />
        <ErrorText>{error}</ErrorText>
        {sent ? <Sub style={{ color: C.good, marginTop: 6 }}>{sent}</Sub> : null}
        <Button title="Send feedback" onPress={send} loading={busy} disabled={!text.trim()} style={{ marginTop: 10 }} />
      </Card>
      {items.length ? (
        <Card>
          <H2>Your feedback</H2>
          {[...items].reverse().map((f) => {
            const st = f.status ? statusStyle()[f.status] : null;
            return (
              <View key={f.id} style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, marginTop: 10 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  <Text style={{ fontWeight: '700', color: C.text }}>{KIND_LABEL[f.kind] ?? f.kind}</Text>
                  {f.screen ? <Sub>· {f.screen}</Sub> : null}
                  {st ? <Pill text={st[0]} color={st[1]} bg={st[2]} /> : <Pill text="Sent" color={C.sub} bg={C.line} />}
                </View>
                <Text style={{ color: C.text, marginTop: 4, lineHeight: 21 }}>{f.text}</Text>
                {f.reply ? (
                  <View style={{ backgroundColor: C.primarySoft, borderRadius: 10, padding: 10, marginTop: 6 }}>
                    <Text style={{ color: C.primary, fontWeight: '700' }}>Coach</Text>
                    <Text style={{ color: C.text }}>{f.reply}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      ) : null}
    </Screen>
  );
}

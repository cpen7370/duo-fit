import { coachOnly } from '../components/CoachOnly';
import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { errorText } from '../lib/supabase';
import { Inbox, loadInbox, sendToCoach } from '../lib/inbox';
import { setSeen } from '../lib/seen';
import { Button, C, Card, ErrorText, Loading, Screen, Sub, s as ui } from '../components/ui';

function when(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function InboxScreen() {
  const { userId } = useAuth();
  const [inbox, setInbox] = useState<Inbox | null | undefined>(undefined);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const refresh = () =>
    loadInbox(userId!)
      .then((x) => {
        setInbox(x);
        const last = [...(x?.messages ?? [])].reverse().find((m) => m.from === 'coach');
        if (last) setSeen(userId!, 'msg', last.id);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    setError('');
    try {
      setInbox(await sendToCoach(userId!, text));
      setText('');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  if (inbox === undefined) return <Screen edges={[]}><Loading /></Screen>;
  if (inbox === null)
    return (
      <Screen edges={[]}>
        <Card>
          <Sub>No coach inbox is set up for your account.</Sub>
        </Card>
      </Screen>
    );
  return (
    <Screen edges={[]} onRefresh={refresh}>
      <Card>
        <Sub>
          Tell your coach anything: how a workout went, food you ate, pain, sleep, or a change you need. Your coach reads new messages {inbox.checks || 'a few times a day'}, updates your log or plan, and replies here. Tip: tap the microphone on your keyboard to talk instead of typing.
        </Sub>
        <Sub style={{ marginTop: 6 }}>Your partner can see these messages, like the rest of your log.</Sub>
      </Card>
      {inbox.messages.map((m) => (
        <View
          key={m.id}
          style={{
            alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start',
            maxWidth: '88%',
            backgroundColor: m.from === 'me' ? C.primary : C.card,
            borderColor: C.line,
            borderWidth: m.from === 'me' ? 0 : 1,
            borderRadius: 14,
            padding: 12,
            marginBottom: 10,
          }}
        >
          {m.from === 'coach' ? <Text style={{ color: C.primary, fontWeight: '700', marginBottom: 2 }}>Coach</Text> : null}
          <Text style={{ color: m.from === 'me' ? C.onPrimary : C.text, fontSize: 15, lineHeight: 21 }}>{m.text}</Text>
          <Text style={{ color: m.from === 'me' ? C.onPrimarySub : C.sub, fontSize: 12, marginTop: 4 }}>
            {when(m.at)}
            {m.from === 'me' ? (m.done ? '  ·  Seen by coach' : '  ·  Waiting for coach') : ''}
          </Text>
        </View>
      ))}
      <Card>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Message your coach"
          placeholderTextColor={C.sub}
          multiline
          style={[ui.input, { minHeight: 90, textAlignVertical: 'top' }]}
        />
        <ErrorText>{error}</ErrorText>
        <Button title="Send" onPress={send} loading={busy} disabled={!text.trim()} style={{ marginTop: 8 }} />
      </Card>
    </Screen>
  );
}

export default coachOnly(InboxScreen);

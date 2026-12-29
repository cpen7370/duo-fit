import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Cheer, CHEER_EMOJI, setCheer } from '../lib/cheers';
import { errorText } from '../lib/supabase';
import { C } from './ui';

/** Emoji buttons under a partner's workout. Tap again to take it back. */
export function CheerBar({ myId, workoutId, mine, onChange, name }: { myId: string; workoutId: string; mine?: Cheer; onChange: (c: Cheer[]) => void; name: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const tap = async (e: string) => {
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      onChange(await setCheer(myId, workoutId, mine?.emoji === e ? null : e, mine?.emoji === e ? undefined : mine?.text));
    } catch (x) {
      setErr(errorText(x));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ marginTop: 6 }}>
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
        {CHEER_EMOJI.map((e) => {
          const on = mine?.emoji === e;
          return (
            <Pressable
              key={e}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={on ? `Take back ${e}` : `Cheer ${name} with ${e}`}
              onPress={() => tap(e)}
              style={({ pressed }) => ({ height: 36, minWidth: 44, paddingHorizontal: 8, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? C.partner : C.line, backgroundColor: on ? C.partnerSoft : C.field, opacity: pressed || busy ? 0.6 : 1 })}
            >
              <Text style={{ fontSize: 18 }}>{e}</Text>
            </Pressable>
          );
        })}
        {mine ? <Text style={{ color: C.partner, fontWeight: '700', fontSize: 13 }}>Cheer sent</Text> : null}
      </View>
      {err ? <Text style={{ color: C.bad, fontSize: 13, marginTop: 4 }}>{err}</Text> : null}
    </View>
  );
}

/** What your partner said about your workout. */
export function CheerNote({ cheer, name }: { cheer?: Cheer; name: string }) {
  if (!cheer) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.partnerSoft, borderRadius: 12, padding: 10, marginBottom: 12 }}>
      <Text style={{ fontSize: 24 }}>{cheer.emoji}</Text>
      <Text style={{ color: C.text, flex: 1 }}>
        <Text style={{ fontWeight: '700' }}>{name} cheered this workout</Text>
        {cheer.text ? `: "${cheer.text}"` : ''}
      </Text>
    </View>
  );
}

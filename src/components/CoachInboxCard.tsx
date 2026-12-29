import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { latestReply, loadInbox } from '../lib/inbox';
import { getSeen } from '../lib/seen';
import type { CoachNote } from '../lib/types';
import { Button, C, Card, H2 } from './ui';

type Item = { kind: 'msg' | 'note'; title: string; text: string } | null;

/** Home: shows only what is new from the coach (an unread reply or new feedback). */
export function CoachNewCard({ userId, newestNote }: { userId: string | null | undefined; newestNote?: CoachNote }) {
  const [item, setItem] = useState<Item>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      (async () => {
        if (!userId) return;
        const [inbox, seenMsg, seenNote] = await Promise.all([loadInbox(userId).catch(() => null), getSeen(userId, 'msg'), getSeen(userId, 'note')]);
        const reply = latestReply(inbox);
        let next: Item = null;
        if (reply && reply.id !== seenMsg) next = { kind: 'msg', title: 'New message from your coach', text: reply.text };
        else if (newestNote && newestNote.id !== seenNote) next = { kind: 'note', title: newestNote.title ? `New feedback: ${newestNote.title}` : 'New feedback from your coach', text: newestNote.text };
        if (live) setItem(next);
      })();
      return () => {
        live = false;
      };
    }, [userId, newestNote]),
  );
  if (!item) return null;
  return (
    <Card tint={C.primarySoft}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent }} />
        <H2 style={{ marginBottom: 0, flex: 1 }}>{item.title}</H2>
      </View>
      <Text style={{ color: C.text, marginTop: 6, lineHeight: 21 }} numberOfLines={3}>
        {item.text}
      </Text>
      <Button
        small
        title={item.kind === 'msg' ? 'Read and reply' : 'Open Coach'}
        onPress={() => router.push(item.kind === 'msg' ? '/inbox' : '/coaching')}
        style={{ marginTop: 10, alignSelf: 'flex-start' }}
      />
    </Card>
  );
}

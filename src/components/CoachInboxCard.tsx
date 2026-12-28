import React, { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Inbox, latestReply, loadInbox } from '../lib/inbox';
import { Button, C, Card, H2, ListItem, Sub } from './ui';

function useInbox(userId: string | null | undefined) {
  const [inbox, setInbox] = useState<Inbox | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      if (userId) loadInbox(userId).then((x) => live && setInbox(x)).catch(() => {});
      return () => {
        live = false;
      };
    }, [userId]),
  );
  return inbox;
}

/** Today screen: the coach's latest reply and a way to send a message. */
export function CoachInboxCard({ userId }: { userId: string | null | undefined }) {
  const inbox = useInbox(userId);
  if (!inbox) return null;
  const reply = latestReply(inbox);
  const waiting = inbox.messages.filter((m) => m.from === 'me' && !m.done).length;
  return (
    <Card tint={reply ? C.primarySoft : undefined}>
      <H2>{reply ? 'New from your coach' : 'Message your coach'}</H2>
      {reply ? (
        <Text style={{ color: C.text, marginTop: 4 }} numberOfLines={4}>
          {reply.text}
        </Text>
      ) : (
        <Sub style={{ marginTop: 4 }}>
          {waiting ? `${waiting} message${waiting > 1 ? 's' : ''} waiting for your coach.` : 'Log food, report pain or ask for a change by just telling your coach.'}
        </Sub>
      )}
      <Button small kind="secondary" title={reply ? 'Open messages' : 'Write a message'} onPress={() => router.push('/inbox')} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
    </Card>
  );
}

/** Me tab list item, only for people with a coach inbox. */
export function CoachInboxItem({ userId }: { userId: string | null | undefined }) {
  const inbox = useInbox(userId);
  if (!inbox) return null;
  return <ListItem title="Message your coach" subtitle="Tell your coach anything and get a reply here" color={C.accent} onPress={() => router.push('/inbox')} />;
}

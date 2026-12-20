import React from 'react';
import { Text, View } from 'react-native';
import { countdown } from '../lib/countdown';
import { niceYear } from '../lib/dates';
import type { Profile, Team } from '../lib/types';
import { C } from './ui';

function CountCard({ title, date, color, bg, who }: { title: string; date: string; color: string; bg: string; who?: string }) {
  const c = countdown(date);
  return (
    <View style={{ flex: 1, minWidth: 150, backgroundColor: bg, borderRadius: 16, padding: 14 }}>
      <Text style={{ color, fontWeight: '700', fontSize: 13 }}>{title}</Text>
      <Text style={{ color: C.text, fontWeight: '800', fontSize: 34, marginTop: 2 }}>{c.days > 0 ? c.days : c.days === 0 ? '0' : 'Done'}</Text>
      <Text style={{ color: C.text, fontWeight: '600' }}>{c.days > 1 ? 'days to go' : c.label}</Text>
      {c.detail ? <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{c.detail}</Text> : null}
      <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
        {niceYear(date)}
        {who ? ` · ${who}` : ''}
      </Text>
    </View>
  );
}

export function Countdowns({ team, people }: { team: Team | null; people: (Profile | null)[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
      {team ? <CountCard title={team.race_name || 'HYROX Doubles'} date={team.race_date} color={C.accent} bg={C.accentSoft} /> : null}
      {people
        .filter((p): p is Profile => !!p?.show_date)
        .map((p) => (
          <CountCard key={p.id} title={p.show_name || 'Show day'} date={p.show_date!} color={C.primary} bg={C.primarySoft} who={p.display_name} />
        ))}
    </View>
  );
}

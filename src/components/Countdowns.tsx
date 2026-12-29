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

/** One small line of countdowns, for the Home screen. */
export function CountdownStrip({ team, people }: { team: Team | null; people: (Profile | null)[] }) {
  const items: { key: string; days: number; name: string; color: string; bg: string }[] = [];
  if (team) items.push({ key: 'race', days: countdown(team.race_date).days, name: team.race_name || 'HYROX Doubles', color: C.accent, bg: C.accentSoft });
  for (const p of people) if (p?.show_date) items.push({ key: p.id, days: countdown(p.show_date).days, name: p.show_name || 'Show day', color: C.primary, bg: C.primarySoft });
  if (!items.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
      {items.map((i) => (
        <View key={i.key} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, backgroundColor: i.bg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' }}>
          <Text style={{ color: i.color, fontWeight: '800', fontSize: 16 }}>{i.days > 0 ? i.days : 'Done'}</Text>
          <Text style={{ color: C.text, fontSize: 13, flexShrink: 1 }} numberOfLines={1}>
            {i.days > 0 ? `days to ${i.name}` : i.name}
          </Text>
        </View>
      ))}
    </View>
  );
}

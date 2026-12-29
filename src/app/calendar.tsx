import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/useData';
import { getSessions } from '../lib/api';
import { addDays, monthLabel, nice, parseISO, toISO, today } from '../lib/dates';
import type { CalSession } from '../lib/types';
import { Button, C, Card, ErrorText, H2, ListItem, Row, Screen, Sub } from '../components/ui';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Calendar() {
  const { team, userId, partner, profile } = useAuth();
  const t = today();
  const [month, setMonth] = useState(() => {
    const d = parseISO(t);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [selected, setSelected] = useState(t);

  const first = toISO(new Date(month.y, month.m, 1));
  const gridStart = addDays(first, -((parseISO(first).getDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const gridEnd = cells[41];

  const { data, error, reload } = useData<CalSession[]>(() => getSessions(team!.id, gridStart, gridEnd), [team?.id, gridStart], []);

  const shift = (n: number) => {
    const d = new Date(month.y, month.m + n, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };
  const daySessions = data.filter((s) => s.date === selected);
  const nameOf = (id: string | null) => (id === userId ? profile?.display_name : id === partner?.id ? partner?.display_name : null) ?? 'someone';

  return (
    <Screen edges={[]} onRefresh={reload}>
      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          <Button small kind="secondary" title="<" onPress={() => shift(-1)} />
          <Text style={{ fontWeight: '800', fontSize: 18, color: C.text }}>{monthLabel(month.y, month.m)}</Text>
          <Button small kind="secondary" title=">" onPress={() => shift(1)} />
        </Row>
        <View style={{ flexDirection: 'row' }}>
          {DOW.map((d) => (
            <Text key={d} style={{ flex: 1, textAlign: 'center', color: C.sub, fontSize: 12, fontWeight: '600' }}>
              {d}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d) => {
            const inMonth = parseISO(d).getMonth() === month.m;
            const n = data.filter((s) => s.date === d).length;
            const isSel = d === selected;
            const race = d === team?.race_date;
            return (
              <Pressable key={d} onPress={() => setSelected(d)} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }} accessibilityLabel={nice(d)}>
                <View
                  style={{
                    flex: 1,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isSel ? C.primary : race ? C.accentSoft : d === t ? C.primarySoft : 'transparent',
                  }}
                >
                  <Text style={{ color: isSel ? C.onPrimary : inMonth ? C.text : C.dark ? '#5E5670' : '#A8A1B3', fontWeight: d === t ? '800' : '500' }}>{parseISO(d).getDate()}</Text>
                  <View style={{ flexDirection: 'row', gap: 2, height: 6, marginTop: 2 }}>
                    {Array.from({ length: Math.min(n, 3) }).map((_, i) => (
                      <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: isSel ? C.onPrimary : C.accent }} />
                    ))}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>
      <ErrorText>{error}</ErrorText>
      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <H2 style={{ marginBottom: 0 }}>{nice(selected)}</H2>
          <Button small title="Add session" onPress={() => router.push({ pathname: '/session', params: { date: selected } })} />
        </Row>
        {selected === team?.race_date ? <Sub style={{ color: C.accent, fontWeight: '700' }}>Race day! {team.race_name}</Sub> : null}
        {daySessions.length === 0 ? <Sub>No partner sessions this day.</Sub> : null}
        {daySessions.map((s) => (
          <ListItem
            key={s.id}
            color={C.accent}
            title={`${s.start_time ? `${s.start_time}  ` : ''}${s.title}`}
            subtitle={[s.location, s.notes, `updated by ${nameOf(s.updated_by ?? s.created_by)}`].filter(Boolean).join(' · ')}
            onPress={() => router.push({ pathname: '/session', params: { id: s.id } })}
          />
        ))}
      </Card>
      <Sub>Either of you can add, change or remove sessions. Changes show up for both.</Sub>
    </Screen>
  );
}

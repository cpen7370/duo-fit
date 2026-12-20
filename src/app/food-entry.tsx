import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { confirm } from '../lib/confirm';
import { isValidISO, today } from '../lib/dates';
import type { Food } from '../lib/types';
import { MEALS } from '../lib/types';
import { Button, C, Card, Chips, DateField, ErrorText, Field, H2, Loading, NumField, Row, Screen, Sub } from '../components/ui';

export default function FoodEntry() {
  const { userId } = useAuth();
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const [loading, setLoading] = useState(!!params.id);
  const [date, setDate] = useState(params.date || today());
  const [meal, setMeal] = useState<string>(guessMeal());
  const [name, setName] = useState('');
  const [cal, setCal] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [f, setF] = useState('');
  const [recent, setRecent] = useState<Food[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      if (params.id) {
        const { data } = await supabase.from('food_logs').select('*').eq('id', params.id).single();
        if (data) fill(data as Food, true);
        setLoading(false);
      } else {
        const { data } = await supabase.from('food_logs').select('*').eq('user_id', userId!).order('created_at', { ascending: false }).limit(80);
        const seen = new Set<string>();
        setRecent(((data as Food[]) ?? []).filter((x) => x.name && !seen.has(x.name.toLowerCase()) && seen.add(x.name.toLowerCase())).slice(0, 12));
      }
    })();
  }, [params.id, userId]);

  function fill(x: Food, all = false) {
    setName(x.name);
    setCal(String(x.calories));
    setP(String(x.protein));
    setC(String(x.carbs));
    setF(String(x.fat));
    if (all) {
      setDate(x.date);
      setMeal(x.meal);
    }
  }

  function autoCalories() {
    const est = Math.round((Number(p) || 0) * 4 + (Number(c) || 0) * 4 + (Number(f) || 0) * 9);
    setCal(String(est));
  }

  async function save() {
    if (!isValidISO(date)) return setError('Please fix the date.');
    if (!name.trim() && !cal) return setError('Add a name or some calories.');
    setBusy(true);
    setError('');
    const row = {
      user_id: userId!,
      date,
      meal,
      name: name.trim(),
      calories: Number(cal) || 0,
      protein: Number(p) || 0,
      carbs: Number(c) || 0,
      fat: Number(f) || 0,
    };
    const res = params.id ? await supabase.from('food_logs').update(row).eq('id', params.id) : await supabase.from('food_logs').insert(row);
    setBusy(false);
    if (res.error) return setError(errorText(res.error));
    router.back();
  }

  async function remove() {
    if (!(await confirm('Delete this food?', 'This cannot be undone.'))) return;
    const { error } = await supabase.from('food_logs').delete().eq('id', params.id!);
    if (error) return setError(errorText(error));
    router.back();
  }

  if (loading) return <Screen edges={[]}><Loading /></Screen>;

  return (
    <Screen edges={[]}>
      <Card>
        <DateField label="Day" value={date} onChange={setDate} />
        <Chips options={MEALS} value={meal as (typeof MEALS)[number]} onChange={setMeal} />
        <Field label="What did you eat?" value={name} onChangeText={setName} placeholder="Chicken rice bowl" />
        <Row>
          <NumField label="Protein (g)" value={p} onChange={setP} style={{ flex: 1 }} />
          <NumField label="Carbs (g)" value={c} onChange={setC} style={{ flex: 1 }} />
          <NumField label="Fat (g)" value={f} onChange={setF} style={{ flex: 1 }} />
        </Row>
        <Row style={{ alignItems: 'flex-end' }}>
          <NumField label="Calories" value={cal} onChange={setCal} style={{ flex: 1 }} />
          <Button small kind="secondary" title="Work it out" onPress={autoCalories} style={{ marginBottom: 12 }} />
        </Row>
        <ErrorText>{error}</ErrorText>
        <Button title={params.id ? 'Save changes' : 'Add food'} onPress={save} loading={busy} />
        {params.id ? <Button kind="danger" title="Delete" onPress={remove} style={{ marginTop: 10 }} /> : null}
      </Card>
      {recent.length ? (
        <Card>
          <H2>Recent foods</H2>
          <Sub style={{ marginBottom: 8 }}>Tap one to fill it in.</Sub>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {recent.map((r) => (
              <Pressable key={r.id} onPress={() => fill(r)} style={{ backgroundColor: C.primarySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 }}>
                <Text style={{ color: C.primary, fontWeight: '600' }}>{r.name}</Text>
                <Text style={{ color: C.sub, fontSize: 12 }}>{Math.round(r.calories)} kcal · P {r.protein}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

function guessMeal() {
  const h = new Date().getHours();
  if (h < 11) return 'Breakfast';
  if (h < 15) return 'Lunch';
  if (h < 21) return 'Dinner';
  return 'Snack';
}

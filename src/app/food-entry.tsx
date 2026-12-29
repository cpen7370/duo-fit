import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { supabase, errorText } from '../lib/supabase';
import { confirm } from '../lib/confirm';
import { isValidISO, today } from '../lib/dates';
import type { Food } from '../lib/types';
import { MEALS } from '../lib/types';
import { FOODS, FoodItem, scaleFood, searchFoods, servingsLabel } from '../lib/foods';
import { BarcodeScanner } from '../components/BarcodeScanner';
import { lookupBarcode, savedScans } from '../lib/barcode';
import { Button, C, Card, Chips, DateField, ErrorText, Field, H2, Loading, NumField, Row, Screen, Sub, s as ui } from '../components/ui';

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
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<FoodItem | null>(null);
  const [mult, setMult] = useState(1);
  const [grams, setGrams] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [added, setAdded] = useState('');
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState('');
  const [scanMsg, setScanMsg] = useState('');
  const [looking, setLooking] = useState(false);
  const [scans, setScans] = useState<FoodItem[]>([]);
  useEffect(() => {
    savedScans().then((m) => setScans(Object.values(m).reverse().slice(0, 8)));
  }, []);

  async function findCode(raw: string) {
    setScanning(false);
    setCode(raw);
    setScanMsg('');
    setLooking(true);
    try {
      const fd = await lookupBarcode(raw);
      if (fd) {
        pick(fd);
        setScans((old) => [fd, ...old.filter((x) => x.id !== fd.id)].slice(0, 8));
        setScanMsg(`Found: ${fd.name}. 1 serving is ${fd.serving}. Check the numbers below match the label.`);
      } else {
        setScanMsg("That barcode is not in the food database yet. Type the label's numbers below and it will be in your recent foods next time.");
      }
    } catch (e) {
      setScanMsg(errorText(e));
    } finally {
      setLooking(false);
    }
  }
  // Quantity: the numbers typed are for `per` of `unit`; she ate `ate` of them.
  const [unit, setUnit] = useState<Unit>('serving');
  const [per, setPer] = useState('1');
  const [ate, setAte] = useState('1');
  const resetQty = () => {
    setUnit('serving');
    setPer('1');
    setAte('1');
  };
  const ratio = (Number(ate) || 0) / (Number(per) || 1);
  const scaled = ratio > 0 && ratio !== 1;
  const tot = (v: string, dp = 1) => {
    const x = (Number(v) || 0) * (ratio > 0 ? ratio : 1);
    return dp ? Math.round(x * 10) / 10 : Math.round(x);
  };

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
    resetQty();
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

  function pick(fd: FoodItem, m = 1, g = '') {
    resetQty();
    setSel(fd);
    setMult(m);
    setGrams(g);
    const gramsN = Number(g);
    const amount = g && fd.grams && gramsN > 0 ? { mult: gramsN / fd.grams, label: `${gramsN} g` } : { mult: m, label: servingsLabel(fd, m) };
    const x = scaleFood(fd, amount);
    setName(x.name);
    setCal(String(x.calories));
    setP(String(x.protein));
    setC(String(x.carbs));
    setF(String(x.fat));
  }

  function autoCalories() {
    const est = Math.round((Number(p) || 0) * 4 + (Number(c) || 0) * 4 + (Number(f) || 0) * 9);
    setCal(String(est));
  }

  async function save(another = false) {
    if (!isValidISO(date)) return setError('Please fix the date.');
    if (!name.trim() && !cal) return setError('Add a name or some calories.');
    setBusy(true);
    setError('');
    setAdded('');
    const row = {
      user_id: userId!,
      date,
      meal,
      name: scaled ? `${name.trim() || 'Food'}, ${qtyLabel(Number(ate), unit)}` : name.trim(),
      calories: scaled ? tot(cal, 0) : Number(cal) || 0,
      protein: tot(p),
      carbs: tot(c),
      fat: tot(f),
    };
    const res = params.id ? await supabase.from('food_logs').update(row).eq('id', params.id) : await supabase.from('food_logs').insert(row);
    setBusy(false);
    if (res.error) return setError(errorText(res.error));
    if (!another) return router.back();
    setAdded(`Added ${row.name || 'food'}. Pick the next one.`);
    setName('');
    setCal('');
    setP('');
    setC('');
    setF('');
    setSel(null);
    setQ('');
    resetQty();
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
      {!params.id ? (
        <Card>
          <H2>Scan a barcode</H2>
          {scanning ? (
            <BarcodeScanner onCode={findCode} onClose={() => setScanning(false)} />
          ) : (
            <Button title={looking ? 'Looking it up...' : 'Scan with camera'} loading={looking} onPress={() => { setScanMsg(''); setScanning(true); }} />
          )}
          <Row style={{ marginTop: 10, alignItems: 'flex-end' }}>
            <Field label="Or type the barcode number" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, ''))} placeholder="0123456789012" keyboardType="number-pad" style={{ flex: 1, marginBottom: 0 }} />
            <Button small kind="secondary" title="Find" disabled={code.length < 6 || looking} onPress={() => findCode(code)} style={{ marginBottom: 6 }} />
          </Row>
          {scanMsg ? <Sub style={{ marginTop: 8 }}>{scanMsg}</Sub> : null}
          {scans.length ? (
            <>
              <Text style={[ui.label, { marginTop: 12 }]}>Foods you scanned</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {scans.map((fd) => (
                  <Pressable key={fd.id} accessibilityRole="button" onPress={() => pick(fd)} style={{ backgroundColor: sel?.id === fd.id ? C.primary : C.primarySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, maxWidth: '100%' }}>
                    <Text style={{ color: sel?.id === fd.id ? C.onPrimary : C.primary, fontWeight: '600' }}>{fd.name}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
        </Card>
      ) : null}
      {!params.id ? (
        <Card>
          <H2>Your usual foods</H2>
          <Sub style={{ marginBottom: 8 }}>Tap a food, then pick how much. The numbers fill in for you and you can still change them.</Sub>
          <TextInput value={q} onChangeText={setQ} placeholder="Search, for example rice or egg" placeholderTextColor={C.sub} style={[ui.input, { marginBottom: 8 }]} autoCorrect={false} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {searchFoods(q, showAll).map((fd) => (
              <Pressable
                key={fd.id}
                onPress={() => pick(fd)}
                style={{ backgroundColor: sel?.id === fd.id ? C.primary : C.primarySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, maxWidth: '100%' }}
              >
                <Text style={{ color: sel?.id === fd.id ? C.onPrimary : C.primary, fontWeight: '600' }}>{fd.name}</Text>
                <Text style={{ color: sel?.id === fd.id ? C.onPrimarySub : C.sub, fontSize: 12 }}>
                  {fd.serving}: {fd.kcal} kcal · P {fd.protein}
                </Text>
              </Pressable>
            ))}
          </View>
          {!q.trim() ? (
            <Button small kind="secondary" title={showAll ? 'Show fewer' : `Show all ${FOODS.length} foods`} onPress={() => setShowAll(!showAll)} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
          ) : null}
          {sel ? (
            <View style={{ marginTop: 12 }}>
              <Text style={{ fontWeight: '700', color: C.text, marginBottom: 6 }}>How much {sel.name.toLowerCase()}? (1 = {sel.serving})</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[0.5, 1, 1.5, 2, 3].map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => pick(sel, m)}
                    style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: !grams && mult === m ? C.primary : C.primarySoft }}
                  >
                    <Text style={{ color: !grams && mult === m ? C.onPrimary : C.primary, fontWeight: '600' }}>{m === 0.5 ? '½' : m === 1.5 ? '1½' : String(m)}</Text>
                  </Pressable>
                ))}
              </View>
              {sel.grams ? <NumField label="Or type grams" value={grams} onChange={(g) => pick(sel, mult, g)} style={{ marginTop: 8 }} /> : null}
              {sel.check ? <Sub style={{ marginTop: 4 }}>Brands differ for this one. Check your package label and change the numbers if they are different.</Sub> : null}
            </View>
          ) : null}
        </Card>
      ) : null}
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
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12, marginBottom: 8 }}>
          <Text style={{ fontWeight: '700', color: C.text }}>How much did you have?</Text>
          <Sub style={{ marginBottom: 8 }}>Type the label numbers for one serving, then say how many you ate. No need to log the same food twice.</Sub>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {UNITS.map((u) => (
              <Pressable
                key={u}
                onPress={() => {
                  setUnit(u);
                  if (u === 'g' && per === '1') setPer('100');
                  if (u !== 'g' && per === '100') setPer('1');
                }}
                style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: unit === u ? C.primary : C.primarySoft }}
              >
                <Text style={{ color: unit === u ? C.onPrimary : C.primary, fontWeight: '600' }}>{UNIT_NAME[u]}</Text>
              </Pressable>
            ))}
          </View>
          <Row>
            <NumField label={`Numbers above are for (${unitWord(unit, 2)})`} value={per} onChange={setPer} style={{ flex: 1 }} />
            <NumField label={`You had (${unitWord(unit, 2)})`} value={ate} onChange={setAte} style={{ flex: 1 }} />
          </Row>
          {scaled ? (
            <Text style={{ color: C.primary, fontWeight: '600' }}>
              Will log {qtyLabel(Number(ate), unit)}: {tot(cal, 0)} kcal, P {tot(p)}, C {tot(c)}, F {tot(f)}
            </Text>
          ) : null}
        </View>
        <ErrorText>{error}</ErrorText>
        {added ? <Sub style={{ color: C.good, marginBottom: 8 }}>{added}</Sub> : null}
        <Button title={params.id ? 'Save changes' : 'Add food'} onPress={() => save()} loading={busy} />
        {!params.id ? <Button kind="secondary" title="Add and log another" onPress={() => save(true)} disabled={busy} style={{ marginTop: 10 }} /> : null}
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

type Unit = 'serving' | 'piece' | 'cup' | 'oz' | 'g';
const UNITS: Unit[] = ['serving', 'piece', 'cup', 'oz', 'g'];
const UNIT_NAME: Record<Unit, string> = { serving: 'Servings', piece: 'Pieces', cup: 'Cups', oz: 'Ounces', g: 'Grams' };

function unitWord(u: Unit, n: number) {
  if (u === 'oz' || u === 'g') return u;
  return n === 1 ? u : `${u}s`;
}

function qtyLabel(n: number, u: Unit) {
  const v = Math.round(n * 100) / 100;
  return `${v} ${unitWord(u, v)}`;
}

function guessMeal() {
  const h = new Date().getHours();
  if (h < 11) return 'Breakfast';
  if (h < 15) return 'Lunch';
  if (h < 21) return 'Dinner';
  return 'Snack';
}

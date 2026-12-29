import React, { useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useData } from '../../lib/useData';
import { dailyTargets, getFood, getPlanFor } from '../../lib/api';
import { addDays, today } from '../../lib/dates';
import { sum } from '../../lib/stats';
import type { Food, PlanRow } from '../../lib/types';
import { MEALS } from '../../lib/types';
import { errorText, supabase } from '../../lib/supabase';
import { Bar, Button, C, Card, DateField, Empty, ErrorText, H1, H2, ListItem, Row, Screen, Sub } from '../../components/ui';

export default function FoodTab() {
  const { userId, profile, coached } = useAuth();
  const [date, setDate] = useState(today());
  const { data, error, loading, reload } = useData<{ food: Food[]; plan: PlanRow | null; week: Food[] }>(
    async () => {
      const [food, plan, week] = await Promise.all([getFood(userId!, date, date), getPlanFor(userId!, date), getFood(userId!, addDays(date, -6), date)]);
      return { food, plan, week };
    },
    [userId, date],
    { food: [], plan: null, week: [] },
  );
  const targets = dailyTargets(profile, data.plan, date);
  const yesterday = data.week.filter((f) => f.date === addDays(date, -1));
  const [copying, setCopying] = useState(false);
  const [copyError, setCopyError] = useState('');
  async function copyYesterday() {
    setCopying(true);
    setCopyError('');
    const rows = yesterday.map((f) => ({ user_id: userId!, date, meal: f.meal, name: f.name, calories: f.calories, protein: f.protein, carbs: f.carbs, fat: f.fat }));
    const { error: e } = await supabase.from('food_logs').insert(rows);
    setCopying(false);
    if (e) return setCopyError(errorText(e));
    reload();
  }
  const days = new Set(data.week.map((f) => f.date)).size || 1;
  const knownMeals = MEALS as readonly string[];
  const meals = [...MEALS, ...new Set(data.food.map((f) => f.meal).filter((m) => !knownMeals.includes(m)))];

  return (
    <Screen onRefresh={reload} refreshing={loading && data.food.length > 0}>
      <H1>Food</H1>
      <DateField label="Day" value={date} onChange={setDate} />
      <ErrorText>{error}</ErrorText>
      <Card>
        <Bar label="Calories" value={sum(data.food, 'calories')} target={targets.calories} unit="kcal" color={C.accent} />
        <Bar label="Protein" value={sum(data.food, 'protein')} target={targets.protein} unit="g" />
        <Bar label="Carbs" value={sum(data.food, 'carbs')} target={targets.carbs} unit="g" color={C.partner} />
        <Bar label="Fat" value={sum(data.food, 'fat')} target={targets.fat} unit="g" color={C.warn} />
        <Sub>
          {targets.calories ? (coached ? 'Daily targets set by your coach.' : 'Your daily targets. Change them in Settings.') : coached ? 'No targets yet. Your coach sets them, or add them in Settings.' : 'No targets yet. Add them in Me, then Settings.'}
        </Sub>
      </Card>
      <Button title="Add food" onPress={() => router.push({ pathname: '/food-entry', params: { date } })} style={{ marginBottom: 12 }} />
      {meals.map((m) => {
        const items = data.food.filter((f) => f.meal === m);
        if (!items.length) return null;
        return (
          <Card key={m}>
            <H2>
              {m} · {Math.round(sum(items, 'calories'))} kcal
            </H2>
            {items.map((f) => (
              <ListItem
                key={f.id}
                title={f.name || m}
                subtitle={`${Math.round(f.calories)} kcal · P ${f.protein} · C ${f.carbs} · F ${f.fat}`}
                onPress={() => router.push({ pathname: '/food-entry', params: { id: f.id } })}
              />
            ))}
          </Card>
        );
      })}
      {!loading && !data.food.length ? (
        <Card>
          <Empty>Nothing logged for this day yet.</Empty>
          {yesterday.length ? (
            <>
              <Button kind="secondary" title={`Copy yesterday's food (${yesterday.length} items)`} onPress={copyYesterday} loading={copying} style={{ marginTop: 10 }} />
              <Sub style={{ marginTop: 6 }}>Adds the same foods to this day. You can change or delete any of them after.</Sub>
            </>
          ) : null}
          <ErrorText>{copyError}</ErrorText>
        </Card>
      ) : null}
      <Card>
        <H2>Last 7 days, daily average</H2>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Sub>{Math.round(sum(data.week, 'calories') / days)} kcal</Sub>
          <Sub>P {Math.round(sum(data.week, 'protein') / days)} g</Sub>
          <Sub>C {Math.round(sum(data.week, 'carbs') / days)} g</Sub>
          <Sub>F {Math.round(sum(data.week, 'fat') / days)} g</Sub>
        </Row>
        <Sub style={{ marginTop: 4 }}>Averaged over {days} logged day{days === 1 ? '' : 's'}.</Sub>
      </Card>
    </Screen>
  );
}

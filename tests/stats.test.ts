import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sevenDayAverage, mergeWeights } from '../src/lib/stats';
import { weekStart, weekSunday, addDays, dayName } from '../src/lib/dates';
import { countdown } from '../src/lib/countdown';

test('7 day average uses the trailing week', () => {
  const pts = [
    { date: '2027-01-01', value: 150 },
    { date: '2027-01-03', value: 148 },
    { date: '2027-01-08', value: 146 },
  ];
  const avg = sevenDayAverage(pts);
  assert.deepEqual(avg.map((p) => p.value), [150, 149, 147]);
});

test('weigh-ins win over check-in weight on the same day', () => {
  const m = mergeWeights([{ date: '2027-01-03', value: 148 }], [{ date: '2027-01-03', value: 149 }, { date: '2027-01-10', value: 147 }]);
  assert.deepEqual(m, [{ date: '2027-01-03', value: 148 }, { date: '2027-01-10', value: 147 }]);
});

test('weeks run Monday to Sunday', () => {
  assert.equal(weekStart('2026-12-27'), '2026-12-21');
  assert.equal(weekSunday('2026-12-21'), '2026-12-27');
  assert.equal(dayName('2027-04-04'), 'Sun');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('countdowns', () => {
  assert.equal(countdown('2027-04-04', '2026-12-20').days, 105);
  assert.equal(countdown('2027-08-28', '2026-12-20').days, 251);
  assert.equal(countdown('2027-04-04', '2027-04-04').label, 'Today is the day!');
});

test('built-in foods scale by servings and grams', async () => {
  const { FOODS, scaleFood, servingsLabel } = await import('../src/lib/foods');
  const ew = FOODS.find((f) => f.id === 'egg-whites')!;
  const two = scaleFood(ew, { mult: 2, label: servingsLabel(ew, 2) });
  assert.equal(two.name, 'Egg whites (liquid), 2 x 1/2 cup');
  assert.equal(two.calories, 126);
  assert.equal(two.protein, 26.6);
  const g = scaleFood(ew, { mult: 61 / 122, label: '61 g' });
  assert.equal(g.calories, 32);
  // High fiber foods (bread, bars) list fewer calories than their carbs suggest.
  for (const f of FOODS.filter((x) => !x.tags?.includes('fiber'))) {
    const est = f.protein * 4 + f.carbs * 4 + f.fat * 9;
    assert.ok(Math.abs(est - f.kcal) <= Math.max(15, f.kcal * 0.15), `${f.id} calories do not match its macros`);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHistory, pastText, restSeconds } from '../src/lib/history';
import { cleanForSave } from '../src/lib/workoutLog';
import type { Workout } from '../src/lib/types';

const w = (id: string, date: string, sets: { reps: string; weight: string }[]) =>
  ({ id, date, user_id: 'u', title: 'x', kind: 'strength', exercises: [{ name: 'Goblet squat (light)', sets }] }) as unknown as Workout;

test('last time is the newest workout and best is the top weight ever', () => {
  const h = buildHistory([w('a', '2026-12-20', [{ reps: '8', weight: '40' }]), w('b', '2026-12-27', [{ reps: '10', weight: '35' }])]);
  const p = h('goblet squat')!;
  assert.equal(p.date, '2026-12-27');
  assert.equal(p.best, 40);
  assert.equal(pastText(p.sets), '10 x 35');
  assert.equal(buildHistory([w('b', '2026-12-27', [])], 'b')('goblet squat'), undefined);
});

test('rest time comes from the plan', () => {
  assert.equal(restSeconds({ name: 'x', sets: [], planned: '3 x 12, rest 1 min' }), 60);
  assert.equal(restSeconds({ name: 'x', sets: [], planned: '4 x 8, rest 90 sec' }), 90);
  assert.equal(restSeconds({ name: 'x', sets: [], planned: '3 x 8, rest 2-3 min' }), 120);
  assert.equal(restSeconds({ name: 'x', sets: [] }), 90);
});

test('a set with only a tick and no numbers is dropped on save', () => {
  const out = cleanForSave([{ name: 'Row', sets: [{ done: true }, { reps: '10', done: true }] }]);
  assert.equal(out[0].sets.length, 1);
});

import { entryName } from '../src/lib/webBuild';
test('finds the web build name in the page', () => {
  assert.equal(entryName('<script src="/duo-fit/_expo/static/js/web/entry-c5279d48.js" defer>'), 'entry-c5279d48.js');
  assert.equal(entryName('<html></html>'), null);
});

import { offToFood } from '../src/lib/barcode';
test('reads a food label from Open Food Facts', () => {
  const perServing = offToFood('123', {
    status: 1,
    product: { product_name: 'Greek yogurt', brands: 'Fage, Other', serving_size: '170 g', serving_quantity: 170, nutriments: { 'energy-kcal_100g': 59, proteins_100g: 10, carbohydrates_100g: 3.6, fat_100g: 0.4 } },
  })!;
  assert.equal(perServing.name, 'Fage Greek yogurt');
  assert.equal(perServing.kcal, 100);
  assert.equal(perServing.protein, 17);
  assert.equal(perServing.grams, 170);
  const per100 = offToFood('9', { status: 1, product: { product_name: 'Oats', nutriments: { 'energy-kcal_100g': 380, proteins_100g: 13 } } })!;
  assert.equal(per100.serving, '100 g');
  assert.equal(per100.kcal, 380);
  assert.equal(offToFood('9', { status: 0 }), null);
  assert.equal(offToFood('9', { status: 1, product: { product_name: 'Water', nutriments: {} } }), null);
});

import { newWeights, newWorkouts, kindFor, typeLabel } from '../src/lib/health';
test('health import skips what is already in Duo Fit', () => {
  const ws = newWeights(
    [
      { id: 'a', time: '2026-12-28T13:00:00.000Z', lb: 150.04 },
      { id: 'b', time: '2026-12-28T20:00:00.000Z', lb: 151.2 },
      { id: 'c', time: '2026-12-27T13:00:00.000Z', lb: 149 },
    ],
    ['2026-12-27'],
  );
  assert.deepEqual(ws, [{ date: '2026-12-28', weight: 151.2 }]);
  const xs = newWorkouts(
    [
      { id: 'r1', start: '2026-12-28T14:00:00.000Z', end: '2026-12-28T14:32:00.000Z', type: 'RUNNING' },
      { id: 'r2', start: '2026-12-27T14:00:00.000Z', end: '2026-12-27T15:00:00.000Z', type: 'WEIGHTLIFTING' },
    ],
    ['From your health app. [from health: r2]', null],
  );
  assert.equal(xs.length, 1);
  assert.equal(xs[0].duration_min, 32);
  assert.equal(xs[0].kind, 'run');
  assert.equal(xs[0].title, 'Running');
  assert.equal(kindFor('STRENGTH_TRAINING'), 'strength');
  assert.equal(typeLabel('ROWING_MACHINE'), 'Rowing machine');
});

import { newKey, seal, unseal, isKey } from '../src/lib/vault';
test('coach messages round trip and cannot be read without the key', () => {
  const k = newKey();
  assert.ok(isKey(k));
  const s = seal({ messages: [{ text: 'Knee felt fine 💪' }] }, k);
  assert.ok(!s.ct.includes('Knee'));
  assert.deepEqual(unseal(s, k), { messages: [{ text: 'Knee felt fine 💪' }] });
  assert.throws(() => unseal(s, newKey()));
});

import { utf8ToBytes as u8e, bytesToUtf8 as u8d } from '../src/lib/vault';
test('utf8 helpers match the built in encoder', () => {
  const t = 'Hi Cass! Café 💪 ✓ 中文';
  assert.deepEqual(Array.from(u8e(t)), Array.from(new TextEncoder().encode(t)));
  assert.equal(u8d(new TextEncoder().encode(t)), t);
});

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

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanForSave, deviations, guessMode, prefillFromPlan } from '../src/lib/workoutLog';
import { buildCheckinNotes, parseCheckinNotes } from '../src/lib/checkinExtra';
import type { PlanSession } from '../src/lib/plan';

const session: PlanSession = {
  title: 'Run walk + Lower',
  exercises: [
    { name: 'Easy bike', time: '5 min', group: 'Warm up', warmup: true },
    { name: 'Glute bridge', sets: 1, reps: 12, group: 'Warm up', warmup: true },
    { name: 'Run walk intervals', sets: 6, reps: '1 min jog + 2 min walk', group: 'Run' },
    { name: 'Hip thrust', sets: 4, reps: '8-10', weight: 95, group: 'Lower' },
    { name: 'Cable kickback', sets: 2, reps: 12, group: 'Lower' },
    { name: 'Farmers carry', sets: 4, distance: '40 m', weight: '25 to 35 lb', group: 'Lower' },
  ],
};

test('warm ups become one tick box row, runs log time and distance', () => {
  const rows = prefillFromPlan(session);
  assert.equal(rows[0].name, 'Warm up');
  assert.equal(rows[0].mode, 'check');
  assert.match(rows[0].planned ?? '', /Easy bike 5 min; Glute bridge 1 x 12/);
  const run = rows.find((r) => r.name === 'Run walk intervals')!;
  assert.equal(run.mode, 'cardio');
  assert.equal(run.sets.length, 1);
  assert.equal(run.sets[0].weight, '');
  assert.equal(run.planned, '6 x 1 min jog + 2 min walk');
  const thrust = rows.find((r) => r.name === 'Hip thrust')!;
  assert.equal(thrust.mode, 'weights');
  assert.equal(thrust.sets.length, 4);
  assert.equal(thrust.sets[0].weight, '95');
  assert.equal(thrust.sets[0].reps, '');
  assert.equal(guessMode('Farmers carry', session.exercises[5]), 'weights');
  assert.equal(guessMode('Treadmill run'), 'cardio');
  assert.equal(guessMode('Walking lunges'), 'weights');
});

test('swaps, skips and comments are listed for the coach', () => {
  const rows = prefillFromPlan(session);
  rows[0] = { ...rows[0], status: 'changed', comment: 'Danced for 10 minutes' };
  const kick = rows.findIndex((r) => r.name === 'Cable kickback');
  rows[kick] = { ...rows[kick], name: 'Glute kickback machine' };
  const carry = rows.findIndex((r) => r.name === 'Farmers carry');
  rows[carry] = { ...rows[carry], status: 'skipped' };
  rows.push({ name: 'Calf raise', sets: [{ reps: '15' }] });
  const d = deviations(rows).map((x) => x.text);
  assert.deepEqual(d, [
    'Did Warm up differently. Note: Danced for 10 minutes',
    'Swapped Cable kickback for Glute kickback machine.',
    'Skipped Farmers carry.',
    'Added Calf raise.',
  ]);
  const saved = cleanForSave(rows);
  assert.equal(saved.find((r) => r.name === 'Farmers carry')!.sets.length, 0);
  assert.equal(saved.find((r) => r.name === 'Hip thrust')!.sets.length, 4);
  assert.equal(saved.find((r) => r.name === 'Glute kickback machine')!.planned_name, 'Cable kickback');
});

test('check-in extras round trip through notes, old text notes still read', () => {
  const n = buildCheckinNotes({ glutes: 38.5, knee_worst: 3, wins: ' Hit protein ', questions: '' })!;
  assert.deepEqual(parseCheckinNotes(n), { glutes: 38.5, knee_worst: 3, wins: 'Hit protein' });
  assert.deepEqual(parseCheckinNotes('Felt good'), { notes: 'Felt good' });
  assert.equal(buildCheckinNotes({ wins: '  ' }), null);
});

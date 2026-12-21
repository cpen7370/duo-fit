import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePlan, PlanError, targetsForDay, describeExercise } from '../src/lib/plan';

const example = readFileSync(new URL('../docs/examples/week-01.json', import.meta.url), 'utf8');

test('parses the documented example', () => {
  const p = parsePlan(example, 'week-01.json');
  assert.equal(p.week, 1);
  assert.equal(p.start_date, '2026-12-21');
  assert.equal(p.end_date, '2026-12-27');
  assert.equal(p.days.length, 7);
  assert.equal(p.days[0].label, 'Mon');
  assert.equal(p.days[0].sessions[0].exercises[0].name, 'Goblet squat');
  assert.equal(p.days[3].rest, true);
  assert.deepEqual(p.targets, { calories: 1900, protein: 150, carbs: 180, fat: 60, steps: 9000 });
});

test('day targets override week targets', () => {
  const p = parsePlan(example);
  assert.equal(targetsForDay(p, '2026-12-25')?.calories, 2100);
  assert.equal(targetsForDay(p, '2026-12-25')?.protein, 150);
  assert.equal(targetsForDay(p, '2026-12-21')?.calories, 1900);
});

test('infers dates from the week number in the file name and weekday names', () => {
  const p = parsePlan({ days: [{ day: 'Wednesday', workout: 'Run 3 miles' }, { day: 'Monday', exercises: ['Squats'] }] }, 'week-03.json');
  assert.equal(p.start_date, '2027-01-04');
  assert.equal(p.days[0].date, '2027-01-04');
  assert.equal(p.days[0].sessions[0].exercises[0].name, 'Squats');
  assert.equal(p.days[1].date, '2027-01-06');
  assert.equal(p.days[1].sessions[0].title, 'Run 3 miles');
});

test('accepts days as an object keyed by weekday', () => {
  const p = parsePlan({ week: 1, days: { monday: { focus: 'Legs' }, sunday: { focus: 'Rest' } } });
  assert.equal(p.days[0].date, '2026-12-21');
  assert.equal(p.days[1].date, '2026-12-27');
  assert.equal(p.days[1].rest, true);
});

test('friendly errors', () => {
  assert.throws(() => parsePlan('{ bad json'), PlanError);
  assert.throws(() => parsePlan({ days: [] }), /start date/);
  assert.throws(() => parsePlan({ week: 2 }), /no days/);
});

test('removes em dashes from visible text', () => {
  const p = parsePlan({ week: 1, title: 'Base \u2014 week', days: [{ focus: 'Legs \u2014 heavy' }] });
  assert.equal(p.title, 'Base, week');
  assert.equal(p.days[0].focus, 'Legs, heavy');
});

test('describes exercises', () => {
  assert.equal(describeExercise({ name: 'x', sets: 4, reps: 10, weight: 35, rest: '90 s' }), '4 x 10, 35 lb, rest 90 s');
});

test('reads the coach blocks format with day types and guidance', () => {
  const p = parsePlan({
    week: 2,
    start_date: '2026-12-28',
    nutrition: { targets: { training_day: { calories: 2100, protein_g: 150 }, rest_day: { calories: 1900, protein_g: 150 } } },
    days: [
      {
        date: '2026-12-28', title: 'Lower body', day_type: 'training', nutrition_day: 'training_day', est_minutes: 60, focus: ['strength'],
        blocks: [
          { name: 'Warm up', warmup: true, exercises: [{ name: 'Bike', duration_sec: 300 }] },
          { name: 'Main', notes: 'Stop if knee pain goes over 3', exercises: [{ name: 'Split squat', sets: 3, reps: 10, per_side: true, load: '20 lb', swap: 'Step up' }] },
        ],
      },
      { date: '2026-12-29', title: 'Rest', day_type: 'rest', nutrition_day: 'rest_day' },
    ],
    pain_rules: ['Keep knee pain at 3 or below'],
  }, 'week-02.json');
  const d = p.days[0];
  assert.equal(d.sessions.length, 1);
  assert.equal(d.sessions[0].title, 'Lower body');
  assert.equal(d.sessions[0].duration_min, 60);
  const [warm, main] = d.sessions[0].exercises;
  assert.equal(warm.warmup, true);
  assert.equal(warm.time, '5 min');
  assert.equal(main.group, 'Main');
  assert.equal(main.weight, '20 lb');
  assert.match(main.notes ?? '', /Swap: Step up/);
  assert.equal(d.targets?.calories, 2100);
  assert.equal(p.days[1].rest, true);
  assert.equal(p.days[1].targets?.calories, 1900);
});

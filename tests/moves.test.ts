import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, findMove } from '../src/lib/moves/library';
import { bounds, compile, shapesAt } from '../src/lib/moves/figure';

const P = { near: 'a', far: 'b', equip: 'c', equipFill: 'd', pad: 'e', ground: 'f', ball: 'g', text: 'h' };

test('every move has a working animation and plain text', () => {
  const ids = new Set<string>();
  for (const m of MOVES) {
    assert.ok(!ids.has(m.id), `duplicate id ${m.id}`);
    ids.add(m.id);
    assert.ok(m.steps.length >= 2 && m.tips.length && m.avoid.length, m.id);
    const text = [m.name, m.muscles, m.note ?? '', ...m.steps, ...m.tips, ...m.avoid].join(' ');
    assert.ok(!/[\u2013\u2014]/.test(text), `dash in ${m.id}`);
    const c = compile(m.anim);
    assert.ok(c.total > 0, m.id);
    const b = bounds(c);
    assert.ok([b.x, b.y, b.w, b.h].every(Number.isFinite) && b.w > 0 && b.h > 0, m.id);
    for (let i = 0; i < 12; i++) {
      for (const s of shapesAt(c, (c.total * i) / 12, P)) {
        const nums = JSON.stringify(s).match(/-?\d+(\.\d+)?(e-?\d+)?|NaN|null/g) ?? [];
        assert.ok(!nums.includes('NaN') && !nums.includes('null'), `bad shape in ${m.id}`);
      }
    }
  }
});

test('plan exercise names find the right demo', () => {
  const cases: [string, string | undefined][] = [
    ['Single leg glute bridge', 'single-leg-glute-bridge'],
    ['Glute bridge', 'glute-bridge'],
    ['B stance hip thrust', 'b-stance-hip-thrust'],
    ['Barbell or machine hip thrust', 'hip-thrust'],
    ['Seated or lying leg curl', 'leg-curl'],
    ['Incline dumbbell curl', 'incline-curl'],
    ['Banded lateral walk', 'lateral-band-walk'],
    ['Brisk walk', 'walk'],
    ['Easy bike or brisk walk (skip the StairMaster today)', 'bike'],
    ['StairMaster, easy (or bike if the knee is sore)', 'stairmaster'],
    ['Run walk intervals: 1 min easy jog, 2 min walk', 'run'],
    ['Straight arm pulldown', 'straight-arm-pulldown'],
    ['Parallel grip lat pulldown', 'lat-pulldown'],
    ['Rope triceps pushdown', 'triceps-pushdown'],
    ['Seated cable row', 'seated-cable-row'],
    ['Single arm dumbbell row', 'single-arm-row'],
    ['Rower technique pieces', 'rower'],
    ['Sled pull, light, hand over hand rope', 'sled-pull'],
    ['Sled push, light', 'sled-push'],
    ['Wall balls', 'wall-balls'],
    ['Wall sit', 'wall-sit'],
    ['Goblet squat to a box with a 3 second hold', 'goblet-squat-hold'],
    ['Bodyweight squat to a box', 'box-squat'],
    ['Push-up (hands on a bench if needed)', 'push-up'],
    ['Seated calf raise', 'seated-calf-raise'],
    ['Calf stretch on a step', 'calf-stretch'],
    ['Single leg Romanian deadlift (bodyweight)', 'single-leg-rdl'],
    ['Dumbbell Romanian deadlift', 'rdl'],
    ['Side lying leg raise', 'side-lying-leg-raise'],
    ['Seated hip abduction machine', 'hip-abduction'],
    ['Superman', 'superman'],
    ['Banded kickback (band around a low anchor)', 'band-kickback'],
    ['Cable kickback', 'cable-kickback'],
    ['Standing band row', 'band-row'],
    ['Incline push-up (hands on a couch or counter)', 'incline-push-up'],
    ['Lower A', undefined],
  ];
  for (const [name, id] of cases) assert.equal(findMove(name)?.id, id, name);
});


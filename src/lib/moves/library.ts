// Exercise guide: a short animated demo plus plain how-to text for each move.
// Animations are key poses for the figure in ./figure.ts. Order matters for
// matching: more specific names come first.
import type { MoveAnim, Pose, Pt, Prop } from './figure';

export type Move = {
  id: string;
  name: string;
  match: RegExp;
  muscles: string;
  steps: string[];
  tips: string[];
  avoid: string[];
  note?: string;
  anim: MoveAnim;
};

// ---------- pose helpers ----------
const FOOT: Pt = [0.02, 0.08];
const FOOT_B: Pt = [-0.02, 0.08];
const stand = (extra: Pose = {}): Pose => ({
  hip: [0, 0.94],
  a: { torso: 90, uarmN: 268, farmN: 270, uarmF: 272, farmF: 270, footN: 335, footF: 335, ...(extra.a ?? {}) },
  ik: { legN: FOOT, legF: FOOT_B, ...(extra.ik ?? {}) },
  ...(extra.hip ? { hip: extra.hip } : {}),
  ...(extra.p ? { p: extra.p } : {}),
});
const cross = (t: number) => ({ uarmN: t - 140, farmN: t + 10, uarmF: t - 140, farmF: t + 10 });
const toeAnkle = (toe: Pt, foot: number): Pt => [toe[0] - 0.15 * Math.cos((foot * Math.PI) / 180), toe[1] - 0.15 * Math.sin((foot * Math.PI) / 180)];
const handsOnHips = { armN: { rel: 'hip' as const, d: [0.06, 0.1] as Pt }, armF: { rel: 'hip' as const, d: [0.04, 0.1] as Pt } };
const chest = (d: Pt = [0.16, -0.12]) => ({ armN: { rel: 'neck' as const, d }, armF: { rel: 'neck' as const, d: [d[0] - 0.02, d[1]] as Pt } });
const dbs: Prop[] = [
  { kind: 'dumbbell', at: 'wristF', layer: 'back' },
  { kind: 'dumbbell', at: 'wristN', layer: 'front' },
];
const box = (x: number, w: number, h: number): Prop => ({ kind: 'rect', x, y: 0, w, h, r: 0.03 });

// ---------- walking and running cycles ----------
function walkKeys(opts: { stride?: number; ms?: number; arms?: boolean; hip?: number } = {}) {
  const s = opts.stride ?? 0.3;
  const ms = opts.ms ?? 280;
  const hy = opts.hip ?? 0.92;
  const arms = opts.arms ?? true;
  const aF = (fwd: boolean) => (arms ? (fwd ? { u: 292, f: 305 } : { u: 250, f: 262 }) : { u: 268, f: 270 });
  const k = (near: Pt, far: Pt, fn: number, ff: number, nearFwd: boolean, hip: number) => ({
    pose: {
      hip: [0, hip] as Pt,
      ik: { legN: near, legF: far },
      a: { torso: 88, footN: fn, footF: ff, uarmN: aF(!nearFwd).u, farmN: aF(!nearFwd).f, uarmF: aF(nearFwd).u, farmF: aF(nearFwd).f },
    },
    ms,
    ease: 'linear' as const,
  });
  return [
    k([s, 0.1], [-s - 0.02, 0.12], 10, 315, true, hy),
    k([0, 0.08], [0.02, 0.24], 335, 300, false, hy + 0.03),
    k([-s - 0.02, 0.12], [s, 0.1], 315, 10, false, hy),
    k([0.02, 0.24], [0, 0.08], 300, 335, true, hy + 0.03),
  ];
}

function runKeys() {
  const ms = 180;
  const contact = (near: boolean) => {
    const st: Pt = [0.16, 0.1];
    const sw: Pt = [-0.32, 0.48];
    return {
      pose: {
        hip: [0, 0.9] as Pt,
        ik: near ? { legN: st, legF: sw } : { legN: sw, legF: st },
        a: {
          torso: 82,
          footN: near ? 350 : 280,
          footF: near ? 280 : 350,
          uarmN: near ? 235 : 300,
          farmN: near ? 300 : 40,
          uarmF: near ? 300 : 235,
          farmF: near ? 40 : 300,
        },
      },
      ms,
      ease: 'linear' as const,
    };
  };
  const push = (near: boolean) => {
    const st: Pt = [-0.26, 0.12];
    const sw: Pt = [0.08, 0.42];
    return {
      pose: {
        hip: [0, 0.97] as Pt,
        ik: near ? { legN: st, legF: sw } : { legN: sw, legF: st },
        a: { torso: 82, footN: near ? 300 : 330, footF: near ? 330 : 300, uarmN: 268, farmN: near ? 330 : 20, uarmF: 268, farmF: near ? 20 : 330 },
      },
      ms,
      ease: 'linear' as const,
    };
  };
  return [contact(true), push(true), contact(false), push(false)];
}

// ---------- squats ----------
function squatKeys(o: { bottomHip: Pt; torso: number; hold?: number; arms?: 'forward' | 'goblet' | 'shoulders'; feet?: Pt }) {
  const feet = o.feet ?? [0.04, 0.08];
  const arms = o.arms ?? 'forward';
  const armTop = arms === 'forward' ? { a: { uarmN: 270, farmN: 270, uarmF: 272, farmF: 272 } } : arms === 'goblet' ? { ik: chest() } : { ik: chest([0.08, 0.02]) };
  const armBot = arms === 'forward' ? { a: { uarmN: 0, farmN: 0, uarmF: 2, farmF: 2 } } : armTop;
  return [
    { pose: { hip: [0, 0.94] as Pt, a: { torso: 90, footN: 335, footF: 335, ...(armTop.a ?? {}) }, ik: { legN: feet, legF: [feet[0] - 0.03, feet[1]] as Pt, ...(armTop.ik ?? {}) } }, ms: 900, hold: 400 },
    { pose: { hip: o.bottomHip, a: { torso: o.torso, ...(armBot.a ?? {}) }, ik: { ...(armBot.ik ?? {}) } }, ms: 1300, hold: o.hold ?? 300 },
  ];
}

// ---------- the library ----------
export const MOVES: Move[] = [
  // ===== Glutes and hamstrings =====
  {
    id: 'single-leg-glute-bridge',
    name: 'Single leg glute bridge',
    match: /single.?leg (glute )?bridge/i,
    muscles: 'Glutes, hamstrings',
    steps: [
      'Lie on your back, knees bent, feet flat and close to your hips.',
      'Straighten one leg so it points up and out, in line with the other thigh.',
      'Push through the heel of the bent leg and lift your hips until your body is a straight line from shoulder to knee.',
      'Hold 1 second at the top, then lower slowly. Do all reps, then switch legs.',
    ],
    tips: ['Keep your hips level, like a tray that must not tip.', 'Squeeze the glute of the working leg at the top.'],
    avoid: ['Arching your lower back to get higher.', 'Pushing through your toes.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0.08, 0.13], aim: [-0.44, 0.12], ik: { legN: [0.4, 0.08] }, a: { uarmN: 355, farmN: 0, uarmF: 355, farmF: 0, thighF: 50, shinF: 50, footN: 335, footF: 50 } }, ms: 900, hold: 300 },
        { pose: { hip: [0.0, 0.4], aim: [-0.44, 0.12], a: { thighF: 33, shinF: 33 } }, ms: 1000, hold: 900 },
      ],
    },
  },
  {
    id: 'glute-bridge',
    name: 'Glute bridge',
    match: /glute bridge/i,
    muscles: 'Glutes, hamstrings',
    steps: [
      'Lie on your back with knees bent and feet flat, hip width apart, about a foot from your hips.',
      'Rest your arms on the floor beside you.',
      'Push through your heels and lift your hips until your body is a straight line from shoulders to knees.',
      'Squeeze your glutes at the top for 1 to 2 seconds, then lower slowly.',
    ],
    tips: ['Tuck your ribs down so your lower back stays flat.', 'If you feel it in your hamstrings, move your feet a little closer to your hips.'],
    avoid: ['Arching your back at the top.', 'Letting your knees fall in or out.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0.08, 0.13], aim: [-0.44, 0.12], ik: { legN: [0.4, 0.08], legF: [0.38, 0.08] }, a: { uarmN: 355, farmN: 0, uarmF: 355, farmF: 0, footN: 335, footF: 335 } }, ms: 900, hold: 300 },
        { pose: { hip: [0.0, 0.4], aim: [-0.44, 0.12] }, ms: 1000, hold: 1000 },
      ],
    },
  },
  {
    id: 'b-stance-hip-thrust',
    name: 'B stance hip thrust',
    match: /b.?stance/i,
    muscles: 'Glutes (one side at a time), hamstrings',
    steps: [
      'Sit with your upper back against the edge of a bench, a barbell or dumbbell across your hips.',
      'Put your working foot flat under your knee. Move the other foot forward so only its heel touches the floor.',
      'Push through the working heel and lift your hips until your body is flat from shoulders to knees.',
      'Pause, then lower with control. Do all reps, then switch sides.',
    ],
    tips: ['About 80% of your weight goes through the working leg.', 'Keep your chin tucked and eyes looking forward.'],
    avoid: ['Pushing with the front heel.', 'Arching your lower back at the top.'],
    anim: {
      view: 'side',
      props: [box(-0.85, 0.45, 0.42), { kind: 'plate', at: 'hip', dy: 0.15, layer: 'back' }],
      keys: [
        { pose: { hip: [-0.01, 0.22], aim: [-0.45, 0.5], a: { head: 140, footN: 335, footF: 40 }, ik: { legN: [0.5, 0.08], legF: [0.75, 0.1], armN: { rel: 'hip', d: [0.15, 0.1] }, armF: { rel: 'hip', d: [0.15, 0.1] } } }, ms: 1000, hold: 300 },
        { pose: { hip: [0.07, 0.5], aim: [-0.45, 0.5], a: { head: 160 } }, ms: 900, hold: 900 },
      ],
    },
  },
  {
    id: 'hip-thrust',
    name: 'Hip thrust',
    match: /hip thrust/i,
    muscles: 'Glutes, hamstrings',
    steps: [
      'Sit on the floor with the bottom of your shoulder blades against the edge of a bench. Roll a padded bar over your hips (or use the machine).',
      'Plant your feet flat, hip width apart, so your shins are straight up and down at the top.',
      'Tuck your chin, keep your ribs down and push through your heels to lift your hips until your body is flat like a table.',
      'Squeeze your glutes for 1 second at the top, then lower until your hips are a few inches off the floor.',
    ],
    tips: ['Your upper back pivots on the bench; it does not slide.', 'If your knees hurt, move your feet a little further out and keep your shins vertical.'],
    avoid: ['Arching your lower back to lift higher.', 'Feet too close to your hips, which puts the load on your knees.'],
    anim: {
      view: 'side',
      props: [box(-0.85, 0.45, 0.42), { kind: 'plate', at: 'hip', dy: 0.15, layer: 'back' }],
      keys: [
        { pose: { hip: [-0.01, 0.22], aim: [-0.45, 0.5], a: { head: 140, footN: 335, footF: 335 }, ik: { legN: [0.5, 0.08], legF: [0.48, 0.08], armN: { rel: 'hip', d: [0.15, 0.1] }, armF: { rel: 'hip', d: [0.15, 0.1] } } }, ms: 1000, hold: 300 },
        { pose: { hip: [0.07, 0.5], aim: [-0.45, 0.5], a: { head: 160 } }, ms: 900, hold: 900 },
      ],
    },
  },
  {
    id: 'hip-extension-45',
    name: '45 degree hip extension',
    match: /hip extension|back extension|hyperextension/i,
    muscles: 'Glutes, hamstrings, lower back',
    steps: [
      'Set the pad so its top sits just below your hip bones. Hook your heels under the foot pads.',
      'Cross your arms over your chest. Start with your body in a straight line.',
      'Bend at the hips and lower your chest toward the floor with a slightly rounded upper back.',
      'Squeeze your glutes to lift back up to a straight line. Stop there; do not lean back.',
    ],
    tips: ['For glute focus, turn your toes out a little and push your hips into the pad.', 'Move slowly, 2 seconds down and 2 seconds up.'],
    avoid: ['Swinging up fast.', 'Arching past a straight line at the top.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'line', from: [-0.62, 0.12], to: [0.0, 0.82], style: 'bar', layer: 'back' },
        { kind: 'rect', x: -0.68, y: 0.08, w: 0.16, h: 0.05, tone: 'dark' },
        { kind: 'rect', x: 0.0, y: 0.76, w: 0.13, h: 0.2, r: 0.04, tone: 'pad', layer: 'front' },
      ],
      keys: [
        { pose: { hip: [0, 0.95], a: { torso: 45, thighN: 230, shinN: 230, thighF: 230, shinF: 230, footN: 320, footF: 320, ...cross(45) } }, ms: 900, hold: 400 },
        { pose: { hip: [0, 0.95], a: { torsoL: 285, torsoU: 295, head: 300, ...cross(290) } }, ms: 1300, hold: 200 },
      ],
    },
  },
  {
    id: 'single-leg-rdl',
    name: 'Single leg Romanian deadlift (bodyweight)',
    match: /single.?leg.*(romanian|rdl|deadlift)/i,
    muscles: 'Hamstrings, glutes, balance',
    note: 'Hold a wall, chair or counter with one hand for balance. That is not cheating.',
    steps: [
      'Stand on one leg with a soft bend in that knee. Lightly hold a wall or chair.',
      'Push your hips back and tip your chest forward, letting the other leg float straight back behind you.',
      'Keep your back flat and your hips level, like your body is a seesaw. Stop when you feel a stretch in the back of the standing leg.',
      'Squeeze your glute to stand back up tall. Do all reps on one side, then switch.',
    ],
    tips: ['Go slowly: 3 seconds down, 1 second up.', 'Your back leg and chest move together as one piece.'],
    avoid: ['Rounding your back to reach lower.', 'Letting the hip of the lifted leg twist open toward the ceiling.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.62, y: 0, w: 0.06, h: 1.0, tone: 'dark' }],
      keys: [
        { pose: stand({ a: { uarmF: 272, farmF: 272 }, ik: { legN: [0.03, 0.08], legF: [-0.02, 0.1], armN: [0.62, 0.98] } }), ms: 900, hold: 400 },
        { pose: { hip: [-0.12, 0.9], a: { torso: 10, footF: 270 }, ik: { legF: [-0.98, 0.72], armN: [0.62, 0.98] } }, ms: 1600, hold: 400 },
      ],
    },
  },
  {
    id: 'rdl',
    name: 'Dumbbell Romanian deadlift',
    match: /romanian|\brdl\b|stiff.?leg/i,
    muscles: 'Hamstrings, glutes',
    steps: [
      'Stand tall with feet hip width apart, a dumbbell in each hand in front of your thighs.',
      'Soften your knees slightly and keep them there.',
      'Push your hips straight back and let the dumbbells slide down your thighs, keeping your back flat.',
      'Stop when you feel a strong stretch in your hamstrings (around mid shin), then drive your hips forward to stand tall.',
    ],
    tips: ['Think "hips back", not "chest down".', 'Keep the weights close to your legs the whole time.'],
    avoid: ['Rounding your back to reach lower.', 'Bending your knees into a squat.'],
    anim: {
      view: 'side',
      props: dbs,
      keys: [
        { pose: stand({ ik: { legN: [0.03, 0.08], legF: [0.01, 0.08] } }), ms: 900, hold: 400 },
        { pose: { hip: [-0.2, 0.86], a: { torso: 20, uarmN: 272, farmN: 272, uarmF: 274, farmF: 274 } }, ms: 1500, hold: 200 },
      ],
    },
  },
  {
    id: 'hip-hinge',
    name: 'Bodyweight hip hinge',
    match: /hip hinge|good ?morning/i,
    muscles: 'Hamstrings, glutes (practice move)',
    steps: [
      'Stand with feet hip width apart and hands on your hips.',
      'Soften your knees slightly.',
      'Push your hips back as if closing a car door with your bottom, letting your chest tip forward with a flat back.',
      'When you feel your hamstrings stretch, squeeze your glutes and stand tall.',
    ],
    tips: ['Your shins stay nearly vertical.', 'Keep your neck in line with your back.'],
    avoid: ['Squatting down instead of pushing hips back.', 'Rounding your back.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { ...stand(), ik: { legN: [0.03, 0.08], legF: [0.01, 0.08], ...handsOnHips } }, ms: 900, hold: 400 },
        { pose: { hip: [-0.2, 0.86], a: { torso: 25 } }, ms: 1300, hold: 300 },
      ],
    },
  },
  {
    id: 'pull-through',
    name: 'Cable pull-through',
    match: /pull.?through/i,
    muscles: 'Glutes, hamstrings',
    steps: [
      'Attach a rope to a low cable. Face away from the machine and hold the rope between your legs.',
      'Walk forward two big steps and stand with feet a bit wider than hips.',
      'Push your hips back and let the rope pull your hands back between your legs, back flat.',
      'Squeeze your glutes and drive your hips forward to stand tall. Arms just hold on.',
    ],
    tips: ['This is a hinge, not a squat: hips go back, knees only soften.', 'Stand tall at the top without leaning back.'],
    avoid: ['Pulling with your arms.', 'Rounding your back at the bottom.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: -1.05, y: 0, w: 0.2, h: 1.9, tone: 'equip' }, { kind: 'line', from: [-0.86, 0.15], to: 'wristN', style: 'rope', layer: 'back' }],
      keys: [
        { pose: { ...stand(), ik: { legN: [0.06, 0.08], legF: [0.02, 0.08], armN: [0.1, 0.82], armF: [0.08, 0.82] } }, ms: 900, hold: 400 },
        { pose: { hip: [-0.18, 0.84], a: { torso: 25 }, ik: { armN: [-0.04, 0.42], armF: [-0.06, 0.42] } }, ms: 1300, hold: 200 },
      ],
    },
  },
  {
    id: 'leg-curl',
    name: 'Lying leg curl',
    match: /leg curl/i,
    muscles: 'Hamstrings',
    steps: [
      'Lie face down on the machine with your knees just past the end of the pad.',
      'Set the ankle pad so it sits just above your heels. Hold the handles.',
      'Curl your heels toward your glutes as far as you can.',
      'Pause, then lower slowly over 2 to 3 seconds.',
    ],
    tips: ['Keep your hips pressed into the pad.', 'For a seated machine, the same rules apply: pad above the heels, slow on the way back.'],
    avoid: ['Lifting your hips to swing the weight up.', 'Letting the weight drop.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'rect', x: -0.38, y: 0.44, w: 1.02, h: 0.1, tone: 'pad' },
        { kind: 'rect', x: -0.3, y: 0, w: 0.06, h: 0.44, tone: 'dark' },
        { kind: 'rect', x: 0.52, y: 0, w: 0.06, h: 0.44, tone: 'dark' },
        { kind: 'ball', at: 'ankleN', dx: -0.02, dy: 0.08, size: 0.55, layer: 'front' },
      ],
      keys: [
        { pose: { hip: [0, 0.62], a: { torso: 0, head: 5, thighN: 180, shinN: 180, thighF: 180, shinF: 180, footN: 260, footF: 260, uarmN: 285, farmN: 330, uarmF: 285, farmF: 330 } }, ms: 900, hold: 300 },
        { pose: { a: { shinN: 75, shinF: 75, footN: 170, footF: 170 } }, ms: 900, hold: 400 },
      ],
    },
  },
  {
    id: 'machine-glute-kickback',
    name: 'Machine glute kickback',
    match: /(machine|glute) kickback|kickback machine/i,
    muscles: 'Glutes',
    steps: [
      'Stand on the platform and hold the handles. Put the pad behind the working leg (heel or back of the calf).',
      'Lean forward slightly from the hips with a flat back.',
      'Push the pad back and up with your heel until your hip is fully open. Squeeze your glute.',
      'Return slowly until your foot is under you. Finish all reps, then switch legs.',
    ],
    tips: ['Your hips stay square to the machine.', 'A small range done well beats a big swing.'],
    avoid: ['Arching your lower back to push further.', 'Twisting your hips open.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'rect', x: 0.42, y: 0, w: 0.2, h: 1.6, tone: 'equip' },
        { kind: 'ball', at: 'ankleN', dx: -0.06, dy: 0.04, size: 0.5, layer: 'front' },
      ],
      keys: [
        { pose: { hip: [0, 0.92], a: { torso: 72, thighN: 272, shinN: 268, footN: 335, footF: 335 }, ik: { legF: [0.0, 0.08], armN: [0.42, 1.08], armF: [0.4, 1.08] } }, ms: 800, hold: 300 },
        { pose: { a: { thighN: 215, shinN: 225, footN: 300 } }, ms: 900, hold: 500 },
      ],
    },
  },
  {
    id: 'band-kickback',
    name: 'Banded kickback',
    match: /band(ed)?\b.*kickback|kickback.*band/i,
    muscles: 'Glutes',
    note: 'Shown with the band tied around a door hinge or table leg near the floor. A loop around both ankles works too.',
    steps: [
      'Loop a band around a sturdy low anchor (a closed door hinge side or a heavy table leg) and around the ankle of your working leg. Face the anchor and hold a wall or chair.',
      'Stand on the other leg with a soft knee and lean forward slightly.',
      'Kick the working leg back and slightly up, leading with your heel, until you feel your glute squeeze. Pause for 1 second.',
      'Bring it back under you slowly. Do all reps, then switch legs.',
    ],
    tips: ['Step further from the anchor to make it harder.', 'Keep the working knee almost straight and the toes pointing down.'],
    avoid: ['Swinging the leg.', 'Arching your lower back.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.5, y: 0, w: 0.06, h: 1.95, tone: 'equip' }, { kind: 'line', from: [0.5, 0.12], to: 'ankleN', style: 'band', layer: 'back' }],
      keys: [
        { pose: { hip: [0, 0.92], a: { torso: 72, thighN: 272, shinN: 268, footN: 320, footF: 335 }, ik: { legF: [0.0, 0.08], armN: [0.5, 1.08], armF: [0.48, 1.08] } }, ms: 800, hold: 300 },
        { pose: { a: { thighN: 215, shinN: 222, footN: 290 } }, ms: 900, hold: 500 },
      ],
    },
  },
  {
    id: 'cable-kickback',
    name: 'Cable kickback',
    match: /kickback/i,
    muscles: 'Glutes',
    steps: [
      'Strap an ankle cuff to a low cable and to the ankle of your working leg. Face the machine and hold it.',
      'Stand on the other leg with a soft knee and lean forward slightly.',
      'Kick the working leg back and slightly up, leading with your heel, until you feel your glute squeeze.',
      'Bring it back under you slowly. Do all reps, then switch legs.',
    ],
    tips: ['Keep the working knee almost straight and the toes pointing down.', 'Stop when your hips want to twist or your back wants to arch.'],
    avoid: ['Swinging the leg.', 'Arching your lower back.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.42, y: 0, w: 0.2, h: 1.9, tone: 'equip' }, { kind: 'line', from: [0.43, 0.12], to: 'ankleN', style: 'cable', layer: 'back' }],
      keys: [
        { pose: { hip: [0, 0.92], a: { torso: 72, thighN: 272, shinN: 268, footN: 320, footF: 335 }, ik: { legF: [0.0, 0.08], armN: [0.42, 1.08], armF: [0.4, 1.08] } }, ms: 800, hold: 300 },
        { pose: { a: { thighN: 215, shinN: 222, footN: 290 } }, ms: 900, hold: 500 },
      ],
    },
  },
  {
    id: 'side-lying-leg-raise',
    name: 'Side lying leg raise',
    match: /side.?lying|side leg raise/i,
    muscles: 'Side of the glutes (glute medius)',
    note: 'Shown from the front. The top leg is the dark one. Your home swap for the hip abduction machine.',
    steps: [
      'Lie on your side with your legs straight and stacked. Rest your head on your bottom arm.',
      'Turn your top toes slightly down toward the floor.',
      'Lift the top leg up about a foot, leading with your heel, then pause for 1 second.',
      'Lower slowly. Do all reps, then roll over and do the other side.',
    ],
    tips: ['You should feel it on the side of your hip, not the front of your thigh.', 'Small and slow beats high and fast.'],
    avoid: ['Rolling your hips back toward the floor.', 'Swinging the leg forward as it lifts.'],
    anim: {
      view: 'front',
      keys: [
        { pose: { hip: [0, 0.17], a: { torso: 180, head: 180, thighN: 0, shinN: 0, thighF: 0, shinF: 0, footN: 80, footF: 80, uarmF: 180, farmF: 180, uarmN: 340, farmN: 340 } }, ms: 900, hold: 400 },
        { pose: { a: { thighN: 32, shinN: 32, footN: 112 } }, ms: 900, hold: 600 },
      ],
    },
  },
  {
    id: 'superman',
    name: 'Superman',
    match: /superman|prone (back )?extension/i,
    muscles: 'Lower and upper back, glutes',
    note: 'Your home back exercise while the gym is closed.',
    steps: [
      'Lie face down with your arms stretched out in front of you and your legs straight.',
      'Squeeze your glutes and gently lift your arms, chest and legs a few inches off the floor.',
      'Keep looking at the floor so your neck stays long. Hold for 2 seconds.',
      'Lower slowly and relax for a second before the next rep.',
    ],
    tips: ['A small lift done slowly is plenty.', 'Breathe out as you lift.'],
    avoid: ['Cranking your head up to look forward.', 'Lifting so high that your lower back pinches.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [-0.05, 0.1], a: { torso: 0, head: 0, thighN: 180, shinN: 180, thighF: 181, shinF: 181, footN: 180, footF: 181, uarmN: 0, farmN: 0, uarmF: 1, farmF: 1 } }, ms: 900, hold: 500 },
        { pose: { a: { torsoL: 4, torsoU: 14, head: 14, thighN: 172, shinN: 172, thighF: 173, shinF: 173, footN: 172, footF: 173, uarmN: 16, farmN: 16, uarmF: 17, farmF: 17 } }, ms: 900, hold: 2000 },
      ],
    },
  },
  {
    id: 'hip-abduction',
    name: 'Seated hip abduction machine',
    match: /abduction/i,
    muscles: 'Side of the glutes (glute medius)',
    note: 'Shown from the front.',
    steps: [
      'Sit tall with your back against the pad. Put the pads on the outside of your knees.',
      'Hold the handles and brace your stomach.',
      'Push your knees out as far as you can, pause and squeeze.',
      'Let your knees come back in slowly, without letting the weights touch.',
    ],
    tips: ['Lean forward a little from the hips to feel the top of the glutes more.', 'Control the way back in, 2 to 3 seconds.'],
    avoid: ['Bouncing the weight.', 'Sliding your hips forward on the seat.'],
    anim: {
      view: 'front',
      props: [
        { kind: 'rect', x: -0.26, y: 0.55, w: 0.52, h: 0.75, tone: 'pad' },
        { kind: 'rect', x: -0.32, y: 0.46, w: 0.64, h: 0.1, tone: 'equip' },
        { kind: 'rect', x: 0.03, y: 0.36, w: 0.06, h: 0.2, tone: 'dark', follow: 'kneeN', layer: 'front' },
        { kind: 'rect', x: -0.09, y: 0.36, w: 0.06, h: 0.2, tone: 'dark', follow: 'kneeF', layer: 'front' },
      ],
      keys: [
        { pose: { hip: [0, 0.62], len: { thighN: 0.6, thighF: 0.6 }, a: { torso: 90, thighN: 288, thighF: 252, shinN: 272, shinF: 268, uarmN: 285, farmN: 275, uarmF: 255, farmF: 265 } }, ms: 900, hold: 300 },
        { pose: { a: { thighN: 335, thighF: 205, shinN: 292, shinF: 248 } }, ms: 900, hold: 500 },
      ],
    },
  },
  {
    id: 'hip-adduction',
    name: 'Seated hip adduction machine',
    match: /adduction/i,
    muscles: 'Inner thighs',
    note: 'Shown from the front.',
    steps: [
      'Sit tall with the pads on the inside of your knees. Set it so the start feels like a gentle stretch, not a strain.',
      'Hold the handles and brace your stomach.',
      'Squeeze your knees together, pause for 1 second.',
      'Let your knees open slowly back to the start.',
    ],
    tips: ['Keep your back on the pad the whole time.', 'Slow on the way out.'],
    avoid: ['Starting too wide.', 'Letting the weights slam.'],
    anim: {
      view: 'front',
      props: [
        { kind: 'rect', x: -0.26, y: 0.55, w: 0.52, h: 0.75, tone: 'pad' },
        { kind: 'rect', x: -0.32, y: 0.46, w: 0.64, h: 0.1, tone: 'equip' },
        { kind: 'rect', x: -0.09, y: 0.36, w: 0.06, h: 0.2, tone: 'dark', follow: 'kneeN', layer: 'front' },
        { kind: 'rect', x: 0.03, y: 0.36, w: 0.06, h: 0.2, tone: 'dark', follow: 'kneeF', layer: 'front' },
      ],
      keys: [
        { pose: { hip: [0, 0.62], len: { thighN: 0.6, thighF: 0.6 }, a: { torso: 90, thighN: 335, thighF: 205, shinN: 292, shinF: 248, uarmN: 285, farmN: 275, uarmF: 255, farmF: 265 } }, ms: 900, hold: 300 },
        { pose: { a: { thighN: 288, thighF: 252, shinN: 272, shinF: 268 } }, ms: 900, hold: 500 },
      ],
    },
  },
  {
    id: 'pallof-press',
    name: 'Pallof press',
    match: /pallof/i,
    muscles: 'Deep core, obliques',
    note: 'The cable pulls from your side, so your body has to resist twisting.',
    steps: [
      'Set a cable at chest height. Stand side on to it, feet hip width, and hold the handle at your chest with both hands.',
      'Step away until you feel the cable pulling you toward the machine.',
      'Brace your stomach and press your hands straight out in front of your chest.',
      'Hold 2 seconds without letting your body twist, then bring your hands back. Do both sides.',
    ],
    tips: ['Squeeze your glutes and keep your hips square.', 'Breathe out as you press.'],
    avoid: ['Letting your arms drift toward the machine.', 'Twisting your shoulders.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'rect', x: -0.85, y: 0, w: 0.16, h: 2.0, tone: 'equip' },
        { kind: 'rect', x: -0.72, y: 1.18, w: 0.06, h: 0.06, tone: 'dark' },
        { kind: 'line', from: [-0.66, 1.21], to: 'wristN', style: 'cable', layer: 'back' },
      ],
      keys: [
        { pose: { hip: [0, 0.9], a: { torso: 90, footN: 335, footF: 335 }, ik: { legN: [0.12, 0.08], legF: [-0.12, 0.08], ...chest([0.14, -0.16]) } }, ms: 700, hold: 400 },
        { pose: { ik: chest([0.55, -0.16]) }, ms: 900, hold: 1500 },
      ],
    },
  },
  {
    id: 'lateral-band-walk',
    name: 'Banded lateral walk',
    match: /lateral (band )?walk|band(ed)? (lateral|side) walk|monster walk/i,
    muscles: 'Side of the glutes',
    note: 'Shown from the front. Walk the same number of steps back the other way.',
    steps: [
      'Put a small loop band just above your knees (or around your ankles for harder).',
      'Stand with feet hip width, knees slightly bent, hips back a little, hands on hips.',
      'Step sideways with one foot, then bring the other foot most of the way in. Keep tension on the band.',
      'Take 10 steps one way, then 10 steps back.',
    ],
    tips: ['Stay low the whole time, like you are walking under a low ceiling.', 'Push your knees out against the band.'],
    avoid: ['Letting your knees cave in.', 'Bobbing up and down.'],
    anim: (() => {
      const keys = [];
      for (let i = 0; i < 3; i++) {
        const x = i * 0.22;
        keys.push(
          { pose: { hip: [x, 0.84] as Pt, a: { torso: 90 }, ik: { legN: [x + 0.2, 0.08] as Pt, legF: [x - 0.2, 0.08] as Pt, armN: { rel: 'hip' as const, d: [0.17, 0.08] as Pt }, armF: { rel: 'hip' as const, d: [-0.17, 0.08] as Pt } }, bend: { legF: -1 as const, armN: 1 as const, armF: -1 as const } }, ms: i === 0 ? 1 : 350, hold: i === 0 ? 300 : 0 },
          { pose: { hip: [x + 0.08, 0.85] as Pt, ik: { legN: [x + 0.36, 0.17] as Pt } }, ms: 300 },
          { pose: { hip: [x + 0.12, 0.84] as Pt, ik: { legN: [x + 0.42, 0.08] as Pt } }, ms: 250 },
          { pose: { hip: [x + 0.2, 0.85] as Pt, ik: { legF: [x + 0.08, 0.15] as Pt } }, ms: 300 },
        );
      }
      keys.push({ pose: { hip: [0.66, 0.84] as Pt, ik: { legN: [0.86, 0.08] as Pt, legF: [0.46, 0.08] as Pt } }, ms: 300, hold: 400 });
      return {
        view: 'front' as const,
        props: [{ kind: 'line' as const, from: 'kneeN' as const, to: 'kneeF' as const, style: 'band' as const, layer: 'front' as const }],
        keys,
      };
    })(),
  },

  // ===== Squats and lunges =====
  {
    id: 'goblet-squat-hold',
    name: 'Goblet squat to a box with a 3 second hold',
    match: /goblet.*(hold|pause)|(hold|pause).*goblet/i,
    muscles: 'Quads, glutes',
    steps: [
      'Hold one dumbbell upright against your chest, elbows pointing down. Stand in front of a box, feet a bit wider than hips.',
      'Sit back and down until you lightly touch the box. Do not relax onto it.',
      'Hold that bottom position for 3 seconds, chest up, weight in your whole foot.',
      'Push through your feet to stand tall.',
    ],
    tips: ['Knees travel in the direction of your toes.', 'A higher box is fine while your knee settles; lower it over the weeks.'],
    avoid: ['Plopping down on the box.', 'Knees caving inward.'],
    anim: {
      view: 'side',
      props: [box(-0.5, 0.33, 0.45), { kind: 'dumbbell', at: 'wristN', dx: 0.03, layer: 'front', size: 0.9 }],
      keys: squatKeys({ bottomHip: [-0.2, 0.55], torso: 68, hold: 3000, arms: 'goblet' }),
    },
  },
  {
    id: 'goblet-squat',
    name: 'Goblet squat to a box',
    match: /goblet|smith.*squat|squat.*high box/i,
    muscles: 'Quads, glutes',
    steps: [
      'Hold one dumbbell upright against your chest (or use a Smith machine bar across your upper back). Stand in front of a box.',
      'Feet a bit wider than hips, toes slightly out.',
      'Sit back and down until you lightly touch the box, chest up.',
      'Push through your whole foot to stand tall.',
    ],
    tips: ['Touch the box, do not sit and relax.', 'If your knee bothers you, use a higher box.'],
    avoid: ['Knees caving inward.', 'Rising onto your toes.'],
    anim: {
      view: 'side',
      props: [box(-0.5, 0.33, 0.5), { kind: 'dumbbell', at: 'wristN', dx: 0.03, layer: 'front', size: 0.9 }],
      keys: squatKeys({ bottomHip: [-0.2, 0.6], torso: 70, arms: 'goblet' }),
    },
  },
  {
    id: 'squat-to-chair',
    name: 'Squat to a chair',
    match: /squat to a chair|chair squat/i,
    muscles: 'Quads, glutes',
    steps: [
      'Stand in front of a sturdy chair, feet a bit wider than hips.',
      'Reach your arms forward and sit your hips back and down to the chair.',
      'Touch the seat lightly, then push through your feet to stand up tall.',
    ],
    tips: ['Keep your chest up and weight in your heels and mid foot.', 'Go slow on the way down.'],
    avoid: ['Dropping onto the chair.', 'Knees caving in.'],
    anim: {
      view: 'side',
      props: [box(-0.55, 0.38, 0.46), { kind: 'rect', x: -0.6, y: 0, w: 0.06, h: 0.95, tone: 'equip' }],
      keys: squatKeys({ bottomHip: [-0.22, 0.56], torso: 62 }),
    },
  },
  {
    id: 'box-squat',
    name: 'Bodyweight squat to a box',
    match: /squat/i,
    muscles: 'Quads, glutes',
    steps: [
      'Stand in front of a box or bench, feet a bit wider than hips, toes slightly out.',
      'Reach your arms forward as you sit your hips back and down.',
      'Lightly touch the box, then push through your whole foot to stand tall.',
    ],
    tips: ['Knees follow your toes.', 'Keep your chest proud.'],
    avoid: ['Sitting down and relaxing on the box.', 'Heels lifting.'],
    anim: {
      view: 'side',
      props: [box(-0.5, 0.33, 0.45)],
      keys: squatKeys({ bottomHip: [-0.22, 0.55], torso: 62 }),
    },
  },
  {
    id: 'wall-sit',
    name: 'Wall sit',
    match: /wall sit/i,
    muscles: 'Quads',
    steps: [
      'Stand with your back against a wall and walk your feet out about two feet.',
      'Slide down until your knees are bent about 90 degrees, or higher if your knee complains.',
      'Keep your back flat on the wall, knees over ankles, and hold.',
      'Slide back up to finish.',
    ],
    tips: ['Weight in your heels.', 'Breathe steadily through the hold.'],
    avoid: ['Knees drifting past your toes.', 'Resting your hands on your thighs.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: -0.42, y: 0, w: 0.1, h: 1.95, tone: 'equip' }],
      keys: [
        { pose: { hip: [-0.22, 0.82], a: { torso: 90, uarmN: 268, farmN: 268, uarmF: 268, farmF: 268, footN: 335, footF: 335 }, ik: { legN: [0.22, 0.08], legF: [0.2, 0.08] } }, ms: 900, hold: 300 },
        { pose: { hip: [-0.22, 0.5] }, ms: 1300, hold: 3000 },
      ],
    },
  },
  {
    id: 'split-squat-hold',
    name: 'Split squat hold',
    match: /split squat/i,
    muscles: 'Quads, glutes',
    steps: [
      'Stand in a long stride: one foot forward, the back foot on its toes.',
      'Lower straight down until both knees are bent, back knee a few inches off the floor.',
      'Hold there with your chest tall and front heel down.',
      'Push through the front foot to stand. Switch legs.',
    ],
    tips: ['Most of your weight sits on the front leg.', 'Hips square to the front.'],
    avoid: ['Front knee caving in.', 'Leaning forward over the front knee.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [-0.16, 0.8], a: { torso: 88, footN: 320, footF: 335 }, ik: { legF: [0.08, 0.08], legN: [-0.7, 0.14], ...handsOnHips } }, ms: 900, hold: 300 },
        { pose: { hip: [-0.18, 0.66] }, ms: 1100, hold: 2500 },
      ],
    },
  },
  {
    id: 'reverse-lunge',
    name: 'Reverse lunge',
    match: /reverse lunge|sandbag lunge|lunge/i,
    muscles: 'Quads, glutes',
    note: 'Shown with a short range. Go deeper only when it feels good on your knee.',
    steps: [
      'Stand tall with feet hip width and hands on your hips.',
      'Take a long step back with one foot and land on the ball of that foot.',
      'Lower until both knees are bent, front shin close to vertical.',
      'Push through your front heel to step back to standing. Alternate legs.',
    ],
    tips: ['Most of your weight stays in the front heel.', 'Keep your torso tall.'],
    avoid: ['Front knee caving in.', 'Slamming the back knee down.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { ...stand(), ik: { legN: [0.04, 0.08], legF: [0.04, 0.08], ...handsOnHips } }, ms: 900, hold: 400 },
        { pose: { hip: [-0.07, 0.88], ik: { legN: [-0.36, 0.22] }, a: { footN: 320 } }, ms: 450 },
        { pose: { hip: [-0.16, 0.68], ik: { legN: [-0.74, 0.14] } }, ms: 700, hold: 300 },
        { pose: { hip: [-0.07, 0.88], ik: { legN: [-0.36, 0.22] } }, ms: 600 },
      ],
    },
  },

  // ===== Upper body =====
  {
    id: 'shoulder-press',
    name: 'Seated dumbbell shoulder press',
    match: /shoulder press|overhead press|military press/i,
    muscles: 'Shoulders, triceps',
    steps: [
      'Set a bench upright. Sit with your back against it, feet flat, a dumbbell in each hand at shoulder height, palms forward.',
      'Brace your stomach and keep your ribs down.',
      'Press the dumbbells straight up until your arms are almost straight overhead.',
      'Lower slowly back to shoulder height.',
    ],
    tips: ['Elbows sit slightly in front of your body, not flared straight out.', 'Keep your back on the pad.'],
    avoid: ['Arching your lower back to push the weight up.', 'Clanking the dumbbells together at the top.'],
    anim: {
      view: 'side',
      props: [box(-0.4, 0.42, 0.45), { kind: 'rect', x: -0.44, y: 0.45, w: 0.07, h: 0.85, tone: 'pad' }, ...dbs],
      keys: [
        { pose: { hip: [-0.17, 0.52], a: { torso: 88, uarmN: 285, farmN: 85, uarmF: 287, farmF: 87, footN: 335, footF: 335 }, ik: { legN: [0.3, 0.08], legF: [0.28, 0.08] } }, ms: 1100, hold: 300 },
        { pose: { a: { uarmN: 86, farmN: 88, uarmF: 88, farmF: 90 } }, ms: 900, hold: 300 },
      ],
    },
  },
  {
    id: 'incline-push-up',
    name: 'Push-up with hands on a bench',
    match: /push.?up.*(bench|incline)|incline push/i,
    muscles: 'Chest, shoulders, triceps, core',
    steps: [
      'Put your hands on the edge of a bench, a bit wider than your shoulders.',
      'Walk your feet back until your body is a straight line from head to heels.',
      'Bend your elbows and lower your chest to the bench edge, elbows angled back about 45 degrees.',
      'Push the bench away to straighten your arms.',
    ],
    tips: ['Squeeze your glutes to keep your hips in line.', 'The higher the surface, the easier it is.'],
    avoid: ['Letting your hips sag.', 'Flaring your elbows straight out to the sides.'],
    anim: {
      view: 'side',
      props: [box(0.42, 0.45, 0.45)],
      keys: [
        { pose: { hip: [0.068, 0.616], aim: [0.5, 0.94], a: { footN: 310, footF: 310 }, ik: { legN: [-0.62, 0.1], legF: [-0.63, 0.1], armN: [0.6, 0.47], armF: [0.58, 0.47] } }, ms: 900, hold: 200 },
        { pose: { hip: [0.182, 0.411], aim: [0.667, 0.6] }, ms: 1100, hold: 200 },
      ],
    },
  },
  {
    id: 'push-up',
    name: 'Push-up',
    match: /push.?up/i,
    muscles: 'Chest, shoulders, triceps, core',
    steps: [
      'Start in a high plank: hands under your shoulders, body straight from head to heels.',
      'Bend your elbows and lower your chest toward the floor, elbows angled back about 45 degrees.',
      'Go as low as you can while keeping your body straight.',
      'Push the floor away to straighten your arms.',
    ],
    tips: ['Too hard? Put your hands on a bench, or drop to your knees.', 'Squeeze your glutes and stomach the whole time.'],
    avoid: ['Hips sagging or piking up.', 'Head dropping toward the floor.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0.015, 0.396], aim: [0.5, 0.56], a: { footN: 300, footF: 300 }, ik: { legN: [-0.8, 0.12], legF: [-0.81, 0.12], armN: [0.5, 0.03], armF: [0.48, 0.03] } }, ms: 900, hold: 200 },
        { pose: { hip: [0.058, 0.183], aim: [0.576, 0.22] }, ms: 1100, hold: 150 },
      ],
    },
  },
  {
    id: 'lateral-raise',
    name: 'Dumbbell lateral raise',
    match: /lateral raise|side raise/i,
    muscles: 'Side of the shoulders',
    note: 'Shown from the front.',
    steps: [
      'Stand tall with a light dumbbell in each hand at your sides, elbows slightly bent.',
      'Raise your arms out to the sides until your hands reach shoulder height.',
      'Pause for 1 second, then lower slowly over 2 to 3 seconds.',
    ],
    tips: ['Lead with your elbows, like pouring water out of a jug.', 'Use a weight you can control; this is a small muscle.'],
    avoid: ['Shrugging your shoulders up to your ears.', 'Swinging your body to lift the weight.'],
    anim: {
      view: 'front',
      props: dbs,
      keys: [
        { pose: { hip: [0, 0.94], a: { torso: 90, uarmN: 282, farmN: 280, uarmF: 258, farmF: 260 }, ik: { legN: [0.12, 0.08], legF: [-0.12, 0.08] } }, ms: 1300, hold: 300 },
        { pose: { a: { uarmN: 6, farmN: 2, uarmF: 174, farmF: 178 } }, ms: 900, hold: 400 },
      ],
    },
  },
  {
    id: 'rear-delt-fly',
    name: 'Reverse pec deck or cable rear delt fly',
    match: /rear delt|reverse pec|reverse fly/i,
    muscles: 'Back of the shoulders, upper back',
    note: 'Shown from behind.',
    steps: [
      'Sit facing the pad of the pec deck (set to reverse fly), or stand between two cables at chest height.',
      'Hold the handles with arms straight out in front of you at shoulder height.',
      'Sweep your arms out to the sides in a wide arc until they are in line with your body.',
      'Pause, then bring them back slowly.',
    ],
    tips: ['Keep a soft bend in your elbows that does not change.', 'Think "hands out wide", not "squeeze the shoulder blades hard".'],
    avoid: ['Shrugging.', 'Using momentum to swing the handles.'],
    anim: {
      view: 'front',
      props: [{ kind: 'rect', x: -0.32, y: 0.46, w: 0.64, h: 0.1, tone: 'equip' }],
      keys: [
        { pose: { hip: [0, 0.62], len: { thighN: 0.6, thighF: 0.6, uarmN: 0.12, farmN: 0.12, uarmF: 0.12, farmF: 0.12 }, a: { torso: 90, thighN: 288, thighF: 252, shinN: 272, shinF: 268, uarmN: 0, farmN: 0, uarmF: 180, farmF: 180 } }, ms: 1100, hold: 300 },
        { pose: { len: { uarmN: 1, farmN: 1, uarmF: 1, farmF: 1 }, a: { uarmN: 2, farmN: 358, uarmF: 178, farmF: 182 } }, ms: 900, hold: 400 },
      ],
    },
  },
  {
    id: 'band-pull-apart',
    name: 'Band pull-apart',
    match: /pull.?apart/i,
    muscles: 'Upper back, back of the shoulders',
    note: 'Shown from the front. At the start your arms point straight at you.',
    steps: [
      'Stand tall holding a light band in both hands, arms straight out in front at shoulder height, hands shoulder width apart.',
      'Pull the band apart by moving your hands out to the sides until the band touches your chest.',
      'Pause, then let your hands come back together slowly.',
    ],
    tips: ['Keep your arms straight and at shoulder height.', 'Ribs down, do not lean back.'],
    avoid: ['Shrugging.', 'Bending your elbows to make it easier.'],
    anim: {
      view: 'front',
      props: [{ kind: 'line', from: 'wristN', to: 'wristF', style: 'band', layer: 'front' }],
      keys: [
        { pose: { hip: [0, 0.94], len: { uarmN: 0.12, farmN: 0.12, uarmF: 0.12, farmF: 0.12 }, a: { torso: 90, uarmN: 0, farmN: 0, uarmF: 180, farmF: 180 }, ik: { legN: [0.12, 0.08], legF: [-0.12, 0.08] } }, ms: 1000, hold: 300 },
        { pose: { len: { uarmN: 1, farmN: 1, uarmF: 1, farmF: 1 } }, ms: 800, hold: 500 },
      ],
    },
  },
  {
    id: 'triceps-pushdown',
    name: 'Rope triceps pushdown',
    match: /push.?down/i,
    muscles: 'Triceps',
    steps: [
      'Attach a rope to a high cable. Hold the ends with palms facing each other.',
      'Stand close, lean forward slightly and pin your elbows to your sides.',
      'Push the rope down until your arms are straight, spreading the ends apart at the bottom.',
      'Let your forearms come back up slowly. Elbows stay still.',
    ],
    tips: ['Only your forearms move.', 'Squeeze the back of your arms at the bottom.'],
    avoid: ['Elbows drifting forward.', 'Leaning your body weight onto the rope.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.42, y: 0, w: 0.22, h: 2.05, tone: 'equip' }, { kind: 'line', from: [0.44, 1.95], to: 'wristN', style: 'rope', layer: 'front' }],
      keys: [
        { pose: { hip: [0, 0.92], a: { torso: 82, uarmN: 266, farmN: 18, uarmF: 268, farmF: 18, footN: 335, footF: 335 }, ik: { legN: [0.06, 0.08], legF: [-0.06, 0.08] } }, ms: 1000, hold: 300 },
        { pose: { a: { farmN: 278, farmF: 280 } }, ms: 700, hold: 300 },
      ],
    },
  },
  {
    id: 'face-pull',
    name: 'Rope face pull',
    match: /face pull/i,
    muscles: 'Back of the shoulders, upper back',
    steps: [
      'Set a rope on a cable at face height. Hold the ends with thumbs pointing back toward you.',
      'Step back until your arms are straight, feet staggered for balance.',
      'Pull the rope toward your face, spreading the ends apart and driving your elbows out and back.',
      'Finish with your hands beside your ears, then straighten your arms slowly.',
    ],
    tips: ['Elbows stay high, level with your shoulders.', 'Squeeze between your shoulder blades at the end.'],
    avoid: ['Leaning back to pull.', 'Letting your elbows drop to your sides.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.82, y: 0, w: 0.2, h: 2.05, tone: 'equip' }, { kind: 'line', from: [0.83, 1.52], to: 'wristN', style: 'rope', layer: 'front' }],
      keys: [
        { pose: { hip: [0, 0.92], a: { torso: 92, footN: 335, footF: 335 }, ik: { legN: [0.15, 0.08], legF: [-0.15, 0.08], armN: [0.62, 1.44], armF: [0.6, 1.44] } }, ms: 1000, hold: 300 },
        { pose: { len: { uarmN: 0.6, uarmF: 0.6 }, a: { uarmN: 170, farmN: 60, uarmF: 170, farmF: 62 } }, ms: 800, hold: 500 },
      ],
    },
  },
  {
    id: 'straight-arm-pulldown',
    name: 'Straight arm pulldown',
    match: /straight.?arm/i,
    muscles: 'Lats, core',
    steps: [
      'Set a cable high with a bar or rope. Stand facing it, step back and hinge forward slightly.',
      'Hold the handle with straight arms out in front, at about head height.',
      'Keeping your arms straight, sweep the handle down to your thighs.',
      'Let it rise back up slowly.',
    ],
    tips: ['This is the move to practise when there is no SkiErg.', 'Keep your ribs down and your back flat.'],
    avoid: ['Bending your elbows into a pushdown.', 'Rocking your body.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.78, y: 0, w: 0.2, h: 2.05, tone: 'equip' }, { kind: 'line', from: [0.79, 1.92], to: 'wristN', style: 'cable', layer: 'front' }],
      keys: [
        { pose: { hip: [0, 0.9], a: { torso: 72, footN: 335, footF: 335 }, ik: { legN: [0.06, 0.08], legF: [-0.04, 0.08], armN: [0.55, 1.72], armF: [0.53, 1.72] } }, ms: 1100, hold: 200 },
        { pose: { ik: { armN: [0.24, 0.85], armF: [0.22, 0.85] } }, ms: 800, hold: 300 },
      ],
    },
  },
  {
    id: 'lat-pulldown',
    name: 'Lat pulldown',
    match: /pull.?down/i,
    muscles: 'Lats, upper back, biceps',
    steps: [
      'Sit with your thighs snug under the pad. Hold the handle (a parallel grip has palms facing each other).',
      'Lean back slightly with your chest up.',
      'Pull the handle down to your upper chest, driving your elbows down toward your back pockets.',
      'Let your arms straighten all the way up slowly.',
    ],
    tips: ['Think "elbows down", not "hands down".', 'Pause for a moment with the handle at your chest.'],
    avoid: ['Swinging your body back to move the weight.', 'Pulling the bar behind your neck.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'rect', x: 0.52, y: 0, w: 0.14, h: 2.1, tone: 'equip' },
        box(-0.32, 0.42, 0.45),
        { kind: 'rect', x: 0.12, y: 0.66, w: 0.24, h: 0.08, r: 0.04, tone: 'pad', layer: 'front' },
        { kind: 'line', from: [0.3, 1.95], to: 'wristN', style: 'cable', layer: 'back' },
      ],
      keys: [
        { pose: { hip: [-0.08, 0.52], a: { torso: 100, footN: 335, footF: 335 }, ik: { legN: [0.38, 0.08], legF: [0.36, 0.08], armN: [0.22, 1.7], armF: [0.2, 1.7] } }, ms: 1100, hold: 200 },
        { pose: { ik: { armN: { rel: 'neck', d: [0.16, -0.12] }, armF: { rel: 'neck', d: [0.14, -0.12] } } }, ms: 800, hold: 400 },
      ],
    },
  },
  {
    id: 'band-row',
    name: 'Standing band row',
    match: /band(ed)? row|row.*\bband\b/i,
    muscles: 'Upper back, lats, biceps',
    note: 'Shown with the band anchored in a closed door at chest height. Wrapping it around a post or sturdy railing works too.',
    steps: [
      'Anchor the middle of the band at chest height, for example with a door anchor in a closed door. Hold one end in each hand.',
      'Step back until the band is a little tight with your arms straight. Stand tall with a soft bend in your knees.',
      'Pull your hands to your lower ribs, driving your elbows back past your body.',
      'Squeeze your shoulder blades together for 1 second, then let your arms straighten slowly.',
    ],
    tips: ['Step further back to make it harder.', 'Lead with your elbows and keep your shoulders down.'],
    avoid: ['Leaning back to pull.', 'Shrugging your shoulders up.', 'Anchoring the band in a door that opens toward you.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.78, y: 0, w: 0.06, h: 2.0, tone: 'equip' }, { kind: 'line', from: [0.78, 1.25], to: 'wristN', style: 'band', layer: 'front' }],
      keys: [
        { pose: stand({ a: { torso: 88 }, ik: { legN: [0.12, 0.08], legF: [-0.12, 0.08], armN: { rel: 'neck', d: [0.55, -0.12] }, armF: { rel: 'neck', d: [0.53, -0.12] } } }), ms: 1000, hold: 200 },
        { pose: { ik: { armN: { rel: 'mid', d: [0.16, 0.06] }, armF: { rel: 'mid', d: [0.14, 0.06] } } }, ms: 800, hold: 500 },
      ],
    },
  },
  {
    id: 'seated-cable-row',
    name: 'Seated cable row',
    match: /seated (cable )?row|cable row/i,
    muscles: 'Upper back, lats, biceps',
    steps: [
      'Sit with your feet on the platform and knees slightly bent. Hold the handle with straight arms.',
      'Sit tall with your chest up.',
      'Pull the handle to your belly button, driving your elbows back past your body.',
      'Squeeze your shoulder blades together, then let your arms straighten slowly.',
    ],
    tips: ['Your torso stays almost still; a small lean is fine.', 'Lead with your elbows.'],
    avoid: ['Rocking back and forth to move the weight.', 'Shrugging your shoulders.'],
    anim: {
      view: 'side',
      props: [
        box(-0.62, 0.55, 0.38),
        { kind: 'rect', x: 0.56, y: 0.04, w: 0.06, h: 0.42, tone: 'dark' },
        { kind: 'rect', x: 0.62, y: 0, w: 0.2, h: 0.9, tone: 'equip' },
        { kind: 'line', from: [0.6, 0.3], to: 'wristN', style: 'cable', layer: 'back' },
      ],
      keys: [
        { pose: { hip: [-0.2, 0.47], a: { torso: 80, footN: 70, footF: 70 }, ik: { legN: [0.46, 0.2], legF: [0.45, 0.2], armN: { rel: 'neck', d: [0.56, -0.12] }, armF: { rel: 'neck', d: [0.54, -0.12] } } }, ms: 1100, hold: 200 },
        { pose: { a: { torso: 94 }, ik: { armN: { rel: 'mid', d: [0.15, 0.02] }, armF: { rel: 'mid', d: [0.13, 0.02] } } }, ms: 800, hold: 400 },
      ],
    },
  },
  {
    id: 'single-arm-row',
    name: 'Single arm dumbbell row',
    match: /(single|one).?arm.*row|dumbbell row/i,
    muscles: 'Lats, upper back, biceps',
    steps: [
      'Put one knee and the same side hand on a flat bench. The other foot stays on the floor.',
      'Hold a dumbbell in your free hand with your arm hanging straight down. Back flat, like a table top.',
      'Pull the dumbbell up toward your hip, elbow close to your side.',
      'Lower it slowly until your arm is straight. Do all reps, then switch sides.',
    ],
    tips: ['Pull toward your hip, not your chest.', 'Keep your shoulders level; do not twist to lift.'],
    avoid: ['Jerking the weight up.', 'Rounding your back.'],
    anim: {
      view: 'side',
      props: [box(-0.75, 1.2, 0.47), { kind: 'dumbbell', at: 'wristN', layer: 'front' }],
      keys: [
        { pose: { hip: [-0.25, 0.92], a: { torso: 5, thighF: 270, shinF: 180, footF: 180, footN: 335, uarmN: 270, farmN: 270 }, ik: { legN: [-0.12, 0.08], armF: [0.3, 0.5] } }, ms: 1100, hold: 200 },
        { pose: { ik: { armN: { rel: 'mid', d: [0.08, -0.06] } } }, ms: 800, hold: 400 },
      ],
    },
  },
  {
    id: 'incline-curl',
    name: 'Incline dumbbell curl',
    match: /curl/i,
    muscles: 'Biceps',
    steps: [
      'Set a bench to about 60 degrees. Sit back with a dumbbell in each hand, arms hanging straight down.',
      'Keep your upper arms still and pointing at the floor.',
      'Curl the dumbbells up toward your shoulders, palms facing up.',
      'Lower slowly all the way until your arms are straight.',
    ],
    tips: ['The stretch at the bottom is the point of this curl; go all the way down.', 'Keep your head and back on the bench.'],
    avoid: ['Swinging your elbows forward.', 'Lifting your shoulders off the bench.'],
    anim: {
      view: 'side',
      props: [box(-0.42, 0.47, 0.42), { kind: 'rect', x: -0.42, y: 0.42, w: 0.08, h: 0.92, tone: 'pad', angle: 30 }, ...dbs],
      keys: [
        { pose: { hip: [-0.12, 0.5], a: { torso: 118, uarmN: 268, farmN: 268, uarmF: 270, farmF: 270, footN: 335, footF: 335 }, ik: { legN: [0.38, 0.08], legF: [0.36, 0.08] } }, ms: 1300, hold: 300 },
        { pose: { a: { farmN: 75, farmF: 77 } }, ms: 900, hold: 300 },
      ],
    },
  },
  {
    id: 'dead-hang',
    name: 'Dead hang',
    match: /dead hang|hang from/i,
    muscles: 'Grip, shoulders, lats',
    steps: [
      'Grab a pull-up bar with hands a bit wider than your shoulders, palms facing away.',
      'Step off the box or bench so you hang with straight arms.',
      'Gently pull your shoulders down away from your ears, without bending your elbows.',
      'Hold, breathing steadily, then step back down.',
    ],
    tips: ['Use a box to get up and down; do not drop.', 'Keep your legs still and your stomach lightly braced.'],
    avoid: ['Swinging.', 'Letting go suddenly.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: -0.62, y: 0, w: 0.07, h: 2.32, tone: 'dark' }, { kind: 'line', from: [-0.58, 2.24], to: [0.02, 2.24], style: 'bar', layer: 'back' }],
      keys: [
        { pose: { hip: [0, 1.15], a: { torso: 90, thighN: 272, shinN: 270, thighF: 270, shinF: 268, footN: 300, footF: 300 }, ik: { armN: [0.01, 2.24], armF: [0.0, 2.24] } }, ms: 800, hold: 600 },
        { pose: { hip: [0, 1.21] }, ms: 700, hold: 2000 },
      ],
    },
  },

  // ===== Core =====
  {
    id: 'hollow-hold',
    name: 'Hollow hold',
    match: /hollow/i,
    muscles: 'Abs, deep core',
    steps: [
      'Lie on your back with arms overhead and legs straight.',
      'Press your lower back flat into the floor.',
      'Lift your shoulders, arms and legs a few inches off the floor, making a shallow banana shape.',
      'Hold while breathing. If your back lifts, bend your knees or bring your arms to your sides.',
    ],
    tips: ['Lower back stays glued to the floor; that is the whole exercise.', 'Easier version: knees bent and arms by your sides.'],
    avoid: ['Lower back arching off the floor.', 'Holding your breath.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0.1, 0.1], a: { torso: 180, head: 180, thighN: 0, shinN: 0, thighF: 0, shinF: 0, footN: 80, footF: 80, uarmN: 180, farmN: 180, uarmF: 180, farmF: 180 } }, ms: 900, hold: 500 },
        { pose: { a: { torsoL: 178, torsoU: 163, head: 150, thighN: 18, shinN: 18, thighF: 18, shinF: 18, uarmN: 165, farmN: 165, uarmF: 165, farmF: 165 } }, ms: 900, hold: 2500 },
      ],
    },
  },
  {
    id: 'dead-bug',
    name: 'Dead bug',
    match: /dead.?bug/i,
    muscles: 'Deep core',
    steps: [
      'Lie on your back. Arms point at the ceiling, knees bent at 90 degrees above your hips.',
      'Press your lower back into the floor.',
      'Slowly lower one arm overhead and the opposite leg toward the floor, stopping just above it.',
      'Bring them back, then switch sides. Breathe out as you lower.',
    ],
    tips: ['Slow is better. 3 seconds out, 3 seconds back.', 'Only go as low as you can keep your back flat.'],
    avoid: ['Back arching off the floor.', 'Rushing.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0.1, 0.1], a: { torso: 180, head: 180, uarmN: 90, farmN: 90, uarmF: 92, farmF: 92, thighN: 90, shinN: 0, thighF: 92, shinF: 2, footN: 80, footF: 80 } }, ms: 900, hold: 300 },
        { pose: { a: { uarmN: 172, farmN: 172, thighF: 14, shinF: 14 } }, ms: 1400, hold: 400 },
        { pose: { a: { uarmN: 90, farmN: 90, thighF: 92, shinF: 2 } }, ms: 1100, hold: 300 },
        { pose: { a: { uarmF: 172, farmF: 172, thighN: 14, shinN: 14 } }, ms: 1400, hold: 400 },
      ],
    },
  },
  {
    id: 'side-plank',
    name: 'Side plank',
    match: /side plank/i,
    muscles: 'Obliques, side of the glutes',
    steps: [
      'Lie on your side with your elbow under your shoulder and legs stacked.',
      'Lift your hips until your body is a straight line from head to feet.',
      'Hold, breathing steadily. Lower gently, then do the other side.',
    ],
    tips: ['Easier version: bottom knee on the floor.', 'Push the floor away with your forearm.'],
    avoid: ['Hips sagging or sticking back.', 'Shoulder creeping up to your ear.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [-0.02, 0.1], aim: [0.5, 0.32], a: { uarmN: 268, farmN: 0, uarmF: 196, farmF: 196, footN: 300, footF: 300 }, ik: { legN: [-0.85, 0.08], legF: [-0.86, 0.1] } }, ms: 900, hold: 400 },
        { pose: { hip: [0.0, 0.23] }, ms: 900, hold: 2500 },
      ],
    },
  },
  {
    id: 'bird-dog',
    name: 'Bird dog',
    match: /bird.?dog/i,
    muscles: 'Deep core, glutes, back',
    steps: [
      'Start on hands and knees: hands under shoulders, knees under hips, back flat.',
      'Reach one arm forward and the opposite leg straight back until both are level with your body.',
      'Hold for 2 seconds without your hips tipping, then bring them back.',
      'Switch sides.',
    ],
    tips: ['Imagine a glass of water on your lower back.', 'Push the heel back rather than lifting the leg high.'],
    avoid: ['Arching your back to lift the leg higher.', 'Hips rotating open.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0, 0.55], a: { torso: 0, head: 5, thighN: 270, shinN: 180, footN: 180, thighF: 270, shinF: 180, footF: 180 }, ik: { armN: [0.49, 0.03], armF: [0.48, 0.03] } }, ms: 900, hold: 300 },
        { pose: { a: { uarmN: 3, farmN: 3, thighF: 181, shinF: 181, footF: 185 } }, ms: 1000, hold: 1000 },
        { pose: { a: { thighF: 270, shinF: 180, footF: 180 }, ik: { armN: [0.49, 0.03] } }, ms: 900, hold: 300 },
        { pose: { a: { uarmF: 3, farmF: 3, thighN: 181, shinN: 181, footN: 185 } }, ms: 1000, hold: 1000 },
        { pose: { a: { thighN: 270, shinN: 180, footN: 180 }, ik: { armF: [0.48, 0.03] } }, ms: 900 },
      ],
    },
  },
  {
    id: 'cat-cow',
    name: 'Cat cow',
    match: /cat.?cow/i,
    muscles: 'Spine mobility',
    steps: [
      'Start on hands and knees, hands under shoulders and knees under hips.',
      'Breathe in: let your belly drop, lift your chest and look forward (cow).',
      'Breathe out: round your back up toward the ceiling and tuck your chin (cat).',
      'Move slowly between the two with your breath.',
    ],
    tips: ['Move one segment of your spine at a time.', 'Keep your arms straight.'],
    avoid: ['Forcing either end range.', 'Rushing.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0, 0.55], a: { torso: 0, head: 0, thighN: 270, shinN: 180, footN: 180, thighF: 270, shinF: 180, footF: 180 }, ik: { armN: [0.49, 0.03], armF: [0.48, 0.03] } }, ms: 900, hold: 200 },
        { pose: { a: { torsoL: 345, torsoU: 15, head: 40 } }, ms: 1300, hold: 600 },
        { pose: { a: { torsoL: 22, torsoU: 338, head: 300 } }, ms: 1600, hold: 600 },
      ],
    },
  },

  // ===== Mobility =====
  {
    id: 'worlds-greatest-stretch',
    name: "World's greatest stretch",
    match: /greatest stretch/i,
    muscles: 'Hips, hamstrings, upper back',
    steps: [
      'Step into a long lunge and put both hands on the floor inside your front foot. Back knee off the floor.',
      'Drop your inside elbow toward your front instep and hold for a breath.',
      'Put the hand back down, then rotate and reach that same arm up to the ceiling, eyes following your hand.',
      'Bring it down, step back and switch sides.',
    ],
    tips: ['Keep the back leg long and strong.', 'Move slowly and breathe out into each position.'],
    avoid: ['Letting the front knee cave in.', 'Rushing the twist.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [-0.05, 0.42], a: { torso: 15, footN: 335, footF: 320 }, ik: { legN: [0.5, 0.08], legF: [-0.8, 0.16], armN: [0.4, 0.03], armF: [0.38, 0.03] } }, ms: 900, hold: 500 },
        { pose: { a: { torso: 8 }, ik: { armN: [0.3, 0.12] } }, ms: 900, hold: 800 },
        { pose: { a: { torso: 15 }, ik: { armN: [0.4, 0.03] } }, ms: 700 },
        { pose: { a: { uarmN: 92, farmN: 92, torsoU: 40 } }, ms: 1100, hold: 1200 },
        { pose: { a: { torsoU: 15 }, ik: { armN: [0.4, 0.03] } }, ms: 900 },
      ],
    },
  },
  {
    id: 'leg-swings',
    name: 'Leg swings',
    match: /leg swing/i,
    muscles: 'Hip mobility',
    note: 'Shown front to back. For side to side, face the wall and swing across your body.',
    steps: [
      'Stand next to a wall or rack and hold it for balance.',
      'Swing your outside leg forward and back in a relaxed arc, standing tall.',
      'Let the swing get a little bigger each time, never forced.',
      'Then face the wall and swing the leg side to side across your body. Do both legs.',
    ],
    tips: ['Keep the standing knee soft.', 'Stay tall; the movement comes from your hip.'],
    avoid: ['Kicking hard to force range.', 'Leaning back.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.42, y: 0, w: 0.06, h: 1.6, tone: 'dark' }],
      keys: [
        { pose: { hip: [0, 0.94], a: { torso: 90, thighN: 330, shinN: 325, footN: 0, uarmF: 272, farmF: 272 }, ik: { legF: [0, 0.08], armN: [0.42, 1.15] } }, ms: 650 },
        { pose: { a: { thighN: 222, shinN: 228, footN: 300 } }, ms: 650 },
      ],
    },
  },
  {
    id: 'a-march',
    name: 'A march',
    match: /\ba.?march|^march/i,
    muscles: 'Running drill: hip flexors, posture',
    note: 'Shown in place. Move forward slowly as you march.',
    steps: [
      'Stand tall on the balls of your feet.',
      'Drive one knee up to hip height with the toes pulled up, and swing the opposite arm forward, elbow bent.',
      'Step down under your hip and drive the other knee up.',
      'March forward slowly with a tall posture for the set distance.',
    ],
    tips: ['Tall like a puppet on a string.', 'Foot lands under your hip, not out in front.'],
    avoid: ['Leaning back.', 'Rushing; this is about position.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0, 0.97], a: { torso: 90, thighN: 0, shinN: 272, footN: 5, uarmF: 320, farmF: 60, uarmN: 225, farmN: 290, footF: 315 }, ik: { legF: [0, 0.1] } }, ms: 350, hold: 150 },
        { pose: { hip: [0, 0.96], a: { uarmF: 268, farmF: 268, uarmN: 268, farmN: 268, footN: 320 }, ik: { legN: [0.01, 0.1] } }, ms: 300 },
        { pose: { hip: [0, 0.97], a: { thighF: 0, shinF: 272, footF: 5, uarmN: 320, farmN: 60, uarmF: 225, farmF: 290 } }, ms: 350, hold: 150 },
        { pose: { hip: [0, 0.96], a: { uarmF: 268, farmF: 268, uarmN: 268, farmN: 268, footF: 320 }, ik: { legF: [0.01, 0.1] } }, ms: 300 },
      ],
    },
  },
  {
    id: 'ankle-rocks',
    name: 'Knee to wall ankle rocks',
    match: /ankle rock|knee to wall/i,
    muscles: 'Ankle mobility',
    steps: [
      'Face a wall in a split stance, front toes about a hand width from the wall. Hands on the wall.',
      'Keeping the front heel down, rock your knee forward to touch the wall.',
      'Rock back, then repeat. Move the foot back a little when it gets easy.',
      'Do both sides.',
    ],
    tips: ['Knee travels over your second toe.', 'Heel stays glued to the floor.'],
    avoid: ['Lifting the heel.', 'Letting the knee cave in.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.56, y: 0, w: 0.08, h: 1.9, tone: 'equip' }],
      keys: [
        { pose: { hip: [-0.05, 0.85], a: { torso: 88, footN: 335, footF: 315 }, ik: { legN: [0.26, 0.08], legF: [-0.35, 0.1], armN: [0.54, 1.2], armF: [0.53, 1.2] } }, ms: 800, hold: 300 },
        { pose: { hip: [0.22, 0.73] }, ms: 800, hold: 500 },
      ],
    },
  },
  {
    id: 'couch-stretch',
    name: 'Couch stretch',
    match: /couch stretch/i,
    muscles: 'Front of the hip and thigh',
    steps: [
      'Kneel with your back to a couch or bench, on a pad. Slide one shin up the front of the couch so the top of that foot rests on it.',
      'Step the other foot forward into a half kneel.',
      'Squeeze the glute of the back leg and gently move your hips forward until you feel a stretch in the front of that hip and thigh.',
      'Stay tall and breathe. Switch sides.',
    ],
    tips: ['Gentle is the goal; a 5 out of 10 stretch.', 'Tuck your tailbone under before moving forward.'],
    avoid: ['Arching your lower back.', 'Pain in the knee: move it further from the couch.'],
    anim: {
      view: 'side',
      props: [box(-0.82, 0.52, 0.48), { kind: 'rect', x: -0.38, y: 0, w: 0.24, h: 0.04, tone: 'pad' }],
      keys: [
        { pose: { hip: [-0.22, 0.5], a: { torso: 80, footN: 180, footF: 335 }, ik: { legN: [-0.29, 0.5], legF: [0.42, 0.08], armN: [0.28, 0.52], armF: [0.27, 0.52] } }, ms: 900, hold: 400 },
        { pose: { hip: [-0.12, 0.5], a: { torso: 95 } }, ms: 1300, hold: 1500 },
      ],
    },
  },
  {
    id: 'calf-stretch',
    name: 'Calf stretch on a step',
    match: /calf stretch/i,
    muscles: 'Calves',
    steps: [
      'Stand on the edge of a step with the balls of your feet on it and your heels hanging off. Hold a rail.',
      'Let your heels slowly drop below the step until you feel a stretch in your calves.',
      'Hold, breathing slowly. Keep your knees straight, then try it with a slight knee bend.',
    ],
    tips: ['Lower slowly; do not bounce.', 'Do one leg at a time for a deeper stretch.'],
    avoid: ['Bouncing at the bottom.', 'Letting go of the rail.'],
    anim: {
      view: 'side',
      props: [box(-0.02, 0.62, 0.2), { kind: 'rect', x: 0.5, y: 0.2, w: 0.05, h: 1.0, tone: 'dark' }],
      keys: [
        { pose: { hip: [-0.03, 1.07], a: { torso: 90, footN: 0, footF: 0 }, ik: { legN: [-0.03, 0.21], legF: [-0.04, 0.21], armN: [0.5, 1.12], armF: [0.49, 1.12] } }, ms: 900, hold: 300 },
        { pose: { hip: [-0.03, 0.99], a: { footN: 30, footF: 30 }, ik: { legN: toeAnkle([0.12, 0.21], 30), legF: toeAnkle([0.11, 0.21], 30) } }, ms: 1300, hold: 1500 },
      ],
    },
  },
  {
    id: 'shoulder-pass-through',
    name: 'Band shoulder pass-through',
    match: /pass.?through|dislocat/i,
    muscles: 'Shoulder mobility',
    steps: [
      'Hold a light band or broomstick with a very wide grip, arms straight, in front of your hips.',
      'Keeping your arms straight, raise it up over your head and down behind you.',
      'Bring it back over the top to the front.',
      'If it is hard, widen your grip.',
    ],
    tips: ['Ribs down; do not arch to get it over.', 'Slow and smooth.'],
    avoid: ['Bending your elbows.', 'Forcing it through pain.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0, 0.94], a: { torso: 90, uarmN: 285, farmN: 285, uarmF: 287, farmF: 287, footN: 335, footF: 335 }, ik: { legN: FOOT, legF: FOOT_B } }, ms: 900, hold: 300 },
        { pose: { a: { uarmN: 90, farmN: 90, uarmF: 92, farmF: 92 } }, ms: 1000 },
        { pose: { a: { uarmN: 215, farmN: 215, uarmF: 217, farmF: 217 } }, ms: 1000, hold: 300 },
        { pose: { a: { uarmN: 90, farmN: 90, uarmF: 92, farmF: 92 } }, ms: 1000 },
      ],
    },
  },
  {
    id: 'seated-calf-raise',
    name: 'Seated calf raise',
    match: /calf raise/i,
    muscles: 'Calves (soleus)',
    steps: [
      'Sit in the machine with the pad snug on your lower thighs and the balls of your feet on the block.',
      'Let your heels drop as low as they go for a stretch.',
      'Push up onto your toes as high as you can and pause.',
      'Lower slowly into the stretch again.',
    ],
    tips: ['Pause 1 second at the top and 1 second at the bottom.', 'Full range beats heavy weight.'],
    avoid: ['Bouncing.', 'Short half reps.'],
    anim: {
      view: 'side',
      props: [box(-0.36, 0.44, 0.45), { kind: 'rect', x: 0.38, y: 0, w: 0.26, h: 0.12, tone: 'dark' }, { kind: 'ball', at: 'kneeN', dy: 0.08, size: 0.55, layer: 'front' }],
      keys: [
        { pose: { hip: [-0.02, 0.55], a: { torso: 88, footN: 25, footF: 25 }, ik: { legN: toeAnkle([0.52, 0.13], 25), legF: toeAnkle([0.5, 0.13], 25), armN: [0.3, 0.66], armF: [0.29, 0.66] } }, ms: 1000, hold: 400 },
        { pose: { a: { footN: 330, footF: 330 }, ik: { legN: toeAnkle([0.52, 0.13], 330), legF: toeAnkle([0.5, 0.13], 330) } }, ms: 700, hold: 400 },
      ],
    },
  },
  {
    id: 'tib-raise',
    name: 'Tibialis raise against a wall',
    match: /tibialis|tib raise/i,
    muscles: 'Front of the shins (helps protect knees and ankles)',
    steps: [
      'Lean your back and hips against a wall with your heels about a foot in front of you.',
      'Keep your legs straight.',
      'Lift your toes as high as you can toward your shins, heels staying down.',
      'Lower them slowly. Move your feet further out to make it harder.',
    ],
    tips: ['Squeeze at the top for a second.', 'You will feel a burn in the front of the shin; that is normal.'],
    avoid: ['Slapping the toes down.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: -0.46, y: 0, w: 0.08, h: 1.9, tone: 'equip' }],
      keys: [
        { pose: { hip: [-0.14, 0.85], aim: [-0.3, 1.36], a: { footN: 335, footF: 335, uarmN: 270, farmN: 270, uarmF: 270, farmF: 270 }, ik: { legN: [0.22, 0.08], legF: [0.2, 0.08] } }, ms: 800, hold: 300 },
        { pose: { a: { footN: 40, footF: 40 } }, ms: 600, hold: 400 },
      ],
    },
  },

  // ===== Cardio and HYROX =====
  {
    id: 'stairmaster',
    name: 'StairMaster',
    match: /stair/i,
    muscles: 'Glutes, legs, heart and lungs',
    steps: [
      'Step on and hold the rails lightly for balance only.',
      'Stand tall and place your whole foot on each step.',
      'Climb at a steady pace you can keep for the full time.',
    ],
    tips: ['If your knee is sore, choose the bike instead.', 'Light hands; do not lean on the rails.'],
    avoid: ['Hunching over the console.', 'Stepping only on your toes.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'rect', x: -0.25, y: 0, w: 0.75, h: 0.08, tone: 'dark' },
        { kind: 'rect', x: 0.45, y: 0.08, w: 0.05, h: 1.05, tone: 'dark' },
      ],
      keys: [
        { pose: { hip: [0, 1.0], a: { torso: 86, footN: 340, footF: 330 }, ik: { legN: [0.26, 0.42], legF: [0.0, 0.14], armN: [0.45, 1.08], armF: [0.44, 1.08] } }, ms: 350, ease: 'linear' },
        { pose: { hip: [0, 1.02], ik: { legN: [0.13, 0.28], legF: [0.15, 0.4] } }, ms: 350, ease: 'linear' },
        { pose: { hip: [0, 1.0], ik: { legN: [0.0, 0.14], legF: [0.26, 0.42] } }, ms: 350, ease: 'linear' },
        { pose: { hip: [0, 1.02], ik: { legN: [0.15, 0.4], legF: [0.13, 0.28] } }, ms: 350, ease: 'linear' },
      ],
    },
  },
  {
    id: 'bike',
    name: 'Stationary bike',
    match: /bike|cycl|assault/i,
    muscles: 'Legs, heart and lungs',
    steps: [
      'Set the seat so your knee is slightly bent at the bottom of each pedal stroke.',
      'Hold the handlebars lightly and sit tall with a slight forward lean.',
      'Pedal smoothly at a pace where you can talk in sentences, unless the plan says harder.',
    ],
    tips: ['Seat too low strains the knee; raise it if your knee bends a lot at the bottom.', 'Easy days should feel easy.'],
    avoid: ['Rocking your hips side to side.'],
    anim: (() => {
      const c: Pt = [0.28, 0.32];
      const ped = (a: number): Pt => [c[0] + 0.17 * Math.cos((a * Math.PI) / 180) - 0.04, c[1] + 0.17 * Math.sin((a * Math.PI) / 180) + 0.06];
      const keys = Array.from({ length: 8 }, (_, k) => {
        const an = 90 - 45 * k;
        return { pose: { hip: [-0.08, 0.98] as Pt, a: { torso: 55, footN: 345, footF: 345 }, ik: { legN: ped(an), legF: ped(an + 180), armN: [0.62, 1.12] as Pt, armF: [0.61, 1.12] as Pt }, p: { fly: c } }, ms: 150, ease: 'linear' as const };
      });
      return {
        view: 'side' as const,
        props: [
          { kind: 'rect' as const, x: -0.4, y: 0, w: 1.15, h: 0.06, tone: 'dark' as const },
          { kind: 'line' as const, from: [-0.04, 0.06] as Pt, to: [-0.08, 0.9] as Pt, style: 'bar' as const, layer: 'back' as const },
          { kind: 'line' as const, from: [0.66, 0.06] as Pt, to: [0.62, 1.08] as Pt, style: 'bar' as const, layer: 'back' as const },
          { kind: 'plate' as const, key: 'fly', layer: 'back' as const, size: 0.9 },
          { kind: 'rect' as const, x: -0.22, y: 0.9, w: 0.26, h: 0.05, tone: 'dark' as const, layer: 'back' as const },
        ],
        keys,
      };
    })(),
  },
  {
    id: 'run',
    name: 'Easy jog',
    match: /\brun\b|\bruns\b|running|jog/i,
    muscles: 'Legs, heart and lungs',
    note: 'For run walk intervals: jog for the jog time, then walk briskly for the walk time, and repeat.',
    steps: [
      'Stand tall with a slight lean forward from the ankles.',
      'Take short, quick steps that land under your hips, not out in front.',
      'Arms swing forward and back, elbows bent about 90 degrees, hands relaxed.',
      'Keep it easy: you should be able to talk in full sentences.',
    ],
    tips: ['Flat ground or a treadmill at 0 to 1% incline.', 'If your knee goes above 3 out of 10, walk instead.'],
    avoid: ['Long strides that land on your heel in front of you.', 'Arms crossing your body.'],
    anim: { view: 'side', scroll: 2.3, keys: runKeys() },
  },
  {
    id: 'farmers-carry',
    name: 'Farmers carry',
    match: /farmer|carry/i,
    muscles: 'Grip, core, shoulders, legs',
    steps: [
      'Stand between two dumbbells or kettlebells. Hinge down with a flat back and grab them.',
      'Stand up tall, shoulders back and down, arms straight by your sides.',
      'Walk with short, quick steps, staying tall and not letting the weights swing.',
      'To finish, stop, hinge and set them down with a flat back.',
    ],
    tips: ['Squeeze the handles hard.', 'Look straight ahead, not at your feet.'],
    avoid: ['Leaning to one side.', 'Shrugging the weights up.'],
    anim: { view: 'side', scroll: 0.87, props: dbs, keys: walkKeys({ stride: 0.25, ms: 300, arms: false }) },
  },
  {
    id: 'walk',
    name: 'Brisk walk',
    match: /walk|treadmill|incline/i,
    muscles: 'Legs, heart and lungs',
    steps: ['Stand tall and look ahead.', 'Swing your arms naturally, opposite arm to opposite leg.', 'Walk at a brisk pace: a bit breathy, but you can still talk.'],
    tips: ['Land on your heel and roll through to your toes.', 'On a treadmill, avoid holding the rails.'],
    avoid: ['Looking down at your phone the whole time.'],
    anim: { view: 'side', scroll: 1.1, keys: walkKeys() },
  },
  {
    id: 'sled-push',
    name: 'Sled push',
    match: /sled push|push.*sled/i,
    muscles: 'Legs, glutes, heart and lungs',
    steps: [
      'Hold the sled poles with straight or slightly bent arms, body leaning forward about 45 degrees.',
      'Drive one knee forward and push the floor back with the other foot, like climbing a hill.',
      'Take short, powerful steps on the balls of your feet. Keep your back flat and head neutral.',
    ],
    tips: ['Lower hands make it easier to lean in.', 'Keep moving; restarting a stopped sled is the hardest part.'],
    avoid: ['Standing too upright.', 'Long, slow strides.'],
    anim: {
      view: 'side',
      scroll: 0.95,
      props: [
        { kind: 'rect', x: 0.55, y: 0.02, w: 0.65, h: 0.22, tone: 'equip' },
        { kind: 'rect', x: 0.6, y: 0.24, w: 0.05, h: 0.86, tone: 'dark' },
      ],
      keys: (() => {
        const k = (n: Pt, f: Pt, fn: number, ff: number) => ({ pose: { hip: [0, 0.78] as Pt, a: { torso: 35, footN: fn, footF: ff }, ik: { legN: n, legF: f, armN: [0.6, 0.96] as Pt, armF: [0.59, 0.96] as Pt } }, ms: 330, ease: 'linear' as const });
        return [k([0.15, 0.1], [-0.48, 0.12], 320, 300), k([-0.15, 0.1], [-0.1, 0.32], 320, 320), k([-0.48, 0.12], [0.15, 0.1], 300, 320), k([-0.1, 0.32], [-0.15, 0.1], 320, 320)];
      })(),
    },
  },
  {
    id: 'sled-pull',
    name: 'Sled pull, hand over hand',
    match: /sled pull|rope pull/i,
    muscles: 'Back, arms, grip, legs',
    note: 'Feet stay planted. Pull the rope in and let it pile up behind you.',
    steps: [
      'Stand facing the sled in an athletic stance: feet wide, knees bent, hips back.',
      'Reach one hand forward and grab the rope, then pull it back to your hip.',
      'Reach with the other hand and pull. Keep alternating, hand over hand, until the sled reaches you.',
    ],
    tips: ['Use your legs and hips, not just your arms.', 'Stay low and keep your back flat.'],
    avoid: ['Standing up tall and pulling only with your arms.', 'Stepping backward.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'rect', x: 1.25, y: 0, w: 0.45, h: 0.28, tone: 'equip' },
        { kind: 'line', from: [1.25, 0.16], to: 'wristN', style: 'rope', layer: 'front' },
        { kind: 'line', from: [1.25, 0.16], to: 'wristF', style: 'rope', layer: 'back' },
      ],
      keys: [
        { pose: { hip: [-0.05, 0.8], a: { torso: 72, footN: 335, footF: 335 }, ik: { legN: [0.25, 0.08], legF: [-0.3, 0.08], armN: [0.55, 1.12], armF: [0.0, 0.85] } }, ms: 500 },
        { pose: { ik: { armN: [0.02, 0.85], armF: [0.55, 1.12] } }, ms: 500 },
      ],
    },
  },
  {
    id: 'skierg',
    name: 'SkiErg',
    match: /ski.?erg/i,
    muscles: 'Lats, core, arms, legs',
    steps: [
      'Stand facing the machine, feet hip width, holding a handle in each hand with arms reaching up.',
      'Pull down by bending at the hips and knees at the same time, arms fairly straight, finishing with hands by your thighs.',
      'Stand back up tall and let the handles return overhead.',
      'Find a smooth rhythm: hips, then arms, then recover.',
    ],
    tips: ['Power comes from the hip hinge, not just the arms.', 'No SkiErg: do the straight arm pulldown on a cable instead.'],
    avoid: ['Squatting straight down.', 'Bending your elbows a lot, like a tricep pushdown.'],
    anim: {
      view: 'side',
      props: [{ kind: 'rect', x: 0.58, y: 0, w: 0.24, h: 2.15, tone: 'equip' }, { kind: 'line', from: [0.6, 2.0], to: 'wristN', style: 'cable', layer: 'front' }],
      keys: [
        { pose: { hip: [0, 0.95], a: { torso: 86, footN: 335, footF: 335 }, ik: { legN: [0.04, 0.08], legF: [0.0, 0.08], armN: [0.32, 1.98], armF: [0.3, 1.98] } }, ms: 900, hold: 150 },
        { pose: { hip: [-0.14, 0.8], a: { torso: 40 }, ik: { armN: [0.3, 0.64], armF: [0.28, 0.64] } }, ms: 500, hold: 150 },
      ],
    },
  },
  {
    id: 'rower',
    name: 'Rowing machine',
    match: /rower|rowing|\brow\b.*technique|\berg\b/i,
    muscles: 'Legs, back, arms, heart and lungs',
    steps: [
      'Strap your feet in. Sit tall, lean slightly forward, arms straight, knees bent, shins near vertical (the catch).',
      'Push with your legs first, keeping your arms straight.',
      'When your legs are almost straight, lean back slightly, then pull the handle to your lower ribs.',
      'Return in reverse: arms out, lean forward, then bend your knees to slide back up.',
    ],
    tips: ['Legs, body, arms on the way out. Arms, body, legs on the way back.', 'The return should take about twice as long as the drive.'],
    avoid: ['Bending your arms early.', 'Hunching your back.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'rect', x: -0.85, y: 0.12, w: 1.6, h: 0.05, tone: 'dark' },
        { kind: 'rect', x: -0.13, y: 0.18, w: 0.26, h: 0.06, tone: 'dark', follow: 'hip' },
        { kind: 'rect', x: 0.72, y: 0.02, w: 0.32, h: 0.5, tone: 'equip' },
        { kind: 'rect', x: 0.6, y: 0.12, w: 0.05, h: 0.3, tone: 'dark' },
        { kind: 'line', from: [0.74, 0.42], to: 'wristN', style: 'cable', layer: 'front' },
      ],
      keys: [
        { pose: { hip: [0.1, 0.3], a: { torso: 68, footN: 60, footF: 60 }, ik: { legN: [0.58, 0.22], legF: [0.57, 0.22], armN: { rel: 'neck', d: [0.53, -0.06] }, armF: { rel: 'neck', d: [0.51, -0.06] } } }, ms: 700, hold: 100 },
        { pose: { hip: [-0.27, 0.3] }, ms: 450 },
        { pose: { a: { torso: 108 }, ik: { armN: { rel: 'mid', d: [0.2, 0.1] }, armF: { rel: 'mid', d: [0.18, 0.1] } } }, ms: 350, hold: 150 },
        { pose: { ik: { armN: { rel: 'neck', d: [0.53, -0.06] }, armF: { rel: 'neck', d: [0.51, -0.06] } } }, ms: 300 },
        { pose: { a: { torso: 68 } }, ms: 300 },
      ],
    },
  },
  {
    id: 'wall-balls',
    name: 'Wall balls',
    match: /wall ?ball/i,
    muscles: 'Legs, shoulders, heart and lungs',
    steps: [
      'Stand an arm length from the wall holding the ball at your chest, elbows under the ball.',
      'Squat down with your chest up until your hips are just below your knees (or to a box).',
      'Drive up hard and use that power to throw the ball up to the target.',
      'Catch it at chest height and go straight into the next squat.',
    ],
    tips: ['The legs throw the ball; the arms just guide it.', 'No wall ball: a dumbbell thruster trains the same pattern.'],
    avoid: ['Catching with straight arms.', 'Letting your chest drop in the squat.'],
    anim: {
      view: 'side',
      props: [
        { kind: 'rect', x: 0.95, y: 0, w: 0.08, h: 3.05, tone: 'equip' },
        { kind: 'rect', x: 0.88, y: 2.75, w: 0.22, h: 0.1, tone: 'dark', layer: 'front' },
        { kind: 'ball', key: 'ball', layer: 'front' },
      ],
      keys: [
        { pose: { hip: [0, 0.94], a: { torso: 88, footN: 335, footF: 335 }, ik: { legN: [0.05, 0.08], legF: [0.02, 0.08], armN: [0.2, 1.3], armF: [0.18, 1.3] }, p: { ball: [0.28, 1.3] } }, ms: 350, hold: 200 },
        { pose: { hip: [-0.2, 0.56], a: { torso: 66 }, ik: { armN: [0.16, 0.96], armF: [0.14, 0.96] }, p: { ball: [0.24, 0.96] } }, ms: 900 },
        { pose: { hip: [0, 0.96], a: { torso: 90 }, ik: { armN: [0.14, 2.0], armF: [0.12, 2.0] }, p: { ball: [0.2, 2.08] } }, ms: 450, ease: 'linear' },
        { pose: { p: { ball: [0.84, 2.8] } }, ms: 450 },
        { pose: { ik: { armN: [0.24, 1.55], armF: [0.22, 1.55] }, p: { ball: [0.32, 1.6] } }, ms: 550 },
      ],
    },
  },
  {
    id: 'thruster',
    name: 'Dumbbell thruster',
    match: /thruster/i,
    muscles: 'Legs, shoulders, heart and lungs',
    steps: [
      'Hold a dumbbell in each hand at shoulder height. Stand in front of a box, feet a bit wider than hips.',
      'Squat down to lightly touch the box, chest up.',
      'Drive up hard and, as you stand, press the dumbbells straight overhead in one smooth move.',
      'Bring them back to your shoulders and go into the next squat.',
    ],
    tips: ['Use your legs to start the press.', 'Breathe out as you press.'],
    avoid: ['Pressing before your legs straighten.', 'Arching your back overhead.'],
    anim: {
      view: 'side',
      props: [box(-0.5, 0.33, 0.45), ...dbs],
      keys: [
        { pose: { hip: [0, 0.94], a: { torso: 90, footN: 335, footF: 335, uarmN: 285, farmN: 85, uarmF: 287, farmF: 87 }, ik: { legN: [0.05, 0.08], legF: [0.02, 0.08] } }, ms: 600, hold: 200 },
        { pose: { hip: [-0.2, 0.56], a: { torso: 68 } }, ms: 1000, hold: 100 },
        { pose: { hip: [0, 0.95], a: { torso: 90, uarmN: 86, farmN: 88, uarmF: 88, farmF: 90 } }, ms: 750, hold: 300 },
      ],
    },
  },
  {
    id: 'burpee-broad-jump',
    name: 'Burpee broad jump (step back version)',
    match: /burpee/i,
    muscles: 'Whole body, heart and lungs',
    note: 'Shown as the scaled version: step back and step in. Jump the feet back and in when your knee is happy.',
    steps: [
      'From standing, squat down and put your hands on the floor.',
      'Step one foot back, then the other, into a plank. Lower your chest to the floor.',
      'Push up, step your feet back in one at a time, and stand.',
      'Swing your arms and jump forward, landing softly on both feet with bent knees. That is one rep.',
    ],
    tips: ['Land quietly, knees over toes.', 'A short jump done well is fine.'],
    avoid: ['Landing with straight legs.', 'Knees caving in on the landing.'],
    anim: {
      view: 'side',
      keys: [
        { pose: { hip: [0, 0.94], a: { torso: 90, uarmN: 268, farmN: 270, uarmF: 270, farmF: 270, footN: 335, footF: 335 }, ik: { legN: [0.02, 0.08], legF: [0.0, 0.08] } }, ms: 1, hold: 500 },
        { pose: { hip: [-0.15, 0.58], a: { torso: 35 }, ik: { armN: [0.36, 0.03], armF: [0.35, 0.03] } }, ms: 600 },
        { pose: { hip: [-0.12, 0.5], a: { footN: 300 }, ik: { legN: [-0.9, 0.12] } }, ms: 500 },
        { pose: { hip: [-0.135, 0.396], aim: [0.35, 0.56], a: { footF: 300 }, ik: { legN: [-0.95, 0.12], legF: [-0.96, 0.12] } }, ms: 500 },
        { pose: { hip: [-0.1, 0.15], aim: [0.42, 0.18] }, ms: 700 },
        { pose: { hip: [-0.135, 0.396], aim: [0.35, 0.56] }, ms: 600 },
        { pose: { hip: [-0.12, 0.5], a: { torso: 32, footN: 335 }, ik: { legN: [0.02, 0.08] } }, ms: 500 },
        { pose: { hip: [-0.15, 0.58], a: { torso: 35, footF: 335 }, ik: { legF: [0.0, 0.08] } }, ms: 500 },
        { pose: { hip: [-0.12, 0.62], a: { torso: 45, uarmN: 210, farmN: 210, uarmF: 212, farmF: 212 } }, ms: 450 },
        { pose: { hip: [0.35, 1.1], a: { torso: 72, thighN: 250, shinN: 255, thighF: 246, shinF: 252, footN: 300, footF: 300, uarmN: 60, farmN: 60, uarmF: 62, farmF: 62 } }, ms: 350, ease: 'linear' },
        { pose: { hip: [0.72, 0.62], a: { torso: 50, footN: 335, footF: 335, uarmN: 330, farmN: 330, uarmF: 332, farmF: 332 }, ik: { legN: [0.86, 0.08], legF: [0.84, 0.08] } }, ms: 300 },
        { pose: { hip: [0.84, 0.94], a: { torso: 90, uarmN: 268, farmN: 270, uarmF: 270, farmF: 270 } }, ms: 600, hold: 500 },
      ],
    },
  },
];

/** The demo for an exercise name, if there is one. Moves are listed most specific first. */
// Floor exercises get a mat under them.
const ON_MAT = ['single-leg-glute-bridge', 'glute-bridge', 'side-lying-leg-raise', 'superman', 'push-up', 'hollow-hold', 'dead-bug', 'side-plank', 'bird-dog', 'cat-cow', 'worlds-greatest-stretch', 'couch-stretch', 'split-squat-hold', 'reverse-lunge', 'burpee-broad-jump'];
for (const m of MOVES) if (ON_MAT.includes(m.id)) m.anim.mat = true;

export function findMove(name: string | null | undefined): Move | undefined {
  const n = (name ?? '').trim();
  if (!n) return undefined;
  // Words in brackets are usually options or notes ("skip the StairMaster today"),
  // so try the main part of the name first.
  const main = n.replace(/\([^)]*\)?/g, ' ').trim();
  return (main && MOVES.find((m) => m.match.test(main))) || MOVES.find((m) => m.match.test(n));
}

export const MOVE_BY_ID: Record<string, Move> = Object.fromEntries(MOVES.map((m) => [m.id, m]));

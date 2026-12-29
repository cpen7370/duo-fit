// A tiny 2D figure animator for exercise demos. Poses are key frames; the
// figure is solved with simple joint angles plus two bone reach (IK) so feet
// and hands can stay planted. World units are meters, y points up, ground is
// y = 0 and the figure faces right (+x) in side view.

export type Pt = [number, number];
export type Bone = 'torsoL' | 'torsoU' | 'head' | 'thighN' | 'shinN' | 'footN' | 'thighF' | 'shinF' | 'footF' | 'uarmN' | 'farmN' | 'uarmF' | 'farmF';
export type Limb = 'legN' | 'legF' | 'armN' | 'armF';
export type Joint =
  | 'hip' | 'mid' | 'neck' | 'head' | 'hipN' | 'hipF' | 'shN' | 'shF'
  | 'kneeN' | 'ankleN' | 'toeN' | 'kneeF' | 'ankleF' | 'toeF'
  | 'elbowN' | 'wristN' | 'elbowF' | 'wristF';

/** A point in world space, or relative to a body point in the torso's frame (x forward, y up the spine). */
export type Target = Pt | { rel: 'hip' | 'mid' | 'neck'; d: Pt };

export type Pose = {
  hip?: Pt;
  a?: Partial<Record<Bone | 'torso', number>>;
  /** Point the whole torso at this world point. */
  aim?: Pt;
  ik?: Partial<Record<Limb, Target>>;
  /** Which way the knee or elbow bends: 1 turns counterclockwise from the reach line. */
  bend?: Partial<Record<Limb, 1 | -1>>;
  /** Length scale per bone, to fake depth in front view. */
  len?: Partial<Record<Bone, number>>;
  /** Positions for props that move on their own (like a thrown ball). */
  p?: Record<string, Pt>;
};

export type Key = { pose: Pose; ms?: number; hold?: number; ease?: 'inout' | 'linear' };

export type Prop =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r?: number; tone?: 'equip' | 'pad' | 'dark'; follow?: Joint; layer?: 'back' | 'front'; angle?: number }
  | { kind: 'dumbbell' | 'kettlebell' | 'plate' | 'ball' | 'bag'; at?: Joint; key?: string; dx?: number; dy?: number; layer?: 'back' | 'front'; size?: number }
  | { kind: 'line'; from: Pt | Joint; to: Pt | Joint; style?: 'cable' | 'band' | 'rope' | 'bar'; layer?: 'back' | 'front' }
  | { kind: 'text'; at: Pt; text: string };

export type MoveAnim = {
  view: 'side' | 'front';
  keys: Key[];
  props?: Prop[];
  /** Ground moves left at this speed (m/s), for walking and pushing in place. */
  scroll?: number;
  /** Draw an exercise mat on the floor under the figure. */
  mat?: boolean;
};

export const LEN: Record<Bone, number> = {
  torsoL: 0.26,
  torsoU: 0.26,
  head: 0.17,
  thighN: 0.44,
  shinN: 0.42,
  footN: 0.15,
  thighF: 0.44,
  shinF: 0.42,
  footF: 0.15,
  uarmN: 0.28,
  farmN: 0.25,
  uarmF: 0.28,
  farmF: 0.25,
};
export const HEAD_R = 0.1;

const BONES = Object.keys(LEN) as Bone[];
const LIMBS: Record<Limb, [Bone, Bone]> = { legN: ['thighN', 'shinN'], legF: ['thighF', 'shinF'], armN: ['uarmN', 'farmN'], armF: ['uarmF', 'farmF'] };

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const dir = (a: number): Pt => [Math.cos(rad(a)), Math.sin(rad(a))];
const add = (p: Pt, q: Pt, s = 1): Pt => [p[0] + q[0] * s, p[1] + q[1] * s];
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerpPt = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const norm = (a: number) => ((a % 360) + 360) % 360;
function lerpAng(a: number, b: number, u: number) {
  let d = norm(b) - norm(a);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return a + d * u;
}

type Norm = {
  hip: Pt;
  ang: Record<Bone, number>;
  ik: Partial<Record<Limb, Target>>;
  bend: Record<Limb, 1 | -1>;
  len: Record<Bone, number>;
  p: Record<string, Pt>;
};

function defaults(view: 'side' | 'front'): Norm {
  const ang = {} as Record<Bone, number>;
  for (const b of BONES) ang[b] = 270;
  ang.torsoL = ang.torsoU = ang.head = 90;
  ang.footN = view === 'side' ? 335 : 300;
  ang.footF = view === 'side' ? 335 : 240;
  const len = {} as Record<Bone, number>;
  for (const b of BONES) len[b] = 1;
  if (view === 'front') len.footN = len.footF = 0.5;
  return { hip: [0, 0.94], ang, ik: {}, bend: { legN: 1, legF: 1, armN: -1, armF: -1 }, len, p: {} };
}

/** Fill each key from the one before it, so a key only lists what changes. */
function normalize(anim: MoveAnim): Norm[] {
  let prev = defaults(anim.view);
  const out: Norm[] = [];
  for (const k of anim.keys) {
    const ps = k.pose;
    const n: Norm = { hip: ps.hip ?? prev.hip, ang: { ...prev.ang }, ik: { ...prev.ik }, bend: { ...prev.bend, ...ps.bend }, len: { ...prev.len, ...ps.len }, p: { ...prev.p, ...ps.p } };
    const a = ps.a ?? {};
    if (a.torso !== undefined) {
      n.ang.torsoL = n.ang.torsoU = a.torso;
      if (a.head === undefined) n.ang.head = a.torso;
    }
    for (const b of BONES) if (a[b] !== undefined) n.ang[b] = a[b]!;
    if (a.torsoU !== undefined && a.head === undefined) n.ang.head = a.torsoU;
    if (ps.aim) {
      const t = norm(deg(Math.atan2(ps.aim[1] - n.hip[1], ps.aim[0] - n.hip[0])));
      n.ang.torsoL = n.ang.torsoU = t;
      if (a.head === undefined) n.ang.head = t;
    }
    for (const [limb, [b1, b2]] of Object.entries(LIMBS) as [Limb, [Bone, Bone]][]) {
      if (a[b1] !== undefined || a[b2] !== undefined) delete n.ik[limb];
    }
    Object.assign(n.ik, ps.ik ?? {});
    out.push(n);
    prev = n;
  }
  return out;
}

export type Solved = { j: Record<Joint, Pt>; p: Record<string, Pt> };

function frameAxes(t: number): { fwd: Pt; up: Pt } {
  return { up: dir(t), fwd: dir(t - 90) };
}

function resolveTarget(tg: Target, j: Partial<Record<Joint, Pt>>, ang: Record<Bone, number>): Pt {
  if (Array.isArray(tg)) return tg;
  const base = j[tg.rel]!;
  const { fwd, up } = frameAxes(tg.rel === 'hip' ? ang.torsoL : ang.torsoU);
  return add(add(base, fwd, tg.d[0]), up, tg.d[1]);
}

function ik2(base: Pt, target: Pt, l1: number, l2: number, sign: 1 | -1): [number, number] {
  const dx = target[0] - base[0];
  const dy = target[1] - base[1];
  let d = Math.hypot(dx, dy);
  const th = deg(Math.atan2(dy, dx));
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-4), l1 + l2 - 1e-6);
  const alpha = deg(Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))));
  const a1 = th + sign * alpha;
  const e = add(base, dir(a1), l1);
  const a2 = deg(Math.atan2(target[1] - e[1], target[0] - e[0]));
  return [a1, a2];
}

function solve(view: 'side' | 'front', hip: Pt, ang: Record<Bone, number>, len: Record<Bone, number>, ik: Partial<Record<Limb, Pt>>, bend: Record<Limb, 1 | -1>): Record<Joint, Pt> {
  const L = (b: Bone) => LEN[b] * len[b];
  const j = {} as Record<Joint, Pt>;
  j.hip = hip;
  j.mid = add(hip, dir(ang.torsoL), L('torsoL'));
  j.neck = add(j.mid, dir(ang.torsoU), L('torsoU'));
  j.head = add(j.neck, dir(ang.head), L('head'));
  if (view === 'front') {
    j.hipN = add(hip, dir(ang.torsoL - 90), 0.09);
    j.hipF = add(hip, dir(ang.torsoL + 90), 0.09);
    j.shN = add(add(j.neck, dir(ang.torsoU - 90), 0.17), dir(ang.torsoU), -0.03);
    j.shF = add(add(j.neck, dir(ang.torsoU + 90), 0.17), dir(ang.torsoU), -0.03);
  } else {
    j.hipN = j.hipF = hip;
    j.shN = j.shF = add(j.neck, dir(ang.torsoU), -0.03);
  }
  const chain = (limb: Limb, base: Joint, mid: Joint, end: Joint) => {
    const [b1, b2] = LIMBS[limb];
    const tg = ik[limb];
    if (tg) {
      const [a1, a2] = ik2(j[base], tg, L(b1), L(b2), bend[limb]);
      ang[b1] = a1;
      ang[b2] = a2;
    }
    j[mid] = add(j[base], dir(ang[b1]), L(b1));
    j[end] = add(j[mid], dir(ang[b2]), L(b2));
  };
  chain('legN', 'hipN', 'kneeN', 'ankleN');
  chain('legF', 'hipF', 'kneeF', 'ankleF');
  chain('armN', 'shN', 'elbowN', 'wristN');
  chain('armF', 'shF', 'elbowF', 'wristF');
  j.toeN = add(j.ankleN, dir(ang.footN), L('footN'));
  j.toeF = add(j.ankleF, dir(ang.footF), L('footF'));
  return j;
}

export type Compiled = { anim: MoveAnim; keys: Norm[]; times: { start: number; ms: number; hold: number }[]; total: number };

export function compile(anim: MoveAnim): Compiled {
  const keys = normalize(anim);
  let t = 0;
  const times = anim.keys.map((k) => {
    const ms = k.ms ?? 700;
    const hold = k.hold ?? 0;
    const s = { start: t, ms, hold };
    t += ms + hold;
    return s;
  });
  return { anim, keys, times, total: t };
}

const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

/** Joint positions at time t (ms), looping. */
export function poseAt(c: Compiled, tms: number): Solved {
  const t = ((tms % c.total) + c.total) % c.total;
  let i = c.times.findIndex((x) => t < x.start + x.ms + x.hold);
  if (i < 0) i = c.times.length - 1;
  const tm = c.times[i];
  const into = t - tm.start;
  const prevIdx = (i - 1 + c.keys.length) % c.keys.length;
  const A = c.keys[prevIdx];
  const B = c.keys[i];
  let u = tm.ms > 0 ? Math.min(1, into / tm.ms) : 1;
  if ((c.anim.keys[i].ease ?? 'inout') === 'inout') u = ease(u);

  const hip = lerpPt(A.hip, B.hip, u);
  const ang = {} as Record<Bone, number>;
  const len = {} as Record<Bone, number>;
  for (const b of BONES) {
    ang[b] = lerpAng(A.ang[b], B.ang[b], u);
    len[b] = lerp(A.len[b], B.len[b], u);
  }
  // Solve each key once so limbs without reach targets can blend by angle.
  const solvedA = solveKey(c.anim.view, A);
  const solvedB = solveKey(c.anim.view, B);
  const ik: Partial<Record<Limb, Pt>> = {};
  const bend = u < 0.5 ? A.bend : B.bend;
  // rough joints for relative targets
  const rough = solve(c.anim.view, hip, { ...ang }, len, {}, bend);
  for (const limb of Object.keys(LIMBS) as Limb[]) {
    const ta = A.ik[limb];
    const tb = B.ik[limb];
    if (ta && tb) {
      ik[limb] = lerpPt(resolveTarget(ta, solvedA.j, solvedA.ang), resolveTarget(tb, solvedB.j, solvedB.ang), u);
      if (!Array.isArray(ta) && !Array.isArray(tb) && ta.rel === tb.rel) {
        ik[limb] = resolveTarget({ rel: ta.rel, d: lerpPt(ta.d, tb.d, u) }, rough, ang);
      }
    } else {
      const [b1, b2] = LIMBS[limb];
      ang[b1] = lerpAng(solvedA.ang[b1], solvedB.ang[b1], u);
      ang[b2] = lerpAng(solvedA.ang[b2], solvedB.ang[b2], u);
    }
  }
  const j = solve(c.anim.view, hip, ang, len, ik, bend);
  const p: Record<string, Pt> = {};
  for (const k of new Set([...Object.keys(A.p), ...Object.keys(B.p)])) {
    p[k] = lerpPt(A.p[k] ?? B.p[k], B.p[k] ?? A.p[k], u);
  }
  return { j, p };
}

const keyCache = new WeakMap<Norm, { j: Record<Joint, Pt>; ang: Record<Bone, number> }>();
function solveKey(view: 'side' | 'front', k: Norm) {
  const hit = keyCache.get(k);
  if (hit) return hit;
  const ang = { ...k.ang };
  const rough = solve(view, k.hip, { ...ang }, k.len, {}, k.bend);
  const ik: Partial<Record<Limb, Pt>> = {};
  for (const [limb, tg] of Object.entries(k.ik) as [Limb, Target][]) ik[limb] = resolveTarget(tg, rough, ang);
  const j = solve(view, k.hip, ang, k.len, ik, k.bend);
  const out = { j, ang };
  keyCache.set(k, out);
  return out;
}

// ---------- drawing ----------

export type Shape =
  | { t: 'poly'; pts: Pt[]; w: number; color: string; dash?: number }
  | { t: 'spine'; a: Pt; b: Pt; c: Pt; w: number; color: string }
  | { t: 'circle'; c: Pt; r: number; fill: string; stroke?: string; sw?: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number; r: number; fill: string; stroke?: string; angle?: number }
  | { t: 'text'; at: Pt; text: string; color: string; size: number }
  | { t: 'blob'; pts: Pt[]; fill: string; stroke?: string; sw?: number };

export type Palette = {
  near: string;
  far: string;
  equip: string;
  equipFill: string;
  pad: string;
  ground: string;
  ball: string;
  text: string;
  /** Outlined person (optional: without these the stick figure is drawn). */
  ink?: string;
  skin?: string;
  skinFar?: string;
  top?: string;
  topFar?: string;
  shoe?: string;
  hair?: string;
  mat?: string;
};

const isPt = (v: unknown): v is Pt => Array.isArray(v);

function propShapes(prop: Prop, s: Solved, P: Palette): Shape[] {
  const J = (x: Pt | Joint): Pt => (isPt(x) ? x : s.j[x]);
  switch (prop.kind) {
    case 'rect': {
      const x = prop.follow ? s.j[prop.follow][0] + (prop.x ?? 0) : prop.x;
      const fill = prop.tone === 'pad' ? P.pad : prop.tone === 'dark' ? P.equip : P.equipFill;
      return [{ t: 'rect', x, y: prop.y, w: prop.w, h: prop.h, r: prop.r ?? 0.02, fill, stroke: P.equip, angle: prop.angle }];
    }
    case 'line': {
      const style = prop.style ?? 'cable';
      const w = style === 'bar' ? 0.035 : style === 'rope' ? 0.025 : style === 'band' ? 0.02 : 0.012;
      const color = style === 'band' ? P.ball : P.equip;
      return [{ t: 'poly', pts: [J(prop.from), J(prop.to)], w, color, dash: style === 'cable' ? undefined : undefined }];
    }
    case 'text':
      return [{ t: 'text', at: prop.at, text: prop.text, color: P.text, size: 0.07 }];
    default: {
      const base = prop.key ? s.p[prop.key] : prop.at ? s.j[prop.at] : undefined;
      if (!base) return [];
      const c: Pt = [base[0] + (prop.dx ?? 0), base[1] + (prop.dy ?? 0)];
      const k = prop.size ?? 1;
      if (prop.kind === 'dumbbell')
        return [
          { t: 'rect', x: c[0] - 0.09 * k, y: c[1] - 0.02 * k, w: 0.18 * k, h: 0.04 * k, r: 0.01, fill: P.equip },
          { t: 'rect', x: c[0] - 0.13 * k, y: c[1] - 0.065 * k, w: 0.06 * k, h: 0.13 * k, r: 0.02, fill: P.equip, stroke: P.ink ?? P.equip },
          { t: 'rect', x: c[0] + 0.07 * k, y: c[1] - 0.065 * k, w: 0.06 * k, h: 0.13 * k, r: 0.02, fill: P.equip, stroke: P.ink ?? P.equip },
        ];
      if (prop.kind === 'kettlebell')
        return [
          { t: 'circle', c, r: 0.045 * k, fill: 'none', stroke: P.equip, sw: 0.025 },
          { t: 'circle', c: [c[0], c[1] - 0.11 * k], r: 0.09 * k, fill: P.equip, stroke: P.ink ?? P.equip, sw: 0.012 },
          { t: 'rect', x: c[0] - 0.06 * k, y: c[1] - 0.205 * k, w: 0.12 * k, h: 0.03 * k, r: 0.01, fill: P.equip },
        ];
      if (prop.kind === 'plate') return [{ t: 'circle', c, r: 0.22 * k, fill: P.equipFill, stroke: P.equip, sw: 0.025 }, { t: 'circle', c, r: 0.03, fill: P.equip }];
      if (prop.kind === 'ball') return [{ t: 'circle', c, r: 0.12 * k, fill: P.ball, stroke: P.equip, sw: 0.015 }];
      return [{ t: 'rect', x: c[0] - 0.2 * k, y: c[1] - 0.07 * k, w: 0.4 * k, h: 0.14 * k, r: 0.05, fill: P.ball, stroke: P.equip }];
    }
  }
}

/** Everything to draw at time t, in world units, back to front. */
export function shapesAt(c: Compiled, tms: number, P: Palette): Shape[] {
  const s = poseAt(c, tms);
  const j = s.j;
  const props = c.anim.props ?? [];
  const layerOf = (p: Prop) => (p as { layer?: 'back' | 'front' }).layer ?? (p.kind === 'rect' ? 'back' : 'front');
  const out: Shape[] = [];
  if (c.anim.scroll) {
    // Ground marks sliding backward so moves done on the spot read as travelling.
    const gap = 0.45;
    const off = ((c.anim.scroll * tms) / 1000) % gap;
    for (let x = -1.8 - off; x < 1.8; x += gap) out.push({ t: 'poly', pts: [[x, -0.02], [x + 0.16, -0.02]], w: 0.03, color: P.ground });
  }
  for (const pr of props) if (layerOf(pr) === 'back') out.push(...propShapes(pr, s, P));
  if (c.anim.mat) {
    const xs = Object.values(j).map((p) => p[0]);
    const x0 = Math.min(...xs) - 0.12;
    const x1 = Math.max(...xs) + 0.12;
    out.push({ t: 'rect', x: x0, y: 0, w: x1 - x0, h: 0.025, r: 0.012, fill: P.mat ?? P.pad, stroke: P.equip });
  }
  if (P.ink && P.skin) out.push(...personShapes(c.anim.view, j, P));
  else out.push(...stickShapes(c.anim.view, j, P));
  for (const pr of props) if (layerOf(pr) === 'front') out.push(...propShapes(pr, s, P));
  return out;
}

function stickShapes(view: 'side' | 'front', j: Record<Joint, Pt>, P: Palette): Shape[] {
  const out: Shape[] = [];
  const limbW = 0.075;
  out.push({ t: 'poly', pts: [j.hipF, j.kneeF, j.ankleF, j.toeF], w: limbW, color: P.far });
  out.push({ t: 'poly', pts: [j.shF, j.elbowF, j.wristF], w: limbW * 0.85, color: P.far });
  if (view === 'front') out.push({ t: 'poly', pts: [j.hipN, j.hipF], w: 0.11, color: P.near }, { t: 'poly', pts: [j.shN, j.shF], w: 0.09, color: P.near });
  out.push({ t: 'spine', a: j.hip, b: j.mid, c: j.neck, w: 0.12, color: P.near });
  out.push({ t: 'poly', pts: [j.neck, add(j.neck, [j.head[0] - j.neck[0], j.head[1] - j.neck[1]], 0.45)], w: 0.06, color: P.near });
  out.push({ t: 'circle', c: j.head, r: HEAD_R, fill: P.near });
  out.push({ t: 'poly', pts: [j.hipN, j.kneeN, j.ankleN, j.toeN], w: limbW, color: P.near });
  out.push({ t: 'poly', pts: [j.shN, j.elbowN, j.wristN], w: limbW * 0.85, color: P.near });
  return out;
}

/** A tapered capsule from a (radius ra) to b (radius rb), as a closed outline. */
export function capsule(a: Pt, b: Pt, ra: number, rb: number, n = 7): Pt[] {
  const th = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = th + Math.PI / 2 + (Math.PI * i) / n;
    pts.push([a[0] + ra * Math.cos(t), a[1] + ra * Math.sin(t)]);
  }
  for (let i = 0; i <= n; i++) {
    const t = th - Math.PI / 2 + (Math.PI * i) / n;
    pts.push([b[0] + rb * Math.cos(t), b[1] + rb * Math.sin(t)]);
  }
  return pts;
}

const mix = (a: Pt, b: Pt, u: number): Pt => lerpPt(a, b, u);
const unit = (a: Pt, b: Pt): Pt => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
};

/** Outlined person in line art style: each group gets one outline, so parts
 * of a group join smoothly and groups in front show a line where they overlap. */
function personShapes(view: 'side' | 'front', j: Record<Joint, Pt>, P: Palette): Shape[] {
  const ink = P.ink!;
  const O = 0.016; // outline width
  type Part = { pts: Pt[]; fill: string };
  const out: Shape[] = [];
  const group = (parts: Part[]) => {
    for (const p of parts) out.push({ t: 'blob', pts: p.pts, fill: ink, stroke: ink, sw: O * 2 });
    for (const p of parts) out.push({ t: 'blob', pts: p.pts, fill: p.fill });
  };
  const skinF = P.skinFar ?? P.skin!;
  const shoe = P.shoe ?? ink;
  const top = P.top ?? P.near;
  const topF = P.topFar ?? P.far;
  const leg = (hip: Pt, knee: Pt, ankle: Pt, toe: Pt, sk: string, sh: string) => {
    const heel = add(ankle, unit(toe, ankle), 0.035);
    group([
      { pts: capsule(hip, knee, 0.072, 0.048), fill: sk },
      { pts: capsule(knee, mix(knee, ankle, 0.35), 0.05, 0.047), fill: sk },
      { pts: capsule(mix(knee, ankle, 0.3), ankle, 0.046, 0.03), fill: sk },
    ]);
    group([{ pts: capsule(heel, toe, 0.043, 0.032), fill: shoe }]);
    group([{ pts: capsule(hip, mix(hip, knee, 0.42), 0.08, 0.066), fill: sh }]);
  };
  const arm = (sh: Pt, el: Pt, wr: Pt, sk: string): Part[] => {
    const hand = add(wr, unit(el, wr), 0.04);
    return [
      { pts: capsule(sh, el, 0.042, 0.032), fill: sk },
      { pts: capsule(el, wr, 0.032, 0.026), fill: sk },
      { pts: capsule(wr, hand, 0.03, 0.033), fill: sk },
    ];
  };
  const up = unit(j.hip, j.neck);
  const fwd: Pt = view === 'side' ? [up[1], -up[0]] : [0, 0];
  const chest = mix(j.mid, j.neck, 0.55);
  // Far side first, so the near side is drawn over it.
  if (view === 'side') {
    leg(j.hipF, j.kneeF, j.ankleF, j.toeF, skinF, topF);
    group(arm(j.shF, j.elbowF, j.wristF, skinF));
  } else {
    leg(j.hipF, j.kneeF, j.ankleF, j.toeF, P.skin!, top);
  }
  // Ponytail, behind the head.
  const headUp = unit(j.neck, j.head);
  const headFwd: Pt = view === 'side' ? [headUp[1], -headUp[0]] : [0, 0];
  const hair = P.hair ?? ink;
  if (view === 'side') {
    const tie = add(add(j.head, headFwd, -0.085), headUp, 0.03);
    const tip = add(add(tie, headFwd, -0.1), headUp, -0.14);
    group([{ pts: capsule(tie, tip, 0.038, 0.012), fill: hair }]);
  } else {
    group([{ pts: capsule(add(j.head, headUp, 0.08), add(j.head, headUp, 0.13), 0.045, 0.035), fill: hair }]);
  }
  // Torso, neck and head as one shape.
  const neckTop = add(j.neck, unit(j.neck, j.head), 0.07);
  const torso: Part[] =
    view === 'side'
      ? [
          { pts: capsule(j.neck, neckTop, 0.04, 0.038), fill: P.skin! },
          { pts: capsule(j.hip, j.mid, 0.1, 0.082), fill: top },
          { pts: capsule(j.mid, chest, 0.082, 0.098), fill: top },
          { pts: capsule(chest, add(j.neck, up, -0.02), 0.098, 0.075), fill: top },
          { pts: capsule(add(chest, fwd, 0.04), add(add(chest, fwd, 0.05), up, -0.03), 0.055, 0.05), fill: top },
          { pts: capsule(j.head, j.head, HEAD_R, HEAD_R), fill: P.skin! },
          { pts: capsule(add(add(j.head, headFwd, 0.088), headUp, -0.005), add(add(j.head, headFwd, 0.103), headUp, -0.02), 0.014, 0.01), fill: P.skin! },
        ]
      : [
          { pts: capsule(j.neck, neckTop, 0.04, 0.038), fill: P.skin! },
          { pts: capsule(add(mix(j.hipF, j.hipN, 0.5), up, -0.04), j.mid, 0.13, 0.1), fill: top },
          { pts: capsule(j.mid, mix(j.shF, j.shN, 0.5), 0.1, 0.13), fill: top },
          { pts: capsule(j.shF, j.shN, 0.045, 0.045), fill: top },
          { pts: capsule(j.head, j.head, HEAD_R, HEAD_R), fill: P.skin! },
        ];
  if (view === 'front') {
    leg(j.hipN, j.kneeN, j.ankleN, j.toeN, P.skin!, top);
    group(arm(j.shF, j.elbowF, j.wristF, P.skin!));
    group(torso);
  } else {
    group(torso);
    leg(j.hipN, j.kneeN, j.ankleN, j.toeN, P.skin!, top);
  }
  group(arm(j.shN, j.elbowN, j.wristN, P.skin!));
  return out;
}

/** Area to show, covering the whole loop. */
export function bounds(c: Compiled): { x: number; y: number; w: number; h: number } {
  let x0 = Infinity, x1 = -Infinity, y0 = 0, y1 = -Infinity;
  const grow = (p: Pt, r = 0) => {
    x0 = Math.min(x0, p[0] - r);
    x1 = Math.max(x1, p[0] + r);
    y0 = Math.min(y0, p[1] - r);
    y1 = Math.max(y1, p[1] + r);
  };
  for (let i = 0; i < 48; i++) {
    const s = poseAt(c, (c.total * i) / 48);
    for (const [k, p] of Object.entries(s.j)) grow(p, k === 'head' ? HEAD_R : 0.05);
    for (const p of Object.values(s.p)) grow(p, 0.15);
    for (const pr of c.anim.props ?? []) {
      if (pr.kind === 'rect' && !pr.follow) {
        grow([pr.x, pr.y]);
        grow([pr.x + pr.w, pr.y + pr.h]);
      }
      if (pr.kind === 'rect' && pr.follow) {
        const x = s.j[pr.follow][0] + pr.x;
        grow([x, pr.y]);
        grow([x + pr.w, pr.y + pr.h]);
      }
      if (pr.kind === 'text') {
        grow(pr.at);
        grow([pr.at[0] + pr.text.length * 0.036, pr.at[1] + 0.08]);
      }
      if (pr.kind === 'line') {
        if (isPt(pr.from)) grow(pr.from);
        if (isPt(pr.to)) grow(pr.to);
      }
    }
  }
  const pad = 0.12;
  x0 -= pad;
  x1 += pad;
  y1 += pad;
  y0 -= 0.05;
  // keep a friendly shape: not too tall and thin
  const w = x1 - x0;
  const h = y1 - y0;
  const minW = h * 0.8;
  if (w < minW) {
    const extra = (minW - w) / 2;
    x0 -= extra;
    x1 += extra;
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

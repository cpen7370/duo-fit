// Plays an exercise demo: the figure from lib/moves drawn with react-native-svg.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { bounds, compile, Palette, Pt, Shape, shapesAt } from '../lib/moves/figure';
import type { MoveAnim } from '../lib/moves/figure';
import { C } from './ui';

const P: Palette = {
  near: '#6236D3',
  far: '#B9A6EE',
  equip: '#4A4453',
  equipFill: '#E8E3EE',
  pad: '#CFC6DC',
  ground: '#BDB6C6',
  ball: '#C8461A',
  text: '#4A4453',
  ink: '#241F2B',
  skin: '#FFFFFF',
  skinFar: '#E9E6EE',
  top: '#B79DF0',
  topFar: '#8E78C9',
  shoe: '#3B3446',
  hair: '#3B3446',
  mat: '#9FD8CB',
};

const tf = (p: Pt) => `${p[0].toFixed(3)},${(-p[1]).toFixed(3)}`;

function ShapeEl({ s }: { s: Shape }) {
  switch (s.t) {
    case 'poly':
      return <Polyline points={s.pts.map(tf).join(' ')} fill="none" stroke={s.color} strokeWidth={s.w} strokeLinecap="round" strokeLinejoin="round" />;
    case 'spine': {
      const q: Pt = [2 * s.b[0] - (s.a[0] + s.c[0]) / 2, 2 * s.b[1] - (s.a[1] + s.c[1]) / 2];
      return <Path d={`M${tf(s.a)} Q${tf(q)} ${tf(s.c)}`} fill="none" stroke={s.color} strokeWidth={s.w} strokeLinecap="round" />;
    }
    case 'circle':
      return <Circle cx={s.c[0]} cy={-s.c[1]} r={s.r} fill={s.fill} stroke={s.stroke ?? 'none'} strokeWidth={s.sw ?? 0} />;
    case 'rect':
      return (
        <Rect
          x={s.x}
          y={-(s.y + s.h)}
          width={s.w}
          height={s.h}
          rx={s.r}
          fill={s.fill}
          stroke={s.stroke ?? 'none'}
          strokeWidth={0.012}
          transform={s.angle ? `rotate(${-s.angle} ${s.x} ${-s.y})` : undefined}
        />
      );
    case 'blob':
      return <Polygon points={s.pts.map(tf).join(' ')} fill={s.fill} stroke={s.stroke ?? 'none'} strokeWidth={s.sw ?? 0} strokeLinejoin="round" />;
    case 'text':
      return (
        <SvgText x={s.at[0]} y={-s.at[1]} fontSize={s.size} fill={s.color}>
          {s.text}
        </SvgText>
      );
  }
}

export function MoveAnimation({ anim }: { anim: MoveAnim }) {
  const c = useMemo(() => compile(anim), [anim]);
  const b = useMemo(() => {
    const r = bounds(c);
    // Room around the figure, and never narrower than tall so lying moves are not tiny.
    const pad = 0.12;
    let x = r.x - pad, y = r.y - pad, w = r.w + 2 * pad, h = r.h + 2 * pad;
    const minW = h * 1.1;
    if (w < minW) { x -= (minW - w) / 2; w = minW; }
    // Very flat moves (lying down) still get some height.
    const minH = w / 2.2;
    if (h < minH) { y -= (minH - h) / 2; h = minH; }
    return { x, y, w, h };
  }, [c]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [slow, setSlow] = useState(false);
  const clock = useRef({ t: 0, last: 0 });

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    clock.current.last = 0;
    const tick = (now: number) => {
      const k = clock.current;
      if (k.last) k.t += (now - k.last) * (slow ? 0.4 : 1);
      k.last = now;
      setT(k.t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, slow]);

  const shapes = shapesAt(c, t, P);
  return (
    <View>
      <View style={{ backgroundColor: '#FBFAFD', borderRadius: 12, borderWidth: 1, borderColor: C.line, overflow: 'hidden', width: '100%', maxWidth: 480, alignSelf: 'center', aspectRatio: b.w / b.h }}>
        <Svg width="100%" height="100%" viewBox={`${b.x} ${-(b.y + b.h)} ${b.w} ${b.h}`} preserveAspectRatio="xMidYMid meet">
          <Line x1={b.x} y1={0} x2={b.x + b.w} y2={0} stroke={P.ground} strokeWidth={0.02} />
          {shapes.map((s, i) => (
            <ShapeEl key={i} s={s} />
          ))}
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <Toggle label={playing ? 'Pause' : 'Play'} on={!playing} onPress={() => setPlaying((p) => !p)} />
        <Toggle label="Slow motion" on={slow} onPress={() => setSlow((v) => !v)} />
      </View>
    </View>
  );
}

function Toggle({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 999,
        backgroundColor: on ? C.primary : C.primarySoft,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text style={{ color: on ? C.onPrimary : C.primary, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

/** A small still picture of the move, for lists. */
export function MoveThumb({ anim, size = 52 }: { anim: MoveAnim; size?: number }) {
  const c = useMemo(() => compile(anim), [anim]);
  const b = useMemo(() => {
    const r = bounds(c);
    const pad = 0.1;
    const side = Math.max(r.w, r.h) + 2 * pad;
    return { x: r.x + r.w / 2 - side / 2, y: r.y + r.h / 2 - side / 2, side };
  }, [c]);
  const shapes = useMemo(() => shapesAt(c, c.times[1]?.start ?? c.total / 2, P), [c]);
  return (
    <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: '#FBFAFD', borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
      <Svg width="100%" height="100%" viewBox={`${b.x} ${-(b.y + b.side)} ${b.side} ${b.side}`} preserveAspectRatio="xMidYMid meet">
        <Line x1={b.x} y1={0} x2={b.x + b.side} y2={0} stroke={P.ground} strokeWidth={0.02} />
        {shapes.map((s, i) => (
          <ShapeEl key={i} s={s} />
        ))}
      </Svg>
    </View>
  );
}

// Renders each exercise animation as a strip of frames (HTML with SVGs), to
// check the movements by eye. Usage: npx tsx scripts/move-preview.ts out.html [id ...]
import { writeFileSync } from 'node:fs';
import { bounds, compile, shapesAt, Shape } from '../src/lib/moves/figure';
import { MOVES } from '../src/lib/moves/library';

const P = { near: '#6C3BD1', far: '#B9A6EE', equip: '#4A4453', equipFill: '#E8E3EE', pad: '#CFC6DC', ground: '#BDB6C6', ball: '#F26B3A', text: '#4A4453', ink: '#241F2B', skin: '#FFFFFF', skinFar: '#E9E6EE', top: '#B79DF0', topFar: '#8E78C9', shoe: '#3B3446', hair: '#3B3446', mat: '#9FD8CB' };

function svg(shapes: Shape[], b: { x: number; y: number; w: number; h: number }, size = 220) {
  const tf = (p: [number, number]) => `${p[0].toFixed(3)},${(-p[1]).toFixed(3)}`;
  const parts = shapes.map((s) => {
    switch (s.t) {
      case 'poly':
        return `<polyline points="${s.pts.map(tf).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'spine':
        return `<path d="M${tf(s.a)} Q${tf([2 * s.b[0] - (s.a[0] + s.c[0]) / 2, 2 * s.b[1] - (s.a[1] + s.c[1]) / 2])} ${tf(s.c)}" fill="none" stroke="${s.color}" stroke-width="${s.w}" stroke-linecap="round"/>`;
      case 'circle':
        return `<circle cx="${s.c[0]}" cy="${-s.c[1]}" r="${s.r}" fill="${s.fill}" stroke="${s.stroke ?? 'none'}" stroke-width="${s.sw ?? 0}"/>`;
      case 'rect':
        return `<rect x="${s.x}" y="${-(s.y + s.h)}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="${s.fill}" stroke="${s.stroke ?? 'none'}" stroke-width="0.012" ${s.angle ? `transform="rotate(${-s.angle} ${s.x} ${-s.y})"` : ''}/>`;
      case 'blob':
        return `<polygon points="${s.pts.map(tf).join(' ')}" fill="${s.fill}" stroke="${s.stroke ?? 'none'}" stroke-width="${s.sw ?? 0}" stroke-linejoin="round"/>`;
      case 'text':
        return `<text x="${s.at[0]}" y="${-s.at[1]}" font-size="${s.size}" fill="${s.color}">${s.text}</text>`;
    }
  });
  const ground = `<line x1="${b.x}" y1="0" x2="${b.x + b.w}" y2="0" stroke="${P.ground}" stroke-width="0.02"/>`;
  const h = (size * b.h) / b.w;
  return `<svg width="${size}" height="${h.toFixed(0)}" viewBox="${b.x} ${-(b.y + b.h)} ${b.w} ${b.h}" style="background:#fff;border:1px solid #ddd;margin:2px">${ground}${parts.join('')}</svg>`;
}

const out = process.argv[2] ?? 'moves.html';
const ids = process.argv.slice(3);
const rows: string[] = [];
for (const m of MOVES.filter((m) => !ids.length || ids.includes(m.id))) {
  const c = compile(m.anim);
  const b = bounds(c);
  const n = Math.min(10, Math.max(6, m.anim.keys.length * 2));
  const frames = Array.from({ length: n }, (_, i) => svg(shapesAt(c, (c.total * i) / n, P), b, 150));
  rows.push(`<div style="margin:6px 0"><b>${m.id}</b> ${m.name} (${(c.total / 1000).toFixed(1)} s)<br/>${frames.join('')}</div>`);
}
writeFileSync(out, `<html><body style="font:12px sans-serif">${rows.join('')}</body></html>`);
console.log('wrote', out, rows.length, 'moves');

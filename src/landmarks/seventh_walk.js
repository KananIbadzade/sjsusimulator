// landmarks/seventh_walk.js: 7th Street from Paseo de San Carlos to San Salvador Street. North of the steel posts it is a wide walk
// between long planters: along the recreation center, and on the side of Sweeney Hall with its small entrance yard. South of them it is
// a street with a turning loop, the exit of the South Parking Garage, and the planting strip before the police department.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: eleven street level pictures of 2024 and 2026.
// Measured (2020 LiDAR): the trees and their heights. The curbs come from street_edges.js, the exit ramp from south_parking_garage.js.
// Inferred: the exact ends of the planters, the plants in them, the spots of small things.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { addBlockText } from './garage_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { shrink } from './san_carlos_walk.js';

const O = [0, 130], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  walk: '#b4b2ac', side: '#c6c2b8', slate: '#a9aba9', joint: '#8d8a83', street: '#a19f99', paver: '#8d8c89', wall: '#c0bcb2', soil: '#7d654d', dry: '#b59c68', lane: '#6d7072', white: '#e8e6df', yellow: '#d9ae3a', red: '#c0463c', iron: '#25292d', steel: '#aeb3b5', banner: '#ebe6da', stripe: '#24479b', blue: '#2b5fb8',
  green: ['#4f7439', '#628a45', '#43652f'], dark: ['#3f5f33', '#4c6e3b'], straw: ['#c9ba7c', '#b5ab68', '#d6c88f'], rust: ['#9a6a45', '#8a5f4a', '#a97a4d'], flax: ['#5d6b3a', '#7c7440', '#4d5c33', '#8a5b3e'], bus: '#eef0ef', glass: '#2c3a46', tire: '#1f2328', bike: ['#2f62b8', '#33383d', '#2f62b8'],
};
// Planters with a low seat wall: [ring, plants]. East along the recreation center, open at its service door; west before Sweeney Hall.
const EAST = [[[[6.5, 111.8], [6.5, 109.2], [13.6, 106.7], [13.8, 110.9]], 'shrub'], [rect(6.5, 9.5, 112.4, 121), 'shrub'], [rect(6.5, 9.3, 123.4, 143.2), 'mixed'], [rect(6.7, 8.9, 147.2, 154.8), 'grass']];
const WEST = [[rect(-11.2, -6.2, 103.4, 109.6), 'grass'], [rect(-11.2, -6.2, 112.4, 129), 'mixed'], [rect(-11.2, -6.2, 131.6, 143.2), 'shrub'], [rect(-11.2, -6.2, 145.8, 156.2), 'grass']];
const YARD = [[[-21.8, 112.6], [-15, 103.4], [-15, 112.6]], 'shrub'];                                                                             // the triangle at the entrance of Sweeney Hall
const FLOORS = [
  [C.walk, rect(-6.3, 6.6, 98.2, 157.8)], [C.side, rect(-14.2, -11.1, 98.2, 157.8)], [C.walk, rect(-11.1, -6.3, 98.2, 103.5)],
  ...[[109.5, 112.5], [128.9, 131.7], [143.1, 145.9], [156.1, 157.8]].map(([a, b]) => [C.walk, rect(-11.1, -6.3, a, b)]),
  [C.slate, [[-29.8, 99.4], [-14.3, 99.4], [-14.3, 102.4], [-22.6, 113.4]]], [C.slate, [[-29.8, 99.4], [-22.6, 113.4], [-23.8, 114.6], [-29.8, 108]]],
];
const EXIT = { u0: -24.6, u1: -9.8, v0: 173.1, v1: 177 };
const SYCAMORE = '#93994b', OLIVE = '#5f7f48', MYRTLE = '#6d803f', REDDISH = '#a4553f';

export const place = {
  name: '7th Street walk',
  paving: [...FLOORS, ...[...EAST, ...WEST, YARD].map(([ring]) => [C.soil, ring]), [palette.road, rect(-24.6, -14.4, 173.1, 177)], [C.dry, rect(-24.2, -14.4, 169.4, 172.8)]].map(([color, ring]) => ({ color, ring: out(shrink(ring)) })),
  clear: [out(rect(-26, 9.8, 98, 158)), out(rect(-5, 0, 164, 190)), out(rect(-26, -9.4, 158, 262))],
  trees: [
    [-8.8, 115, 0, 12.4, 3.7, SYCAMORE], [-7.6, 120.6, 0, 13, 3.8, '#8a9145'], [-9.4, 126.2, 0, 12, 3.4, SYCAMORE], [-8.4, 134.8, 0, 5.4, 2.4, OLIVE], [-8.6, 140, 0, 5, 2.2, '#6a8a50'], [-8.6, 149, 0, 5.2, 2.3, OLIVE], [-8.4, 153.6, 0, 4.8, 2, '#6a8a50'],
    [-17.4, 107.8, 0, 9.4, 2.9, '#6fa23f'], [-18.4, 111.4, 0, 12.2, 3.3, '#5d8a3c'], [-20.6, 118, 0, 13, 4, '#5f7d3c'], [-20, 133, 0, 16.4, 4.4, '#7d9a55'], [-21.4, 147.6, 0, 9.6, 3, '#6d8c4a'],
    ...[[7.9, 115.4], [7.8, 119], [7.7, 126.4], [7.7, 131.4], [7.6, 136.4], [7.6, 141], [7.5, 150]].map(([u, v], i) => [u, v, 0, 4 + (i % 3) * 0.3, 1.6, MYRTLE]),
    [-2.6, 178.6, 0, 9.4, 3.1, SYCAMORE], ...[[190.4, 6.3], [196.8, 6.6], [234.4, 6.7], [240, 6.4], [246, 6.8], [252.6, 6.5]].map(([v, h], i) => [-10, v, 0, h, 1.45, i % 3 === 1 ? REDDISH : MYRTLE]), [6.5, 230, 0, 9.4, 2.7, '#7b9447'], [6.4, 242.6, 0, 9, 2.6, SYCAMORE],
  ].map(([u, v, ...t]) => [...world(u, v), ...t]),
};

export default function seventhWalk(ctx) {
  const { THREE, heightAt } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 127), { rnd, pick } = g, { kit } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], R = r => [r[0] - O[0], r[1] - O[0], r[2] - O[1], r[3] - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const quad = (ring, ...more) => g.sheet(ring.map(P), ...more), sheet = (r, ...more) => quad(rect(...r), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);
  const LAMP = { pole: C.iron, banner: C.banner, stripe: C.stripe };

  // 1. Floors north of the posts, with joints and three darker bands across.
  for (const [color, ring] of FLOORS) quad(ring, color, 0.082, 2.4);
  for (let v = 101; v < 157.5; v += 3.1) { line([-5.8, v], [6.1, v], 0.035, C.joint, 0.098); line([-14.1, v], [-11.7, v], 0.035, C.joint, 0.098); }
  for (const u of [-1.9, 2.1]) line([u, 98.4], [u, 157.6], 0.035, C.joint, 0.113);
  for (const v of [111, 130.4, 144.6]) line([-5.8, v], [6.1, v], 1.2, C.slate, 0.105);

  // 2. The planters: a seat wall round earth, with trees (see `place`), shrubs, and grasses at the ends.
  const plant = ([ring, kind]) => {
    const pts = ring.map(P), c = [0, 1].map(j => pts.reduce((s, p) => s + p[j], 0) / pts.length), inner = pts.map(p => { const d = [c[0] - p[0], c[1] - p[1]], L = Math.hypot(...d); return [p[0] + Math.sign(d[0]) * Math.min(0.42, Math.abs(d[0])) * (L > 0 ? 1 : 0), p[1] + Math.sign(d[1]) * Math.min(0.42, Math.abs(d[1]))]; });
    pts.forEach((p, i) => { // in stretches, each level, so that the wall steps down with the ground
      const q = pts[(i + 1) % pts.length], a = inner[i], b = inner[(i + 1) % pts.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4), mix = (s, t, f) => [s[0] + (t[0] - s[0]) * f, s[1] + (t[1] - s[1]) * f];
      for (let j = 0; j < n; j++) { const r = [mix(p, q, j / n), mix(p, q, (j + 1) / n), mix(a, b, (j + 1) / n), mix(a, b, j / n)]; k.block(r, k.ground(...mix(r[0], r[2], 0.5)) + 0.52, C.wall, { foot: k.ground(...r[0]) - 0.6 }); }
    });
    g.sheet(inner.length === 4 ? inner : [...inner, inner[2]], C.soil, 0.3, 2.2);
    const U = pts.map(p => p[0]), V = pts.map(p => p[1]), [u0, u1, v0, v1] = [Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)];
    const within = (u, v) => inner.every((p, i) => { const q = inner[(i + 1) % inner.length], s = (q[0] - p[0]) * (v - p[1]) - (q[1] - p[1]) * (u - p[0]), m = (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]); return s * m >= 0; });
    for (let v = v0 + 1; v < v1 - 0.6; v += 1.25) for (let u = u0 + 1; u < u1 - 0.6; u += 1.4) {
      const p = u + (rnd() - 0.5) * 0.4, q = v + (rnd() - 0.5) * 0.4; if (!within(p, q)) continue;
      const end = Math.min(v - v0, v1 - v) < 3.4;
      if (kind === 'grass' || (kind === 'mixed' && end)) g.tuft(p, q, 0.75, 0.85, pick([C.straw, C.straw, C.rust]), 10, 0.3); else g.dome(p, q, 0.7 + rnd() * 0.2, 0.75 + rnd() * 0.35, pick(C.green), 0.28);
    }
    kit.wall(u0 + 0.6, u1 - 0.6, v0 + 0.6, v1 - 0.6, -3, k.ground(...c) + (ring.length === 4 && ring[0][1] === ring[1][1] ? 1.3 : 0.4));
  };
  for (const b of [...EAST, ...WEST, YARD]) plant(b);

  // 3. Lamps, the steel posts, bins, benches and bicycles; the row of plain lamps on the lawn of Sweeney Hall.
  for (const v of [105.4, 116, 126.4, 137.2, 148.6]) g.bellLamp(-5.4 - O[0], v - O[1], 1, LAMP);
  for (const u of [-9.8, -6.9, -4, -1.1, 1.8, 4.7]) g.post(u - O[0], 159.4 - O[1], 0.11, 1.05, C.steel);
  for (const v of [116, 128, 140, 152, 163.6]) { const u = -14.9, y = ground(u, v); box(u - 0.06, u + 0.06, v - 0.06, v + 0.06, y - 0.2, y + 4.2, C.iron); box(u, u + 1, v - 0.13, v + 0.13, y + 4.12, y + 4.24, C.iron); kit.wall(...R([u - 0.1, u + 0.1, v - 0.1, v + 0.1]), -3, y + 4); }
  for (const [u, v] of [[-14.9, 101], [-15, 156.6], [-23.6, 101.2]]) stoneBin(k, THREE, u - O[0], v - O[1]);
  for (const u of [-20.4, -17.9]) g.bench(u - O[0], 100.4 - O[1], -1, { wood: '#8f5a2e', iron: C.iron });
  [-9.8, -8.6, -7.4].forEach((u, i) => { const v = 101.9, y = ground(u, v) + 0.08; put(new THREE.TorusGeometry(0.36, 0.03, 4, 7, Math.PI).rotateY(Math.PI / 2), u, v, y + 0.5, C.steel); for (const s of [-0.36, 0.36]) box(u - 0.025, u + 0.025, v + s - 0.025, v + s + 0.025, y - 0.1, y + 0.5, C.steel); g.bike(u + 0.14 - O[0], v - O[1], C.bike[i], C.tire); });
  kit.wall(...R([-9.9, -7.1, 101.4, 102.4]), -3, 1.2);

  // 4. The loop: concrete lanes, dark pavers before the posts, the island with dry grass in a red curb, a white shuttle bus.
  const ROAD = 0.05;
  sheet([-7.4, 4.8, 163.5, 165.2], C.paver, ROAD, 2.6); sheet([-9.4, 6.8, 165.2, 168], C.paver, ROAD, 2.6); sheet([-9.4, -4.05, 168, 191], C.street, ROAD, 2.6); sheet([-1.05, 6.5, 168, 191], C.street, ROAD, 2.6); sheet([-4.05, -1.05, 183.4, 191], C.street, ROAD, 2.6);
  for (let v = 171; v < 191; v += 3.4) { line([-9.1, v], [-4.5, v], 0.035, C.joint, 0.064); line([-0.6, v], [6.3, v], 0.035, C.joint, 0.064); }
  sheet([-3.8, -1.3, 170, 181.4], C.dry, 0.2, 2.2);
  for (const u of [-3.95, -1.17]) line([u, 170], [u, 181.4], 0.2, C.red, 0.18);
  for (let i = 0; i < 26; i++) g.tuft(-3.6 + rnd() * 2.1, 170.4 + rnd() * 10.6 - O[1], 0.32, 0.3, C.straw, 7, 0.17);
  g.bellLamp(-2.6 - O[0], 171 - O[1], -1, LAMP);
  { const u = -7.4, v = 188, y = ground(u, v) + 0.05; box(u - 1.1, u + 1.1, v - 3.3, v + 2.3, y + 0.45, y + 2.75, C.bus); box(u - 1, u + 1, v + 2.3, v + 3.4, y + 0.45, y + 1.35, C.bus); box(u - 0.95, u + 0.95, v + 2.3, v + 2.75, y + 1.35, y + 2.1, C.glass); box(u - 1.12, u + 1.12, v - 2.9, v + 1.6, y + 1.5, y + 2.2, C.glass); box(u - 1.13, u + 1.13, v - 3.31, v + 2.31, y + 1.1, y + 1.22, C.stripe);
    for (const s of [-0.95, 0.95]) for (const t of [-2.2, 2.4]) put(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 10).rotateZ(Math.PI / 2), u + s, v + t, y + 0.42, C.tire); kit.wall(...R([u - 1.15, u + 1.15, v - 3.35, v + 3.45]), -3, y + 2.7); }

  // 5. The garage exit: asphalt between low curbs, stripes, STOP for drivers who leave, signs, an open gate arm; flax beside it.
  sheet([-18.8, -13.9, EXIT.v0 + 0.1, EXIT.v1 - 0.1], C.lane, 0.095, 1.6);
  for (const v of [EXIT.v0, EXIT.v1]) { const y = ground(-17, v); box(-19, -14.4, v - 0.12, v + 0.12, y - 0.4, y + 0.3, C.wall); kit.wall(...R([-19, -14.4, v - 0.12, v + 0.12]), -3, y + 0.3); }
  for (let i = 0; i < 7; i++) line([-13.6 + i * 0.56, 173.4], [-14.2 + i * 0.56, 176.6], 0.2, i % 2 ? C.white : C.yellow, 0.21);
  const S = { S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'] };
  const word = (at, lift) => [...'STOP'].forEach((ch, i) => S[ch].forEach((row, j) => [...row].forEach((on, c) => { if (on === '1') k.add(k.quad(...at(i, j, c).map(([u, v]) => [u - O[0], ground(u, v) + lift, v - O[1]])), C.white, [0, 1, 0]); })));
  word((i, j, c) => { const v = 173.6 + i * 0.74 + c * 0.18, u = -14.8 - j * 0.34; return rect(u - 0.34, u, v, v + 0.18); }, 0.112);
  { const u = -13.9, v = 172.5, y = ground(u, v); box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, y - 0.2, y + 2.4, C.steel); put(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 8).rotateY(Math.PI / 8).rotateZ(Math.PI / 2), u - 0.05, v, y + 2.15, C.red); put(new THREE.CylinderGeometry(0.38, 0.38, 0.02, 8).rotateY(Math.PI / 8).rotateZ(Math.PI / 2), u - 0.03, v, y + 2.15, C.white); kit.wall(...R([u - 0.08, u + 0.08, v - 0.08, v + 0.08]), -3, y + 2.4); }
  const EY = 4.75 - k.y0;
  box(-24.94, -24.84, 173.9, 176.2, EY - 0.33, EY + 0.33, C.blue);
  addBlockText('EXIT', { sCenter: 0, yCenter: EY, letterH: 0.4, maxW: 1.7, emitRect: (a, b, y0, y1) => box(-24.84, -24.81, 175.05 - b, 175.05 - a, y0, y1, C.white) });
  { const y = 1.5 - k.y0; box(-23.7, -23.3, 173.25, 173.6, y - 0.3, y + 1.05, C.yellow); put(new THREE.BoxGeometry(0.08, 0.12, 3).rotateX(-1.25), -23.5, 173.95, y + 2.2, C.white); kit.wall(...R([-23.75, -23.25, 173.2, 173.65]), -3, y + 1); }
  sheet([-24.2, -14.4, 169.4, 172.8], C.dry, 0.08, 1.7);
  for (const [u0, u1, v, n] of [[-23.6, -15.2, 171.4, 8], [-23.4, -15.6, 163, 7]]) for (let i = 0; i < n; i++) g.tuft(u0 + (u1 - u0) * i / (n - 1), v + (rnd() - 0.5) * 0.9 - O[1], 0.95, 1.35 + rnd() * 0.3, C.flax, 18, 0.05);
  for (let i = 0; i < 12; i++) g.tuft(-24 + rnd() * 9.2, 170 + rnd() * 2.4 - O[1], 0.4, 0.35, C.straw, 7, 0.05);

  // 6. Before the police department: the planting strip at the red curb, and the marks of the street.
  const strip = (v0, v1) => { sheet([-10.7, -9.75, v0, v1], C.soil, 0.172, 2); line([-9.62, v0], [-9.62, v1], 0.16, C.red, 0.168); for (let v = v0 + 0.6; v < v1 - 0.3; v += 1.1) if (rnd() > 0.35) g.dome(-10.2, v - O[1], 0.42 + rnd() * 0.08, 0.5 + rnd() * 0.15, pick(C.green), 0.16); else g.tuft(-10.2, v - O[1], 0.42, 0.5, C.straw, 9, 0.16); };
  strip(186, 199); strip(230.4, 260);
  for (const u of [-1.95, -1.6]) line([u, 204], [u, 262], 0.1, C.yellow, ROAD);
  for (const v of [195.4, 199.2]) for (let u = -8.8; u < 5.8; u += 1) k.add(k.quad(...[[u, v], [u + 0.5, v], [u + 0.8, v + 0.45], [u + 0.3, v + 0.45]].map(([p, q]) => [p - O[0], ground(p, q) + ROAD, q - O[1]])), Math.round(u) % 2 ? C.yellow : C.white, [0, 1, 0]);
  word((i, j, c) => { const u = -3 - i * 0.95 - c * 0.24, v = 209 - j * 0.42; return rect(u - 0.24, u, v - 0.42, v); }, ROAD);
  line([-8.9, 210.4], [-2.2, 210.4], 0.35, C.white, ROAD);
  for (const [u, v, s] of [[-10.2, 228.6, 1], [6.5, 206, -1], [6.4, 236, -1]]) { const y = ground(u, v) + 0.15; put(new THREE.CylinderGeometry(0.07, 0.1, 7.6, 8), u, v, y + 3.7, C.iron); box(Math.min(u, u + s * 1.8), Math.max(u, u + s * 1.8), v - 0.05, v + 0.05, y + 7.4, y + 7.5, C.iron); box(Math.min(u + s * 1.4, u + s * 2.1), Math.max(u + s * 1.4, u + s * 2.1), v - 0.14, v + 0.14, y + 7.3, y + 7.42, C.steel); kit.wall(...R([u - 0.12, u + 0.12, v - 0.12, v + 0.12]), -3, y + 7); }
  return k.finish();
}

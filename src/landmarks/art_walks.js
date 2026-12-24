// landmarks/art_walks.js: the ground around the Art Building: the walk, the beds and the entrance on its east side, the end of
// the drive beside its navy block, and the bark, the doors and the ramp at the north ends of its two wings.
//
// Frame of art_building.js: u runs ENE along its south face, v SSE, from the south-west corner. The east wall stands at u 78.7,
// the north walls at v -53.4, the low wing ends at v -27.
// Photos seen: eight street level pictures of August 2024. The bays of the walls give the places beside them (0.3 m), the height
// of the camera those further away (1 to 2 m). Measured (2020 LiDAR): the tall trees and their heights.
// Inferred: the beds between the pictures, the lamps out of view, the length of the ramp, the number of trees along the west wall.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { stoneBin } from './campus_atm_center.js';

const COS = 0.8621, SIN = 0.5067, at = (u, v) => [100.1 + u * COS + v * SIN, -60.3 - u * SIN + v * COS];
const world = ring => ring.map(p => at(...p)), rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const E = 78.7, N = -53.4, WALK = '#c4c0b7', SLAB = '#cbc6bb', BARK = '#b5a284';
const SYCAMORE = '#93994b', EVERGREEN = '#4b6b38', LOCUST = '#6f9c45', OLIVE = '#66774a';

// [u, v, kind, height, crown, color]
const TREES = [
  [82, -11, 0, 18, 4.6, EVERGREEN], [81.6, 1.6, 0, 7.4, 2.1, '#6f8f42'],                                          // in the beds of the east side
  [90.6, 8.6, 0, 14.3, 4.3, SYCAMORE], [90.6, 1.6, 0, 14.5, 4.3, SYCAMORE], [90.8, -8.4, 0, 15.2, 4, SYCAMORE],  // on the lawn
  [89.6, -24.9, 0, 14.6, 3.9, SYCAMORE], [88.7, -33.6, 0, 14.9, 4, LOCUST], [89.6, -42, 0, 16.2, 4.2, LOCUST], [90.2, -50, 0, 17.4, 4.6, LOCUST],
  [93.4, -4, 2, 13], [94.6, -20.4, 2, 13],                                                                     // fan palms
  [75, -57, 0, 11.6, 3.6, LOCUST], [63, -57.2, 0, 9, 3, LOCUST], [13.8, -57, 0, 9.2, 3.8, LOCUST],              // the north ends
  ...[[-54.3, 4.8], [-48.6, 5], [-42.4, 5.6], [-36.6, 5], [-30.8, 5.4], [-25, 5.2], [-19.2, 5.4], [-13.4, 5]].map(([v, h]) => [-1.9, v, 0, h, 1.7, OLIVE]),
];
const IVY = [[E, -18.4], [82.9, -18.4], [82.9, -8.6], [E, -6.3]], HEDGE = [79.5, 80.6, -46.4, -24.1];
const APRON = [[E, -6.3], [82.9, -8.6], [82.9, -2.3], [E, -2.5], [E, -3.45], [E - 0.6, -3.45], [E - 0.6, -5.95], [E, -5.95]], NORTH_APRON = [[68.2, N], [71.4, N], [73, -59.4], [66.2, -59.4]];
const RAMP = { u0: 2.6, u1: 6.4, end: 10.4, v0: -55.5, v1: N, top: 0.03 };                                    // west wing: up along the wall to the door
const WEST_APRON = [[0.4, -55.6], [10.6, -55.6], [10.6, -59.4], [0.4, -59.4]];

// The floor. It is drawn as flat shapes with sharp edges, so no two may overlap. The soft paint of the ground under it stays 0.4 m
// inside each shape; it keeps grass and trees away.
const shrink = ring => { // for shapes without inner corners, or nearly so
  const turn = Math.sign(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) * 0.4;
  return ring.map((p, i) => {
    const a = ring.at(i - 1), b = ring[(i + 1) % ring.length], n = (q, r) => { const L = Math.hypot(r[0] - q[0], r[1] - q[1]); return [-(r[1] - q[1]) / L, (r[0] - q[0]) / L]; };
    const [e, f] = [n(a, p), n(p, b)], k = turn / (1 + e[0] * f[0] + e[1] * f[1]);
    return [p[0] + (e[0] + f[0]) * k, p[1] + (e[1] + f[1]) * k];
  });
};
const LAWN = [[E, -51], [82.9, -51], [82.9, -18.4], [E, -18.4]];
const FLOORS = [
  [WALK, rect(58, 82.9, -65.9, -59.4)], [WALK, rect(-6.2, 18, -65.9, -59.4)],
  [WALK, [[82.9, -65.9], [87.4, -65.9], [87.4, -16], [87.95, 11.9], [82.9, 11.9]]], [WALK, rect(E, 82.9, -22.9, -21.1)],
  [SLAB, [[82.9, 11.9], [105, 11.9], [105, 18.2], [82.9, 18.2]]], [SLAB, APRON], [SLAB, NORTH_APRON], [SLAB, WEST_APRON],
  [BARK, [[E, -59.4], [82.9, -59.4], [82.9, -51], [E, -46.8]]],
  [BARK, [[73, -59.4], [E, -59.4], [E, N], [71.4, N]]], [BARK, [[60.2, -59.4], [66.2, -59.4], [68.2, N], [60.2, N]]],
  [BARK, [[-3.8, -59.4], [0.4, -59.4], [0.4, N], [0, N], [0, -2], [-3.8, -2]]], [BARK, rect(10.6, 18.3, -59.4, N)], [BARK, rect(0.4, 10.6, -55.6, N)],
  [BARK, [[E, -2.5], [82.9, -2.3], [82.9, 11.9], [E, 11.9]]], [BARK, IVY], [BARK, rect(-17, -6.3, -59.4, -57)],
];
// Trees of the bake that stood on open ground here. A spot of lawn under the bark keeps the random order of trees.js, so that
// all other trees on campus keep their shape.
const FELLED = [[61.3, -58], [13.8, -56.7], [-2.4, -48.8], [81.6, -14.1], [-1.9, -25.3]];

export const place = {
  name: 'Art Building walks',
  paving: [{ color: palette.grass, ring: world(LAWN) }, ...FLOORS.map(([color, ring]) => ({ color, ring: world(shrink(ring)) })), ...FELLED.map(([u, v]) => ({ color: palette.grass, ring: world(rect(u - 1, u + 1, v - 1, v + 1)) }))],
  clear: [world([[E, -60], [96, -60], [96, 12], [E, 12]]), world(rect(60.2, E, -59.4, N)), world([[-3.8, -59.4], [18.3, -59.4], [18.3, N], [0, N], [0, 0], [-3.8, 0]])],
  trees: TREES.map(([u, v, ...t]) => [...at(u, v), ...t]),
  seats: [[167.52, -103.57, 1.111, 0.69, 0.531, 1.55], [169.25, -104.58, 1.052, 0.636, 0.531, 1.55]],
};

export default function artWalks(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, at, Math.atan2(SIN, COS)), { y0, ground, add, quad, solid, lay, line, block, box, kit, finish } = k;
  const C = {
    joint: '#a29d93', band: '#b7a48f', white: '#e4e2da', curb: '#b8574b', yellow: '#cfa648', drain: '#4a4a48', soil: '#8b6d50',
    ivy: '#4f8038', leaves: ['#6a9c44', '#86b04f', '#3f6e30'], hedge: '#58803a', hedgeTop: '#7a9d4a', shrub: ['#4f7f38', '#639345', '#47733a'],
    straw: ['#a08e5c', '#8a9a55', '#b3a06a'], red: ['#7d3239', '#652731', '#94433f'], green: ['#6f9f48', '#5c8b3e', '#82ae55'],
    wood: '#a5532f', iron: '#26282b', pole: '#2b2f33', shade: '#8f979c', glow: '#fff2ca', blue: '#2c56a8', box: '#a9a59b', panel: '#e6e4dc', machine: '#2b3550', trunk: '#d8d2c0', bark: '#9a8f7c',
  };
  const UP = [0, 1, 0];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
  const hedge = (u0, u1, v0, v1, h) => { // clipped, in stretches that follow the ground
    const alongV = v1 - v0 > u1 - u0, L = alongV ? v1 - v0 : u1 - u0, n = Math.ceil(L / 1.6);
    for (let i = 0; i < n; i++) {
      const a = L * i / n, b = L * (i + 1) / n, r = alongV ? rect(u0, u1, v0 + a, v0 + b) : rect(u0 + a, u0 + b, v0, v1);
      const y = ground((r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2) + h + (rnd() - 0.5) * 0.1;
      block(r, y, C.hedge); add(quad(...r.map(([p, q]) => [p, y + 0.012, q])), C.hedgeTop, UP);
    }
    for (let i = 0; i < L * 3; i++) { // loose twigs over the edge
      const t = rnd() * L, s = rnd(), [u, v] = alongV ? [u0 + (u1 - u0) * s, v0 + t] : [u0 + t, v0 + (v1 - v0) * s];
      solid(new THREE.TetrahedronGeometry(0.13 + rnd() * 0.08).rotateY(rnd() * 6).translate(u, ground(u, v) + h, v), pick([C.hedge, C.hedgeTop]));
    }
  };
  const shrub = (u, v, r, colors = C.shrub) => { // a few round clumps
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + u * 7, d = i ? r * 0.5 : 0, q = r * (i ? 0.68 : 0.85); solid(new THREE.IcosahedronGeometry(q, 1).scale(1, 0.85, 1).translate(u + Math.cos(a) * d, ground(u, v) + q * 0.6, v + Math.sin(a) * d), colors[i % colors.length]); }
  };
  // Long narrow leaves out of one point: fountain grass, lilies, and on a stem the red cordylines.
  const leaves = (u, v, r, h, colors, n = 16, stem = 0) => {
    const y = ground(u, v) + stem;
    if (stem) solid(new THREE.CylinderGeometry(0.035, 0.05, stem + 0.1, 5).translate(u, y - stem / 2, v), C.bark);
    const out = colors.map(() => []);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + u, c = Math.cos(a), s = Math.sin(a), f = 0.45 + 0.55 * rnd(), w = 0.022 + r * 0.028, top = h * (1.15 - 0.5 * f);
      const m = [u + c * r * f * 0.55, y + top, v + s * r * f * 0.55], tip = [u + c * r * f, y + top * (0.5 + 0.35 * rnd()), v + s * r * f];
      out[i % colors.length].push([[u, y, v], [m[0] - s * w, m[1], m[2] + c * w], [m[0] + s * w, m[1], m[2] - c * w]], [[m[0] - s * w, m[1], m[2] + c * w], tip, [m[0] + s * w, m[1], m[2] - c * w]]);
    }
    out.forEach((t, i) => { add(t, colors[i], UP); add(t, colors[i], [0, -1, 0]); });
  };
  const cordyline = (u, v, h = 1.1) => { leaves(u, v, 0.75, 0.65, C.red, 17, h); leaves(u + 0.15, v + 0.1, 0.7, 0.6, C.red, 13, h * 0.45); };
  const lampPost = (u, v) => { // a black post with a dish on an arm toward the walk, and a plain banner
    const y = ground(u, v);
    solid(new THREE.CylinderGeometry(0.13, 0.2, 0.5, 8).translate(u, y + 0.15, v), C.pole);
    solid(new THREE.CylinderGeometry(0.05, 0.075, 5, 8).translate(u, y + 2.5, v), C.pole);
    box(u - 0.45, v, 0.9, 0.05, y + 4.72, y + 4.77, C.pole);
    solid(new THREE.CylinderGeometry(0.09, 0.3, 0.2, 12).translate(u - 0.85, y + 4.62, v), C.shade); solid(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12).translate(u - 0.85, y + 4.5, v), C.glow, 1);
    box(u + 0.42, v, 0.7, 0.04, y + 3.5, y + 4.7, C.blue); box(u + 0.42, v, 0.74, 0.05, y + 4.7, y + 4.74, C.pole); box(u + 0.42, v, 0.74, 0.05, y + 3.46, y + 3.5, C.pole);
    kit.wall(u - 0.14, u + 0.14, v - 0.14, v + 0.14, -1, y + 5);
  };
  const armLamp = (u, v, du) => { // a square post with a flat lamp on a short arm
    const y = ground(u, v);
    box(u, v, 0.13, 0.13, y - 0.2, y + 3.7, C.pole); box(u + du * 0.4, v, 0.95, 0.24, y + 3.7, y + 3.8, C.pole); box(u + du * 0.55, v, 0.5, 0.18, y + 3.67, y + 3.7, C.glow);
    kit.wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, -1, y + 3.8);
  };
  const rail = (a, b, ya, yb) => { // black, with a middle bar and posts; ya and yb are the floor under its ends
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.3)), turn = Math.atan2(b[1] - a[1], b[0] - a[0]), slope = Math.atan2(yb - ya, L);
    for (const h of [0.5, 0.92]) solid(new THREE.BoxGeometry(L + 0.04, 0.045, 0.045).rotateZ(slope).rotateY(-turn).translate((a[0] + b[0]) / 2, (ya + yb) / 2 + h, (a[1] + b[1]) / 2), C.iron);
    for (let i = 0; i <= n; i++) { const t = i / n; box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.05, 0.05, ya + (yb - ya) * t - 0.1, ya + (yb - ya) * t + 0.94, C.iron); }
    kit.wall(Math.min(a[0], b[0]) - 0.03, Math.max(a[0], b[0]) + 0.03, Math.min(a[1], b[1]) - 0.03, Math.max(a[1], b[1]) + 0.03, -1, Math.max(ya, yb) + 0.95);
  };

  for (const [color, ring] of FLOORS) if (ring !== IVY) lay(ring, color, 0.05);
  // 1. Joints of the walks, the darker band, the end of the drive with its red curbs and the word on it.
  for (let v = -58; v < 11; v += 3) line([82.95, v], [87.4, v], 0.03, C.joint, 0.078);
  line([85, -59], [85.2, 11.9], 0.03, C.joint, 0.092);
  for (let v = 12.6; v < 18; v += 2.8) line([88.4, v], [105, v], 0.03, C.joint, 0.078);
  for (let u = 88.4; u < 105; u += 2.8) line([u, 11.95], [u, 18.15], 0.03, C.joint, 0.092);
  line([87, 11.95], [87, 18.15], 1.9, C.band, 0.075);
  for (let u = 60; u < 83; u += 3) line([u, -65.6], [u, -59.6], 0.03, C.joint, 0.078);
  for (let u = -5; u < 18; u += 3) line([u, -65.6], [u, -59.6], 0.03, C.joint, 0.078);
  line([58.4, -62.6], [82.8, -62.6], 0.03, C.joint, 0.092);
  line([-6, -60.6], [17.6, -60.6], 0.24, C.drain, 0.09); // the drain along the drive of the west wing
  line([82.7, 12.2], [82.7, 17.2], 0.3, C.white, 0.06);
  for (const v of [12.05, 17.3]) for (let u = 70; u < 82.6; u += 1.8) { const y = ground(u + 0.9, v) + 0.14; block(rect(u, u + 1.8, v - 0.09, v + 0.09), y, C.curb); }
  const S = { S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'] };
  [...'STOP'].forEach((ch, i) => S[ch].forEach((row, j) => [...row].forEach((on, c) => { // to be read on the way out, towards +u
    if (on !== '1') return;
    const v = 13 + i * 0.95 + c * 0.24, u = 81.4 - j * 0.42;
    add(quad(...rect(u - 0.42, u, v, v + 0.24).map(([p, q]) => [p, ground(p, q) + 0.06, q])), C.white, UP);
  })));

  // 2. East side: the entrance between ivy and shrubs, two benches and two bins, the small steps, the hedge along the low wing.
  lay(IVY, C.ivy, (u, v) => 0.06 + 0.2 * Math.min(1, inset(IVY, u, v) / 0.5));
  const ivyLeaves = C.leaves.map(() => []);
  for (let i = 0; i < 1000; i++) {
    const u = E + rnd() * 4.3, v = -18.6 + rnd() * 12.4;
    if (!inRing(IVY, u, v)) continue;
    const y = ground(u, v) + 0.1 + 0.2 * Math.min(1, inset(IVY, u, v) / 0.5), a = rnd() * 6.3, r = 0.13 + rnd() * 0.1, p = (t, d, h) => [u + Math.cos(a + t) * r * d, y + h, v + Math.sin(a + t) * r * d];
    ivyLeaves[i % 3].push(...quad(p(0, 1, 0.06 * rnd()), p(1.6, 0.7, 0.05), p(3.1, 1, 0.1 * rnd()), p(4.7, 0.7, 0)));
  }
  ivyLeaves.forEach((t, i) => add(t, C.leaves[i], UP));
  line([82.9, -18.4], [82.9, -8.6], 0.1, C.soil, 0.075);
  const bench = (u, v) => { // wood on black iron, looking to -v
    const y = ground(u, v);
    for (let i = 0; i < 4; i++) box(u, v - 0.2 + i * 0.13, 1.85, 0.115, y + 0.43, y + 0.48, C.wood);
    for (let i = 0; i < 3; i++) box(u, v + 0.27 + i * 0.03, 1.85, 0.045, y + 0.56 + i * 0.13, y + 0.675 + i * 0.13, C.wood);
    for (const e of [-0.9, 0.9]) { box(u + e, v - 0.2, 0.06, 0.06, y - 0.1, y + 0.66, C.iron); box(u + e, v + 0.33, 0.06, 0.07, y - 0.1, y + 0.96, C.iron); box(u + e, v + 0.06, 0.07, 0.6, y + 0.64, y + 0.69, C.iron); box(u + e, v + 0.06, 0.05, 0.5, y + 0.36, y + 0.42, C.iron); }
    kit.prism(rect(u - 0.95, u + 0.95, v - 0.26, v + 0.4), y - 0.5, y + 0.5);
  };
  bench(80.05, -3); bench(82.05, -3);
  stoneBin(k, THREE, 83.35, -3.05); stoneBin(k, THREE, 83.35, -8.9);
  for (const [u, v, r] of [[79.7, -1.5, 0.75], [80.9, -1.3, 0.8], [82, -0.9, 0.75], [79.6, 0.3, 0.6], [82.1, 3.2, 0.6]]) shrub(u, v, r);
  hedge(79.2, 80.2, 9.3, 11.6, 0.8);
  leaves(81.6, 9.4, 1.1, 1, C.straw, 46); leaves(82, 7, 0.8, 0.8, C.green, 30); leaves(80.4, 5.2, 0.8, 0.8, C.straw, 30);
  for (const [u, v] of [[80.8, 7.9], [81.4, 8.1], [80.5, 6.9], [79.6, 6]]) leaves(u, v, 0.75, 1, C.red, 26);
  { const u = 82.3, v = 10.9, y = ground(u, v); box(u, v, 0.07, 0.07, y - 0.2, y + 2.25, C.pole); box(u, v, 0.05, 0.95, y + 1.65, y + 2.3, C.blue); kit.wall(u - 0.08, u + 0.08, v - 0.08, v + 0.08, -1, y + 2.3); }
  { // the small steps to the service door
    const top = ground(E, -21.9) + 0.2;
    block(rect(E, 79.7, -22.7, -21.1), top, C.box, { walk: false }); kit.box(E, 79.7, -22.7, -21.1, -1, top);
    for (const v of [-22.7, -21.1]) rail([E + 0.1, v], [79.65, v], top, top);
    leaves(79.6, -20.3, 0.8, 0.9, C.green, 30); shrub(79.5, -19.4, 0.6, C.green); shrub(79.6, -20.2, 0.45, C.green);
  }
  hedge(...HEDGE, 0.95);
  box(80.9, -48.4, 1.5, 0.8, ground(80.9, -48.4) - 0.2, ground(80.9, -48.4) + 0.45, C.box); kit.box(80.15, 81.65, -48.8, -48, -1, ground(80.9, -48.4) + 0.45);
  shrub(79.6, -50.8, 0.7); shrub(79.7, -48.2, 0.6);
  for (const [u, v, h] of [[79.8, -52.6, 1.1], [80.8, -53, 0.7], [81.4, -52, 0.9], [80.4, -51.6, 0.4], [79.6, -54.2, 1.3], [80.6, -54.6, 0.8], [81.6, -53.8, 0.5], [78.2, -55, 1], [77.2, -54.4, 1.2]]) cordyline(u, v, h);
  for (const v of [-9.5, -39, 7.5]) lampPost(88.2, v);
  { // the parking machine with its sign and block, at the corner of the lawn
    const u = 88.6, v = -57.6, y = ground(u, v);
    box(u, v, 0.5, 0.42, y - 0.2, y + 1.75, C.machine); box(u - 0.255, v, 0.02, 0.3, y + 1, y + 1.5, C.panel); box(u, v, 0.56, 0.48, y + 1.75, y + 1.82, C.box);
    block(rect(u - 0.45, u + 0.45, v - 1.6, v - 0.7), y + 0.75, C.box);
    box(u, v + 0.6, 0.06, 0.06, y - 0.2, y + 2.6, C.pole); box(u, v + 0.6, 0.04, 0.6, y + 1.9, y + 2.55, C.panel);
    kit.wall(u - 0.28, u + 0.28, v - 0.24, v + 0.63, -1, y + 1.8);
  }

  // 3. North end of the east wing: bark, lilies along the wall west of the door, cordylines and a bin east of it.
  for (let u = 60.9; u < 67.8; u += 0.72) for (const v of [-54.2, -55, -55.8]) if (rnd() > 0.12) leaves(u + rnd() * 0.4, v + rnd() * 0.3, 0.75, 0.7, C.green, 15);
  stoneBin(k, THREE, 72.1, -54.1); cordyline(74, -54.2, 1);
  armLamp(76.6, -59.2, 0); armLamp(13.2, -59, 0);

  kit.box(68.4, 71.3, N - 0.1, N + 1.4, -1.5, FLOOR - y0 + 0.02); // the floor of the door recess
  // 4. North end of the west wing: the ramp with its landing and rails.
  const top = FLOOR - y0 + RAMP.top, foot = ground(RAMP.u0, (RAMP.v0 + RAMP.v1) / 2) + 0.02;
  const { u0, u1, end, v0, v1 } = RAMP;
  block(rect(u1, end, v0, v1), top, SLAB, { walk: false }); kit.box(u1, end, v0, v1, -1.5, top);
  kit.box(u1 + 0.6, end - 0.3, v1, v1 + 1.4, -1.5, top); // and of the recess behind it
  add(quad([u0, foot, v0], [u1, top, v0], [u1, top, v1], [u0, foot, v1]), SLAB, UP);
  for (const [v, s] of [[v0, -1], [v1, 1]]) add([[[u0, foot - 0.6, v], [u1, foot - 0.6, v], [u1, top, v]], [[u0, foot - 0.6, v], [u1, top, v], [u0, foot, v]]], C.box, [0, 0, s]);
  kit.ramp(u0, u1, v0, v1, foot, top, 'u');
  rail([u0, v0], [u1, v0], foot, top); rail([u1, v0], [end, v0], top, top); rail([end, v0], [end, v1 - 0.25], top, top); rail([u0, v1 - 0.12], [u1, v1 - 0.12], foot, top);

  // 5. Low planting and things west of the walk.
  for (let u = -16.6; u < -8; u += 0.9) for (const v of [-58.6, -57.6]) leaves(u + rnd() * 0.4, v + rnd() * 0.3, 0.7, 0.55, C.green, 12);
  stoneBin(k, THREE, -7, -58.6);
  { const u = -8.4, v = -54, y = ground(u, v); block(rect(u - 1, u + 1, v - 0.45, v + 0.45), y + 0.45, C.box); }
  armLamp(-6.7, -50.5, 0);

  // Pale trunks and limbs of the sycamores, up into the crowns of the trees in `place`.
  for (const [u, v, , h, , color] of TREES) if (color === SYCAMORE) {
    const y = ground(u, v);
    solid(new THREE.CylinderGeometry(0.31, 0.42, h * 0.42, 9).translate(u, y + h * 0.21 - 0.1, v), C.trunk); solid(new THREE.CylinderGeometry(0.42, 0.72, 0.35, 9).translate(u, y + 0.1, v), C.trunk);
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + u, L = h * 0.34, lean = 0.42 + (i % 2) * 0.2; solid(new THREE.CylinderGeometry(0.09, 0.2, L, 6).translate(0, L / 2, 0).rotateZ(-lean).rotateY(-a).translate(u, y + h * 0.23, v), C.trunk); }
    lay(Array.from({ length: 10 }, (_, i) => [u + Math.cos(i * 0.628) * 1.05, v + Math.sin(i * 0.628) * 1.05]), C.soil, 0.07);
    kit.prism(Array.from({ length: 8 }, (_, i) => [u + Math.cos(i * 0.785) * 0.4, v + Math.sin(i * 0.785) * 0.4]), -1, y + 3);
  }
  return finish();
}

const FLOOR = 0.505; // the level of the Art Building, `building.base` in art_building.js
function inRing(ring, u, v) {
  let hit = false;
  ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; if ((b > v) !== (d > v) && u < (c - a) * (v - b) / (d - b) + a) hit = !hit; });
  return hit;
}
function inset(ring, u, v) { // distance to an outline
  return Math.min(...ring.map(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length], t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(a + (c - a) * t - u, b + (d - b) * t - v); }));
}

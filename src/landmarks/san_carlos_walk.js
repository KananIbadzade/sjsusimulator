// landmarks/san_carlos_walk.js: Paseo de San Carlos between the Event Center and the recreation center, from S 7th Street to the
// lawn of the Health Building: the paved drive, the planting strip with its trees, stones and benches, the south walk, the bike
// racks and the fenced yard under the overhang of the Event Center, and the east end with its hedges and the map pillar.
//
// Campus frame: u to the east-north-east (along the walk), v to the south-south-east. The terrace wall of the Event Center stands
// at v 80.5, the edge of its overhang at v 79, the wall under it at v 74.6, the north wall of the recreation center at v 98.2.
// Photos seen: ten street level pictures of August 2024, solved for their camera against those walls (about 1 m). The map gives
// the planting beds and the walks across them; the campus overhead map gives the ends of the yard. 2020 LiDAR: the big east trees.
// Inferred: the number of small trees, shrubs and lamps between the pictures. The gate of the service road stands open here.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { addBlockText } from './garage_kit.js';
import { stoneBin } from './campus_atm_center.js';

const COS = 0.8585, SIN = 0.5128, at = (u, v) => [COS * u + SIN * v, -SIN * u + COS * v];
const world = ring => ring.map(p => at(...p)), rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const GREY = '#aeaca5', TAN = '#bab4a7', SLAB = '#c9c5bb', SAND = '#bfae90', BARK = '#94765a', CHIPS = '#a27a62', STONES = '#a39d92';
const A = 86.8, B = 95.1; // the planting strip lies between the drive and the south walk
// Beds: west and east end at A, west and east end at B.
const BEDS = [[16.3, 40.6, 23.2, 47.7], [43.2, 65.2, 50.3, 58.3], [67.7, 71.6, 60.6, 78.5], [73.9, 94.3, 81, 89.5], [96.5, 104.6, 91.6, 111], [139.2, 152.8, 133.9, 158]];
const span = ([a, b, c, d], v) => { const t = (v - A) / (B - A); return [a + (c - a) * t, b + (d - b) * t]; };
const slice = (bed, v0, v1) => { const [a, b] = span(bed, v0), [c, d] = span(bed, v1); return [[a, v0], [b, v0], [d, v1], [c, v1]]; };
const between = (p, q) => [[p[1], A], [q[0], A], [q[2], B], [p[3], B]];
const LAWN = [[172.2, 88.7], [191.5, 88.7], [196.3, B], [168.7, B]];

const FLOORS = [ // drawn as flat shapes with sharp edges; no two overlap. Four corners each, two sides along the walk
  [SAND, rect(12.9, 75.5, 80.5, 81.4)], [GREY, rect(12.9, 203, 81.4, 82.9)], [TAN, rect(12.9, 203, 82.9, 84.2)], [GREY, rect(12.9, 203, 84.2, A)],
  [SLAB, rect(6, 12.9, 81.4, A)], [SLAB, [[6, A], [16.3, A], [23.2, B], [6, B]]], [SLAB, rect(6, 23.2, B, 98.1)],
  [SLAB, between(BEDS[0], BEDS[1])], [SLAB, between(BEDS[1], BEDS[2])], [SLAB, between(BEDS[2], BEDS[3])], [SLAB, between(BEDS[3], BEDS[4])],
  [SLAB, rect(23.2, 111, B, 97)], [SLAB, rect(23.2, 29.4, 97, 98.1)], [BARK, rect(29.4, 109, 97, 98.1)],
  [SLAB, [[104.6, A], [139.2, A], [133.9, B], [111, B]]], [SLAB, rect(111, 133.9, B, 98.3)], [SLAB, rect(133.9, 170.8, B, 97)], [BARK, rect(133.9, 156.4, 97, 98.3)],
  [SLAB, [[152.8, A], [203, A], [203, 88.7], [153.99, 88.7]]], [SLAB, [[153.99, 88.7], [172.2, 88.7], [168.7, B], [158, B]]], [SLAB, [[191.5, 88.7], [203, 88.7], [203, B], [196.3, B]]], [SLAB, rect(170.8, 203, B, 97.6)],
  [CHIPS, rect(75.7, 107.5, 74.7, 81.4)], [SLAB, rect(107.5, 153, 76, 81.4)], [BARK, rect(107.5, 153, 74.7, 76)], [BARK, rect(155.5, 167.4, 78.4, 81.4)],
  ...BEDS.flatMap(b => [[SAND, slice(b, A, 87.9)], [BARK, slice(b, 87.9, 92.3)], [STONES, slice(b, 92.3, 93.5)], [SAND, slice(b, 93.5, B)]]),
];
const MYRTLE = '#566f40', SMALL = [22.5, 28, 33.5, 39, 47.5, 53, 58.5, 67.3, 72.3, 79.5, 85, 90, 97, 102.5, 141, 146.5, 152];
const TREES = [
  ...SMALL.map((u, i) => [u, 89.7 + (i % 3) * 0.35, 0, 4.7 + (i % 4) * 0.25, 2.2, MYRTLE]),
  [197.6, 78.9, 0, 12.4, 4.2, '#688f45'], [189.4, 78.7, 0, 12.2, 3.9, '#688f45'], [172.8, 77.4, 0, 5.4, 2.7, '#55693f'],
];
const BENCHES = [[24, 87.45, -1], [56.4, 87.45, -1], [86.6, 87.45, -1], [37, 94.3, 1], [66.4, 94.3, 1], [165.6, 94, -1]]; // the way they look along v
const FELLED = [[53.8, 91.8]]; // a tree of the bake on open ground: a spot of lawn under the bark keeps the random order of trees.js

// The paint under the shapes keeps grass and trees away and stays 0.4 m inside them.
export const shrink = ring => {
  const turn = Math.sign(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) * 0.4;
  return ring.map((p, i) => {
    const n = (q, r) => { const L = Math.hypot(r[0] - q[0], r[1] - q[1]); return [-(r[1] - q[1]) / L, (r[0] - q[0]) / L]; };
    const e = n(ring.at(i - 1), p), f = n(p, ring[(i + 1) % ring.length]), k = turn / (1 + e[0] * f[0] + e[1] * f[1]);
    return [p[0] + (e[0] + f[0]) * k, p[1] + (e[1] + f[1]) * k];
  });
};
export const place = {
  name: 'Paseo de San Carlos',
  paving: [{ color: '#bdb8ac', ring: world(shrink([[6, 80.9], [203, 80.9], [203, 97.6], [156, 97.6], [156, 98.2], [6, 98.2]])) }, { color: CHIPS, ring: world(rect(76, 152.6, 75, 81.6)) },
    { color: palette.grass, ring: world(LAWN) }, ...FELLED.map(([u, v]) => ({ color: palette.grass, ring: world(rect(u - 1, u + 1, v - 1, v + 1)) }))],
  clear: [world(rect(8, 168, 74, 98.3)), world(rect(168, 203, 74, 97.6))],
  trees: TREES.map(([u, v, ...t]) => [...at(u, v), ...t]),
  seats: [[65.382, 62.657, 0.566, 0.147, 0.538, 1.55], [93.197, 46.042, 0.631, 0.217, 0.538, 1.55], [119.124, 30.556, 0.742, 0.334, 0.538, 1.55], [80.188, 62.095, 0.831, 0.45, -2.603, 1.55], [105.428, 47.018, 0.941, 0.543, -2.603, 1.55], [190.304, -4.332, 1.029, 0.603, 0.538, 1.55]],
};

export default function sanCarlosWalk(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, at, Math.atan2(SIN, COS)), { ground, add, quad, solid, line, block, box, kit, finish } = k;
  const C = {
    joint: '#8f8c84', brick: '#8d8a86', dark: '#5b5a58', shrub: ['#6d5c3e', '#7d6f45', '#5f6338', '#857349'], green: ['#4f7a39', '#63903f', '#44702f'], hedge: '#47662f', hedgeTop: '#5b7d3b',
    stem: '#b08d74', pebble: ['#b7b3aa', '#8f8c86', '#c9c3b6', '#76777a'], iron: '#24282c', steel: '#b9bfc3', slat: '#d5d6d2', glow: '#fff2ca', yellow: '#e0b52c',
    banner: '#e8e6de', blue: '#2857a5', gold: '#dfa32f', navy: '#26365c', cap: '#b9bcb8', plaster: '#ad4f2d', mesh: '#c9ced1', tire: '#2a2a2a', stone: '#c1a987',
  };
  const UP = [0, 1, 0];
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
  const dome = (u, v, r, h, color) => solid(new THREE.SphereGeometry(r, 7, 2, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, h / r, 1).translate(u, ground(u, v) + 0.02, v), color);
  const tube = (u, v, y, r1, r0, h, color, glow = 0, n = 7) => solid(new THREE.CylinderGeometry(r1, r0, h, n).translate(u, y + h / 2, v), color, glow);

  // 1. Floors, joints, the drain-like dark line around the entrance of the recreation center.
  for (const [color, [a, b, c, d]] of FLOORS) { // in pieces of about 2 m, so that they follow the ground
    const n = Math.ceil(Math.max(b[0] - a[0], c[0] - d[0]) / 2.1), m = Math.ceil((d[1] - a[1]) / 2.3), out = [];
    const p = (i, j) => { const t = j / m, l = a[0] + (d[0] - a[0]) * t, r = b[0] + (c[0] - b[0]) * t, u = l + (r - l) * i / n, v = a[1] + (d[1] - a[1]) * t; return [u, ground(u, v) + 0.05, v]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push(...quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)));
    add(out, color, UP);
  }
  for (let u = 17; u < 203; u += 6) line([u, 81.5], [u, A], 0.035, C.joint, 0.078);
  for (let u = 26; u < 111; u += 3) line([u, B], [u, 97], 0.03, C.joint, 0.078);
  for (let u = 109; u < 134; u += 3) line([u, A], [u, u < 111 ? 91 : 98], 0.03, C.joint, 0.078);
  for (const v of [89.6, 92.4, B]) line([v < 90 ? 107.4 : 111, v], [v < 92 ? 137 : 134, v], 0.03, C.joint, 0.092);
  for (let u = 159; u < 203; u += 3.6) line([u, B], [u, 97], 0.03, C.joint, 0.078);
  for (let u = 8; u < 23; u += 2.6) line([u, 81.5], [u, 98], 0.03, C.joint, 0.078, (p, q) => p > span(BEDS[0], q)[0] && q < B && q > A);
  for (const v of [84.2, 86.8, 89.4, 92, 94.6]) line([6.1, v], [v < A ? 12.8 : span(BEDS[0], v)[0], v], 0.03, C.joint, 0.092);
  line([8, 97.4], [23.2, 97.4], 0.35, C.dark, 0.105);

  // 2. The planting strip: small trees with many stems, brown shrubs on both sides, a bed of stones.
  for (const [u, v, , h, , color] of TREES) if (color === MYRTLE) {
    const y = ground(u, v);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + u, L = h * 0.52, lean = 0.3 + (i % 2) * 0.12;
      solid(new THREE.CylinderGeometry(0.03, 0.06, L, 5, 1, true).translate(0, L / 2, 0).rotateZ(-lean).rotateY(-a).translate(u + Math.cos(a) * 0.1, y, v + Math.sin(a) * 0.1), C.stem);
    }
  }
  for (const bed of BEDS) {
    for (const v of [88.4, 91.7]) { const [a, b] = span(bed, v); for (let u = a + 0.9; u < b - 0.7; u += 1.25 + rnd() * 0.9) dome(u, v + (rnd() - 0.5) * 0.4, 0.5 + rnd() * 0.2, 0.5 + rnd() * 0.22, pick(C.shrub)); }
    const [a, b] = span(bed, 92.9);
    for (let u = a + 0.3; u < b - 0.3; u += 0.44) { const v = 92.45 + rnd() * 0.9, r = 0.1 + rnd() * 0.1; solid(new THREE.OctahedronGeometry(r).scale(1.3, 0.7, 1).rotateY(rnd() * 3).translate(u, ground(u, v) + 0.09, v), pick(C.pebble)); }
  }
  for (let u = 47; u < 108.6; u += 1.5) dome(u, 97.55, 0.68, 0.72 + rnd() * 0.15, pick(C.green)); // along the stone wall
  for (let u = 30.2; u < 46; u += 1.35) dome(u, 97.6, 0.5, 0.6, pick(C.green));

  // 3. Benches with a bin beside each, lamps on both sides, banners on some of them.
  for (const [u, v, look] of BENCHES) {
    const y = ground(u, v), b = (du, dv, w, d, p, q, color) => box(u + du, v + look * dv, w, d, y + p, y + q, color);
    for (let i = 0; i < 4; i++) b(0, 0.2 - i * 0.13, 1.8, 0.1, 0.43, 0.47, C.slat);
    for (let i = 0; i < 3; i++) b(0, -0.29 - i * 0.03, 1.8, 0.04, 0.54 + i * 0.12, 0.64 + i * 0.12, C.slat);
    for (const e of [-0.82, 0.82]) { b(e, 0.2, 0.05, 0.05, -0.05, 0.43, C.steel); b(e, -0.36, 0.05, 0.06, -0.05, 0.9, C.steel); b(e, -0.06, 0.05, 0.5, 0.38, 0.43, C.steel); }
    b(1.75, -0.1, 0.42, 0.5, -0.05, 1.05, C.steel); b(1.75, -0.1, 0.44, 0.34, 0.12, 0.92, C.iron);
    kit.prism(rect(u - 0.92, u + 0.92, v - 0.36, v + 0.36), y - 0.5, y + 0.47); kit.wall(u + 1.5, u + 2, v - 0.35, v + 0.35, -2, y + 1.05);
  }
  const lamp = (u, v, side, flag) => {
    const y = ground(u, v);
    tube(u, v, y - 0.1, 0.13, 0.2, 0.6, C.iron); tube(u, v, y + 0.4, 0.05, 0.075, 4.6, C.iron);
    box(u, v + side * 0.42, 0.05, 0.9, y + 4.72, y + 4.77, C.iron);
    tube(u, v + side * 0.85, y + 4.28, 0.07, 0.27, 0.42, C.iron, 0, 9); tube(u, v + side * 0.85, y + 4.24, 0.2, 0.2, 0.04, C.glow, 1, 9);
    if (flag) { box(u, v - side * 0.45, 0.03, 0.66, y + 3.4, y + 4.7, C.banner); box(u, v - side * 0.45, 0.04, 0.68, y + 3.38, y + 3.72, C.blue); box(u, v - side * 0.45, 0.04, 0.68, y + 3.74, y + 3.82, C.gold); }
    kit.wall(u - 0.13, u + 0.13, v - 0.13, v + 0.13, -2, y + 5);
  };
  [18.6, 39.2, 61.2, 83.4, 100.6, 150.2].forEach((u, i) => lamp(u, 87.3, -1, i % 2 === 0));
  for (const u of [28.6, 51.8, 73.6, 96.4]) lamp(u, 94.2, 1, false);
  lamp(174, 96, -1, true);

  // 4. Under the overhang: bike racks, some bikes, bushes between the columns, and the yard with its fence.
  for (let u = 78.4; u < 106.5; u += 1.35) { // hoops across the walk
    const y = ground(u, 80), r = 0.36;
    solid(new THREE.TorusGeometry(r, 0.032, 3, 7, Math.PI).rotateY(Math.PI / 2).translate(u, y + 0.55, 80), C.steel);
    for (const s of [-r, r]) solid(new THREE.CylinderGeometry(0.032, 0.032, 0.7, 4, 1, true).translate(u, y + 0.2, 80 + s), C.steel);
  }
  kit.wall(78.3, 106, 79.6, 80.4, -2, ground(92, 80) + 0.9);
  for (const [u, color] of [[80.2, '#3a3f46'], [88.6, '#a33b34'], [89.8, '#2f6fa3'], [101.8, '#3a3f46']]) { // bikes, leaning on the hoops
    const y = ground(u, 80) + 0.06, bar = (v0, y0, v1, y1) => { const L = Math.hypot(v1 - v0, y1 - y0); solid(new THREE.BoxGeometry(0.035, 0.035, L).rotateX(-Math.atan2(y1 - y0, v1 - v0)).translate(u - 0.1, y + (y0 + y1) / 2, (v0 + v1) / 2), color); };
    for (const v of [79.45, 80.5]) solid(new THREE.TorusGeometry(0.32, 0.024, 3, 11).rotateY(Math.PI / 2).translate(u - 0.1, y + 0.34, v), C.tire);
    bar(79.45, 0.34, 79.85, 0.36); bar(79.45, 0.34, 79.72, 0.8); bar(79.85, 0.36, 79.7, 0.9); bar(79.85, 0.36, 80.35, 0.82); bar(79.74, 0.78, 80.35, 0.84); bar(80.33, 0.95, 80.5, 0.34);
    box(u - 0.1, 79.69, 0.12, 0.24, y + 0.89, y + 0.94, C.tire); box(u - 0.1, 80.33, 0.5, 0.03, y + 0.95, y + 0.98, C.tire);
  }
  for (let u = 77.2; u < 107; u += 1.5) if (Math.abs((u - 80) % 8.5) > 0.9) { dome(u, 77.3 + rnd() * 0.3, 0.85, 1 + rnd() * 0.3, pick(C.green)); dome(u + 0.7, 77.9, 0.55, 0.75, pick(C.green)); }
  for (let u = 129; u < 152; u += 2.9) dome(u, 75.4, 0.6, 0.7 + rnd() * 0.5, pick(C.green));
  const fence = (a, b, h, color, step) => { // pickets between two rails
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 2.5)), alongU = Math.abs(du) > 0.5;
    for (let i = 0; i <= n; i++) { const u = a[0] + du * L * i / n, v = a[1] + dv * L * i / n; box(u, v, 0.08, 0.08, ground(u, v) - 0.1, ground(u, v) + h + 0.08, C.iron); }
    const y = Math.min(ground(...a), ground(...b)), [mu, mv] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const q of [0.15, h - 0.05]) box(mu, mv, alongU ? L : 0.045, alongU ? 0.045 : L, y + q, y + q + 0.05, C.iron);
    for (let t = step; t < L; t += step) {
      const u = a[0] + du * t, v = a[1] + dv * t, w = 0.013, p = (s, q) => [u + du * s, y + q, v + dv * s], face = quad(p(-w, 0.1), p(w, 0.1), p(w, h), p(-w, h));
      add(face, color, [-dv, 0, du]); add(face, color, [dv, 0, -du]);
    }
    kit.wall(Math.min(a[0], b[0]) - 0.04, Math.max(a[0], b[0]) + 0.04, Math.min(a[1], b[1]) - 0.04, Math.max(a[1], b[1]) + 0.04, -2, y + h);
  };
  fence([108, 82.2], [128.6, 82.2], 2.3, C.mesh, 0.22);
  for (const u of [108, 128.6]) fence([u, 74.8], [u, 82.2], 2.5, C.iron, 0.16);
  stoneBin(k, THREE, 129.4, 81.4);

  // 5. The west end: three folded steel posts, a bin at the box office. The name and the stone joints of the recreation center.
  for (const [u, v] of [[17.6, 88.9], [19.5, 91.2], [21.4, 93.5]]) {
    const y = ground(u, v);
    box(u, v, 0.34, 0.12, y - 0.1, y + 2.7, C.steel);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) for (const f of [-1, 1]) { const q = y + 0.2 + i * 0.31, x = f * 0.066; add([[[u, q, v + x], [u + s * 0.16, q + 0.13, v + x], [u + s * 0.16, q + 0.25, v + x]], [[u, q, v + x], [u + s * 0.16, q + 0.25, v + x], [u, q + 0.12, v + x]]], C.dark, [0, 0, f]); }
    kit.wall(u - 0.18, u + 0.18, v - 0.1, v + 0.1, -2, y + 2.7);
  }
  stoneBin(k, THREE, 11.7, 81.6);
  ['SPARTAN RECREATION', 'AND AQUATIC CENTER'].forEach((text, i) => addBlockText(text, { sCenter: 101.7, yCenter: ground(22, 101) + 4.55 - i * 0.42, letterH: 0.3, emitRect: (a, b, p, q) => add(quad([23.1, p, a], [23.1, p, b], [23.1, q, b], [23.1, q, a]), C.iron, [-1, 0, 0]) }));
  const wall = 98.19, base = ground(60, 97.8);
  for (let u = 52.6; u < 111; u += 1.7) box(u, wall, 0.025, 0.02, base + 0.65, base + 4.2, C.stone);
  for (const y of [1.7, 2.95]) box(81.4, wall, 59.6, 0.02, base + y, base + y + 0.025, C.stone);
  for (let i = 0; i < 4; i++) box(58.5, wall - 0.02, 13, 0.04, base + 0.2 + i * 0.13, base + 0.28 + i * 0.13, C.dark); // the low vent

  // 6. The east end: hedges, a red wall and an open gate beside the Event Center, bollards, hydrants, bushes, the map pillar.
  for (const [a, b] of [[156, 160.4], [161.6, 167]]) for (let u = a; u < b - 0.1; u += (b - a) / 3) {
    const y = ground(u, 80) + 1.15, r = rect(u, u + (b - a) / 3, 79.3, 80.5);
    block(r, y, C.hedge); add(quad(...r.map(([p, q]) => [p, y + 0.012, q])), C.hedgeTop, UP);
  }
  block(rect(155.4, 167.3, 78.5, 78.75), ground(161, 78.6) + 2.2, C.plaster);
  fence([172.2, 73.6], [172.2, 78.5], 2.2, C.blue, 0.3);
  for (const [u, v] of [[167.4, 78.6], [172.2, 78.6]]) { box(u, v, 0.16, 0.16, ground(u, v) - 0.2, ground(u, v) + 2.4, C.blue); kit.wall(u - 0.08, u + 0.08, v - 0.08, v + 0.08, -2, ground(u, v) + 2.4); }
  stoneBin(k, THREE, 161, 81.1);
  for (const u of [162.2, 163.4, 165.8, 167]) { const y = ground(u, 81.1); tube(u, 81.1, y - 0.1, 0.08, 0.08, 1.15, C.yellow); kit.wall(u - 0.1, u + 0.1, 81, 81.2, -2, y + 1.05); }
  for (const [u, v] of [[170.6, 88.9], [193.4, 88.2]]) {
    const y = ground(u, v);
    tube(u, v, y, 0.17, 0.2, 0.1, C.yellow); tube(u, v, y + 0.1, 0.12, 0.13, 0.52, C.yellow); tube(u, v, y + 0.62, 0.04, 0.15, 0.16, C.yellow);
    box(u, v, 0.42, 0.12, y + 0.4, y + 0.52, C.yellow); kit.wall(u - 0.2, u + 0.2, v - 0.15, v + 0.15, -2, y + 0.8);
  }
  for (let u = 180; u < 199; u += 1.5) { dome(u, 67.6, 0.95, 1.1 + rnd() * 0.3, pick(C.green)); dome(u + 0.6, 68.3, 0.6, 0.7, rnd() > 0.6 ? '#9a4a3e' : pick(C.green)); }
  { // the pillar with the campus map: plain blocks of color, no marks
    const u = 201.2, v = 79.3, y = ground(u, v);
    box(u, v, 1.5, 0.95, y - 0.2, y + 0.35, C.cap); box(u, v, 1.1, 0.62, y + 0.35, y + 2.75, C.navy); box(u, v, 1.5, 0.95, y + 2.75, y + 2.88, C.cap);
    for (const e of [-0.6, 0.6]) box(u + e, v, 0.1, 0.7, y + 0.35, y + 2.75, C.cap);
    box(u, v + 0.315, 0.86, 0.02, y + 1.65, y + 2.35, '#8fa9b8');
    for (let i = 0; i < 12; i++) box(u - 0.33 + (i % 4) * 0.22, v + 0.33, 0.13 + rnd() * 0.05, 0.02, y + 1.74 + Math.floor(i / 4) * 0.2, y + 1.86 + Math.floor(i / 4) * 0.2, pick([C.gold, C.blue, '#c9665a', C.banner]));
    for (let i = 0; i < 7; i++) box(u - 0.1, v + 0.315, 0.6 - (i % 3) * 0.1, 0.015, y + 0.8 + i * 0.1, y + 0.83 + i * 0.1, C.banner);
    box(u - 0.2, v + 0.315, 0.4, 0.015, y + 2.46, y + 2.54, C.gold);
    kit.wall(u - 0.75, u + 0.75, v - 0.48, v + 0.48, -2, y + 2.9);
  }
  return finish();
}

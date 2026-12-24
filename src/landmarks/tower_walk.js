// landmarks/tower_walk.js: the long walk under two rows of trees from the library to Washington Square Hall, west of the lawn of
// Tower Hall, and Paseo de San Antonio from there past the Spartan Memorial to the Faculty Offices.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: eight street level pictures of 2024. Measured (2020 LiDAR): the rows of trees and their heights.
// Inferred: the width of the walks from the photos, the distance between benches, the spots of small things.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { addBlockText } from './garage_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { shrink } from './san_carlos_walk.js';

const O = [-224, -90], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  walk: '#a5a39d', edge: '#c3beb3', slab: '#c0bbb0', joint: '#86837c', soil: '#8a6f52', bark: '#8d5f45', iron: '#25292d', wood: '#8f5a2e', steel: '#aeb3b5', phone: '#2b62bd', red: '#b8433a', lid: '#6b6a66', rock: '#9b958a', board: '#33413c', sheet: '#dfe4d8', bike: ['#2f62b8', '#8f3a35', '#33383d'], tire: '#1f2328',
  green: ['#4f7439', '#628a45', '#43652f'], pale: ['#7c9a62', '#6d8c55'], white: '#efe9ea', pink: '#e3b9c4',
};
// The edges of the walks: [v, west, east] along the tree walk on both sides of the brick crossing, [u, north, south] along the Paseo.
const WALK = [[[-183, -227.8, -222.4], [-164, -227.6, -222.4], [-112, -226.8, -221.4]], [[-84, -226.2, -221], [-26, -226, -220.8]]];
const PASEO = [[-236.6, -24.6, -19.8], [-223, -26.4, -21], [-178, -25.8, -20.4], [-160, -24.2, -19], [-136, -24, -18.9], [-129, -22.9, -20.3]];
const strips = [...WALK.map(w => w.slice(1).map(([v, a, b], i) => [[w[i][1], w[i][0]], [w[i][2], w[i][0]], [b, v], [a, v]])), PASEO.slice(1).map(([u, a, b], i) => [[PASEO[i][0], PASEO[i][1]], [u, a], [u, b], [PASEO[i][0], PASEO[i][2]]])];
const SLAB = [[-232.4, -180.5], [-227.8, -180.5], [-227.6, -164], [-227.3, -145], [-232.4, -145]];   // light concrete between the walk and the plaza of the library
const SIDE = [[-237.2, -54], [-235.4, -54], [-235.4, -24.6], [-237.2, -24.6]];                       // the path at the brick foot of Washington Square Hall
const BARK = [[-228.4, -20.4], [-204, -20.6], [-204, -15.4], [-228.4, -15.4]];
const MULBERRY = '#5f8f3c', DEEP = '#54823a', FRESH = '#6b9a45';
const WEST = [[-229.1, -175.6, 9.4], [-229.1, -167.6, 9], [-229, -160.2, 9.6], [-228.9, -153, 8.8], [-228.8, -146.8, 9.4], [-228.6, -135, 9.6], [-228.4, -124, 9.2], [-228.2, -116, 8.6]];
const EAST = [[-220.4, -174.2, 10.4], [-220.9, -168.6, 11], [-220.8, -162.8, 9.8], [-220.6, -149.6, 9.6], [-220.4, -141.4, 10], [-220.1, -133.6, 9.4], [-219.9, -125.8, 9], [-219.6, -118, 8.8]];
const SOUTH = [[-227.6, -71.4, 7.8], [-227.6, -63.8, 7.4], [-227.6, -56.4, 7.6], [-227.6, -49.2, 7.4], [-227.6, -41.4, 7.8], [-227.8, -32.6, 7.6], [-219.4, -78, 7.6], [-219.3, -70.4, 7.8], [-219.3, -62.8, 7.4], [-219.2, -55.2, 7.6], [-219.2, -47.6, 7.4], [-219.2, -40, 7.6], [-219.2, -32.8, 7.8]];
const ROW = [[-211, -28.8, 9], [-202.4, -29, 8.6], [-193.6, -28.8, 9.4], [-185, -28.6, 8.8], [-168.8, -27.8, 9], [-200.4, -17.4, 9.4], [-187.8, -18, 9.6], [-164.6, -16.8, 9]];
const PAIRS = [-171.6, -164, -156.4, -149.8];                                                          // benches back to back between the trees at the library
const SIDE_BENCHES = [...PAIRS.flatMap(v => [[-228.5, v, 1], [-229.7, v, -1]]), ...[-138, -131.8, -128.6, -120, -67.6, -60.2, -52.8, -45.4, -37].map(v => [v < -84 ? -227.9 : -227.1, v, 1])];
const BENCHES = [[-191.6, -18.9, -1], [-184.9, -18.9, -1], [-214.6, -27.6, 1]];
const FELLED = [[-227.3, -32.3]];

export const place = {
  name: 'Tower Hall walk',
  paving: [...strips.flat().map(ring => [C.walk, ring]), [C.slab, SLAB], [C.slab, SIDE], [C.bark, BARK], ...FELLED.map(([u, v]) => [palette.grass, rect(u - 1, u + 1, v - 1, v + 1)])].map(([color, ring]) => ({ color, ring: out(shrink(ring)) })),
  clear: [out(rect(-229.4, -212, -184, -112)), out(rect(-229, -212, -83, -26)), out(rect(-212, -128, -28, -18.5)), out(rect(-190, -160, -19, -12))],
  trees: [
    ...[...WEST, ...EAST, ...SOUTH, ...ROW].map(([u, v, h], i) => [u, v, 0, h, 3.3 + (i % 3) * 0.2, [MULBERRY, DEEP, FRESH][i % 3]]),
    [-215.2, -171, 0, 11.4, 3.6, DEEP], [-214, -132, 0, 9.4, 3.4, MULBERRY], [-214.6, -113.6, 0, 8.8, 3.2, FRESH], [-176.2, -14.6, 1, 22, 2.6], [-171.2, -15.8, 1, 15.6, 2.4, '#7b9a8e'],
  ].map(([u, v, ...t]) => [...world(u, v), ...t]),
  seats: [
    [-284.05, -30.21, 0.875, 0.467, -1.032, 1.55], [-285.31, -29.46, 0.85, 0.422, 2.109, 1.55], [-280.15, -23.69, 0.93, 0.519, -1.032, 1.55], [-281.41, -22.93, 0.909, 0.483, 2.109, 1.55],
    [-276.25, -17.17, 0.981, 0.571, -1.032, 1.55], [-277.52, -16.41, 0.959, 0.531, 2.109, 1.55], [-272.87, -11.5, 1.015, 0.605, -1.032, 1.55], [-274.13, -10.74, 0.994, 0.567, 2.109, 1.55],
    [-266.3, -1.68, 1.089, 0.677, -1.032, 1.55], [-263.12, 3.65, 1.209, 0.788, -1.032, 1.55], [-261.48, 6.39, 1.265, 0.837, -1.032, 1.55], [-257.07, 13.78, 1.249, 0.826, -1.032, 1.55],
    [-229.51, 58.35, 1.272, 0.846, -1.032, 1.55], [-225.72, 64.7, 1.278, 0.854, -1.032, 1.55], [-221.92, 71.06, 1.294, 0.872, -1.032, 1.55], [-218.13, 77.41, 1.375, 0.945, -1.032, 1.55],
    [-213.82, 84.62, 1.368, 0.937, -1.032, 1.55], [-174.25, 81.91, 1.193, 0.762, 0.538, 1.55], [-168.5, 78.47, 1.206, 0.769, 0.538, 1.55], [-198.32, 86.47, 1.176, 0.756, -2.603, 1.55],
  ],
};

export default function towerWalk(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 137), { rnd, pick } = g, { kit } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);
  const wall = (u0, u1, v0, v1, top) => kit.wall(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], -3, top);
  const quad = (ring, ...more) => g.sheet(ring.map(P), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // 1. The walks: dark concrete between light edges, with joints across and two along.
  for (const [i, group] of strips.entries()) for (const [a, b, c, d] of group) {
    const paseo = i === 2, [A, B, D, E] = paseo ? [a, d, b, c] : [a, b, d, c], L = Math.hypot(D[0] - A[0], D[1] - A[1]), n = Math.round(L / 2.9); // from A-B to D-E
    quad([A, B, E, D], C.walk, 0.082, 2.4);
    if (L < 8) continue;
    for (const t of [0.055, 0.945]) line(mix(A, B, t), mix(D, E, t), 0.58, C.edge, 0.1);
    for (const t of [0.11, 0.5, 0.89]) line(mix(A, B, t), mix(D, E, t), 0.035, C.joint, 0.115);
    for (let j = 0; j <= n; j++) line(mix(mix(A, D, j / n), mix(B, E, j / n), 0.01), mix(mix(A, D, j / n), mix(B, E, j / n), 0.99), 0.035, C.joint, 0.115);
  }
  quad([SLAB[0], SLAB[1], [-227.3, -145], SLAB[4]], C.slab, 0.08, 2.4); quad(SIDE, C.slab, 0.09, 2);
  for (let v = -178; v < -146; v += 3) line([-232.2, v], [-227.8, v], 0.035, C.joint, 0.098);
  for (let v = -52; v < -25; v += 2) line([-237.1, v], [-235.5, v], 0.03, C.joint, 0.108);
  for (const [u, v] of [[-232.6, -21.4], [-231.6, -22.2], [-222.6, -147.4]]) put(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 14), u, v, ground(u, v) + 0.125, C.lid);

  // 2. Under the trees: earth, benches (back to back at the library), bins, square lamps, round lamps at the plaza.
  for (const [u, v] of WEST.slice(0, 5)) quad(rect(u - 0.9, u + 0.9, v - 1.1, v + 1.1), C.soil, 0.1, 2);
  for (const [u, v] of [...WEST.slice(5), ...EAST, ...SOUTH, ...ROW]) k.lay(Array.from({ length: 7 }, (_, i) => P([u + Math.cos(i * 0.9) * 0.95, v + Math.sin(i * 0.9) * 0.95])), C.soil, 0.07);
  for (const [u, v, l] of SIDE_BENCHES) { if (v > -145) quad(rect(u - 0.55, u + 0.75, v - 1.15, v + 1.15), C.slab, 0.092, 2.4); g.bench(u - O[0], v - O[1], l, C, true); }
  for (const [u, v, l] of BENCHES) { quad(rect(u - 1.25, u + 1.25, v - 0.8, v + 0.8), C.slab, 0.078, 2.6); g.bench(u - O[0], v - O[1], l, C); }
  for (const [u, v] of [[-228, -134.2], [-219.8, -58.6], [-216.6, -27.4], [-203, -19.9], [-229.4, -178.4]]) stoneBin(k, THREE, u - O[0], v - O[1]);
  for (const [u, v, s] of [[-227, -34.6, 1], [-227, -74.6, 1], [-219.4, -184.9, -1], [-228, -113, 1], [-220.6, -66.4, -1], [-196, -27.2, 1]]) g.armLamp(u - O[0], v - O[1], s, 0, C.iron);
  for (const [u, v] of [[-231.8, -174], [-231.8, -159], [-220.4, -157.9]]) k.lamp(u - O[0], v - O[1], 4.4);

  // 3. At the lawn of the Science Building: the blue phone, posts with a chain and bicycles at the side path; a map board across the walk.
  { const u = -229.8, v = -136.6, y = ground(u, v); box(u - 0.16, u + 0.16, v - 0.16, v + 0.16, y - 0.2, y + 3.3, C.phone); box(u - 0.17, u + 0.17, v - 0.17, v + 0.17, y + 1.2, y + 1.55, C.sheet); box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y + 3.3, y + 3.5, '#5aa0ff'); wall(u - 0.16, u + 0.16, v - 0.16, v + 0.16, y + 3); }
  const post = i => [-231.4 - i * 2.4, -138 - i * 0.18];
  for (let i = 0; i < 5; i++) { const [u, v] = post(i), q = post(i + 1); g.post(u - O[0], v - O[1], 0.06, 0.95, C.iron); if (i < 4) for (const [a, b, h] of [[0, 0.3, 0.72], [0.3, 0.7, 0.6], [0.7, 1, 0.72]]) { const m = mix([u, v], q, (a + b) / 2); put(new THREE.BoxGeometry((b - a) * 2.42, 0.03, 0.03), ...m, ground(...m) + h, C.iron); } }
  for (let i = 0; i < 4; i++) { const u = -233.6 - i * 1.1, v = -143.6, y = ground(u, v) + 0.05; put(new THREE.TorusGeometry(0.36, 0.03, 4, 7, Math.PI).rotateY(Math.PI / 2), u, v, y + 0.5, C.steel); for (const s of [-0.36, 0.36]) box(u - 0.025, u + 0.025, v + s - 0.025, v + s + 0.025, y - 0.1, y + 0.5, C.steel); if (i < 3) g.bike(u + 0.14 - O[0], v - O[1], C.bike[i], C.tire); }
  quad(rect(-237.6, -232.8, -144.7, -142.6), C.slab, 0.072, 2.4); wall(-237, -233.4, -144.4, -142.8, 1.2);
  { const u = -220.6, v = -145.4, y = ground(u, v); for (const s of [-0.7, 0.7]) box(u - 0.05, u + 0.05, v + s - 0.05, v + s + 0.05, y - 0.2, y + 2.2, C.iron); box(u - 0.06, u + 0.06, v - 0.68, v + 0.68, y + 0.85, y + 2.15, C.board); box(u - 0.08, u - 0.06, v - 0.58, v + 0.58, y + 0.95, y + 1.8, C.sheet);
    addBlockText('MAP', { sCenter: v, yCenter: y + 1.97, letterH: 0.2, maxW: 0.9, emitRect: (a, b, y0, y1) => box(u - 0.08, u - 0.06, a, b, y0, y1, C.sheet) }); wall(u - 0.1, u + 0.1, v - 0.75, v + 0.75, y + 2.2); }

  // 4. Washington Square Hall: a hedge along the end of the side path. Paseo de San Antonio: the boulder, and the bed of the chapel.
  g.hedge(-234.9 - O[0], -233.8 - O[0], -53.6 - O[1], -48 - O[1], 1.05, C.green[2], C.green[0]);
  { const u = -190.4, v = -16.6, y = ground(u, v); put(new THREE.IcosahedronGeometry(1, 0).scale(1.45, 1.1, 1.05).rotateY(0.4), u, v, y + 0.45, C.rock); put(new THREE.IcosahedronGeometry(0.6, 0).scale(1.3, 0.8, 1), u + 0.8, v + 0.3, y + 0.35, C.rock); wall(u - 1.1, u + 1.2, v - 0.75, v + 0.8, y + 1.3); }
  quad(BARK, C.bark, 0.076, 2.2);
  for (const [u, v, r, h] of [[-227, -17, 0.95, 1.7], [-225.6, -16.4, 1, 2.1], [-224, -16.8, 0.95, 1.8], [-222.5, -16.6, 0.8, 1.4], [-226.2, -18.6, 0.65, 0.8], [-223.4, -18.6, 0.6, 0.7]]) g.bloom(u - O[0], v - O[1], r, h, pick(C.pale), h > 1 ? C.white : C.pink, 50);
  for (let u = -219.6; u < -205; u += 1.9) g.dome(u - O[0], -17 - rnd() * 1.8 - O[1], 0.4 + rnd() * 0.25, 0.4 + rnd() * 0.25, pick(C.green));
  wall(-227.4, -221.8, -17.9, -16, ground(-225, -17) + 1.8);
  return k.finish();
}

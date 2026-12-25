// landmarks/boccardo_court.js: the ground around Boccardo Business Center. The lower court on its north side, 2 m below the 9th
// Street walk: the wide stair, the long ramp with its wall and fence, the small house with the red roof, the lawn mound, sycamores
// in square wells, tables, bicycles and lamps. Then the hedges along the walk, the slope at the west end of the building and the
// corner with the big ficus trees at the road.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: one of the court from its north-west corner, seven street level pictures of August 2024.
// Measured (2020 LiDAR): the level of the court, the slopes around it, the mound, the trees, the place of the house.
// The map gives the line of the stair and of the ramp. From an overhead picture: the width of the stair, the shape of the house.
// Inferred: the number of steps, the walls and doors of the house, the exact spots of tables, bicycles and small plants.
import { palette } from '../look.js';
import { circle, placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { shrink } from './san_carlos_walk.js';
import { stoneBin } from './campus_atm_center.js';

const O = [254, -40], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  floor: '#c9c6be', walk: '#cfc8b8', slab: '#dbd8d0', joint: '#a29d93', wall: '#b9b3a6', rail: '#2b3138', table: '#33383d', metal: '#3a3f42', steel: '#a3a9ac', white: '#e9dfc6', door: '#2f62ad', roof: '#94503f', rib: '#7c4133', edge: '#2f62ad',
  mulch: '#7d5546', red: '#c03a2e', gravel: '#cbc6ba', earth: '#80694f', hedge: '#4b7a3a', hedgeTop: '#648f48', green: ['#4c7a38', '#5f8f42', '#416d2e'], grass: ['#7ea64a', '#94b75c', '#6c9440'], sign: '#2b5fb8', signWhite: '#eef1f2',
};
const STAIR = { u0: 241.1, u1: 247.5, v0: -58.6, v1: -50.4, steps: 13 }, HOUSE = [263.4, 268.4, -53, -47.6];
const MOUND = Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12; return [267.2 + Math.cos(a) * 6.3, -37.4 + Math.sin(a) * 7.2]; });
// The wells of the sycamores [u, v, height of the tree, crown]; the pale slabs lie between them.
const WELLS = [[239.2, -41.8, 9, 2.9], [243.6, -41.8, 8.4, 2.7], [239.4, -37, 6, 2], [243.8, -36.8, 7.4, 2.4], [239.6, -32.2, 8.2, 2.8], [244, -31.7, 7.8, 2.6], [248.4, -31.2, 7.2, 2.5], [252.8, -30.8, 7.6, 2.5]];
const SLABS = [[241.4, -41.8], [241.6, -37], [241.8, -32], [246.2, -31.6], [250.6, -31], [257, -30.6]];
const TABLES = [[248.6, -45.4], [252.4, -41.6], [257.2, -45.2], [248.8, -36.2], [253.6, -35.8], [258.2, -39.6], [240.4, -47]];
const LAMPS = [[235.4, -51.4], [235.7, -40.2], [235.7, -30.2], [249.9, -49.6], [259.4, -35.2]];
const CORNER = { hedge: [230.8, 262, 9, 10.1], side: [228.2, 229.4, -12, 10.1], floor: [226.8, 262, 10.3, 11.8] };
const FRONT = [[231.7, 240.3, -65.7, -60.6], [248.3, 262.6, -65.7, -58.8]]; // the sidewalk at the head of the stair
const BED = [248, 262.9, -58.6, -52.2];
// The lower walk goes on from the foot of the ramp along the teal wall, under the stair to its doors; the stair lands on the walk above.
const LOWER = [[231.4, -31.3], [234.2, -29.6], [236.6, -28.6], [239.7, -28.7], [239.7, -3.4], [234.9, -3.4], [234.9, -24.4], [233.6, -26.2]];
const LANDING = [226, 228.1, -22.5, -12.3];
const OLIVE = ['#93934a', '#8d984a', '#86984a'], BOTTLE = '#4f7539', FICUS = '#4b7a35';

export const place = {
  name: 'Boccardo court',
  paving: [
    { color: C.walk, ring: out(rect(240.4, 248.2, -64.8, -58.6)) },
    { color: C.floor, ring: out([[228.9, -64], [231.5, -64], [231.5, -31.2], [237.6, -26.3], [236, -24.6], [228.9, -29.8]]) },
    { color: C.floor, ring: out([[236.6, -50.4], [241.1, -50.4], [241.1, -58.6], [247.5, -58.6], [247.5, -51.6], [276.7, -51.6], [276.7, -26.4], [239.4, -26.4], [236.6, -28.6]]) },
    { color: C.floor, ring: out(LOWER) },
    { color: C.walk, ring: out(rect(...LANDING)) },
    { color: palette.grass, ring: out(MOUND) },
    ...[...FRONT.map(r => [C.walk, r]), [C.mulch, BED], [C.walk, CORNER.floor]].map(([color, r]) => ({ color, ring: out(shrink(rect(...r))) })),
  ],
  // The map draws the stair and the way to its upper door on the ground; the way now begins at the foot of the stair.
  gone: [[193.5, -137.6, 182.3, -131.2]],
  cut: [[197.2, -136.5, 159.7, -114.3, 184.4, -129]],
  clear: [out(rect(228, 276.8, -58.4, -26.3)), out(rect(228, 262, -26.3, 12))],
  trees: [
    ...WELLS.map(([u, v, h, r], i) => [u, v, h, r, OLIVE[i % 3]]),
    ...[[251.6, -54, 8.9, 3.9], [257, -55.4, 9.4, 3.4], [261.6, -56, 11.4, 4.2], [272, -50, 12.6, 3.4]].map(t => [...t, BOTTLE]),
    ...[[231.6, 3, 12.2, 4.5], [239, 4.4, 12.2, 4.1], [250.4, 5.4, 7, 2.9]].map(t => [...t, FICUS]),
  ].map(([u, v, h, r, color]) => [...world(u, v), 0, h, r, color]),
  seats: [
    [189.76, -167.1, -0.883, -1.33, 0.538, 1.75], [190.53, -165.81, -0.883, -1.334, -2.603, 1.75],
    [194.97, -165.79, -0.887, -1.336, 0.538, 1.75], [195.74, -164.5, -0.887, -1.338, -2.603, 1.75],
    [197.24, -171.34, -0.884, -1.336, 0.538, 1.75], [198.01, -170.05, -0.884, -1.332, -2.603, 1.75],
    [194.65, -159.31, -0.891, -1.343, 0.538, 1.75], [195.42, -158.02, -0.891, -1.338, -2.603, 1.75],
    [198.97, -161.42, -0.904, -1.355, 0.538, 1.75], [199.74, -160.14, -0.904, -1.352, -2.603, 1.75],
    [200.97, -167.05, -0.882, -1.329, 0.538, 1.75], [201.74, -165.76, -0.882, -1.34, -2.603, 1.75],
    [181.9, -164.27, -0.869, -1.307, 0.538, 1.75], [182.67, -162.98, -0.869, -1.321, -2.603, 1.75],
  ],
};

export default function boccardoCourt(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), { kit } = k;
  const g = gardenKit(THREE, k, 41), { rnd, pick } = g, P = (u, v) => [u - O[0], v - O[1]], R = (u0, u1, v0, v1) => [u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1]];
  const ground = (u, v) => k.ground(...P(u, v)), line = (a, b, ...more) => k.line(P(...a), P(...b), ...more), sheet = (r, ...more) => g.sheet(rect(...R(...r)), ...more);
  const hedge = (...r) => g.hedge(...R(...r.slice(0, 4)), r[4], C.hedge, C.hedgeTop);
  const box = (u0, u1, v0, v1, y0, y1, col) => k.box(...P((u0 + u1) / 2, (v0 + v1) / 2), u1 - u0, v1 - v0, y0, y1, col);
  const wall = (u0, u1, v0, v1, y0, y1) => kit.wall(...R(u0, u1, v0, v1), y0, y1);
  const put = (geo, u, v, y, col, glow) => k.solid(geo.translate(u - O[0], y, v - O[1]), col, glow);
  const tube = (a, b, r, col, n = 5) => { // a round bar between two points [u, y, v]
    const p = new THREE.Vector3(a[0] - O[0], a[1], a[2] - O[1]), d = new THREE.Vector3(b[0] - O[0], b[1], b[2] - O[1]).sub(p), c = new THREE.CylinderGeometry(r, r, d.length(), n, 1, true);
    c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    k.solid(c.translate(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2), col);
  };
  // A rail on posts over a line of points [u, height of its foot, v].
  const rail = (pts, col, h = 0.95) => pts.forEach((p, i) => {
    tube([p[0], p[1] - 0.1, p[2]], [p[0], p[1] + h, p[2]], 0.03, col);
    if (i) for (const y of [h, h * 0.55]) tube([pts[i - 1][0], pts[i - 1][1] + y, pts[i - 1][2]], [p[0], p[1] + y, p[2]], 0.026, col);
  });
  const pickets = (pts, h) => pts.slice(1).forEach((b, i) => { // the same with upright bars, along points of the same form
    const a = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.3)), at = t => a.map((q, j) => q + (b[j] - q) * t);
    for (const y of [0.12, h]) tube([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.026, C.rail);
    for (let j = 0; j < n; j++) { const [u, y, v] = at(j / n), w = j ? 0.011 : 0.032; k.solid(new THREE.CylinderGeometry(w, w, h, 3, 1, true).translate(u - O[0], y + h / 2, v - O[1]), C.rail); }
  });

  // 1. Joints of the court, 3 m apart, left out on the mound and under the house; the wells and the pale slabs between them.
  const taken = (p, q) => ((p - 13.2) / 6.4) ** 2 + ((q - 2.6) / 7.3) ** 2 < 1 || (p > 9.4 && p < 14.4 && q > -13 && q < -7.6);
  for (let u = 239.6; u < 276; u += 3) line([u, -50.2], [u, -26.6], 0.035, C.joint, 0.06, taken);
  for (let v = -47.6; v < -27; v += 3) line([236.8, v], [276.5, v], 0.035, C.joint, 0.06, taken);
  for (const [u, v] of WELLS) { sheet([u - 1.2, u + 1.2, v - 1.2, v + 1.2], C.wall, 0.075); sheet([u - 1.05, u + 1.05, v - 1.05, v + 1.05], C.mulch, 0.09); }
  for (const [u, v] of SLABS) sheet([u - 0.9, u + 0.9, v - 1.1, v + 1.1], C.slab, 0.075);
  MOUND.forEach((p, i) => line(p, MOUND[(i + 1) % 24], 0.22, C.wall, 0.07));

  // 2. The stair between two low walls, with a rail on each side and one in the middle.
  const { u0, u1, v0, v1, steps } = STAIR, top = ground(244.3, -60), rise = top / steps, run = (v1 - v0) / steps, high = v => top * (v1 - v) / (v1 - v0);
  for (let i = 0; i < steps; i++) box(u0, u1, v0 + i * run, v0 + (i + 1) * run + 0.02, -0.4, top - (i + 0.5) * rise, i % 2 ? C.floor : '#c0bcb2');
  kit.ramp(...R(u0, u1, v0, v1), top, 0, 'v', { rise });
  for (const u of [u0 - 0.3, u1]) for (let i = 0; i < steps; i++) box(u, u + 0.3, v0 + i * run, v0 + (i + 1) * run, -0.4, high(v0 + i * run) + 0.32, C.wall);
  for (const u of [u0 - 0.15, (u0 + u1) / 2, u1 + 0.15]) {
    const pts = Array.from({ length: 6 }, (_, i) => { const v = v0 + 0.3 + (v1 - v0 - 0.6) * i / 5; return [u, high(v) + (u > u0 && u < u1 ? 0 : 0.25), v]; });
    rail(pts, C.rail, 0.8);
    for (let i = 0; i < 5; i++) wall(u - 0.06, u + 0.06, pts[i][2], pts[i + 1][2], pts[i + 1][1] - 0.3, pts[i][1] + 0.8);
  }

  // 3. The long ramp: a low wall with a rail on the side of the court; on the other side a wall up to the lawn with a fence on it,
  //    which turns towards the building at the foot of the ramp. Two curbs step the lawn down to the court.
  const lowWall = (a, b, over, col = C.wall) => { // a wall whose top follows the ground on its high side
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = [0, 1].map(j => a[j] + (b[j] - a[j]) * i / n), q = [0, 1].map(j => a[j] + (b[j] - a[j]) * (i + 1) / n), y = Math.max(ground(...p), ground(...q)) + over;
      const e = [Math.min(p[0], q[0]) - 0.1, Math.max(p[0], q[0]) + 0.1, Math.min(p[1], q[1]) - 0.1, Math.max(p[1], q[1]) + 0.1];
      box(...e, Math.min(ground(...p), ground(...q)) - 0.5, y, col); wall(...e, -1, y);
    }
  };
  lowWall([u1 + 0.4, -51.9], [HOUSE[0] - 0.2, -51.9], 0.45);
  lowWall([231.8, -58], [231.8, -31.4], 0.2);
  for (const [a, b] of [[[234.3, -55], [234.3, -29.6]], [[234.3, -55], [240.4, -55]]]) line(a, b, 0.42, C.wall, 0.09);
  line([236.7, -50.3], [236.7, -28.7], 0.16, C.wall, 0.08);
  const low = Array.from({ length: 11 }, (_, i) => { const v = -58 + 26.6 * i / 10; return [231.8, ground(231.8, v) + 0.2, v]; });
  rail(low, C.rail, 0.75);
  for (let i = 0; i < 10; i++) wall(231.75, 231.85, low[i][2], low[i + 1][2], -1, Math.max(low[i][1], low[i + 1][1]) + 0.9);
  const upper = [[228.7, -58], [228.7, -53], [228.7, -48], [228.7, -43], [228.7, -38], [228.7, -33.4], [228.8, -29.9], [232.3, -27.3], [235.8, -24.7]].map(([u, v], i) => [u, [0.24, 0.24, 0.26, 0.34, 0.42, 0.46, 0.5, 0.1, -0.72][i] - k.y0, v]);
  upper.slice(1).forEach((b, i) => {
    const a = upper[i], [p, q] = [P(a[0], a[2]), P(b[0], b[2])], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / L * 0.13, (q[0] - p[0]) / L * 0.13], c = s => [[p, a[1]], [q, b[1]]].map(([w, y]) => [w[0] + n[0] * s, y, w[1] + n[1] * s]);
    const [a1, b1] = c(1), [a2, b2] = c(-1), foot = w => [w[0], Math.min(k.ground(w[0], w[2]), w[1]) - 0.4, w[2]];
    k.add(k.quad(a1, b1, b2, a2), C.slab, [0, 1, 0]); k.add(k.quad(foot(a1), foot(b1), b1, a1), C.wall, [n[0], 0, n[1]]); k.add(k.quad(foot(a2), foot(b2), b2, a2), C.wall, [-n[0], 0, -n[1]]);
    kit.prism([a1, b1, b2, a2].map(w => [w[0], w[2]]), -3, Math.max(a[1], b[1]) + 1.1);
  });
  pickets(upper, 1.05);

  // 4. The small house: cream walls with blue doors and frames, a blue awning over the counter, a hipped roof with ribs.
  const [a0, a1, b0, b1] = HOUSE, um = (a0 + a1) / 2, vm = (b0 + b1) / 2;
  box(a0, a1, b0, b1, -0.4, 2.7, C.white); wall(a0, a1, b0, b1, -1, 3.2);
  for (const u of [um - 1.1, um + 0.2]) box(u, u + 0.95, b1, b1 + 0.03, 0.05, 2.1, C.door);
  for (const u of [a0, a1]) for (const v of [b0, b1]) box(u - 0.06, u + 0.06, v - 0.06, v + 0.06, -0.2, 2.7, C.edge);
  for (const v of [vm - 1.3, vm + 1.3]) box(a0 - 0.05, a0, v - 0.05, v + 0.05, 0, 2.7, C.edge);
  for (const u of [um - 0.9, um + 0.9]) box(u - 0.05, u + 0.05, b0 - 0.05, b0, 0, 2.7, C.edge);
  box(a0 - 0.03, a0, vm - 1.2, vm + 1.2, 1, 2.1, C.table); box(a0 - 0.4, a0, vm - 1.3, vm + 1.3, 0.93, 1, C.edge);
  const awning = [[a0, 2.6, b0 + 0.2], [a0, 2.6, b1 - 0.2], [a0 - 1.5, 1.95, b1 - 0.2], [a0 - 1.5, 1.95, b0 + 0.2]].map(([u, y, v]) => [u - O[0], y, v - O[1]]);
  for (const s of [1, -1]) k.add(k.quad(...awning), C.edge, [0, s, 0]);
  box(a0 - 0.7, a1 + 0.7, b0 - 0.7, b1 + 0.7, 2.7, 2.92, C.edge);
  const e = 0.55, eave = 2.92, peak = 4.3, ring = [[a0 - e, b0 - e], [a1 + e, b0 - e], [a1 + e, b1 + e], [a0 - e, b1 + e]];
  ring.forEach(([u, v], i) => {
    const [s, t] = ring[(i + 1) % 4], tip = [um - O[0], peak, vm - O[1]];
    k.add([[[u - O[0], eave, v - O[1]], [s - O[0], eave, t - O[1]], tip]], C.roof, [(u + s) / 2 - um, 1, (v + t) / 2 - vm]);
    tube([u, eave + 0.03, v], [um, peak + 0.03, vm], 0.05, C.rib);
    for (const f of [0.25, 0.5, 0.75]) { const m = [u + (s - u) * f, v + (t - v) * f], w = 1 - Math.abs(2 * f - 1); tube([m[0], eave + 0.02, m[1]], [m[0] + (um - m[0]) * w * 0.96, eave + (peak - eave) * w * 0.96 + 0.02, m[1] + (vm - m[1]) * w * 0.96], 0.03, C.rib); }
  });

  // 5. Tables with benches, bicycles on their hoops, bins and globe lamps.
  for (const [u, v] of TABLES) {
    const y = ground(u, v);
    box(u - 0.95, u + 0.95, v - 0.38, v + 0.38, y + 0.7, y + 0.76, C.table);
    for (const s of [-1, 1]) box(u - 0.95, u + 0.95, v + s * 0.72 - 0.15, v + s * 0.72 + 0.15, y + 0.41, y + 0.46, C.table);
    for (const s of [-0.65, 0.65]) { box(u + s - 0.03, u + s + 0.03, v - 0.85, v + 0.85, y + 0.33, y + 0.4, C.metal); for (const t of [-0.3, 0.3]) box(u + s - 0.03, u + s + 0.03, v + t - 0.03, v + t + 0.03, y, y + 0.7, C.metal); }
    wall(u - 0.95, u + 0.95, v - 0.38, v + 0.38, -1, y + 0.76);
  }
  const rack = (u, v, n, bikes) => { // hoops across v
    for (let i = 0; i < n; i++) { const w = u + i * 0.75, y = ground(w, v); put(new THREE.TorusGeometry(0.36, 0.028, 4, 7, Math.PI).rotateY(Math.PI / 2), w, v, y + 0.5, C.steel); for (const t of [-0.36, 0.36]) box(w - 0.025, w + 0.025, v + t - 0.025, v + t + 0.025, y - 0.1, y + 0.5, C.steel); }
    bikes.forEach(([i, color]) => g.bike(...P(u + i * 0.75 + 0.13, v), color, '#22262a'));
    wall(u - 0.1, u + (n - 1) * 0.75 + 0.1, v - 0.5, v + 0.5, -4, ground(u, v) + 0.9);
  };
  rack(249, -48.2, 7, [[0, '#2f7f78'], [1, '#33383d'], [3, '#a33b34'], [4, '#2f6fa3'], [6, '#33383d']]);
  rack(242.6, -45.6, 5, [[0, '#4fa39a'], [2, '#33383d'], [3, '#8f979b']]);
  for (const [u0, n] of [[250.6, 5], [255.6, 5]]) rack(u0, -59.7, n, []);
  for (const [u, v] of [[262, -46.4], [241, -60.3], [248.6, -59.9], [239.9, -28.2], [250.6, -28]]) stoneBin(k, THREE, ...P(u, v));
  for (const [u, v] of LAMPS) k.lamp(...P(u, v), 4.2);

  // 6. The head of the stair: sidewalk, the bed of bark with bottlebrush flowers, a sign for the ramp, the hydrant, the pipes.
  for (const r of FRONT) { sheet(r, C.walk, 0.082); for (let u = r[0] + 2; u < r[1]; u += 2.9) line([u, r[2] + 0.1], [u, r[3] - 0.1], 0.035, C.joint, 0.098); line([r[0] + 0.1, -62.9], [r[1] - 0.1, -62.9], 0.035, C.joint, 0.113); }
  sheet(BED, C.mulch, 0.082, 1.2);
  for (const [cu, cv, h, r] of [[251.6, -54, 8.9, 3.9], [257, -55.4, 9.4, 3.4], [261.6, -56, 11.4, 4.2]]) for (let i = 0; i < 46; i++) {
    const a = i * 2.4, s = 0.35 + 0.65 * rnd(), y = ground(cu, cv) + h * 0.6 + (rnd() - 0.6) * r * 0.9;
    put(new THREE.IcosahedronGeometry(0.075), cu + Math.cos(a) * r * (0.75 + 0.25 * s), cv + Math.sin(a) * r * (0.75 + 0.25 * s), y, C.red);
  }
  { const u = 250.2, v = -58.35, y = ground(u, v), z = v - 0.05; // blue panel with a wheelchair, white panel with an arrow to the ramp
    for (const s of [-0.48, 0.48]) box(u + s - 0.04, u + s + 0.04, v - 0.04, v + 0.04, y - 0.2, y + 2.2, C.table);
    box(u - 0.42, u + 0.42, v - 0.02, v + 0.02, y + 1.25, y + 2.1, C.sign); box(u - 0.42, u + 0.42, v - 0.02, v + 0.02, y + 0.85, y + 1.2, C.signWhite);
    put(new THREE.TorusGeometry(0.17, 0.028, 3, 10, 4.6).rotateZ(-3.4), u + 0.02, z + 0.02, y + 1.55, C.signWhite);
    for (const [a, b, c, d] of [[0.02, 0.09, 1.62, 1.86], [-0.16, 0.05, 1.6, 1.66], [-0.2, -0.14, 1.42, 1.66], [0.01, 0.1, 1.91, 2]]) box(u + a, u + b, z, z + 0.03, y + c, y + d, C.signWhite);
    box(u - 0.12, u + 0.26, z, z + 0.03, y + 1, y + 1.05, C.table); put(new THREE.ConeGeometry(0.09, 0.16, 3).rotateZ(Math.PI / 2), u - 0.2, z + 0.02, y + 1.025, C.table);
    wall(u - 0.5, u + 0.5, v - 0.05, v + 0.05, -2, y + 2); }
  { const y = ground(251.9, -57.6); put(new THREE.CylinderGeometry(0.12, 0.15, 0.9, 8), 251.9, -57.6, y + 0.4, C.sign); put(new THREE.SphereGeometry(0.15, 8, 4), 251.9, -57.6, y + 0.88, C.sign); put(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 6).rotateX(Math.PI / 2), 251.9, -57.6, y + 0.62, C.sign); wall(251.75, 252.05, -57.75, -57.45, -2, y + 1); }
  { const v = -57.7, y = ground(261, v); for (const s of [0, 1.9]) { for (const t of [0, 0.7]) box(259.9 + s + t, 260.08 + s + t, v - 0.09, v + 0.09, y - 0.2, y + 0.95, C.sign); box(259.75 + s, 260.93 + s, v - 0.1, v + 0.1, y + 0.75, y + 0.95, C.sign); put(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 8).rotateX(Math.PI / 2), 260.34 + s, v - 0.12, y + 1.1, C.sign); } wall(259.7, 262.9, v - 0.15, v + 0.15, -2, y + 1); }
  for (let i = 0; i < 16; i++) g.dome(...P(249 + rnd() * 13, -53.4 + rnd() * 0.8), 0.4 + rnd() * 0.25, 0.4 + rnd() * 0.3, pick(C.green));

  // 7. The hedges along the walk with gravel behind them, the stone bench at the head of the ramp, long grass on the slope.
  hedge(233.5, 240.4, -60.4, -59.1, 1.15); hedge(226.7, 227.8, -57.6, -22.4, 1.15);
  line([228.2, -57.8], [228.2, -30], 0.72, C.gravel, 0.085);
  { const y = ground(232.5, -60) + 0.05; box(231.7, 233.3, -60.5, -59.5, y - 0.3, y + 0.06, C.slab); for (const s of [-0.38, 0.38]) put(new THREE.CylinderGeometry(0.27, 0.29, 0.5, 10), 232.5 + s, -60, y + 0.25, C.wall); box(231.7, 233.3, -60.4, -59.6, y + 0.45, y + 0.75, '#a39d90'); wall(231.7, 233.3, -60.4, -59.6, -2, y + 0.75); }
  for (let i = 0; i < 44; i++) g.tuft(...P(232.4 + rnd() * 1.5, -53.5 + rnd() * 23.5), 0.4, 0.34, C.grass, 7);

  // 8. The west end: the lower walk with its joints and the low wall that holds the lawn, blocks at the foot of the building's stair, hedges round the corner, the sidewalk with its red curb, a stop sign.
  for (let v = -25; v < -4; v += 3) line([235.1, v], [239.1, v], 0.035, C.joint, 0.06);
  sheet(LANDING, C.walk, 0.082, 1);
  for (const [a, b] of [[[231.8, -31.2], [234.3, -29.6]], [[234.3, -29.6], [236.7, -28.6]]]) line(a, b, 0.24, C.wall, 0.1); // the tip of the long grass
  line([237, -26.4], [237, -3.6], 0.035, C.joint, 0.075);
  lowWall([234.75, -24.9], [234.75, -3.4], 0.16);
  for (const v of [-22, -16.2, -14.6, -13]) { const y = ground(228.6, v); box(228.1, 229.1, v - 0.5, v + 0.5, y - 0.3, y + 0.62, C.slab); kit.prism(rect(...R(228.1, 229.1, v - 0.5, v + 0.5)), -3, y + 0.62); }
  hedge(...CORNER.side, 1); hedge(...CORNER.hedge, 1);
  sheet(CORNER.floor, C.walk, 0.082);
  for (let u = 228.6; u < 262; u += 3) line([u, 10.4], [u, 11.7], 0.035, C.joint, 0.098);
  for (let u = 228; u < 262; u += 1.7) { const y = ground(u + 0.85, 11.8) + 0.13; box(u, u + 1.7, 11.72, 11.9, y - 0.4, y, '#c9564a'); }
  { const u = 229.4, v = 11.1, y = ground(u, v); tube([u, y - 0.1, v], [u, y + 2.6, v], 0.03, C.steel); put(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 8).rotateY(Math.PI / 8).rotateZ(Math.PI / 2), u + 0.05, v, y + 2.3, C.red); put(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 8).rotateY(Math.PI / 8).rotateZ(Math.PI / 2), u + 0.03, v, y + 2.3, C.signWhite); wall(u - 0.08, u + 0.08, v - 0.08, v + 0.08, -2, y + 2.6); }
  for (const [cu, cv, r] of [[231.6, 3, 3], [239, 4.4, 2.6], [250.4, 5.4, 2]]) k.lay(circle(...P(cu, cv), r, 12), C.earth, 0.05);
  return k.finish();
}

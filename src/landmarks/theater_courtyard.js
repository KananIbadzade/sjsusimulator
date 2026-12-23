// landmarks/theater_courtyard.js: the sunken courtyard of the Student Union Theater and the plaza around it.
//
// Frame of student_union.js: u runs ENE, v SSE, from the middle of the Student Union; heights here are world heights.
// The floor, the terraces, the bridge and the slope of the stairs are measured in the LiDAR of 2020, the wide seat steps,
// planters, piers and walls in five photos of 2023 and 2024 whose cameras were fitted to those points (about 0.3 m).
// Read from the photos by eye: furniture, plants, the number of risers, the joints of the slabs, the bike racks.
//   FLOOR -3.7   the courtyard, open under the terrace of the east wing up to the glass of the theater (student_union.js)
//   TERRACE 0.75 the ground floor of the east wing; its edge is the roof over the theater doors
//   DECK 3.82    the bridge on two piers, from the upper doors of the old hall; a wide stair leads down to the plaza
import { placeKit } from './place_kit.js';
import { addBlockText } from './garage_kit.js';
import { inside, closest } from '../geom.js';
import { palette } from '../look.js';

const TURN = 0.5344, COS = Math.cos(TURN), SIN = Math.sin(TURN), at = (u, v) => [45.75 + u * COS + v * SIN, -143 - u * SIN + v * COS];
const uvOf = (x, z) => [(x - 45.75) * COS - (z + 143) * SIN, (x - 45.75) * SIN + (z + 143) * COS];
const world = ring => ring.map(p => at(...p));
const FLOOR = -3.7, TERRACE = 0.75, DECK = 3.82, LAND = 0.64, PAVE = '#cdc8bd';

// The tall wall on the east side of the courtyard (inner face) and the low white wall towards the walk (outer face)
const WALL = [[92.5, 12.3], [92.5, -0.8], [92.42, -2.7], [92.3, -4.74], [92.02, -6.92], [91.6, -9.65], [91.2, -12.2]];
const WHITE = [[96.5, 7.4], [96.15, 4.43], [95.3, -0.2], [93.4, -7.2], [91.7, -12.45], [90.75, -15.1], [89.75, -17.9]];
const PIT = [[67.4, 8.5], [67.4, -9.5], [74.7, -9.5], [74.7, -10.4], [76.8, -10.4], [76.8, -17], [79.9, -17], [79.9, -15.9], [82.2, -15.9], [82.2, -14.6], [90.5, -14.6],
  [91.42, -12.45], [91.72, -9.65], [92.14, -6.92], [92.42, -4.74], [92.55, -2.7], [92.64, -0.8], [92.64, 12.4], [85, 11], [74, 8.6]];
const SLOPE = [[67.4, -9.5], [74.7, -9.5], [74.7, -10.4], [76.8, -10.4], [76.8, -15.3], [67.4, -15.3]]; // planted slope under the outside stair
const BED = [[92.86, 6.2], [92.86, -0.8], [92.62, -4.8], [92.02, -9.65], [91.66, -11.6], [91.74, -11.6], [92.92, -7.2], [94.84, -0.2], [95.7, 4.43], [96.02, 7.1]];
const STEPS = [[98.05, 0.3], [101.6, 0.6], [104.3, 6.9], [100.9, 25.2], [96.6, 24.6], [96.6, 21.4], [100.15, 20.2], [100.25, 13], [98.8, 10], [98.8, 7]]; // around the steps of the east entrance, where the ground of the bake is a ramp
const TREES = [ // u, v, height, crown radius, colour: one jacaranda, crape myrtles in bloom, the tree under the stair, shrubs in the bed
  [89.4, -28.6, 7.6, 3.5, '#6f9f3c'], [81.7, -25.6, 5, 2.3, '#a6a273'], [76.4, -25.6, 5, 2.2, '#9a9560'], [72.4, -23.4, 5.2, 2.3, '#aaa57c'], [68.9, -27.4, 5, 2.2, '#8f9155'], [74.6, -29.6, 4.8, 2.1, '#a39f70'],
  [70.4, -11.6, 8, 2.7, '#a59240'], [94.3, 3.4, 2.6, 1.1, '#4d6b3a'], [93.9, 0.4, 2.7, 1.1, '#43613a'], [93.4, -2.8, 2.6, 1, '#4d6b3a'], [92.8, -5.8, 2.4, 0.9, '#43613a']];
const JOIN = [[62.9, -35.4], [107.25, -35.4], [107.85, 6], [108.3, 36], [98.2, 36.1], [98.2, 20], [92, 8], [66, 8], [66, -33.4], [62.9, -33.4]];

// Benches as [u, v] of the front edge at the left and at the right end of whoever sits there
const yaw = (du, dv) => Math.atan2(-(du * COS + dv * SIN), -(-du * SIN + dv * COS));
const seat = (u, v, y, floor, du, dv, width, more = []) => { const [x, z] = at(u - du * 0.12, v - dv * 0.12); return [x, z, y, floor, yaw(du, dv), width, ...more].map(n => +n.toFixed(3)); };
const edgeOf = k => -7.57 - 1.031 * (k - 1), sideOf = k => 91.58 - 0.196 * k, topOf = k => FLOOR + 0.48 * k; // the eight wide steps
export const place = {
  name: 'Student Union Theater courtyard',
  paving: [
    { color: PAVE, ring: world(JOIN) },
    { color: '#c4c0b7', ring: world([[16.5, 33], [98.4, 33], [98.4, 36.1], [70, 36.45], [23, 35.15], [16.5, 35.35]]) },
    // Two wells stay open ground: a tree of the bake stood in each, so trees.js still draws its random numbers for it and
    // no other tree on campus changes.
    ...TREES.slice(0, 2).map(([u, v]) => ({ color: palette.grass, ring: world([[u - 1.1, v - 1.1], [u + 1.1, v - 1.1], [u + 1.1, v + 1.1], [u - 1.1, v + 1.1]]) })),
  ],
  clear: [world(JOIN), world([[16.5, 33], [98.4, 33], [98.4, 36.1], [70, 36.45], [23, 35.15], [16.5, 35.35]])],
  trees: TREES.map(([u, v, h, r, color]) => [...at(u, v), 0, h, r, color]),
  pits: [{ ring: world(PIT), y: FLOOR }, { ring: world(SLOPE), y: -1.6 }, { ring: world(BED), y: 0.28 }, { ring: world(STEPS), y: -0.1 }],
  seats: [
    ...[1, 2, 3, 4, 5, 6, 7].map(k => seat(86.4, edgeOf(k), topOf(k), topOf(k - 1), 0, 1, 7.2)),
    seat(86, -16.1, 0.64, 0.14, 0, 1, 4.6, [0.31, 0.14]),
    seat(90.95, -1.95, -3.22, FLOOR, -1, 0, 2.2), seat(90.95, 3.8, -3.22, FLOOR, -1, 0, 2.2),
    seat(85.3, -18.35, 0.62, 0.15, 0, -1, 1.9, [0.31, 0.15]), seat(81.6, -18.6, 0.65, 0.18, 0, -1, 1.9, [0.31, 0.18]),
    seat(97.2, 26.3, 0.53, 0.15, 1, 0, 3.4),
  ],
};

export default function theaterCourtyard(ctx) {
  const { THREE, heightAt, paint, material } = ctx, { y0, add, quad, solid, fill, kit, finish } = placeKit(ctx, at, TURN);
  const W = y => y - y0, UP = [0, 1, 0], glass = [];
  const C = {
    floor: '#c3c0b9', joint: '#8d8a84', conc: '#bdb8ad', step: '#c8c4b9', stepEdge: '#a5a096', white: '#dfddd7', cap: '#cfccc4', rib: '#4a4038', gravel: '#8b867c', stone: ['#a49d90', '#77736b', '#b9b2a4'],
    soil: '#5d4b39', steel: '#aeb3b5', wood: '#7d6a58', dark: '#3a3d40', cover: '#33383d', blue: '#0f5aa8', phone: '#1c6fd0', light: '#eef1f2', green: '#24453a', leaf: ['#3f6632', '#55803c', '#2f5230', '#6b9446'], blade: ['#6c8f3f', '#84a44d', '#567a35'],
    flower: '#f2f0ea', cloth: ['#1c4fa3', '#e3b23a'], chair: '#4b4038', glassRail: '#b9d6dc', red: '#c23b34', fascia: '#e9ebec', letters: '#59636b', hole: ['#8494a3', '#5d6f80'],
  };
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Drawing tools. `slab` is a solid with a flat top, `flank` a side shape (v, y) drawn from u0 to u1.
  const slab = (ring, top, foot, color) => {
    const way = Math.sign(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
    add(fill(ring).map(t => t.map(([u, v]) => [u, W(top), v])), color, UP);
    ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; add(quad([a, W(foot), b], [c, W(foot), d], [c, W(top), d], [a, W(top), b]), color, [(d - b) * way, 0, (a - c) * way]); });
  };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const box = (u0, u1, v0, v1, yb, yt, color, glow) => solid(new THREE.BoxGeometry(u1 - u0, yt - yb, v1 - v0).translate((u0 + u1) / 2, W((yb + yt) / 2), (v0 + v1) / 2), color, glow);
  const flank = (u0, u1, shape, color) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(shape.map(([v, y]) => new THREE.Vector2(-v, W(y)))), { depth: u1 - u0, bevelEnabled: false });
    solid(g.rotateY(Math.PI / 2).translate(u0, 0, 0), color);
  };
  const plate = (ring, y, color) => add(fill(ring).map(t => t.map(([u, v]) => [u, W(y), v])), color, UP);
  const bar = (a, b, t, color) => {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
    solid(new THREE.BoxGeometry(t, L, t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L))).translate((a[0] + b[0]) / 2, W((a[1] + b[1]) / 2), (a[2] + b[2]) / 2), color);
  };
  const tube = (u, v, yb, yt, r, color, n = 8, r2 = r, glow = 0) => solid(new THREE.CylinderGeometry(r2, r, yt - yb, n).translate(u, W((yb + yt) / 2), v), color, glow);
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  // A wall for the player along a line, in short pieces so that it stays close to a slanted one
  const stop = (a, b, wide, yb, yt) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
    for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n); kit.wall(Math.min(p[0], q[0]) - wide, Math.max(p[0], q[0]) + wide, Math.min(p[1], q[1]) - wide, Math.max(p[1], q[1]) + wide, W(yb), W(yt)); }
  };
  // Handrail between two points [u, y, v] at the foot of its posts: steel, or steel with glass panels
  const rail = (a, b, { panels = false, high = 1.05, step = 1.5, block = true } = {}) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / step)), up = (p, h) => [p[0], p[1] + h, p[2]];
    for (let k = 0; k <= n; k++) { const p = mix(a, b, k / n); bar(up(p, -0.04), up(p, high), 0.045, C.steel); }
    bar(up(a, high), up(b, high), 0.06, C.steel);
    if (panels) glass.push([up(a, 0.1), up(b, 0.1), up(b, high - 0.08), up(a, high - 0.08)]); else bar(up(a, high * 0.52), up(b, high * 0.52), 0.035, C.steel);
    if (block) for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n); stop([p[0], p[2]], [q[0], q[2]], 0.03, Math.min(p[1], q[1]) - 0.05, Math.max(p[1], q[1]) + high); }
  };
  const line = (a, b, width, y, color) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nu = -(b[1] - a[1]) / L * width / 2, nv = (b[0] - a[0]) / L * width / 2; add(quad([a[0] - nu, W(y), a[1] - nv], [b[0] - nu, W(y), b[1] - nv], [b[0] + nu, W(y), b[1] + nv], [a[0] + nu, W(y), a[1] + nv]), color, UP); };
  // Letters and small panels on an upright face: from `a` towards `b` as the reader sees it, `off` in front of it
  const face = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L, out = [-dv, 0, du];
    const put = (s0, s1, yb, yt, off, color, list) => { const p = (s, y) => [a[0] + du * s + out[0] * off, W(y), a[1] + dv * s + out[2] * off], q = quad(p(s0, yb), p(s1, yb), p(s1, yt), p(s0, yt)); if (list) list.push(...q); else add(q, color, out); };
    const text = (words, s, y, high, wide, off, color) => { const list = []; addBlockText(words, { sCenter: s, yCenter: y, letterH: high, maxW: wide, emitRect: (s0, s1, yb, yt) => put(s0, s1, yb, yt, off, color, list) }); add(list, color, out); };
    return { L, put, text };
  };
  const bush = (u, y, v, r, color) => solid(new THREE.IcosahedronGeometry(r, 0).rotateY(rnd() * 6).scale(1, 0.85 + rnd() * 0.3, 1).translate(u, W(y), v), color);
  const blades = (u0, u1, v0, v1, y, high, n) => { // long grass: single leaves, seen from both sides
    for (let c = 0; c < 3; c++) {
      const out = [];
      for (let k = 0; k < n / 3; k++) { const u = u0 + rnd() * (u1 - u0), v = v0 + rnd() * (v1 - v0), a = rnd() * 6.3, h = high * (0.6 + rnd() * 0.5), w = 0.05; out.push([[u - Math.cos(a) * w, W(y), v - Math.sin(a) * w], [u + Math.cos(a) * w, W(y), v + Math.sin(a) * w], [u + (rnd() - 0.5) * 0.35, W(y + h), v + (rnd() - 0.5) * 0.35]]); }
      for (const [p, q, r] of out) { add([[p, q, r]], C.blade[c], [Math.sin(1), 0.2, Math.cos(1)]); add([[p, q, r]], C.blade[c], [-Math.sin(1), -0.2, -Math.cos(1)]); }
    }
  };

  // 1. The plaza. The ground of the bake is smeared near the courtyard (3 m cells), so the paving here is a surface of its
  //    own: level near the edges, on the ground further out, with the slope up to the terrace beside the white wall.
  const edge = (ring, u, v) => Math.min(...ring.map((a, i) => Math.sqrt(closest(u, v, ...a, ...ring[(i + 1) % ring.length])[2])));
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const paved = (u, v) => {
    let h = heightAt(...at(u, v));
    if (inside([STEPS], u, v) || (u > 96 && u < 103 && v > 8.5 && v < 25.5)) h = 0.1; // the second part lies under the steps
    else if (v < 7.6 && u < 99) {
      const slope = u > 94.4 ? 0.1 + 0.065 * Math.max(0, Math.min(10, v + 2.5)) : 0, level = Math.max(0.28 - 0.0082 * (u - 66), v > -2.5 ? slope : 0);
      h += Math.max(0, level - h) * (1 - smooth((edge(PIT, u, v) - 4) / 3) * (u > 94.4 && v > -2.5 ? 0 : 1));
    }
    return h + 0.045;
  };
  const AREAS = [
    [[62.9, -24], [89.4, -24], [89.4, -17.7], [89.4, -16.55], [79.85, -16.55], [79.85, -16.96], [76.8, -16.96], [76.8, -16], [67.55, -16], [67.55, -19], [62.9, -19]],
    [[89.4, -24], [99, -24], [99, -4], [97.95, 0.2], [98.7, 7.6], [96.3, 7.5], [95.95, 4.43], [95.1, -0.2], [93.2, -7.2], [91.5, -12.45], [90.55, -15.1], [89.55, -17.75], [89.4, -17.7]],
    [[99, -4], [107.4, -4], [107.9, 14], [107.9, 31], [95.8, 31], [95.8, 22], [99, 22], [101, 9], [99, 8.5], [98.7, 7.6], [97.95, 0.2]],
  ];
  for (const ring of AREAS) {
    const out = [], cut = t => {
      const k = t.map((p, i) => Math.hypot(p[0] - t[(i + 1) % 3][0], p[1] - t[(i + 1) % 3][1])), i = k.indexOf(Math.max(...k));
      if (k[i] < 2.1) return out.push(t.map(([u, v]) => [u, W(paved(u, v)), v]));
      const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      cut([a, m, c]); cut([m, b, c]);
    };
    fill(ring).forEach(cut);
    add(out, PAVE, UP);
  }
  const open = (u, v) => inside([JOIN], u, v) && !inside([PIT], u, v) && !inside([SLOPE], u, v) && !inside([BED], u, v) && !(u > 67.7 && u < 76.9 && v > -16.9 && v < -14) && !(u > 79.7 && u < 90 && v > -17 && v < -14)
    && !(v > 5.9 && u < 99) && !(u < 67.9 && v > -28.9) && !(u < 64.3 && v > -30.2) && !(u > 98 && v > 6.7 && v < 25 && u < 103.6) && !(u < 97.3 && v > 0) && Math.hypot(u - 89.4, v + 28.6) > 1.5;
  const joint = (a, b, width, color, lift) => { // follows the paving, left out over the courtyard
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5), out = [], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nu = -(b[1] - a[1]) / L * width / 2, nv = (b[0] - a[0]) / L * width / 2;
    const p = (q, s) => [q[0] + nu * s, W(paved(...q) + lift), q[1] + nv * s];
    for (let k = 0; k < n; k++) { const q = mix(a, b, k / n), r = mix(a, b, (k + 1) / n); if (open(...q) && open(...r) && open(...mix(q, r, 0.5))) out.push(...quad(p(q, -1), p(r, -1), p(r, 1), p(q, 1))); }
    add(out, color, UP);
  };
  for (const v of [-31, -26.4, -21.8, -17.4, -12.6, -8, -3.4, 1.2, 26.4, 31]) joint([63.2, v], [107, v], 0.035, C.stepEdge, 0.016);
  for (const u of [66.6, 71.2, 75.8, 80.4, 85, 89.6, 94.2, 98.8, 105.4]) joint([u, -35.2], [u, 35], 0.035, C.stepEdge, 0.016);
  joint([101.75, -35.3], [101.75, 6.2], 0.42, '#dcd8ce', 0.034);
  for (const [u, v, r] of [[104, 5.6, 0.42], [103.4, -2, 0.55], [97.5, -9.6, 0.3], [84.5, -28.6, 0.3]]) solid(new THREE.CircleGeometry(r, 14).rotateX(-Math.PI / 2).translate(u, W(paved(u, v) + 0.03), v), '#6d6a66');
  for (const [i, [u, v]] of TREES.slice(0, 6).entries()) { // square wells with bark
    const s = i < 2 ? 1.15 : 0.8, y = paved(u, v) + 0.03;
    plate(rect(u - s, u + s, v - s, v + s), y, '#6b5540');
    for (const [a, b] of [[[u - s, v - s], [u + s, v - s]], [[u - s, v + s], [u + s, v + s]], [[u - s, v - s], [u - s, v + s]], [[u + s, v - s], [u + s, v + s]]]) line(a, b, 0.09, y + 0.012, C.stepEdge);
  }

  // 2. The floor: slabs with joints, a round dark cover, a lighter patch with two hatches, gravel, drains
  const glassLine = [[92.5, 12.2], [85.2, 10.6], [70.6, 6.3], [67.6, 6.8]]; // a little under the glass
  plate([[67.6, -9.35], [74.7, -9.35], [74.7, -10.3], [76.78, -10.3], [76.78, -9.05], [79.85, -9.05], [79.85, -7.55], [91.95, -7.55], ...WALL.slice(1, 5).reverse(), ...glassLine], FLOOR, C.floor);
  const floorLine = (a, b, w = 0.035) => line(a, b, w, FLOOR + 0.012, C.joint), eastAt = v => { const i = WALL.findIndex(p => p[1] <= v), [a, b] = [WALL[i - 1], WALL[i]]; return a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]); };
  const south = u => (u > 85.2 ? 10.25 + (u - 85.2) * 0.226 : u > 70.6 ? 5.95 + (u - 70.6) * 0.2945 : 6.2);
  for (const u of [69.1, 71.55, 74, 76.45, 78.9, 81.35, 83.8, 86.25, 88.7]) floorLine([u, u > 74.7 && u < 76.8 ? -10.3 : u < 76.8 ? -9.35 : u < 79.8 ? -9.05 : -7.55], [u, south(u) - 0.3]);
  for (const v of [-7.7, -5.2, -2.7, -0.2, 2.3, 4.8]) floorLine([67.75, v], [v < -7.5 ? 79.8 : eastAt(v) - 0.75, v]);
  floorLine([81.2, 7.6], [91.7, 7.6]);
  solid(new THREE.CircleGeometry(0.96, 24).rotateX(-Math.PI / 2).translate(87.36, W(FLOOR + 0.024), 1.97), C.cover);
  plate(rect(86.45, 87.95, -2.3, -0.15), FLOOR + 0.02, '#aaa69c'); plate(rect(86.75, 87.7, -2.1, -1.2), FLOOR + 0.03, '#7f95a5');
  solid(new THREE.CircleGeometry(0.33, 14).rotateX(-Math.PI / 2).translate(87.2, W(FLOOR + 0.03), -0.65), '#5a4a45');
  for (const [u, v] of [[81.8, -5.6], [83.4, 3.1], [79.6, 1.9]]) plate(rect(u - 0.28, u + 0.28, v - 0.16, v + 0.16), FLOOR + 0.022, C.dark);
  const pad = rect(72, 76.4, -7.1, -2.25), strip = [[91.72, -7.1], [91.95, -4.7], [92.05, -2.7], [92.1, -0.8], [92.1, 9.5], [91.2, 9.5], [91.55, -0.8], [91.35, -4.7]];
  const stones = (ring, n) => {
    plate(ring, FLOOR + 0.018, C.gravel);
    const us = ring.map(p => p[0]), vs = ring.map(p => p[1]);
    for (let k = 0; k < n; k++) { const u = Math.min(...us) + rnd() * (Math.max(...us) - Math.min(...us)), v = Math.min(...vs) + rnd() * (Math.max(...vs) - Math.min(...vs)); if (inside([ring], u, v)) solid(new THREE.TetrahedronGeometry(0.09 + rnd() * 0.07).rotateY(rnd() * 6).scale(1, 0.6, 1).translate(u, W(FLOOR + 0.05), v), C.stone[k % 3]); }
  };
  stones(pad, 120); stones(strip, 210);

  // 3. The eight wide steps to sit on, small plant boxes beside them, the platform and the long seat at the top
  for (let k = 1; k <= 8; k++) {
    const v = edgeOf(k), back = k < 8 ? edgeOf(k + 1) - 0.05 : -16.6, top = topOf(k), right = sideOf(k), wall = k < 6 ? eastAt(v - 0.5) : k === 6 ? 91.15 : 90.7;
    const ring = k < 8 ? rect(82.3, right, back, v) : [[82.3, back], [90, back], [90.6, v], [82.3, v]];
    slab(ring, top, top - 0.55, C.step); kit.prism(ring, W(-5), W(top));
    line([82.3, v - 0.03], [right, v - 0.03], 0.05, top + 0.008, C.stepEdge);
    for (let u = 84.7; u < 91; u += 2.4) add(quad([u, W(top - 0.48), v + 0.006], [u + 0.025, W(top - 0.48), v + 0.006], [u + 0.025, W(top), v + 0.006], [u, W(top), v + 0.006]), C.stepEdge, [0, 0, 1]);
    if (k === 8) break;
    slab(rect(right, wall + 0.1, back, v - 0.08), top - 0.06, top - 0.6, C.conc); kit.prism(rect(right, wall + 0.1, back, v), W(-5), W(top - 0.06));
    plate(rect(right + 0.1, wall, back + 0.05, v - 0.2), top - 0.045, C.soil);
    if (k % 2) bush((right + wall) / 2 + 0.05, top + 0.05, v - 0.55, 0.28, C.leaf[k % 4]);
  }
  slab(rect(83.4, 88.5, -16.65, -16.1), 0.64, 0, C.step); kit.prism(rect(83.4, 88.5, -16.65, -16.1), W(-1), W(0.64));
  slab(rect(82.3, 83.4, -16.65, -16.1), 0.68, 0, C.conc); kit.prism(rect(82.3, 83.4, -16.65, -16.1), W(-1), W(0.68));

  // 4. The long stair: 15 risers, a landing, 9 risers. A wall on its west side, planters on the other, a rail in between
  const flight = (u0, u1, v0, y, rise, run, n, color) => { // up from its foot at v0 towards the NNW; returns the last edge
    const out = [], nose = [];
    for (let j = 0; j < n; j++) {
      const v = v0 - run * j, a = W(y + rise * j), b = W(y + rise * (j + 1)), w = v - run;
      out.push(...quad([u0, a, v], [u1, a, v], [u1, b, v], [u0, b, v])); if (j < n - 1) out.push(...quad([u0, b, v], [u1, b, v], [u1, b, w], [u0, b, w]));
      nose.push(...quad([u0, b + 0.006, v - 0.005], [u1, b + 0.006, v - 0.005], [u1, b + 0.006, v - 0.05], [u0, b + 0.006, v - 0.05]));
    }
    add(out, color, [0, 1, 1]); add(nose, C.stepEdge, UP);
    kit.ramp(u0, u1, v0 - run * n, v0, W(y + rise * n), W(y), 'v', { rise });
    return v0 - run * (n - 1);
  };
  const MID = FLOOR + 15 * 0.1633, TOP = 0.19;
  const l0 = flight(77.1, 79.8, -9.1, FLOOR, 0.1633, 0.28, 15, C.step), l1 = flight(77.1, 79.8, -14.55, MID, (TOP - MID) / 9, 0.3, 9, C.step);
  plate(rect(77.1, 79.8, -14.55, l0), MID, C.step); kit.box(77.1, 79.8, -14.6, l0, W(-5), W(MID));
  slab(rect(77.1, 79.8, -17.3, l1), TOP, -0.4, C.step); kit.box(77.1, 79.8, -17.3, l1, W(-1), W(TOP));
  flank(76.75, 77.1, [[-8.7, -4], [-8.7, -2.85], [-9.1, -2.85], [-13.2, -0.35], [-14.6, -0.35], [-16.7, 0.8], [-17.3, 0.8], [-17.3, -0.6], [-14.6, -2], [-13, -4]], C.conc);
  stop([76.92, -8.7], [76.92, -13.2], 0.17, -5, 0.4); stop([76.92, -13.2], [76.92, -17.3], 0.17, -5, 1.3);
  rail([79.15, FLOOR, -8.9], [79.15, MID, -13.1], { high: 0.92 }); rail([79.15, MID, -13.1], [79.15, MID, -14.5], { high: 0.92 }); rail([79.15, MID, -14.5], [79.15, TOP, -17], { high: 0.92 });

  // 5. Planters beside it, stepped like the stair, with flowers and long grass, and the blue sign in the highest one
  for (const [v0, v1, top, high, n] of [[-10.3, -7.6, -2.05, 0.35, 36], [-12.8, -10.3, -0.5, 0.95, 230], [-17, -12.8, 0.68, 0.95, 330]]) {
    slab(rect(79.8, 82.3, v0, v1), top, -4, C.conc); plate(rect(80, 82.1, v0 + 0.2, v1 - 0.2), top + 0.014, C.soil);
    add(quad([79.8, W(top - 0.9), v1 + 0.006], [82.3, W(top - 0.9), v1 + 0.006], [82.3, W(top - 0.88), v1 + 0.006], [79.8, W(top - 0.88), v1 + 0.006]), C.stepEdge, [0, 0, 1]);
    kit.wall(79.8, 82.3, v0, v1, W(-5), W(top + 0.6));
    blades(80.1, 82, v0 + 0.3, v1 - 0.25, top, high, n);
  }
  for (let k = 0; k < 9; k++) bush(80.3 + (k % 5) * 0.4, -1.92, -9.8 + (k % 3) * 0.75, 0.24, C.leaf[k % 4]);
  for (let k = 0; k < 16; k++) solid(new THREE.TetrahedronGeometry(0.07).translate(80.2 + rnd() * 1.8, W(-1.68 + rnd() * 0.12), -9.9 + rnd() * 1.9), C.flower);
  box(80.55, 81.5, -15.31, -15.09, 0.6, 1.25, '#c9c8c2'); box(80.55, 81.5, -15.31, -15.09, 1.25, 2.72, C.blue); box(80.55, 81.5, -15.31, -15.09, 2.72, 3.1, '#d3d6d6');
  for (const [a, b] of [[[81.5, -15.31], [80.55, -15.31]], [[80.55, -15.09], [81.5, -15.09]]]) {
    const sign = face(a, b);
    sign.text('STUDENT', 0.475, 2.98, 0.09, 0.62, 0.012, C.blue); sign.text('UNION', 0.475, 2.84, 0.09, 0.46, 0.012, C.blue);
    if (a[0] < b[0]) break; // the words face the plaza
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6 - r; c++) { const s = 0.034 - c * 0.004; sign.put(0.05 + c * 0.075 - s / 2, 0.05 + c * 0.075 + s / 2, 2.63 - r * 0.085 - s, 2.63 - r * 0.085, 0.01, '#d3d6d6'); }
    sign.text('BALLROOM', 0.56, 2.2, 0.08, 0.6, 0.012, C.light); sign.text('THEATER', 0.56, 1.72, 0.08, 0.55, 0.012, C.light); sign.text('BOWLING', 0.56, 1.58, 0.08, 0.55, 0.012, C.light);
  }

  // 6. The tall concrete wall with its ivy and rail, and the white wall with the blue panel; a planted bed between them
  const back = (list, d) => list.map((p, i) => { const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d]; });
  const low = [[92.5, 6.2], ...WALL.slice(1)], outer = back(low, 0.3);
  slab([...WALL.slice(0, 1), [92.5, 6.2], [92.8, 6.2], [92.8, 12.3]], -0.02, -4, C.conc);
  slab([...low, ...outer.slice().reverse()], 0.25, -4, C.conc);
  for (let i = 0; i + 1 < WALL.length; i++) stop(...[WALL[i], WALL[i + 1]].map(p => [p[0] + 0.16, p[1]]), 0.15, -5, WALL[i][1] > 6 ? -0.02 : 0.25);
  for (const y of [-2.35, -1]) for (let i = 1; i < WALL.length; i++) { const f = face(WALL[i], WALL[i - 1]); f.put(0, f.L, y, y + 0.02, 0.008, C.stepEdge); }
  for (const v of [9, 5.6, 2.2, -1.2, -4.6, -8, -11]) { const u = eastAt(v), f = face([u, v - 0.012], [u, v + 0.012]); f.put(0, f.L, FLOOR, v > 6.2 ? -0.05 : 0.25, 0.01, C.stepEdge); }
  const top = low.map(p => [p[0] + 0.15, 0.25, p[1]]);
  for (let i = 0; i + 1 < top.length; i++) rail(top[i], top[i + 1], { step: 1.6 });
  const inner = back(WHITE, -0.4); // the face towards the bed
  slab([...WHITE.slice(0, 5), ...inner.slice(0, 5).reverse()], 0.85, -0.7, C.white); slab([...WHITE.slice(4), ...inner.slice(4).reverse()], 0.85, -4, C.white);
  for (let i = 0; i + 1 < WHITE.length; i++) {
    const [a, b] = [WHITE[i], WHITE[i + 1]], f = face(a, b), n = Math.max(1, Math.round(f.L / 2.4));
    stop(mix(a, inner[i], 0.5), mix(b, inner[i + 1], 0.5), 0.17, i < 4 ? -1 : -5, 1.3);
    if (i < 2) { // beside the way up to the terrace: dark ribs under a light cap
      slab([a, b, inner[i + 1], inner[i]], 1.3, 1.18, C.cap); slab([mix(a, inner[i], 0.1), mix(b, inner[i + 1], 0.1), mix(b, inner[i + 1], 0.9), mix(a, inner[i], 0.9)], 1.18, 0.8, C.rib);
      const m = Math.round(f.L / 0.16); for (let k = 0; k < m; k++) f.put(f.L * (k + 0.2) / m, f.L * (k + 0.75) / m, 0, 1.18, 0.012, k % 2 ? C.rib : '#5b5046');
    } else for (let k = 0; k < n; k++) f.put(f.L * k / n - 0.012, f.L * k / n + 0.012, 0, 0.85, 0.008, C.stepEdge);
  }
  rail([90.45, 0.85, -12.9], [89.6, 0.85, -15.3], { high: 0.7, block: false });
  { // the long panel, on the wall
    const p = t => mix(WHITE[3], WHITE[4], t), a = p(0.33), b = mix(WHITE[4], WHITE[5], 0.6), q = back([a, b], -0.13), f = face(a, b);
    slab([a, b, q[1], q[0]], 1.44, 0.84, C.blue);
    f.text('STUDENT UNION THEATER', f.L / 2, 1.14, 0.3, 4.7, 0.012, C.light);
  }
  plate([...back(low.slice(1), 0.2), ...back(WHITE.slice(0, 5), -0.3).reverse(), [92.6, 6.3]], 0.3, C.soil);
  for (let k = 0; k < 16; k++) { const v = 6 - k * 0.95, u0 = eastAt(v) + 0.6, u1 = 95.4 + (v - 0) * (v > 0 ? 0.18 : 0.27) - 0.75; if (u1 > u0) bush(u0 + rnd() * (u1 - u0), 0.5, v, 0.34 + rnd() * 0.16, C.leaf[k % 4]); }
  const leaves = (y, v, r, color) => { // a clump on the face of the tall wall; its back is left out
    const g = new THREE.IcosahedronGeometry(r, 0).rotateY(rnd() * 6).scale(0.45, 0.8 + rnd() * 0.4, 1), p = g.attributes.position.array, u = eastAt(v) - 0.03, out = [];
    for (let i = 0; i < p.length; i += 9) if (p[i] + p[i + 3] + p[i + 6] < 0.25 * r) out.push([0, 3, 6].map(j => [u + p[i + j], W(y) + p[i + j + 1], v + p[i + j + 2]]));
    add(out, color, [-1, 0.2, 0]);
  };
  const ivy = (v0, v1, n) => { // dense at the foot, thinner towards the top
    const high = v => 0.7 + 2.5 * Math.sin(Math.PI * Math.min(1, Math.max(0.05, (v - v0) / (v1 - v0)))) ** 0.7, fan = [];
    for (let k = 0; k < 8; k++) { const a = v0 + (v1 - v0) * k / 8, b = v0 + (v1 - v0) * (k + 1) / 8, p = (v, y) => [eastAt(v) - 0.03, W(FLOOR + y), v]; fan.push(...quad(p(a, 0), p(b, 0), p(b, high(b) * 0.86), p(a, high(a) * 0.86))); }
    add(fan, C.leaf[2], [-1, 0, 0]);
    for (let k = 0; k < n; k++) { const v = v0 + (v1 - v0) * ((k * 0.618) % 1), y = high(v) * ((k + 0.5) / n) ** 0.8; leaves(FLOOR + 0.1 + y, v, 0.34 + rnd() * 0.2, C.leaf[k % 3 === 1 ? 1 : k % 2 * 2]); }
  };
  ivy(0.2, 9.2, 76); ivy(-4.8, -0.4, 40);
  for (let k = 0; k < 18; k++) leaves(0.14 - rnd() * 0.5, -6.6 + k * 0.4, 0.26 + rnd() * 0.12, C.leaf[k % 4]);
  for (const v of [-3.6, -9.2, -11.6, 6.6]) solid(new THREE.SphereGeometry(0.12, 8, 5).translate(eastAt(v) - 0.08, W(v < -8 ? topOf(Math.round((-7.57 - v) / 1.031)) + 1.15 : FLOOR + 0.55), v), '#fff2ca', 1);

  // 7. The bridge on its two piers, the upper doors, and the wide stair down to the plaza
  slab(rect(64.3, 76.7, -8, -1.9), DECK, DECK - 0.3, C.step); add(fill(rect(64.3, 76.7, -8, -1.9)).map(t => t.map(([u, v]) => [u, W(DECK - 0.3), v])), C.conc, [0, -1, 0]);
  kit.box(64.3, 76.7, -8, -1.9, W(DECK - 0.35), W(DECK));
  for (const v of [-6.05, -3.45]) {
    box(67.8, 76.3, v - 0.3, v + 0.3, DECK - 0.85, DECK - 0.3, C.conc); // a beam over each pier
    box(72.65, 75.4, v - 0.26, v + 0.26, FLOOR - 0.2, DECK - 0.85, C.conc); kit.wall(72.65, 75.4, v - 0.26, v + 0.26, W(-5), W(DECK - 0.85));
    for (const y of [-1.75, 0.25]) box(72.64, 75.41, v - 0.27, v + 0.27, y, y + 0.03, C.stepEdge);
  }
  box(74.9, 75.6, -7.9, -2, DECK - 0.62, DECK - 0.3, C.conc);
  box(64.2, 64.85, -7, -3, DECK, 6.35, '#d4dbe1'); // upper doors of the hall
  { const f = face([64.85, -3], [64.85, -7]); for (let k = 0; k < 4; k++) f.put(0.12 + k * 0.96, 0.98 + k * 0.96, DECK + 0.12, 6.2, 0.012, '#2b404f'); }
  rail([76.62, DECK, -8], [76.62, DECK, -1.98], { panels: true }); rail([76.62, DECK, -1.98], [67.5, DECK, -1.98], { panels: true }); rail([72.1, DECK, -7.92], [67.5, DECK, -7.92], { panels: true });
  const RISE = (DECK - LAND) / 20, RUN = 0.31, foot = -14.2;
  { // the flight rises towards the SSE, so it is drawn here
    const out = [], nose = [], u0 = 72.2, u1 = 76.7;
    for (let j = 0; j < 20; j++) {
      const v = foot + RUN * j, a = W(LAND + RISE * j), b = W(LAND + RISE * (j + 1));
      out.push(...quad([u0, a, v], [u1, a, v], [u1, b, v], [u0, b, v]), ...quad([u0, b, v], [u1, b, v], [u1, b, v + RUN], [u0, b, v + RUN]));
      nose.push(...quad([u0, b + 0.006, v + 0.005], [u1, b + 0.006, v + 0.005], [u1, b + 0.006, v + 0.05], [u0, b + 0.006, v + 0.05]));
    }
    add(out, C.step, [0, 1, -1]); add(nose, C.stepEdge, UP);
    const end = foot + RUN * 20, under = [[u0, W(LAND - 0.5), foot], [u1, W(LAND - 0.5), foot], [u1, W(DECK - 0.5), end], [u0, W(DECK - 0.5), end]];
    add(quad(...under), C.conc, [0, -1, 0.5]);
    for (const [a, b] of [[u0 - 0.16, u0], [u1, u1 + 0.16]]) flank(a, b, [[foot, LAND - 0.55], [foot, LAND + 0.2], [end, DECK + 0.12], [end, DECK - 0.55]], C.conc);
    kit.ramp(u0, u1, foot, end, W(LAND), W(DECK), 'v', { rise: RISE, deep: 0.55 });
    for (const [u, panels] of [[u0 - 0.08, true], [74.45, false], [u1 + 0.08, true]]) { const h = panels ? 0.12 : 0; rail([u, LAND + h, foot], [u, DECK + h, end], { panels, high: panels ? 0.95 : 1 }); }
  }
  slab(rect(67.55, 76.86, -16.1, foot), LAND, -1.4, C.step); kit.box(67.55, 76.86, -16.1, foot, W(-3), W(LAND));
  for (let k = 1; k < 3; k++) { const y = LAND - k * 0.13, v = -16.1 - k * 0.34; slab(rect(67.55, 72.4, v, v + 0.34), y, -0.2, C.step); kit.box(67.55, 72.4, v, v + 0.34, W(-1), W(y)); line([67.75, v + 0.03], [72.4, v + 0.03], 0.05, y + 0.008, C.stepEdge); }
  line([67.75, -16.07], [72.4, -16.07], 0.05, LAND + 0.008, C.stepEdge);
  slab(rect(72.4, 76.86, -16.35, -16.1), LAND + 0.25, -0.4, C.conc);
  rail([76.78, LAND, foot], [76.78, LAND, -16.2], { panels: true }); rail([76.78, LAND + 0.25, -16.22], [72.5, LAND + 0.25, -16.22], { panels: true, high: 0.85 }); rail([72.12, LAND, foot + 0.05], [67.85, LAND, foot + 0.05], { panels: true });
  for (const u of [72.35, 70.1]) rail([u, LAND, -15.7], [u, 0.26, -16.8], { high: 0.95, step: 2 });

  // 8. The planted slope under that stair, behind a low wall, and the green fence around the corner beside the long stair
  slab(rect(67.55, 74.7, -9.75, -9.35), -2.75, -4, C.conc); kit.wall(67.72, 74.7, -14.2, -9.35, W(-5), W(-1.7));
  add([...quad([67.55, W(-2.8), -9.7], [74.7, W(-2.8), -9.7], [74.7, W(-0.6), -13.4], [67.55, W(-0.6), -13.4]), ...quad([67.55, W(-0.6), -13.4], [76.8, W(-0.6), -13.4], [76.8, W(0.2), -14.4], [67.55, W(0.2), -14.4]), ...quad([74.7, W(-2.2), -10.7], [76.8, W(-2.2), -10.7], [76.8, W(-0.6), -13.4], [74.7, W(-0.6), -13.4])], C.soil, UP);
  slab(rect(74.7, 76.76, -10.7, -10.4), -2.1, -4, C.conc); slab(rect(74.55, 74.75, -10.7, -9.35), -2.1, -4, C.conc); kit.wall(74.55, 76.76, -14.2, -10.4, W(-5), W(-1.2));
  for (let k = 0; k < 14; k++) bush(68.2 + k * 0.47, -2.62, -9.72, 0.33, C.leaf[(k + 1) % 3]);
  for (let k = 0; k < 9; k++) bush(68.6 + rnd() * 6, -2.1 + rnd() * 0.5, -10.7 - rnd() * 1.2, 0.35, C.leaf[k % 4]);
  for (const [a, b] of [[[74.72, -9.3], [74.72, -8.62]], [[74.72, -8.62], [75.95, -8.62]], [[75.95, -8.62], [76.74, -8.62]]]) {
    const n = back([a, b], 0.02), m = back([a, b], -0.02);
    for (const [p, q] of [[n[0], n[1]], [m[1], m[0]]]) { const f = face(p, q); f.put(0, f.L, FLOOR + 0.08, FLOOR + 1.85, 0, C.green); }
    for (const p of [a, b]) bar([p[0], FLOOR, p[1]], [p[0], FLOOR + 1.95, p[1]], 0.06, C.steel);
    bar([a[0], FLOOR + 1.9, a[1]], [b[0], FLOOR + 1.9, b[1]], 0.045, C.steel);
    stop(a, b, 0.04, -5, FLOOR + 1.95);
  }

  // 9. The terrace over the theater doors: white edge with the name, glass railing, the dark underside
  const roof = [[70.75, 6.2], [92.6, 6.2], [92.6, 12.6], [85, 11.2], [70.3, 7]];
  slab(roof, TERRACE, -0.02, C.fascia); plate([[70.8, 6.24], [92.6, 6.24], [92.6, 13], [85, 11.4], [70.3, 7.1]], TERRACE + 0.006, '#c9c4b9');
  add(fill(roof).map(t => t.map(([u, v]) => [u, W(-0.02), v])), '#b7bcc0', [0, -1, 0]);
  kit.prism([[70.75, 6.2], [92.7, 6.2], [92.7, 13.4], [85, 11.8], [70.2, 7.3]], W(-0.05), W(TERRACE));
  {
    const f = face([92.5, 6.2], [70.8, 6.2]);
    for (let k = 1; k < 6; k++) f.put(k * 3.6, k * 3.6 + 0.025, 0, 0.75, 0.006, C.stepEdge);
    f.text('STUDENT UNION THEATER', 92.5 - 78.3, 0.37, 0.32, 4.9, 0.02, C.letters);
  }
  rail([92.6, TERRACE, 6.27], [70.9, TERRACE, 6.27], { panels: true }); rail([92.6, TERRACE, 6.27], [96.3, TERRACE, 7.33], { panels: true });
  kit.prism([[92.7, 11.55], [85.2, 9.9], [70.6, 5.6], [67.6, 5.9], [67.6, 9], [85, 14], [92.7, 15]], W(-5), W(-0.02)); // the glass of the theater
  kit.wall(66, 68, -9.6, 6.6, W(-5), W(0.3));                                                                      // the wall of the old hall
  // Small blue sign at the end of the terrace
  box(95.6, 96.2, 7.55, 7.75, TERRACE, 1.75, C.blue); box(95.6, 96.2, 7.55, 7.75, 1.75, 1.95, '#d3d6d6'); kit.wall(95.6, 96.2, 7.55, 7.75, W(0.5), W(2));

  // 10. The screen and the name on the east wing: small holes in clouds over the plain sheets of student_union.js
  const hash = (a, b) => { let h = Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177); h ^= h >>> 15; return ((Math.imul(h, 2246822519) ^ (h >>> 13)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j), m = (a, b, t) => a + (b - a) * t; return m(m(hash(i, j), hash(i + 1, j), f), m(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
  const holes = (a, b, from) => {
    const f = face(a, b), [yb, yt] = [4.61, 8.79], cols = Math.round(f.L / 0.165), rows = 26, cw = f.L / cols, ch = (yt - yb) / rows, list = [[], []];
    const kind = (c, r) => { const x = c + from, n = noise(x * 0.17, r * 0.2) * 0.45 + noise(x * 0.45 + 90, r * 0.5) * 0.35 + hash(x, r + 700) * 0.3; return n > 0.64 ? 2 : n > 0.515 ? 1 : 0; };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols;) {
      const k = kind(c, r), c0 = c;
      while (c < cols && c - c0 < 5 && kind(c, r) === k) c++;
      if (k) f.put(c0 * cw + 0.025, c * cw - 0.025, yb + r * ch + 0.022, yb + (r + 1) * ch - 0.022, 0.055, null, list[k - 1]);
    }
    const out = [-(b[1] - a[1]), 0, b[0] - a[0]];
    list.forEach((l, i) => add(l, C.hole[i], out));
    const panels = Math.round(f.L / 2.1);
    for (let k = 1; k < panels; k++) f.put(f.L * k / panels - 0.012, f.L * k / panels + 0.012, yb, yt, 0.062, '#c5ced5');
    for (let k = 1; k < 4; k++) f.put(0, f.L, yb + k * 1.045 - 0.01, yb + k * 1.045 + 0.01, 0.06, '#c5ced5');
  };
  holes([99.75, 13.97], [85.12, 10.63], 0); holes([85.12, 10.63], [71.3, 6.56], 100); holes([99.78, 18.6], [99.78, 14], 200);
  { const f = face([99, 12.3], [85.4, 9.18]); f.text('DIAZ COMPEAN STUDENT UNION', 12.3, 4.64, 0.24, 5.5, 0.02, C.letters); }

  // 11. Furniture. In the courtyard: tables with umbrellas, high tables with blue and yellow cloths, benches, bins, a phone
  const bench = (u, v, along, L, y, floor) => { // two concrete feet and dark planks
    const [du, dv] = along ? [0.225, L / 2] : [L / 2, 0.275], y1 = y - 0.09;
    for (const s of [-1, 1]) box(...(along ? [u - 0.18, u + 0.18, v + s * (dv - 0.4) - 0.12, v + s * (dv - 0.4) + 0.12] : [u + s * (du - 0.4) - 0.12, u + s * (du - 0.4) + 0.12, v - 0.2, v + 0.2]), floor - 0.05, y1, '#8f8b84');
    box(u - du, u + du, v - dv, v + dv, y1, y, C.wood);
    kit.box(u - du, u + du, v - dv, v + dv, W(floor - 0.2), W(y));
  };
  bench(91.175, -1.95, true, 2.4, -3.22, FLOOR); bench(91.175, 3.8, true, 2.4, -3.22, FLOOR); bench(85.3, -18.075, false, 2.1, 0.62, 0.13); bench(81.6, -18.325, false, 2.1, 0.65, 0.16);
  const bin = (u, v, y) => { tube(u, v, y, y + 0.88, 0.27, '#9aa0a4', 9); tube(u, v, y + 0.9, y + 0.95, 0.31, '#b9bfc3', 9); kit.wall(u - 0.25, u + 0.25, v - 0.25, v + 0.25, W(y - 0.5), W(y + 0.95)); };
  bin(81.05, -7.2, FLOOR); bin(81.85, -7.2, FLOOR); bin(91.15, 0.2, FLOOR); bin(91.15, 1.7, FLOOR); bin(76.2, -17.5, 0.18); bin(75.5, -17.5, 0.18);
  for (const [u, v] of [[84.6, 5.2], [88.6, 6.4], [83.4, -3.4]]) {
    const y = FLOOR;
    tube(u, v, y, y + 2.5, 0.03, C.wood, 5); tube(u, v, y, y + 0.08, 0.3, C.dark, 8);
    solid(new THREE.CylinderGeometry(0.03, 1.4, 0.52, 8, 1, true).translate(u, W(y + 2.32), v), '#f1f0ec'); solid(new THREE.CylinderGeometry(1.4, 0.03, 0.02, 8, 1, true).scale(1, 1, 1).translate(u, W(y + 2.07), v), '#d2d2cf');
    tube(u, v, y + 0.18, y + 0.76, 0.72, C.cloth[0], 12, 0.66); kit.wall(u - 0.6, u + 0.6, v - 0.6, v + 0.6, W(y - 1), W(y + 0.8));
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6 + u, cu = u + Math.cos(a) * 1.05, cv = v + Math.sin(a) * 1.05; solid(new THREE.BoxGeometry(0.42, 0.05, 0.42).rotateY(-a).translate(cu, W(y + 0.45), cv), C.chair); solid(new THREE.BoxGeometry(0.05, 0.5, 0.42).rotateY(-a).translate(u + Math.cos(a) * 1.27, W(y + 0.68), v + Math.sin(a) * 1.27), C.chair); for (const s of [-1, 1]) bar([cu + s * 0.16, y, cv + s * 0.16], [cu + s * 0.16, y + 0.45, cv + s * 0.16], 0.03, C.chair); }
  }
  for (const [u, v, k] of [[80.6, 0.4, 0], [78.6, 3, 1], [81.4, 3.4, 1], [84.2, 1.2, 0], [77.6, -1.2, 1], [80.4, -2.9, 0]]) { tube(u, v, FLOOR, FLOOR + 1.02, 0.5, C.cloth[k], 11, 0.4); tube(u, v, FLOOR + 1.02, FLOOR + 1.05, 0.4, C.cloth[k], 11); kit.wall(u - 0.36, u + 0.36, v - 0.36, v + 0.36, W(-5), W(FLOOR + 1.05)); }
  box(71.7, 71.9, -2.8, -2.6, FLOOR, FLOOR + 2.1, C.phone); box(71.62, 71.98, -2.9, -2.5, FLOOR + 1.05, FLOOR + 2, C.phone); box(71.99, 72, -2.8, -2.6, FLOOR + 1.3, FLOOR + 1.7, C.light); // emergency phone
  bar([71.8, FLOOR + 2.1, -2.7], [72, FLOOR + 2.95, -2.7], 0.07, C.phone); bar([72, FLOOR + 2.95, -2.7], [71.7, FLOOR + 3.05, -2.7], 0.07, C.phone); tube(71.7, -2.7, FLOOR + 3.02, FLOOR + 3.22, 0.1, '#7fb4ff', 8, 0.07, 1);
  kit.wall(71.6, 72, -2.9, -2.5, W(-5), W(FLOOR + 2.1));
  // On the plaza: the red hydrant behind its rail, and bike racks between the trees
  tube(88.9, -19.3, 0.05, 0.75, 0.11, C.red, 8); tube(88.9, -19.3, 0.75, 0.9, 0.13, C.red, 8, 0.05); box(88.65, 89.15, -19.38, -19.22, 0.45, 0.6, C.red); kit.wall(88.7, 89.1, -19.5, -19.1, W(-0.5), W(0.95));
  for (const [a, b] of [[[88.2, -18.8], [88.2, -19.9]], [[88.2, -19.9], [89.5, -19.9]]]) rail([a[0], 0.12, a[1]], [b[0], 0.12, b[1]], { high: 0.8 });
  for (let k = 0; k < 7; k++) { const u = 69.6 + k * 0.85, v = -20.3, y = paved(u, v); bar([u, y - 0.05, v - 0.4], [u, y + 0.85, v - 0.4], 0.05, C.steel); bar([u, y - 0.05, v + 0.4], [u, y + 0.85, v + 0.4], 0.05, C.steel); bar([u, y + 0.85, v - 0.42], [u, y + 0.85, v + 0.42], 0.05, C.steel); kit.wall(u - 0.05, u + 0.05, v - 0.42, v + 0.42, W(y - 0.5), W(y + 0.88)); }

  const group = finish((x, z, y) => {
    const [u, v] = uvOf(x, z);
    if (u < 62 || u > 109 || v < -25 || v > 32 || !AREAS.some(r => inside([r], u, v))) return -Infinity;
    const h = paved(u, v);
    return y === undefined || h < y + 0.6 ? h : -Infinity;
  });
  // The glass panels of the railings: the same material with a fixed share of what lies behind them
  const pos = glass.flatMap(p => [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0].flatMap(i => [p[i][0], W(p[i][1]), p[i][2]])), panes = new THREE.BufferGeometry();
  panes.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); panes.computeVertexNormals();
  const clear = material.clone();
  Object.assign(clear, { uniforms: material.uniforms, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 0.32 });
  group.add(new THREE.Mesh(paint(panes, C.glassRail), clear));
  return group;
}

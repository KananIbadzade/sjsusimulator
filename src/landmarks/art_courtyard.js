// landmarks/art_courtyard.js: the courtyard between the wings of the Art Building: a raised garden with a small grassy hill in
// the middle, seat walls, tables and long benches around it.
//
// Frame of art_building.js: u runs ENE along its south face, v SSE, from the south-west corner. The west wing ends at u 18.3,
// the north-east wing starts at u 60.2, the south bar at v -16.2. The outline of the garden, the seat walls and the beds are
// read from the campus overhead map, which agrees with the LiDAR (tall tree, umbrellas, the rise of the hill) to about a
// metre. Three photos of August 2024 give the paving, the tree wells, the furniture, the boulder and the statue on its block.
import { placeKit, circle } from './place_kit.js';

const COS = 0.8621, SIN = 0.5067, at = (u, v) => [100.1 + u * COS + v * SIN, -60.3 - u * SIN + v * COS];
const HILL = [[45.9, -54.6], [41.1, -54.4], [37.6, -50], [37.2, -43.6], [38.8, -41.9], [43.7, -39], [47.4, -37.6], [49.9, -39.8], [50.2, -43.7], [49.7, -47.2], [49.1, -51.8], [48, -53.8]];
const RING = { u: 46.7, v: -46.9, r: 4.9, from: 0.75, to: 4.95 };     // the curved wall; open towards the east
const LAWN = [[23.8, -35.4], [30.4, -38.2], [34.4, -35.5], [35.7, -34.4], [40.3, -30.2], [44, -22.5], [44, -16.3], [21.5, -16.3], [22, -29]];
const WEST = [[18.4, -57], [20.2, -56], [22.6, -54.7], [22.6, -30], [18.4, -24]], EAST = [[55.4, -57], [60.1, -57], [60.1, -40.4], [55.4, -40.4]], SOUTH = [[53.6, -30], [60.1, -30], [60.1, -16.3], [50, -16.3]];
const WELLS = [[25.6, -59.2, 9.2, 3.5], [35.2, -59.2, 8.8, 3.8], [44.4, -59.2, 9.2, 3.9], [53.6, -59.2, 8.6, 3.5]]; // jacarandas: u, v, height, crown
// Seat walls and benches, by their front edge: whoever sits there looks to the left of the way from a to b.
const SEAT_WALLS = [[[37.4, -50.2], [40.9, -54.6]], [[43.6, -38.8], [38.7, -41.7]], [[49.4, -51.8], [50, -47.2]], [[30.6, -38.4], [34.6, -35.7]], [[35.9, -34.6], [40.5, -30.4]]];
const BENCHES = [[[20.6, -56.6], [23.2, -55.2]], [[23.2, -55], [23.2, -36.2]], [[54.8, -40.6], [54.8, -56.6]]];
// tables: u, v, kind (0 dark with four chairs, 1 the same with an umbrella, 2 blue with round stools)
const TABLES = [[39.8, -59.2, 0], [34.6, -51.6, 0], [30.2, -46.2, 1], [27.4, -50.2, 0], [27.2, -41.6, 0], [32.2, -41.4, 0], [36.6, -36.6, 1], [50.9, -35.9, 1], [53.6, -36.4, 0], [46.8, -33.2, 0], [47, -23.8, 1], [51.2, -26.6, 0], [49.6, -55.6, 2], [41.6, -34.6, 2]];

const FLOOR = '#d5c8b8', PAVER = '#96928b', WALK = '#c4c0b7', world = ring => ring.map(p => at(...p));
export const place = {
  name: 'Art Building courtyard',
  paving: [
    { color: WALK, ring: world([[18, -65.9], [58, -65.9], [58, -61.2], [18, -61.2]]) },
    { color: PAVER, ring: world([[18.4, -61.3], [57.6, -61.3], [57.6, -57.2], [18.4, -57.2]]) },
    { color: FLOOR, ring: world([[18.3, -57.3], [60.2, -57.3], [60.2, -16.2], [18.3, -16.2]]) },
  ],
  clear: [world([[18.3, -64.4], [59, -64.4], [60.2, -55], [60.2, -16.2], [18.3, -16.2]])],
  trees: [
    ...WELLS.map(([u, v, h, r]) => [...at(u, v), 0, h, r, '#6b9b3d']),
    [...at(46, -41.3), 0, 16, 4, '#5f8f45'], [...at(45.4, -52.2), 0, 7.2, 2.3, '#7dab4f'], [...at(39.4, -45.2), 0, 6.2, 2, '#76a648'],
    [...at(28, -30.4), 1, 6.6, 1.9, '#4f8245'], [...at(34, -25), 1, 6, 1.9, '#4b7c42'], [...at(24.6, -23.5), 0, 4.8, 2.6, '#7f9f45'], [...at(56.8, -24), 0, 5, 2.4, '#4d7f3f'], [...at(42, -19.5), 0, 5, 2.2, '#578a45'],
  ],
  seats: [
    [103.99, -130.73, 0.754, 0.321, -0.499, 0.46], [103.64, -131.92, 0.754, 0.321, -2.07, 0.46], [104.84, -132.28, 0.754, 0.327, 2.643, 0.46],
    [105.19, -131.08, 0.754, 0.33, 1.072, 0.46], [102.9, -122.33, 0.834, 0.336, -1.582, 0.46], [103.79, -123.2, 0.834, 0.348, 3.13, 0.46],
    [104.66, -122.31, 0.834, 0.37, 1.56, 0.46], [103.77, -121.44, 0.834, 0.352, -0.011, 0.46], [103.01, -116.27, 0.833, 0.35, 2.818, 0.46],
    [103.56, -115.15, 0.833, 0.36, 1.247, 0.46], [102.45, -114.6, 0.833, 0.354, -0.324, 0.46], [101.89, -115.71, 0.833, 0.346, -1.894, 0.46],
    [97.74, -116.77, 0.791, 0.31, -0.665, 0.46], [97.59, -118, 0.791, 0.309, -2.236, 0.46], [98.83, -118.15, 0.791, 0.311, 2.476, 0.46],
    [98.98, -116.92, 0.791, 0.313, 0.906, 0.46], [102.08, -109.16, 0.859, 0.381, -0.465, 0.46], [101.68, -110.34, 0.859, 0.377, -2.036, 0.46],
    [102.87, -110.73, 0.859, 0.377, 2.676, 0.46], [103.26, -109.55, 0.859, 0.381, 1.106, 0.46], [107.52, -111.71, 0.868, 0.387, 0.818, 0.46],
    [106.28, -111.66, 0.868, 0.385, -0.753, 0.46], [106.24, -112.91, 0.868, 0.387, -2.324, 0.46], [107.48, -112.95, 0.868, 0.391, 2.389, 0.46],
    [113.48, -111.19, 0.937, 0.449, 2.701, 0.46], [113.9, -110.02, 0.937, 0.464, 1.13, 0.46], [112.73, -109.6, 0.937, 0.462, -0.44, 0.46],
    [112.31, -110.77, 0.937, 0.446, -2.011, 0.46], [126.52, -116.54, 1.009, 0.522, 0.968, 0.46], [125.29, -116.32, 1.009, 0.528, -0.603, 0.46],
    [125.07, -117.54, 1.009, 0.537, -2.174, 0.46], [126.29, -117.77, 1.009, 0.528, 2.538, 0.46], [127, -118.98, 0.998, 0.514, -1.732, 0.46],
    [128.01, -119.71, 0.998, 0.517, 2.98, 0.46], [128.73, -118.7, 0.998, 0.522, 1.409, 0.46], [127.72, -117.97, 0.998, 0.518, -0.162, 0.46],
    [122.8, -112.33, 1, 0.518, -1.216, 0.46], [123.32, -113.46, 1, 0.522, -2.786, 0.46], [124.45, -112.94, 1, 0.523, 1.926, 0.46],
    [123.93, -111.81, 1, 0.518, 0.355, 0.46], [127.69, -104.5, 1.04, 0.555, -1.416, 0.46], [128.42, -105.5, 1.04, 0.559, -2.986, 0.46],
    [129.43, -104.77, 1.04, 0.565, 1.726, 0.46], [128.7, -103.76, 1.04, 0.559, 0.155, 0.46], [131.31, -108.48, 1.05, 0.575, 0.668, 0.46],
    [130.07, -108.63, 1.05, 0.567, -0.903, 0.46], [130.22, -109.87, 1.05, 0.566, -2.474, 0.46], [131.45, -109.72, 1.05, 0.572, 2.238, 0.46],
    [115.34, -133.91, 0.826, 0.344, 2.268, 0.4], [115.23, -132.71, 0.826, 0.356, 0.697, 0.4], [114.04, -132.82, 0.826, 0.347, -0.874, 0.4],
    [114.14, -134.02, 0.826, 0.336, -2.445, 0.4], [117.8, -111.77, 0.967, 0.483, -2.299, 0.4], [119, -111.84, 0.967, 0.491, 2.414, 0.4],
    [119.07, -110.64, 0.967, 0.489, 0.843, 0.4], [117.87, -110.57, 0.967, 0.483, -0.728, 0.4], [107.42, -125.29, 0.897, 0.383, 1.43, 5.32],
    [115.18, -115.97, 1.183, 0.668, 3.139, 5.39], [117.77, -128.08, 0.963, 0.459, -0.91, 4.34], [109.42, -108.64, 0.962, 0.458, -0.062, 4.53],
    [116.54, -107.56, 0.981, 0.479, -0.209, 5.93], [90.66, -119.47, 0.717, 0.241, 0.037, 2.85], [92.92, -118.06, 0.748, 0.277, -1.039, 3.03],
    [94.51, -115.36, 0.77, 0.301, -1.039, 3.03], [96.1, -112.66, 0.8, 0.327, -1.039, 3.03], [97.69, -109.96, 0.855, 0.379, -1.039, 3.03],
    [99.27, -107.25, 0.862, 0.39, -1.039, 3.03], [100.86, -104.55, 0.879, 0.406, -1.039, 3.03], [126.06, -124.51, 0.968, 0.495, 2.102, 3.1],
    [124.44, -127.27, 0.953, 0.479, 2.102, 3.1], [122.82, -130.03, 0.951, 0.476, 2.102, 3.1], [121.2, -132.78, 0.938, 0.463, 2.102, 3.1],
    [119.58, -135.54, 0.899, 0.42, 2.102, 3.1],
  ],
};

export default function artCourtyard(ctx) {
  const { THREE } = ctx, { ground, add, quad, solid, lay, line, block, box, lamp, kit, finish } = placeKit(ctx, at, Math.atan2(SIN, COS));
  const C = {
    joint: '#b3a492', paverJoint: '#7d7a74', grit: '#a98b68', edge: '#b9b0a2', soil: '#7d5f45', wall: '#c2bcb0', ring: '#a98468', grass: '#5f8f42', blades: ['#6b9c4a', '#54833b', '#7aa856'],
    agave: ['#7f9f86', '#6f9179', '#8fae8c'], shrub: ['#56873f', '#6d9a48', '#8aa856'], metal: '#30353a', mesh: '#444a50', blue: '#2f57b0', cloth: '#f3f0e8', wood: '#8d705a', leg: '#c9b08f',
    rock: '#94735f', bronze: '#53574f', bin: '#b0a08a', panel: '#b9714c',
  };
  const UP = [0, 1, 0], left = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [L, (b[0] - a[0]) / L, (b[1] - a[1]) / L]; };

  // 1. The floor: a band of grey pavers with four tree wells, then concrete slabs with double joints.
  const inWell = (u, v) => WELLS.some(w => Math.abs(u - w[0]) < 1.75 && Math.abs(v - w[1]) < 2);
  lay([[18.4, -61.3], [57.6, -61.3], [57.6, -57.2], [18.4, -57.2]], PAVER, 0.05);
  for (let k = 1; k < 10; k++) line([18.4, -61.3 + k * 0.41], [57.6, -61.3 + k * 0.41], 0.025, C.paverJoint, 0.063, inWell);
  const courses = [];
  for (let k = 0; k < 10; k++) for (let u = 18.8 + (k % 2) * 0.41; u < 57.5; u += 0.82) if (!inWell(u, -61.1 + k * 0.41)) {
    const p = (a, b) => [a, ground(a, b) + 0.063, b], v = -61.3 + k * 0.41;
    courses.push(...quad(p(u - 0.012, v), p(u + 0.012, v), p(u + 0.012, v + 0.41), p(u - 0.012, v + 0.41)));
  }
  add(courses, C.paverJoint, UP);
  for (const v of [-61.35, -57.15]) line([18.4, v], [57.6, v], 0.14, C.edge, 0.075);
  for (const [u, v] of WELLS) {
    lay([[u - 1.7, v - 1.95], [u + 1.7, v - 1.95], [u + 1.7, v + 1.95], [u - 1.7, v + 1.95]], C.grit, 0.078);
    for (const s of [-1.72, 1.72]) line([u + s, v - 1.95], [u + s, v + 1.95], 0.08, C.edge, 0.09);
  }
  for (const [u, v, h] of WELLS) for (let k = 0; k < 5; k++) { // the limbs of the jacarandas, up into the crown of the tree in `place`
    const a = k * 1.26 + u, lean = 0.62 + (k % 2) * 0.16, L = h * 0.32;
    solid(new THREE.CylinderGeometry(0.06, 0.11, L, 5).translate(0, L / 2, 0).rotateZ(-lean).rotateY(-a).translate(u, ground(u, v) + h * 0.2, v), '#8a7057');
  }
  const planted = (u, v) => [HILL, LAWN, WEST, EAST, SOUTH].some(r => within(r, u, v));
  for (const u of [24.4, 29, 33.6, 38.2, 42.8, 47.4, 52]) for (const s of [-0.07, 0.07]) line([u + s, -57], [u + s, -16.4], 0.022, C.joint, 0.055, planted);
  for (const v of [-52.4, -47.8, -43.2, -38.6, -34, -29.4, -24.8, -20.2]) line([18.5, v], [60, v], 0.026, C.joint, 0.055, planted);
  line([18, -61.6], [58, -61.6], 0.6, WALK, 0.045);
  for (let u = 20; u < 58; u += 3) line([u, -65.4], [u, -61.4], 0.03, '#a5a198', 0.057);

  // 2. The garden in the middle: a hill of long grass, a curved wall around a planted bed, a statue on a block.
  // Both rise from the open east side of the bed towards the west; the bed lies a little over the grass that runs on under it.
  const inBed = (u, v) => Math.hypot(u - RING.u, v - RING.v) < RING.r && west(u, v) > 0, bedAt = (u, v) => 0.08 + 0.48 * smooth(west(u, v) / 3.4);
  const hillAt = (u, v) => (inBed(u, v) ? bedAt(u, v) - 0.05 : 0.05 + 0.58 * smooth(edge(HILL, u, v) / 3) * smooth(west(u, v) / 2.6));
  lay(HILL, C.grass, hillAt);
  const arc = circle(RING.u, RING.v, RING.r, 19, RING.from, RING.to), inner = circle(RING.u, RING.v, RING.r - 0.4, 19, RING.from, RING.to), rim = ground(RING.u, RING.v) + 0.72;
  arc.slice(1).forEach((p, i) => block([arc[i], p, inner[i + 1], inner[i]], rim, C.ring));
  lay(inner, C.soil, bedAt);
  const statue = [43.6, -45.2], foot = rim - 0.3;
  block(circle(...statue, 0.86, 4, 0.5, 0.5 + Math.PI * 2), rim + 0.85, C.wall, { foot });
  const part = (w, h, d, u, y, v, tilt, turn, color = C.bronze) => solid(new THREE.BoxGeometry(w, h, d).rotateZ(tilt).rotateY(turn).translate(statue[0] + u, rim + 0.85 + y, statue[1] + v), color);
  part(0.2, 1, 0.22, -0.18, 0.48, 0, 0.2, 0.5); part(0.2, 1.05, 0.22, 0.2, 0.5, 0.05, -0.16, 0.5); part(0.62, 0.7, 0.36, 0, 1.2, 0, 0.35, 0.5); part(0.95, 0.2, 0.2, 0.25, 1.45, 0.1, 0.75, 0.9); part(0.3, 0.34, 0.3, -0.12, 1.72, 0, 0.3, 0.2);

  // 3. Beds along the walls, and the small lawn in the corner.
  lay(LAWN, C.grass, (u, v) => 0.05 + 0.18 * smooth(edge(LAWN, u, v) / 2));
  for (const bed of [WEST, EAST, SOUTH]) lay(bed, C.soil, 0.05);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scatter = (ring, n, each, apart = 0.9, rim = 0.5) => {
    const us = ring.map(p => p[0]), vs = ring.map(p => p[1]), put = [];
    for (let k = 0; k < n * 12 && put.length < n; k++) {
      const u = Math.min(...us) + rnd() * (Math.max(...us) - Math.min(...us)), v = Math.min(...vs) + rnd() * (Math.max(...vs) - Math.min(...vs));
      if (!within(ring, u, v) || edge(ring, u, v) < rim || put.some(p => Math.hypot(p[0] - u, p[1] - v) < apart)) continue;
      put.push([u, v]); each(u, v, put.length);
    }
  };
  const agave = (u, v, k) => {
    const r = 0.75 + rnd() * 0.45, y = ground(u, v) + 0.1, out = [], a0 = rnd() * 6;
    for (let i = 0; i < 11; i++) {
      const a = a0 + i * 2.4, up = 0.45 + (i % 4) * 0.28, c = Math.cos(a), s = Math.sin(a), tip = [u + c * r, y + r * up, v + s * r], w = 0.1;
      const m = [u + c * r * 0.45, y + r * up * 0.6, v + s * r * 0.45], b1 = [m[0] - s * w, m[1], m[2] + c * w], b2 = [m[0] + s * w, m[1], m[2] - c * w], o = [u, y - 0.05, v];
      out.push([o, b1, b2], [b1, tip, b2]);
    }
    add(out, C.agave[k % 3], UP); add(out, C.agave[(k + 1) % 3], [0, -1, 0]);
  };
  const shrub = (u, v, k) => { const r = 0.5 + rnd() * 0.45; solid(new THREE.SphereGeometry(r, 7, 4).scale(1.2, 1 + rnd() * 0.4, 1.2).translate(u, ground(u, v) + r * 0.7, v), C.shrub[k % 3]); };
  const tuft = lift => (u, v, k) => { const h = 0.22 + rnd() * 0.16; solid(new THREE.ConeGeometry(0.3 + rnd() * 0.2, h, 5, 1, true).rotateZ((rnd() - 0.5) * 0.7).translate(u, ground(u, v) + lift(u, v) + h * 0.35, v), C.blades[k % 3]); };
  scatter(WEST.slice(0, 3).concat([[22.6, -50], [18.4, -50]]), 11, agave, 0.7, 1); scatter(WEST, 22, agave, 0.8, 1.1); scatter(EAST, 18, agave, 0.8, 1.1); scatter(WEST, 9, shrub, 2.2, 1.2); scatter(EAST, 6, shrub, 2.2, 1.2); scatter(SOUTH, 14, shrub, 1.6); scatter(SOUTH, 5, agave, 2);
  const onGrass = (u, v) => Math.hypot(u - RING.u, v - RING.v) > RING.r + 0.35 && !SEAT_WALLS.some(([a, b]) => edge([a, b], u, v) < 0.7);
  scatter(HILL, 260, (u, v, k) => onGrass(u, v) && tuft(hillAt)(u, v, k), 0.45);
  scatter(LAWN, 14, shrub, 2.4);
  scatter(inner, 12, (u, v, k) => { if (Math.hypot(u - statue[0], v - statue[1]) > 1.6) solid(new THREE.IcosahedronGeometry(0.36, 0).scale(1.3, 0.8, 1.3).translate(u, ground(u, v) + bedAt(u, v) + 0.12, v), C.shrub[k % 3]); }, 1.2);

  // 4. Things to sit on. `place.seats` lists them; test/seats.test.js compares both.
  for (const [a, b] of SEAT_WALLS) { // concrete, 0.55 m deep
    const [, du, dv] = left(a, b), y = ground((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + 0.5;
    block([a, b, [b[0] - dv * 0.55, b[1] + du * 0.55], [a[0] - dv * 0.55, a[1] + du * 0.55]], y, C.wall);
  }
  for (const [a, b] of BENCHES) { // long planks on pairs of legs, in level stretches
    const [L, du, dv] = left(a, b), n = Math.ceil(L / 3.3), p = (t, s) => [a[0] + du * t - dv * s, a[1] + dv * t + du * s];
    for (let k = 0; k < n; k++) {
      const t0 = L * k / n + 0.02, t1 = L * (k + 1) / n - 0.02, y = ground(...p((t0 + t1) / 2, 0.2)) + 0.47;
      block([p(t0, 0), p(t1, 0), p(t1, 0.42), p(t0, 0.42)], y, C.wood, { foot: y - 0.07 });
      for (const t of [t0 + 0.25, (t0 + t1) / 2, t1 - 0.25]) for (const s of [0.07, 0.35]) box(...p(t, s), 0.06, 0.06, y - 0.8, y - 0.06, C.leg);
    }
  }
  for (const [u, v, kind] of TABLES) {
    const y = ground(u, v), dark = kind < 2, r = dark ? 0.6 : 0.62, reach = dark ? 0.98 : 0.95;
    solid(new THREE.CylinderGeometry(r, r, 0.05, 14).translate(u, y + 0.76, v), dark ? C.metal : C.blue);
    solid(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6).translate(u, y + 0.35, v), C.metal);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + 0.5 + u, c = Math.cos(a), s = Math.sin(a), beam = (w, h, d, out, up, color) => solid(new THREE.BoxGeometry(w, h, d).rotateY(-a).translate(u + c * out, y + up, v + s * out), color);
      beam(reach, 0.05, 0.05, reach / 2, 0.09, C.metal); beam(0.05, 0.38, 0.05, reach, 0.27, C.metal);
      if (dark) { beam(0.44, 0.04, 0.46, reach, 0.46, C.mesh); solid(new THREE.BoxGeometry(0.04, 0.46, 0.46).rotateZ(-0.16).rotateY(-a).translate(u + c * (reach + 0.25), y + 0.72, v + s * (reach + 0.25)), C.mesh); }
      else solid(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 10).translate(u + c * reach, y + 0.455, v + s * reach), C.blue);
    }
    if (kind === 1) { solid(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 5).translate(u, y + 1.55, v), C.cloth); solid(new THREE.ConeGeometry(1.35, 0.42, 8).translate(u, y + 2.42, v), C.cloth); add(circle(u, v, 1.35, 8).map((p, i, l) => [[p[0], y + 2.2, p[1]], [l[(i + 1) % 8][0], y + 2.2, l[(i + 1) % 8][1]], [u, y + 2.3, v]]), '#d9d5cb', [0, -1, 0]); }
    kit.wall(u - 0.42, u + 0.42, v - 0.42, v + 0.42, -1, y + 0.78);
  }

  // 5. The boulder, bins and lamps.
  const rock = new THREE.IcosahedronGeometry(0.95, 1).scale(1.05, 0.78, 0.9).rotateY(0.6), [ru, rv] = [36, -46.2];
  solid(rock.translate(ru, ground(ru, rv) + 0.5, rv), C.rock);
  kit.prism(circle(ru, rv, 0.85, 8), -1, ground(ru, rv) + 1.1);
  for (const [u, v] of [[42.3, -55.2], [33.4, -38.6], [52.6, -42]]) {
    const y = ground(u, v);
    block([[u - 0.34, v - 0.34], [u + 0.34, v - 0.34], [u + 0.34, v + 0.34], [u - 0.34, v + 0.34]], y + 0.95, C.bin);
    for (const s of [-1, 1]) { box(u + s * 0.345, v, 0.02, 0.5, y + 0.15, y + 0.72, C.panel); box(u, v + s * 0.345, 0.5, 0.02, y + 0.15, y + 0.72, C.panel); }
  }
  lamp(26, -34.2, 4.2); lamp(51.6, -45.4, 4.2); lamp(35.4, -43, 4.2);

  const back = (x, z) => { const dx = x - 100.1, dz = z + 60.3; return [dx * COS - dz * SIN, dx * SIN + dz * COS]; };
  return finish((x, z) => {
    const [u, v] = back(x, z);
    if (u < 37 || u > 51 || v < -55 || v > -37) return -Infinity;
    return inBed(u, v) ? ctx.heightAt(x, z) + bedAt(u, v) : within(HILL, u, v) ? ctx.heightAt(x, z) + hillAt(u, v) : -Infinity;
  });
}

const west = (u, v) => (49.99 - u) * 0.958 + (v + 43.8) * 0.286; // distance from the open side of the curved wall
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function within(ring, u, v) {
  let hit = false;
  ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; if ((b > v) !== (d > v) && u < (c - a) * (v - b) / (d - b) + a) hit = !hit; });
  return hit;
}
function edge(ring, u, v) { // distance to an outline
  return Math.min(...ring.map(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length], L = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / L)); return Math.hypot(a + (c - a) * t - u, b + (d - b) * t - v); }));
}

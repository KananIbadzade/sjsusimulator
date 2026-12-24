// landmarks/union_north.js: the walk on the north side of the Student Union, from the corner at 7th Street to the Campus ATM Center:
// its paving, the bed and benches along the west wing, the corner bed of tall grasses, the planter with canna lilies beside
// Engineering, and the brick yard with trees and tables in front of Industrial Studies.
//
// Frame of student_union.js: u to the east-north-east, v to the south-south-east, from the middle of the building. The west wing
// ends at v -31.5, the old hall at v -33.6, Engineering at v -39 to -48, Industrial Studies at v -50.
// Photos seen: ten street level pictures of August 2024, set against the piers and corners of the buildings (about 1 m).
// Measured (2020 LiDAR): the trees before Industrial Studies, the planter. Inferred: plants and lamps between the pictures.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { shrink } from './san_carlos_walk.js';
import { TURN, at, world } from './union_terrace.js';

const WALK = '#c2beb4', BARK = '#86684f', BRICK = '#a98f7c', SAND = '#bfae90', EARTH = '#7a6249';
const FLOORS = [ // four corners each; no two overlap. The number is the size of the pieces where the ground is steep
  [WALK, rect(-105, -79.6, -38.9, -34.2)], [WALK, rect(-79.6, -26, -38.9, -33.9)], [WALK, rect(-92.8, -79.6, -34.2, -29.2)], [EARTH, rect(-99.4, -92.8, -34.2, -30.4)],
  [BARK, rect(-79.6, -26, -33.9, -30.4)], [EARTH, rect(-101.4, -99.5, -34.2, -21)], [SAND, rect(-102.6, -99.5, -21, -4.6)],
  [WALK, rect(-26, 5.2, -39.2, -33.7)], [WALK, rect(-26, -10.9, -33.7, -30.4)], [WALK, rect(-10.9, 5.2, -33.7, -21.4), 0.7], [WALK, rect(62.9, 67.5, -33.7, -28.9)], [WALK, rect(5.2, 104, -40.2, -35.4)], [WALK, rect(5.2, 62.9, -35.4, -33.7)],
  [BARK, rect(-104, -90.6, -48.6, -38.9)], [BRICK, rect(27, 73, -47, -40.2)], [WALK, rect(73, 76.6, -47.4, -40.2)], [EARTH, rect(20.6, 27, -47, -40.2)], [BARK, rect(20.6, 73, -49.8, -47)], [BARK, rect(76.6, 88, -47.4, -40.2)],
];
const MULBERRY = '#5f8d40';
const TREES = [[30.4, -42.6, 6.2], [40.2, -42.4, 5.8], [49.8, -42.6, 6], [59.6, -42.4, 6.2], [68.6, -42.7, 5.6]].map(([u, v, h]) => [u, v, 0, h, 2.8, MULBERRY]);
const TABLES = [[33.8, -45.2], [36.4, -41.8], [45, -44.9], [54.6, -45.1], [64.2, -44.8]];
const BENCHES = [[-96.4, -39.5, 1], [-94.3, -39.5, 1], [66, -40.75, 1], [68.2, -40.75, 1], [74.8, -41.2, 1]];
const PLANKS = [-63, -51, -39]; // benches of concrete with a wooden top, in the bed along the west wing
const FELLED = [[77.4, -42.3], [67, -39.6], [59.3, -41.3]]; // old trees on open ground: a spot of lawn under the floor keeps the random order of trees.js

export const place = {
  name: 'Student Union north walk',
  paving: [...FLOORS.map(([color, ring]) => ({ color, ring: world(shrink(ring)) })), ...FELLED.map(([u, v]) => ({ color: palette.grass, ring: world(rect(u - 1, u + 1, v - 1, v + 1)) }))],
  clear: [world(rect(-92.8, 104, -40.2, -29.2)), world(rect(-105, -92.8, -38.9, -30.4)), world(rect(20.6, 76, -49.8, -40.2))],
  trees: TREES.map(([u, v, ...t]) => [...at(u, v), ...t]),
  seats: [
    [52.72, -199.14, 0.622, 0.191, 1.605, 0.44], [51.85, -198.21, 0.622, 0.197, 0.034, 0.44], [50.92, -199.08, 0.622, 0.198, -1.536, 0.44],
    [51.78, -200.01, 0.622, 0.192, -3.107, 0.44], [56.68, -197.54, 0.606, 0.18, 1.605, 0.44], [55.82, -196.61, 0.606, 0.183, 0.034, 0.44],
    [54.89, -197.48, 0.606, 0.181, -1.536, 0.44], [55.75, -198.41, 0.606, 0.18, -3.107, 0.44], [62.51, -204.59, 0.671, 0.23, 1.605, 0.44],
    [61.64, -203.66, 0.671, 0.243, 0.034, 0.44], [60.71, -204.53, 0.671, 0.261, -1.536, 0.44], [61.58, -205.46, 0.671, 0.243, -3.107, 0.44],
    [70.67, -209.65, 0.654, 0.232, 1.605, 0.44], [69.8, -208.72, 0.654, 0.228, 0.034, 0.44], [68.87, -209.59, 0.654, 0.22, -1.536, 0.44],
    [69.74, -210.52, 0.654, 0.224, -3.107, 0.44], [79.08, -214.28, 0.67, 0.243, 1.605, 0.44], [78.21, -213.35, 0.67, 0.24, 0.034, 0.44],
    [77.28, -214.22, 0.67, 0.24, -1.536, 0.44], [78.15, -215.15, 0.67, 0.243, -3.107, 0.44], [-57.26, -127.78, 0.21, -0.22, -2.607, 1.55],
    [-55.45, -128.85, 0.206, -0.226, -2.607, 1.55], [81.86, -211.57, 0.634, 0.214, -2.607, 1.55], [83.76, -212.69, 0.63, 0.213, -2.607, 1.55],
    [89.21, -216.43, 0.712, 0.29, -2.607, 1.55], [-25.42, -139.55, 0.249, -0.179, 0.534, 2.4], [-15.09, -145.66, 0.428, -0.02, 0.534, 2.4],
    [-4.76, -151.78, 0.457, 0.022, 0.534, 2.4],
  ],
};

export default function unionNorth(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, at, TURN), { ground, add, quad, solid, line, block, box, kit, finish } = k, { rnd, pick, sheet, dome, hedge, tuft, bench, table, post, armLamp } = gardenKit(THREE, k, 29);
  const C = {
    joint: '#97938a', green: ['#4c7a38', '#5f8f42', '#416d2e'], hedge: '#476a33', hedgeTop: '#5f8240', grass: ['#8fb04e', '#7a9f42', '#a3bb62'], strap: ['#4f8a3c', '#6a9c46', '#8f7a3a'], sage: ['#7f917a', '#92a28a', '#6f826c'],
    canna: ['#4b8a35', '#62a040', '#3f7630'], red: '#c23b2e', concrete: '#b5b1a7', cap: '#c4c0b6', wood: '#9a5a44', plank: '#8f6f52', iron: '#25292d', blue: '#2b55a8', phone: '#2f6fc4', black: '#33383d', steel: '#aeb3b5', brick: '#8f7564', yellow: '#d9ac33', limb: '#8b7763',
  };
  const UP = [0, 1, 0], WOOD = { wood: C.wood, iron: C.iron };

  // 1. Floors and joints
  for (const [color, ring, size = 1.7] of FLOORS) sheet(ring, color, 0.082, size);
  for (let u = -102; u < 104; u += 3.6) line([u, u < 5 ? -38.8 : -40.1], [u, u < -26 ? -34.3 : -34.6], 0.04, C.joint, 0.1);
  for (const [a, b, v] of [[-104.8, -26, -36.5], [-26, 5, -36.5], [5.2, 103.8, -37.6]]) line([a, v], [b, v], 0.04, C.joint, 0.116);
  for (let v = -46.6; v < -40.4; v += 0.62) line([27.1, v], [72.9, v], 0.03, C.brick, 0.1);
  line([-25.6, -34], [-11.6, -34], 0.14, C.yellow, 0.105);

  // 2. The corner bed with tall grasses and its long wooden bench, the gravel beside the west wall
  for (let u = -98.8; u < -93; u += 0.95) for (const v of [-33, -31.8]) tuft(u + rnd() * 0.3, v + rnd() * 0.3, 1.05, 1.25, C.grass, 20);
  for (let v = -30.6; v < -21.6; v += 1.15) tuft(-100.4 + rnd() * 0.3, v, 1, 1.15, C.grass, 18);
  const plank = (u0, u1, v0, v1) => { // a beam on concrete feet
    const y = Math.max(ground(u0, v0), ground(u1, v1)) + 0.05, alongU = u1 - u0 > v1 - v0;
    box((u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0, y + 0.36, y + 0.46, C.plank);
    for (const t of [0.12, 0.5, 0.88]) { const u = alongU ? u0 + (u1 - u0) * t : (u0 + u1) / 2, v = alongU ? (v0 + v1) / 2 : v0 + (v1 - v0) * t; box(u, v, alongU ? 0.3 : 0.4, alongU ? 0.4 : 0.3, y - 0.6, y + 0.36, C.concrete); }
    kit.prism(rect(u0, u1, v0, v1), -2, y + 0.46);
  };
  plank(-101.9, -93.2, -34.8, -34.3); plank(-102, -101.5, -34.3, -27.6);
  for (const [u, v] of [[-91, -35], [-86.4, -34.9], [-81.6, -34.9]]) post(u, v, 0.09, 0.95, C.black);

  // 3. Along the west wing: a hedge at the wall, strap leaves before it, and benches between them
  const cuts = [-79, ...PLANKS, -26.6];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1] + (i > 1 ? 1.9 : 0.2), b = cuts[i] - (i < cuts.length - 1 ? 1.9 : 0);
    hedge(a, b, -31.7, -30.6, 1.05, C.hedge, C.hedgeTop);
    for (let u = a + 0.4; u < b; u += 0.95) tuft(u, -33 + rnd() * 0.3, 0.62, 0.55, C.strap, 11);
  }
  for (const u of PLANKS) plank(u - 1.4, u + 1.4, -33.4, -32.9);

  // 4. On the side of Engineering: a bed under the tree with two benches, a low curved seat, the emergency phone, the planter
  for (let i = 0; i < 13; i++) dome(-103 + rnd() * 11.6, -46.8 + rnd() * 5, 0.5 + rnd() * 0.3, 0.6 + rnd() * 0.4, pick(C.green));
  const low = Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.52 + i * 0.075); return [4 + Math.cos(a) * 9, -48.6 + Math.sin(a) * 9]; });
  low.slice(1).forEach((p, i) => { const q = low[i], y = ground(...p) + 0.5, d = 0.5; block([q, p, [p[0] + (4 - p[0]) * d / 9, p[1] + (-48.6 - p[1]) * d / 9], [q[0] + (4 - q[0]) * d / 9, q[1] + (-48.6 - q[1]) * d / 9]], y, C.concrete); });
  { const u = 3, v = -40.9, y = ground(u, v); box(u, v, 0.32, 0.32, y - 0.2, y + 2.6, C.phone); box(u, v, 0.14, 0.14, y + 2.6, y + 4.2, C.phone); box(u + 0.35, v, 0.8, 0.12, y + 4.1, y + 4.2, C.phone); box(u + 0.7, v, 0.18, 0.18, y + 4.2, y + 4.42, '#5aa0ff'); kit.wall(u - 0.16, u + 0.16, v - 0.16, v + 0.16, -2, y + 3); }
  const bed = [[4.6, -43.2], [14.6, -43.6], [14.6, -40.9], [4.6, -40.9]], rim = ground(9, -41.5) + 0.95;
  block(bed, rim, C.concrete); add(quad(...[[4.9, -42.9], [14.3, -43.3], [14.3, -41.2], [4.9, -41.2]].map(([u, v]) => [u, rim + 0.015, v])), EARTH, UP);
  for (let i = 0; i < 46; i++) { // canna lilies: broad leaves, red flowers on a third of them
    const u = 5.2 + rnd() * 8.8, v = -42.8 + rnd() * 1.5, h = 0.8 + rnd() * 0.5;
    tuft(u, v, 0.42, h, C.canna, 7, rim - ground(u, v));
    if (i % 3 === 0) solid(new THREE.OctahedronGeometry(0.14).scale(1, 1.4, 1).translate(u, rim + h + 0.25, v), C.red);
  }

  // 5. The brick yard: trees in square wells, tables, the hedge along the building, a bed of sage
  for (const [u, v, , h] of TREES) {
    for (const [a, b] of [[rect(u - 1.05, u + 1.05, v - 1.05, v + 1.05), C.cap], [rect(u - 0.85, u + 0.85, v - 0.85, v + 0.85), EARTH]]) sheet(a, b, b === EARTH ? 0.13 : 0.115, 1.1);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + u, L = h * 0.26; solid(new THREE.CylinderGeometry(0.06, 0.11, L, 5, 1, true).translate(0, L / 2, 0).rotateZ(-0.75).rotateY(-a).translate(u, ground(u, v) + h * 0.17, v), C.limb); }
  }
  TABLES.forEach(([u, v], i) => table(u, v, i ? { top: C.black, seat: C.black, leg: C.black } : { top: C.blue, seat: C.blue, leg: C.black }));
  for (const [a, b] of [[21, 33], [34.4, 47], [48.4, 61], [62.4, 72.6]]) hedge(a, b, -48.9, -47.7, 0.95, C.hedge, C.hedgeTop);
  for (let i = 0; i < 26; i++) dome(21.2 + rnd() * 5.2, -46.4 + rnd() * 5.6, 0.5 + rnd() * 0.25, 0.45 + rnd() * 0.2, pick(C.sage), 0.08);
  for (let i = 0; i < 24; i++) dome(77.4 + rnd() * 9.8, -46.8 + rnd() * 5.8, 0.6 + rnd() * 0.2, 0.4 + rnd() * 0.2, pick(C.green), 0.08);

  // 6. Benches, bins, lamps, bike hoops, a folding sign
  for (const [u, v, look] of BENCHES) bench(u, v, look, WOOD);
  for (const [u, v] of [[-91.2, -39.6], [27.9, -40.8], [71.2, -40.9], [16.4, -40.9]]) stoneBin(k, THREE, u, v);
  for (const [u, dv] of [[-89.4, 1], [-52, 1], [16, 1], [29.4, 1], [46, 1], [62.8, 1]]) armLamp(u, u < 5 ? -39.3 : -40.6, 0, dv, C.iron);
  for (let i = 0; i < 4; i++) { const u = 64 + i * 0.9, y = ground(u, -36.2) + 0.08; solid(new THREE.TorusGeometry(0.36, 0.03, 3, 7, Math.PI).rotateY(Math.PI / 2).translate(u, y + 0.5, -36.2), C.steel); for (const s of [-0.36, 0.36]) box(u, -36.2 + s, 0.05, 0.05, y - 0.1, y + 0.5, C.steel); }
  kit.wall(63.8, 66.9, -36.6, -35.8, -2, ground(65, -36.2) + 0.9);
  { const u = -8.6, v = -34.2, y = ground(u, v) + 0.08; for (const s of [-1, 1]) solid(new THREE.BoxGeometry(0.75, 1.15, 0.04).rotateX(-s * 0.26).translate(u, y + 0.55, v + s * 0.17), C.blue); kit.wall(u - 0.38, u + 0.38, v - 0.35, v + 0.35, -2, y + 1.1); }
  return finish();
}

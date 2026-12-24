// landmarks/tower_crossing.js: the brick crossing on the walk west of Tower Hall, and the brick walk from there to its arch, with
// three brick planters to sit on, two date palms in gardens of small fan palms, and white flowers at the steps.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: six street level pictures of 2024. Measured (2020 LiDAR): the date palms, the trees and their heights.
// Inferred: the corners of the light concrete round the brick, the plants of the gardens, the spots of small things.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { shrink } from './san_carlos_walk.js';

const O = [-215, -98], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  apron: '#c3beb3', brick: '#a8917f', joint: '#94806f', slab: '#8d8a83', wall: '#8f4d3b', seat: '#a89a8a', soil: '#6d5642', iron: '#25292d', glow: '#fff2ca', stone: '#b98f6e', board: '#d9a05a', white: '#f4f1e6',
  green: ['#4f7439', '#5f8a42', '#43652f'], leaf: ['#5a8940', '#4a7a35', '#6b9a4a'],
};
const AXIS = [-101.3, -94.2]; // the edges of the brick walk
const APRON = [[[-231.5, -112], [-218, -112], [-218, -84], [-231.5, -84]], [[-218, -112], [-210.6, -108], [-210.6, AXIS[0]], [-218, AXIS[0]]], [[-218, AXIS[1]], [-210.6, AXIS[1]], [-210.6, -88], [-218, -84]]];
const BRICK = [[[-229.6, -107], [-217.5, -107], [-217.5, -88.6], [-229.6, -88.6]], [[-217.5, -107], [-212, AXIS[0]], [-212, AXIS[1]], [-217.5, -88.6]], rect(-212, -176.4, ...AXIS)];
const PLANTERS = [[-213.2, -105.6], [-213.2, -89.9], [-235, -77.5]];                             // the last one stands before the Science Building
const BENCHES = [[-219.5, -110.6, -1], [-219.5, -85.4, 1], [-231, -80.6, -1]];                    // without a back: [u, v, side to sit on]
// Gardens: [ring, date palm, small fan palms with their height]
const GARDENS = [
  [[[-210, -108.6], [-200.4, -106.6], [-200.4, -101.9], [-210, -101.9]], [-207.4, -104.4], [[-204.8, -103.4, 4.4], [-202.2, -105, 3.4], [-208.7, -107, 3.2], [-202, -102.8, 3]]],
  [[[-210, -93.6], [-199.4, -93.6], [-200.4, -86.6], [-208.6, -86.4]], [-205.1, -89.4], [[-208.2, -91.8, 3.6], [-202.2, -91.6, 4.4], [-203, -88.2, 3.2], [-207.4, -87.8, 3.4]]],
];
const ARCH = [[rect(-189.6, -181.4, -107, -101.9), [[-184, -104.6, 5], [-182.4, -102.9, 6], [-186.8, -104.4, 3.4]]], [rect(-189.6, -181.4, -93.6, -87.4), [[-182.6, -92.2, 6], [-185.4, -90.4, 4.6], [-183, -88.6, 4], [-188, -89.4, 3]]]];
const FAN = '#5f8f3f', MULBERRY = '#5f8f3c';
// A 2 m spot of lawn under trees that are gone: other trees of the map then keep their places.
const FELLED = [[-231.7, -107.9], [-208.6, -102.7], [-205.1, -89], [-183.6, -90.8]];

export const place = {
  name: 'Tower Hall crossing',
  paving: [...APRON.map(ring => [C.apron, ring]), ...BRICK.map(ring => [C.brick, ring]), ...[...GARDENS, ...ARCH].map(([ring]) => [C.soil, ring]), ...FELLED.map(([u, v]) => [palette.grass, rect(u - 1, u + 1, v - 1, v + 1)])].map(([color, ring]) => ({ color, ring: out(shrink(ring)) })),
  clear: [out(rect(-233, -180, -113, -83)), out(rect(-184.6, -182.6, -91.8, -89.8))],
  trees: [
    ...GARDENS.map(([, [u, v]]) => [u, v, 3, 19.6, 3.5]), ...[...GARDENS.map(g => g[2]), ...ARCH.map(g => g[1])].flat().map(([u, v, h]) => [u, v, 2, h, 1.5, FAN]),
    [-213.2, -105.6, 0, 7.6, 3.3, MULBERRY], [-213.2, -89.9, 0, 7.4, 3.2, '#54823a'], [-235, -77.5, 0, 7.4, 3.1, MULBERRY], [-230.6, -109.6, 0, 8.4, 3.5, '#54823a'], [-230.6, -86.2, 0, 7.8, 3.3, MULBERRY], [-218.6, -86.4, 0, 7.6, 3.2, '#5f8f3c'],
  ].map(([u, v, ...t]) => [...world(u, v), ...t]),
  seats: [
    [-236.15, 18.06, 1.242, 0.842, -1.032, 1.5], [-238.21, 19.29, 1.242, 0.812, 2.109, 1.5], [-236.57, 19.7, 1.242, 0.819, -2.603, 1.5], [-237.8, 17.64, 1.242, 0.811, 0.538, 1.5],
    [-228.1, 31.53, 1.186, 0.757, -1.032, 1.5], [-230.16, 32.77, 1.186, 0.778, 2.109, 1.5], [-228.52, 33.18, 1.186, 0.752, -2.603, 1.5], [-229.75, 31.12, 1.186, 0.783, 0.538, 1.5],
    [-240.46, 53.36, 1.257, 0.766, -1.032, 1.5], [-242.52, 54.59, 1.257, 0.745, 2.109, 1.5], [-240.87, 55, 1.257, 0.785, -2.603, 1.5], [-242.1, 52.94, 1.257, 0.712, 0.538, 1.5],
    [-245.18, 17.57, 1.233, 0.763, 0.538, 1.5], [-232.21, 39.29, 1.276, 0.807, -2.603, 1.5], [-239.67, 49.22, 1.254, 0.695, 0.538, 1.5],
  ],
};

export default function towerCrossing(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 131), { rnd, pick } = g, { kit } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);
  const wall = (u0, u1, v0, v1, top) => kit.wall(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], -3, top);
  const quad = (ring, ...more) => g.sheet(ring.map(P), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);

  // 1. Floors: light concrete, and long bricks in rows across the way to the arch.
  for (const ring of APRON) quad(ring, C.apron, 0.082, 2);
  for (const ring of BRICK) quad(ring, C.brick, 0.098, 1.6);
  const span = u => u < -217.5 ? [-107, -88.6] : u < -212 ? [-107 + (u + 217.5) * 5.7 / 5.5, -88.6 - (u + 217.5) * 5.6 / 5.5] : AXIS;
  for (let u = -229.2, i = 0; u < -176.6; u += 0.32, i++) {
    const [a, b] = span(u); line([u, a], [u, b], 0.025, C.joint, 0.113);
    const ends = []; for (let v = a + (i % 2 ? 0.38 : 0.76); v < b - 0.1; v += 0.76) ends.push(...k.quad(...[[u, v], [u + 0.32, v], [u + 0.32, v + 0.025], [u, v + 0.025]].map(([p, q]) => [p - O[0], ground(p, q) + 0.113, q - O[1]])));
    k.add(ends, C.joint, [0, 1, 0]);
  }
  for (const v of [-111, -108.4, -87.2, -85]) line([-231.3, v], [-218.2, v], 0.035, C.slab, 0.098);

  // 2. The planters: brick with a flat seat round a tree, and a square lamp in one corner. Benches without a back beside them.
  for (const [u, v] of PLANTERS) {
    const y = ground(u, v), h = 1.45;
    box(u - h, u + h, v - h, v + h, y - 0.3, y + 0.42, C.wall); box(u - h - 0.06, u + h + 0.06, v - h - 0.06, v + h + 0.06, y + 0.42, y + 0.5, C.seat); box(u - h + 0.5, u + h - 0.5, v - h + 0.5, v + h - 0.5, y + 0.5, y + 0.53, C.soil);
    box(u + 0.62, u + 0.74, v + 0.62, v + 0.74, y + 0.5, y + 4, C.iron); box(u + 0.42, u + 0.94, v + 0.42, v + 0.94, y + 4, y + 4.1, C.iron); k.solid(new THREE.BoxGeometry(0.34, 0.03, 0.34).translate(u + 0.68 - O[0], y + 3.98, v + 0.68 - O[1]), C.glow, 1);
    wall(u - h, u + h, v - h, v + h, y + 1.2);
  }
  for (const [u, v] of BENCHES) {
    const y = ground(u, v) + 0.08; box(u - 0.9, u + 0.9, v - 0.24, v + 0.24, y + 0.42, y + 0.47, C.iron);
    for (const s of [-0.88, 0.88]) { box(u + s - 0.03, u + s + 0.03, v - 0.24, v + 0.24, y + 0.64, y + 0.69, C.iron); for (const t of [-0.22, 0.22]) box(u + s - 0.03, u + s + 0.03, v + t - 0.03, v + t + 0.03, y - 0.1, y + 0.66, C.iron); }
    wall(u - 0.92, u + 0.92, v - 0.26, v + 0.26, y + 0.47);
  }
  { const u = -227.6, v = -87.9, y = ground(u, v) + 0.08; for (const [s, t] of [[-1, 0.16], [1, -0.16]]) put(new THREE.BoxGeometry(0.75, 1.15, 0.05).rotateX(t), u, v + s * 0.12, y + 0.57, C.board); wall(u - 0.4, u + 0.4, v - 0.3, v + 0.3, y + 1.1); }

  // 3. The gardens: earth, low green, and leaves in fans round the small palms (see `place`); white flowers on the side of the lawn.
  const garden = ([ring, palm, fans]) => {
    quad(ring, C.soil, 0.09, 2);
    const U = ring.map(p => p[0]), V = ring.map(p => p[1]), [u0, u1, v0, v1] = [Math.min(...U) + 0.8, Math.max(...U) - 0.8, Math.min(...V) + 0.9, Math.max(...V) - 0.8];
    for (const [u, v] of fans) { g.tuft(u - O[0], v - O[1], 1.6, 2, C.leaf, 34, 0.1); g.tuft(u + 0.7 - O[0], v - 0.5 - O[1], 1.3, 1.3, C.leaf, 22, 0.1); }
    for (let i = 0; i < 12; i++) g.dome(u0 + (u1 - u0) * ((i * 0.38) % 1) - O[0], v0 + (v1 - v0) * rnd() - O[1], 0.85 + rnd() * 0.35, 1 + rnd() * 0.7, pick(C.green));
    wall(u0, u1, v0, v1, ground(palm[0], palm[1]) + 1.4);
  };
  GARDENS.forEach(garden); ARCH.forEach(([ring, fans]) => garden([ring, [-185, ring[0][1]], fans]));
  for (const [v, n] of [[-102.9, 1], [-92.7, -1]]) { // the white bushes at the arch hug the brick and turn round the west end
    for (const u of [-188.6, -187, -185.4]) g.bloom(u - O[0], v - n * (rnd() * 0.5) - O[1], 0.95, 1.35 + rnd() * 0.3, pick(C.green), C.white, 54);
    for (const t of [1.5, 3]) g.bloom(-188.7 - O[0], v - n * t - O[1], 0.95, 1.3 + rnd() * 0.3, pick(C.green), C.white, 54);
  }
  for (const u of [-207.8, -206, -204.2, -202.4]) g.bloom(u - O[0], -87.2 - O[1], 0.85, 1.05, pick(C.green), C.white, 26);

  // 4. Two stone blocks before the steps, and the flat lamp at the edge of the lawn.
  for (const v of [AXIS[0] - 0.1, AXIS[1] + 0.1]) { const u = -180.6, y = ground(u, v); box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y - 0.2, y + 0.75, C.stone); wall(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y + 0.75); }
  { const u = -194, v = AXIS[1] + 0.5, y = ground(u, v); box(u - 0.35, u + 0.35, v - 0.35, v + 0.35, y - 0.2, y + 0.12, C.apron); box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, y, y + 5.4, C.iron); box(u - 0.17, u + 0.17, v - 1.15, v + 0.1, y + 5.4, y + 5.48, C.iron); wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, y + 5); }
  return k.finish();
}

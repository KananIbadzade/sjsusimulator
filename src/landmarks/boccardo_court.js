// landmarks/boccardo_court.js: the lower court between Boccardo Business Center and Business Tower, 2 m below the 9th Street
// walk: the wide stair with its rails, the long ramp, the small house with the red roof, the raised garden, tables and lamps.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Measured (2020 LiDAR): the level of the court, the slopes around it, the raised garden, the trees, the place of the house.
// The map gives the line of the stair and of the ramp. From an overhead picture: the width of the stair, the shape of the
// house, the low walls. From one street level photo: green rails, wooden tables, globe lamps, bicycles.
// Inferred: the number of steps, the walls and doors of the house, the exact spots of tables, lamps and bicycle hoops.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { stoneBin } from './campus_atm_center.js';

const O = [254, -40], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], out = ring => ring.map(p => world(...p));
const C = { floor: '#cbc7bd', walk: '#cfc8b8', joint: '#a29d93', wall: '#b9b3a6', rail: '#3f8574', wood: '#8a5b3c', metal: '#3a3f42', white: '#e6e3da', door: '#3565b0', roof: '#b5483a', rib: '#96382d', edge: '#3f74c2' };
const STAIR = { u0: 241.1, u1: 247.5, v0: -58.6, v1: -50.4, steps: 13 }, HOUSE = [263.4, 268.4, -53, -47.6], GARDEN = [262.6, 273.4, -43.8, -33];
const TABLES = [[247.2, -44.2], [252.6, -37.2], [258, -44.6], [246.4, -34.6], [258.6, -31.6]], LAMPS = [[237.6, -48.6], [249.8, -48.9], [260.6, -40], [241, -29.4], [255, -29.6]];

export const place = {
  name: 'Boccardo court',
  paving: [
    { color: C.walk, ring: out(rect(240.4, 248.2, -64.8, -58.6)) },
    { color: C.walk, ring: out([[228.9, -64], [231.5, -64], [231.5, -31.2], [237.6, -26.3], [236, -24.6], [228.9, -29.8]]) },
    { color: C.floor, ring: out([[236.6, -50.4], [241.1, -50.4], [241.1, -58.6], [247.5, -58.6], [247.5, -51.6], [276.7, -51.6], [276.7, -26.4], [239.4, -26.4], [236.6, -28.6]]) },
    { color: palette.grass, ring: out(rect(...GARDEN)) },
  ],
  clear: [out(rect(228, 276.8, -58.4, -26.3))],
  trees: [[238.9, -42.3, 8.6, 3.6], [238.9, -33.2, 7.8, 3.3], [247.8, -29.6, 7.2, 2.6], [251.6, -54, 8.9, 3.9], [261.6, -56, 11.4, 4.4], [272, -50, 12.6, 3.4]].map(([u, v, h, r]) => [...world(u, v), 0, h, r, '#6f9a4a']),
  seats: [ // the benches of the tables, from the drawn model
    [189.17, -165.35, -0.880, -1.341, 0.539, 1.75],
    [189.94, -164.07, -0.880, -1.340, -2.603, 1.75],
    [197.40, -162.11, -0.902, -1.359, 0.539, 1.75],
    [198.17, -160.83, -0.902, -1.362, -2.603, 1.75],
    [198.24, -171.24, -0.881, -1.344, 0.539, 1.75],
    [199.01, -169.95, -0.881, -1.339, -2.603, 1.75],
    [193.41, -156.70, -0.901, -1.353, 0.539, 1.75],
    [194.18, -155.41, -0.901, -1.364, -2.603, 1.75],
    [205.42, -160.38, -0.893, -1.350, 0.539, 1.75],
    [206.19, -159.09, -0.893, -1.359, -2.603, 1.75],
  ],
};

export default function boccardoCourt(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), { kit } = k;
  const L = ring => ring.map(([u, v]) => [u - O[0], v - O[1]]), ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const box = (u0, u1, v0, v1, y0, y1, col) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, y0, y1, col);
  const wall = (u0, u1, v0, v1, y0, y1) => kit.wall(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], y0, y1);
  const put = (g, u, v, y, col, glow) => k.solid(g.translate(u - O[0], y, v - O[1]), col, glow);
  const tube = (a, b, r, col) => { // a round bar between two points [u, y, v]
    const p = new THREE.Vector3(a[0] - O[0], a[1], a[2] - O[1]), d = new THREE.Vector3(b[0] - O[0], b[1], b[2] - O[1]).sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    k.solid(g.translate(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2), col);
  };
  // A rail on posts over a line of points [u, height of its foot, v].
  const rail = (pts, col, h = 0.95) => pts.forEach((p, i) => {
    tube([p[0], p[1] - 0.1, p[2]], [p[0], p[1] + h, p[2]], 0.03, col);
    if (i) for (const y of [h, h * 0.55]) tube([pts[i - 1][0], pts[i - 1][1] + y, pts[i - 1][2]], [p[0], p[1] + y, p[2]], 0.026, col);
  });

  // 1. Joints of the court, 3 m apart, left out in the garden and under the house.
  const taken = (p, q) => [GARDEN, HOUSE].some(([a, b, c, d]) => p + O[0] > a && p + O[0] < b && q + O[1] > c && q + O[1] < d);
  for (let u = 239.6; u < 276; u += 3) k.line(...L([[u, -50.2], [u, -26.6]]), 0.035, C.joint, 0.06, taken);
  for (let v = -47.6; v < -27; v += 3) k.line(...L([[236.8, v], [276.5, v]]), 0.035, C.joint, 0.06, taken);

  // 2. The stair between two low walls, with a rail on each side and one in the middle.
  const { u0, u1, v0, v1, steps } = STAIR, top = ground(244.3, -60), rise = top / steps, run = (v1 - v0) / steps, high = v => top * (v1 - v) / (v1 - v0);
  for (let i = 0; i < steps; i++) box(u0, u1, v0 + i * run, v0 + (i + 1) * run + 0.02, -0.4, top - (i + 0.5) * rise, i % 2 ? C.floor : '#c4c0b5');
  kit.ramp(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], top, 0, 'v', { rise });
  for (const u of [u0 - 0.3, u1]) for (let i = 0; i < steps; i++) box(u, u + 0.3, v0 + i * run, v0 + (i + 1) * run, -0.4, high(v0 + i * run) + 0.32, C.wall);
  for (const u of [u0 - 0.15, (u0 + u1) / 2, u1 + 0.15]) {
    const pts = Array.from({ length: 6 }, (_, i) => { const v = v0 + 0.3 + (v1 - v0 - 0.6) * i / 5; return [u, high(v) + (u > u0 && u < u1 ? 0 : 0.25), v]; });
    rail(pts, C.metal, 0.8);
    for (let i = 0; i < 5; i++) wall(u - 0.06, u + 0.06, pts[i][2], pts[i + 1][2], pts[i + 1][1] - 0.3, pts[i][1] + 0.8);
  }

  // 3. The low wall along the lawn, and the ramp with green rails and its two low walls.
  const lowWall = (a, b, over) => { // a wall whose top follows the ground on its high side
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = [0, 1].map(j => a[j] + (b[j] - a[j]) * i / n), q = [0, 1].map(j => a[j] + (b[j] - a[j]) * (i + 1) / n), y = Math.max(ground(...p), ground(...q)) + over;
      const e = [Math.min(p[0], q[0]) - 0.1, Math.max(p[0], q[0]) + 0.1, Math.min(p[1], q[1]) - 0.1, Math.max(p[1], q[1]) + 0.1];
      box(...e, Math.min(ground(...p), ground(...q)) - 0.5, y, C.wall); wall(...e, -1, y);
    }
  };
  lowWall([u1 + 0.4, -51.9], [HOUSE[0] - 0.2, -51.9], 0.45);
  lowWall([231.8, -58], [231.8, -31.4], 0.2);
  for (const u of [228.7, 231.8]) {
    const pts = Array.from({ length: 11 }, (_, i) => { const v = -58 + 26.6 * i / 10; return [u, ground(u, v) + (u > 230 ? 0.2 : 0), v]; });
    rail(pts, C.rail, u > 230 ? 0.75 : 0.95);
    for (let i = 0; i < 10; i++) wall(u - 0.05, u + 0.05, pts[i][2], pts[i + 1][2], -1, Math.max(pts[i][1], pts[i + 1][1]) + 0.9);
  }

  // 4. The small house: white walls, blue doors and roof edge, a red hipped roof with ribs.
  const [a0, a1, b0, b1] = HOUSE, um = (a0 + a1) / 2, vm = (b0 + b1) / 2;
  box(a0, a1, b0, b1, -0.4, 2.7, C.white); wall(a0, a1, b0, b1, -1, 3.2);
  for (const u of [um - 1.1, um + 0.2]) box(u, u + 0.95, b1, b1 + 0.03, 0.05, 2.1, C.door);
  box(a0 - 0.03, a0, vm - 0.8, vm + 0.8, 1, 2.1, C.door);
  box(a0 - 0.7, a1 + 0.7, b0 - 0.7, b1 + 0.7, 2.7, 2.92, C.edge);
  const e = 0.55, eave = 2.92, peak = 4.3, ring = [[a0 - e, b0 - e], [a1 + e, b0 - e], [a1 + e, b1 + e], [a0 - e, b1 + e]];
  ring.forEach(([u, v], i) => {
    const [s, t] = ring[(i + 1) % 4], tip = [um - O[0], peak, vm - O[1]];
    k.add([[[u - O[0], eave, v - O[1]], [s - O[0], eave, t - O[1]], tip]], C.roof, [(u + s) / 2 - um, 1, (v + t) / 2 - vm]);
    tube([u, eave + 0.03, v], [um, peak + 0.03, vm], 0.05, C.rib);
    for (const f of [0.25, 0.5, 0.75]) { const m = [u + (s - u) * f, v + (t - v) * f], g = 1 - Math.abs(2 * f - 1); tube([...[m[0]], eave + 0.02, m[1]], [m[0] + (um - m[0]) * g * 0.96, eave + (peak - eave) * g * 0.96 + 0.02, m[1] + (vm - m[1]) * g * 0.96], 0.03, C.rib); }
  });

  // 5. The curb of the raised garden, tables with benches, bicycle hoops, bins and globe lamps.
  const [c0, c1, d0, d1] = GARDEN;
  for (const [p, q] of [[[c0, d0], [c1, d0]], [[c1, d0], [c1, d1]], [[c1, d1], [c0, d1]], [[c0, d1], [c0, d0]]]) lowWall(p, q, 0.22);
  for (const [u, v] of TABLES) {
    const y = ground(u, v);
    box(u - 0.95, u + 0.95, v - 0.38, v + 0.38, y + 0.7, y + 0.76, C.wood);
    for (const s of [-1, 1]) box(u - 0.95, u + 0.95, v + s * 0.72 - 0.15, v + s * 0.72 + 0.15, y + 0.41, y + 0.46, C.wood);
    for (const s of [-0.65, 0.65]) { box(u + s - 0.03, u + s + 0.03, v - 0.85, v + 0.85, y + 0.33, y + 0.4, C.metal); for (const t of [-0.3, 0.3]) box(u + s - 0.03, u + s + 0.03, v + t - 0.03, v + t + 0.03, y, y + 0.7, C.metal); }
    wall(u - 0.95, u + 0.95, v - 0.38, v + 0.38, -1, y + 0.76);
  }
  for (let i = 0; i < 6; i++) { const u = 240.6 + i * 0.8; put(new THREE.TorusGeometry(0.38, 0.025, 6, 10, Math.PI).rotateY(Math.PI / 2), u, -38.6, 0.42, C.metal); for (const t of [-0.38, 0.38]) tube([u, -0.05, -38.6 + t], [u, 0.42, -38.6 + t], 0.025, C.metal); }
  wall(240.5, 244.7, -39, -38.2, -1, 0.8);
  for (const [u, v] of [[249.4, -50.2], [262, -46.4]]) stoneBin(k, THREE, u - O[0], v - O[1]);
  for (const [u, v] of LAMPS) k.lamp(u - O[0], v - O[1], 4.2);
  return k.finish();
}

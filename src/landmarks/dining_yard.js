// landmarks/dining_yard.js: the ground around the Dining Commons and Joe West Hall. The end of 8th Street with its stalls, bollards
// and tree strip, the service yard on the north side with its gate and containers, the things stored under the dining floor, the
// dry strip along San Salvador Street, the lane with the outside stair, and the east side of Joe West Hall: walls and rails along
// the walk, the gravel below, the ramp to the lower door, low windows with awnings and the balconies between the piers.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east. Heights are the world's.
// Photos seen: fifteen street level pictures of 2024 and 2026.
// Measured (2020 LiDAR): the level of the yard, the wall lines, the trees. The curbs come from street_edges.js.
// Inferred: the exact spots and number of containers, pallets, cars and posts, and the brick room under the floor.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { buildParkedCars } from './garage_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { shrink } from './san_carlos_walk.js';

const O = [150, 230], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  asphalt: '#6d7072', floor: '#a29e96', concrete: '#bdb8ad', cap: '#cfcabf', dry: '#b7a06f', dirt: '#a98f6d', gravel: '#a7a59e', joint: '#97938a', white: '#eceae4', yellow: '#dcb540', green: '#4b8a57', cream: '#dbd2b0', rib: '#c6bc97', iron: '#2b3035', steel: '#aeb3b5',
  brick: '#8f4a3b', timber: '#b08c5e', ply: '#cdb888', dark: '#33373b', pallet: '#a98a5f', wrap: '#a9b4c4', blue: '#2f5fae', bin: '#2f6b47', red: '#b8473a', orange: '#d9692b', glass: '#2f3c48', band: '#e3cd84', wall: '#ecd8ca', rail: '#e6e0d4', shrub: ['#4c7a38', '#5f8f42', '#416d2e'], grass: ['#a8763f', '#b98a4c', '#96683a'], stone: ['#b9b2a5', '#98938a', '#cfc8ba'],
};
const NORTH = [117.3, 199.4, 188.1, 203], UNDER = [118.2, 162.2, 203, 257.4], LANE = [162.2, 178.6, 203, 261.4], DRY = [118.2, 162, 257.6, 265.6];
const STAIR = { u0: 160, u1: 162.2, v0: 238.8, v1: 246.2, top: 3.8, n: 25 }, CORE = [134, 148, 213, 245];
const SYCAMORE = '#7f9444', REDWOOD = '#41603a';
const FELLED = [[193.8, 198.7], [171.1, 202.6]]; // old trees on open ground: a spot of lawn under the floor keeps the random order of trees.js

export const place = {
  name: 'Dining Commons yard',
  paving: [
    ...[[C.asphalt, NORTH], [C.floor, UNDER], [C.floor, LANE], [C.dry, DRY]].map(([color, r]) => ({ color, ring: out(shrink(rect(...r))) })),
    ...FELLED.map(([u, v]) => ({ color: palette.grass, ring: out(rect(u - 1, u + 1, v - 1, v + 1)) })),
  ],
  clear: [out(rect(113, 172, 188.3, 266)), out(rect(172, 202.4, 187.6, 203)), out(rect(171, 172.4, 203, 266))],
  trees: [[115, 263.4, 0, 14.6, 4.4, SYCAMORE], [115, 243, 0, 11.4, 3.9, '#6f9140'], [115.1, 253, 0, 8.4, 2.5, SYCAMORE], [120.6, 201.6, 0, 5, 1.8, '#5c7a45'],
    [171.6, 200.2, 1, 21, 2.9, '#43603c'], [198.6, 194, 1, 19.5, 4.4, REDWOOD], [170.4, 264.4, 2, 9.6]].map(([u, v, ...t]) => [...world(u, v), ...t]),
};

export default function diningYard(ctx) {
  const { THREE, heightAt, material } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 83), { rnd, pick } = g, { kit, y0 } = k;
  const P = (u, v) => [u - O[0], v - O[1]], R = r => [r[0] - O[0], r[1] - O[0], r[2] - O[1], r[3] - O[1]], at = (u, v) => heightAt(...world(u, v));
  const line = (a, b, ...more) => k.line(P(...a), P(...b), ...more), quad = (ring, ...more) => g.sheet(ring.map(p => P(...p)), ...more), sheet = (r, ...more) => quad(rect(...r), ...more);
  const box = (u0, u1, v0, v1, a, b, color) => k.box(...P((u0 + u1) / 2, (v0 + v1) / 2), u1 - u0, v1 - v0, a - y0, b - y0, color); // a and b are world heights
  const solid = (r, a, b, color) => { box(...r, a, b, color); kit.wall(...R(r), a - y0, b - y0); };
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y - y0, v - O[1]), color);
  // A fence straight along u or v from t0 to t1 at `c`: posts, two rails, thin bars every `gap` metres; foot(t) is the height it stands on.
  const fence = (along, c, t0, t1, foot, h, color, gap = 0.3, part = 3) => {
    const n = Math.max(1, Math.round((t1 - t0) / part)), b = (p, q, w, y, z) => (along === 'u' ? box(p, q, c - w, c + w, y, z, color) : box(c - w, c + w, p, q, y, z, color));
    for (let i = 0; i < n; i++) {
      const p = t0 + (t1 - t0) * i / n, q = t0 + (t1 - t0) * (i + 1) / n, y = foot((p + q) / 2);
      b(p - 0.04, p + 0.04, 0.045, y - 0.2, y + h + 0.03); b(p, q, 0.028, y + h - 0.07, y + h); b(p, q, 0.022, y + 0.1, y + 0.15);
      for (let t = p + gap; t < q - 0.05; t += gap) b(t - 0.012, t + 0.012, 0.012, y + 0.1, y + h - 0.05);
      kit.wall(...R(along === 'u' ? [p, q, c - 0.08, c + 0.08] : [c - 0.08, c + 0.08, p, q]), y - y0 - 0.6, y - y0 + h);
    }
    b(t1 - 0.04, t1 + 0.04, 0.045, foot(t1) - 0.2, foot(t1) + h + 0.03);
  };
  const crate = (r, h, color, rib) => { // a shipping container or a skip with ribbed sides
    const y = at((r[0] + r[1]) / 2, (r[2] + r[3]) / 2) + 0.05; solid(r, y - 0.5, y + h, color);
    for (let u = r[0] + 0.25; u < r[1]; u += 0.6) for (const v of [r[2] - 0.025, r[3]]) box(u, u + 0.14, v, v + 0.025, y + 0.1, y + h - 0.1, rib);
    for (let v = r[2] + 0.25; v < r[3]; v += 0.6) for (const u of [r[0] - 0.025, r[1]]) box(u, u + 0.025, v, v + 0.14, y + 0.1, y + h - 0.1, rib);
  };
  const stack = (u, v, w, d, h, color) => { const y = at(u, v) + 0.06; solid([u - w / 2, u + w / 2, v - d / 2, v + d / 2], y, y + h, color); for (let q = 0.12; q < h; q += 0.3) box(u - w / 2 - 0.02, u + w / 2 + 0.02, v - d / 2 - 0.02, v + d / 2 + 0.02, y + q, y + q + 0.04, C.dark); };

  // 1. Floors.
  sheet(NORTH, C.asphalt, 0.075, 2.7); sheet(UNDER, C.floor, 0.075, 2.9); sheet(LANE, C.floor, 0.075, 2.6); sheet(DRY, C.dry, 0.075, 1.8);
  for (let u = 126; u < 162; u += 6) line([u, 203.2], [u, 257], 0.05, C.joint, 0.09);

  // 2. 8th Street: stalls on the west side, marks for parked cars on the east side, painted curbs, the strip of earth with the trees.
  const west = v => 99.75 - (v - 204) * 0.0275, ROAD = 0.05;
  for (let v = 207; v < 257; v += 2.75) line([west(v) + 0.1, v], [west(v) + 5.1, v], 0.1, C.white, ROAD);
  for (const v of [205.5, 211.5, 217.5]) { line([111.9, v], [112.9, v], 0.1, C.white, ROAD); line([111.9, v - 0.6], [111.9, v + 0.6], 0.1, C.white, ROAD); }
  for (const v of [241.5, 248, 254.5]) { line([111.2, v], [112.2, v], 0.1, C.white, ROAD); line([111.2, v - 0.6], [111.2, v + 0.6], 0.1, C.white, ROAD); }
  for (const [a, b] of [[[114.7, 204], [114.9, 210]], [[114.9, 210], [114.4, 216]], [[114.25, 239.5], [113.9, 252]], [[113.9, 252], [113.65, 262]]]) line(a, b, 0.18, C.yellow, 0.165);
  line([west(238) - 0.1, 238], [west(263) - 0.1, 263], 0.18, C.green, 0.165);
  for (const [a, b] of [[239.6, 246.6], [249.6, 265]]) quad([[114.25 - (a - 240) * 0.025, a], [115.9, a], [115.9, b], [114.25 - (b - 240) * 0.025, b]], C.dirt, 0.172, 1.6);
  const S = { S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'] };
  [...'STOP'].forEach((ch, i) => S[ch].forEach((row, j) => [...row].forEach((on, c) => { // read on the way to the south, so the right hand is at -u
    if (on === '1') { const u = 107.6 - i * 0.75 - c * 0.19, v = 257 - j * 0.42; k.add(k.quad(...rect(u - 0.19, u, v - 0.42, v).map(([p, q]) => [p - O[0], at(p, q) - y0 + ROAD, q - O[1]])), C.white, [0, 1, 0]); }
  })));
  line([104.6, 260.2], [111.6, 260.2], 0.35, C.white, ROAD);
  const spots = [[210.6, '#2a2d31'], [216.2, '#8d9398'], [221.6, '#5a2f33'], [230, '#dfe1e0'], [238, '#2f4a6b'], [246.4, '#3a3f46']].map(([v, colorHex], i) => ({ u: west(v) + 2.75, v, yaw: i % 3 ? -Math.PI / 2 : Math.PI / 2, kind: i % 2 ? 'suv' : 'sedan', colorHex }));
  spots.push({ u: 113, v: 208.4, yaw: 0, kind: 'suv', colorHex: '#b9bdc0' }, { u: 112.4, v: 257.4, yaw: 0, kind: 'sedan', colorHex: '#3f5a4a' });
  for (const s of spots) { const [a, b] = Math.abs(s.yaw) > 1 ? [2.25, 0.93] : [0.93, 2.25]; s.y = at(s.u, s.v) + 0.03; kit.wall(...R([s.u - a, s.u + a, s.v - b, s.v + b]), s.y - y0 - 0.5, s.y - y0 + 1.5); }
  // The north end: five steel posts and a hatched field, the bed with stones and brown grass in its red curb.
  for (const u of [102.6, 105, 107.4, 109.8, 112.2]) g.post(...P(u, 188.8), 0.11, 1, C.steel);
  for (let u = 102.6; u < 111; u += 1.3) line([u, 190.2], [u + 1.6, 192.8], 0.1, C.white, 0.095);
  for (const v of [190.1, 192.9]) line([102.4, v], [112.6, v], 0.1, C.white, 0.095);
  { const r = [96.8, 101.2, 188.2, 191.4], y = at(99, 189.8); for (const [a, b, c, d] of [[r[0], r[1], r[2], r[2] + 0.2], [r[0], r[1], r[3] - 0.2, r[3]], [r[0], r[0] + 0.2, r[2], r[3]], [r[1] - 0.2, r[1], r[2], r[3]]]) box(a, b, c, d, y - 0.4, y + 0.26, C.red);
    kit.wall(...R(r), y - y0 - 1, y - y0 + 0.62); sheet([r[0] + 0.2, r[1] - 0.2, r[2] + 0.2, r[3] - 0.2], C.dirt, 0.16);
    for (let i = 0; i < 40; i++) put(new THREE.IcosahedronGeometry(0.09 + rnd() * 0.08, 0), r[0] + 0.4 + rnd() * 3.6, r[2] + 0.4 + rnd() * 2.4, y + 0.2, pick(C.stone));
    for (let i = 0; i < 9; i++) g.tuft(...P(r[0] + 0.7 + rnd() * 3, r[2] + 0.7 + rnd() * 1.8), 0.55, 0.65, C.grass, 14, 0.12); }

  // 3. The utility cart on the sidewalk, bushes and a dark screen under the edge of the building.
  { const u = 115.4, v = 248.1, y = at(u, v) + 0.17; box(u - 0.65, u + 0.65, v - 1.4, v + 1.5, y + 0.3, y + 0.6, C.orange); box(u - 0.65, u + 0.65, v - 1.4, v + 0.4, y + 0.6, y + 1.35, C.orange); box(u - 0.62, u + 0.62, v + 0.45, v + 1.3, y + 0.6, y + 1.65, C.glass); box(u - 0.66, u + 0.66, v + 0.4, v + 1.35, y + 1.65, y + 1.75, C.orange);
    for (let i = 0; i < 5; i++) put(new THREE.IcosahedronGeometry(0.32, 0), u - 0.3 + (i % 2) * 0.6, v - 1.1 + i * 0.3, y + 1.42, C.white);
    for (const s of [-0.62, 0.62]) for (const t of [-0.95, 1]) put(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 8).rotateZ(Math.PI / 2), u + s, v + t, y + 0.24, C.dark); kit.wall(...R([u - 0.7, u + 0.7, v - 1.45, v + 1.5]), y - y0 - 0.6, y - y0 + 1.7); }
  solid([120.9, 121, 204.8, 221.6], -0.4, 3.05, C.dark);
  for (const v of [206, 209.4, 212.6, 217.4, 220]) g.dome(...P(119.6, v), 0.85, 0.95 + rnd() * 0.3, pick(C.shrub));
  // Under the floor: a brick room, cages of timber and wire, plywood, pallets.
  solid(CORE, -1.6, 3.09, C.brick);
  for (const [a, b] of [[218, 220.6], [228, 231], [238, 239.4]]) { box(CORE[0] - 0.05, CORE[0], a, b, at(133, a) + 0.05, 2.5, C.dark); box(CORE[1], CORE[1] + 0.05, a, b, at(149, a) + 0.05, 2.2, C.ply); }
  for (const [a, b] of [[136, 139], [142.4, 143.6]]) for (const v of [CORE[2] - 0.05, CORE[3]]) box(a, b, v, v + 0.05, at(a, v) + 0.05, 2.3, C.dark);
  const cage = (along, c, t0, t1, boards) => {
    const n = Math.round((t1 - t0) / 2.4), b = (p, q, w, y, z, color) => (along === 'u' ? box(p, q, c - w, c + w, y, z, color) : box(c - w, c + w, p, q, y, z, color)), y = t => (along === 'u' ? at(t, c) : at(c, t)) + 0.05;
    for (let i = 0; i < n; i++) {
      const p = t0 + (t1 - t0) * i / n, q = t0 + (t1 - t0) * (i + 1) / n, f = Math.min(y(p), y(q));
      b(p - 0.05, p + 0.05, 0.05, y(p) - 0.2, 3.08, C.timber);
      if (boards.includes(i)) b(p + 0.05, q - 0.05, 0.03, f, 2.5, C.ply); else for (let t = p + 0.4; t < q - 0.1; t += 0.4) b(t - 0.01, t + 0.01, 0.01, f, 2.6, C.steel);
      for (const h of [1.25, 2.6]) b(p, q, 0.035, h - 0.04, h + 0.04, C.timber);
      kit.wall(...R(along === 'u' ? [p, q, c - 0.1, c + 0.1] : [c - 0.1, c + 0.1, p, q]), -3, 3);
    }
  };
  cage('v', 125.4, 236, 252.8, [1]); cage('u', 252.8, 125.4, 156.6, [3, 8, 11]); cage('v', 156.6, 243.4, 252.8, [2]);
  for (let i = 0; i < 9; i++) stack(128 + (i % 3) * 2, 239 + Math.floor(i / 3) * 4.4, 1.2, 1, 0.5 + rnd() * 0.8, i % 2 ? C.pallet : C.timber);
  for (let i = 0; i < 12; i++) stack(136.6 + (i % 6) * 1.9, 204.8 + Math.floor(i / 6) * 2.3, 1.25, 1.1, 0.5 + rnd() * 1.1, pick([C.wrap, C.pallet, C.wrap, '#c9cdd2']));
  for (const u of [139.4, 151.6]) put(new THREE.BoxGeometry(1.2, 1.5, 0.12).rotateX(-0.25), u, 203.2, at(u, 203.2) + 0.8, C.pallet);

  // 4. The service yard: an iron fence with its gate slid open, containers, skips and a pallet truck.
  const flat = () => at(118.6, 192) + 0.05;
  fence('v', 118.6, 188.4, 190.2, flat, 2.3, C.iron, 0.2); fence('v', 118.6, 194.6, 200.6, flat, 2.3, C.iron, 0.2); fence('v', 118.9, 194.8, 199.4, flat, 2.1, C.iron, 0.2, 4.6);
  for (const r of [[143.6, 149.7, 195.4, 197.9], [137.2, 143.3, 195.6, 198.1], [132.4, 136.4, 195.8, 198.2], [127.8, 131.9, 196, 198.4]]) crate(r, 2.55, C.cream, C.rib);
  for (const [r, h, color, rib] of [[[163.6, 165.6, 201, 203.4], 1.5, C.bin, '#26573b'], [[166.2, 168.2, 201.4, 203.6], 1.5, C.bin, '#26573b'], [[155.4, 157.6, 200.8, 202.4], 1.3, C.blue, '#264d90'], [[173.6, 175.8, 200.4, 202.2], 1.3, C.blue, '#264d90'], [[177.6, 179.8, 201.4, 203], 1.3, C.bin, '#26573b'], [[181, 185.8, 200.6, 203], 2.3, C.white, '#cfccc3']]) crate(r, h, color, rib);
  { const u = 152, v = 195.6, y = at(u, v) + 0.08; for (const s of [-0.25, 0.25]) box(u - 1.3, u + 0.2, v + s - 0.08, v + s + 0.08, y, y + 0.14, C.red); box(u + 0.2, u + 0.8, v - 0.36, v + 0.36, y, y + 0.7, C.red); box(u + 0.25, u + 0.75, v - 0.3, v + 0.3, y + 0.7, y + 0.95, C.dark); box(u + 0.75, u + 0.82, v - 0.04, v + 0.04, y + 0.6, y + 1.35, C.dark); kit.wall(...R([u - 1.3, u + 0.85, v - 0.38, v + 0.38]), y - y0 - 0.5, y - y0 + 1); }
  for (const [u, v] of [[131, 189.4], [146, 189.4], [161, 189.4]]) { const y = at(u, v); box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y - 0.3, 7.4, C.iron); box(u - 0.15, u + 0.15, v - 0.5, v + 0.3, 7.3, 7.46, C.iron); kit.wall(...R([u - 0.1, u + 0.1, v - 0.1, v + 0.1]), -3, 7); }

  // 5. The strip along San Salvador Street: a container, blue water pipes, posts of an old bench, rubble.
  crate([119.8, 125.9, 259.4, 261.9], 2.4, '#e6e3d4', '#cfcbb8');
  { const v = 260.2, y = at(129.6, v); for (const u of [128.8, 130.4]) box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y - 0.3, y + 0.75, C.blue); box(128.7, 130.5, v - 0.11, v + 0.11, y + 0.5, y + 0.72, C.blue); for (const u of [129.3, 129.9]) put(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 8), u, v, y + 0.95, C.blue); kit.wall(...R([128.7, 130.5, v - 0.15, v + 0.15]), -3, y - y0 + 0.9); }
  for (const [u, v] of [[137.4, 260], [139, 261.4], [141.2, 260], [142.8, 261.4], [144.8, 260.2]]) { const y = at(u, v); box(u - 0.05, u + 0.05, v - 0.05, v + 0.05, y - 0.2, y + 0.75, C.pallet); }
  { const y = at(140, 260.7); box(138.6, 141, 260.4, 261, y + 0.62, y + 0.68, C.pallet); }
  for (let i = 0; i < 9; i++) put(new THREE.IcosahedronGeometry(0.16 + rnd() * 0.18, 0), 149 + rnd() * 6, 259.4 + rnd() * 2, at(151, 260) + 0.1, pick(C.stone));
  for (let i = 0; i < 18; i++) g.tuft(...P(119 + rnd() * 42, 262.4 + rnd() * 2.8), 0.3, 0.26, ['#c2aa68', '#a59a55', '#b8a873'], 7);

  // 6. The lane: the outside stair of the gallery with its rails, a red gate, birds of paradise beside Joe West Hall.
  { const { u0, u1, v0, v1, top, n } = STAIR, foot = at(161, v1 + 0.4) + 0.07, run = (v1 - v0) / n, rise = (top - foot) / n, h = v => top - (v - v0) / run * rise;
    for (let i = 0; i < n; i++) box(u0, u1, v0 + i * run, v0 + (i + 1) * run + 0.02, top - (i + 1) * rise - 0.32, top - (i + 0.5) * rise, C.cap);
    kit.ramp(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], top - y0, foot - y0, 'v', { rise, deep: 0.5 });
    for (const u of [u0, u1]) for (let i = 0; i < 6; i++) {
      const a = v0 + (v1 - v0) * i / 6, b = v0 + (v1 - v0) * (i + 1) / 6, L = Math.hypot(b - a, h(b) - h(a)), tilt = Math.atan2(h(a) - h(b), b - a);
      for (const [q, w, s] of [[1.02, 0.07, 0.035], [-0.1, 0.5, 0.06]]) put(new THREE.BoxGeometry(s * 2, w, L).rotateX(tilt), u, (a + b) / 2, (h(a) + h(b)) / 2 + q, q > 0 ? C.rail : C.cap);
      for (let t = 0; t < 4; t++) { const v = a + (b - a) * t / 4; box(u - 0.015, u + 0.015, v - 0.015, v + 0.015, h(v), h(v) + 1.02, C.rail); }
      kit.wall(...R([u - 0.06, u + 0.06, a, b]), h(b) - y0 - 0.4, h(a) - y0 + 1);
    } }
  for (let i = 0; i < 3; i++) { const a = 163 + i * 2.1, y = at(a + 1, 248); solid([a, a + 2.02, 247.9, 247.98], y - 0.3, y + 1.95, C.red); box(a - 0.05, a + 0.05, 247.85, 248.03, y - 0.3, y + 2.05, C.iron); }
  for (let i = 0; i < 26; i++) g.tuft(...P(173 + rnd() * 11, 261.6 + rnd() * 2.6), 0.9, 1.15, ['#4b7f3a', '#5f9444', '#3f6b31', '#d98a35'], 14);

  // 7. Joe West Hall, east side: a wall holds the walk above the gravel. Black fence, then a pale rail on both sides of the entrance.
  const EDGE = 202.2, walk = v => at(203.6, v) + 0.1;
  quad([[192.5, 203.4], [EDGE, 203.4], [EDGE, 224.8], [192.5, 224.8]], C.gravel, 0.082, 1.4); sheet([192.6, 198, 231.2, 259], C.gravel, 0.082, 1.4);
  quad([[200.6, 264], [202.1, 264], [199.6, 238.6], [198.1, 238.6]], C.cap, 0.09, 1.2);
  for (const [a, b] of [[187.7, 225], [231, 261.6]]) { const n = Math.round((b - a) / 2.4); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; solid([EDGE - 0.12, EDGE + 0.12, p, q], -1.5, walk((p + q) / 2) + 0.08, C.concrete); } }
  fence('v', EDGE, 187.9, 210, walk, 1.15, C.iron, 0.22, 2.4);
  for (const v of [187.9, 195.4, 202.8, 210.1]) solid([EDGE - 0.17, EDGE + 0.17, v - 0.17, v + 0.17], walk(v) - 0.5, walk(v) + 1.35, C.concrete);
  const pale = (t0, t1) => { // two broad boards on square posts
    const n = Math.round((t1 - t0) / 1.9);
    for (let i = 0; i < n; i++) { const p = t0 + (t1 - t0) * i / n, q = t0 + (t1 - t0) * (i + 1) / n, y = walk((p + q) / 2); box(EDGE - 0.07, EDGE + 0.07, p - 0.07, p + 0.07, y - 0.3, y + 1.08, C.rail); for (const [a, b] of [[0.42, 0.56], [0.94, 1.1]]) box(EDGE - 0.05, EDGE + 0.05, p, q, y + a, y + b, C.rail); kit.wall(...R([EDGE - 0.08, EDGE + 0.08, p, q]), y - y0 - 0.6, y - y0 + 1.1); }
    box(EDGE - 0.07, EDGE + 0.07, t1 - 0.07, t1 + 0.07, walk(t1) - 0.3, walk(t1) + 1.08, C.rail);
  };
  pale(210.3, 224.9); pale(231.1, 261.6);
  fence('v', 198, 238.6, 243.4, v => at(198, v) + 0.1, 0.95, C.rail, 0.25, 2.4);
  // Low windows under slanted awnings; the yellow edge, the rail and the glass of the balconies between the piers.
  for (const [u, v] of [[197, 205.7], [197.6, 210], [197.6, 247.9], [197, 252.3], [195.3, 256.8]]) {
    box(u, u + 0.04, v - 1.1, v + 1.1, 0.1, 1.5, C.glass); for (const s of [-1.12, 0, 1.12]) box(u, u + 0.08, v + s - 0.04, v + s + 0.04, 0.1, 1.5, C.rail);
    const a = [[u, 1.95, v - 1.4], [u, 1.95, v + 1.4], [u + 0.8, 1.62, v + 1.4], [u + 0.8, 1.62, v - 1.4]].map(([p, y, q]) => [p - O[0], y - y0, q - O[1]]); for (const s of [1, -1]) k.add(k.quad(...a), C.cap, [0, s, 0]); box(u + 0.76, u + 0.82, v - 1.4, v + 1.4, 1.54, 1.64, C.cap);
  }
  for (const [a, b] of [[212.25, 215.6], [217.2, 219.2], [238.8, 241.2], [242.8, 245.75]]) {
    box(192.4, 195.3, a, b, 3.05, 3.8, C.band); box(195.3, 195.42, a, b, 2.95, 3.95, C.band);
    for (const y of [4.35, 4.85]) box(195.3, 195.36, a, b, y, y + 0.06, C.white); for (let v = a + 0.15; v < b; v += 0.3) box(195.32, 195.34, v, v + 0.025, 3.95, 4.85, C.white);
    box(192.42, 192.48, a, b, 3.85, 6.9, C.glass); box(192.42, 192.48, a + 0.3, b - 0.3, 0.2, 2.3, C.glass); box(192.42, 192.52, a, b, 5.9, 6, C.white);
  }
  stoneBin(k, THREE, ...P(201.6, 231.8)); stoneBin(k, THREE, ...P(204.6, 187.2));
  for (const [u, v] of [[200.6, 216], [200.8, 219.4], [200.6, 222.6], [199.4, 214.4], [200.2, 234]]) g.dome(...P(u, v), 0.75, 0.9 + rnd() * 0.4, pick(C.shrub), 0.08);
  { const u = 202.5, v = 265.2, y = at(u, v) + 0.05; box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, y - 0.2, y + 2.6, C.steel); box(u - 0.23, u + 0.23, v + 0.03, v + 0.06, y + 1.95, y + 2.55, C.blue); box(u - 0.2, u + 0.2, v + 0.03, v + 0.06, y + 1.7, y + 1.9, C.blue); kit.wall(...R([u - 0.05, u + 0.05, v - 0.05, v + 0.05]), y - y0 - 0.5, y - y0 + 2); }

  const group = k.finish();
  group.add(buildParkedCars({ THREE, material, spots, toWorld: (u, y, v, yaw) => [u - O[0], y - y0, v - O[1], yaw] }));
  return group;
}

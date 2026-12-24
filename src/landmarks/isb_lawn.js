// landmarks/isb_lawn.js: the big lawn between MacQuarrie Hall and the Interdisciplinary Science Building, with the rain garden at
// its corner on Paseo de San Carlos and the terrace of crushed stone along the building.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: six street level pictures of 2024. The building is newer than the 2020 LiDAR, so its trees are not measured.
// Inferred: the exact edges of the beds, the number of plants, the distance between benches.
// No bench, lamp or bike hoop stands within 25 m of the north tunnel mouth of Duncan Hall: that was asked for (todo.md).
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { shrink } from './san_carlos_walk.js';

const O = [-205, 125], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  floor: '#bdbab1', joint: '#96938b', stone: '#cdb58e', edge: '#8b6f52', curb: '#c9c4b8', soil: '#8a6a50', bed: '#8a7355', iron: '#2b2f33', wood: '#8f5a2e', box: '#d8d2c4', lid: '#7f7c74', glow: '#fff2ca',
  reed: ['#7f9a4a', '#a5a95a', '#c2b16a', '#6f8a42'], straw: ['#c9b27a', '#b89a62', '#d6c490'], herb: ['#6d8c45', '#7f9a50', '#5d7c3c'], rust: ['#96704c', '#a5824f'], blue: ['#8fa79c', '#7d978c', '#a4b8a8'], shrub: ['#8a9a55', '#9aa560', '#77894a'],
};
const LAWN = [[-215.4, 99.2], [-164.6, 99.2], [-164.6, 150.6], [-168.4, 152], [-168.4, 158.4], [-172, 161.2], [-222, 161.2], [-222, 121.4], [-215.4, 121.4]];
const FLOORS = [[[-233.6, 98.5], [-225.6, 98.5], [-225.6, 110.4], [-233.6, 110.4]], rect(-230, -224, 157, 161.4), rect(-230, -158.4, 161.4, 168.2), [[-172, 161.4], [-168, 158.6], [-158.4, 158.6], [-158.4, 161.4]]];
const STONE = rect(-229.8, -224, 110.4, 157);
const RAIN = [[-225.4, 99.8], [-215.8, 99.8], [-215.8, 121.4], [-222.6, 121.4], [-225.4, 116]];
const EDGE = rect(-224, -222, 121.4, 157), FOOT = [[-233, 110.4], [-229.8, 110.4], [-229.8, 157], [-233.8, 157]];
const SIDE_BENCHES = [[-224.8, 118.4, -1], [-224.8, 120.6, -1], [-224.8, 132.4, -1], [-224.8, 134.6, -1], [-229.2, 121.4, 1], [-229.2, 133.6, 1]];

const LID = rect(-205.6, -203.8, 99.6, 101.4); // two covers in the lawn; a tree spot of the map lies under them and must stay closed
export const place = {
  name: 'ISB terrace',
  paving: [[palette.grass, LAWN], ...FLOORS.map(ring => [C.floor, ring]), [C.stone, STONE], [C.soil, RAIN], [C.bed, EDGE], [C.bed, FOOT], [C.floor, LID]].map(([color, ring]) => ({ color, ring: out(shrink(ring)) })),
  clear: [out(rect(-226, -164, 99, 161))],
  gone: [[-134.5, 193.5, -100.7, 251.2]],
  trees: [
    [-223.2, 101.4, 0, 7.4, 2.3, '#c98a35'], ...[[-223.1, 124.6], [-223.1, 138.6], [-223, 149]].map(([u, v], i) => [u, v, 0, 4.4 + i * 0.3, 1.2, '#7fa04a']),
    ...[113.6, 119.4, 126.4, 133, 139.8, 146.6, 153].map((v, i) => [-231.6, v, 0, 4.3 + (i % 3) * 0.3, 1.15, '#6f9a45']),
  ].map(([u, v, ...t]) => [...world(u, v), ...t]),
  seats: [
    [-132.39, 216.99, 1.78, 1.354, 2.109, 1.55], [-131.27, 218.88, 1.79, 1.356, 2.109, 1.55], [-125.21, 229.01, 1.827, 1.394, 2.109, 1.55], [-124.09, 230.9, 1.846, 1.411, 2.109, 1.55],
    [-134.4, 221.69, 1.666, 1.25, -1.032, 1.55], [-128.14, 232.16, 1.665, 1.262, -1.032, 1.55],
  ],
};

export default function isbLawn(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 149), { rnd, pick } = g, { kit } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);
  const wall = (u0, u1, v0, v1, top) => kit.wall(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], -3, top);
  const quad = (ring, ...more) => g.sheet(ring.map(P), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);
  const dome = (u, v, ...more) => g.dome(u - O[0], v - O[1], ...more), tuft = (u, v, ...more) => g.tuft(u - O[0], v - O[1], ...more);

  // 1. Floors: concrete with joints, crushed stone between wooden edges, the curb between the rain garden and the lawn.
  for (const ring of FLOORS) quad(ring, C.floor, 0.082, 2.6);
  for (let u = -226; u < -159; u += 4) line([u, 161.6], [u, 168], 0.035, C.joint, 0.098);
  line([-229.8, 164.8], [-158.6, 164.8], 0.035, C.joint, 0.113);
  for (const v of [101.4, 104.4, 107.4]) line([-232.6, v], [-225.8, v], 0.035, C.joint, 0.098);
  line([-229.4, 98.7], [-229.4, 110.2], 0.035, C.joint, 0.113);
  quad(STONE, C.stone, 0.082, 2.6);
  for (const u of [-229.8, -224]) line([u, 110.4], [u, 157], 0.09, C.edge, 0.112);
  for (let v = 99.8; v < 121; v += 2.7) { const y = ground(-215.6, v + 1.35); box(-215.8, -215.5, v, v + 2.7, y - 0.4, y + 0.2, C.curb); }
  for (const [u, v] of [[-228.4, 100.4], [-196, 163.4], [-176, 166]]) put(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 14), u, v, ground(u, v) + 0.115, C.lid);

  for (const u of [-205.2, -204.2]) { quad(rect(u - 0.3, u + 0.3, 100.1, 100.9), C.lid, 0.1, 2); }

  // 2. The rain garden: reeds in the middle, straw coloured grass at the curb, low rust red cover at the corners.
  k.lay(RAIN.map(P), C.soil, 0.1); quad(EDGE, C.bed, 0.09, 2.2); quad(FOOT, C.bed, 0.09, 2.2);
  for (let v = 101; v < 119.8; v += 1.15) for (let u = -224.4; u < -216.4; u += 1.2) {
    const p = u + (rnd() - 0.5) * 0.6, q = v + (rnd() - 0.5) * 0.6; if (p < -225 + Math.max(0, q - 114) * 0.5) continue;
    if (p > -218.2) tuft(p, q, 0.75, 1 + rnd() * 0.3, C.straw, 14, 0.08);
    else if (rnd() < 0.22) dome(p, q, 0.6 + rnd() * 0.2, 0.45 + rnd() * 0.2, pick([...C.rust, C.herb[0]]), 0.08);
    else if (q > 113 && rnd() < 0.45) dome(p, q, 0.95 + rnd() * 0.3, 1.5 + rnd() * 0.6, pick(C.shrub), 0.08);
    else tuft(p, q, 0.6, 1.7 + rnd() * 0.5, C.reed, 18, 0.08);
  }
  wall(-224.6, -216, 101.6, 120, 2); wall(-222.4, -216, 120, 121.2, 1.4);

  // 3. The beds along the terrace: herbs at the lawn, blue-grey grasses at the building (the young trees stand in `place`).
  for (let v = 122.2; v < 156.6; v += 1.15) if (Math.min(Math.abs(v - 124.6), Math.abs(v - 138.6), Math.abs(v - 149)) > 0.7) { if (rnd() < 0.6) dome(-223 + (rnd() - 0.5) * 0.5, v, 0.5 + rnd() * 0.2, 0.45 + rnd() * 0.3, pick(C.herb)); else tuft(-223, v, 0.55, 0.6, C.straw, 10, 0.06); }
  for (let v = 111.6; v < 156.4; v += 1.15) for (const u of [-232.4, -230.7]) if (Math.hypot(u + 230.4, v - 115.6) > 1.1) { if (rnd() < 0.72) tuft(u + (rnd() - 0.5) * 0.4, v + (rnd() - 0.5) * 0.4, 0.65, 0.75, C.blue, 13, 0.06); else dome(u, v, 0.5 + rnd() * 0.15, 0.45, pick(C.herb)); }
  wall(-223.8, -222.2, 122, 156.6, 1); wall(-233.4, -230.2, 111, 156.6, 1);
  for (const [u, v, l] of SIDE_BENCHES) g.bench(u - O[0], v - O[1], l, C, true);
  { const u = -230.4, v = 115.6, y = ground(u, v); box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y - 0.2, y + 1.25, C.box); wall(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y + 1.3); }

  // 4. Bike hoops at the garden, a tall lamp with a square head, and flat lamps along the lawn.
  for (const v of [105.2, 107, 108.8]) { const u = -226.5, y = ground(u, v) + 0.08; put(new THREE.TorusGeometry(0.42, 0.045, 5, 8, Math.PI).rotateY(0.35), u, v, y + 0.42, C.iron); for (const s of [-0.42, 0.42]) box(u + s * 0.94 - 0.04, u + s * 0.94 + 0.04, v - s * 0.34 - 0.04, v - s * 0.34 + 0.04, y - 0.2, y + 0.42, C.iron); wall(u - 0.45, u + 0.45, v - 0.2, v + 0.2, y + 0.85); }
  { const u = -226, v = 102.4, y = ground(u, v); box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, y - 0.2, y + 5, C.iron); box(u - 0.22, u + 0.22, v - 0.22, v + 0.22, y + 5, y + 5.5, C.iron); k.solid(new THREE.BoxGeometry(0.46, 0.24, 0.46).translate(u - O[0], y + 5.22, v - O[1]), C.glow, 0.8); box(u - 0.06, u + 0.06, v - 0.06, v + 0.06, y + 5.5, y + 5.75, C.iron); wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, y + 5); }
  for (const [u, v, s] of [[-221.4, 117.6, -1], [-223.2, 129.6, -1], [-182, 160.8, 1], [-168.9, 158, -1], [-231, 129.6, 1]]) { const y = ground(u, v); box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, y - 0.2, y + 5.2, C.iron); box(Math.min(u, u + s), Math.max(u, u + s), v - 0.17, v + 0.17, y + 5.2, y + 5.28, C.iron); box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, y - 0.2, y + 0.1, C.curb); wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, y + 5); }
  return k.finish();
}

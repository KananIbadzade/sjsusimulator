// landmarks/ninth_walk.js: the 9th Street walk south of Boccardo Business Center, past the Health Building and between the dorms to
// San Salvador Street: joints of its walks, the bed and benches along the Health Building, palms, lamps with banners, the raised
// bed of Campus Village 2, the pavers of the plaza, benches before the lawn, posts at the street, the stop marks on the drive.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east. The map gives the walks and lawns.
// Photos seen: nine street level pictures of 2024, from the drive beside Boccardo to San Salvador Street.
// Measured (2020 LiDAR): the trees and palms with their heights. Inferred: plants and lamps between the pictures, the exact fields of pavers.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { shrink } from './san_carlos_walk.js';
import { stoneBin } from './campus_atm_center.js';

const O = [213, 90], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  walk: '#cfcabf', joint: '#a39d92', paver: '#b9afa3', gap: '#9b9186', band: '#c8b0a3', earth: '#8a6f56', white: '#e8e6df', yellow: '#d9b44a', post: '#d6b36c', brick: '#a5583f', cap: '#d9d3c7', hedge: '#4f7d3c', hedgeTop: '#6b9750',
  green: ['#4c7a38', '#5f8f42', '#416d2e'], red: '#b8433a', wood: '#8f5a2e', iron: '#25292d', phone: '#2b62bd', banner: '#ebe6da', stripe: '#24479b', blue: '#24479b', gold: '#d9a32e',
};
// The bed along the Health Building leaves the way to its entrance open.
const BEDS = [[195.7, 198.4, 25, 33.8], [195.7, 198.4, 40.6, 63.4]], ENTRY = [195.6, 201.9, 34.2, 40.2];
const ROUND = 0, QUEEN = 3, FAN = 2; // kinds of trees.js
const TREES = [ // [u, v, kind, height, crown, color]
  [216.6, 58.1, ROUND, 14.6, 4.2, '#6f9442'], [219.8, 64.5, QUEEN, 9.4, 2.4, '#5b8b3f'], [219.4, 71.5, QUEEN, 12, 2.5, '#5b8b3f'], [210.4, 85.2, FAN, 11.8], [218.4, 84.4, FAN, 12.2],
  [206.4, 259.6, ROUND, 8.6, 3.5, '#47752f'], [217.6, 249.4, ROUND, 14.2, 2.7, '#3f6a35'], [217.8, 238.4, ROUND, 13.4, 2.6, '#456f38'], [212, 239.6, ROUND, 12.4, 2.4, '#55803d'], [217.6, 224.6, ROUND, 12.6, 2.6, '#3f6a35'],
];
const BENCHES = [[209.8, 198.4, -1], [215.4, 198.4, -1]], SIDE_BENCHES = [[200.9, 44.5, 1], [200.9, 52.5, 1], [205.9, 28.5, -1]]; // the last ones look along u
const LAMPS = [[205.3, 34, 1, C.blue], [205.3, 55, 1, C.banner], [205.3, 73, 1, C.blue], [219.4, 46, 1, C.banner], [219.2, 100.8, 1, C.gold], [219.3, 122, 1, C.banner], [219.3, 145, 1, C.gold], [219.4, 216, 1, C.blue], [219.4, 236, 1, C.banner], [219.6, 258, 1, C.gold]];
const PAVERS = [[218.2, 226.3, 171.4, 180.9], [226.7, 234.5, 171.4, 180.9], [218.2, 226.3, 185.3, 194.8], [226.7, 234.5, 185.3, 194.8]];

export const place = {
  name: '9th Street walk',
  paving: [{ color: palette.paving, ring: out(rect(217.4, 235, 170.6, 195.8)) }, ...[...BEDS.map(r => [C.earth, r]), [C.walk, ENTRY]].map(([color, r]) => ({ color, ring: out(shrink(rect(...r))) }))],
  clear: [out(rect(195.6, 226, 20, 90)), out(rect(205.4, 220.4, 222, 263))],
  trees: TREES.map(([u, v, ...t]) => [...world(u, v), ...t]),
  seats: [
    [281.78, 62.62, 2.911, 2.491, 0.538, 1.55], [286.59, 59.75, 2.989, 2.576, 0.538, 1.55], [195.41, -64.89, 1.21, 0.77, -1.032, 1.55],
    [199.51, -58.02, 1.277, 0.848, -1.032, 1.55], [191.26, -81.05, 0.987, 0.572, 2.109, 1.55],
  ],
};

export default function ninthWalk(ctx) {
  const { THREE } = ctx, at = (p, q) => world(p + O[0], q + O[1]), k = placeKit(ctx, at, Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 53), { rnd, pick } = g, { kit } = k;
  const P = (u, v) => [u - O[0], v - O[1]], R = r => [r[0] - O[0], r[1] - O[0], r[2] - O[1], r[3] - O[1]];
  const ground = (u, v) => k.ground(...P(u, v)), line = (a, b, ...more) => k.line(P(...a), P(...b), ...more), sheet = (r, ...more) => g.sheet(rect(...R(r)), ...more);
  const box = (u0, u1, v0, v1, y0, y1, color) => k.box(...P((u0 + u1) / 2, (v0 + v1) / 2), u1 - u0, v1 - v0, y0, y1, color);
  const WOOD = { wood: C.wood, iron: C.iron };

  // 1. Joints across the walks of the map; the plaza has square slabs with fields of small pavers and bands between them.
  for (const [a, b, v0, v1, step] of [[201.9, 204.2, 20, 75, 2.4], [220, 224.6, 40, 75, 3], [201.9, 204.8, 101, 168, 2.4], [220.1, 224.9, 101, 168, 3], [201.9, 204.5, 199, 264, 2.4], [220.2, 225, 199, 266, 3]])
    for (let v = v0; v < v1; v += step) line([a, v], [b, v], 0.035, C.joint, 0.085);
  for (let v = 172; v < 197; v += 3.5) line([205.8, v], [217, v], 0.035, C.joint, 0.085, (p, q) => q + 90 < 181 || q + 90 > 186.2);
  for (const u of [218, 226.5, 234.7]) line([u, 170], [u, 196.4], 0.6, C.band, 0.045);
  for (const v of [171.2, 181.1, 185.1, 195]) line([218.4, v], [234.4, v], 0.6, C.band, 0.057);
  for (const r of PAVERS) {
    sheet(r, C.paver, 0.045, 2.4);
    for (let v = r[2] + 0.5; v < r[3]; v += 0.5) line([r[0], v], [r[1], v], 0.03, C.gap, 0.057);
    for (let u = r[0] + 0.9; u < r[1]; u += 0.9) line([u, r[2]], [u, r[3]], 0.03, C.gap, 0.057);
  }

  // 2. Along the Health Building: a bed of shrubs with red flowers at the wall, the way to the door, benches and bins at the walk.
  for (const r of BEDS) {
    sheet(r, C.earth, 0.082);
    for (let v = r[2] + 0.7; v < r[3] - 0.4; v += 1.15) {
      const h = 0.8 + rnd() * 0.7;
      g.dome(...P(196.5 + rnd() * 0.3, v), 0.75 + rnd() * 0.2, h, pick(C.green)); g.dome(...P(197.7, v + 0.5), 0.42, 0.45, pick(C.green));
      if (v > 44 && rnd() > 0.35) for (let i = 0; i < 5; i++) { const [p, q] = P(196.4 + rnd() * 0.9, v + (rnd() - 0.5)); k.solid(new THREE.OctahedronGeometry(0.1).translate(p, k.ground(p, q) + h * (0.75 + rnd() * 0.3), q), C.red); }
    }
  }
  sheet(ENTRY, C.walk, 0.082); for (let u = 198; u < 201.8; u += 2.2) line([u, 34.3], [u, 40.1], 0.035, C.joint, 0.098);
  for (const [u, v] of [[199.4, 41], [199.4, 33.4], [201.2, 57]]) stoneBin(k, THREE, ...P(u, v));
  for (const [u, v, look] of SIDE_BENCHES) { sheet([u - 0.9, u + 0.9, v - 1.3, v + 1.3], C.walk, 0.075); g.bench(...P(u, v), look, WOOD, true); }
  for (const [u, v, side, banner] of LAMPS) g.bellLamp(...P(u, v), side, { pole: C.iron, banner, stripe: banner === C.banner ? C.stripe : C.banner });

  // 3. The raised bed of Campus Village 2: a brick wall with a pale cap that sinks into the rising walk, shrubs behind it.
  for (let i = 0; i < 10; i++) {
    const v = 108 + i * 3.2, y = ground(201.5, v + 1.6) + 0.85 - i * 0.05;
    box(201.3, 201.6, v, v + 3.2, y - 1.6, y - 0.1, C.brick); box(201.24, 201.66, v, v + 3.2, y - 0.1, y, C.cap); kit.wall(...R([201.3, 201.6, v, v + 3.2]), -4, y);
  }

  // 4. Before the lawn south of the plaza: two benches on pads; the blue emergency phone; posts and signs at San Salvador Street.
  for (const [u, v, look] of BENCHES) { sheet([u - 1.4, u + 1.4, v - 1.1, v + 0.7], C.walk, 0.082); g.bench(...P(u, v), look, WOOD); }
  { const u = 235.6, v = 167.6, y = ground(u, v); box(u - 0.16, u + 0.16, v - 0.16, v + 0.16, y - 0.2, y + 2.9, C.phone); box(u - 0.17, u + 0.17, v - 0.17, v + 0.17, y + 1, y + 1.45, C.red); box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y + 2.9, y + 3.1, '#5aa0ff'); kit.wall(...R([u - 0.16, u + 0.16, v - 0.16, v + 0.16]), -4, y + 3); }
  for (let i = 0; i < 6; i++) g.post(...P(205.2 + i * 3.5, 266.4), 0.11, 0.95, C.post);
  for (const [u, h] of [[215.4, 2.2], [200.6, 2.6]]) { const v = 265.9, y = ground(u, v); box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, y - 0.2, y + h, C.iron); box(u - 0.26, u + 0.26, v + 0.03, v + 0.06, y + h - 0.6, y + h - 0.04, u > 210 ? C.white : C.phone); kit.wall(...R([u - 0.05, u + 0.05, v - 0.05, v + 0.05]), -4, y + 2); }

  // 5. The drive beside Boccardo: a stop line and letters for drivers who come to the walk, the marks of the speed hump.
  const S = { S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'] };
  const mark = (u0, u1, v0, v1, color) => k.add(k.quad(...rect(u0, u1, v0, v1).map(([u, v]) => { const [p, q] = P(u, v); return [p, k.ground(p, q) + 0.075, q]; })), color, [0, 1, 0]);
  [...'STOP'].forEach((ch, i) => S[ch].forEach((row, j) => [...row].forEach((on, c) => { // read on the way to -u, so the right hand is at -v
    if (on === '1') { const v = 14 - i * 0.62 - c * 0.16, u = 230.6 + (4 - j) * -0.42 + 1.7; mark(u, u + 0.42, v - 0.16, v, C.white); }
  })));
  mark(229.4, 229.8, 11.95, 14.1, C.white);
  for (let v = 12.1; v < 16.6; v += 0.9) for (const u of [235.4, 238.6]) mark(u, u + 0.9, v, v + 0.45, C.yellow);
  return k.finish();
}

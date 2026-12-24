// landmarks/washburn_lawn.js: the ground around Washburn Hall. The bed with hedge and grasses along the promenade of the recreation
// center, the steps up to the lawn and the worn shortcut from there to 8th Street, the walk and shrubs along the building, the trees,
// the paint of the accessible stalls, the fan of concrete at the west porch, and small things along the three streets.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east. `slab` turns the frame of
// washburn_hall.js (s along the slabs, t across them) into it.
// Photos seen: eight street level pictures of 2024 and 2026.
// Measured (2020 LiDAR): the trees and palms, the step from the promenade up to the lawn (0.4 m). The palms give the place of the steps.
// Inferred: the line of the shortcut over the lawn (people walk there, no picture shows its whole length), shrubs and small things.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { shrink } from './san_carlos_walk.js';

const O = [60, 215], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const COS = Math.cos(0.75937), SIN = Math.sin(0.75937), slab = (s, t) => [54 + s * COS + t * SIN, 232 + s * SIN - t * COS];
const C = {
  walk: '#cbc6bb', pad: '#c4c0b6', joint: '#97938a', worn: '#b09a72', bark: '#8a6c50', curb: '#c3beb3', stone: ['#b9b2a5', '#98938a', '#cfc8ba'], hedge: '#4a6f35', hedgeTop: '#648a46', brown: ['#a8763f', '#b98a4c', '#96683a'],
  green: ['#4c7a38', '#5f8f42', '#416d2e'], iron: '#2b3035', steel: '#a3a9ac', blue: '#2f62b8', phone: '#2b62bd', paint: '#3f74c2', white: '#e8e6df', red: '#c0463c', bin: '#2f6b47', binRib: '#26573b', bulb: '#dfe3e4',
};
const STEPS = { u0: 41.9, u1: 45.1, v0: 195, v1: 196.2, n: 3 }, PAD = [STEPS.u0, STEPS.u1, 188.7, STEPS.v0], TOP = [STEPS.u0, STEPS.u1, STEPS.v1, 197.8];
const BEDS = [[14.4, 41.5, 188.7, 191.6], [45.5, 96.4, 188.7, 191.6]];
const TRACK = [[43.5, 197.6], [52, 198.4], [63.4, 200], [74, 204], [84.5, 209.2], [93.8, 213.6]], WIDE = 0.85; // the shortcut
const ALONG = [slab(44.6, 11), slab(44.6, 12.9), slab(8.2, 12.9), slab(8.2, 11)], SHRUBS = [slab(44.8, 8.3), slab(44.8, 11), slab(8.2, 11), slab(8.2, 8.3)];
const FAN = [slab(-49.4, -5.5), slab(-44.6, -5.5), [9, 212.6], [9, 203.6]];
const side = TRACK.map((p, i) => { const a = TRACK[Math.max(0, i - 1)], b = TRACK[Math.min(TRACK.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L * WIDE, (b[0] - a[0]) / L * WIDE]; });
const edge = k => TRACK.map(([u, v], i) => [u + side[i][0] * k, v + side[i][1] * k]);
const SYCAMORE = '#8a9145', MYRTLE = '#71803f';

export const place = {
  name: 'Washburn Hall lawn',
  paving: [[C.pad, rect(...PAD)], [C.pad, rect(...TOP)], ...BEDS.map(r => [C.bark, rect(...r)]), [C.bark, SHRUBS], [C.walk, ALONG], [C.walk, FAN]].map(([color, ring]) => ({ color, ring: out(shrink(ring)) }))
    .concat([{ color: C.worn, ring: out([...edge(0.7), ...edge(-0.7).reverse()]) }]),
  clear: [out(rect(27, 100, 188, 201)), out(rect(50, 58, 209, 218)), out(rect(59, 67, 246, 256)), out(rect(95.5, 99, 205, 242)), out(rect(80, 90, 222, 243))],
  trees: [
    [47, 193.4, 2, 11], [51.2, 193, 2, 10.6], [57, 193.2, 2, 10], [60.6, 248.6, 2, 17.6], [63.6, 250.6, 2, 18.2],                                             // fan palms
    [71.6, 193, 0, 9.6, 3.1, SYCAMORE], [76.4, 193.6, 0, 11, 3.4, SYCAMORE], [81.6, 193, 0, 11, 3.4, SYCAMORE], [91.6, 193.4, 0, 9.4, 3.2, SYCAMORE],
    [97.7, 211.4, 0, 6.4, 2.4, '#8d3c42'], ...[218, 223.6, 230, 236.6].map((v, i) => [97.6, v, 0, 5.4 + (i % 2) * 0.5, 1.9, MYRTLE]),
    [84.2, 225, 1, 23, 4.6, '#64803f'], [85.6, 238.4, 1, 26, 4.7, '#41603a'], [72.4, 220.4, 0, 15.6, 4.6, '#4c7434'], [56.4, 262, 0, 15, 4.6, '#7f9444'], [68.6, 264.2, 0, 8, 2.3, '#93a552'],
  ].map(([u, v, ...t]) => [...world(u, v), ...t]),
};

export default function washburnLawn(ctx) {
  const { THREE, heightAt } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 101), { rnd, pick } = g, { kit, y0 } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], R = r => [r[0] - O[0], r[1] - O[0], r[2] - O[1], r[3] - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const quad = (ring, ...more) => g.sheet(ring.map(P), ...more), sheet = (r, ...more) => quad(rect(...r), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const solid = (r, a, b, color, stand) => { box(...r, a, b, color); if (stand) kit.prism(rect(...R(r)), a, b); else kit.wall(...R(r), a, b); };
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);

  // 1. Along the promenade: stones and brown grasses at the red curb, a clipped hedge behind them, open at the steps.
  for (const r of BEDS) {
    sheet(r, C.bark, 0.082, 2);
    for (let u = r[0] + 0.5; u < r[1] - 0.3; u += 0.95) g.tuft(u - O[0] + rnd() * 0.3, 189.6 + rnd() * 0.3 - O[1], 0.55, 0.62, C.brown, 10, 0.05);
    for (let u = r[0] + 0.3; u < r[1] - 0.2; u += 1.15) { const p = u + rnd() * 0.6, v = 188.95 + rnd() * 0.25; put(new THREE.IcosahedronGeometry(0.1 + rnd() * 0.08, 0), p, v, ground(p, v) + 0.1, pick(C.stone)); }
    g.hedge(...R([r[0] + 0.2, r[1] - 0.2, 190.3, 191.5]), 0.95, C.hedge, C.hedgeTop);
  }

  // 2. The steps: a pad between low curbs, three steps, a slab at the top, a rail on each side; then the worn track over the lawn.
  sheet(PAD, C.pad, 0.09, 1.2); sheet(TOP, C.pad, 0.1, 1.1);
  line([STEPS.u0 + 0.1, 191.8], [STEPS.u1 - 0.1, 191.8], 0.035, C.joint, 0.105);
  const { u0, u1, v0, v1, n } = STEPS, low = ground(43.5, 194.6) + 0.09, top = ground(43.5, 197.2) + 0.1, rise = (top - low) / n, run = (v1 - v0) / n;
  for (let i = 0; i < n; i++) box(u0, u1, v0 + i * run, v1 + 0.3, low - 0.6, low + (i + 1) * rise, i % 2 ? C.pad : C.curb);
  kit.ramp(...R([u0, u1, v0, v1]), low, top, 'v', { rise }); kit.prism(rect(...R([u0, u1, v1, v1 + 0.3])), low - 0.5, top);
  for (const u of [u0 - 0.28, u1]) for (const [a, b] of [[188.8, 191], [191, 193], [193, 195]]) solid([u, u + 0.28, a, b], -2, Math.max(ground(u, a), ground(u, b)) + 0.2, C.curb);
  for (const u of [u0 - 0.06, u1 + 0.06]) {
    for (const [v, y] of [[194.5, low], [196.6, top]]) box(u - 0.025, u + 0.025, v - 0.025, v + 0.025, y - 0.2, y + 0.92, C.iron);
    const L = Math.hypot(2.1, top - low); for (const h of [0.9, 0.5]) put(new THREE.BoxGeometry(0.045, 0.045, L).rotateX(-Math.atan2(top - low, 2.1)), u, 195.55, (low + top) / 2 + h, C.iron);
    kit.wall(...R([u - 0.05, u + 0.05, 194.5, 196.6]), -2, top + 0.9);
  }
  const [A, B] = [edge(1), edge(-1)];
  for (let i = 1; i < TRACK.length; i++) quad([A[i - 1], A[i], B[i], B[i - 1]], C.worn, 0.075, 1.4);

  // 3. The walk from 8th Street along the building to the entrance, with bark and shrubs at the wall; the same shrubs on the other sides.
  quad(ALONG, C.walk, 0.09, 1.5); quad(SHRUBS, C.bark, 0.08, 1.5);
  for (let s = 11; s < 44; s += 3) line(slab(s, 11.05), slab(s, 12.85), 0.035, C.joint, 0.106);
  const shrub = (s, t, w, h) => { const [u, v] = slab(s, t); g.dome(u - O[0], v - O[1], w, h, pick(C.green)); };
  for (let s = 9.4; s < 44.4; s += 1.5) if (rnd() > 0.12) shrub(s, 9.3, 0.8 + rnd() * 0.15, 0.85 + rnd() * 0.3);
  for (let s = -46; s < -9; s += 2.6) if (rnd() > 0.3) shrub(s, 4.5, 0.45 + rnd() * 0.3, 0.5 + rnd() * 0.4);   // north side, west slab
  for (let s = -43.5; s < -20; s += 1.45) shrub(s, -9.1, 0.95, 1.15 + rnd() * 0.25);                                // tall row towards 7th Street
  for (let s = 22; s < 41; s += 2.7) shrub(s, -4.3, 0.55 + rnd() * 0.2, 0.7 + rnd() * 0.3);                         // south side
  stoneBin(k, THREE, ...P(slab(8.6, 13.6)));

  // 4. 8th Street: blue paint of the accessible stalls, curbs, the curb ramp to the walk, tall lamps, the phone, pipes, a hydrant.
  const curb = v => 99.75 - (v - 204) * 0.0275;
  for (let i = 0; i < 5; i++) line([curb(213) + 0.2 + i, 212.6], [curb(213) + 1.1 + i, 215.1], 0.1, C.paint, 0.056);
  for (const v of [212.5, 215.25]) line([curb(v) + 0.1, v], [curb(v) + 5.1, v], 0.12, C.paint, 0.062);
  { const u = curb(211) + 4.2, v = 211.2; quad(rect(u - 0.65, u + 0.65, v - 0.65, v + 0.65), C.paint, 0.056); quad(rect(u - 0.12, u + 0.1, v - 0.35, v + 0.3), C.white, 0.07); quad(rect(u - 0.3, u + 0.32, v + 0.14, v + 0.3), C.white, 0.074); }
  line([curb(208.6) - 0.1, 208.6], [curb(217) - 0.1, 217], 0.18, C.paint, 0.165); line([102.6, 198.2], [99.95, 203.4], 0.18, C.red, 0.165); line([99.95, 203.4], [curb(208.4) - 0.1, 208.4], 0.18, C.red, 0.165);
  sheet([96.4, 98.9, 212.9, 215], C.walk, 0.175, 1.3);
  for (const [u, v] of [[97.2, 226.8], [97.2, 252.4], [97, 208.6]]) { const y = ground(u, v) + 0.15; put(new THREE.CylinderGeometry(0.07, 0.11, 8.2, 8), u, v, y + 4, C.steel); box(u - 0.1, u + 0.5, v - 0.2, v + 0.2, y + 8, y + 8.25, C.iron); put(new THREE.CylinderGeometry(0.3, 0.34, 0.4, 8), u, v, y + 0.1, C.curb); kit.wall(...R([u - 0.3, u + 0.3, v - 0.3, v + 0.3]), -3, y + 7); }
  { const u = 93.2, v = 254.6, y = ground(u, v); solid([u - 0.17, u + 0.17, v - 0.17, v + 0.17], y - 0.2, y + 2.9, C.phone); box(u - 0.18, u + 0.18, v - 0.18, v + 0.18, y + 1.05, y + 1.5, C.white); put(new THREE.SphereGeometry(0.12, 8, 5), u, v, y + 2.98, '#5aa0ff'); }
  { const v = 260.6, y = ground(92, v); for (const u of [91.2, 93]) box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y - 0.3, y + 0.8, C.blue); box(91.1, 93.1, v - 0.11, v + 0.11, y + 0.55, y + 0.78, C.blue); for (const u of [91.8, 92.4]) put(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 8), u, v, y + 1, C.blue); kit.wall(...R([91.1, 93.1, v - 0.15, v + 0.15]), -3, y + 0.9); }
  const hydrant = (u, v, color) => { const y = ground(u, v); put(new THREE.CylinderGeometry(0.11, 0.14, 0.75, 8), u, v, y + 0.35, color); put(new THREE.SphereGeometry(0.13, 8, 4), u, v, y + 0.74, color); put(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6).rotateX(Math.PI / 2), u, v, y + 0.5, color); kit.wall(...R([u - 0.15, u + 0.15, v - 0.15, v + 0.15]), -3, y + 0.85); };
  hydrant(96.6, 197.6, '#e9e4cf');

  // 5. 7th Street: the fan of concrete from the porch to the sidewalk, a green skip at the service drive. San Salvador Street: parking meters.
  quad(FAN, C.walk, 0.085, 1.5); line(slab(-47, -5.6), [9.7, 208], 0.035, C.joint, 0.1);
  { const r = [22.8, 25.8, 221.2, 222.8], y = ground(24, 222) + 0.05; solid(r, y - 0.4, y + 1.45, C.bin); for (let u = r[0] + 0.2; u < r[1]; u += 0.5) box(u, u + 0.12, r[2] - 0.03, r[3] + 0.03, y + 0.1, y + 1.35, C.binRib); box(r[0] - 0.05, r[1] + 0.05, r[2] - 0.05, r[3] + 0.05, y + 1.4, y + 1.5, C.iron); }
  for (const u of [58, 64.5, 71, 77.5, 84]) { const v = 269.6, y = ground(u, v) + 0.12; box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, y - 0.2, y + 1.1, C.steel); box(u - 0.09, u + 0.09, v - 0.06, v + 0.06, y + 1.1, y + 1.45, C.steel); kit.wall(...R([u - 0.08, u + 0.08, v - 0.08, v + 0.08]), -3, y + 1.4); }
  return k.finish();
}

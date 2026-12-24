// landmarks/uchida_court.js: the court between Washington Square Hall and Yoshihiro Uchida Hall, and the alley from there to
// 4th Street: light concrete, the garden beside the entrance, flowers and hedges along the walls, a map kiosk at the street.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: five street level pictures of 2024. The bike cage is in tower_lawn_details.js, the walls are in the two buildings.
// Inferred: the exact edges of the beds, the number of plants, the curve of the low wall beside the terrace.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { addBlockText } from './garage_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { shrink } from './san_carlos_walk.js';

const O = [-268, -10], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  floor: '#cbc6ba', joint: '#a5a095', curb: '#bfbab0', soil: '#8a6f52', bark: '#9a7a5a', brick: '#9a4a36', cap: '#7d3a2b', iron: '#25292d', wood: '#8f5a2e', steel: '#aeb3b5', phone: '#2b62bd', lid: '#77736a', kiosk: '#c9c6bd', blue: '#24407c', white: '#e8e8e2', post: '#d9b24a', red: '#b8433a', banner: '#ebe6da', stripe: '#24479b',
  green: ['#4f7439', '#628a45', '#43652f'], herb: ['#6f9a4a', '#83a552', '#5f8a42'], yellow: ['#b3b13c', '#c2b945'], canna: ['#3f6b35', '#4f7d3f', '#5b3a35'], flower: ['#e0623a', '#e8824a', '#d94f3f'], grass: ['#8b9a5a', '#75874b', '#a39a62'],
};
const FLOORS = [
  [[-316, -23.7], [-277, -23.7], [-277, -16.5], [-316, -16.5]], [[-277, -20.2], [-261, -20.2], [-261, 1.8], [-277, 1.8]], [[-261, -21.6], [-243.4, -21.6], [-243.4, -11.8], [-261, -11.8]],
  [[-243.4, -21.6], [-236.6, -24.4], [-236.6, -19.7], [-243.4, -14.6]], [[-261, -11.8], [-243.4, -11.8], [-243.4, -4.4], [-261, -4.4]], [[-261, -4.4], [-247, -4.4], [-252, -2.4], [-261, 0.6]], rect(-279.6, -277, -16.5, -14.4), rect(-316.4, -311.4, -28.2, -23.7),
];
const GARDEN = [[-279.4, 1.8], [-276.4, 1.8], [-274.2, -2.6], [-271.8, -6.8], [-271.4, -12.4], [-273.6, -14.3], [-279.4, -14.3]];
const STRIP = [rect(-304.6, -277, -25.8, -23.7), rect(-311.4, -304.6, -28.2, -23.7), rect(-261, -238.6, -25.6, -21.6), rect(-276.6, -261.4, -20.8, -19.1)]; // beds at the wall of Washington Square Hall
const WALL = [[-257.4, 0.2], [-254.6, -1.4], [-251.6, -1.9], [-248.6, -1.2], [-246.8, 0.8], [-246.4, 4.4]];         // the low curved wall beside the terrace
const SIDE_BENCHES = [[-270.9, -5.4, 1]];
const FELLED = [[-257.3, -21.1]];

export const place = {
  name: 'Uchida Hall court',
  paving: [...FLOORS.map(ring => [C.floor, ring]), [C.bark, GARDEN], ...STRIP.map(ring => [C.soil, ring]), ...FELLED.map(([u, v]) => [palette.grass, rect(u - 1, u + 1, v - 1, v + 1)])].map(([color, ring]) => ({ color, ring: out(shrink(ring)) })),
  clear: [out(rect(-262, -238, -26, -19))],
  trees: [[-277.8, -2.6, 1, 8.4, 1.7, '#4f7038'], [-258.4, -23.4, 0, 5.4, 2.7, '#6a7a3c']].map(([u, v, ...t]) => [...world(u, v), ...t]),
  seats: [
    [-235.22, 134.21, 1.066, 0.646, -1.032, 1.55],
  ],
};

export default function uchidaCourt(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 139), { rnd, pick } = g, { kit } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);
  const wall = (u0, u1, v0, v1, top) => kit.wall(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], -3, top);
  const quad = (ring, ...more) => g.sheet(ring.map(P), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);
  const dome = (u, v, ...more) => g.dome(u - O[0], v - O[1], ...more), bloom = (u, v, ...more) => g.bloom(u - O[0], v - O[1], ...more), tuft = (u, v, ...more) => g.tuft(u - O[0], v - O[1], ...more);

  // 1. Light concrete with joints, a narrow curb along the wall of Uchida Hall, manholes.
  for (const ring of FLOORS) quad(ring, C.floor, 0.082, 2.6);
  for (const v of [-21.9, -18.4]) line([-315.8, v], [-277, v], 0.035, C.joint, 0.098);
  for (let u = -312; u < -276; u += 4) line([u, -23.5], [u, -16.7], 0.035, C.joint, 0.098);
  for (const v of [-16, -11.6, -7.4, -3.4]) line([-276.8 + (v > -14.5 ? 5.8 : 0), v], [v < -4.5 ? -256.2 : -261, v], 0.035, C.joint, 0.098);
  for (const u of [-273, -267, -261.2, -256]) line([u, -20], [u, u < -272 ? -14.6 : u < -261 ? 0.6 : -4.6], 0.035, C.joint, 0.113);
  for (const [u, v] of [[-271.6, -17.4], [-263.4, -8.6], [-294, -20.2]]) put(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 14), u, v, ground(u, v) + 0.115, C.lid);
  for (let u = -301; u < -280; u += 3) { const y = ground(u + 1.5, -16.4); box(u, u + 3, -16.6, -16.42, y - 0.3, y + 0.2, C.curb); }
  quad(rect(-301, -280, -16.42, -15.9), C.soil, 0.12, 2);

  // 2. The garden beside the entrance: a small wall with a bin, yellow and green bushes, two with orange flowers, dark leaves at the door.
  k.lay(GARDEN.map(P), C.bark, 0.13);
  { const y = ground(-276, -14.5); box(-279.4, -274.2, -14.75, -14.4, y - 0.4, y + 0.85, C.brick); box(-279.4, -274.1, -14.8, -14.35, y + 0.85, y + 0.95, C.cap); wall(-279.4, -274.2, -14.75, -14.4, y + 1.2); }
  stoneBin(k, THREE, -273.4 - O[0], -14.8 - O[1]);
  bloom(-275, -10.4, 1.5, 2, C.green[1], C.flower[0], 40); bloom(-272.9, -12.2, 0.95, 1.2, C.herb[0], C.flower[0], 34); bloom(-273.6, -13.4, 0.7, 0.9, C.herb[2], C.flower[1], 20);
  for (const [u, v, r] of [[-277.4, -6.8, 0.9], [-276, -7.6, 1], [-274.6, -6.6, 0.75], [-278.2, -8.4, 0.8]]) dome(u, v, r, r * 0.95, pick(C.yellow));
  for (const [u, v, r] of [[-273.6, -8.4, 0.8], [-272.8, -9.8, 0.75], [-277.6, -11.4, 1], [-277.8, -13, 0.9], [-273, -7, 0.6], [-274.6, -12.8, 0.7], [-275.6, -5, 0.6], [-274.6, -3.6, 0.5]]) dome(u, v, r, r * 0.85, pick(C.herb));
  for (let i = 0; i < 8; i++) tuft(-278.8 + (i % 4) * 0.72, 1.2 - Math.floor(i / 4) * 1.1, 0.75, 0.8, C.green, 14, 0.08);
  for (const [u, v] of [[-272.4, -11], [-273.2, -5.4], [-275.4, -1.4]]) tuft(u, v, 0.6, 0.6, C.herb, 12, 0.08);
  wall(-279.4, -276.8, -14.2, 1.6, 1.4); wall(-276.8, -274, -13.8, -6.4, 1.6); wall(-274, -272.6, -13, -9, 1.4);
  for (const [u, v, l] of SIDE_BENCHES) g.bench(u - O[0], v - O[1], l, C, true);
  { const u = -276.7, v = 1.4, y = ground(u, v); box(u - 0.17, u + 0.17, v - 0.17, v + 0.17, y - 0.2, y + 3.3, C.phone); box(u - 0.18, u + 0.18, v - 0.18, v + 0.18, y + 1.2, y + 1.55, C.white); box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y + 3.3, y + 3.5, '#5aa0ff'); wall(u - 0.17, u + 0.17, v - 0.17, v + 0.17, y + 3); }

  // 3. Washington Square Hall: cannas at the corners, a clipped hedge and flowers between the buttresses, hedges along both wings.
  const canna = (u, v, h) => { // broad dark leaves round some stalks with orange flowers
    const y = ground(u, v) + 0.05, leaf = [[], [], []];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4 + u, c = Math.cos(a), s = Math.sin(a), t = 0.12 + 0.7 * (i / 16), w = 0.13 + rnd() * 0.05, b = y + h * t * 0.75, r = 0.42 + rnd() * 0.25, at = (f, q, e) => [u - O[0] + c * f - s * e, q, v - O[1] + s * f + c * e];
      leaf[i % 7 === 0 ? 2 : i % 2].push([at(0.06, b, 0), at(r * 0.6, b + h * 0.2, w), at(r, b + h * 0.24, 0)], [at(0.06, b, 0), at(r * 0.6, b + h * 0.2, -w), at(r, b + h * 0.24, 0)]);
    }
    leaf.forEach((t, i) => { k.add(t, C.canna[i], [0, 1, 0]); k.add(t, C.canna[i], [0, -1, 0]); });
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + v, p = u + Math.cos(a) * 0.22, q = v + Math.sin(a) * 0.22, e = h * (0.9 + rnd() * 0.18); box(p - 0.02, p + 0.02, q - 0.02, q + 0.02, y, y + e, C.canna[1]); put(new THREE.OctahedronGeometry(0.11, 0), p, q, y + e, pick(C.flower)); }
  };
  for (const ring of STRIP) quad(ring, C.soil, 0.1, 2.4);
  for (const [u, v, h] of [[-277.7, -22.5, 2], [-277.9, -21.5, 1.7], [-277.2, -23.2, 2.1], [-278.2, -23.3, 1.8]]) canna(u, v, h);
  for (let u = -310.8; u < -304.8; u += 0.95) for (const v of [-26.1, -25.2, -24.4]) canna(u + rnd() * 0.3, v + (rnd() - 0.5) * 0.3, 1.5 + rnd() * 0.6);
  wall(-311.2, -304.6, -26.6, -24, 1.6); wall(-278.6, -277, -23.6, -21.2, 1.8);
  g.hedge(-303.8 - O[0], -288.4 - O[0], -25.2 - O[1], -24 - O[1], 1.05, C.green[2], C.green[0]);
  g.hedge(-256 - O[0], -239.4 - O[0], -25.4 - O[1], -24.5 - O[1], 0.95, C.green[2], C.green[0]);
  g.hedge(-270.7 - O[0], -267.3 - O[0], -20.5 - O[1], -19.3 - O[1], 1.35, C.green[1], C.green[0]);
  for (const [u0, u1, colors] of [[-275, -271.9, ['#d9566a', '#e07a86']], [-266, -262.9, ['#e8c44a', '#d9563a']]]) { for (const t of [0.2, 0.55, 0.9]) bloom(u0 + (u1 - u0) * t, -19.7, 0.62, 0.8 + rnd() * 0.25, pick(C.herb), pick(colors), 26); wall(u0, u1, -20.5, -19.2, 1); }
  for (let u = -260.4; u < -239; u += 1.05) tuft(u, -22.6 - rnd() * 0.7, 0.55, 0.55, C.green, 10, 0.1);
  for (let u = -311.4; u < -277.5; u += 3.4) { const y = ground(u + 1.7, -23.6); box(u, Math.min(u + 3.4, -277), -23.78, -23.6, y - 0.3, y + 0.2, C.curb); }

  // 4. The curved low wall beside the terrace, with grasses behind it.
  for (let i = 0; i < WALL.length - 1; i++) {
    const [a, b] = [WALL[i], WALL[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * 0.15, (b[0] - a[0]) / L * 0.15], y = ground((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    k.block([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]].map(P), y + 0.45, C.curb, { foot: y - 0.6 });
    for (let j = 0; j < 4; j++) { const t = (j + 0.5) / 4; tuft(a[0] + (b[0] - a[0]) * t + n[0] * 5, a[1] + (b[1] - a[1]) * t + n[1] * 5, 0.6, 0.75, C.grass, 14, 0.05); }
  }

  // 5. At 4th Street: the map kiosk, a yellow post, a lamp, a bin and a small sign.
  { const u = -313, v = -25.4, y = ground(u, v); box(u - 0.55, u + 0.55, v - 0.75, v + 0.75, y - 0.3, y + 0.16, C.kiosk); for (const s of [-0.6, 0.6]) box(u - 0.4, u + 0.4, v + s - 0.08, v + s + 0.08, y, y + 2.55, C.kiosk); box(u - 0.32, u + 0.32, v - 0.52, v + 0.52, y + 0.2, y + 2.5, C.blue); box(u - 0.6, u + 0.6, v - 0.85, v + 0.85, y + 2.55, y + 2.68, C.kiosk);
    for (const s of [-1, 1]) { const face = (a, b, y0, y1, col, d) => box(Math.min(u + s * 0.32, u + s * d), Math.max(u + s * 0.32, u + s * d), a, b, y0, y1, col); face(v - 0.4, v + 0.4, y + 1.35, y + 2, C.white, 0.33); for (const [a, b, p, q] of [[-0.3, -0.05, 1.7, 1.92], [0.08, 0.3, 1.62, 1.9], [-0.28, 0, 1.42, 1.6], [0.1, 0.28, 1.42, 1.54]]) face(v + a, v + b, y + p, y + q, C.blue, 0.335); for (let i = 0; i < 6; i++) face(v - 0.36, v + 0.3 - (i % 3) * 0.12, y + 1.1 - i * 0.12, y + 1.13 - i * 0.12, C.white, 0.33);
      addBlockText('MAP', { sCenter: 0, yCenter: y + 2.24, letterH: 0.22, maxW: 0.8, emitRect: (a, b, y0, y1) => face(s < 0 ? v + a : v - b, s < 0 ? v + b : v - a, y0, y1, C.white, 0.33) }); }
    wall(u - 0.55, u + 0.55, v - 0.75, v + 0.75, y + 2.6); }
  g.post(-311.9 - O[0], -23.9 - O[1], 0.09, 1.25, C.post);
  g.bellLamp(-303.4 - O[0], -15.4 - O[1], -1, { pole: C.iron, banner: C.banner, stripe: C.stripe });
  g.bellLamp(-279.4 - O[0], -23.4 - O[1], 1, { pole: C.iron, banner: C.banner, stripe: C.stripe });
  stoneBin(k, THREE, -304.8 - O[0], -15.6 - O[1]);
  { const u = -308, v = -15.8, y = ground(u, v); box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, y - 0.2, y + 2.3, C.steel); box(u - 0.06, u - 0.03, v - 0.32, v + 0.32, y + 1.5, y + 1.85, C.white); box(u - 0.06, u - 0.03, v - 0.2, v + 0.2, y + 1.92, y + 2.25, C.white); wall(u - 0.06, u + 0.06, v - 0.06, v + 0.06, y + 2); }
  return k.finish();
}

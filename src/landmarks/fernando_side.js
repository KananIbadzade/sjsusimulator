// landmarks/fernando_side.js: the ground along East San Fernando Street. The walk behind the gate between Dudley Moorhead Hall and
// the Administration Building, with the door of the Career Center and the lawn in the court; and the street side of Hugh Gillis
// Hall with the plaza to the library.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: five street level pictures of 2024 and 2026. The gate pillar is in campus_gates.js.
// Measured (2020 LiDAR): the redwoods and other tall trees. Inferred: the edges of beds and floors, the spots of small things.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { addBlockText } from './garage_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { shrink } from './san_carlos_walk.js';

const O = [-160, -245], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  floor: '#bebab0', dark: '#8f8d88', joint: '#96938b', bark: '#93705a', iron: '#25292d', steel: '#a9adb0', awning: '#62a69c', white: '#eceae3', glass: '#2f3e49', frame: '#d8d4ca', curb: '#c4bfb3', skip: '#2f9a4c', rib: '#26803f', yellow: '#dcb23c', phone: '#2b62bd', screen: '#22262b', amber: '#e0a13c', lid: '#77736a',
  hedge: ['#43652f', '#4f7439'], green: ['#4f7439', '#5f8a42', '#43652f'], bush: ['#33502b', '#3d5c33'],
};
// The walk behind the gate: [v, west edge, east edge]; from the third line on its west part is dark asphalt.
const WALK = [[-264.9, -94.7, -82.6], [-250, -94.7, -82.6], [-241, -94.6, -84.6], [-233, -95.2, -87.2], [-222, -95.4, -89.4], [-203.6, -95.2, -89.4]];
const strips = WALK.slice(1).map(([v, a, b], i) => [[WALK[i][1], WALK[i][0]], [WALK[i][2], WALK[i][0]], [b, v], [a, v]]);
const DOOR_PAD = rect(-84.8, -78.2, -249.4, -241), BED = rect(-99.1, -95.3, -243.4, -234.6);
const PLAZA = [[-254, -264.9], [-234.2, -264.9], [-234.2, -255.2], [-240.4, -255.2], [-240.4, -241], [-243, -241], [-246, -237], [-243.4, -231.8], [-254, -231.8]];
const REDWOODS = rect(-240.3, -234, -255, -240.4), ENTRY = rect(-234.2, -215.6, -264.9, -259.2), STEPS = rect(-204.8, -200.8, -264.9, -258.9);
const COURT = [[-88.8, -239.8], [-40, -239.8], [-40, -222.6], [-65.8, -222.6], [-65.8, -207.4], [-88.8, -207.4]];
const FELLED = [[-238.8, -251.9], [-97.4, -240.1]]; // planted again in `trees`: a spot of lawn keeps the other trees in place

export const place = {
  name: 'San Fernando side',
  paving: [[palette.grass, COURT], ...[...strips, DOOR_PAD, PLAZA, ENTRY, STEPS].map(ring => [C.floor, ring]), [C.bark, BED], [C.bark, REDWOODS], ...FELLED.map(([u, v]) => [palette.grass, rect(u - 1, u + 1, v - 1, v + 1)])].map(([color, ring]) => ({ color, ring: out(shrink(ring)) })),
  clear: [out(rect(-100, -77, -262.4, -234)), out(rect(-242, -233.8, -256, -239)), out(rect(-229, -176, -269, -259))],
  trees: [
    [-96.8, -257.8, 0, 9.6, 3.5, '#3f5f33'], [-79.8, -254.4, 0, 5.8, 2, '#4a6b35'], [-80.2, -250.8, 0, 5.2, 1.8, '#547a3c'], [-97.3, -239.2, 0, 9.8, 3.6, '#3d5a31'],
    [-80.6, -238.4, 0, 5.8, 2, '#4f7439'], [-77.4, -237.6, 0, 6.6, 2.2, '#4a6b35'], [-73.2, -231.6, 0, 9.2, 3.3, '#8fa056'],
    [-238.8, -251.9, 1, 30, 3.7, '#5f7a4a'], [-236.8, -245.6, 1, 25, 3.1, '#6a7f4c'], [-250.6, -262.2, 0, 8.4, 2.8, '#93994b'],
    [-226.6, -263.6, 2, 8.6, 1.9], [-196.4, -263.6, 2, 8.4, 1.9], ...[[-211.8, 6.4], [-207.4, 6.9], [-198, 6.2]].map(([u, h]) => [u, -261.4, 0, h, 2.2, '#cf93a8']),
  ].map(([u, v, ...t]) => [...world(u, v), ...t]),
};

export default function fernandoSide(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 157), { rnd, pick } = g, { kit } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);
  const wall = (u0, u1, v0, v1, top) => kit.wall(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], -3, top);
  const quad = (ring, ...more) => g.sheet(ring.map(P), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);
  const dome = (u, v, ...more) => g.dome(u - O[0], v - O[1], ...more), tuft = (u, v, ...more) => g.tuft(u - O[0], v - O[1], ...more);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // 1. The walk behind the gate, light concrete with a dark strip, and the ground before the Career Center.
  strips.forEach(([a, b, c, d], i) => {
    quad(i ? [mix(a, b, 0.41), b, c, mix(d, c, 0.41)] : [a, b, c, d], C.floor, 0.082, 1.5); // not under the dark strip: it would show through
    if (i) { quad([a, mix(a, b, 0.42), mix(d, c, 0.42), d], C.dark, 0.098, 0.8); line(mix(a, b, 0.72), mix(d, c, 0.72), 0.035, C.joint, 0.113); }
    const n = Math.max(2, Math.round((c[1] - b[1]) / 3)); for (let j = 1; j <= n; j++) line(mix(mix(a, d, j / n), mix(b, c, j / n), i ? 0.43 : 0.02), mix(mix(a, d, j / n), mix(b, c, j / n), 0.98), 0.035, C.joint, 0.113);
  });
  quad(DOOR_PAD, C.floor, 0.09, 2.4); quad(BED, C.bark, 0.09, 2.2);
  for (const [u, v] of [[-86.4, -254.6], [-70.6, -228.6], [-83.6, -229.6]]) put(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 14), u, v, ground(u, v) + 0.125, C.lid);

  // 2. The Career Center: two doors in a light frame under a teal awning with its name; low plants, trees and a bin beside it.
  { const w = -78.08, y = ground(-78.6, -245.6), t = (a, b, p, q, d, color) => box(w - d, w, a, b, y + p, y + q, color);
    t(-247.6, -243.4, 0, 2.5, 0.06, C.frame); for (const v of [-247.35, -246.3, -245.35, -244.3]) t(v, v + 0.8, 0.25, 2.3, 0.09, C.glass);
    const ring = [[0, 3.55], [-1.05, 2.95], [-1.05, 2.55], [0, 2.55]], shape = new THREE.Shape(ring.map(p => new THREE.Vector2(...p)));
    put(new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false }), w, -248, y, C.awning);
    addBlockText('CAREER CENTER', { sCenter: -245.5, yCenter: y + 2.75, letterH: 0.24, maxW: 4, emitRect: (a, b, y0, y1) => box(w - 1.07, w - 1.05, a, b, y0, y1, C.white) });
    t(-242.6, -242.3, 2.5, 2.75, 0.2, C.iron); }
  stoneBin(k, THREE, -79 - O[0], -242.4 - O[1]); stoneBin(k, THREE, -95.9 - O[0], -244.2 - O[1]);
  for (let v = -240.6; v < -234; v += 0.9) tuft(-97.2 + (rnd() - 0.5) * 2, v, 0.45, 0.4, C.green, 9, 0.08);
  for (let u = -82.4; u < -72; u += 1.1) if (Math.abs(u + 80.6) > 0.6 && Math.abs(u + 77.4) > 0.6) tuft(u, -238.8 + rnd() * 0.5, 0.6, 0.65, C.green, 12);
  for (let u = -64; u < -42; u += 1.5) dome(u, -223.4, 0.6 + rnd() * 0.15, 0.6 + rnd() * 0.3, pick(C.green));

  // 3. Clipped hedges along the street side of both buildings, small yellow posts and a lamp on the walk.
  g.hedge(-73.4 - O[0], -27 - O[0], -255.7 - O[1], -254.9 - O[1], 0.95, C.hedge[0], C.hedge[1]);
  g.hedge(-155 - O[0], -101 - O[0], -257 - O[1], -256.1 - O[1], 0.95, C.hedge[0], C.hedge[1]);
  for (const [u, v] of [[-86, -251.4], [-224.8, -263.2], [-215, -262.4], [-229.2, -260.4]]) g.post(u - O[0], v - O[1], 0.08, 1.05, C.yellow);
  for (const [u, v] of [[-81.8, -258.6], [-228.6, -263.4], [-244.4, -248]]) k.lamp(u - O[0], v - O[1], 4.4);

  // 4. Hugh Gillis Hall: glass doors between the brick piers at the corner, round bushes, the green container on its pad.
  { const w = -258.96, y = ground(-231.8, -260), t = (a, b, p, q, d, color) => box(a, b, w - d, w, y + p, y + q, color);
    t(-233, -230.5, 0, 7, 0.05, C.white); t(-232.85, -230.65, 0, 3.6, 0.1, C.frame); t(-232.7, -230.8, 2.6, 3.45, 0.13, C.glass); for (const u of [-232.7, -231.7]) t(u, u + 0.88, 0.3, 2.45, 0.13, C.glass); }
  quad(ENTRY, C.floor, 0.09, 2.6); quad(STEPS, C.floor, 0.09, 2);
  { const [u0, u1, v0, v1] = [-223.4, -216.6, -262.2, -259.7], y = ground(-220, -261) + 0.08; // open at the top
    for (const [a, b, c, d] of [[u0, u1, v0, v0 + 0.1], [u0, u1, v1 - 0.1, v1], [u0, u0 + 0.1, v0, v1], [u1 - 0.1, u1, v0, v1], [u0, u1, v0, v1]]) box(a, b, c, d, y + 0.1, y + (d - c > 2 && b - a > 2 ? 0.7 : 1.85), C.skip);
    for (let i = 0; i <= 8; i++) box(u0 + i * 0.84, u0 + i * 0.84 + 0.1, v0 - 0.07, v0, y + 0.1, y + 1.85, C.rib); box(u0 - 0.06, u1 + 0.06, v0 - 0.08, v0 + 0.1, y + 1.75, y + 1.88, C.rib); wall(u0, u1, v0, v1, y + 1.9); }
  for (let u = -213.8; u < -177; u += 1.75) if (Math.abs(u + 202.8) > 2.9) dome(u, -259.5 + (rnd() - 0.5) * 0.3, 0.95 + rnd() * 0.15, 1.35 + rnd() * 0.35, pick(C.bush));
  wall(-214.4, -205.3, -260.2, -258.4, 1.4); wall(-200.3, -176.8, -260.2, -258.4, 1.4);
  { const u = -192, v = -262.8, y = ground(u, v); put(new THREE.CylinderGeometry(0.3, 0.27, 0.95, 10), u, v, y + 0.45, C.iron); wall(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y + 1); }

  // 5. The plaza to the library: a low wall with a screen, a wave shaped bike rack before the redwoods, a row of steel posts.
  k.lay(PLAZA.map(P), C.floor, 0.082); quad(REDWOODS, C.bark, 0.1, 2.4);
  for (let v = -262; v < -232; v += 3) line([-253.8, v], [v > -255 ? -243.6 + (v > -241 ? -2 : 3) : -234.4, v], 0.035, C.joint, 0.115);
  line([-248.6, -264.2], [-248.6, -232], 0.035, C.joint, 0.13);
  { const u = -242.4, v = -259.4, y = ground(u, v); box(u - 1.5, u + 1.1, v - 0.3, v + 0.3, y - 0.3, y + 1, C.curb); box(u - 0.12, u + 0.12, v - 0.12, v + 0.12, y + 1, y + 2.5, C.iron); box(u - 0.85, u + 0.85, v - 0.14, v + 0.14, y + 2.4, y + 3.5, C.screen);
    for (const s of [-1, 1]) for (const [a, b, p] of [[-0.6, 0.6, 3.15], [-0.6, 0.3, 2.9], [-0.6, 0.45, 2.65]]) box(u + a, u + b, Math.min(v + s * 0.14, v + s * 0.15), Math.max(v + s * 0.14, v + s * 0.15), y + p, y + p + 0.09, C.amber); wall(u - 1.5, u + 1.1, v - 0.3, v + 0.3, y + 1.6); }
  for (let i = 0; i < 9; i++) { const u = -240 + i * 0.62, v = -257, y = ground(u, v) + 0.08; put(new THREE.TorusGeometry(0.31, 0.035, 5, 7, Math.PI), u, v, y + 0.62, C.steel); if (i < 8) put(new THREE.TorusGeometry(0.31, 0.035, 5, 7, Math.PI).rotateX(Math.PI), u + 0.31, v, y + 0.62, C.steel); }
  for (const u of [-240.31, -234.73]) box(u - 0.035, u + 0.035, -257.035, -256.965, ground(u, -257), ground(u, -257) + 0.72, C.steel);
  wall(-240.4, -234.6, -257.15, -256.85, 1.1);
  for (let u = -252.8; u < -244.4; u += 1.7) g.post(u - O[0], -261.6 - O[1], 0.1, 0.95, C.steel);
  { const u = -235, v = -263, y = ground(u, v); box(u - 0.16, u + 0.16, v - 0.16, v + 0.16, y - 0.2, y + 3.3, C.phone); box(u - 0.17, u + 0.17, v - 0.17, v + 0.17, y + 1.2, y + 1.55, C.white); box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y + 3.3, y + 3.5, '#5aa0ff'); wall(u - 0.16, u + 0.16, v - 0.16, v + 0.16, y + 3); }
  return k.finish();
}

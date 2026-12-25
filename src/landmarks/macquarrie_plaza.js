// landmarks/macquarrie_plaza.js: the plaza between Sweeney Hall and MacQuarrie Hall. Concrete with fields and bands of brick, the big
// sycamore and the redwood in one long bed, an island of round bushes with benches, tables under blue and yellow umbrellas, the
// flagpole, solar lamps, the steps at the corner of Sweeney Hall and the open galleries on its west side.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: four street level pictures of August 2024. Measured (2020 LiDAR): the trees with their heights.
// Inferred: the size and the exact place of the brick fields, beds, tables and benches, and the depth of the galleries.
// Left out: the white building fence of 2024.
import { palette } from '../look.js';
import { circle, placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { shrink } from './san_carlos_walk.js';
import { stoneBin } from './campus_atm_center.js';

const O = [-106, 128], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  floor: palette.path, joint: '#8b8d8c', brick: '#7c534b', grout: '#9a7a6e', curb: '#c6c3ba', soil: '#6a5341', bark: '#7d5a45', wood: '#8a5440', iron: '#2a2e33', blue: '#2350a8', yellow: '#e0a92c', white: '#e8ebe8', gold: '#c9a13d',
  leaf: ['#4c7a3a', '#5e8c44', '#3f6a33'], dry: ['#a3a765', '#8b9a55', '#b5ad74'], canna: ['#4f8a3c', '#639c48', '#3d7434', '#d0813c'], bush: ['#4a6f38', '#567d3f', '#41642f'], red: '#a9462f', dark: '#7e3222', sign: '#b4492f', pylon: '#8f959a',
  panel: '#26324a', step: '#c9c7c0', wall: '#ece8de', shade: '#cfcabf', slab: '#dcdcd4', rail: '#b9c9c2', post: '#eef0ec', glass: '#36424e', lid: '#77706a',
};
const PLAZA = [[-128, 99], [-82.95, 99], [-82.95, 108], [-85.7, 108], [-85.7, 142.1], [-91.5, 142.1], [-91.5, 162.4], [-126.2, 162.4], [-126.2, 159.1], [-128, 159.1]];
const FIELDS = [[-113.2, -101.8, 101.3, 106], [-110.4, -106.4, 109.2, 134.6], [-113, -107, 137.6, 150]];
const BANDS = [[-113.2, -112.82, 106, 137.6], [-113, -112.62, 150, 162.2], [-107.38, -107, 150, 162.2], [-120, -113.2, 121, 121.38], [-112.82, -110.4, 121, 121.38], [-120, -113.2, 135.7, 136.08], [-112.82, -100, 135.7, 136.08], [-120, -104.6, 150, 150.38], [-120, -104.6, 157, 157.38]];
// Beds with a curb: the big trees, the south-east corner at the garage walk, the corner of MacQuarrie Hall.
const BIG = [[-104.8, 111.4], [-102.8, 109.4], [-97.6, 109.4], [-95.8, 111.4], [-95.8, 131.6], [-97.8, 133.6], [-104.8, 133.6]], SOUTH = [[-104.2, 144.2], [-93.4, 144.2], [-93.4, 160.6], [-101.8, 160.6], [-104.2, 157.4]], CORNER = rect(-126.4, -120.6, 101.2, 105.2);
const ISLAND = rect(-119.6, -114.8, 107.6, 112.2), CANNA = rect(-88.3, -85.8, 109, 116.6), LONG = [-90.2, -85.8, 117, 129.4], PYLON = [-118.4, -115.4, 115.4, 117.8];
const TABLES = [[-116.6, 124.4, 'blue'], [-116.6, 130.2, 'blue'], [-91.8, 114, 'blue'], [-93, 125.4, 'blue'], [-103.2, 139.2, 'yellow'], [-99, 140.4, 'blue'], [-105.7, 146.6, 'yellow'], [-105.7, 153.6, 'blue']];
// Benches: [u, v, side to sit on, along v]
const BENCHES = [[-118.4, 106.9, -1], [-116, 106.9, -1], [-114.1, 108.8, 1, 1], [-114.1, 111, 1, 1], [-105.5, 114, -1, 1], [-105.5, 118.4, -1, 1], [-105.5, 125, -1, 1], [-95.1, 115.4, 1, 1], [-95.1, 120, 1, 1]];

export const place = {
  name: 'MacQuarrie plaza',
  paving: [[C.floor, PLAZA], ...FIELDS.map(([a, b, c, d]) => [C.brick, rect(a + 0.4, b - 0.4, c + 0.4, d - 0.4)]), [C.soil, BIG], [C.soil, SOUTH], [C.soil, CORNER], [C.soil, ISLAND], [C.soil, CANNA]].map(([color, ring]) => ({ color, ring: out(ring.length > 4 ? ring : shrink(ring)) })),
  clear: [out([[-131, 93.4], [-82, 93.4], [-82, 162.4], [-131, 162.4]])],
  trees: [[-100.4, 116.4, 0, 15.4, 6.6, '#74894a'], [-101.2, 128.6, 1, 26.6, 4.8, '#41603a'], [-117.2, 109.8, 0, 5, 2.5, '#6f7a45'], [-123.6, 103.2, 0, 8, 3.3, '#8b9245'],
    [-102.2, 148, 0, 10.4, 3, '#7d9b4a'], [-101.6, 156.8, 0, 7.9, 2.4, '#93a67a'], [-96.4, 158.6, 0, 5, 2, '#a3ae8c'], [-96.8, 150.4, 0, 6.2, 2.2, '#8fa277'], [-88, 125.6, 0, 4.3, 1.9, '#587a45']].map(([u, v, ...t]) => [...world(u, v), ...t]),
  seats: [
    [-46.9, 152.37, 1.38, 0.872, 0.538, 1.55], [-44.84, 151.14, 1.348, 0.844, 0.538, 1.55], [-42.04, 151.84, 1.335, 0.831, -1.032, 1.55],
    [-40.91, 153.73, 1.348, 0.841, -1.032, 1.55], [-32.23, 152.04, 1.325, 0.817, 2.109, 1.55], [-29.98, 155.82, 1.328, 0.822, 2.109, 1.55],
    [-26.59, 161.48, 1.366, 0.855, 2.109, 1.55], [-22.35, 147.77, 1.274, 0.767, -1.032, 1.55], [-19.99, 151.72, 1.355, 0.865, -1.032, 1.55],
    [-36.96, 166.98, 1.567, 1.113, 2.109, 1.75], [-35.66, 166.2, 1.567, 1.001, -1.032, 1.75], [-33.99, 171.96, 1.58, 1.108, 2.109, 1.75],
    [-32.68, 171.18, 1.58, 1.023, -1.032, 1.75], [-21, 145.33, 1.282, 0.763, 2.109, 1.75], [-19.7, 144.55, 1.282, 0.781, -1.032, 1.75],
    [-16.19, 155.74, 1.388, 0.872, 2.109, 1.75], [-14.88, 154.96, 1.388, 0.887, -1.032, 1.75], [-17.87, 172.81, 1.349, 0.83, 2.109, 1.75],
    [-16.56, 172.03, 1.349, 0.849, -1.032, 1.75], [-13.65, 171.69, 1.399, 0.879, 2.109, 1.75], [-12.34, 170.91, 1.399, 0.909, -1.032, 1.75],
    [-16.22, 180.45, 1.425, 0.904, 2.109, 1.75], [-14.91, 179.67, 1.425, 0.921, -1.032, 1.75], [-12.63, 186.46, 1.395, 0.876, 2.109, 1.75],
    [-11.32, 185.68, 1.395, 0.894, -1.032, 1.75],
  ],
};

export default function macquarriePlaza(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 67), { rnd, pick } = g, { kit, y0 } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const put = (geo, u, v, y, color, glow) => k.solid(geo.translate(u - O[0], y, v - O[1]), color, glow);
  const wall = (u0, u1, v0, v1, top) => kit.wall(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], -3, top);
  const sheet = (r, ...more) => g.sheet(rect(...r).map(P), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);
  const within = (ring, u, v) => ring.reduce((c, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return (y > v) !== (q > v) && u < (p - x) * (v - y) / (q - y) + x ? !c : c; }, false);
  const beds = [BIG, SOUTH, CORNER, ISLAND, CANNA, rect(...LONG), rect(...PYLON)], brick = [...FIELDS, ...BANDS].map(r => rect(...r));

  // 1. Joints in the concrete, the brick with its courses, two round lids.
  const taken = (p, q) => { const u = p + O[0], v = q + O[1]; return !within(PLAZA, u, v) || beds.some(b => within(b, u, v)) || brick.some(b => within(b, u, v)); };
  for (let u = -125; u < -84; u += 4) line([u, 99.2], [u, 162.2], 0.035, C.joint, 0.06, taken);
  for (let v = 100.6; v < 162; v += 4) line([-126.3, v], [-83.2, v], 0.035, C.joint, 0.075, taken);
  for (const r of [...FIELDS, ...BANDS]) sheet(r, C.brick, 0.085, 1.2);
  for (const [u0, u1, v0, v1] of FIELDS) {
    for (let v = v0 + 0.6; v < v1 - 0.1; v += 0.6) line([u0, v], [u1, v], 0.025, C.grout, 0.1);
    for (let u = u0 + 0.6; u < u1 - 0.1; u += 0.6) line([u, v0], [u, v1], 0.025, C.grout, 0.112);
  }
  for (const [u, v, r] of [[-95.6, 104, 0.55], [-99, 101.4, 0.4], [-116.6, 141, 0.4]]) put(new THREE.CylinderGeometry(r, r, 0.02, 16), u, v, ground(u, v) + 0.09, C.lid);

  // 2. The beds: a low curb round dark soil, low green and dry grass between the trees.
  const curb = (ring, h = 0.16, w = 0.24) => ring.forEach((a, i) => { // each side of the outline as a stone of its own, w wide to the inside
    const b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L, n = Math.ceil(L / 4);
    for (let j = 0; j < n; j++) {
      const p = t => [a[0] + du * L * t, a[1] + dv * L * t], q = t => { const [u, v] = p(t); return [u - dv * w, v + du * w]; }, [s, t] = [j / n, (j + 1) / n], m = p((s + t) / 2);
      k.block([p(s), p(t), q(t), q(s)].map(P), ground(...m) + h, C.curb);
    }
  });
  for (const ring of [BIG, SOUTH, CORNER, ISLAND, CANNA]) { curb(ring); k.lay(ring.map(P), C.soil, 0.09); }
  const grow = (ring, n, make) => { const U = ring.map(p => p[0]), V = ring.map(p => p[1]), [a, b, c, d] = [Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)]; for (let i = 0; i < n; i++) { const u = a + 0.6 + rnd() * (b - a - 1.2), v = c + 0.6 + rnd() * (d - c - 1.2); if (within(ring, u, v)) make(...P([u, v])); } };
  grow(BIG, 70, (u, v) => g.tuft(u, v, 0.4, 0.4, C.leaf, 8)); grow(BIG, 26, (u, v) => g.dome(u, v, 0.4 + rnd() * 0.3, 0.35 + rnd() * 0.2, pick(C.bush)));
  grow(SOUTH, 60, (u, v) => g.tuft(u, v, 0.4, 0.34, C.leaf, 8)); grow(SOUTH, 40, (u, v) => g.dome(u, v, 0.5 + rnd() * 0.35, 0.35 + rnd() * 0.2, pick(C.bush)));
  grow(CORNER, 26, (u, v) => g.dome(u, v, 0.45 + rnd() * 0.3, 0.4 + rnd() * 0.2, pick([...C.bush, '#a8475a'])));
  for (const [u, v, r] of [[-118.4, 109, 0.95], [-116.2, 108.9, 0.9], [-118.2, 111, 0.85], [-116, 111.1, 1], [-117.2, 108.4, 0.6], [-115.4, 110, 0.6]]) g.dome(...P([u, v]), r, r * 1.15, pick(C.bush));
  wall(-119.2, -115.2, 108, 111.8, 1.2);
  for (let v = 109.5; v < 116.4; v += 0.6) for (const u of [-87.7, -86.9, -86.3]) g.tuft(...P([u + rnd() * 0.3, v + rnd() * 0.3]), 0.55, 1.5 + rnd() * 0.5, C.canna, 9);
  for (let i = 0; i < 16; i++) g.tuft(...P([-120.6 + rnd() * 1.8, 114 + rnd() * 5]), 0.7, 1.2, C.dry, 14); // the tall grass at MacQuarrie Hall

  // 3. The long seat wall in front of Sweeney Hall with bushes in it, and the planter with the round sign.
  const box4 = ([u0, u1, v0, v1], h, w) => { for (const r of [[u0, u0 + w, v0, v1], [u1 - w, u1, v0, v1], [u0 + w, u1 - w, v0, v0 + w], [u0 + w, u1 - w, v1 - w, v1]]) k.block(rect(...r).map(P), ground((u0 + u1) / 2, (v0 + v1) / 2) + h, C.curb); sheet([u0 + w, u1 - w, v0 + w, v1 - w], C.soil, h - 0.1); };
  box4(LONG, 0.5, 0.42); box4(PYLON, 0.45, 0.2);
  for (let i = 0; i < 15; i++) g.dome(...P([-88.8 + rnd() * 2.2, 118 + rnd() * 10.4]), 0.5 + rnd() * 0.3, 0.6 + rnd() * 0.4, pick(C.bush), 0.35);
  for (let i = 0; i < 10; i++) g.tuft(...P([-117.9 + rnd() * 2, 115.9 + rnd() * 1.4]), 0.4, 0.7, C.leaf, 9, 0.35);
  { const u = -116.9, v = 116.6, y = ground(u, v); box(u - 0.4, u + 0.4, v - 0.14, v + 0.14, y, y + 2.3, C.pylon); put(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 18).rotateX(Math.PI / 2), u, v, y + 1.95, C.sign); }

  // 4. Tables with fixed seats under umbrellas, benches, bins, the flagpole, lamps with a solar panel.
  const picnic = (u, v, color, y = ground(u, v) + 0.05) => {
    box(u - 0.38, u + 0.38, v - 0.9, v + 0.9, y + 0.7, y + 0.76, color);
    for (const s of [-1, 1]) box(u + s * 0.74 - 0.14, u + s * 0.74 + 0.14, v - 0.9, v + 0.9, y + 0.41, y + 0.46, color);
    for (const t of [-0.6, 0.6]) { box(u - 0.85, u + 0.85, v + t - 0.03, v + t + 0.03, y + 0.33, y + 0.4, C.iron); for (const s of [-0.3, 0.3]) box(u + s - 0.03, u + s + 0.03, v + t - 0.03, v + t + 0.03, y, y + 0.7, C.iron); }
    put(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 5), u, v, y + 1.65, C.iron);
    put(new THREE.ConeGeometry(1.5, 0.62, 8), u, v, y + 2.5, color); put(new THREE.CircleGeometry(1.5, 8).rotateX(Math.PI / 2), u, v, y + 2.18, color);
    wall(u - 0.38, u + 0.38, v - 0.9, v + 0.9, y + 0.76);
  };
  for (const [u, v, color] of TABLES) picnic(u, v, C[color]);
  for (const [u, v, look, side] of BENCHES) g.bench(...P([u, v]), look, { wood: C.wood, iron: C.iron }, !!side);
  for (const [u, v] of [[-92.6, 109.6], [-105.5, 150.3], [-114.2, 127.4], [-93.2, 121.6]]) stoneBin(k, THREE, ...P([u, v]));
  { const u = -107.8, v = 141.4, y = ground(u, v); put(new THREE.CylinderGeometry(0.3, 0.34, 0.3, 12), u, v, y + 0.15, C.curb); put(new THREE.CylinderGeometry(0.05, 0.1, 11, 8), u, v, y + 5.6, C.white); put(new THREE.SphereGeometry(0.14, 8, 6), u, v, y + 11.2, C.gold); wall(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y + 11); }
  const lamp = (u, v, side) => { // the bell hangs to the side 1 or -1 of u, the panel leans to the south
    const y = ground(u, v), tube = (r1, r0, a, b, n, x, color, glow) => put(new THREE.CylinderGeometry(r1, r0, b - a, n), u + x * side, v, y + (a + b) / 2, color, glow);
    tube(0.13, 0.2, -0.2, 0.6, 8, 0, C.iron); tube(0.055, 0.08, 0.5, 5.7, 6, 0, C.iron); box(u + Math.min(0, side * 0.7), u + Math.max(0, side * 0.7), v - 0.02, v + 0.02, y + 4.9, y + 4.95, C.iron);
    tube(0.05, 0.1, 4.7, 4.94, 6, 0.68, C.iron); tube(0.1, 0.28, 4.44, 4.72, 10, 0.68, C.iron); tube(0.2, 0.2, 4.42, 4.45, 10, 0.68, '#fff2ca', 1);
    put(new THREE.BoxGeometry(1.35, 0.06, 0.8).rotateX(0.5), u, v, y + 5.75, C.panel); box(u - 0.14, u + 0.14, v - 0.2, v + 0.02, y + 3.7, y + 4.1, C.pylon); wall(u - 0.14, u + 0.14, v - 0.14, v + 0.14, y + 5);
  };
  for (const l of [[-94, 95, 1], [-112, 95, 1], [-117.6, 153.6, -1], [-94.4, 143.4, -1]]) lamp(...l);

  // 5. The corner of Sweeney Hall: three wide steps to a landing with glass doors, and rails.
  const base = ground(-90.2, 104.5), landing = [0.17, 0.34, 0.51];
  landing.forEach((h, i) => k.block(rect(-90.2 + i * 0.42, -82.9, 101 + i * 0.42, 107.98).map(P), base + h, i % 2 ? C.curb : C.step));
  for (const [u, v] of [[-90.3, 102.6], [-90.3, 106.6]]) {
    const top = u + 1.5, y = base + 0.51; for (const [p, q] of [[u, base], [top, y]]) box(p - 0.03, p + 0.03, v - 0.03, v + 0.03, q - 0.1, q + 0.92, C.iron);
    const L = Math.hypot(1.5, 0.51); put(new THREE.BoxGeometry(L, 0.06, 0.06).rotateZ(Math.atan2(0.51, 1.5)), u + 0.75, v, base + 0.51 / 2 + 0.92, C.iron); wall(u, top, v - 0.05, v + 0.05, y + 0.9);
  }
  box(-83.05, -82.82, 102.4, 107.6, base + 0.5, base + 3.6, C.shade);
  for (const [a, b] of [[102.6, 103.9], [104, 105.3], [105.6, 107.4]]) box(-83.1, -82.9, a, b, base + 0.56, base + 3.1, C.glass);
  box(-83.5, -82.8, 101.3, 102.1, base + 0.5, base + 4.4, '#aebfb3'); // the pale green pier

  // 6. The open galleries of Sweeney Hall: three floors with posts, pale rails and slats, and the doors of the classrooms behind.
  { const h0 = 0.931 - y0, [v0, v1] = [108.15, 142], back = -85.86, front = -87.3, n = 14, bay = (v1 - v0) / n, floors = [4.4, 8.2, 12];
    box(back, back + 0.1, v0, v1, h0 + 4.3, h0 + 15.9, C.wall);
    for (const y of [...floors, 15.85]) { box(front, back, v0, v1, h0 + y - 0.16, h0 + y + 0.12, C.slab); if (y > 5) for (const d of [0.35, 0.55, 0.75, 0.95]) box(front, front + 0.05, v0, v1, h0 + y - d, h0 + y - d + 0.08, C.rail); }
    for (const y of floors) {
      box(front, front + 0.05, v0, v1, h0 + y + 0.2, h0 + y + 1.02, C.rail); box(front - 0.02, front + 0.07, v0, v1, h0 + y + 1.06, h0 + y + 1.13, C.post);
      for (const v of [v0, v1 - 0.05]) box(front, back, v, v + 0.05, h0 + y + 0.2, h0 + y + 1.1, C.rail);
      for (let i = 0; i < n; i++) { const v = v0 + bay * (i + 0.5); if (i % 3 === 1) box(back - 0.05, back, v - 0.55, v + 0.55, h0 + y + 0.12, h0 + y + 2.3, C.glass); else box(back - 0.05, back, v - 0.9, v + 0.9, h0 + y + 1.3, h0 + y + 2.5, C.glass);
        if (i % 2) put(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 8), -86.6, v, h0 + y + 3.6, '#fff2ca', 0.8); }
    }
    for (let i = 0; i <= n; i++) box(front - 0.02, front + 0.07, v0 + (v1 - v0 - 0.08) * i / n, v0 + (v1 - v0 - 0.08) * i / n + 0.08, h0 + 4.3, h0 + 15.9, C.post);
  }

  // 7. The red lattice wall beside the south stair of Sweeney Hall.
  { const v = 141.6, y = ground(-95, v); box(-98.4, -91.6, v, v + 0.16, y - 0.3, y + 1.9, C.red); wall(-98.4, -91.6, v, v + 0.16, y + 1.9); for (let u = -98.2; u < -91.9; u += 0.42) for (let j = 0; j < 4; j++) box(u, u + 0.24, v - 0.012, v + 0.172, y + 0.25 + j * 0.4, y + 0.49 + j * 0.4, C.dark); }
  return k.finish();
}

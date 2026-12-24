// landmarks/clark_walks.js: the ground around Clark Hall: the plaza in front of the entrance with its beds and the raised planter,
// the terrace with umbrella tables, the grove with ivy, hedges and benches, and the walk on the east side with the bike yard.
//
// Campus frame: u to the east-north-east, v to the south-south-east. The front of the entrance stands at v -129, the south
// face of the building at v -131.7, its east end at u -3.3.
// Photos seen: twelve street level pictures of July and August 2024, and the campus overhead map for the outlines of the beds.
// Measured (2020 LiDAR): the trees and their heights, five of the umbrellas, the hedges round the bike yard, the shelter.
// Inferred: the plants between the pictures, the inside of the bike yard, the small ramp at the east end.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { shrink } from './san_carlos_walk.js';

const COS = 0.8585, SIN = 0.5128, at = (u, v) => [COS * u + SIN * v, -SIN * u + COS * v];
const world = ring => ring.map(p => at(...p)), rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const WALK = '#c6c2b8', BARK = '#8c6b52', EARTH = '#7b6048';
const FLOORS = [ // four corners each; no two overlap. The number is the size of the pieces, small where the ground is uneven
  [WALK, [[-97, -128.9], [-75, -128.9], [-75, -118.4], [-97, -120.2]]], [WALK, [[-75, -128.9], [-61, -128.9], [-61, -112.4], [-75, -118.4]]], [WALK, rect(-61, -45.4, -125, -122.2), 0.5], [WALK, rect(-61, -45.4, -128.9, -125)],
  [WALK, rect(-61, -59.2, -122.2, -115.5), 0.5], [WALK, rect(-51.6, -45.4, -122.2, -117), 0.5], [WALK, [[-51.6, -117], [-45.4, -117], [-45.4, -115.5], [-53.2, -115.5]]], [WALK, [[-61, -115.5], [-45.4, -115.5], [-45.4, -110.4], [-61.3, -110.4]]],
  [WALK, [[-97, -120.2], [-75, -118.4], [-73.9, -111.8], [-86.7, -118.4]]], [WALK, [[-75, -118.4], [-61, -112.4], [-61.9, -104.4], [-73.9, -111.8]], 0.5], [WALK, [[-61.3, -110.4], [-55.4, -110.4], [-55.4, -97], [-63, -97]], 0.8],
  [WALK, rect(-45.4, -11.6, -131.6, -124.8)], [WALK, rect(-11.6, 1.2, -127.6, -124.8)], [WALK, rect(-45.4, 1.2, -113.6, -110.4)], [WALK, rect(-18.9, -14, -124.8, -113.6)],
  [WALK, rect(1.2, 7.4, -196, -110.4)], [WALK, rect(-17, 1.2, -181, -178.2)],
  [EARTH, rect(-45.4, -18.9, -124.8, -113.6)], [EARTH, rect(-14, -4.2, -124.8, -113.6)], [WALK, rect(-4.2, 1.2, -124.8, -113.6)],
  [BARK, [[-11.6, -139], [1.2, -139], [1.2, -127.6], [-11.6, -127.6]]], [EARTH, rect(-4.4, 1.2, -178.2, -148)], [EARTH, rect(-17, -4.4, -178.2, -174.4)],
  [BARK, [[-97, -146], [-90.4, -146], [-90.4, -128.9], [-97, -128.9]]], [BARK, rect(-90.4, -82.8, -139.2, -128.9)],
  [WALK, rect(-17, -1.6, -191.6, -184)], [EARTH, rect(-18, 1.2, -184, -181)], [WALK, rect(-1.6, 1.2, -191.6, -184)], [WALK, rect(-1.2, 1.2, -148, -139)], [EARTH, rect(-18, 1.2, -193, -191.6)],
];
const WELLS = [ // beds let into the paving, drawn over it
  [[-98.6, -127.2], [-92, -127.6], [-90.4, -121.8], [-97.6, -121.2]], rect(-88, -81.8, -126, -121.6), rect(-70.4, -64.4, -125.2, -120.4),
];
const PLANTER = [[-59.2, -122.2], [-51.6, -122.2], [-51.6, -117], [-53.2, -115.5], [-59.2, -115.5]];
const MULBERRY = '#5f933e', ASH = '#8f9c4b', DARK = '#4f7a3a';
const TREES = [
  ...[[-43.8, 9.4], [-38.6, 9], [-33.4, 8.3], [-28.4, 7.8], [-23.4, 9], [-12, 9.2], [-6.6, 8.2]].map(([u, h]) => [u, -115.9, 0, h, 2.9, MULBERRY]),
  ...[[-41.2, 9.6], [-35.4, 9.2], [-29.6, 7.8], [-20.6, 9.6], [-12.4, 8.2], [-6.4, 7]].map(([u, h]) => [u, -120.4, 0, h, 2.8, MULBERRY]),
  [-55.4, -118.9, 0, 5.6, 2, ASH], [-67.4, -122.8, 0, 5.3, 2, ASH], [-84.9, -123.8, 0, 4.6, 2, ASH], [-94.6, -124.6, 0, 5, 2.1, '#6b8f3d'], [-93.4, -133.6, 0, 4.4, 1.9, '#8a7a45'],
  [0.2, -155.6, 0, 9.1, 3, ASH], [0, -163.8, 0, 7.8, 2.8, DARK], [-1.6, -171.6, 0, 8.8, 3.4, DARK], [-5.6, -176.2, 0, 8.4, 3.2, DARK], [8.6, -141.6, 0, 9.8, 3.6, DARK],
];
const TABLES = [[-41, -129.1], [-37.3, -129.1], [-33.6, -129.1], [-29.9, -129.1], [-26.2, -129.1], [-22.5, -129.1]], BLUE = [[-38.2, -122.9], [-32.6, -122.9], [-24.8, -122.9]];
const BENCHES = [-42, -36, -30.8, -21.4, -9.6];
const FELLED = [[-1.6, -171.3], [-40.5, -116]]; // old trees on open ground: a spot of lawn under the bed keeps the random order of trees.js

export const place = {
  name: 'Clark Hall gardens',
  paving: [...FLOORS.map(([color, ring]) => ({ color, ring: world(shrink(ring)) })), ...FELLED.map(([u, v]) => ({ color: palette.grass, ring: world(rect(u - 1, u + 1, v - 1, v + 1)) }))],
  clear: [world(rect(-99, 1.2, -132, -110.4)), world(rect(-97, -82.8, -146, -128.9)), world(rect(-3.2, 9.4, -196, -110.4)), world(rect(-18, 1.2, -193, -174.4))],
  trees: TREES.map(([u, v, ...t]) => [...at(u, v), ...t]),
  seats: [
    [-100.52, -89.84, 0.673, 0.211, 1.609, 0.46], [-101.37, -88.93, 0.673, 0.219, 0.038, 0.46], [-102.28, -89.77, 0.673, 0.215, -1.532, 0.46],
    [-101.43, -90.69, 0.673, 0.207, -3.103, 0.46], [-97.35, -91.74, 0.634, 0.17, 1.609, 0.46], [-98.19, -90.83, 0.634, 0.181, 0.038, 0.46],
    [-99.1, -91.67, 0.634, 0.177, -1.532, 0.46], [-98.26, -92.58, 0.634, 0.167, -3.103, 0.46], [-94.17, -93.64, 0.616, 0.159, 1.609, 0.46],
    [-95.01, -92.72, 0.616, 0.158, 0.038, 0.46], [-95.93, -93.57, 0.616, 0.152, -1.532, 0.46], [-95.08, -94.48, 0.616, 0.154, -3.103, 0.46],
    [-90.99, -95.53, 0.603, 0.138, 1.609, 0.46], [-91.84, -94.62, 0.603, 0.145, 0.038, 0.46], [-92.75, -95.47, 0.603, 0.148, -1.532, 0.46],
    [-91.91, -96.38, 0.603, 0.142, -3.103, 0.46], [-87.82, -97.43, 0.585, 0.125, 1.609, 0.46], [-88.66, -96.52, 0.585, 0.126, 0.038, 0.46],
    [-89.57, -97.36, 0.585, 0.125, -1.532, 0.46], [-88.73, -98.28, 0.585, 0.123, -3.103, 0.46], [-84.64, -99.33, 0.587, 0.129, 1.609, 0.46],
    [-85.48, -98.42, 0.587, 0.129, 0.038, 0.46], [-86.4, -99.26, 0.587, 0.124, -1.532, 0.46], [-85.55, -100.17, 0.587, 0.129, -3.103, 0.46],
    [-94.94, -85.95, 0.803, 0.336, 1.609, 0.46], [-95.78, -85.04, 0.803, 0.366, 0.038, 0.46], [-96.7, -85.89, 0.803, 0.349, -1.532, 0.46],
    [-95.85, -86.8, 0.803, 0.319, -3.103, 0.46], [-90.13, -88.83, 0.672, 0.203, 1.609, 0.46], [-90.98, -87.91, 0.672, 0.219, 0.038, 0.46],
    [-91.89, -88.76, 0.672, 0.221, -1.532, 0.46], [-91.04, -89.67, 0.672, 0.205, -3.103, 0.46], [-83.43, -92.83, 0.595, 0.134, 1.609, 0.46],
    [-84.28, -91.91, 0.595, 0.138, 0.038, 0.46], [-85.19, -92.76, 0.595, 0.14, -1.532, 0.46], [-84.35, -93.67, 0.595, 0.131, -3.103, 0.46],
    [-93.91, -75.31, 0.44, -0.028, -2.603, 1.55], [-88.76, -78.39, 0.401, -0.069, -2.603, 1.55], [-84.29, -81.06, 0.364, -0.106, -2.603, 1.55],
    [-76.22, -85.88, 0.233, -0.232, -2.603, 1.55], [-66.09, -91.93, 0.102, -0.36, -2.603, 1.55], [-109, -69.57, 0.646, 0.084, -2.603, 2],
    [-106.51, -71.06, 0.646, 0.074, -2.603, 2],
  ],
};

export default function clarkWalks(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, at, Math.atan2(SIN, COS)), { ground, add, quad, solid, line, block, box, kit, finish } = k;
  const C = {
    joint: '#99958b', ivy: ['#47733a', '#5b8a45', '#6f9c50'], hedge: '#4a6a33', hedgeTop: '#658542', gold: '#858433', goldTop: '#a8a044', green: ['#4f7f3a', '#66953f', '#44702f'], sage: ['#8f9f86', '#a4ae96', '#7c8f77'], rose: ['#6f8a4a', '#7d9654', '#5d7a42'],
    straw: ['#8a6a4e', '#9b7c58', '#77604a'], concrete: '#c1bcb0', cap: '#d2cdc1', rail: '#e6e4de', iron: '#24282c', wood: '#96714c', cloth: '#f5f3ec', metal: '#30353a', mesh: '#454b51', blue: '#2f57b0', pipe: '#2a4fb0',
    yellow: '#e0b52c', steel: '#aeb3b5', navy: '#26365c', white: '#efeee8', red: '#c8372c', rock: '#4b4641', bed: '#8c6b52', limb: '#8d7a66', dumpster: '#2f8f45', dumpsterDark: '#23703a', glass: '#b9c6c8', gravel: '#b3aea3',
  };
  const UP = [0, 1, 0];
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
  const dome = (u, v, r, h, color, lift = 0) => solid(new THREE.SphereGeometry(r, 7, 2, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, h / r, 1).translate(u, ground(u, v) + 0.03 + lift, v), color);
  const sheet = ([a, b, c, d], color, lift, bump = 0, size = 1.5) => { // a floor in pieces, so that it follows the ground
    const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), n = Math.ceil(Math.max(len(a, b), len(d, c)) / size), m = Math.ceil(Math.max(len(a, d), len(b, c)) / size), out = [];
    const p = (i, j) => { const s = i / n, t = j / m, q = h => (a[h] + (b[h] - a[h]) * s) * (1 - t) + (d[h] + (c[h] - d[h]) * s) * t, u = q(0), v = q(1); return [u, ground(u, v) + lift + (bump && i % n && j % m ? bump : 0), v]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push(...quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)));
    add(out, color, UP);
  };
  const ivy = (u0, u1, v0, v1) => { // a low green cover with loose leaves on it
    sheet(rect(u0, u1, v0, v1), C.ivy[0], 0.104, 0.15);
    const out = C.ivy.map(() => []);
    for (let i = 0; i < (u1 - u0) * (v1 - v0) * 3.6; i++) {
      const u = u0 + rnd() * (u1 - u0), v = v0 + rnd() * (v1 - v0), y = ground(u, v) + 0.2 + rnd() * 0.08, a = rnd() * 6.3, r = 0.16 + rnd() * 0.12, q = (t, h) => [u + Math.cos(a + t) * r, y + h, v + Math.sin(a + t) * r];
      out[i % 3].push([q(0, 0.05), q(2, 0), q(4.1, 0.03)]);
    }
    out.forEach((t, i) => add(t, C.ivy[i], UP));
  };
  const hedge = (u0, u1, v0, v1, h, side = C.hedge, top = C.hedgeTop) => { // clipped, in stretches that follow the ground
    const alongV = v1 - v0 > u1 - u0, L = alongV ? v1 - v0 : u1 - u0, n = Math.ceil(L / 3);
    for (let i = 0; i < n; i++) {
      const a = L * i / n, b = L * (i + 1) / n, r = alongV ? rect(u0, u1, v0 + a, v0 + b) : rect(u0 + a, u0 + b, v0, v1), y = ground((r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2) + h + (rnd() - 0.5) * 0.08;
      block(r, y, side); add(quad(...r.map(([p, q]) => [p, y + 0.012, q])), top, UP);
    }
  };
  const tuft = (u, v, r, h, colors, n = 12) => { // long narrow leaves out of one point
    const y = ground(u, v), out = colors.map(() => []);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + u, c = Math.cos(a), s = Math.sin(a), w = 0.05, f = 0.6 + 0.4 * rnd(); out[i % colors.length].push([[u - s * w, y, v + c * w], [u + c * r * f, y + h * (1.2 - f * 0.5), v + s * r * f], [u + s * w, y, v - c * w]]); }
    out.forEach((t, i) => { add(t, colors[i], UP); add(t, colors[i], [0, -1, 0]); });
  };
  const rail = (a, b, h, color, bars, step) => { // posts and bars; the kit stops people at it
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), alongU = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), y0 = ground(...a), y1 = ground(...b), y = (y0 + y1) / 2, [mu, mv] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (let i = 0; i <= n; i++) { const t = i / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; box(u, v, 0.05, 0.05, ground(u, v) - 0.1, y + h, color); }
    for (const q of bars) box(mu, mv, alongU ? L : 0.045, alongU ? 0.045 : L, y + q - 0.045, y + q, color);
    kit.wall(Math.min(a[0], b[0]) - 0.04, Math.max(a[0], b[0]) + 0.04, Math.min(a[1], b[1]) - 0.04, Math.max(a[1], b[1]) + 0.04, -2, y + h);
  };
  const post = (u, v, r, h, color) => { const y = ground(u, v); solid(new THREE.CylinderGeometry(r, r, h + 0.2, 8).translate(u, y + h / 2 - 0.1, v), color); kit.wall(u - r, u + r, v - r, v + r, -2, y + h); };
  const armLamp = (u, v, du, dv) => {
    const y = ground(u, v);
    box(u, v, 0.13, 0.13, y - 0.2, y + 4, C.iron); box(u + du * 0.4, v + dv * 0.4, 0.2 + Math.abs(du) * 0.8, 0.2 + Math.abs(dv) * 0.8, y + 4, y + 4.1, C.iron);
    kit.wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, -2, y + 4);
  };

  // 1. Floors, just over the walks of the map, and their joints; the beds let into the plaza, with boulders and a stone slab.
  for (const [color, ring, size] of FLOORS) sheet(ring, color, 0.082, 0, size);
  const inBox = ([a, b, c, d]) => (u, v) => u > a && u < b && v > c && v < d, tight = [[-99, -90, -127.8, -121], [-88.1, -81.7, -126.1, -121.5], [-70.5, -64.3, -125.3, -120.3], [-59.4, -51.5, -122.4, -115.4]].map(inBox), skip = (u, v) => tight.some(f => f(u, v));
  for (let u = -94; u < -47; u += 4.6) line([u, -128.8], [u, u < -75 ? -119.6 : u < -61 ? -118.4 + (u + 75) * 0.43 : -112.1], 0.04, C.joint, 0.098, skip);
  for (const v of [-124.6, -120.4]) line([-96.8, v], [-46.8, v], 0.04, C.joint, 0.113, skip);
  line([-60.8, -115], [-46.8, -115], 0.04, C.joint, 0.113, skip);
  for (let u = -44; u < 1; u += 4.6) { line([u, u < -11.6 ? -131.5 : -127.5], [u, -124.9], 0.04, C.joint, 0.098); line([u, -113.5], [u, -110.5], 0.04, C.joint, 0.098); }
  for (let v = -194; v < -111; v += 3.6) line([1.3, v], [7.3, v], 0.04, C.joint, 0.098);
  line([4.3, -195.8], [4.3, -110.6], 0.04, C.joint, 0.113);
  WELLS.forEach(ring => sheet(ring, C.bed, 0.106));
  for (const [u, v, r] of [[-96.4, -123.2, 0.42], [-95.2, -122.6, 0.36], [-93.6, -122.8, 0.4]]) solid(new THREE.IcosahedronGeometry(r, 0).scale(1.2, 0.85, 1).translate(u, ground(u, v) + r * 0.5, v), C.rock);
  solid(new THREE.BoxGeometry(1.5, 0.14, 0.7).rotateZ(0.4).translate(-68.6, ground(-68.6, -121.6) + 0.42, -121.6), C.cap);
  stoneBin(k, THREE, -63.7, -124.4); stoneBin(k, THREE, -59.9, -124.6);

  // 2. The raised planter before the entrance, with low shrubs. Its wall is a seat.
  const top = Math.min(...PLANTER.map(p => ground(...p))) + 0.62;
  block(PLANTER, top, C.concrete);
  add(k.fill(PLANTER.map(([u, v]) => [u + (u < -55 ? 0.32 : -0.32), v + (v < -119 ? 0.32 : -0.32)])).map(t => t.map(([u, v]) => [u, top + 0.02, v])), C.bed, UP);
  for (let u = -58.4; u < -52; u += 0.95) for (let v = -121.4; v < -115.9; v += 0.95) if (!(u > -53.4 && v > -117) && Math.hypot(u + 55.4, v + 118.9) > 0.5) solid(new THREE.SphereGeometry(0.62, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(u + rnd() * 0.3, top + 0.02 + 0.12 * rnd(), v + rnd() * 0.3), pick(C.rose));
  { // the bed round the south-west tower and its low wall
    const y = ground(-90, -128.8) + 0.42;
    block(rect(-93.6, -80.4, -128.95, -128.6), y, C.concrete);
    for (let i = 0; i < 24; i++) { const u = -96 + rnd() * 12.5, v = u < -90.6 ? -144.6 + rnd() * 14.6 : -138 + rnd() * 8; if (Math.hypot(u + 93.4, v + 133.6) > 1) dome(u, v, 0.6 + rnd() * 0.3, 0.6 + rnd() * 0.4, rnd() > 0.85 ? '#9a4d3a' : pick(C.green)); }
  }

  // 3. The terrace and the grove.
  const table = (u, v, dark) => {
    const y = ground(u, v) + 0.05, r = dark ? 0.6 : 0.62, reach = 0.98;
    solid(new THREE.CylinderGeometry(r, r, 0.05, 12).translate(u, y + 0.74, v), dark ? C.metal : C.blue); solid(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6).translate(u, y + 0.37, v), C.metal);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.5, c = Math.cos(a), s = Math.sin(a), put = (w, h, d, out, up, col) => solid(new THREE.BoxGeometry(w, h, d).rotateY(-a).translate(u + c * out, y + up, v + s * out), col);
      put(0.44, 0.04, 0.46, reach, 0.44, dark ? C.mesh : C.blue); put(0.05, 0.44, 0.05, reach, 0.22, C.metal);
      if (dark) put(0.04, 0.44, 0.46, reach + 0.23, 0.68, C.mesh); else put(reach, 0.05, 0.05, reach / 2, 0.08, C.metal);
    }
    if (dark) { solid(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 5).translate(u, y + 1.53, v), C.cloth); solid(new THREE.ConeGeometry(1.3, 0.42, 8).translate(u, y + 2.38, v), C.cloth); solid(new THREE.CircleGeometry(1.3, 8).rotateX(Math.PI / 2).translate(u, y + 2.17, v), '#d9d5cb'); }
    kit.wall(u - 0.42, u + 0.42, v - 0.42, v + 0.42, -2, y + 0.76);
  };
  for (const [u, v] of TABLES) table(u, v, true);
  for (const [u, v] of BLUE) table(u, v, false);
  ivy(-45.3, -19, -118.4, -113.7); ivy(-13.9, -4.3, -118.4, -115.2);
  hedge(-44.6, -19.3, -119.4, -118.5, 1.05); hedge(-13.6, -4.6, -119.4, -118.5, 1.05); hedge(-13.6, -5, -124.4, -123.6, 0.9);
  hedge(-51.4, -20, -110.2, -109.2, 0.95);
  for (let u = -13; u < -5; u += 1.6) { tuft(u, -114.3, 0.55, 0.5, C.sage, 9); dome(u + 0.8, -122, 0.7, 0.8, pick(C.green)); }
  rail([-19, -122.6], [-19, -119.6], 0.95, C.rail, [0.5, 0.95], 1.7); rail([-13.8, -122.6], [-13.8, -120.6], 0.95, C.rail, [0.5, 0.95], 1.7);
  for (const u of BENCHES) { // wood on black iron, looking to the walk
    const v = -112.95, y = ground(u, v) + 0.05;
    for (let i = 0; i < 4; i++) box(u, v + 0.2 - i * 0.13, 1.85, 0.115, y + 0.4, y + 0.45, C.wood);
    for (let i = 0; i < 3; i++) box(u, v - 0.28 - i * 0.03, 1.85, 0.045, y + 0.53 + i * 0.13, y + 0.645 + i * 0.13, C.wood);
    for (const e of [-0.86, 0.86]) { box(u + e, v + 0.2, 0.06, 0.06, y - 0.1, y + 0.64, C.iron); box(u + e, v - 0.33, 0.06, 0.07, y - 0.1, y + 0.94, C.iron); box(u + e, v - 0.06, 0.07, 0.6, y + 0.62, y + 0.67, C.iron); }
    kit.prism(rect(u - 0.95, u + 0.95, v - 0.4, v + 0.26), y - 0.5, y + 0.47);
  }
  { // the map pillar and a bin at the south-east corner
    const u = -2.8, v = -113.1, y = ground(u, v);
    box(u, v, 0.95, 1.1, y - 0.2, y + 0.35, C.concrete); box(u, v, 0.55, 0.75, y + 0.35, y + 2.6, C.navy); box(u, v, 0.8, 1, y + 2.6, y + 2.75, C.cap);
    for (const s of [-1, 1]) { box(u + s * 0.285, v, 0.02, 0.55, y + 1.5, y + 2.2, '#8fa9b8'); for (let i = 0; i < 5; i++) box(u + s * 0.285, v, 0.02, 0.45 - (i % 3) * 0.08, y + 0.75 + i * 0.12, y + 0.79 + i * 0.12, C.white); }
    kit.wall(u - 0.48, u + 0.48, v - 0.55, v + 0.55, -2, y + 2.7); stoneBin(k, THREE, -1.1, -113.4);
  }

  // 4. The bed at the south-east tower, gold hedges, water pipes, a hydrant, and the walk along it to the terrace.
  hedge(-7.4, -2.6, -129.6, -128.5, 0.8, C.gold, C.goldTop); hedge(-1.4, -0.3, -138.4, -131.4, 0.95, C.gold, C.goldTop); hedge(-6.4, -1.4, -132.4, -131.4, 0.95, C.gold, C.goldTop);
  for (let i = 0; i < 13; i++) tuft(-0.2 + rnd() * 1.1, -138.4 + i * 0.8, 0.5, 0.5, i % 3 ? C.sage : C.green, 9);
  for (const [u, v] of [[-3.4, -134.6], [-2.6, -137], [-4.4, -130.4], [-9.4, -129.4], [-7.4, -130.6]]) tuft(u, v, 0.8, 0.95, C.straw, 14);
  for (const [v, h] of [[-129.4, 0.95], [-128.6, 0.95]]) post(-1, v, 0.09, h, C.pipe);
  box(-1, -129, 0.2, 1.3, ground(-1, -129) + 0.8, ground(-1, -129) + 1, C.pipe); box(-1, -129, 0.36, 0.2, ground(-1, -129) + 0.7, ground(-1, -129) + 1.15, C.pipe);
  post(0.4, -132.6, 0.14, 0.62, C.yellow); box(0.4, -132.6, 0.42, 0.14, ground(0.4, -132.6) + 0.36, ground(0.4, -132.6) + 0.5, C.yellow);
  rail([-11.4, -124.9], [0.4, -124.9], 0.95, C.rail, [0.5, 0.95], 1.9); rail([-11.4, -127.5], [-1.6, -127.5], 0.95, C.rail, [0.95], 1.9);
  armLamp(0.6, -123.6, 1, 0); armLamp(8.2, -133, -1, 0); armLamp(8.2, -170, -1, 0);

  // 5. The east side: a low ramp with rails along the end of the building, then ivy under the trees.
  const R = { u0: -2.9, u1: -1.3, a: -139.6, b: -146.4, end: -149 }, low = ground(-2.1, R.a) + 0.05, high = low + 0.5;
  block(rect(R.u0, R.u1, R.end, R.b), high, C.concrete, { walk: false }); kit.box(R.u0, R.u1, R.end, R.b, -2, high); kit.ramp(R.u0, R.u1, R.b, R.a, high, low, 'v');
  add(quad([R.u0, high, R.b], [R.u1, high, R.b], [R.u1, low, R.a], [R.u0, low, R.a]), C.cap, UP);
  add([[[R.u1, low - 0.4, R.a], [R.u1, low, R.a], [R.u1, high, R.b]], [[R.u1, low - 0.4, R.a], [R.u1, high, R.b], [R.u1, low - 0.4, R.b]]], C.concrete, [1, 0, 0]);
  for (const h of [0.5, 0.95]) { const L = Math.hypot(R.a - R.b, high - low); solid(new THREE.BoxGeometry(0.045, 0.045, L).rotateX(Math.atan2(high - low, R.a - R.b)).translate(R.u1 - 0.05, (low + high) / 2 + h, (R.a + R.b) / 2), C.rail); box(R.u1 - 0.05, (R.b + R.end) / 2, 0.045, R.b - R.end, high + h - 0.045, high + h, C.rail); }
  for (let i = 0; i <= 5; i++) { const v = R.a + (R.end - R.a) * i / 5, y = v < R.b ? high : low + (high - low) * (R.a - v) / (R.a - R.b); box(R.u1 - 0.05, v, 0.05, 0.05, y - 0.1, y + 0.95, C.rail); }
  kit.wall(R.u1 - 0.1, R.u1, R.end, R.a, -2, high + 0.95);
  ivy(-2.9, 1.1, -177.9, -150.2); ivy(-16.8, -4.5, -178, -176.4);

  // 6. The bike yard between black fences and hedges, the bollards, a bus shelter and a container beside it.
  const Y = [-15.8, -2.6, -191, -184.6], fence = (a, b) => {
    rail(a, b, 2.1, C.iron, [0.2, 1.95], 2.4);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L, y = (ground(...a) + ground(...b)) / 2, out = [];
    for (let t = 0.16; t < L; t += 0.16) { const p = (s, h) => [a[0] + du * (t + s), y + h, a[1] + dv * (t + s)]; out.push(...quad(p(-0.014, 0.05), p(0.014, 0.05), p(0.014, 2.1), p(-0.014, 2.1))); }
    add(out, C.iron, [-dv, 0, du]); add(out, C.iron, [dv, 0, -du]);
  };
  fence([Y[0], Y[2]], [Y[1], Y[2]]); fence([Y[0], Y[3]], [Y[1], Y[3]]); fence([Y[0], Y[2]], [Y[0], Y[3]]); fence([Y[1], Y[2]], [Y[1], -188.9]); fence([Y[1], -186.7], [Y[1], Y[3]]);
  for (let u = -14.6; u < -4; u += 1.1) { // bike hoops inside
    const y = ground(u, -188.6) + 0.05;
    solid(new THREE.TorusGeometry(0.36, 0.03, 3, 7, Math.PI).rotateY(Math.PI / 2).translate(u, y + 0.5, -188.6), C.steel);
    for (const s of [-0.36, 0.36]) box(u, -188.6 + s, 0.05, 0.05, y - 0.1, y + 0.5, C.steel);
  }
  kit.wall(-14.8, -4.4, -189, -188.2, -2, ground(-9, -188.6) + 0.85);
  hedge(-17.6, -1.7, -192.8, -191.7, 1); hedge(-17.6, -1.7, -183.9, -182.9, 0.85); hedge(-1.5, -0.4, -192.8, -189.6, 1);
  post(1, -193.6, 0.1, 1.25, C.yellow); post(-1.6, -193.8, 0.1, 1.25, C.yellow);
  for (const u of [1.7, 3.6, 5.5]) post(u, -194.4, 0.09, 0.95, C.steel);
  { // a sign at the corner of the yard: plain blue over a red disc
    const u = 0.4, v = -192.2, y = ground(u, v);
    box(u, v, 0.06, 0.06, y - 0.2, y + 2.7, C.steel); box(u, v - 0.045, 0.5, 0.03, y + 2.15, y + 2.7, C.blue); box(u, v - 0.045, 0.62, 0.03, y + 1.45, y + 2.08, C.white);
    solid(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 14).rotateX(Math.PI / 2).translate(u, y + 1.77, v - 0.07), C.red); box(u, v - 0.095, 0.36, 0.02, y + 1.72, y + 1.82, C.white); kit.wall(u - 0.08, u + 0.08, v - 0.08, v + 0.08, -2, y + 2.7);
  }
  { // the shelter
    const u = 8.7, v = -178.4, y = ground(u, v);
    box(u, v, 1.7, 4.6, y + 2.25, y + 2.4, C.steel);
    for (const p of [-0.75, 0.75]) for (const q of [-2.2, 0, 2.2]) box(u + p, v + q, 0.07, 0.07, y - 0.2, y + 2.25, C.steel);
    box(u + 0.75, v, 0.03, 4.3, y + 0.35, y + 2, C.glass); for (const q of [-2.2, 2.2]) box(u, v + q, 1.4, 0.03, y + 0.35, y + 2, C.glass);
    box(u + 0.45, v, 0.4, 3.4, y + 0.4, y + 0.46, C.metal);
    kit.wall(u + 0.68, u + 0.82, v - 2.25, v + 2.25, -2, y + 2.2); for (const q of [-2.2, 2.2]) kit.wall(u - 0.75, u + 0.75, v + q - 0.05, v + q + 0.05, -2, y + 2.2);
    stoneBin(k, THREE, 7.6, -174.9);
  }
  { // the container
    const u = 9, v = -188, y = ground(u, v) + 0.05;
    block(rect(u - 1.15, u + 1.15, v - 2.9, v + 2.9), y + 2.1, C.dumpster, { walk: false, foot: y + 0.18 }); box(u, v, 2, 5.4, y - 0.1, y + 0.2, C.dumpsterDark);
    add(quad(...rect(u - 1.05, u + 1.05, v - 2.8, v + 2.8).map(([p, q]) => [p, y + 2.115, q])), C.dumpsterDark, UP);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(u + s * 1.17, v - 2.8 + i * 0.7, 0.06, 0.1, y + 0.2, y + 2.05, C.dumpsterDark);
    kit.wall(u - 1.2, u + 1.2, v - 2.95, v + 2.95, -2, y + 2.1);
  }

  // Limbs of the grove, up into the crowns of the trees in `place`.
  for (const [u, v, , h, , color] of TREES) if (color === MULBERRY) for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + u, L = h * 0.24, lean = 0.75 + (i % 2) * 0.15;
    solid(new THREE.CylinderGeometry(0.07, 0.13, L, 5, 1, true).translate(0, L / 2, 0).rotateZ(-lean).rotateY(-a).translate(u, ground(u, v) + h * 0.17, v), C.limb);
  }
  return finish();
}

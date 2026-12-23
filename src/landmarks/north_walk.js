// landmarks/north_walk.js: the 9th Street walk from the Student Union to Boyce Gate at E San Fernando Street, with its lawns,
// trees, lamps and benches, the blue steel sculpture with the picnic tables behind it, and the rust-brown steel sculpture.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east. The walk runs along v.
// Measured (2020 LiDAR): most trees and palms with their heights, the lamps of the west lawn, the picnic tables, the hedges, the
// place and height of the rust-brown sculpture. The map gives the lawns and the slab under it.
// Photos seen: six street level pictures (August 2024), solved for their camera against the building corners, which give the
// blue sculpture (about 1 m), the palms, lamps, benches and paving beside the Service Building, and the red trees; Mapillary
// pictures of 15 November 2022 of the lawns; a 2005 Wikimedia Commons picture of the gate.
// Inferred: the lamps south of the lawns and between the ones that LiDAR hit, the exact curves of both sculptures, the backs of the plates, the
// pattern of the darker slabs. The banners are plain. Two map walks cross the cypresses and the ramp of the Service Building;
// the trees stand up to 2.5 m from their measured place to keep the first one open.
import { palette } from '../look.js';
import { placeKit, circle } from './place_kit.js';
import { stoneBin } from './campus_atm_center.js';
import { stoneBench } from './service_building.js';

const world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const C = {
  walk: '#cfc8b8', dark: '#b1aca1', joint: '#99938a', slab: '#c6c3ba', asphalt: '#8f8c87', dirt: '#b39f82', gravel: '#bba98a', mulch: '#8b6d50',
  pole: '#23272b', panel: '#8e979c', banner: '#e6e4dc', stripe: '#2b4f9c', lamp: '#fff2ca', blue: '#2352b8', blueDark: '#1b4196', rust: '#74402f', rustDark: '#5f3427',
  concrete: '#c3bcad', leg: '#24479b', plank: '#3b3536', hedge: '#4b7a3a', hedgeTop: '#648f48', post: '#b9b7ae', yellow: '#dcae3c',
};
// The walk of the map is 5 m wide around this line. The new paving covers all of it, up to the plaza of the Student Union.
const MIDDLE = v => 221.3 + (v + 247.6) * 0.01088, WEST = v => MIDDLE(v) - 2.65;
const TREE_ROW = [[225.5, -150.6, 5], [225.5, -155.6, 5.3], [225.5, -161, 5.6], [225.5, -167.2, 5.8]];
const PALMS = [[223.6, -91.7, 9], [223.7, -84.5, 9.2], [223.8, -101.2, 9.6], [223.6, -108.6, 9.2], [222.3, -114.6, 9], [221.6, -68.8, 9.3], [216.4, -140.6, 10],
  [214.6, -147, 9.4], [214.4, -153.8, 9.2], [213, -215, 8], [215.6, -223.9, 8], [216.3, -229.4, 8.1], [218.6, -237, 8.6], [212, -209.2, 8.5]];
const TABLES = [[239.3, -80.9], [242.4, -83.2], [242.6, -78], [245, -81.2]], CIRCLE = [242.2, -80.6, 5.2];
const WELL = 0.72;

const sycamore = ['#7f9a48', '#8d984a', '#9a9a50'], gold = '#a8663f', tall = '#86a048', red = '#8d3c42', cypress = '#3d6035';
const plant = (kind, r, colors) => ([u, v, h, own], i) => [...world(u, v), kind, h, own ?? r, [colors].flat()[i % [colors].flat().length]];
const trees = [
  ...PALMS.map(plant(3, 2.1, '#5b8b3f')),
  ...TREE_ROW.map(plant(0, 2.5, red)),
  ...[[211.6, -145, 5.2], [210.9, -150.4, 6.2], [208.9, -154.6, 9.6]].map(plant(0, 2.6, gold)),
  ...[[208.4, -163.2, 13.5], [211.2, -159, 12.8], [207.2, -159.6, 12.6]].map(plant(0, 2.1, tall)),
  ...[[238.2, -126.3, 15.8], [241.2, -126.2, 18.6], [237.2, -120.6, 15.7], [240.5, -119.9, 23], [243.6, -119.9, 17], [245.2, -117.2, 13.4], [249.7, -121.8, 22]].map(plant(1, 1.55, cypress)),
  // sycamores on the lawn of the blue sculpture, in the bed between deck and ramp, and behind the Service Building
  ...[[228.9, -87.4, 12.2, 3], [235.2, -87.2, 10.3], [229.6, -80.2, 10.5], [228.3, -73.6, 11.4, 2.9], [227.4, -68.4, 9.5], [234.7, -67.6, 9.5], [238, -68.3, 9.3], [241.5, -68.2, 9.7],
    [245, -71.6, 20, 3.4], [248.9, -68.4, 19.5, 3.2], [250.7, -74.2, 16, 3], [235, -80.4, 9.4], [249.3, -81.4, 10.4], [250.2, -86.2, 12.2, 3], [245.4, -87.2, 13.2, 2.8],
    [231.2, -92.87, 13.2, 3], [237.4, -92.87, 11.3], [244.4, -93.4, 12.7, 2.9], [249.8, -94.8, 13.2, 2.9], [247, -97.7, 14.5, 3], [246.2, -101, 13.3, 2.8], [249.6, -100.6, 13.2, 2.8],
    [248.3, -104.2, 14.5, 2.9], [245.8, -105, 12.6], [254.6, -102.8, 9.3], [253, -107.7, 12.2, 2.8]].map(plant(0, 2.7, sycamore)),
];

export const place = {
  name: 'North walk',
  paving: [
    { color: C.walk, ring: [[WEST(-243.6), -243.6], [224.2, -243.6], [224.5, -206], [226.4, -204], [226.4, -142], [224.9, -125.4], [224.4, -121], [224.4, -64], [225.9, -62], [226.9, 38], [WEST(38), 38]] },
    // the wide paving at the gate, up to the sidewalk; the big street tree keeps its place in open ground
    { color: C.walk, ring: [[204.5, -266.4], [221.6, -266.4], [221.6, -257.6], [226, -257.6], [226, -243.4], [204.5, -243.4]] },
    { color: C.slab, ring: [[224.9, -142.5], [236.3, -142.5], [236.3, -127.2], [238, -125.6], [224.7, -125.4]] },
    { color: C.asphalt, ring: rect(224.4, 226.58, -115, -97.5) },
    { color: C.slab, ring: [[224.4, -97.6], [226.6, -97.6], [226.6, -96.6], [229.5, -96.6], [229.5, -94.4], [228.1, -92.3], [228.1, -90.6], [224.4, -90.6]] },
    { color: C.dirt, ring: [[224.4, -90.7], [252.6, -90.6], [252.6, -88.9], [224.4, -88.9]] },
    { color: palette.grass, ring: rect(224.4, 251.8, -88.9, -66) },
    { color: palette.grass, ring: [[224.4, -115], [226.6, -115], [226.6, -114.5], [244.6, -114.5], [244.6, -120.7], [224.4, -121.8]] },
    { color: C.gravel, ring: circle(...CIRCLE, 28) },
  ].map(p => ({ ...p, ring: p.ring.map(q => world(...q)) })),
  clear: [[[206.6, -243.9], [226.2, -243.9], [226.2, -142], [236, -142], [252, -127], [256, -100], [256, -62.5], [WEST(-62), -62.5], [219.9, -139], [206.6, -139]].map(q => world(...q))],
  trees,
  // the stone bench south of the ramp, the three of service_building.js (all from both sides), then the picnic tables
  seats: [
    [147.57, -189.48, 0.642, 0.179, 2.11, 1.75, 0.38, 0.205],
    [141.16, -200.22, 0.696, 0.237, 2.11, 1.75, 0.38, 0.256],
    [139.37, -203.22, 0.692, 0.231, 2.11, 1.75, 0.38, 0.251],
    [137.47, -206.4, 0.685, 0.23, 2.11, 1.75, 0.38, 0.24],
    [163.31, -191.78, 0.949, 0.474, 2.11, 1.75],
    [164.6, -192.55, 0.949, 0.505, -1.032, 1.75],
    [164.79, -195.35, 0.995, 0.522, 2.11, 1.75],
    [166.08, -196.11, 0.995, 0.548, -1.032, 1.75],
    [167.63, -190.98, 1.013, 0.533, 2.11, 1.75],
    [168.92, -191.75, 1.013, 0.574, -1.032, 1.75],
    [168.05, -194.96, 1.03, 0.556, 2.11, 1.75],
    [169.34, -195.73, 1.03, 0.584, -1.032, 1.75],
  ],
};

export default function northWalk(ctx) {
  const { THREE } = ctx, O = [222, -140], at = (p, q) => world(p + O[0], q + O[1]);
  const k = placeKit(ctx, at, Math.atan2(0.5128, 0.8585)), { solid, box, kit } = k;
  const L = ring => ring.map(([u, v]) => [u - O[0], v - O[1]]), ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const lay = (ring, col, lift) => k.lay(L(ring), col, lift), line = (a, b, w, col, lift) => k.line(...L([a, b]), w, col, lift);
  const put = (g, u, v, y, col, glow) => solid(g.translate(u - O[0], y, v - O[1]), col, glow);

  // 1. The walk: joints along and across it, darker slabs, and open soil around the trees that stand in it.
  const east = v => (v < -206 ? 224.3 : v < -142 ? 226.4 : v < -125.4 ? 226.4 - (v + 142) * 0.12 : v < -62 ? 224.4 : 226.4);
  for (const d of [1.25, 2.5, 3.75]) line([WEST(-243) + d, -243], [WEST(-62) + d, -62], 0.03, C.joint, 0.07);
  for (let v = -242; v < 36; v += v < -62 ? 2.7 : 5.4) line([WEST(v) + 0.05, v], [east(v) - 0.05, v], 0.03, C.joint, 0.07);
  for (let v = -236.6; v < -64; v += 13.5) lay(rect(WEST(v) + 0.6, east(v) - 0.6, v, v + 1.35), C.dark, 0.055);
  for (const [u, v] of [...PALMS.filter(p => p[0] > 219.9), ...TREE_ROW]) lay(rect(u - WELL, u + WELL, v - WELL, v + WELL), C.mulch, 0.085);
  // A crisp edge along the lawns: the mapped walk under the paving keeps paths_geom.js from drawing one.
  for (const [a, b] of [[[WEST(-243.6), -243.6], [WEST(38), 38]], [[224.2, -243.6], [224.5, -206]], [[226.4, -204], [226.4, -142.5]], [[226.2, -142.5], [224.7, -125.4]], [[224.2, -121.8], [224.2, -65.5]],
    [[225.9, -62], [226.9, 38]], [[204.75, -266.2], [204.75, -243.6]], [[225.8, -257.5], [225.8, -243.6]], [[204.5, -243.4], [WEST(-243.6), -243.4]], [[224.2, -243.4], [226, -243.4]], [[224.5, -204.2], [226.4, -204.2]]]) line(a, b, 0.5, C.walk, 0.05);
  lay([[221.5, -266.3], [226, -266.3], [226, -257.5], [221.5, -257.5]], C.walk, 0.05); lay(rect(221.6, 224.1, -265.6, -263), C.mulch, 0.085);
  for (let v = -264; v < -244; v += 3) line([204.8, v], [225.7, v], 0.03, C.joint, 0.07);
  for (let u = 207.5; u < 225; u += 3) line([u, -266], [u, -243.7], 0.03, C.joint, 0.07);

  // 2. Lamps: a black pole with a bell on an arm over the walk (side 1 = to +u) and a plain banner on the other side.
  for (const [u, v, side] of [[218.8, -147.1, 1], [218.8, -165.6, 1], [218.8, -184.1, 1], [218.8, -202.6, 1], [218.8, -218, 1], [218.4, -233.4, 1], [221.4, -122.7, 1], [223.7, -105, -1],
    [223.7, -88.4, -1], [221.8, -72.2, 1], [226.1, -46, -1], [226.4, -28, -1], [226.6, -10, -1], [226.7, 8, -1], [226.8, 26, -1]]) {
    const y = ground(u, v), tube = (r1, r0, a, b, n, x = 0, col = C.pole, glow = 0) => put(new THREE.CylinderGeometry(r1, r0, b - a, n).translate(x * side, (a + b) / 2, 0), u, v, y, col, glow);
    const bar = (x0, x1, a, b, d, col) => put(new THREE.BoxGeometry(x1 - x0, b - a, d).translate(side * (x0 + x1) / 2, (a + b) / 2, 0), u, v, y, col);
    tube(0.12, 0.17, -0.2, 0.55, 8); tube(0.045, 0.07, 0.5, 5.6, 6); bar(0, 0.72, 5.3, 5.35, 0.04, C.pole);
    if (u < 219) put(new THREE.BoxGeometry(0.95, 0.04, 0.5).rotateX(0.35).translate(0, 5.72, 0), u, v, y, C.panel); // a solar panel, seen in 2024
    tube(0.05, 0.1, 5.1, 5.34, 6, 0.7); tube(0.1, 0.27, 4.86, 5.12, 10, 0.7); tube(0.2, 0.2, 4.84, 4.87, 10, 0.7, C.lamp, 1);
    bar(-0.68, 0, 5.02, 5.05, 0.03, C.pole); bar(-0.68, 0, 3.6, 3.63, 0.03, C.pole);
    bar(-0.66, -0.08, 3.95, 5.02, 0.015, C.banner); bar(-0.66, -0.08, 3.63, 3.95, 0.015, C.stripe);
    kit.wall(u - O[0] - 0.13, u - O[0] + 0.13, v - O[1] - 0.13, v - O[1] + 0.13, y - 1, y + 5.6);
  }

  // 3. Small things: the bench south of the ramp, bins and posts beside the car park, hedges.
  stoneBench(k, THREE, ...L([[224.05, -87]])[0]);
  stoneBin(k, THREE, ...L([[225.75, -146.4]])[0], 0, 0.7);
  for (const [u, v, col] of [[225.9, -143.1, C.yellow], [228.2, -142.9, C.post], [229.7, -142.9, C.post], [231.3, -142.9, C.post]]) {
    const y = ground(u, v); put(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8).translate(0, 0.45, 0), u, v, y, col);
    kit.wall(u - O[0] - 0.08, u - O[0] + 0.08, v - O[1] - 0.08, v - O[1] + 0.08, y - 1, y + 1);
  }
  const hedge = (u0, u1, v0, v1, h) => { // in pieces of 3 m, each on its own ground, with a rounded top
    const alongU = u1 - u0 > v1 - v0, n = Math.ceil(Math.max(u1 - u0, v1 - v0) / 3);
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = alongU ? [u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, v0, v1] : [u0, u1, v0 + (v1 - v0) * i / n, v0 + (v1 - v0) * (i + 1) / n];
      const y = ground((a + b) / 2, (c + d) / 2), e = 0.14, s = alongU ? [0, e] : [e, 0], m = L([[(a + b) / 2, (c + d) / 2]])[0];
      box(...m, b - a, d - c, y - 0.5, y + h - 0.13, C.hedge); box(...m, b - a - 2 * s[0], d - c - 2 * s[1], y + h - 0.13, y + h, C.hedgeTop);
      kit.wall(m[0] - (b - a) / 2, m[0] + (b - a) / 2, m[1] - (d - c) / 2, m[1] + (d - c) / 2, y - 1, y + h);
    }
  };
  hedge(256.7, 258.1, -90.2, -74.5, 1.15); hedge(258.6, 265.5, -91.7, -90.3, 1.15);
  hedge(227, 228.2, -57.6, -44.5, 1.15); hedge(231.9, 242.6, -60.3, -59, 1.15);
  k.block(L(rect(256.9, 258.5, -91.75, -90.25)), ground(257.7, -91) + 0.95, C.concrete);

  // 4. The gravel circle with four picnic tables. The benches stand on both sides of a table, along v.
  circle(CIRCLE[0], CIRCLE[1], CIRCLE[2] - 0.2, 28).forEach((p, i, all) => line(p, all[(i + 1) % 28], 0.4, C.gravel, 0.05));
  for (const [u, v] of TABLES) {
    const y = ground(u, v), part = (du, dv, w, l, a, b, col) => put(new THREE.BoxGeometry(w, b - a, l).translate(du, (a + b) / 2, dv), u, v, y, col);
    part(0, 0, 0.78, 1.9, 0.7, 0.76, C.plank);
    for (const s of [-1, 1]) {
      part(s * 0.72, 0, 0.3, 1.9, 0.41, 0.46, C.plank);
      for (const e of [-0.65, 0.65]) part(s * 0.72, e, 0.08, 0.08, -0.15, 0.41, C.leg), part(s * 0.42, e, 0.6, 0.06, 0.2, 0.26, C.leg);
    }
    for (const e of [-0.65, 0.65]) part(0, e, 0.3, 0.12, -0.15, 0.7, C.leg);
    kit.wall(u - O[0] - 0.39, u - O[0] + 0.39, v - O[1] - 0.95, v - O[1] + 0.95, y - 0.5, y + 0.76);
    for (const s of [-1, 1]) kit.box(u - O[0] + s * 0.72 - 0.15, u - O[0] + s * 0.72 + 0.15, v - O[1] - 0.95, v - O[1] + 0.95, y - 0.5, y + 0.46);
  }

  // 5. The blue sculpture: a square plate with an oval opening, and across it the round piece, cut straight on one side, with a
  // curved band over it. Seen from the walk the plate stands in front, seen from the lawn behind it the round piece does.
  const B = { u: 238.3, v: -74.2 }, by = ground(B.u, B.v) + 0.42, V2 = (x, y) => new THREE.Vector2(x, y);
  k.block(L(rect(B.u - 2, B.u + 2, B.v - 1.9, B.v + 1.9)), by, C.concrete);
  const plate = (shape, depth, u, v, dir, col) => // the shape's x axis runs along dir = [du, dv], and the plate is centered on it
    put(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -depth / 2).rotateY(-Math.atan2(dir[1], dir[0])), u, v, by, col);
  const frame = new THREE.Shape([V2(-1.8, -0.05), V2(1.8, -0.05), V2(1.8, 3.72), V2(-1.8, 3.72)]), hole = new THREE.Path();
  hole.absellipse(-0.03, 1.86, 1.55, 1.7, 0, Math.PI * 2, true); frame.holes.push(hole);
  const fu = B.u - 1.2, dir = [0.6, 0.8];
  plate(frame, 0.12, fu, B.v, [0, 1], C.blue);
  const disc = new THREE.Shape([V2(0.12, 0), V2(0.98, 3.4), ...Array.from({ length: 33 }, (_, i) => { const a = 1.68 - (i / 32) * 3.05; return V2(1.2 + 1.7 * Math.cos(a), 1.72 + 1.7 * Math.sin(a)); })]);
  plate(disc, 0.1, fu + 0.07, B.v - 1.12, dir, C.blue);
  const arc = (r, a) => V2(1.2 + r * Math.cos(a), 1.72 + r * Math.sin(a)), turn = i => 0.28 + (i / 24) * 1.92, ids = [...Array(25).keys()];
  plate(new THREE.Shape([...ids.map(i => arc(2.02, turn(i))), ...ids.reverse().map(i => arc(1.62, turn(i)))]), 0.1, fu + 0.07 + 0.8 * 0.2, B.v - 1.12 - 0.6 * 0.2, dir, C.blueDark);
  kit.wall(fu - O[0] - 0.1, fu - O[0] + 0.1, B.v - O[1] - 1.8, B.v - O[1] + 1.8, by - 1, by + 3.7);
  kit.prism(L([[-0.06, 0.08], [0.06, -0.08], [1.8, 2.24], [1.68, 2.4]].map(([a, b]) => [fu + 0.07 + a, B.v - 1.12 + b])), by - 1, by + 3.4);

  // 6. The rust-brown sculpture: two thick loops that rise side by side, lean on each other and hang down on the outside.
  const R = [214.6, -165.45], ry = ground(...R) + 0.1;
  lay(rect(212, 217, -166.8, -164.3), C.concrete, 0.07);
  const loop = (side, depth, dv, lean) => {
    const path = new THREE.CatmullRomCurve3([[0.62, -0.3], [0.58, 0.8], [0.42, 1.7], [0.5, 2.3], [0.88, 2.65], [1.34, 2.42], [1.72, 1.86], [1.98, 1.25]].map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(26);
    const edge = s => path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(26, i + 1)], n = Math.hypot(b.x - a.x, b.y - a.y); return V2(side * (p.x - (b.y - a.y) / n * s), p.y + (b.x - a.x) / n * s); });
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...edge(0.41), ...edge(-0.41).reverse()]), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2).rotateX(lean);
    put(g, R[0], R[1] + dv, ry, side > 0 ? C.rust : C.rustDark);
  };
  loop(-1, 1, 0.16, -0.03); loop(1, 1, -0.16, 0.03);
  put(new THREE.ExtrudeGeometry(new THREE.Shape([V2(-1.16, -0.3), V2(1.16, -0.3), V2(1, 1.95), V2(-1, 1.95)]), { depth: 0.8, bevelEnabled: false }).translate(0, 0, -0.4), ...R, ry, C.rust);
  kit.prism(L(rect(R[0] - 1.15, R[0] + 1.15, R[1] - 0.66, R[1] + 0.66)), ry - 1, ry + 2.6);
  for (const s of [-1, 1]) kit.prism(L(rect(R[0] + s * 1.9 - 0.45, R[0] + s * 1.9 + 0.45, R[1] - 0.66, R[1] + 0.66)), ry + 0.95, ry + 2.4);

  return k.finish();
}

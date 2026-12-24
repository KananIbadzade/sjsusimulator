// landmarks/garage_walk.js: the walk between MacQuarrie Hall and the South Parking Garage, the red and blue water pipes at its west
// end, and the path between Duncan Hall and the garage with its big bed of ivy.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east.
// Photos seen: four street level pictures of 2024. Measured (2020 LiDAR): the pines and the round trees with their heights.
// Inferred: the edges of the ivy, the spots of small things.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { shrink } from './san_carlos_walk.js';

const O = [-150, 170], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  floor: '#b9b5ab', joint: '#928f86', soil: '#5d5138', ivy: '#46632f', leaf: ['#4f7436', '#5f8740', '#3d5a2b', '#6f8f45'], gravel: '#8f959a', pebble: ['#a4a9ad', '#777d83'], red: '#c23a33', pipe: '#2f6fc0', pad: '#c9c6bd', iron: '#25292d', curb: '#c4bfb3', yellow: '#dcb23c', phone: '#2b62bd', white: '#e8e8e2', post: '#c9a45a', brown: '#8a5f4c', lid: '#a08c68', door: '#c4ab8c', groove: '#a8906f', block: '#4b4744', gap: '#77716b',
  grass: ['#7d9a45', '#93a554', '#6a873c'], green: ['#4f7439', '#628a45'],
};
const FLOORS = [rect(-158.4, -126.2, 159.1, 167.4), rect(-126.2, -92, 162.4, 167.4), rect(-175.4, -168.6, 168.2, 206), rect(-183.5, -175.4, 168.2, 177.6)];
const IVY = [rect(-157.4, -142.2, 167.6, 172.3), rect(-134.4, -92.4, 167.6, 172.3), [[-157.6, 168.8], [-166, 169.4], [-171.8, 173.4], [-171.8, 177.6], [-168.8, 186], [-168.8, 206], [-157.6, 206]]];
const GRAVEL = rect(-168.2, -160.8, 152.2, 158.4), YARD = rect(-179.4, -175.4, 177.6, 190.4);

const FELLED = [[-160, 176.8], [-174.5, 176.7], [-160.8, 187.9], [-177.5, 186.6]]; // trees that stand elsewhere now: a spot of lawn keeps the others in place

export const place = {
  name: 'South Garage walk',
  paving: [...FLOORS.map(ring => [C.floor, ring]), ...IVY.map(ring => [C.ivy, ring]), [C.gravel, GRAVEL], [C.soil, YARD], ...FELLED.map(([u, v]) => [palette.grass, rect(u - 1, u + 1, v - 1, v + 1)])].map(([color, ring]) => ({ color, ring: out(shrink(ring)) })),
  clear: [out(rect(-182, -157, 168, 192)), out(rect(-158, -92, 159, 172.4))],
  trees: [
    [-160.4, 177.4, 1, 23, 3.2, '#5d7d45'], [-161.2, 187.9, 1, 32, 3.6, '#55753f'], [-160.2, 183, 1, 26, 3, '#5d7d45'], [-167.4, 175.6, 1, 8.6, 1.9, '#6f9550'],
    [-177.3, 181.4, 0, 9.6, 3.1, '#4f7a34'], [-177.3, 188, 0, 8.4, 2.6, '#5b8a3c'], [-124, 170.4, 0, 6.6, 1.9, '#a85f6a'], [-114, 170.2, 0, 7, 2, '#6d8f45'], [-101, 170.2, 0, 6.8, 2, '#6d8f45'],
  ].map(([u, v, ...t]) => [...world(u, v), ...t]),
};

export default function garageWalk(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 151), { rnd, pick } = g, { kit } = k;
  const P = ([u, v]) => [u - O[0], v - O[1]], ground = (u, v) => k.ground(u - O[0], v - O[1]);
  const box = (u0, u1, v0, v1, a, b, color) => k.box((u0 + u1) / 2 - O[0], (v0 + v1) / 2 - O[1], u1 - u0, v1 - v0, a, b, color);
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);
  const wall = (u0, u1, v0, v1, top) => kit.wall(u0 - O[0], u1 - O[0], v0 - O[1], v1 - O[1], -3, top);
  const quad = (ring, ...more) => g.sheet(ring.map(P), ...more), line = (a, b, ...more) => k.line(P(a), P(b), ...more);
  const within = (ring, u, v) => ring.reduce((c, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return (y > v) !== (q > v) && u < (p - x) * (v - y) / (q - y) + x ? !c : c; }, false);

  // 1. Concrete with joints and big round lids.
  for (const ring of FLOORS) quad(ring, C.floor, 0.082, 2.6);
  for (let u = -155; u < -93; u += 4) line([u, u < -127 ? 159.3 : 162.6], [u, 167.2], 0.035, C.joint, 0.098);
  line([-158.2, 163.6], [-92.2, 163.6], 0.035, C.joint, 0.113);
  for (let v = 171; v < 205; v += 3.6) line([-175.2, v], [-168.8 - (v < 178 ? 3.2 : 0), v], 0.035, C.joint, 0.098);
  for (const [u, v, r] of [[-155.2, 162.6, 0.75], [-153.4, 160.6, 0.45], [-131, 165, 0.42], [-172.8, 192, 0.42]]) put(new THREE.CylinderGeometry(r, r, 0.02, 16), u, v, ground(u, v) + 0.12, C.lid);

  // 2. Ivy: a dark cover with loose leaves over it, in all beds along the garage.
  for (const ring of IVY) {
    k.lay(ring.map(P), C.ivy, 0.2);
    const U = ring.map(p => p[0]), V = ring.map(p => p[1]), [u0, u1, v0, v1] = [Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)], tri = C.leaf.map(() => []);
    for (let v = v0 + 0.2; v < v1; v += 0.42) for (let u = u0 + 0.2; u < u1; u += 0.42) {
      const p = u + (rnd() - 0.5) * 0.35, q = v + (rnd() - 0.5) * 0.35; if (!within(ring, p, q)) continue;
      const a = rnd() * 6.3, r = 0.2 + rnd() * 0.14, y = ground(p, q) + 0.24 + rnd() * 0.14, at = (t, h) => [p - O[0] + Math.cos(a + t) * r, y + h, q - O[1] + Math.sin(a + t) * r];
      tri[Math.floor(rnd() * 4)].push([at(0, 0.1), at(2.1, 0), at(4.2, -0.04)]);
    }
    tri.forEach((t, i) => k.add(t, C.leaf[i], [0, 1, 0]));
  }
  for (const [u0, u1] of [[-157.4, -142.2], [-134.4, -92.4]]) for (let u = u0; u < u1 - 0.1; u += 3) { const e = Math.min(u + 3, u1), y = ground((u + e) / 2, 167.5); box(u, e, 167.42, 167.6, y - 0.3, y + 0.22, C.curb); }
  wall(-157.4, -142.4, 168, 172, 1.8); wall(-134.2, -92.6, 168, 172, 1.8); wall(-168.4, -157.8, 170.4, 205.6, 2.4);

  // 3. The corner of MacQuarrie Hall: a roll door, a screen of dark blocks, two yellow posts and a flat lamp in the ivy.
  { const y = ground(-154, 160); box(-155.9, -152.3, 159.1, 159.2, y - 0.2, y + 3.4, C.door); for (let i = 0; i < 9; i++) box(-155.9, -152.3, 159.2, 159.23, y + 0.25 + i * 0.36, y + 0.29 + i * 0.36, C.groove); }
  { const u = -153.5, y = ground(-154.5, 154); box(u - 0.08, u, 150.4, 156.6, y - 0.1, y + 3.3, C.block); for (let i = 0; i < 8; i++) for (let j = 0; j < 15; j++) box(u - 0.11, u - 0.08, 150.55 + j * 0.4, 150.79 + j * 0.4, y + 0.12 + i * 0.4, y + 0.36 + i * 0.4, C.gap); }
  for (const [u, v] of [[-133.6, 161.4], [-132.4, 163]]) g.post(u - O[0], v - O[1], 0.09, 1.1, C.yellow);
  for (const [u, v, d] of [[-149.6, 168.4, -1], [-120, 168.4, -1], [-98, 168.4, -1]]) { const y = ground(u, v); box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, y - 0.2, y + 5.2, C.iron); box(u - 0.17, u + 0.17, v - 1, v, y + 5.2, y + 5.28, C.iron); wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, y + 5); }

  // 4. The water pipes: two red valves and a blue one on gravel, with a border of grass.
  quad(GRAVEL, C.gravel, 0.09, 2);
  for (let i = 0; i < 130; i++) { const u = -168 + rnd() * 7, v = 152.4 + rnd() * 5.8, r = 0.09 + rnd() * 0.07; put(new THREE.TetrahedronGeometry(r, 0), u, v, ground(u, v) + 0.12, pick(C.pebble)); }
  const tube = (a, b, r, color) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), L = d.length(); k.solid(new THREE.CylinderGeometry(r, r, L, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), color); };
  for (const [v, high, color] of [[153.6, 1.35, C.red], [154.9, 1.35, C.red], [156.4, 0.95, C.pipe]]) { // an arch of pipe with a valve wheel and flanges
    const y = ground(-164.4, v), q = v - O[1], a = -165.8 - O[0], b = -163 - O[0], m = (a + b) / 2;
    box(-166.3, -162.5, v - 0.45, v + 0.45, y - 0.2, y + 0.18, C.pad);
    tube([a, y + 0.15, q], [a, y + high * 0.65, q], 0.13, color); tube([b, y + 0.15, q], [b, y + high * 0.65, q], 0.13, color); tube([a, y + high * 0.65, q], [a + 0.55, y + high, q], 0.13, color); tube([b, y + high * 0.65, q], [b - 0.55, y + high, q], 0.13, color); tube([a + 0.5, y + high, q], [b - 0.5, y + high, q], 0.15, color);
    for (const x of [a + 0.75, m, b - 0.75]) tube([x - 0.05, y + high, q], [x + 0.05, y + high, q], 0.24, color);
    if (color === C.red) for (const x of [m - 0.35, m + 0.35]) { tube([x, y + high, q], [x, y + high + 0.62, q], 0.06, color); tube([x, y + high + 0.6, q], [x, y + high + 0.64, q], 0.22, color); }
  }
  wall(-166.3, -162.5, 153.1, 156.9, 2.2);
  for (let v = 152.4; v < 158.4; v += 0.75) g.tuft(-168.1 - O[0], v - O[1], 0.6, 0.6, C.grass, 12, 0.05);
  for (let u = -167.4; u < -161; u += 0.75) g.tuft(u - O[0], 158.2 - O[1], 0.6, 0.6, C.grass, 12, 0.05);

  // 5. The path to San Salvador Street: the blue phone and a wooden post at the nose of the ivy, a steel box, the bed at Duncan Hall.
  { const u = -172.4, v = 173.6, y = ground(u, v); box(u - 0.16, u + 0.16, v - 0.16, v + 0.16, y - 0.2, y + 3.3, C.phone); box(u - 0.17, u + 0.17, v - 0.17, v + 0.17, y + 1.2, y + 1.55, C.white); box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y + 3.3, y + 3.5, '#5aa0ff'); box(u - 0.1, u + 0.1, v - 0.55, v - 0.35, y - 0.2, y + 1.5, C.post); wall(u - 0.17, u + 0.17, v - 0.55, v + 0.17, y + 3); }
  { const u = -167, v = 199, y = ground(u, v); box(u - 1, u + 1, v - 1.3, v + 1.3, y - 0.2, y + 2, C.brown); box(u - 1.05, u + 1.05, v - 1.35, v + 1.35, y + 2, y + 2.08, C.iron); }
  quad(YARD, C.soil, 0.09, 2);
  g.hedge(-176.1 - O[0], -175.5 - O[0], 177.8 - O[1], 190.2 - O[1], 0.7, C.green[0], C.green[1]);
  for (let v = 178.6; v < 190; v += 1.3) g.dome(-178.4 - O[0], v - O[1], 0.55, 0.5 + rnd() * 0.2, pick(C.green));
  return k.finish();
}

// landmarks/plant_yard.js: the ground around the Central Plant: the apron with parked trucks and the hedge on its west side, the
// sunken dock at its south-west corner, the dry bed and the brick ledge on its south side, the wide floor of Paseo de San Carlos
// with palms, and the drive along Boccardo Business Center with the lower service lane beside it.
//
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east. The plant fills u 238.5..297, v 18.6..62.8.
// Photos seen: six street level pictures of August 2024 and three of 10th Street of March 2026.
// Measured (2020 LiDAR): the dock floor and the lane with their edges, the height of the low walls and of the enclosure.
// Inferred: the exact spots of vehicles, shrubs and posts, the trees over the east end of the Paseo.
import { palette } from '../look.js';
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { buildParkedCars } from './garage_kit.js';
import { shrink } from './san_carlos_walk.js';

const O = [240, 50], world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], out = ring => ring.map(p => world(...p));
const C = {
  asphalt: '#64686b', walk: '#c4c0b7', dark: '#85888a', joint: '#97938a', concrete: '#b3afa5', cap: '#c4c0b6', bark: '#86684f', dry: '#a8926b', brick: '#8e5a4c', iron: '#2b3035', red: '#c9564a', steel: '#aeb3b5',
  hedge: '#4f6f37', hedgeTop: '#6a8c48', green: ['#5d7f3c', '#4c6f35', '#7a9748'], grass: ['#b5a663', '#9fa456', '#c4b679'], pink: '#d8aab6', rib: '#c795a3', white: '#e6e7e6', grey: '#c3c8cc', door: '#98a1a8', blue: '#2f72b0', glass: '#2c3a46', tire: '#1f2328', orange: '#d9692b', yellow: '#dcae3c', banner: '#24479b', stripe: '#ebe6da',
};
const APRON = [226.9, 238.2, 16.7, 53], STRIP = [238.2, 297.2, 16.7, 18.5], HEDGE = [226.4, 230.4, 35, 66], DOCK = [231.2, 238.3, 53.4, 65.4], DRY = [225.7, 271.6, 66, 77.4], LANE = [276.4, 311, 4.7, 9.6];
const PASEO = [[C.walk, [226.8, 301, 77.4, 79.8]], [C.dark, [226.8, 301, 79.8, 83.4]], [C.walk, [226.8, 301, 83.4, 85.4]]];
const PEPPER = '#83974d';
const FELLED = [[230, 74.7], [237.3, 82.1], [275.4, 81.6], [229.9, 60.2], [247.2, 85]]; // old trees on open ground: a spot of lawn under the floor keeps the random order of trees.js

export const place = {
  name: 'Central Plant yard',
  paving: [
    ...[[palette.road, APRON], [palette.road, STRIP], [C.bark, HEDGE], [C.concrete, DOCK], [C.dry, DRY], [C.concrete, LANE], ...PASEO].map(([color, r]) => ({ color, ring: out(shrink(rect(...r))) })),
    ...FELLED.map(([u, v]) => ({ color: palette.grass, ring: out(rect(u - 1, u + 1, v - 1, v + 1)) })),
  ],
  clear: [out(rect(226, 305, 64, 90)), out(rect(226.6, 238.4, 16, 66))],
  trees: [[230, 60.6, 0, 8.6, 3.6, '#8f9a55'], [231.4, 73.4, 0, 13.4, 4.7, PEPPER], [237.4, 88, 2, 12.8], [248.4, 88, 2, 12.4], [259, 88, 2, 13],
    [270, 88.4, 0, 12.4, 4.1, PEPPER], [276.6, 77.2, 0, 10.8, 3.4, PEPPER], [283.4, 88.2, 0, 12, 4.2, '#768e48'], [290, 77.1, 0, 11, 3.5, PEPPER], [295.8, 87.8, 0, 12.6, 4.1, PEPPER]].map(([u, v, ...t]) => [...world(u, v), ...t]),
};

export default function plantYard(ctx) {
  const { THREE, heightAt, material } = ctx, k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), Math.atan2(0.5128, 0.8585)), g = gardenKit(THREE, k, 67), { rnd, pick } = g, { kit } = k;
  const P = (u, v) => [u - O[0], v - O[1]], R = r => [r[0] - O[0], r[1] - O[0], r[2] - O[1], r[3] - O[1]];
  const ground = (u, v) => k.ground(...P(u, v)), line = (a, b, ...more) => k.line(P(...a), P(...b), ...more), sheet = (r, ...more) => g.sheet(rect(...R(r)), ...more);
  const box = (u0, u1, v0, v1, y0, y1, color) => k.box(...P((u0 + u1) / 2, (v0 + v1) / 2), u1 - u0, v1 - v0, y0, y1, color);
  const solid = (r, y0, y1, color, stand = false) => { box(...r, y0, y1, color); if (stand) kit.prism(rect(...R(r)), y0, y1); else kit.wall(...R(r), y0, y1); };
  const put = (geo, u, v, y, color) => k.solid(geo.translate(u - O[0], y, v - O[1]), color);
  const fence = (a, b, foot, h) => { // upright bars between two rails, straight along u or v; foot(t) is the height it stands on
    const alongU = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), L = alongU ? b[0] - a[0] : b[1] - a[1], n = Math.ceil(L / 3), at = t => (alongU ? [a[0] + t, a[1]] : [a[0], a[1] + t]);
    for (let i = 0; i < n; i++) {
      const y = foot((i + 0.5) * L / n), [p, q] = at(L * i / n), [r, s] = at(L * (i + 1) / n), w = 0.025;
      for (const e of [0.12, h]) box(p - (alongU ? 0 : w), r + (alongU ? 0 : w), q - (alongU ? w : 0), s + (alongU ? w : 0), y + e - 0.05, y + e, C.iron);
      for (let j = 0; j < 8; j++) { const [u, v] = at(L * (i + j / 8) / n), d = j ? 0.012 : 0.035; box(u - d, u + d, v - d, v + d, y, y + h, C.iron); }
      kit.wall(...R([p - 0.06, r + 0.06, q - 0.06, s + 0.06]), y - 0.5, y + h);
    }
  };

  // 1. Floors: the apron up to the wall and the docks, the bark under the hedge, the dry bed, the three stripes of the Paseo.
  sheet([APRON[0], 230.4, 16.7, 35], C.asphalt, 0.075); sheet([230.4, 238.2, 16.7, 53], C.asphalt, 0.075); sheet(STRIP, C.asphalt, 0.075, 3);
  sheet(HEDGE, C.bark, 0.082); sheet(DOCK, C.concrete, 0.075, 0.9); sheet(DRY, C.dry, 0.075, 2);
  for (const [color, r] of PASEO) sheet(r, color, 0.082, 2.5);
  for (let u = 229; u < 301; u += 3) line([u, 77.5], [u, 85.3], 0.035, C.joint, 0.098);
  for (const v of [79.8, 83.4]) line([227, v], [300.8, v], 0.05, C.joint, 0.113);
  for (const v of [22.4, 25.2, 28, 30.8, 33.6]) line([227.4, v], [233, v], 0.1, C.white, 0.09);

  // 2. The sunken dock: walls round it, a fence on the two sides where people walk.
  const rim = ground(233, 50) + 0.2, wall = (r, top = rim) => solid(r, -4, top, C.concrete);
  wall([230.9, 231.2, 53.1, 65.8]); wall([231.2, 238.4, 53.1, 53.4]); wall([231.2, 238.4, 65.5, 65.8]);
  fence([231.05, 53.2], [231.05, 65.7], () => rim, 1); fence([231.2, 53.25], [237.6, 53.25], () => rim, 1);

  // 3. West side: the clipped hedge along the walk, big loose shrubs before the dock, the pink container, vehicles, cones and a board.
  g.hedge(...R([228, 229.6, 35.4, 50]), 1.35, C.hedge, C.hedgeTop);
  for (let i = 0; i < 22; i++) { const u = 228 + rnd() * 2, v = 51 + i * 0.68, w = 0.85 + rnd() * 0.45, h = 0.9 + rnd() * 0.5; put(new THREE.IcosahedronGeometry(w, 1).scale(1, h, 1), u, v, ground(u, v) + w * h * 0.75, pick(C.green)); }
  { const y = ground(233.4, 41) + 0.1, r = [232.2, 234.6, 35.4, 47.6]; solid(r, y, y + 2.6, C.pink); for (let v = 35.7; v < 47.5; v += 0.55) for (const u of [232.17, 234.6]) box(u, u + 0.03, v, v + 0.12, y + 0.1, y + 2.5, C.rib); for (const v of [35.37, 47.6]) for (const u of [232.9, 233.8]) box(u, u + 0.05, v, v + 0.03, y + 0.1, y + 2.5, C.rib); }
  const car = (u, v, along, back, parts, half) => { // boxes [from the nose, to, half width, y0, y1, color]; `back` turns it round
    const y = ground(u, v) + 0.08, s = back ? -1 : 1, slab = (a, b, w0, w1, y0, y1, color) => { const [p, q] = [Math.min(s * a, s * b), Math.max(s * a, s * b)]; if (along === 'u') box(u + p, u + q, v + w0, v + w1, y + y0, y + y1, color); else box(u + w0, u + w1, v + p, v + q, y + y0, y + y1, color); };
    for (const [a, b, w, y0, y1, color] of parts) slab(a, b, -w, w, y0, y1, color);
    for (const a of [-half * 0.62, half * 0.62]) for (const w of [-0.86, 0.86]) { const c = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 10); c.rotateX(Math.PI / 2); if (along === 'v') c.rotateY(Math.PI / 2); put(c, along === 'u' ? u + a : u + w, along === 'u' ? v + w : v + a, y + 0.38, C.tire); }
    kit.wall(...R(along === 'u' ? [u - half, u + half, v - 0.98, v + 0.98] : [u - 0.98, u + 0.98, v - half, v + half]), y - 0.5, y + 1.8);
  };
  const pickup = color => [[-2.75, 2.75, 0.95, 0.42, 0.86, color], [-2.75, -1.05, 0.95, 0.86, 1.12, color], [-1.05, 0.9, 0.9, 1.12, 1.62, C.glass], [-1.05, 0.9, 0.96, 0.86, 1.14, color], [-0.85, 0.65, 0.86, 1.62, 1.86, color], [0.9, 2.75, 0.92, 0.86, 1.05, color], [1, 2.72, 0.94, 0.86, 1.12, color], [-2.8, 2.8, 0.8, 0.45, 0.62, C.steel]];
  const van = [[-2.7, 2.1, 0.98, 0.42, 2.25, C.white], [2.1, 2.7, 0.94, 0.42, 1.15, C.white], [1.35, 2.35, 0.9, 1.15, 1.85, C.glass], [-2.74, 2.74, 0.8, 0.42, 0.58, C.tire]];
  car(230.2, 21, 'u', true, pickup('#3f7d4e'), 2.75); car(230.4, 26.6, 'u', true, pickup('#3b4046'), 2.75); car(230.4, 32.2, 'u', true, pickup('#dfe1e0'), 2.75); car(231.2, 50, 'v', false, van, 2.7);
  { const y = ground(230.2, 21) + 0.08; for (const u of [230, 232.8]) for (const v of [20.1, 21.9]) box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, y + 1.1, y + 2.15, C.iron); for (const v of [20.1, 21.9]) box(228.9, 232.9, v - 0.03, v + 0.03, y + 2.1, y + 2.16, C.iron); } // ladder rack of the green one
  const spots = [[230.2, 23.8, '#2a2d31'], [230.4, 29.4, '#4a4e54']].map(([u, v, colorHex]) => { kit.wall(...R([u - 2.25, u + 2.25, v - 0.93, v + 0.93]), -4, ground(u, v) + 1.5); return { u, v, y: ground(u, v) + 0.075, yaw: -Math.PI / 2, kind: 'sedan', colorHex }; });
  for (const [u, v] of [[235.6, 34.4], [236.8, 35]]) { const y = ground(u, v) + 0.08; put(new THREE.ConeGeometry(0.16, 0.7, 8), u, v, y + 0.37, C.orange); box(u - 0.19, u + 0.19, v - 0.19, v + 0.19, y, y + 0.05, C.orange); }
  { const u = 227.6, v = 34.4, y = ground(u, v) + 0.08; for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.04, 1.05, 0.62).rotateZ(s * 0.24), u + s * 0.14, v, y + 0.5, C.white); kit.wall(...R([u - 0.3, u + 0.3, v - 0.35, v + 0.35]), -4, y + 1); }

  // 4. South side: the brick ledge along the plant, clipped and round shrubs, dry grasses at the corner, a hydrant, a blue container.
  { const y = ground(250, 68) + 0.72; solid([231.2, 271.4, 63.2, 65.9], -4, y - 0.1, C.brick, true); box(231.2, 271.4, 63.2, 65.98, y - 0.1, y, C.brick); kit.prism(rect(...R([231.2, 271.4, 63.2, 65.98])), -4, y); }
  for (const u of [234.4, 238]) g.hedge(...R([u, u + 2, 68.6, 69.9]), 1.15, C.hedge, C.hedgeTop);
  for (const [u, r] of [[243, 0.95], [249.4, 0.6], [259.6, 0.8], [262.4, 0.85]]) g.dome(...P(u, 68.8), r, r * 1.35, pick(C.green));
  for (let i = 0; i < 26; i++) g.tuft(...P(227.4 + rnd() * 3.8, 66.6 + rnd() * 3.4), 0.85, 0.85, C.grass, 14);
  for (let i = 0; i < 6; i++) g.dome(...P(227.6 + rnd() * 3, 64.6 + rnd() * 1.6), 0.9, 1.3, pick(C.green));
  { const u = 233.6, v = 76.2, y = ground(u, v); put(new THREE.CylinderGeometry(0.12, 0.14, 0.8, 8), u, v, y + 0.35, C.yellow); put(new THREE.SphereGeometry(0.14, 8, 4), u, v, y + 0.76, C.yellow); put(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6).rotateX(Math.PI / 2), u, v, y + 0.5, C.yellow); kit.wall(...R([u - 0.15, u + 0.15, v - 0.15, v + 0.15]), -4, y + 0.9); }
  { const y = ground(268, 72); solid([266, 270.6, 70.6, 72.9], y, y + 1.9, C.blue); for (let u = 266.3; u < 270.5; u += 0.6) box(u, u + 0.1, 70.55, 72.95, y + 0.1, y + 1.8, '#285f94'); box(265.9, 270.7, 70.5, 73, y + 1.75, y + 1.9, '#285f94'); }

  // 5. The Paseo: three steel posts across it, lamps with banners beside the palms.
  for (const v of [77.9, 81.6, 85.1]) g.post(...P(252, v), 0.1, 1, C.steel);
  for (const [u, v] of [[232.2, 86.5], [254, 86.5], [276.4, 86.4]]) g.bellLamp(...P(u, v), 1, { pole: C.iron, banner: C.banner, stripe: C.stripe });

  // 6. The drive along Boccardo: its north edge is a wall with a fence, because the lane beside it goes down to the lower docks.
  sheet(LANE, C.concrete, 0.075, 1.1);
  for (let u = 276; u < 309; u += 3) { // the drive keeps its height up to the wall
    const y = Math.max(ground(u + 1.5, 14.4), ground(u + 1.5, 15.4)) + 0.07;
    solid([u, u + 3, 11.7, 13.6], -4, y, C.asphalt, true); solid([u, u + 3, 9.6, 11.7], -4, y + 0.13, C.concrete, true); box(u, u + 3, 11.7, 11.88, y, y + 0.14, C.red);
  }
  for (let u = 262; u < 276; u += 2) { const y = ground(u + 1, 11.8) + 0.13; box(u, u + 2, 11.7, 11.88, y - 0.4, y, C.red); }
  const drive = t => Math.max(ground(262 + t, 14.4), ground(262 + t, 15.4)) + 0.2;
  fence([262, 11.4], [276.1, 11.4], drive, 1.05); fence([276.1, 9.75], [276.1, 11.4], () => drive(14), 1.05); fence([276.1, 9.75], [308.9, 9.75], t => drive(t + 14), 1.05);
  { const u = 309.3, v = 9.75, y = ground(u, v); g.post(...P(u, v), 0.12, 1.1, C.yellow); solid([283.6, 286, 6.6, 9.2], -4, ground(285, 8) + 1.5, '#3d4852'); box(283.5, 286.1, 6.5, 9.3, ground(285, 8) + 1.4, ground(285, 8) + 1.52, C.iron); }
  { const y = ground(302, -1.4), r = [289.6, 298.6, 0.2, 4.4]; solid(r, -4, y + 2.6, C.grey); for (let u = 290.4; u < 298.4; u += 1.6) box(u, u + 1.2, 4.4, 4.43, y - 1, y + 2.3, u > 293 && u < 296 ? C.door : C.white); for (const v of [0.6, 2.5]) box(298.6, 298.63, v, v + 1.5, y, y + 2.3, C.door); }

  const group = k.finish();
  group.add(buildParkedCars({ THREE, material, spots, toWorld: (u, y, v, yaw) => [u - O[0], y, v - O[1], yaw] }));
  return group;
}

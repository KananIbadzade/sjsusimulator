// landmarks/service_building.js: Service Building (OSM w411543435), a one-storey modular building with beige boards and brown
// trim beside the 9th Street walk, with its steps, two ramps, the stone benches in front and the slatted fence behind it.
// Measured (2020 LiDAR): the flat roof at 4.65, the south deck at 1.17 and the slope of its ramp, the roof units, the fence.
// Photos seen: four street level pictures (August 2024) of the walk side, the south side and the east side, and a Mapillary
// picture of 15 November 2022 with the walk side and the north side. Windows, trim and railings come from the pictures
// (about 0.15 m).
// Inferred: the place of the three window pairs on the north side, the run of the east ramp (its foot and its deck are seen),
// and the ground under the decks.
import { placeKit } from './place_kit.js';
import { stoneBin } from './campus_atm_center.js';

const C = {
  board: '#e4dfd1', groove: '#d2ccbd', brown: '#8b5134', roof: '#cbc7bb', glass: '#3a444c', unit: '#c6cacc', unitDark: '#5c6a75', awning: '#233f8c',
  deck: '#a19e96', steel: '#a9adae', skirt: '#dcd5c2', step: '#bcb8ae', stepEdge: '#77746d', door: '#d8d2c1', frame: '#93979a', cork: '#c39a62', paper: '#efeee8',
  gravel: '#a8937a', slab: '#c9c6bd', stone: '#d3c1a6', green: '#58b531', white: '#e6e6e2', slat: '#6b4638', post: '#b4b6b5', dark: '#33373a',
};
const U0 = 226.6, V0 = -96.7; // the south-west corner in the campus frame; p runs along the south wall, q to the south
const at = (p, q) => [0.8585 * (p + U0) + 0.5128 * (q + V0), -0.5128 * (p + U0) + 0.8585 * (q + V0)];
const WALLS = [[0, 0], [18.1, 0], [18.1, -6.9], [14.5, -6.9], [14.5, -10.9], [18.1, -10.9], [18.1, -17.8], [0, -17.8]];

// A stone bench: a slab on two feet, with a round bar under it. `along` is its angle in the frame of the kit.
export function stoneBench(k, THREE, p, q, along = Math.PI / 2, length = 1.9) {
  const y = k.ground(p, q), h = length / 2, c = Math.cos(along), s = Math.sin(along), put = g => k.solid(g.rotateY(-along).translate(p, y, q), C.stone);
  put(new THREE.BoxGeometry(length, 0.13, 0.62).translate(0, 0.385, 0));
  for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.24, 0.42, 0.54).translate(e * (h - 0.2), 0.11, 0));
  put(new THREE.CylinderGeometry(0.11, 0.11, length - 0.6, 8).rotateZ(Math.PI / 2).translate(0, 0.21, 0));
  k.kit.prism([[-h, -0.31], [h, -0.31], [h, 0.31], [-h, 0.31]].map(([a, b]) => [p + a * c - b * s, q + a * s + b * c]), y - 0.5, y + 0.45);
}

export default function serviceBuilding(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, at, Math.atan2(0.5128, 0.8585)), { solid, add, quad, box, lay, line, ground, kit, y0 } = k;
  const Y = h => h - y0;  // from world heights
  const EAVE = Y(4.45), TOP = Y(4.67), DECK = Y(1.17), FOOT = -0.5;
  const shape = (ring, d = 0) => new THREE.Shape(ring.map(([p, q], i) => { // the outline, every side moved outward by d
    const [a, b] = ring.at(i - 1), [c, e] = ring[(i + 1) % ring.length];
    return new THREE.Vector2(p - d * Math.sign(q - b + e - q), -(q + d * Math.sign(p - a + c - p)));
  }));
  const slab = (ring, d, a, b, col) => solid(new THREE.ExtrudeGeometry(shape(ring, d), { depth: b - a, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, a, 0), col);

  // 1. Walls with board grooves, the brown bands and corner strips, the roof.
  slab(WALLS, 0, FOOT, EAVE, C.board);
  slab(WALLS, 0.07, EAVE, TOP, C.brown);
  slab(WALLS, -0.12, TOP, TOP + 0.02, C.roof);
  // wall(side)(x0, x1, y0, y1, proud, color): a flat box on that wall; x runs along +p or +q.
  const wall = (axis, w, out) => (a, b, c, d, off, col, glow) => {
    const g = axis === 'p' ? new THREE.BoxGeometry(b - a, d - c, off).translate((a + b) / 2, (c + d) / 2, w + out * off / 2) : new THREE.BoxGeometry(off, d - c, b - a).translate(w + out * off / 2, (c + d) / 2, (a + b) / 2);
    solid(g, col, glow);
  };
  const south = wall('p', 0, 1), north = wall('p', -17.8, -1), west = wall('q', 0, -1), east = wall('q', 18.1, 1), notch = wall('q', 14.5, 1), n1 = wall('p', -6.9, -1), n2 = wall('p', -10.9, 1);
  const BAND = [Y(0.94), Y(1.15)];
  for (const [put, a, b, seams] of [[south, 0, 18.1, []], [north, 0, 18.1, [6, 12]], [west, -17.8, 0, [-14.1, -10.65, -7.15, -3.6]], [east, -6.9, 0, []], [east, -17.8, -10.9, [-14.75]], [notch, -10.9, -6.9, []], [n1, 14.5, 18.1, []], [n2, 14.5, 18.1, []]]) {
    put(a, b, ...BAND, 0.035, C.brown);
    for (const s of [a + 0.07, b - 0.07, ...seams]) put(s - 0.07, s + 0.07, FOOT, EAVE, 0.045, C.brown);
    for (let s = a + 0.5; s < b - 0.3; s += 0.45) put(s - 0.012, s + 0.012, 0.4, EAVE, 0.012, C.groove);
  }
  // A dark strip along the ground, which rises from the walk to the back.
  for (const [put, pts] of [[west, [[0, 0], [0, -17.8]]], [south, [[0, 0], [18.1, 0]]], [east, [[18.1, 0], [18.1, -6.9]]]]) {
    const y = Math.max(...pts.map(p => ground(...p))), a = Math.min(...pts.map(p => p[put === south ? 0 : 1])), b = Math.max(...pts.map(p => p[put === south ? 0 : 1]));
    put(a, b, FOOT, y + 0.1, 0.03, C.brown);
  }

  // 2. Windows, vents, doors and the other things on the walls. Heights are world heights.
  const pane = (put, a, b, lo = 2.74, hi = 3.56) => {
    put(a, b, Y(lo), Y(hi), 0.05, C.brown);
    put(a + 0.09, b - 0.09, Y(lo) + 0.09, Y(hi) - 0.09, 0.062, C.glass, 0.85);
    put(a - 0.05, b + 0.05, Y(hi), Y(hi) + 0.07, 0.09, C.brown);
  };
  for (const c of [-3.6, -14.1]) { pane(west, c - 1.75, c - 0.09); pane(west, c + 0.09, c + 1.75); }
  for (const c of [3.7, 9.2, 14.7]) { pane(north, c - 1.7, c - 0.09); pane(north, c + 0.09, c + 1.7); }
  pane(south, 1.85, 3.45); pane(south, 3.75, 5.35); pane(south, 14.9, 16.5);
  pane(east, -3.7, -1.7); pane(east, -5.8, -3.8); pane(east, -13.95, -12.25, 2.1, 3.4); pane(notch, -9, -7.5, 2, 3.35);
  for (const v of [-1.9, -3.95, -7.6, -11.2]) west(v - 0.17, v + 0.17, Y(0.52), Y(0.72), 0.03, C.dark);
  west(-0.75, -0.45, Y(3.95), Y(4.25), 0.18, C.unit);
  south(0.32, 0.86, Y(1.4), Y(2.27), 0.06, C.frame); south(0.37, 0.81, Y(1.45), Y(2.22), 0.07, C.cork); south(0.52, 0.7, Y(1.65), Y(1.95), 0.08, C.paper);
  south(7.1, 9.1, DECK, Y(3.35), 0.05, C.brown);
  for (const a of [7.18, 8.14]) { south(a, a + 0.88, DECK + 0.02, Y(3.27), 0.065, C.door); south(a + 0.36, a + 0.52, Y(2.1), Y(2.85), 0.075, C.glass, 0.85); }
  south(8, 8.04, Y(2.05), Y(2.3), 0.12, C.steel); south(6.45, 6.8, Y(2.5), Y(2.8), 0.03, C.white);
  east(-17.6, -16.55, DECK, Y(3.35), 0.05, C.brown); east(-17.52, -16.63, DECK + 0.02, Y(3.27), 0.065, C.door); east(-17.2, -16.95, Y(2.4), Y(2.8), 0.075, C.glass, 0.85);
  // The blue canopy over the south door: a sloped top, a front valance and two closed ends.
  const [ca, cb, ch, cl, cv] = [6.9, 9.9, Y(4.1), Y(3.6), Y(3.32)];
  add(quad([ca, ch, 0.05], [cb, ch, 0.05], [cb, cl, 1.1], [ca, cl, 1.1]), C.awning, [0, 1, 0.5]);
  add(quad([ca, cl, 1.1], [cb, cl, 1.1], [cb, cv, 1.1], [ca, cv, 1.1]), C.awning, [0, 0, 1]);
  add(quad([ca, ch, 0.05], [cb, ch, 0.05], [cb, cl - 0.02, 1.08], [ca, cl - 0.02, 1.08]).map(t => t.map(([a, b, c]) => [a, b - 0.04, c])), C.awning, [0, -1, -0.5]);
  add(quad([ca, cl, 1.08], [cb, cl, 1.08], [cb, cv, 1.08], [ca, cv, 1.08]), C.awning, [0, 0, -1]);
  for (const [a, s] of [[ca, -1], [cb, 1]]) for (const o of [s, -s]) add([[[a, ch, 0.05], [a, cl, 1.1], [a, cv, 1.1]], [[a, ch, 0.05], [a, cv, 1.1], [a, cv, 0.05]]].map(t => t.map(([x, y, z]) => [x + (o === s ? 0 : -s * 0.02), y, z])), C.awning, [o, 0, 0]);
  // Units on the roof.
  for (const [p, q, top] of [[3.2, -13.1, 6.25], [12.7, -12.9, 6.25], [12, -1.9, 6.9]]) {
    box(p, q, 2.1, 1.5, TOP, Y(top), C.unit); box(p, q, 2.14, 1.2, TOP + 0.35, Y(top) - 0.25, C.unitDark); box(p, q, 2.2, 1.6, Y(top), Y(top) + 0.06, C.unit);
  }

  // 3. Decks, steps and ramps. slope() is a solid ramp from height a at the low end of an axis to b at the high end.
  const slope = (p0, p1, q0, q1, a, b, axis) => {
    const y = (p, q) => a + (b - a) * (axis === 'p' ? (p - p0) / (p1 - p0) : (q - q0) / (q1 - q0)), P = (p, q, low) => [p, low ? FOOT : y(p, q), q];
    add(quad(P(p0, q0), P(p1, q0), P(p1, q1), P(p0, q1)), C.deck, [0, 1, 0]);
    for (const [e, f, out] of [[[p0, q0], [p1, q0], [0, 0, -1]], [[p0, q1], [p1, q1], [0, 0, 1]], [[p0, q0], [p0, q1], [-1, 0, 0]], [[p1, q0], [p1, q1], [1, 0, 0]]]) add(quad(P(...e), P(...f), P(...f, 1), P(...e, 1)), C.skirt, out);
    kit.ramp(p0, p1, q0, q1, a, b, axis === 'p' ? 'u' : 'v');
  };
  const deck = (p0, p1, q0, q1, top) => {
    box((p0 + p1) / 2, (q0 + q1) / 2, p1 - p0, q1 - q0, FOOT, top - 0.1, C.skirt);
    box((p0 + p1) / 2, (q0 + q1) / 2, p1 - p0 + 0.04, q1 - q0 + 0.04, top - 0.1, top, C.deck);
    kit.box(p0, p1, q0, q1, FOOT, top);
  };
  // A steel railing through points [p, q, floor height]: posts, two rails, a hand rail and thin bars.
  const beam = (a, b, r, col) => {
    const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), L = d.length();
    solid(new THREE.BoxGeometry(L, r, r).applyMatrix4(new THREE.Matrix4().makeBasis(d.normalize(), new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), new THREE.Vector3(-d.z, 0, d.x).normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), col);
  };
  const bar = (p, q, y, h, r) => { // four sides are enough
    const c = [[p - r, q - r], [p + r, q - r], [p + r, q + r], [p - r, q + r]];
    c.forEach(([a, b], i) => { const [e, f] = c[(i + 1) % 4]; add(quad([a, y, b], [e, y, f], [e, y + h, f], [a, y + h, b]), C.steel, [(a + e) / 2 - p, 0, (b + f) / 2 - q]); });
  };
  const rail = (...pts) => pts.slice(1).forEach((b, i) => {
    const a = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (t, h) => [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t + h, a[1] + (b[1] - a[1]) * t], posts = Math.max(1, Math.round(L / 1.6)), n = Math.round(L / 0.16);
    for (let j = 0; j <= posts; j++) { const [p, y, q] = P(j / posts, -0.05); bar(p, q, y, 1.07, 0.024); }
    for (let j = 1; j < n; j++) { const [p, y, q] = P(j / n, 0.1); bar(p, q, y, 0.86, 0.008); }
    for (const [h, r] of [[1.02, 0.05], [0.1, 0.03]]) beam(P(0, h), P(1, h), r, C.steel);
    const lo = Math.min(a[2], b[2]), hi = Math.max(a[2], b[2]);
    kit.wall(Math.min(a[0], b[0]) - 0.03, Math.max(a[0], b[0]) + 0.03, Math.min(a[1], b[1]) - 0.03, Math.max(a[1], b[1]) + 0.03, lo - 0.3, hi + 1.05);
  });

  // South deck in front of the door, six steps at its west end, the long ramp and the landing that joins them.
  const D = { p0: 4.4, p1: 15.9, q1: 3.15 }, S = { p0: 2.9, q0: 0.45, q1: 2.2 }, R = { p0: 1.5, p1: 14.3, q0: 4.45, q1: 5.95 };
  deck(D.p0, D.p1, 0.02, D.q1, DECK); deck(R.p1, D.p1, D.q1, R.q1, DECK);
  const low = ground(S.p0, 1.3), rise = (DECK - low) / 6;
  for (let i = 0; i < 5; i++) { const a = S.p0 + i * 0.3; box((a + D.p0) / 2, (S.q0 + S.q1) / 2, D.p0 - a, S.q1 - S.q0, i ? low + rise * i : FOOT, low + rise * (i + 1), C.step); box(a + 0.03, (S.q0 + S.q1) / 2, 0.06, S.q1 - S.q0 - 0.02, low + rise * (i + 1), low + rise * (i + 1) + 0.008, C.stepEdge); }
  kit.ramp(S.p0, D.p0, S.q0, S.q1, low, DECK, 'u', { rise });
  slope(R.p0, R.p1, R.q0, R.q1, ground(R.p0, 5.2) + 0.01, DECK, 'p');
  const foot = ground(R.p0, 5.2), W = 0.05;
  rail([S.p0, S.q0 + W, low + rise], [D.p0, S.q0 + W, DECK]); rail([D.p0 + W, S.q0 + W, DECK], [D.p0 + W, 0.06, DECK]);
  rail([S.p0, S.q1 - W, low + rise], [D.p0 + W, S.q1 - W, DECK], [D.p0 + W, D.q1 - W, DECK], [R.p1 + W, D.q1 - W, DECK]);
  rail([R.p1 + W, D.q1, DECK], [R.p1 + W, R.q0 + W, DECK]);
  rail([R.p0, R.q0 + W, foot], [R.p1, R.q0 + W, DECK]); rail([R.p0, R.q1 - W, foot], [R.p1, R.q1 - W, DECK], [D.p1 - W, R.q1 - W, DECK], [D.p1 - W, 0.06, DECK]);
  for (const p of [D.p0, D.p0 + 5.4, R.p1]) box(p + 0.08, D.q1 + 0.03, 0.18, 0.04, FOOT, DECK - 0.1, C.brown); // posts in the skirt
  for (const q of [S.q1 + 0.1, D.q1 - 0.08]) box(D.p0 - 0.03, q, 0.04, 0.18, FOOT, DECK - 0.1, C.brown);
  lay([[2.6, S.q1 + 0.1], [4.3, S.q1 + 0.1], [4.3, D.q1 + 0.1], [R.p1, D.q1 + 0.1], [R.p1, R.q0 - 0.03], [1.7, R.q0 - 0.03]], C.gravel, 0.07);
  // The concrete slabs between the walk, the steps and the ramp.
  lay([[-2.1, -0.9], [-0.02, -0.9], [-0.02, 0.03], [2.85, 0.03], [2.85, 2.3], [1.45, 4.4], [1.45, 6.1], [-2.1, 6.1]], C.slab, 0.058);
  for (const [a, b] of [[[-2.1, 2.1], [2.8, 2.1]], [[-2.1, 4.3], [1.4, 4.3]], [[0.4, 0.1], [0.4, 6.1]]]) line(a, b, 0.03, C.stepEdge, 0.072);

  // East ramp: deck at the door, down along the wall, a landing, and back down to the path.
  const Q = { a: -18.2, b: -16, c: -11.7, d: -10.35 }, MID = Y(0.8), toe = ground(20.6, -15.6) + 0.02;
  deck(18.12, 19.9, Q.a, Q.b, DECK);
  slope(18.12, 19.5, Q.b, Q.c, DECK, MID, 'q'); deck(18.12, 21.2, Q.c, Q.d, MID); slope(19.8, 21.2, -15.6, Q.c, toe, MID, 'q');
  rail([19.45, Q.b, DECK], [19.45, Q.c, MID]); rail([19.85, Q.c, MID], [19.85, -15.6, toe]);
  rail([18.2, Q.a + W, DECK], [19.85, Q.a + W, DECK], [19.85, Q.b, DECK], [19.45, Q.b, DECK]);
  rail([21.15, -15.6, toe], [21.15, Q.c, MID], [21.15, Q.d - W, MID], [18.15, Q.d - W, MID]);

  // 4. In front: three stone benches and the bin. Behind: a green box in the corner, and the slatted fence of the yard.
  for (const q of [-2.8, -6.3, -10]) stoneBench(k, THREE, -2.55, q);
  stoneBin(k, THREE, -2.55, -1.05, 0, 0.74);
  const g = ground(17, -9.2);
  box(17, -9.25, 1.15, 1.35, g - 0.1, g + 1.45, C.green); box(17, -9.25, 1.1, 1.3, g + 1.45, g + 1.95, C.white); kit.box(16.4, 17.6, -9.95, -8.55, g - 0.3, g + 1.95);
  const F = { p0: 27.7, p1: 44.7, q: -11.9 };
  for (let p = F.p0; p < F.p1 - 0.1; p += 2.43) {
    const p1 = Math.min(p + 2.43, F.p1), y = Math.min(ground(p, F.q), ground(p1, F.q)), n = Math.round((p1 - p) / 0.17), W2 = (p1 - p) / n;
    box((p + p1) / 2, F.q, p1 - p, 0.03, y - 0.05, y + 1.85, C.dark);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) add(quad([p + W2 * i + 0.02, y, F.q + s * 0.03], [p + W2 * (i + 1) - 0.02, y, F.q + s * 0.03], [p + W2 * (i + 1) - 0.02, y + 1.8, F.q + s * 0.03], [p + W2 * i + 0.02, y + 1.8, F.q + s * 0.03]), C.slat, [0, 0, s]);
    box(p, F.q, 0.07, 0.09, y - 0.3, y + 1.95, C.post);
  }
  kit.wall(F.p0 - 0.05, F.p1, F.q - 0.06, F.q + 0.06, FOOT, 2.6);

  kit.prism(WALLS, TOP - 0.3, TOP);
  const group = k.finish();
  group.userData.collide = [WALLS.map(p => at(...p))];
  return group;
}

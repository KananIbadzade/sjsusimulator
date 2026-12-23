// landmarks/campus_atm_center.js: Campus ATM Center (OSM w411542756), a small white kiosk under a wide blue roof band, with the
// brick pavers, the bins and the two stepped concrete walls beside it.
// Measured (2020 LiDAR and the map outline): the roof outline, its height of 3.7 m, the lower roof inside, the unit on it.
// Photos seen: a street level picture of August 2024 from the south, and a Mapillary picture of 15 November 2022 from the west,
// which also shows two machines on the north-west side. Heights below the roof come from the 2024 picture (about 0.1 m).
// Inferred: the back walls are plain, and the walls and bins stand up to 1 m from their real place, beside the mapped walk.
// The machines have plain colours and the word ATM.
import { placeKit } from './place_kit.js';
import { addBlockText } from './garage_kit.js';

const C = {
  band: '#1f49b8', wall: '#ece9e0', soffit: '#d9d7cf', roof: '#a9a69e', column: '#a7b4da', yellow: '#e9bf2c', red: '#d8352a', maroon: '#7d2430',
  dark: '#2b3038', screen: '#51697a', steel: '#b9bdbf', pale: '#dfe3e6', blue: '#23409a', letters: '#f6efe0', concrete: '#bdb8ac', cap: '#cbc6ba',
  paver: '#97827a', paverLine: '#85706a', slabDark: '#a5a49f', joint: '#8d8b85', bin: '#b5a799', tile: '#b0866c', metal: '#3b3f43', lamp: '#fff2ca',
};
// Metres along the south-west front (p, from the west corner) and outward from it (q).
const A = Math.atan2(6.6, 6.7), U0 = 225.5, V0 = -135.7, ca = Math.cos(A), sa = Math.sin(A);
const at = (p, q) => { const u = U0 + p * ca - q * sa, v = V0 + p * sa + q * ca; return [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v]; };
const local = ([u, v]) => [(u - U0) * ca + (v - V0) * sa, -(u - U0) * sa + (v - V0) * ca]; // from the campus frame
const ROOF = [[0, 0], [9.4, 0], [9.5, -3.6], [3.7, -9.5], [0, -9.5]];
const WALLS = [[3.7, -0.9], [8.9, -0.9], [8.9, -3.35], [3.5, -8.9], [1.7, -8.9], [1.7, -3.1]];

// A bin of pebbled concrete with a tile panel on every side. `turn` is its angle in the frame of the kit.
export function stoneBin(kit, THREE, u, v, turn = 0, size = 0.68) {
  const y = kit.ground(u, v), h = size / 2, c = Math.cos(turn), s = Math.sin(turn), put = (g, col) => kit.solid(g.rotateY(-turn).translate(u, y, v), col);
  const box = (w, a, b, col) => put(new THREE.BoxGeometry(w, b - a, w).translate(0, (a + b) / 2, 0), col);
  box(size, -0.2, 0.76, C.bin); box(size + 0.06, 0.76, 0.9, C.cap);
  put(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 12).translate(0, 0.905, 0), C.dark);
  for (let k = 0; k < 4; k++) put(new THREE.PlaneGeometry(size - 0.16, 0.56).translate(0, 0.42, h + 0.012).rotateY(k * Math.PI / 2), C.tile);
  kit.kit.prism([[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [u + a * c - b * s, v + a * s + b * c]), y - 1, y + 0.9);
}

export default function campusAtmCenter(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, at, Math.atan2(0.5128, 0.8585) - A), { solid, block, lay, line, ground } = k;
  const shape = (ring, hole) => { const s = new THREE.Shape(ring.map(([p, q]) => new THREE.Vector2(p, -q))); if (hole) s.holes.push(new THREE.Path(hole.map(([p, q]) => new THREE.Vector2(p, -q)))); return s; };
  const slab = (ring, y0, y1, col, hole) => solid(new THREE.ExtrudeGeometry(shape(ring, hole), { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), col);
  const EAVE = 2.6, TOP = 3.72;

  // 1. Walls, columns and the roof with its low parapet.
  slab(WALLS, -0.4, EAVE + 0.05, C.wall);
  const inner = [[0.25, -0.25], [9.17, -0.25], [9.25, -3.5], [3.6, -9.25], [0.25, -9.25]];
  slab(ROOF, EAVE, TOP, C.band, inner);
  slab(inner, EAVE + 0.02, EAVE + 0.1, C.soffit);
  slab(inner, EAVE + 0.1, 3.3, C.roof);
  k.box(6.5, -5.5, 1.2, 0.9, 3.3, 4.35, C.steel);
  const columns = [[0.36, -0.36], [9.03, -0.36], [0.36, -9.12]];
  for (const [p, q] of columns) solid(new THREE.CylinderGeometry(0.29, 0.29, EAVE + 0.4, 14).translate(p, EAVE / 2 - 0.2, q), C.column);
  for (const [p, q, turn] of [[0.3, -0.2, 0.3], [0.75, -0.15, -0.2], [7.9, -0.15, 0], [9.3, -0.4, -1.1]]) { // flood lights
    k.box(p, q, 0.06, 0.06, 3.6, 3.95, C.metal);
    const head = (d, z, col, glow) => solid(new THREE.BoxGeometry(0.34, 0.24, d).translate(0, 0, z).rotateX(0.5).rotateY(-turn).translate(p, 4.03, q), col, glow);
    head(0.1, 0, C.metal, 0); head(0.02, 0.06, C.lamp, 1);
  }

  // 2. The machines: flat pieces on a wall. face(origin, angle) gives (x0, x1, y0, y1, proud) boxes along that wall.
  const face = (p, q, turn) => (x0, x1, y0, y1, off, col, glow) =>
    solid(new THREE.BoxGeometry(x1 - x0, y1 - y0, off).translate((x0 + x1) / 2, (y0 + y1) / 2, off / 2).rotateY(turn).translate(p, 0, q), col, glow);
  const word = (put, x, y, h, w, off, col) => addBlockText('ATM', { sCenter: x, yCenter: y, letterH: h, maxW: w, emitRect: (a, b, c, d) => put(a, b, c, d, off, col, 0.6) });
  const machine = (put, x, y, w, frame, off) => { // frame, screen, keys and slot, 0.9 m high
    const h = w / 2;
    put(x - h, x + h, y, y + 0.92, off, frame);
    put(x - h + 0.07, x + h - 0.07, y + 0.08, y + 0.85, off + 0.015, C.dark);
    put(x - h + 0.13, x + h - 0.2, y + 0.4, y + 0.78, off + 0.03, C.screen, 0.9);
    put(x - h + 0.13, x + h - 0.13, y + 0.12, y + 0.28, off + 0.06, C.steel);
    put(x + h - 0.17, x + h - 0.1, y + 0.4, y + 0.7, off + 0.03, C.pale);
  };
  const front = face(0, -0.9, 0);
  for (const x of [4.52, 5.6]) {
    front(x - 0.525, x + 0.525, 0.2, 2.5, 0.06, C.yellow);
    front(x - 0.36, x + 0.36, 1.8, 2.26, 0.08, C.red, 0.5);
    word(front, x, 2.03, 0.24, 0.52, 0.09, C.letters);
    machine(front, x, 0.86, 0.72, C.maroon, 0.08);
  }
  front(7.25, 8.5, 0.18, 2.58, 0.06, C.blue);
  front(7.36, 8.39, 2.1, 2.48, 0.075, C.steel); word(front, 7.87, 2.29, 0.22, 0.6, 0.085, C.letters);
  front(7.36, 8.39, 0.3, 2, 0.075, C.steel);
  front(7.5, 8.25, 0.55, 1.85, 0.09, C.pale); machine(front, 7.87, 0.76, 0.62, C.steel, 0.1);
  front(8.6, 8.72, 1.05, 1.2, 0.04, C.steel);
  const side = face(1.7, 0, -Math.PI / 2); // the north-west side: x runs along +q
  side(-5.25, -4.15, 0.25, 2.45, 0.06, C.metal); machine(side, -4.7, 0.8, 0.72, C.steel, 0.075); word(side, -4.7, 2.1, 0.22, 0.52, 0.075, C.letters);
  side(-7.75, -6.55, 0.25, 2.45, 0.06, C.red); side(-7.63, -6.67, 0.37, 2.33, 0.075, C.pale); machine(side, -7.15, 0.75, 0.72, C.maroon, 0.09); word(side, -7.15, 2.02, 0.24, 0.52, 0.085, C.red);
  // The cut corner with its shelf.
  const cut = face(1.7, -3.1, -Math.atan2(2.2, 2));
  cut(0.9, 2.55, 1, 1.05, 0.42, C.steel); cut(0.9, 2.55, 0.93, 1, 0.05, C.steel);

  // 3. The ground in front: concrete slabs, some darker, and a triangle of brick pavers.
  const L = list => list.map(local);
  lay(L([[226.7, -133.3], [228.3, -131.7], [227.5, -130.3], [225.6, -131.4]]), C.slabDark, 0.055);
  lay(L([[230.9, -130.5], [232.3, -129.1], [230.6, -129.4], [229.7, -129.8]]), C.slabDark, 0.055);
  lay(L([[227.1, -129.9], [234.4, -128.5], [235.6, -125.7], [227.5, -125.7]]), C.paver, 0.055);
  for (let v = -129; v < -125.8; v += 0.42) { const s = local([227.4 + (v < -128.6 ? 2 : 0), v]), e = local([v < -128.6 ? 231.5 : 234.5, v]); line(s, e, 0.03, C.paverLine, 0.068); }
  for (const [a, b] of [[[1.4, 0.9], [9.6, 0.9]], [[2.2, -0.8], [2.2, 2.9]], [[4.6, -0.8], [4.6, 3.4]], [[7, -0.8], [7, 2.6]]]) line(a, b, 0.03, C.joint, 0.062);

  // 4. Two low walls with raised blocks that meet at the cypresses, and the bins.
  const wall = (a, b, blocks) => {
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / n, dv = (b[1] - a[1]) / n;
    for (const [s0, s1, h] of blocks) {
      const y = Math.max(...[s0, s1].map(s => ground(...local([a[0] + du * s, a[1] + dv * s])))) + h;
      block(L([[s0, -0.23], [s1, -0.23], [s1, 0.23], [s0, 0.23]].map(([s, w]) => [a[0] + du * s - dv * w, a[1] + dv * s + du * w])), y, C.concrete);
    }
  };
  wall([227.25, -125.42], [238.2, -125.42], [[0, 3.2, 0.62], [3.2, 5.2, 0.76], [5.2, 7.6, 0.6], [7.6, 9.6, 0.76], [9.6, 10.95, 0.6]]);
  wall([234.6, -128.3], [237.95, -125.7], [[0, 1, 0.72], [1, 2.3, 0.56], [2.3, 3.6, 0.72], [3.6, 4.24, 0.56]]);
  stoneBin(k, THREE, ...local([226.75, -125.45]), -A, 0.74);
  stoneBin(k, THREE, 1.15, 0.2);

  k.kit.prism(ROOF, EAVE, TOP);
  const group = k.finish(), ring = (p, q, r) => Array.from({ length: 8 }, (_, i) => at(p + r * Math.cos(i * Math.PI / 4), q + r * Math.sin(i * Math.PI / 4)));
  group.userData.collide = [WALLS.map(w => at(...w)), ...columns.map(c => ring(...c, 0.3))];
  group.userData.open = true;
  return group;
}

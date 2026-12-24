// landmarks/garage_inside.js: what the walkable parking garages share: decks and slopes, walls, rails, columns, ceiling lights,
// stall lines, parked cars, and the solids that a player meets. Each garage lists its parts in its own frame (u, v, y up):
//
//   const g = garageInside(ctx, { uv, xz, seed, colors })   uv, xz: world to garage frame and back
//   g.deck / slope / wall / rail / column / beam / flight / light / row / keep    see the comments below
//   g.finish()    { geometries, cars }: painted shapes in world metres, and the cars, which are drawn only near the garage
//   g.install(o)  sets the player hooks of landmarks/index.js on o.userData
//
// Which stalls are taken is made up, and is the same for every visitor.
import { walkKit } from './walk_kit.js';
import { buildParkedCars, mulberry32, CAR_COLORS } from './garage_kit.js';

const TILE = 8;        // walk_kit goes through all its parts for every question, so each square of 8 m has a kit of its own
const NEAR = 200;      // metres from the middle of the garage to the camera; the cars are hidden beyond
const LIT = 0.03;      // the faint glow of everything under a ceiling, at night
const PLAIN = 'uUvV';  // sides of a block: u and v are the low ones, U and V the high ones, y the bottom, Y the top

// Do two convex outlines overlap?
const apart = (a, b) => a.some((p, i) => {
  const q = a[(i + 1) % a.length], along = r => r.map(c => c[0] * (q[1] - p[1]) - c[1] * (q[0] - p[0])), A = along(a), B = along(b);
  return Math.max(...B) <= Math.min(...A) || Math.min(...B) >= Math.max(...A);
});
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

export function garageInside({ THREE, paint, material }, { uv, xz, seed, colors: C }) {
  const bags = new Map(), tiles = new Map(), slopes = new Map(), blocked = [], wanted = [], rand = mulberry32(seed);
  const reach = [Infinity, -Infinity, Infinity, -Infinity];

  // ---- shapes. A point is [u, y, v]; n says to which side a face looks.
  const quad = (a, b, c, d, n, hex, glow = 0) => {
    const e = b.map((q, i) => q - a[i]), f = c.map((q, i) => q - a[i]);
    const turned = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] < 0;
    const key = hex + glow;
    if (!bags.has(key)) bags.set(key, { hex, glow, p: [] });
    bags.get(key).p.push(...(turned ? [a, c, b, a, d, c] : [a, b, c, a, c, d]).flat());
  };
  // Block with its bottom and top at the low end of `axis` and at the high end. skip: sides that nobody sees.
  const block = (u0, u1, v0, v1, [b0, t0], [b1, t1], hex, { axis = 'u', skip = '', glow = 0 } = {}) => {
    const low = (u, v) => (axis === 'u' ? u === u0 : v === v0), P = (u, v) => [u, low(u, v) ? b0 : b1, v], Q = (u, v) => [u, low(u, v) ? t0 : t1, v];
    const side = (k, a, b, n) => skip.includes(k) || quad(P(...a), P(...b), Q(...b), Q(...a), n, hex, glow);
    side('u', [u0, v0], [u0, v1], [-1, 0, 0]); side('U', [u1, v0], [u1, v1], [1, 0, 0]);
    side('v', [u0, v0], [u1, v0], [0, 0, -1]); side('V', [u0, v1], [u1, v1], [0, 0, 1]);
    if (!skip.includes('y')) quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), [0, -1, 0], hex, glow);
    if (!skip.includes('Y')) quad(Q(u0, v0), Q(u1, v0), Q(u1, v1), Q(u0, v1), [0, 1, 0], hex, glow);
  };

  // ---- solids, sorted into the tiles that they touch
  const solid = (kind, [u0, u1, v0, v1], ...args) => {
    for (let i = Math.floor((u0 - 1) / TILE); i <= Math.floor((u1 + 1) / TILE); i++) for (let j = Math.floor((v0 - 1) / TILE); j <= Math.floor((v1 + 1) / TILE); j++) {
      const key = i * 4096 + j;
      if (!tiles.has(key)) { tiles.set(key, walkKit()); slopes.set(key, []); }
      if (kind === 'slope') slopes.get(key).push(...args); else tiles.get(key)[kind](...args);
    }
    [u0, -u1, v0, -v1].forEach((q, i) => { reach[i] = i % 2 ? Math.max(reach[i], -q) : Math.min(reach[i], q); });
  };
  const ramp = (u0, u1, v0, v1, ya, yb, axis = 'u', more) => solid('ramp', [u0, u1, v0, v1], u0, u1, v0, v1, ya, yb, axis, more);

  // A deck from height ya at the low end of `axis` to yb at the high end. deep: thickness; 0 is a floor on the ground. sides: edges to draw. open: a roof.
  const deck = (u0, u1, v0, v1, ya, yb = ya, { axis = 'u', deep = 0.3, sides = '', hex = C.floor, open = false, draw = true } = {}) => {
    ramp(u0, u1, v0, v1, ya, yb, axis, { deep });
    if (!draw) return;
    block(u0, u1, v0, v1, [ya - deep, ya], [yb - deep, yb], hex, { axis, skip: `${PLAIN}y`, glow: open ? 0 : LIT });
    if (deep) block(u0, u1, v0, v1, [ya - deep, ya], [yb - deep, yb], C.ceiling, { axis, skip: `Y${[...PLAIN].filter(k => !sides.includes(k)).join('')}`, glow: LIT });
  };
  // A piece of deck with any four corners [u, y, v] in order, each at its own height: a curved ramp is a row of them.
  const slope = (corners, { deep = 0.45, hex = C.floor, open = false, under = true } = {}) => {
    const [a, b, c, d] = corners, U = corners.map(p => p[0]), V = corners.map(p => p[2]), box = [Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)];
    for (const [p, q, r] of [[a, b, c], [a, c, d]]) {
      const n = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]);
      if (Math.abs(n) > 1e-6) solid('slope', box, { deep, at(u, v) { // the height there, or nothing beside the triangle
        const s = ((u - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (v - p[2])) / n, t = ((q[0] - p[0]) * (v - p[2]) - (u - p[0]) * (q[2] - p[2])) / n;
        return s >= -1e-6 && t >= -1e-6 && s + t <= 1 + 1e-6 ? p[1] + (q[1] - p[1]) * s + (r[1] - p[1]) * t : undefined;
      } });
    }
    quad(...corners, [0, 1, 0], hex, open ? 0 : LIT);
    if (under) quad(...corners.map(p => [p[0], p[1] - deep, p[2]]), [0, -1, 0], C.ceiling, LIT);
  };
  // Solid wall; without a colour it is only felt (the shell draws it).
  const wall = (u0, u1, v0, v1, y0, y1, hex, skip = 'y', glow = 0) => {
    solid('wall', [u0, u1, v0, v1], u0, u1, v0, v1, y0, y1);
    blocked.push({ ring: rect(u0, u1, v0, v1), y0, y1 });
    if (hex) block(u0, u1, v0, v1, [y0, y1], [y0, y1], hex, { skip, glow });
  };
  const prism = (ring, y0, y1) => {
    const U = ring.map(p => p[0]), V = ring.map(p => p[1]);
    solid('prism', [Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)], ring, y0, y1);
  };
  const column = (u, v, y0, y1, r = 0.3) => wall(u - r, u + r, v - r, v + r, y0, y1, C.column, 'yY', LIT);
  // Two bars on posts along `axis` from s0 to s1 at t, on a floor that goes from ya to yb. felt: false where a wall stands there already.
  const rail = (axis, s0, s1, t, ya, yb = ya, { felt = true, gap = 4.4 } = {}) => {
    const put = (a, b, w, h0, h1, k0, k1, skip) => (axis === 'u' ? block(a, b, t - w, t + w, [h0, h1], [k0, k1], C.rail, { skip: skip ? 'uU' : 'uUyY' }) : block(t - w, t + w, a, b, [h0, h1], [k0, k1], C.rail, { axis: 'v', skip: skip ? 'vV' : 'vVyY' }));
    for (const h of [0.6, 1.08]) put(s0, s1, 0.035, ya + h, ya + h + 0.07, yb + h, yb + h + 0.07, true);
    const n = Math.max(1, Math.round((s1 - s0) / gap)), y = s => ya + (yb - ya) * (s - s0) / (s1 - s0);
    for (let i = 0; i <= n; i++) { const s = s0 + 0.04 + (s1 - s0 - 0.08) * i / n; put(s - 0.035, s + 0.035, 0.035, y(s) - 0.02, y(s) + 1.1, y(s) - 0.02, y(s) + 1.1); }
    if (!felt) return;
    for (let i = 0, m = Math.max(1, Math.ceil((s1 - s0) / 8)); i < m; i++) {
      const a = s0 + (s1 - s0) * i / m, b = s0 + (s1 - s0) * (i + 1) / m, y0 = Math.min(y(a), y(b)) - 0.3, y1 = Math.max(y(a), y(b)) + 2.6; // nobody jumps over it
      if (axis === 'u') wall(a, b, t - 0.06, t + 0.06, y0, y1); else wall(t - 0.06, t + 0.06, a, b, y0, y1);
    }
  };
  // A flight of stairs along v from height y0 to y1. up: 1 when it climbs toward the high v, -1 toward the low one.
  const flight = (u0, u1, v0, v1, y0, y1, up, hex = C.column) => {
    const n = Math.round((y1 - y0) / 0.26), d = (v1 - v0) / n, h = (y1 - y0) / n, [low, high] = up > 0 ? [y0, y1] : [y1, y0];
    ramp(u0, u1, v0, v1, low, high, 'v', { rise: h, deep: 0.14 });
    for (let i = 0; i < n; i++) { const a = up > 0 ? v0 + d * i : v1 - d * (i + 1); block(u0, u1, a, a + d, [y0 + h * i, y0 + h * (i + 1)], [y0 + h * i, y0 + h * (i + 1)], hex, { skip: up > 0 ? 'uUVy' : 'uUvy', glow: LIT }); }
    quad([u0, low - 0.1, v0], [u1, low - 0.1, v0], [u1, high - 0.1, v1], [u0, high - 0.1, v1], [0, -1, 0], C.ceiling, LIT);
  };
  const light = (axis, s, t, y) => { // a flat strip under the ceiling
    const [a, b] = axis === 'u' ? [0.9, 0.16] : [0.16, 0.9], [u, v] = axis === 'u' ? [s, t] : [t, s];
    quad([u - a, y, v - b], [u + a, y, v - b], [u + a, y, v + b], [u - a, y, v + b], [0, -1, 0], C.lamp, 1);
  };
  const beam = (u0, u1, v0, v1, y, low) => block(u0, u1, v0, v1, [low, y], [low, y], C.ceiling, { skip: u1 - u0 < v1 - v0 ? 'vVY' : 'uUY', glow: LIT });
  // No car here, for a door or a lane.
  const keep = (u0, u1, v0, v1, y0 = -99, y1 = 99) => blocked.push({ ring: rect(u0, u1, v0, v1), y0, y1 });

  // Stalls that follow each other along `axis` from s0 to s1 and reach across from t0 to t1. y(u, v): height of the deck.
  // lean: how far a line moves along the row on its way across. double: two cars, head to head. open: on a roof. lines: false where the shell draws them.
  const row = (axis, s0, s1, t0, t1, y, { pitch = 2.75, lean = 0, double = false, taken = 0.5, open = false, lines = true } = {}) => {
    const at = (s, t) => (axis === 'u' ? [s, t] : [t, s]), n = Math.floor((s1 - s0) / pitch + 1e-6), k = Math.hypot(lean, t1 - t0);
    const [a, b] = [(t1 - t0) / k * 0.05, lean / k * 0.05], point = (s, t) => { const [u, v] = at(s, t); return [u, y(u, v) + 0.03, v]; };
    for (let i = 0; i <= n; i++) {
      const s = s0 + i * pitch;
      if (lines) quad(point(s - a, t0 + b), point(s + a, t0 - b), point(s + lean + a, t1 - b), point(s + lean - a, t1 + b), [0, 1, 0], C.line, open ? 0 : 2 * LIT);
      for (const f of i === n ? [] : double ? [0.255, 0.745] : [0.5]) {
        const free = rand() > taken, back = rand() < 0.3, kind = rand() < 0.4 ? 'suv' : 'sedan', colorHex = CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)];
        const [u, v] = at(s + pitch / 2 + lean * f + (rand() - 0.5) * 0.14, t0 + (t1 - t0) * f + (rand() - 0.5) * 0.2);
        const [du, dv] = at(lean, t1 - t0), yaw = Math.atan2(du, dv) + (back ? Math.PI : 0) + (rand() - 0.5) * 0.04;
        if (!free) wanted.push({ u, v, y: y(u, v), yaw, kind, colorHex });
      }
    }
  };

  function finish() {
    const centre = [(reach[0] + reach[1]) / 2, (reach[2] + reach[3]) / 2], [x0, z0] = xz(...centre), [x1, z1] = xz(centre[0] + 1, centre[1]);
    const turn = Math.atan2(z0 - z1, x1 - x0), spots = [];
    const outline = ({ u, v, yaw }, long, wide) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [u + Math.sin(yaw) * a * long + Math.cos(yaw) * b * wide, v + Math.cos(yaw) * a * long - Math.sin(yaw) * b * wide]);
    for (const car of wanted) {
      const ring = outline(car, 2.32, 0.96);
      if (blocked.some(b => b.y0 < car.y + 1.5 && b.y1 > car.y + 0.1 && !apart(ring, b.ring) && !apart(b.ring, ring))) continue;
      if (spots.some(c => Math.abs(c.y - car.y) < 1.5 && Math.hypot(c.u - car.u, c.v - car.v) < 5 && !apart(ring, c.ring) && !apart(c.ring, ring))) continue;
      car.ring = ring;
      spots.push(car);
      prism(outline(car, 2.2, 0.88), car.y - 0.3, car.y + 1.45);
    }
    const cars = new THREE.LOD(); // the renderer itself switches it by the distance from the camera
    cars.position.set(x0, 0, z0);
    cars.addLevel(buildParkedCars({ THREE, material, spots, toWorld: (u, y, v, yaw) => { const [x, z] = xz(u, v); return [x - x0, y, z - z0, yaw + turn]; } }), 0);
    cars.addLevel(new THREE.Object3D(), NEAR, 0.05);
    const geometries = [...bags.values()].map(({ hex, glow, p }) => {
      for (let i = 0; i < p.length; i += 3) [p[i], p[i + 2]] = xz(p[i], p[i + 2]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.computeVertexNormals();
      return paint(g, hex, glow);
    });
    return { geometries, cars };
  }

  // Finds the tile and passes the question on. Most calls end at the first line: the point is not in the garage.
  function install(object) {
    const corners = [[0, 2], [1, 2], [1, 3], [0, 3]].map(([a, b]) => xz(reach[a], reach[b])), X = corners.map(p => p[0]), Z = corners.map(p => p[1]);
    const [x0, x1, z0, z1] = [Math.min(...X) - 1, Math.max(...X) + 1, Math.min(...Z) - 1, Math.max(...Z) + 1], far = (x, z) => x < x0 || x > x1 || z < z0 || z > z1;
    const same = (u, v) => [u, v], away = { x: 1e9, y: 0, z: 1e9 };
    for (const [key, kit] of tiles) {
      const stub = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, userData: {} };
      kit.install(stub, { uv: same, xz: same });
      tiles.set(key, { ...stub.userData, slopes: slopes.get(key) });
    }
    const tile = (u, v) => tiles.get(Math.floor(u / TILE) * 4096 + Math.floor(v / TILE));
    const floorAt = (x, z, y) => {
      if (far(x, z)) return -Infinity;
      const [u, v] = uv(x, z), t = tile(u, v);
      if (!t) return -Infinity;
      let h = t.floorAt(u, v, y);
      if (y !== undefined) for (const s of t.slopes) { const q = s.at(u, v); if (q <= y + 0.9 && q > h) h = q; }
      return h;
    };
    const ceilAt = (x, z, y) => {
      if (far(x, z)) return Infinity;
      const [u, v] = uv(x, z), t = tile(u, v);
      if (!t) return Infinity;
      let h = t.ceilAt(u, v, y);
      for (const s of t.slopes) { const q = s.at(u, v) - s.deep; if (q > y + 0.6 && q < h) h = q; }
      return h;
    };
    let last = null, here = null;
    const resolveCollision = (pos, r) => {
      if (far(pos.x, pos.z)) { last = here = null; return; }
      const to = uv(pos.x, pos.z), gone = last ? Math.hypot(to[0] - last[0], to[1] - last[1]) : 0;
      // Short sub-steps from the last place, as in walk_kit: a fast rider cannot jump through a rail.
      const k = gone > 0.3 && gone < 2.5 ? Math.ceil(gone / 0.3) : 1, p = { x: k > 1 ? last[0] : to[0], y: pos.y, z: k > 1 ? last[1] : to[1] };
      const du = (to[0] - p.x) / k, dv = (to[1] - p.z) / k;
      for (let i = 0; i < k; i++) {
        p.x += du; p.z += dv;
        const t = tile(p.x, p.z);
        if (t !== here) { t?.resolveCollision(away, r); here = t; } // it forgets the last visit
        t?.resolveCollision(p, r);
      }
      last = [p.x, p.z];
      if (p.x !== to[0] || p.z !== to[1]) [pos.x, pos.z] = xz(p.x, p.z);
    };
    const roofed = (x, y, z) => {
      if (far(x, z)) return false;
      const [u, v] = uv(x, z), t = tile(u, v);
      return !!t && (t.roofed(u, y, v) || t.slopes.some(s => { const q = s.at(u, v); return y < q && y > q - s.deep; }));
    };
    Object.assign(object.userData, { collide: [], floorAt, ceilAt, roofed, resolveCollision });
  }

  return { quad, block, deck, slope, ramp, wall, prism, rail, column, beam, flight, light, keep, row, finish, install };
}

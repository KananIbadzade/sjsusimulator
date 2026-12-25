// walks.js: the foot walks of the campus as one joined concrete floor.
//
// A walk of the map is only a line and a width. Drawn one by one, two walks lie over each other where they meet. Here all
// walks together are one shape: a point is paved when it lies on any walk, or in the round corner between two of them
// (radius ROUND). planFloor() finds the outline of that shape, layFloor() lays one floor on the terrain, with a low edge to the lawn.
//
// The floor is cut from the triangles of the terrain. A triangle that is all paved is laid whole; one that the outline
// crosses is split into four until a straight cut fits the outline, so long straight walks need few triangles.
//
// slabJobs() adds what one sees only from near: slabs of slightly different gray and the joints between them. Where two walks
// cross, the wider or longer one keeps its slabs, and the other one stops at its side.
import { toPts, closest, Grid } from './geom.js';

export const PATH_MIN = 3.2;  // metres. Most foot ways of the map have no width and arrive as 2.4, too narrow to read as a walk
const EXTRA = [ // walks that the map does not have
  { k: 'path', w: 4.2, p: [-166, 167, -176, 149] },    // alley between Uchida Hall and the Spartan Complex
  { k: 'path', w: 7.4, p: [-293.8, 8, -314.7, 20.3] },  // between the library and the Science Building
  { k: 'path', w: 3.2, p: [-291.1, 12.6, -295.5, 15.3] }, // the bicycle racks beside it
];
export const withExtra = paths => paths.concat(EXTRA);
export const walkWidth = p => Math.max(p.w, PATH_MIN);

const ROUND = 1.2;            // radius of the corners where walks meet (m)
const FINE = 8, FIT = 0.04;   // smallest triangle: 1/8 of a terrain cell; largest gap between a cut and the outline (m)
const GAP = 0.8;              // lawn narrower than this between a walk and another walk, a plaza or a wall is paved too (m)
const LIFT = 0.065, FOOT = -0.03; // height of the floor above the ground, and of the lower end of its edge
const SLAB = { long: 2, wide: 1.7, tone: 0.07, joint: 0.035, lift: 0.075, line: 0.083 };

// lines: [{ pts: [[x, z], ...], half, id, open: [start, end] }]; an open end was cut by a wall or a plaza and runs on into it.
// skip(x, z) is true where something stops the walks: a wall, a plaza, a street.
export function planWalks(lines, skip) {
  const segs = [], grid = new Grid(8), pad = 2 * ROUND;
  for (const l of lines) {
    const pts = l.pts.map(p => [...p]), end = pts.length - 1;
    [[0, 1], [end, end - 1]].forEach(([i, j], k) => {
      const [x, z] = pts[i], [a, b] = pts[j], L = Math.hypot(x - a, z - b);
      if (l.open[k]) pts[i] = [x + (x - a) / L * l.half * 1.5, z + (z - b) / L * l.half * 1.5];
    });
    for (let i = 0; i < end; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.01) continue;
      const s = { ax, az, ux: (bx - ax) / L, uz: (bz - az) / L, L, half: l.half, id: l.id, flat: [i === 0, i === end - 1] }, r = l.half + pad;
      grid.add(segs.length, Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r);
      segs.push(s);
    }
  }
  // The end of a walk is cut square, but round where it lies on a walk of about its width or more: that fills the outside of the bend.
  segs.forEach(s => s.flat.forEach((flat, k) => {
    if (!flat) return;
    const x = s.ax + (k ? s.ux * s.L : 0), z = s.az + (k ? s.uz * s.L : 0);
    s.flat[k] = !grid.at(x, z).some(i => segs[i].id !== s.id && segs[i].half > s.half * 0.6 && closest(x, z, segs[i].ax, segs[i].az, segs[i].ax + segs[i].ux * segs[i].L, segs[i].az + segs[i].uz * segs[i].L)[2] < segs[i].half ** 2);
  }));

  const near = [];
  function onWalk(x, z) {
    let n = 0;
    for (const i of grid.at(x, z)) {
      const s = segs[i], dx = x - s.ax, dz = z - s.az, t = dx * s.ux + dz * s.uz, over = t < 0 ? -t : t > s.L ? t - s.L : 0;
      const side = dz * s.ux - dx * s.uz, wide = Math.abs(side) - s.half;
      let d, gx, gz; // distance to the edge of this walk and the direction away from it
      if (over && !s.flat[t < 0 ? 0 : 1]) {
        const ex = dx - (t < 0 ? 0 : s.ux * s.L), ez = dz - (t < 0 ? 0 : s.uz * s.L), r = Math.hypot(ex, ez);
        d = r - s.half; gx = ex / r; gz = ez / r;
      } else {
        if (over) continue; // past a square end
        const k = side < 0 ? -1 : 1;
        d = wide; gx = -s.uz * k; gz = s.ux * k;
      }
      if (d <= 0) return true;
      if (d < pad) { const q = near[n] ||= {}; q.d = d; q.gx = gx; q.gz = gz; n++; }
    }
    // The round corner: the circle of radius ROUND that touches both edges. The point is paved when it lies between the
    // corner and the circle.
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = near[i], b = near[j], k = a.gx * b.gx + a.gz * b.gz;
      if (k < -0.9 && a.d + b.d < GAP) return true;
      if (Math.abs(k) > 0.985) continue; // the same edge, or two walks side by side
      const p = ROUND - a.d, q = ROUND - b.d, m = 1 - k * k, u = (p - k * q) / m, v = (q - k * p) / m;
      if (u >= 0 && v >= 0 && u * p + v * q > ROUND * ROUND) return true;
    }
    for (let i = 0; i < n; i++) if (near[i].d < GAP && skip(x + near[i].gx * (GAP - near[i].d), z + near[i].gz * (GAP - near[i].d))) return true;
    return false;
  }
  return { segs, grid, onWalk, paved: (x, z) => onWalk(x, z) && !skip(x, z) };
}

// A slow yes-or-no question about a place, asked on a raster first: only near a change does a point need its own answer.
export function quick(stop, step = 1.5) {
  const W = 1 << 16, points = new Map(), blocks = new Map();
  const point = (i, j) => { const k = i * W + j; let v = points.get(k); if (v === undefined) points.set(k, v = stop(i * step, j * step) ? 1 : 0); return v; };
  return (x, z) => {
    const i = Math.round(x / step), j = Math.round(z / step), k = i * W + j;
    let n = blocks.get(k);
    if (n === undefined) { n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) n += point(i + a, j + b); blocks.set(k, n); }
    return n === 9 || (n > 0 && stop(x, z));
  };
}

// The floor as a plan of numbers. What to ask at each point is slow and the answers never change, so the campus brings its plan
// along (data/walk_floor.json, made by tools/plan_walk_floor.mjs) and the page only lays it with layFloor().
//   cells: the terrain cells that hold floor, as steps from one to the next
//   ops:   one digit for each triangle, in the order of layFloor(): 0 open, 1 paved, 2 to 7 cut, 8 split into four
//   cuts:  two numbers for each cut: where it crosses the two sides, in 1/512, and whether there is a low edge to the lawn
const ROW = 4096, PARTS = 512, SPLIT = 8;
const lattice = ({ x0, z0, sx, sz }) => (i, j) => [x0 + i * sx / FINE, z0 + j * sz / FINE];
const between = (p, q, k) => [p[0] + (q[0] - p[0]) * k / PARTS, p[1] + (q[1] - p[1]) * k / PARTS];
const corners = (i, j) => [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(p => p.map(v => v * FINE));
const quarters = (a, b, c) => { const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [bc, ca, ab]]; };

// A triangle V with one corner o that differs from the other two. `only`: o alone is paved, else o alone is open.
function cutOf(at, V, k, only, s, t) {
  const o = at(...V[k]), p = at(...V[(k + 1) % 3]), q = at(...V[(k + 2) % 3]); // s and t count from the paved end
  const m = only ? between(o, p, s) : between(p, o, s), n = only ? between(o, q, t) : between(q, o, t), L = Math.hypot(n[0] - m[0], n[1] - m[1]);
  let nx = -(n[1] - m[1]) / (L || 1), nz = (n[0] - m[0]) / (L || 1);
  if (((o[0] - m[0]) * nx + (o[1] - m[1]) * nz < 0) !== only) { nx = -nx; nz = -nz; } // away from the paving
  return { m, n, L, nx, nz, poly: only ? [o, m, n] : [m, p, q, n] };
}

export function planFloor({ segs, onWalk, paved }, field) {
  const { x0, z0, sx, sz } = field, at = lattice(field), found = new Set(), cells = [], cuts = [];
  for (const s of segs) {
    const r = s.half + ROUND, n = Math.ceil(s.L / 2);
    for (let k = 0; k <= n; k++) {
      const x = s.ax + s.ux * s.L * k / n, z = s.az + s.uz * s.L * k / n;
      for (let i = Math.floor((x - r - x0) / sx); i <= (x + r - x0) / sx; i++) for (let j = Math.floor((z - r - z0) / sz); j <= (z + r - z0) / sz; j++) found.add(j * ROW + i);
    }
  }
  let seen, ops = '';
  const has = (i, j) => { const k = j * ROW * FINE + i; let v = seen.get(k); if (v === undefined) seen.set(k, v = paved(...at(i, j))); return v; };
  const known = new Map(); // the triangle on the other side asks for the same cut
  const cross = (a, b) => { // the outline between a paved point a and an open point b
    const key = [a, b].join();
    let lo = known.get(key);
    if (lo !== undefined) return lo;
    lo = 0;
    for (let step = PARTS / 2; step >= 1; step /= 2) if (paved(...between(at(...a), at(...b), lo + step))) lo += step;
    known.set(key, lo);
    return lo;
  };
  function look(a, b, c, size) {
    const step = Math.max(1, size >> 2), count = size / step, V = [a, b, c], I = V.map(p => has(...p)), yes = I.filter(Boolean).length;
    let same = yes === 0 || yes === 3, cut = null, k, s, t;
    if (!same) { // one corner differs from the other two
      k = I.findIndex(v => v === (yes === 1));
      const o = V[k], p = V[(k + 1) % 3], q = V[(k + 2) % 3];
      s = yes === 1 ? cross(o, p) : cross(p, o); t = yes === 1 ? cross(o, q) : cross(q, o);
      cut = cutOf(at, V, k, yes === 1, s, t);
    }
    if (size > 1 && (same || cut)) for (let i = 0; i <= count; i++) for (let j = 0; i + j <= count; j++) {
      const p = [0, 1].map(h => a[h] + (b[h] - a[h]) / count * i + (c[h] - a[h]) / count * j), v = has(...p);
      if (same) { if (v !== I[0]) { same = false; i = count; break; } continue; }
      const [x, z] = at(...p), d = (x - cut.m[0]) * cut.nx + (z - cut.m[1]) * cut.nz;
      if (Math.abs(d) > FIT && (d < 0) !== v) { cut = null; i = count; break; }
    }
    if (cut && size > 1) for (let h = 0.25; h < 1; h += 0.25) {
      const x = cut.m[0] + (cut.n[0] - cut.m[0]) * h, z = cut.m[1] + (cut.n[1] - cut.m[1]) * h, dx = cut.nx * FIT, dz = cut.nz * FIT;
      if (paved(x + dx, z + dz) || !paved(x - dx, z - dz)) { cut = null; break; }
    }
    if (same) { ops += yes ? 1 : 0; return; }
    if (cut) {
      const { m, n, L, nx, nz } = cut, edge = L > 0.01 && !onWalk((m[0] + n[0]) / 2 + nx * 0.06, (m[1] + n[1]) / 2 + nz * 0.06);
      ops += 2 + k * 2 + (yes - 1);
      cuts.push(s * 2 + (edge ? 1 : 0), t);
      return;
    }
    ops += SPLIT;
    for (const q of quarters(a, b, c)) look(...q, size / 2);
  }
  let last = 0;
  for (const cell of [...found].sort((a, b) => a - b)) {
    const j = Math.floor(cell / ROW), [a, b, c, d] = corners(cell - j * ROW, j), before = ops;
    seen = new Map();
    look(a, b, c, FINE); look(d, c, b, FINE);
    if (ops === before + '00') { ops = before; continue; }
    cells.push(cell - last); last = cell;
  }
  return { cells, ops, cuts };
}

// Lays the floor. emit(polygon) gets corners [x, z], each polygon inside one triangle of the terrain; edge(a, b, out) gets
// each piece of outline that borders open ground.
export function layFloor({ cells, ops, cuts }, field, emit, edge) {
  const at = lattice(field);
  let next = 0, k = 0, cell = 0;
  function lay(a, b, c) {
    const op = +ops[next++], V = [a, b, c];
    if (op === 1) emit(V.map(p => at(...p)));
    else if (op === SPLIT) for (const q of quarters(a, b, c)) lay(...q);
    else if (op) {
      const s = cuts[k++], { m, n, nx, nz, poly } = cutOf(at, V, op - 2 >> 1, op % 2 === 0, s >> 1, cuts[k++]);
      emit(poly);
      if (s & 1) edge(m, n, [nx, nz]);
    }
  }
  for (const step of cells) {
    cell += step;
    const j = Math.floor(cell / ROW), [a, b, c, d] = corners(cell - j * ROW, j);
    lay(a, b, c); lay(d, c, b);
  }
}
export const WALK = { lift: LIFT, foot: FOOT, top: SLAB.lift }; // top: of the slabs, where people stand

// Jobs for nearCells(): slabs and joints of each line. job = [point, (draw) => ...], where draw.quad gets four corners
// [x, z, lift] and a tone (0 = joint, else a factor for the gray of the floor).
export function slabJobs(lines, { segs, grid, paved }) {
  const rank = new Map(); // which walk keeps its slabs at a crossing
  lines.forEach(l => rank.set(l.id, Math.max(rank.get(l.id) || 0, l.half * 1000 + l.pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l.pts[i - 1][0], p[1] - l.pts[i - 1][1]) : 0), 0) + l.id * 1e-6)));
  const free = (x, z, id) => paved(x, z) && !grid.at(x, z).some(i => {
    const s = segs[i];
    if (s.id === id || rank.get(s.id) < rank.get(id)) return false;
    const dx = x - s.ax, dz = z - s.az, t = dx * s.ux + dz * s.uz;
    return t > 0 && t < s.L && Math.abs(dz * s.ux - dx * s.uz) < s.half;
  });
  const jobs = [];
  for (const { pts, half, id } of lines) {
    const lanes = Math.max(2, Math.round(2 * half / SLAB.wide)), wide = 2 * half / lanes;
    let s = 0, n = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      if (L < 0.05) continue;
      const P = (t, o) => [ax + ux * t - uz * o, az + uz * t + ux * o];
      const stops = [0];
      for (let k = Math.floor(s / SLAB.long) + 1; k * SLAB.long < s + L - 0.02; k++) if (k * SLAB.long - s > 0.02) stops.push(k * SLAB.long - s);
      stops.push(L);
      for (let k = 0; k + 1 < stops.length; k++) {
        const a = stops[k], b = stops[k + 1], first = k > 0, no = Math.floor((s + (a + b) / 2) / SLAB.long);
        n++;
        jobs.push([P((a + b) / 2, 0), draw => {
          const line = (p, q) => { // a joint from p to q, only where this walk keeps its slabs
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]), c = Math.ceil(l / 0.2), w = [-(q[1] - p[1]) / l * SLAB.joint / 2, (q[0] - p[0]) / l * SLAB.joint / 2], m = t => [p[0] + (q[0] - p[0]) * t / c, p[1] + (q[1] - p[1]) * t / c];
            let from = -1;
            for (let t = 0; t <= c; t++) {
              const ok = t < c && free(...m(t + 0.5), id);
              if (ok && from < 0) from = t;
              if (!ok && from >= 0) { const g = m(from), h = m(t); from = -1; draw([[g[0] - w[0], g[1] - w[1]], [h[0] - w[0], h[1] - w[1]], [h[0] + w[0], h[1] + w[1]], [g[0] + w[0], g[1] + w[1]]].map(v => [...v, SLAB.line]), 0); }
            }
          };
          for (let r = 0; r < lanes; r++) {
            const o = -half + r * wide, e = 0.02, ring = [P(a, o + e), P(b, o + e), P(b, o + wide - e), P(a, o + wide - e)];
            const h = Math.sin((no * 12.9898 + r * 78.233 + id * 37.719) % 6.2832) * 43758.5453, tone = 1 + (h - Math.floor(h) - 0.5) * SLAB.tone;
            if ([...ring, P((a + b) / 2, o + wide / 2)].every(p => free(...p, id))) draw(ring.map(p => [...p, SLAB.lift]), tone);
            if (r) line(P(a, o), P(b, o));
          }
          if (first) line(P(a, -half), P(a, half));
          for (const k of [-1, 1]) if (paved(...P((a + b) / 2, k * (half + 0.15)))) line(P(a, k * half * 0.999), P(b, k * half * 0.999)); // along another walk
        }]);
      }
      s += L;
    }
  }
  return jobs;
}

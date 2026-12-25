// geom.js: small 2D helpers shared by buildings, trees, the player and landmarks.
// Footprints arrive as flat [x0, z0, x1, z1, ...] rings in local metres (outer ring first, holes after).

export const toPts = flat => { const p = []; for (let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]); return p; };

// Deterministic 0..1 hash of a string or number, for per-building and per-tree jitter that stays put across reloads.
export function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

// A seeded random generator (mulberry32).
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Even-odd point in polygon over all rings (holes count as outside).
export function inside(rings, x, z) {
  let c = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// The same answer as inside(), for rings that are asked many times: (x, z) => is it inside? The edges are sorted into rows by
// z once, so that a question looks at a few of them only.
export function insideOf(rings) {
  const E = [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    x0 = Math.min(x0, xi); x1 = Math.max(x1, xi); z0 = Math.min(z0, zi); z1 = Math.max(z1, zi);
    if (zi !== zj) E.push([xi, zi, xj, zj]);
  }
  const n = Math.max(1, Math.min(256, E.length >> 2)), k = n / (z1 - z0 || 1), row = z => Math.min(n - 1, Math.floor((z - z0) * k));
  const rows = Array.from({ length: n }, () => []);
  for (const e of E) for (let q = row(Math.min(e[1], e[3])); q <= row(Math.max(e[1], e[3])); q++) rows[q].push(...e);
  return (x, z) => {
    if (!(x >= x0 && x <= x1 && z >= z0 && z <= z1)) return false;
    const e = rows[row(z)];
    let c = false;
    for (let i = 0; i < e.length; i += 4) {
      const zi = e[i + 1], zj = e[i + 3];
      if ((zi > z) !== (zj > z) && x < (e[i + 2] - e[i]) * (z - zi) / (zj - zi) + e[i]) c = !c;
    }
    return c;
  };
}

export const centroid = r => { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; };
export const area = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };

// Uniform grid over bounding boxes: "which footprints are near (x, z)" without scanning them all. No allocation
// per query, so it is safe to call many times a frame (collision, camera, tree scatter).
export class Grid {
  constructor(cell = 16) { this.cell = cell; this.map = new Map(); }
  key(i, j) { return i * 65536 + j; }
  add(item, x0, z0, x1, z1) {
    const c = this.cell;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) {
      const k = this.key(i, j); let l = this.map.get(k);
      if (!l) this.map.set(k, l = []);
      l.push(item);
    }
  }
  at(x, z) { return this.map.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell))) || EMPTY; }
}
const EMPTY = [];

// Closest point on segment ab to p, as [x, z, distance squared].
export function closest(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  const x = ax + dx * t, z = az + dz * t;
  return [x, z, (px - x) ** 2 + (pz - z) ** 2];
}

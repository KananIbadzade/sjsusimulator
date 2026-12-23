// avatar_shapes.js: builds the smooth body parts of the characters (avatar_design.js) from tables. Plain colored geometry, no textures.
// Character space: front = -z, up = +y, metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D = Math.PI / 180;
export const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
export const mul = (a, k) => '#' + new THREE.Color(a).multiplyScalar(k).getHexString();
export const mirror = make => [-1, 1].map(make);

// ---- surfaces made of horizontal rows: [y, half width, front depth, back depth, roundness (2 = ellipse), z shift]
const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
export function ringPoint([y, rx, zf, zb = zf, n = 2, cz = 0], a) {
  const s = Math.sin(a), c = Math.cos(a);
  return [rx * pw(s, 2 / n), y, cz - (c >= 0 ? zf : zb) * pw(c, 2 / n)];
}
const full = r => [r[0], r[1], r[2], r[3] ?? r[2], r[4] ?? 2, r[5] ?? 0];
export function rowAt(rows, y) {
  const R = rows.map(full); if (R[0][0] > R.at(-1)[0]) R.reverse();
  if (y <= R[0][0]) return R[0]; if (y >= R.at(-1)[0]) return R.at(-1);
  const i = R.findIndex(r => r[0] >= y), a = R[i - 1], b = R[i], t = (y - a[0]) / (b[0] - a[0]);
  return a.map((v, k) => v + (b[k] - v) * t);
}
export const frontZ = (rows, x, y) => { const [, rx, zf, , n, cz] = rowAt(rows, y); return cz - zf * Math.max(0, 1 - Math.abs(x / rx) ** n) ** (1 / n); };
export const backZ = (rows, x, y) => { const [, rx, , zb, n, cz] = rowAt(rows, y); return cz + zb * Math.max(0, 1 - Math.abs(x / rx) ** n) ** (1 / n); };

// Closed grid of points (rows of equal length, bottom to top, columns front -> +x -> back) to a smooth geometry.
export function grid(rows) {
  const pos = [], idx = [], n = rows[0].length;
  rows.forEach(r => r.forEach(p => pos.push(...p)));
  const same = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]) < 1e-6;
  const tri = (a, b, c) => { if (!same(a, b) && !same(b, c) && !same(a, c)) idx.push(a, b, c); };
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n;
    tri(a, c, b); tri(b, c, d);
  }
  return finish(pos, idx);
}
function finish(pos, idx, flat = false) {
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (flat) { g = g.toNonIndexed(); g.computeVertexNormals(); return g; }
  // weld normals of points that share a place (poles)
  g.computeVertexNormals();
  const nrm = g.attributes.normal, sum = new Map(), key = i => [0, 1, 2].map(k => Math.round(pos[i * 3 + k] * 1e5)).join();
  for (let i = 0; i < nrm.count; i++) { const k = key(i), v = sum.get(k) || new THREE.Vector3(); v.x += nrm.getX(i); v.y += nrm.getY(i); v.z += nrm.getZ(i); sum.set(k, v); }
  for (let i = 0; i < nrm.count; i++) { const v = sum.get(key(i)).clone().normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
  return g.toNonIndexed();
}
const disc = (ring, up) => { // flat lid with its own normals
  const c = ring.reduce((a, p) => [a[0] + p[0] / ring.length, a[1] + p[1] / ring.length, a[2] + p[2] / ring.length], [0, 0, 0]);
  const pos = [...c], idx = []; ring.forEach(p => pos.push(...p));
  ring.forEach((_, j) => { const a = 1 + j, b = 1 + (j + 1) % ring.length; idx.push(0, ...(up ? [b, a] : [a, b])); });
  return finish(pos, idx, true);
};
const angles = seg => Array.from({ length: seg }, (_, j) => j / seg * Math.PI * 2);

// Smooth body part from rows. top / bottom: 'round' closes with a dome, 'flat' with a lid, '' stays open (hidden inside another part).
export function loft(rows, seg = 10, { top = '', bottom = '' } = {}) {
  let R = rows.map(full); if (R[0][0] > R.at(-1)[0]) R.reverse();
  const cap = (r, s) => { const h = Math.min(r[1], r[2]) * 0.8 * s; return [[r[0] + h * 0.62, r[1] * 0.76, r[2] * 0.76, r[3] * 0.76, r[4], r[5]], [r[0] + h, 0, 0, 0, 2, r[5]]]; };
  if (top === 'round') R = [...R, ...cap(R.at(-1), 1)];
  if (bottom === 'round') R = [...cap(R[0], -1).reverse(), ...R];
  const pts = R.map(r => angles(seg).map(a => ringPoint(r, a))), out = [grid(pts)];
  if (top === 'flat') out.push(disc(pts.at(-1), true));
  if (bottom === 'flat') out.push(disc(pts[0], false));
  return out.length > 1 ? mergeGeometries(out) : out[0];
}
export const ball = (rx, ry, rz, x = 0, y = 0, z = 0, seg = 8, rows = 5) =>
  grid(Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows * Math.PI; return angles(seg).map(a => [x + rx * Math.sin(t) * Math.sin(a), y - ry * Math.cos(t), z - rz * Math.sin(t) * Math.cos(a)]); }));

// Round tube along points, with a radius per point ([rx, rz] or r). Ends are closed with domes.
export function tube(path, radii, seg = 6) {
  const P = path.map(p => new THREE.Vector3(...p)), rows = [];
  P.forEach((p, i) => {
    const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
    const side = Math.abs(t.x) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const v = side.clone().cross(t).normalize(), u = t.clone().cross(v).normalize();
    const [ru, rv] = Array.isArray(radii[i]) ? radii[i] : [radii[i], radii[i]];
    const ring = (q, k) => angles(seg).map(a => q.clone().addScaledVector(u, Math.sin(a) * ru * k).addScaledVector(v, -Math.cos(a) * rv * k).toArray());
    const r = Math.min(ru, rv);
    if (i === 0) rows.push(ring(p.clone().addScaledVector(t, -r * 0.7), 0.001).map(() => p.clone().addScaledVector(t, -r * 0.7).toArray()));
    rows.push(ring(p, 1));
    if (i === P.length - 1) rows.push(ring(p, 1).map(() => p.clone().addScaledVector(t, r * 0.7).toArray()));
  });
  const g = grid(rows), pos = g.attributes.position; // turn inside out if the frame was left-handed
  const c = new THREE.Vector3(), a = new THREE.Vector3(), nn = new THREE.Vector3(); let s = 0;
  P.forEach(p => c.addScaledVector(p, 1 / P.length));
  for (let i = 0; i < pos.count; i++) { a.fromBufferAttribute(pos, i); let best = P[0]; for (const p of P) if (p.distanceTo(a) < best.distanceTo(a)) best = p; s += nn.fromBufferAttribute(g.attributes.normal, i).dot(a.sub(best)); }
  return s < 0 ? flip(g) : g;
}
function flip(g) {
  for (const k of ['position', 'normal']) { const a = g.attributes[k]; for (let i = 0; i < a.count; i += 3) { const p = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...p); } }
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

// ---- flat shapes that lie on the front of a surface: eyes, brows, lips, prints, pockets
export function decal(rows, pts, off = 0.003) {
  const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (area > 0) pts = [...pts].reverse(); // seen from -z the order is mirrored
  const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  const P = [c, ...pts].map(([x, y]) => [x, y, frontZ(rows, x, y) - off]), idx = [];
  pts.forEach((_, j) => idx.push(0, 1 + j, 1 + (j + 1) % pts.length));
  return finish(P.flat(), idx);
}
// Line of changing width over the front: points [x, y, half width]
export function stroke(rows, line, off = 0.003) {
  const a = [], b = [];
  line.forEach(([x, y, w], i) => {
    const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = -(q[1] - p[1]) / l * w, ny = (q[0] - p[0]) / l * w;
    a.push([x + nx, y + ny]); b.push([x - nx, y - ny]);
  });
  const pos = [...a, ...b].map(([x, y]) => [x, y, frontZ(rows, x, y) - off]).flat(), idx = [], n = line.length;
  for (let i = 0; i < n - 1; i++) idx.push(i, i + 1, n + i, i + 1, n + i + 1, n + i);
  const g = finish(pos, idx);
  return g.attributes.normal.getZ(0) > 0 ? flip(g) : g;
}
export const oval = (cx, cy, rx, ry, n = 10) => Array.from({ length: n }, (_, i) => [cx + Math.sin(i / n * 2 * Math.PI) * rx, cy + Math.cos(i / n * 2 * Math.PI) * ry]);

// Strap over the shoulder: lies on the front of the torso, crosses the ridge and goes down the back, then under the arm.
export function strap(rows, side, x, yLow, w = 0.018, off = 0.008) {
  const ys = rows.map(r => r[0]), hiY = Math.max(...ys);
  let ridge = yLow; for (let y = yLow; y < hiY; y += 0.004) if (rowAt(rows, y)[1] > x + w) ridge = y;
  const P = [];
  const low = rowAt(rows, yLow - 0.05);
  P.push([low[1] + off * 0.6, yLow - 0.075, low[5] + low[3] * 0.55], [low[1] + off, yLow - 0.05, low[5]]);
  const c = ringPoint(low, 48 * D); P.push([c[0] + off * 0.7, yLow - 0.022, c[2] - off * 0.7]);
  for (const t of [0, 0.4, 0.75, 0.94]) { const y = yLow + (ridge - yLow) * t; P.push([x + (1 - t) * 0.012, y, frontZ(rows, x, y) - off]); }
  P.push([x, ridge + off * 1.5, rowAt(rows, ridge)[5]]);
  for (const t of [0.94, 0.7]) { const y = yLow + (ridge - yLow) * t; P.push([x, y, backZ(rows, x, y) + off]); }
  const g = tube(P.map(([a, b, c]) => [side * a, b, c]), P.map(() => [w, 0.007]), 4);
  return g;
}

// ---- hair: a shell over the head surface. For each column (degrees from the front, + = the character's right... +x side)
// line(deg) says where the hair ends: 0 crown, 1 widest level of the head, more = further down.
const HAIR_COLS = [0, 22, 42, 58, 72, 88, 106, 130, 155, 180, -155, -130, -106, -88, -72, -58, -42, -22];
export function shell(head, { line, thick, drape = () => 0, spread = 0, steps = 6, from = 0 }) {
  const { rows, yMid, crown, low } = head, half = crown - yMid;
  const at = (deg, t, th, dr) => {
    const a = deg * D, over = Math.max(0, t - 1);
    const y = t <= 1 ? yMid + half * Math.cos(t * Math.PI / 2) : yMid - over * low;
    const mid = ringPoint(rowAt(rows, yMid), a), on = t <= 1 ? domePoint(head, t, a) : ringPoint(rowAt(rows, y), a);
    const p = [0, 1, 2].map(k => k === 1 ? y : on[k] + (mid[k] * (1 + spread * over) - on[k]) * (t > 1 ? dr : 0));
    const out = Math.sin(Math.min(1, t) * Math.PI / 2), up = Math.cos(Math.min(1, t) * Math.PI / 2);
    return [p[0] + Math.sin(a) * th * out, p[1] + th * up, p[2] - Math.cos(a) * th * out];
  };
  const out = [], cols = HAIR_COLS;
  // the edge turns in to the head; hanging hair gets an inside too
  out.push(cols.map(d => at(d, drape(d) > 0.3 ? 1.0 : line(d) - 0.02, -0.004, drape(d))));
  out.push(cols.map(d => at(d, line(d), drape(d) > 0.3 ? 0.002 : 0.001, drape(d))));
  for (let k = steps; k >= 0; k--) {
    const f = k / steps;
    out.push(cols.map(d => { const t = from + (line(d) - from) * f; return at(d, t, thick(d, f), drape(d)); }));
  }
  if (!from) { const top = out.at(-1), c = [0, Math.max(...top.map(p => p[1])), 0]; out[out.length - 1] = top.map(() => [c[0], c[1], top[0][2]]); }
  return grid(out);
}
function domePoint({ rows, yMid, crown }, t, a) {
  const m = rowAt(rows, yMid), s = Math.sin(t * Math.PI / 2);
  return ringPoint([yMid + (crown - yMid) * Math.cos(t * Math.PI / 2), m[1] * s, m[2] * s, m[3] * s, m[4], m[5]], a);
}
// table [[deg, value], ...] with smooth steps; the same on both sides unless signed is true
export const table = (pts, signed) => deg => {
  const d = signed ? deg : Math.abs(deg);
  if (d <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (d <= pts[i][0]) { const t = (d - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t; }
  return pts.at(-1)[1];
};

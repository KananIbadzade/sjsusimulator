// landmarks/joe_west_hall.js: Joe West Hall (JWH, OSM w25774755) + Joe West / Dining Commons Blue Skybridge (OSM w1020998411).
//
// Seen: the south-east corner photo (Wikimedia Commons, from E San Salvador Street, looking north-west), the campus overhead
// picture, an SJSU housing photo of the east side (from the north-east, 2000s) and two archive photos of the architect's model
// (Calisphere: one of the east side, one of the south and west sides).
// Measured (2020 LiDAR): roof 34.75, all parapets, corner boxes and the middle box, the recess in each side, the roof beams and
// their four openings, the west fins, the balconies above the ground floor, the bridge deck, its rails and its canopy.
// Inferred: window sizes, all details of the north and west walls below the first bedroom floor, the entrance doors, the
// ground floor under the wings, the bridge pier and posts. All numbers below are world heights and campus-frame metres.

import { addBlockText } from './garage_kit.js';

const CAMPUS_T = -0.5385;
const COS_T = Math.cos(CAMPUS_T);
const SIN_T = Math.sin(CAMPUS_T);
const Y_FOOT = -1.6; // walls and piers reach below the lowest ground here

function uvToXZ(u, v) {
  return [u * COS_T - v * SIN_T, u * SIN_T + v * COS_T];
}

function xzToUV(x, z) {
  return [x * COS_T + z * SIN_T, -x * SIN_T + z * COS_T];
}

function prepareFootprint(building) {
  const raw = building.rings[0];
  const world = typeof raw[0] === 'number'
    ? Array.from({ length: raw.length / 2 }, (_, i) => [raw[i * 2], raw[i * 2 + 1]])
    : raw;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of world) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  const cx = building.box ? (building.box[0] + building.box[2]) * 0.5 : (x0 + x1) * 0.5;
  const cz = building.box ? (building.box[1] + building.box[3]) * 0.5 : (z0 + z1) * 0.5;
  const pts = world.map(([x, z]) => [x - cx, z - cz]);
  let signedArea = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    signedArea += ax * bz - bx * az;
  }
  if (signedArea < 0) pts.reverse();

  const n = pts.length;
  const convex = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], p = pts[i], c = pts[(i + 1) % n];
    convex[i] = (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]) > 0.005;
  }
  const edges = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [ax, az] = pts[i], [bx, bz] = pts[j];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const tx = dx / len, tz = dz / len;
    const nx = tz, nz = -tx;
    const [au, av] = xzToUV(ax, az);
    const [bu, bv] = xzToUV(bx, bz);
    const [nu, nv] = xzToUV(nx, nz);
    edges.push({
      index: i, ax, az, bx, bz, len, tx, tz, nx, nz,
      au, av, bu, bv, mu: (au + bu) * 0.5, mv: (av + bv) * 0.5, nu, nv,
      rotY: Math.atan2(-tz, tx),
      startConvex: convex[i],
      endConvex: convex[j],
    });
  }
  return { cx, cz, pts, edges };
}

function roomHash(seed, floor, bay) {
  let h = (seed * 374761393 + floor * 668265263 + bay * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function createBuilder(THREE, paint, mergeGeometries, material) {
  const buckets = new Map();
  function bucket(hex, glow = 0) {
    const g = Math.round(glow * 100) / 100;
    const key = `${hex}|${g}`;
    let entry = buckets.get(key);
    if (!entry) { entry = { hex, glow: g, pos: [] }; buckets.set(key, entry); }
    return entry.pos;
  }
  const tri = (arr, a, b, c) => arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);

  function wallQuad(e, s0, s1, y0, y1, out, hex, glow = 0) {
    if (s1 - s0 <= 0.01 || y1 - y0 <= 0.01) return;
    const ox = e.nx * out, oz = e.nz * out;
    const p0 = [e.ax + e.tx * s0 + ox, y0, e.az + e.tz * s0 + oz];
    const p1 = [e.ax + e.tx * s1 + ox, y0, e.az + e.tz * s1 + oz];
    const p2 = [e.ax + e.tx * s1 + ox, y1, e.az + e.tz * s1 + oz];
    const p3 = [e.ax + e.tx * s0 + ox, y1, e.az + e.tz * s0 + oz];
    const arr = bucket(hex, glow);
    tri(arr, p0, p3, p2); tri(arr, p0, p2, p1);
  }

  function box(cx, cy, cz, w, h, d, rotY, hex, glow = 0, skipBottom = false) {
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
    const c = Math.cos(rotY), s = Math.sin(rotY);
    const p = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const v000 = p(-hx, -hy, -hz), v100 = p(hx, -hy, -hz);
    const v110 = p(hx, hy, -hz),   v010 = p(-hx, hy, -hz);
    const v001 = p(-hx, -hy, hz),  v101 = p(hx, -hy, hz);
    const v111 = p(hx, hy, hz),    v011 = p(-hx, hy, hz);
    const arr = bucket(hex, glow);
    const quad = (a, b, q, r) => { tri(arr, a, b, q); tri(arr, a, q, r); };
    quad(v101, v100, v110, v111);
    quad(v000, v001, v011, v010);
    quad(v011, v111, v110, v010);
    if (!skipBottom) quad(v000, v100, v101, v001);
    quad(v001, v101, v111, v011);
    quad(v100, v000, v010, v110);
  }

  function edgeBox(e, s0, s1, y0, y1, out0, out1, hex, glow = 0, skipBottom = false) {
    const w = s1 - s0, h = y1 - y0, d = out1 - out0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const sm = (s0 + s1) * 0.5, om = (out0 + out1) * 0.5;
    box(e.ax + e.tx * sm + e.nx * om, (y0 + y1) * 0.5, e.az + e.tz * sm + e.nz * om, w, h, d, e.rotY, hex, glow, skipBottom);
  }

  function uvBox(u0, u1, y0, y1, v0, v1, hex, glow = 0, skipBottom = false) {
    const w = u1 - u0, h = y1 - y0, d = v1 - v0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const [cx, cz] = uvToXZ((u0 + u1) * 0.5, (v0 + v1) * 0.5);
    box(cx, (y0 + y1) * 0.5, cz, w, h, d, -CAMPUS_T, hex, glow, skipBottom);
  }

  function ringWalls(edges, y0, y1, hex, glow = 0) {
    for (const e of edges) wallQuad(e, 0, e.len, y0, y1, 0, hex, glow);
  }

  function ringCap(pts, y, hex, glow = 0, holes = []) {
    const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(contour, holes.map(h => h.map(([x, z]) => new THREE.Vector2(x, z))));
    pts = [...pts, ...holes.flat()];
    const arr = bucket(hex, glow);
    for (const [i0, i1, i2] of tris) {
      const a = pts[i0], b = pts[i1], c = pts[i2];
      const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if (ny >= 0) tri(arr, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]]);
      else tri(arr, [a[0], y, a[1]], [c[0], y, c[1]], [b[0], y, b[1]]);
    }
  }

  // Deep concrete window box: four slabs around a dark window, with two bars near the front.
  function windowHood(e, sMid, y0, y1, w, depth, frameHex, shadeHex, glassHex, glow) {
    const t = 0.16;
    const s0 = sMid - w * 0.5, s1 = sMid + w * 0.5;
    wallQuad(e, s0 + t, s1 - t, y0 + t, y1 - t, depth * 0.4, glassHex, glow);
    for (const s of [sMid - 0.08, s1 - t - 0.28]) wallQuad(e, s, s + 0.18, y0 + t, y1 - t, depth * 0.7, shadeHex);
    // Projecting 3D concrete hood surround (top eyebrow, bottom sill, left & right cheek fins)
    edgeBox(e, s0, s1, y1 - t, y1, 0.0, depth, frameHex);
    edgeBox(e, s0, s1, y0, y0 + t, 0.0, depth * 0.85, frameHex);
    edgeBox(e, s0, s0 + t, y0 + t, y1 - t, 0.0, depth * 0.92, frameHex, 0, true);
    edgeBox(e, s1 - t, s1, y0 + t, y1 - t, 0.0, depth * 0.92, frameHex, 0, true);
  }

  // Bar with a sloped top from (u0, y0) to (u1, y1), h thick
  function slope(u0, y0, u1, y1, v0, v1, h, hex) {
    const p = (u, y, v) => { const [x, z] = uvToXZ(u, v); return [x, y, z]; }, arr = bucket(hex);
    const [a, b, c, d] = [p(u0, y0, v0), p(u1, y1, v0), p(u1, y1, v1), p(u0, y0, v1)];
    const [e, f, g, k] = [a, b, c, d].map(([x, y, z]) => [x, y - h, z]);
    for (const [q, r, s, t] of [[a, d, c, b], [e, f, g, k], [a, b, f, e], [d, k, g, c], [b, c, g, f], [a, e, k, d]]) { tri(arr, q, r, s); tri(arr, q, s, t); }
  }

  // Four thin walls around a rectangle: roof openings and the edges of the roof boxes
  function rim(u0, u1, v0, v1, y0, y1, hex, t = 0.25) {
    for (const [a, b, c, d] of [[u0, u1, v0, v0 + t], [u0, u1, v1 - t, v1], [u0, u0 + t, v0, v1], [u1 - t, u1, v0, v1]]) uvBox(a, b, y0, y1, c, d, hex);
  }

  // Railing 1.1 m high along u or v on a floor at y
  function rail(u0, u1, v0, v1, y, hex) {
    for (const [a, b] of [[1.02, 1.1], [0.1, 0.16]]) uvBox(u0 - 0.03, u1 + 0.03, y + a, y + b, v0 - 0.03, v1 + 0.03, hex);
    const n = Math.max(1, Math.round((u1 - u0 + v1 - v0) / 0.45));
    for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n; uvBox(u - 0.02, u + 0.02, y, y + 1.02, v - 0.02, v + 0.02, hex, 0, true); }
  }

  function finish(cx, y0, cz) {
    const parts = [];
    for (const { hex, glow, pos } of buckets.values()) {
      if (pos.length === 0) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      paint(g, hex, glow);
      parts.push(g);
    }
    const geo = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(cx, y0, cz);
    return mesh;
  }

  return { wallQuad, box, edgeBox, uvBox, ringWalls, ringCap, windowHood, slope, rim, rail, finish };
}

// Pushes the player out of solid boxes [u0, u1, v0, v1, y0, y1]
const blockBoxes = boxes => (pos, r) => {
  let [u, v] = xzToUV(pos.x, pos.z);
  for (const [u0, u1, v0, v1, y0, y1] of boxes) {
    if (pos.y > y1 - 0.3 || pos.y + 1.8 < y0) continue;
    const d = [u - u0 + r, u1 + r - u, v - v0 + r, v1 + r - v], m = Math.min(...d);
    if (m <= 0) continue;
    if (m === d[0]) u = u0 - r; else if (m === d[1]) u = u1 + r; else if (m === d[2]) v = v0 - r; else v = v1 + r;
    [pos.x, pos.z] = uvToXZ(u, v);
  }
};

// Outlines, clockwise from the north-west corner. In WALLS the third value describes the wall from this corner to the next one:
// t tower, w wing, r recess, b balcony shaft, g west window wall; the number is the count of window-box stacks. In ROOF it is the parapet top.
const WALLS = [[172.6, 203.2], [176.8, 203.2], [176.8, 207.6, 'r2'], [186.7, 207.6], [186.7, 203.3, 't1'], [191, 203.3], [191, 199], [195.2, 199, 't1'],
  [195.2, 203.6], [197, 203.6, 't1'], [197, 207.8], [197.6, 207.8, 't1'], [197.6, 212.2], [195.4, 212.2, 'w2'], [195.4, 220.8], [190.9, 220.8, 'b'],
  [190.9, 225], [192.4, 225, 'r1'], [192.4, 233], [190.9, 233, 'b'], [190.9, 237.2], [195.4, 237.2, 'w2'], [195.4, 245.8], [197.6, 245.8, 't1'],
  [197.6, 250.1], [197, 250.1, 't1'], [197, 254.5], [195.3, 254.5, 't1'], [195.3, 259], [191.1, 259], [191.1, 254.8, 't1'], [186.7, 254.8],
  [186.7, 250.3, 'r2'], [176.9, 250.3], [176.9, 254.8], [172.5, 254.8, 't1'], [172.5, 250.2], [171.1, 250.2, 't2'], [171.7, 241], [175.5, 241, 'w1'],
  [175.5, 236.8], [180.4, 236.8, 'b'], [180.4, 232.8], [178.5, 232.8, 'g'], [178.5, 225.1], [180.4, 225.1, 'b'], [180.4, 221.1], [175.5, 221.1, 'w1'],
  [175.5, 217.1], [171.6, 217.1, 't1'], [171.6, 212.1], [170.9, 212.1, 't1'], [170.9, 207.7], [172.6, 207.7, 't1']];
const ROOF = [[172.6, 203.2, 36.8], [176.8, 203.2, 36.8], [176.8, 205.9], [186.7, 205.9, 37.4], [186.7, 203.3, 37.4], [191, 203.3, 36.8], [191, 199, 36.8],
  [195.2, 199, 36.8], [195.2, 203.6, 36.8], [197, 203.6, 36.8], [197, 207.8], [197.6, 207.8], [197.6, 212.2], [196.6, 212.2], [196.6, 245.8], [197.6, 245.8],
  [197.6, 250.1], [197, 250.1, 36.8], [197, 254.5, 36.8], [195.3, 254.5, 36.8], [195.3, 259, 36.8], [191.1, 259, 36.8], [191.1, 254.8, 37.4], [186.7, 254.8, 37.4],
  [186.7, 252.1], [176.9, 252.1, 36.8], [176.9, 254.8, 36.8], [172.5, 254.8, 36.8], [172.5, 250.2], [171.1, 250.2], [171.7, 241], [174.5, 241],
  [174.5, 217.1], [171.6, 217.1], [171.6, 212.1], [170.9, 212.1], [170.9, 207.7], [172.6, 207.7, 36.8]];
// Below the bedrooms the walls stand further back on the east side (WALLS 13..22) and on the west side (39..48).
const LOWER = [...WALLS.slice(0, 13), [192.4, 212.2], [192.4, 245.8], ...WALLS.slice(23, 39), [178.6, 241], [178.6, 217.1], ...WALLS.slice(49)];
const HOLES = [[192.6, 195.6, 222.2, 225], [192.6, 195.6, 233.2, 235.4], [175.6, 178.4, 222.1, 225], [175.6, 178.4, 233, 236.2]];
const Y_ROOF = 34.75, Y_BEAM = 33.9, Y_UP = 7.3, DECK = 3.8, FLOOR = 2.6;

export default function joeWestHall({ THREE, heightAt, paint, mergeGeometries, material }) {
  const outline = list => prepareFootprint({ rings: [list.map(([u, v]) => uvToXZ(u, v))], box: [0, 0, 0, 0] });
  const walls = outline(WALLS), roof = outline(ROOF), lower = outline(LOWER);
  const b = createBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    concrete: '#f4ddd0',      // pink-cream sunlit walls
    concreteLit: '#fbeadc',   // window boxes
    concreteShade: '#d6bcae', // window bars, base under the entrance
    recess: '#d2aa9d', recessBox: '#cba698', // darker pink in the recesses
    railingWhite: '#ebe7de',  // rails and the fence
    glass: '#293540',         // deeply recessed dark windows inside concrete hoods
    westGlass: '#4a7396', door: '#eceae4', // window wall behind the bridge, frames of the east doors
    yellow: '#e3c062',        // landing and stair sides
    stairs: '#c9c2b5', roof: '#968d86',
  };

  // 1. Lower walls, bedroom walls and the stacks of window boxes
  b.ringWalls(lower.edges, Y_FOOT, Y_UP + 0.1, C.concrete);
  for (const e of walls.edges) {
    const [kind, n] = WALLS[e.index][2] ?? '', inner = kind === 'r' || kind === 'b';
    b.wallQuad(e, 0, e.len, Y_UP, Y_ROOF, 0, kind === 'g' ? C.westGlass : inner ? C.recess : C.concrete, kind === 'g' ? 0.3 : 0);
    for (let ci = 0; ci < +(n ?? 0); ci++) for (let fl = kind === 't' ? -1 : 0; fl < 10; fl++) {
      const y1 = fl < 0 ? 6.1 : 10.3 + fl * FLOOR, hv = roomHash(606 + e.index * 17, fl, ci);
      const glow = hv > 0.64 ? 0.5 : hv > 0.38 ? 0.34 : 0.0;
      b.windowHood(e, e.len * (ci + 0.5) / n, y1 - 1.9, y1, 2.2, 0.85, inner ? C.recessBox : C.concreteLit, inner ? C.recess : C.concreteShade, C.glass, glow);
    }
  }
  for (let fl = 0; fl < 10; fl++) {
    const y = 8.1 + fl * FLOOR;
    for (const [u, v0, v1, d] of [[192.3, 220.8, 225, -1], [192.3, 233, 237.2, -1], [178.9, 221.1, 225.1, 1], [178.9, 232.8, 236.8, 1]]) {
      b.uvBox(Math.min(u, u + d * 1.5), Math.max(u, u + d * 1.5), y - 0.2, y, v0, v1, C.concrete); // balcony with a solid front
      b.uvBox(u - 0.07, u + 0.07, y - 0.24, y + 0.95, v0, v1, C.concreteLit);
    }
    b.uvBox(177.3, 178.6, y - 0.25, y + 0.2, 225.1, 232.8, C.concrete); // floor edges of the west window wall
  }
  for (const [u, v, y] of [[175.5, 225.1, Y_FOOT], [176.6, 228.8, Y_UP], [176.6, 232.5, Y_FOOT]]) b.uvBox(u, 178.6, y, Y_ROOF - 0.1, v, v + 0.3, C.concrete);
  b.uvBox(180.3, 180.38, 8.1, 33.8, 233.8, 235.6, '#5b9fb2', 0.2); // tall blue strip in the south-west shaft

  // 2. Roof with four openings, beams over the recesses, parapets, corner boxes, middle box
  b.ringCap(roof.pts, Y_ROOF, C.roof, 0, HOLES.map(([a, c, d, f]) => [[a, d], [c, d], [c, f], [a, f]].map(p => uvToXZ(...p))));
  for (const e of roof.edges) b.edgeBox(e, 0, e.len, Y_ROOF - 0.2, ROOF[e.index][2] ?? 35.75, -0.3, 0, C.concrete);
  for (const [a, c, d, f] of HOLES) b.rim(a - 0.25, c + 0.25, d - 0.25, f + 0.25, Y_BEAM, 35.35, C.concrete);
  for (const q of [[176.8, 186.7, 205.9, 207.7], [176.9, 186.7, 250.2, 252.1], [195.6, 196.6, 212.2, 245.8], [190.8, 192.6, 220.8, 237.2],
    [192.6, 195.6, 212.2, 222.2], [192.6, 195.6, 225, 233.2], [192.6, 195.6, 235.4, 245.8], [174.5, 175.6, 217.1, 241], [178.4, 180.5, 221.1, 236.8],
    [175.6, 178.4, 217.1, 222.1], [175.6, 178.4, 225, 233], [175.6, 178.4, 236.2, 241]]) b.uvBox(q[0], q[1], Y_BEAM, Y_ROOF - 0.1, q[2], q[3], C.concrete);
  for (const [u0, u1, v0, v1, y] of [[192.4, 197.6, 207.8, 212.2, 38], [186.7, 189.4, 206.2, 212.2, 37.4], [171.6, 175.8, 212.1, 217.1, 38], [171.7, 175.8, 241, 245.6, 38],
    [192.4, 197.6, 245.8, 250.1, 38], [176.9, 192.7, 224.7, 233.4, 39.7], [180, 181.2, 230.8, 231.6, 41.5]]) {
    b.uvBox(u0, u1, Y_ROOF - 0.1, y - 0.25, v0, v1, C.roof);
    b.rim(u0 - 0.01, u1 + 0.01, v0 - 0.01, v1 + 0.01, Y_ROOF - 0.1, y, C.concrete, 0.2);
  }
  b.uvBox(186.7, 187, Y_ROOF, 37.4, 249.9, 252.1, C.concrete);

  // 3. Under the bedrooms: ceilings, piers, the balconies on the north and south sides, low windows
  b.uvBox(190.8, 196.1, Y_UP, 8.1, 220.8, 237.2, C.concrete);
  b.uvBox(178.5, 180.5, Y_UP, 8.1, 221.1, 236.8, C.concrete);
  for (const [u0, u1, v0, v1] of [[192.3, 195.4, 212.2, 220.8], [192.3, 195.4, 237.2, 245.8], [175.5, 178.7, 217.1, 221.1], [175.5, 178.7, 236.8, 241]]) b.uvBox(u0, u1, Y_UP, Y_UP + 0.2, v0, v1, C.concrete);
  const piers = [[192.3, 195.4, 215.6, 217.2], [192.3, 195.4, 219.2, 220.8], [192.3, 195.4, 237.2, 238.8], [192.3, 195.4, 241.2, 242.8], [175.5, 177.5, 220.3, 221.1], [175.5, 177.5, 236.8, 237.6]];
  for (const [u0, u1, v0, v1] of piers) b.uvBox(u0, u1, Y_FOOT, Y_UP + 0.1, v0, v1, C.concrete);
  for (const [v, d] of [[207.6, -1], [250.3, 1]]) {
    const box = (u0, u1, y0, y1, o0, o1, hex, glow) => b.uvBox(u0, u1, y0, y1, Math.min(v + d * o0, v + d * o1), Math.max(v + d * o0, v + d * o1), hex, glow);
    box(176.8, 186.8, 2.5, DECK, 0, 1.75, C.recess);
    box(176.8, 186.8, Y_FOOT, Y_UP + 0.12, 0, 0.03, C.recess);
    for (const [u0, u1] of [[177.3, 178.5], [179.3, 183.2], [184, 186.2]]) box(u0, u1, DECK, 6.7, 0, 0.07, C.glass, 0.3);
    box(180, 181.8, -0.5, 1.3, 0, 0.07, C.glass);
    b.rail(176.9, 186.6, v + d * 1.65, v + d * 1.65, DECK, C.railingWhite);
  }
  b.uvBox(191.7, 193.3, -0.4, 0.7, 258.9, 259.05, C.glass);

  // 4. East entrance: landing at the main floor and the stair down to the walk. The rail along the walk is in dining_yard.js
  const S = { u0: 196.6, u1: 200.9, v0: 225.5, v1: 230.5 }, yEnd = heightAt(...uvToXZ(S.u1, 228)), steps = 14;
  b.uvBox(192.3, 196.1, Y_FOOT, 3.1, 221, 237.1, C.concreteShade);
  b.uvBox(192.3, S.u0, 3, DECK, 220.9, 237.2, C.yellow);
  b.uvBox(192.35, S.u0 + 0.02, DECK, DECK + 0.03, 220.88, 237.2, C.stairs);
  b.uvBox(192.3, 192.47, DECK, 6.9, 222, 236, C.glass, 0.5);
  for (const v of [224.4, 226.8, 229.2, 233.6]) b.uvBox(192.3, 192.55, DECK, Y_UP, v, v + 0.25, C.concrete);
  for (const [v0, v1, y0, y1] of [[226, 230.4, 5.95, 6.1], [226, 230.4, 6.8, 6.95], ...[0, 1, 2, 3, 4].map(i => [225.95 + i * 1.09, 226.09 + i * 1.09, DECK, 6.9])]) b.uvBox(192.3, 192.55, y0, y1, v0, v1, C.door); // four glass doors
  b.uvBox(192.3, 192.6, DECK, Y_UP, 230.6, 233.5, C.concrete);
  addBlockText('JOE WEST HALL', { sCenter: 0, yCenter: 6.2, letterH: 0.24, maxW: 2.4, emitRect: (s0, s1, y0, y1) => b.uvBox(192.6, 192.64, y0, y1, 232.05 - s1, 232.05 - s0, '#4b4642', 0, true) });
  for (let k = 0; k < steps; k++) b.uvBox(S.u0 - 0.1, S.u0 + (S.u1 - S.u0) * (k + 1) / steps, Y_FOOT, DECK - (DECK - yEnd) * (k + 1) / (steps + 1), S.v0, S.v1, C.stairs, 0, true);
  for (const v of [S.v0, S.v1]) {
    b.slope(S.u0, DECK + 0.1, S.u1, yEnd + 0.1, v - 0.1, v + 0.1, 0.75, C.yellow);
    for (const h of [1.1, 0.65]) b.slope(S.u0, DECK + h, S.u1, yEnd + h, v - 0.03, v + 0.03, 0.07, C.railingWhite);
    for (let i = 0; i <= 10; i++) { const u = S.u0 + 0.43 * i, y = DECK + (yEnd - DECK) * i / 10; b.uvBox(u - 0.02, u + 0.02, y, y + 1.05, v - 0.02, v + 0.02, C.railingWhite); }
  }
  const rails = [[196.5, 196.5, 221, 225.5], [196.5, 196.5, 230.5, 237.1], [195.4, 196.5, 221, 221], [195.4, 196.5, 237.1, 237.1]];
  for (const q of rails) b.rail(...q, DECK, C.railingWhite);

  const mesh = b.finish(0, 0, 0);
  mesh.userData.open = true; // open ground under the wings
  mesh.userData.collide = [lower.pts];
  mesh.userData.resolveCollision = blockBoxes([...piers.map(q => [...q, Y_FOOT, Y_UP]), ...rails.map(q => [...q, DECK, 5]), [192.3, 196.6, 220.9, 237.2, Y_FOOT, DECK],
    [S.u0, S.u1 - 1, S.v0, S.v0 + 0.1, Y_FOOT, 5], [S.u0, S.u1 - 1, S.v1 - 0.1, S.v1, Y_FOOT, 5], [175.5, 178.6, 225, 225.4, Y_FOOT, Y_UP], [176.6, 178.6, 232.5, 232.8, Y_FOOT, Y_UP]]);
  mesh.userData.floorAt = (x, z, y = DECK) => {
    const [u, v] = xzToUV(x, z);
    if (y > DECK - 0.6 && u > 192.3 && u < S.u0 && v > 220.9 && v < 237.2) return DECK;
    const h = DECK + (yEnd - DECK) * (u - S.u0) / (S.u1 - S.u0);
    return u >= S.u0 && u < S.u1 && v > S.v0 && v < S.v1 && y > h - 0.6 ? h : -Infinity;
  };
  mesh.userData.roofed = (x, y, z) => { const [u, v] = xzToUV(x, z); return y > Y_UP - 0.1 && y < Y_ROOF && u > 174.5 && u < 196.6 && v > 212.2 && v < 245.8; };
  return mesh;
}

// Open walkway at the main floor from the Dining Commons to the hall (OSM w1020998411): deck, two railings, and a blue canopy
// on thin posts over the middle.
export function joeWestSkybridge({ THREE, paint, mergeGeometries, material }) {
  const b = createBuilder(THREE, paint, mergeGeometries, material);
  const u0 = 162.4, u1 = 178.5, v0 = 225.4, v1 = 232.3;
  const C = { concrete: '#dccabd', canopyBlue: '#2f66a8', canopyTrim: '#27507f', post: '#8d9298', rail: '#ebe7de', door: '#33424f' };

  b.uvBox(u0, u1, DECK - 0.5, DECK, v0, v1, C.concrete);
  for (const v of [226.2, 231.2]) b.uvBox(166, 166.4, Y_FOOT, DECK - 0.45, v, v + 0.4, C.concrete, 0, true);
  b.uvBox(165.9, 166.5, DECK - 0.8, DECK - 0.45, 225.8, 231.9, C.concrete);
  for (const v of [v0 + 0.06, v1 - 0.06]) b.rail(u0, 176.6, v, v, DECK, C.rail);
  for (const u of [163.4, 167.3, 171.2, 175.1]) for (const v of [227.3, 230.9]) b.uvBox(u - 0.05, u + 0.05, DECK, 6.35, v - 0.05, v + 0.05, C.post, 0, true);
  b.uvBox(u0, u1, 6.3, 6.5, 227, 231.2, C.canopyTrim);
  b.uvBox(u0 + 0.02, u1, 6.45, 6.72, 227.35, 230.85, C.canopyBlue);
  b.uvBox(u1 - 0.1, u1 + 0.05, DECK, 6.2, 227.4, 230.8, C.door, 0.4);

  const mesh = b.finish(0, 0, 0);
  const on = (x, z) => { const [u, v] = xzToUV(x, z); return u > u0 && u < u1 && v > v0 && v < v1; };
  mesh.userData.open = true;
  mesh.userData.collide = [];
  mesh.userData.resolveCollision = blockBoxes([[u0, u1, v0, v0 + 0.1, DECK, 5], [u0, u1, v1 - 0.1, v1, DECK, 5], [166, 166.4, 226.2, 226.6, Y_FOOT, 3], [166, 166.4, 231.2, 231.6, Y_FOOT, 3]]);
  mesh.userData.floorAt = (x, z, y = -9) => (y > DECK - 0.6 && on(x, z) ? DECK : -Infinity);
  mesh.userData.ceilAt = (x, z, y) => (on(x, z) ? (y > DECK - 0.6 ? 6.3 : DECK - 0.5) : Infinity);
  return mesh;
}

// landmarks/associated_students_house.js: Associated Students House (ASH, OSM w372288906), the old Scheller House.
//
// A two-storey wood house on a raised base. Built from the ground photos ground-front.jpg and
// ground-scheller-house.jpg (Wikimedia Commons) and the two campus-map overheads in data-images/main-campus/ASH/:
// pale sage walls with cream trim and a thin maroon pinstripe, dark brown shingled hip roofs with deep boxed eaves,
// a rounded upper bay over the front porch with its own flared cornice and cone roof and a hipped two-window dormer
// above it, a small louvred side dormer, a columned porch (round columns on square piers, white balustrade) that
// bulges around the bay and wraps the west corner, front steps up to the red door, and an access ramp on the east
// side. The overheads put the porch and bay on the SSE end of the footprint and the ramp along the east wall.
// Footprint, base and height come from data/sjsu.json (building.rings, building.base, building.h). Wall lines,
// floor heights and opening positions are proportions read from the photos, laid on that footprint.
// One merged, vertex-coloured mesh on the shared material (1 draw call).

import { walkKit } from './walk_kit.js';

export default function associatedStudentsHouse({ THREE, building, mergeGeometries, paint, palette, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  let ring = building.rings[0];
  if (ring.length > 3 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring = ring.slice(0, -1);

  // Grid angle from the footprint: length-weighted mean of the edge directions, modulo 90 degrees.
  let sc = 0, ss = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    sc += L * Math.cos(4 * t); ss += L * Math.sin(4 * t);
  }
  const alpha = Math.atan2(ss, sc) / 4;
  const R = [Math.cos(alpha), Math.sin(alpha)], F = [-R[1], R[0]];  // u -> ENE (house right), v -> SSE (front)
  const toUV = ([x, z]) => { const dx = x - cx, dz = z - cz; return [dx * R[0] + dz * R[1], dx * F[0] + dz * F[1]]; };
  const P = ring.map(toUV);

  // Colours: sage walls, cream trim, maroon pinstripe, brown shingles and the red door are read from ground-front.jpg
  // and ground-scheller-house.jpg; trim and glass reuse the shared SJSU palette.
  const C = {
    wall: '#bcc2a9', trim: palette.trim, stripe: '#7b3a30', roof: '#5c4f47', roofEdge: '#4b403a',
    base: '#a6aa93', floor: '#a9a99d', glass: palette.glass, door: '#7d2a1d', conc: '#bdb9ad', flat: '#8f8b82',
  };

  const parts = [];
  const push = (g, col, glow = 0) => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    if (ng.attributes.normal) ng.deleteAttribute('normal');
    parts.push(paint(ng, col, glow));
  };
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    if (u1 - u0 < 0.004 || yB - yA < 0.004 || v1 - v0 < 0.004) return;
    push(new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  };
  // Box between two points (u, y, v), w wide (horizontal) and h tall, for rails along slopes and arcs.
  const beam = (a, b, w, h, col) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
    if (L < 0.01) return;
    const g = new THREE.BoxGeometry(L, h, w);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    push(g, col);
  };
  const shapeOf = pts => { const s = new THREE.Shape(); pts.forEach(([u, v], i) => (i ? s.lineTo(u, -v) : s.moveTo(u, -v))); s.closePath(); return s; };
  const prism = (shape, yA, yB, col, seg = 1) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: seg });
    g.rotateX(-Math.PI / 2).translate(0, yA, 0);
    push(g, col);
  };
  // Side profile [[s, y], ...] extruded across: along 'v' (s = v, across u a0..a1) or along 'u' (s = u, across v).
  const profile = (pts, along, a0, a1, col) => {
    const s = new THREE.Shape();
    pts.forEach(([p, y], i) => { const x = along === 'v' ? -p : p; i ? s.lineTo(x, y) : s.moveTo(x, y); });
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: a1 - a0, bevelEnabled: false });
    if (along === 'v') g.rotateY(Math.PI / 2).translate(a0, 0, 0); else g.translate(0, 0, a0);
    push(g, col);
  };
  // Outward miter offset of a simple polygon (either winding).
  const offset = (pts, d) => {
    let A = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }
    const s = A > 0 ? 1 : -1, n = pts.length;
    const nrm = i => { const p = pts[i], q = pts[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [s * (q[1] - p[1]) / L, -s * (q[0] - p[0]) / L]; };
    return pts.map((p, i) => {
      const a = nrm((i + n - 1) % n), b = nrm(i), k = 1 + a[0] * b[0] + a[1] * b[1];
      return [p[0] + d * (a[0] + b[0]) / k, p[1] + d * (a[1] + b[1]) / k];
    });
  };
  const inside = (pts, u, v) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ui, vi] = pts[i], [uj, vj] = pts[j];
      if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c;
    }
    return c;
  };
  // Closed solid from triangles, each wound to face away from an interior point.
  const solid = (tris, ctr, col) => {
    const pos = [];
    const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
    for (const [a, b, c] of tris) {
      const A = V(a), B = V(b), Cc = V(c);
      const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(Cc, A));
      const m = A.clone().add(B).add(Cc).multiplyScalar(1 / 3).sub(V(ctr));
      const q = n.dot(m) < 0 ? [A, Cc, B] : [A, B, Cc];
      for (const p of q) pos.push(p.x, p.y, p.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col);
  };
  // Hip roof over a wall rectangle: the slope passes through yE on the wall line, eaves overhang by o, with a boxed
  // cream fascia ring and a soffit.
  const hipRoof = (u0, u1, v0, v1, yE, k, o) => {
    const U0 = u0 - o, U1 = u1 + o, V0 = v0 - o, V1 = v1 + o, ye = yE - k * o;
    const wu = U1 - U0, wv = V1 - V0, half = Math.min(wu, wv) / 2, yp = ye + k * half;
    const um = (U0 + U1) / 2, vm = (V0 + V1) / 2;
    const r1 = wu >= wv ? [U0 + half, yp, vm] : [um, yp, V0 + half];
    const r2 = wu >= wv ? [U1 - half, yp, vm] : [um, yp, V1 - half];
    const A = [U0, ye, V0], B = [U1, ye, V0], Cq = [U1, ye, V1], D = [U0, ye, V1];
    const tris = wu >= wv
      ? [[A, B, r2], [A, r2, r1], [D, Cq, r2], [D, r2, r1], [A, D, r1], [B, Cq, r2], [A, B, Cq], [A, Cq, D]]
      : [[A, D, r2], [A, r2, r1], [B, Cq, r2], [B, r2, r1], [A, B, r1], [D, Cq, r2], [A, B, Cq], [A, Cq, D]];
    solid(tris, [um, ye + 0.05, vm], C.roof);
    for (const [a, b] of [[A, r1], [D, r1], [B, r2], [Cq, r2], [r1, r2]]) beam([a[0], a[1] + 0.06, a[2]], [b[0], b[1] + 0.06, b[2]], 0.16, 0.1, C.roofEdge); // hip and ridge caps
    const t = 0.1, fh = 0.26;
    box(U0 - 0.03, U1 + 0.03, ye - fh, ye + 0.02, V0 - 0.03, V0 - 0.03 + t, C.trim);
    box(U0 - 0.03, U1 + 0.03, ye - fh, ye + 0.02, V1 + 0.03 - t, V1 + 0.03, C.trim);
    box(U0 - 0.03, U0 - 0.03 + t, ye - fh, ye + 0.02, V0 - 0.03 + t, V1 + 0.03 - t, C.trim);
    box(U1 + 0.03 - t, U1 + 0.03, ye - fh, ye + 0.02, V0 - 0.03 + t, V1 + 0.03 - t, C.trim);
    return yp;
  };

  // ---- Levels (metres above building.base) for h = 10.7, the peak of the main hip; scaled to building.h at the end. ----
  const H = 10.7;
  const RIDGE = 12.1;  // ridge of the main hips (2020 LiDAR: 11.2 to 12.2 m over the ground)
  const DECK = 1.05;   // porch floor / ground floor (six risers in the photos)
  const FL2 = 4.55;    // second floor line, porch roof top
  const EAVE = 7.6;    // main wall-plate line under the hip roofs
  const BAYTOP = 8.0;  // the bay cornice sits above the main eaves (ground-scheller-house.jpg)

  // ---- Plan, on the footprint. P[i] are the footprint vertices in (u, v). ----
  const frontV = P[4][1] - 0.1;             // front wall line: the porch notch corner of the footprint
  const westV = -5.3;                       // west wall of the front block; the porch wraps west of it (photos)
  const westRear = P[9][1];                 // where the wider rear block starts (footprint step on the west side)
  const rearV = P[18][1];                   // the rear one-storey wing starts at the footprint's back diagonal
  const tW = (rearV - P[9][1]) / (P[10][1] - P[9][1]);
  const westPt = [P[9][0] + tW * (P[10][0] - P[9][0]), rearV];
  const M = [[westV, frontV], [P[22][0], frontV], P[22], P[21], P[20], P[19], P[18], westPt, P[9], [westV, westRear]];
  const Rw = [P[18], P[17], P[16], P[15], P[14], P[13], P[12], P[11], P[10], westPt];
  const bayU = (P[0][0] + P[2][0]) / 2 + 0.2; // the footprint's front bulge marks the bay
  const bayR = 2.3;

  // 1. Raised base: the whole footprint, sunk below the pad. Its top is the porch floor.
  prism(shapeOf(P), -0.6, DECK, C.base);
  box(P[3][0] + 0.1, P[23][0] - 0.3, DECK - 0.01, DECK + 0.02, frontV + 0.05, P[3][1] - 0.25, C.floor);

  // 2. Walls: two-storey main block and the one-storey rear wing (flat roof with a cream cornice, ground-front.jpg).
  prism(shapeOf(M), DECK, EAVE, C.wall);
  prism(shapeOf(offset(M, 0.04)), FL2 - 0.15, FL2 + 0.1, C.trim);          // floor belt course
  prism(shapeOf(offset(M, 0.03)), EAVE - 0.62, EAVE - 0.56, C.stripe);     // maroon pinstripe under the eaves
  prism(shapeOf(Rw), DECK, 4.3, C.wall);
  prism(shapeOf(offset(Rw, 0.18)), 4.3, 4.58, C.trim);
  prism(shapeOf(offset(Rw, -0.1)), 4.57, 4.63, C.flat);

  // 3. Hip roofs with deep boxed eaves: front block (ridge front-to-back) and the wider rear block
  //    (cross ridge), which the overheads show as one complex brown roof.
  const aU0 = westV, aU1 = P[20][0];
  const k = (RIDGE - EAVE) / ((aU1 - aU0) / 2);
  hipRoof(aU0, aU1, rearV + 0.8, frontV, EAVE, k, 0.7);
  hipRoof(westPt[0], P[20][0], rearV, westRear, EAVE, k, 0.7);

  // 4. Windows: cream frame, dark glass a few centimetres proud of the wall (warm glow at night).
  const win = (p, q, s, w, yA, yB, glow = 0.8, own = M) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), du = (q[0] - p[0]) / L, dv = (q[1] - p[1]) / L;
    let nu = dv, nv = -du;
    const m = [p[0] + du * s, p[1] + dv * s];
    if (inside(own, m[0] + nu * 0.3, m[1] + nv * 0.3)) { nu = -nu; nv = -nv; }
    const a = Math.atan2(-dv, du);
    const g1 = new THREE.BoxGeometry(w + 0.24, yB - yA + 0.24, 0.08).rotateY(a).translate(m[0] + nu * 0.03, (yA + yB) / 2, m[1] + nv * 0.03);
    const g2 = new THREE.BoxGeometry(w, yB - yA, 0.08).rotateY(a).translate(m[0] + nu * 0.06, (yA + yB) / 2, m[1] + nv * 0.06);
    push(g1, C.trim); push(g2, C.glass, glow);
  };
  const edges = poly => poly.map((p, i) => [p, poly[(i + 1) % poly.length]]);
  for (const [p, q] of edges(M)) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 2.4 || (Math.abs(p[1] - frontV) < 0.01 && Math.abs(q[1] - frontV) < 0.01)) continue;
    const n = Math.max(1, Math.floor(L / 3.2));
    for (let i = 0; i < n; i++) { const s = L * (i + 0.5) / n; win(p, q, s, 0.95, 2.0, 3.75); win(p, q, s, 0.95, 5.0, 6.65); }
  }
  for (const [p, q] of edges(Rw)) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 2.4) continue;
    const n = Math.max(1, Math.floor(L / 3.2));
    for (let i = 0; i < n; i++) win(p, q, L * (i + 0.5) / n, 0.95, 2.0, 3.6, 0.8, Rw);
  }
  // Front wall (ground-scheller-house.jpg): ground floor windows and the red door; upper left window, small
  // upper right window over a carved bracket.
  const F0 = [westV, frontV], F1 = [P[22][0], frontV];
  const fw = (u, w, yA, yB, glow) => win(F0, F1, u - westV, w, yA, yB, glow);
  fw(-3.0, 1.0, 1.9, 3.9); fw(0.4, 1.1, 1.9, 3.7); fw(2.6, 0.9, 1.9, 3.7);
  box(4.5, 5.6, DECK, DECK + 2.45, frontV - 0.02, frontV + 0.07, C.trim);
  box(4.62, 5.48, DECK, DECK + 2.33, frontV + 0.07, frontV + 0.11, C.door, 0.3);
  fw(-3.2, 1.0, 5.0, 6.6); fw(5.2, 1.4, 6.0, 6.65);
  box(4.7, 5.7, 5.55, 5.85, frontV, frontV + 0.16, C.trim);

  // 5. Rounded upper bay on the porch roof: sage drum, belt bands, maroon stripe, flared cornice and a cone roof.
  const drum = (r, yA, yB, col, seg = 16) => push(new THREE.CylinderGeometry(r, r, yB - yA, seg, 1).translate(bayU, (yA + yB) / 2, frontV), col);
  drum(bayR, FL2, BAYTOP, C.wall);
  drum(bayR + 0.06, FL2, FL2 + 0.22, C.trim);
  drum(bayR + 0.05, 6.75, 6.85, C.trim);
  drum(bayR + 0.04, 7.35, 7.42, C.stripe);
  drum(bayR + 0.12, BAYTOP - 0.12, BAYTOP, C.trim);
  push(new THREE.CylinderGeometry(bayR + 0.6, bayR + 0.14, 0.16, 16, 1).translate(bayU, BAYTOP + 0.08, frontV), C.trim); // flared cornice
  push(new THREE.CylinderGeometry(0.15, bayR + 0.64, 1.1, 16, 1).translate(bayU, BAYTOP + 0.16 + 0.55, frontV), C.roof);
  for (const deg of [-68, -24, 24, 68]) {
    const a = deg * Math.PI / 180, su = Math.sin(a), cv = Math.cos(a);
    const g1 = new THREE.BoxGeometry(1.06, 1.76, 0.1).rotateY(a).translate(bayU + su * (bayR + 0.03), 5.85, frontV + cv * (bayR + 0.03));
    const g2 = new THREE.BoxGeometry(0.82, 1.52, 0.1).rotateY(a).translate(bayU + su * (bayR + 0.07), 5.85, frontV + cv * (bayR + 0.07));
    push(g1, C.trim); push(g2, C.glass, 0.8);
  }

  // 6. Dormers: hipped two-window dormer above the bay roof, small louvred dormer on the west slope.
  const dU0 = bayU - 1.25, dU1 = bayU + 1.25, dV0 = frontV - 2.0, dV1 = frontV + 0.1;
  box(dU0, dU1, 8.4, 10.0, dV0, dV1, C.wall);
  hipRoof(dU0, dU1, dV0, dV1, 10.0, 0.62, 0.35);
  for (const du of [-0.55, 0.55]) {
    box(bayU + du - 0.42, bayU + du + 0.42, 9.22, 9.88, dV1, dV1 + 0.05, C.trim);
    box(bayU + du - 0.32, bayU + du + 0.32, 9.3, 9.8, dV1 + 0.05, dV1 + 0.09, C.glass, 0.6);
  }
  const sdV = (frontV + westRear) / 2;
  box(westV + 1.1, westV + 2.6, 8.0, 9.4, sdV - 0.75, sdV + 0.75, C.wall);
  hipRoof(westV + 1.1, westV + 2.6, sdV - 0.75, sdV + 0.75, 9.4, 0.6, 0.3);
  box(westV + 1.05, westV + 1.1, 8.7, 9.25, sdV - 0.45, sdV + 0.45, C.roofEdge);
  // Brick-free cream chimney with a dark cap behind the dormer.
  box(bayU + 1.6, bayU + 2.25, 9.0, RIDGE + 0.55, -0.9, -0.1, C.trim);
  box(bayU + 1.52, bayU + 2.33, RIDGE + 0.55, RIDGE + 0.7, -0.98, -0.02, C.roofEdge);

  // 7. Porch roof: cream entablature and a thin brown roof, bulging around the bay and wrapping the west corner.
  const pr = 4.1, pFront = P[3][1] + 0.1, pWest = Math.min(P[7][0], P[8][0]) - 0.12, pEast = P[23][0] + 0.15;
  const sArc = Math.sqrt(pr * pr - (pFront - frontV) ** 2);
  const aL = Math.atan2(-(pFront - frontV), -sArc), aR = Math.atan2(-(pFront - frontV), sArc);
  const porchShape = () => {
    const s = new THREE.Shape();
    s.moveTo(pWest, -(westRear - 0.05));
    s.lineTo(pWest, -(P[5][1] + 0.05)); s.lineTo(P[3][0] - 0.15, -(P[5][1] + 0.05)); s.lineTo(P[3][0] - 0.15, -pFront);
    s.lineTo(bayU - sArc, -pFront);
    s.absarc(bayU, -frontV, pr, aL, aR, false);
    s.lineTo(pEast, -pFront); s.lineTo(pEast, -(frontV - 0.1)); s.lineTo(westV + 0.1, -(frontV - 0.1)); s.lineTo(westV + 0.1, -(westRear - 0.05));
    s.closePath();
    return s;
  };
  const yBeam = 4.0;
  prism(porchShape(), yBeam, FL2 - 0.12, C.trim, 10);
  prism(porchShape(), FL2 - 0.12, FL2, C.roof, 10);

  // 8. Porch columns (round, on square piers at rail height) and the white balustrade.
  const colW = pWest + 0.45;
  const cols = [[P[3][0] + 0.3, 11.2], [bayU - 3.2, 11.2], [bayU + 2.5, 11.2], [P[23][0] - 0.35, 11.2],
    [colW, P[7][1] - 0.4], [colW, (P[7][1] + westRear) / 2], [colW, westRear + 0.35]];
  const RAIL = DECK + 0.9;
  // Walking: the porch, both flights of steps and the ramp. Heights are scaled like the geometry at the end.
  const walk = walkKit(), q = (building.h || 10.7) / 10.7, block = (u0, u1, v0, v1) => walk.wall(u0, u1, v0, v1, -0.3, RAIL * q);
  walk.prism(P, -0.6, DECK * q);
  for (const [u, v] of cols) {
    box(u - 0.23, u + 0.23, DECK, RAIL, v - 0.23, v + 0.23, C.trim);
    block(u - 0.23, u + 0.23, v - 0.23, v + 0.23);
    box(u - 0.26, u + 0.26, RAIL, RAIL + 0.08, v - 0.26, v + 0.26, C.trim);
    push(new THREE.CylinderGeometry(0.18, 0.2, yBeam - RAIL - 0.2, 10, 1).translate(u, (RAIL + 0.08 + yBeam - 0.12) / 2, v), C.trim);
    box(u - 0.22, u + 0.22, yBeam - 0.14, yBeam, v - 0.22, v + 0.22, C.trim);
  }
  const rail = (a, b) => {
    beam([a[0], RAIL - 0.04, a[1]], [b[0], RAIL - 0.04, b[1]], 0.12, 0.08, C.trim);
    beam([a[0], DECK + 0.12, a[1]], [b[0], DECK + 0.12, b[1]], 0.1, 0.07, C.trim);
    block(Math.min(a[0], b[0]) - 0.03, Math.max(a[0], b[0]) + 0.03, Math.min(a[1], b[1]) - 0.03, Math.max(a[1], b[1]) + 0.03);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 0.2);
    for (let i = 1; i < n; i++) {
      const t = i / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t;
      box(u - 0.035, u + 0.035, DECK + 0.15, RAIL - 0.08, v - 0.035, v + 0.035, C.trim);
    }
  };
  const ra = 3.66, sa = Math.sqrt(ra * ra - (11.2 - frontV) ** 2);
  rail([cols[0][0] + 0.23, 11.2], [cols[1][0] - 0.23, 11.2]);
  rail([cols[1][0] + 0.23, 11.2], [bayU - sa, 11.2]);
  const arcPts = [];
  for (let i = 0; i <= 8; i++) { const a = Math.atan2(11.2 - frontV, -sa) + (Math.atan2(11.2 - frontV, sa) - Math.atan2(11.2 - frontV, -sa)) * i / 8; arcPts.push([bayU + ra * Math.cos(a), frontV + ra * Math.sin(a)]); }
  for (let i = 0; i < 8; i++) rail(arcPts[i], arcPts[i + 1]);
  rail([colW, cols[4][1] - 0.23], [colW, cols[5][1] + 0.23]);
  rail([colW, cols[5][1] - 0.23], [colW, cols[6][1] + 0.23]);

  // 9. Front steps up to the door with balustraded cheek walls; side steps off the west corner of the porch.
  const sU0 = 3.85, sU1 = 6.25, sV = P[3][1], rise = DECK / 6, tread = 0.3;
  const stairPts = [[sV - 0.2, -0.3], [sV - 0.2, DECK]];
  for (let i = 1; i <= 6; i++) { stairPts.push([sV + i * tread, DECK - (i - 1) * rise], [sV + i * tread, DECK - i * rise]); }
  stairPts.push([sV + 6 * tread, -0.3]);
  profile(stairPts, 'v', sU0, sU1, C.floor);
  walk.box(sU0, sU1, sV - 0.2, sV + 0.01, -0.3, DECK * q);
  walk.ramp(sU0, sU1, sV, sV + 6 * tread, DECK * q, 0, 'v', { rise: rise * q });
  for (const u of [sU0 - 0.22, sU1]) {
    profile([[sV - 0.1, -0.3], [sV - 0.1, DECK + 0.1], [sV + 6 * tread - 0.25, 0.35], [sV + 6 * tread - 0.25, -0.3]], 'v', u, u + 0.22, C.trim);
    beam([u + 0.11, RAIL, sV + 0.1], [u + 0.11, 0.95, sV + 6 * tread - 0.3], 0.16, 0.1, C.trim);
    box(u - 0.04, u + 0.26, -0.2, 1.0, sV + 6 * tread - 0.3, sV + 6 * tread + 0.05, C.trim);
    block(u, u + 0.22, sV - 0.1, sV + 6 * tread + 0.05);
  }
  const wU = P[3][0] - 0.05, wV0 = P[5][1] + 0.45, wV1 = P[3][1] - 0.35;
  const wsteps = [[wU + 0.2, -0.3], [wU + 0.2, DECK]];
  for (let i = 1; i <= 6; i++) wsteps.push([wU - i * 0.27, DECK - (i - 1) * rise], [wU - i * 0.27, DECK - i * rise]);
  wsteps.pop(); wsteps.push([wU - 6 * 0.27, -0.3]);
  profile(wsteps, 'u', wV0, wV1, C.floor);
  walk.box(wU - 0.01, wU + 0.2, wV0, wV1, -0.3, DECK * q);
  walk.ramp(wU - 6 * 0.27, wU, wV0, wV1, 0, DECK * q, 'u', { rise: rise * q });

  // 10. Access ramp on the east side (ground-front.jpg, overheads): a landing at porch level off the porch's east
  //     end, then a concrete ramp running back along the east wall, white pipe rails on both sides.
  const rU0 = P[20][0] + 0.25, rU1 = rU0 + 1.5, lV0 = frontV + 0.2, lV1 = P[23][1] - 0.3, rEnd = lV0 - 12.0;
  box(P[23][0] - 0.05, rU1, -0.3, DECK - 0.02, lV0, lV1, C.conc);
  profile([[lV0, -0.3], [lV0, DECK], [rEnd, 0.02], [rEnd, -0.3]], 'v', rU0, rU1, C.conc);
  for (const u of [rU0 + 0.05, rU1 - 0.05]) {
    beam([u, DECK + 0.9, lV0], [u, 0.92, rEnd], 0.06, 0.06, C.trim);
    block(u - 0.03, u + 0.03, rEnd, u > rU0 + 1 ? lV1 : lV0);
    for (let i = 0; i <= 6; i++) { const v = lV0 + (rEnd - lV0) * i / 6, y = DECK + (0.02 - DECK) * i / 6; box(u - 0.03, u + 0.03, y, y + 0.9, v - 0.03, v + 0.03, C.trim); }
  }
  beam([rU1 - 0.05, DECK + 0.9, lV0], [rU1 - 0.05, DECK + 0.9, lV1], 0.06, 0.06, C.trim);
  walk.box(P[23][0] - 0.05, rU1, lV0, lV1, -0.3, (DECK - 0.02) * q);
  walk.ramp(rU0, rU1, rEnd, lV0, 0.02, DECK * q, 'v');
  block(P[23][0], rU1, lV1 - 0.08, lV1 - 0.02);
  beam([P[23][0], DECK + 0.9, lV1 - 0.05], [rU1 - 0.05, DECK + 0.9, lV1 - 0.05], 0.06, 0.06, C.trim);

  const geo = mergeGeometries(parts, false);
  geo.scale(1, (building.h || 10.7) / 10.7, 1);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, building.base, cz);
  mesh.rotation.y = -alpha;
  const world = walk.install(mesh);
  mesh.userData.collide = [M, Rw].map(r => r.map(p => world(...p))); // the walls; the porch around them is open
  return mesh;
}

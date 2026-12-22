// landmarks/campus_village.js: SJSU Campus Village residential complex — photo-accurate rebuild of all four dorms:
//   - campusVillage2 (OSM w594034896): Campus Village 2 — 10-story 2016 SCB/Sundt hall (h = 34.5 m) with iconic
//     full-height Spartan-blue cantilevered glass corner tower + golden-cedar soffit, 2-story white colonnade over
//     recessed red brick base, east terracotta-rust accent pier + glass stair slot, west white/slate precast rhythm,
//     and white roof with terracotta-rust NW mechanical penthouse.
//   - campusVillageC (OSM w25774740): Campus Village C / The Suites — 7-story Phase 1 Niles Bolton L-wing (h = 26.7 m)
//     with 2-story deep red brick base & arched 2nd-floor windows, dusty terracotta-rose mid GFRC + cream corner towers,
//     full-height blue-grey glass stairwells, cream attic cornice, terracotta-red hipped metal roofs & perimeter hedges.
//   - campusVillageB (OSM w25774742): Campus Village B — exact 2-tier Phase 1 anchor complex from the 134-vertex ring:
//     central 15-story tower (h = 48.4 m) with tripartite cream/terracotta-rose west facade, grand cream double-height
//     entry portico, arched clock-tower pediment with round white clock face, terracotta-red hipped roof & tall white
//     spire, flanked by lower 7-story North & South wings (h = 26.2 m) with terracotta-red hipped metal roofs.
//   - campusVillageA (OSM w25774741): Campus Village A — 8-story Phase 1 L-wing apartments (h = 28.5 m) matching
//     Phase 1 red brick base with arched 2nd-floor windows, dusty terracotta-rose GFRC + cream corner towers, recessed
//     apartment balconies with dark railings, cream attic cornice & terracotta-red hipped metal roofs.
//
// Each builder accepts { THREE, building, heightAt, palette, paint, mergeGeometries, material } and returns ONE
// merged non-indexed THREE.Mesh (1 draw call, <= 18,000 triangles, 0 NaNs), standing on building.base with walls
// sunk -0.70 m below building.base so terrain slopes never leave a gap.

const CAMPUS_T = -0.533; // SJSU campus grid angle (~ -30.5 deg): +u = ENE, +v = SSE
const COS_T = Math.cos(CAMPUS_T);
const SIN_T = Math.sin(CAMPUS_T);
const Y_FOOT = -0.70;

function uvToXZ(u, v) {
  return [u * COS_T - v * SIN_T, u * SIN_T + v * COS_T];
}

function xzToUV(x, z) {
  return [x * COS_T + z * SIN_T, -x * SIN_T + z * COS_T];
}

function ringToLocal(raw, cx, cz) {
  const world = typeof raw[0] === 'number'
    ? Array.from({ length: raw.length / 2 }, (_, i) => [raw[i * 2], raw[i * 2 + 1]])
    : raw;
  const pts = world.map(([x, z]) => [x - cx, z - cz]);
  let signedArea = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    signedArea += ax * bz - bx * az;
  }
  if (signedArea < 0) pts.reverse();
  return pts;
}

function buildEdges(pts) {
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
  return edges;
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
  const pts = ringToLocal(raw, cx, cz);
  const edges = buildEdges(pts);
  return { cx, cz, pts, edges };
}

function roomHash(seed, floor, bay) {
  let h = (seed * 374761393 + floor * 668265263 + bay * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function createMeshBuilder(THREE, paint, mergeGeometries, material) {
  const buckets = new Map();

  function bucket(hex, glow = 0) {
    const g = Math.round(glow * 100) / 100;
    const key = `${hex}|${g}`;
    let entry = buckets.get(key);
    if (!entry) {
      entry = { hex, glow: g, pos: [] };
      buckets.set(key, entry);
    }
    return entry.pos;
  }

  function pushTri(arr, ax, ay, az, bx, by, bz, cx, cy, cz) {
    arr.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  }

  // Oriented triangle guaranteed to face target normal (tx, ty, tz)
  function pushFaceTri(arr, a, b, c, tnx, tny, tnz) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const cx = e1y * e2z - e1z * e2y;
    const cy = e1z * e2x - e1x * e2z;
    const cz = e1x * e2y - e1y * e2x;
    if (cx * tnx + cy * tny + cz * tnz >= 0) {
      pushTri(arr, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    } else {
      pushTri(arr, a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
    }
  }

  function wallQuad(e, s0, s1, y0, y1, out, hex, glow = 0) {
    if (s1 - s0 <= 0.01 || y1 - y0 <= 0.01) return;
    const ox = e.nx * out, oz = e.nz * out;
    const x0 = e.ax + e.tx * s0 + ox, z0 = e.az + e.tz * s0 + oz;
    const x1 = e.ax + e.tx * s1 + ox, z1 = e.az + e.tz * s1 + oz;
    const arr = bucket(hex, glow);
    pushTri(arr, x0, y0, z0, x0, y1, z0, x1, y1, z1);
    pushTri(arr, x0, y0, z0, x1, y1, z1, x1, y0, z1);
  }

  // Arched window quad (rectangular lower section + 3-segment semicircular top) for Phase 1 red brick 2nd floor
  function archedWallQuad(e, s0, s1, y0, y1, out, hex, glow = 0) {
    const w = s1 - s0, h = y1 - y0;
    if (w <= 0.04 || h <= 0.04) return;
    const r = Math.min(w * 0.5, h * 0.42);
    const ySpring = y1 - r;
    wallQuad(e, s0, s1, y0, ySpring, out, hex, glow);
    const sm = (s0 + s1) * 0.5;
    const ox = e.nx * out, oz = e.nz * out;
    const pt = (s, y) => [e.ax + e.tx * s + ox, y, e.az + e.tz * s + oz];
    const center = pt(sm, ySpring);
    const arr = bucket(hex, glow);
    const segs = 4;
    for (let i = 0; i < segs; i++) {
      const a0 = Math.PI * (1 - i / segs);
      const a1 = Math.PI * (1 - (i + 1) / segs);
      const p0 = pt(sm + Math.cos(a0) * (w * 0.5), ySpring + Math.sin(a0) * r);
      const p1 = pt(sm + Math.cos(a1) * (w * 0.5), ySpring + Math.sin(a1) * r);
      pushFaceTri(arr, center, p0, p1, e.nx, 0, e.nz);
    }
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
    const quad = (a, b, q, r) => {
      pushTri(arr, a[0], a[1], a[2], b[0], b[1], b[2], q[0], q[1], q[2]);
      pushTri(arr, a[0], a[1], a[2], q[0], q[1], q[2], r[0], r[1], r[2]);
    };
    quad(v101, v100, v110, v111); // +X
    quad(v000, v001, v011, v010); // -X
    quad(v011, v111, v110, v010); // +Y
    if (!skipBottom) quad(v000, v100, v101, v001); // -Y
    quad(v001, v101, v111, v011); // +Z
    quad(v100, v000, v010, v110); // -Z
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

  function uvCyl(u, v, y0, y1, rTop, rBot, segs, hex, glow = 0) {
    if (y1 - y0 <= 0.01) return;
    const [cx, cz] = uvToXZ(u, v);
    const arr = bucket(hex, glow);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b0 = [cx + c0 * rBot, y0, cz + s0 * rBot];
      const b1 = [cx + c1 * rBot, y0, cz + s1 * rBot];
      const t0 = [cx + c0 * rTop, y1, cz + s0 * rTop];
      const t1 = [cx + c1 * rTop, y1, cz + s1 * rTop];
      const mnX = (c0 + c1) * 0.5, mnZ = (s0 + s1) * 0.5;
      pushFaceTri(arr, b0, b1, t1, mnX, 0, mnZ);
      pushFaceTri(arr, b0, t1, t0, mnX, 0, mnZ);
      if (rTop > 0.005) {
        pushFaceTri(arr, [cx, y1, cz], t0, t1, 0, 1, 0);
      }
    }
  }

  // Disc facing campus-grid -U (west) for CVB's iconic round clock face
  function uvClockDisc(u, y, v, r, segs, hex, glow = 0) {
    const arr = bucket(hex, glow);
    const [nx, nz] = uvToXZ(-1, 0); // outward west normal
    const [cx, cz] = uvToXZ(u, v);
    const center = [cx, y, cz];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const [p0x, p0z] = uvToXZ(u, v + Math.cos(a0) * r);
      const [p1x, p1z] = uvToXZ(u, v + Math.cos(a1) * r);
      pushFaceTri(arr, center, [p0x, y + Math.sin(a0) * r, p0z], [p1x, y + Math.sin(a1) * r, p1z], nx, 0, nz);
    }
  }

  // Watertight 4-slope hipped standing-seam metal roof in campus-grid (u, v) space
  function hippedRoofUV(u0, u1, v0, v1, yEave, yRidge, hex, overhang = 0.35) {
    const eu0 = u0 - overhang, eu1 = u1 + overhang;
    const ev0 = v0 - overhang, ev1 = v1 + overhang;
    const wu = eu1 - eu0, wv = ev1 - ev0;
    if (wu <= 0.5 || wv <= 0.5 || yRidge <= yEave) return;
    const um = (eu0 + eu1) * 0.5, vm = (ev0 + ev1) * 0.5;
    const pAt = (u, y, v) => { const [x, z] = uvToXZ(u, v); return [x, y, z]; };
    const c00 = pAt(eu0, yEave, ev0);
    const c10 = pAt(eu1, yEave, ev0);
    const c11 = pAt(eu1, yEave, ev1);
    const c01 = pAt(eu0, yEave, ev1);
    const arr = bucket(hex, 0);
    const triUp = (a, b, c) => pushFaceTri(arr, a, b, c, 0, 1, 0);

    if (wu >= wv) {
      const inset = Math.min(wv * 0.48, wu * 0.38);
      const r0 = pAt(eu0 + inset, yRidge, vm);
      const r1 = pAt(eu1 - inset, yRidge, vm);
      // North (-v), South (+v), West (-u), East (+u)
      triUp(c00, c10, r1); triUp(c00, r1, r0);
      triUp(c11, c01, r0); triUp(c11, r0, r1);
      triUp(c01, c00, r0);
      triUp(c10, c11, r1);
    } else {
      const inset = Math.min(wu * 0.48, wv * 0.38);
      const r0 = pAt(um, yRidge, ev0 + inset);
      const r1 = pAt(um, yRidge, ev1 - inset);
      // West (-u), East (+u), North (-v), South (+v)
      triUp(c00, c01, r1); triUp(c00, r1, r0);
      triUp(c11, c10, r0); triUp(c11, r0, r1);
      triUp(c10, c00, r0);
      triUp(c01, c11, r1);
    }
  }

  function ringWalls(edges, y0, y1, hex, glow = 0) {
    for (const e of edges) wallQuad(e, 0, e.len, y0, y1, 0, hex, glow);
  }

  function ringCap(pts, y, hex, glow = 0) {
    const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    const arr = bucket(hex, glow);
    for (const [i0, i1, i2] of tris) {
      const a = pts[i0], b = pts[i1], c = pts[i2];
      const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if (ny >= 0) pushTri(arr, a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]);
      else pushTri(arr, a[0], y, a[1], c[0], y, c[1], b[0], y, b[1]);
    }
  }

  function parapetCoping(edges, yBot, yTop, inDepth, outOverhang, hex, minLen = 0.6) {
    for (const e of edges) {
      if (e.len < minLen) continue;
      const s0 = e.startConvex ? -outOverhang : inDepth;
      const s1 = e.endConvex ? e.len + outOverhang : e.len - inDepth;
      if (s1 - s0 <= 0.08) continue;
      edgeBox(e, s0, s1, yBot, yTop, -inDepth, outOverhang, hex, 0, false);
    }
  }

  function penthouseUV(u0, u1, yRoof, yTop, v0, v1, wallHex, trimHex, louverHex, roofHex) {
    uvBox(u0, u1, yRoof, yTop, v0, v1, wallHex, 0, true);
    uvBox(u0 - 0.14, u1 + 0.14, yTop - 0.16, yTop + 0.06, v0 - 0.14, v1 + 0.14, trimHex, 0, false);
    uvBox(u0 + 0.15, u1 - 0.15, yTop + 0.02, yTop + 0.08, v0 + 0.15, v1 - 0.15, roofHex, 0, true);
    const h = yTop - yRoof;
    if (h >= 1.5 && u1 - u0 > 2.8 && v1 - v0 > 2.8) {
      const ly0 = yRoof + h * 0.34, ly1 = yRoof + h * 0.68;
      uvBox(u0 + 0.7, u1 - 0.7, ly0, ly1, v0 - 0.05, v0 + 0.02, louverHex, 0, true);
      uvBox(u0 + 0.7, u1 - 0.7, ly0, ly1, v1 - 0.02, v1 + 0.05, louverHex, 0, true);
      uvBox(u0 - 0.05, u0 + 0.02, ly0, ly1, v0 + 0.7, v1 - 0.7, louverHex, 0, true);
      uvBox(u1 - 0.02, u1 + 0.05, ly0, ly1, v0 + 0.7, v1 - 0.7, louverHex, 0, true);
    }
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

  return {
    wallQuad, archedWallQuad, box, edgeBox, uvBox, uvCyl, uvClockDisc,
    hippedRoofUV, ringWalls, ringCap, parapetCoping, penthouseUV, finish,
  };
}

// Shared Phase 1 Niles Bolton GFRC facade decorator used across CVC, CVA, and CVB wings:
// 2-story deep red brick base with cream belt courses & arched 2nd-floor windows, dusty terracotta-rose
// mid-story GFRC panels alternating with warm cream-beige corner towers, full-height blue-grey glazed
// stairwell shafts, warm cream limestone top attic band & strong projecting cornice overhang.
function decoratePhase1Edge(b, e, ei, opts) {
  const {
    H, yBrickTop, yAtticBot, upperFloors, isCornerTower,
    isBalconyEdge = false, addStairwell = false, addHedge = false,
    minLen = 4.2, seed = 300, C,
  } = opts;
  if (e.len < minLen) return;

  const mStart = e.startConvex ? 0.50 : 0.90;
  const mEnd = e.endConvex ? 0.50 : 0.90;
  const span = e.len - mStart - mEnd;
  if (span < 2.2) return;

  const yFloor2 = yBrickTop * 0.50;
  const midFloors = upperFloors - 1; // floors between brick base and top cream attic floor
  const midH = (yAtticBot - yBrickTop) / Math.max(1, midFloors);

  // 1. Cream limestone water table, mid-brick belt & top-of-brick cornice string course
  b.wallQuad(e, 0.04, e.len - 0.04, 0.0, 0.45, 0.045, C.cream);
  b.wallQuad(e, 0.04, e.len - 0.04, yFloor2 - 0.16, yFloor2 + 0.14, 0.05, C.cream);
  b.edgeBox(e, mStart * 0.25, e.len - mEnd * 0.25, yBrickTop - 0.18, yBrickTop + 0.18, 0.0, 0.16, C.cream);

  // 2. Mid-zone wall tint (dusty terracotta-rose on main wings, warm cream-beige on corner towers)
  const midWallCol = isCornerTower ? C.cream : C.rose;
  if (!isCornerTower) {
    b.wallQuad(e, 0.02, e.len - 0.02, yBrickTop + 0.18, yAtticBot, 0.025, midWallCol);
  }
  // Subtle GFRC horizontal floor joint lines across mid-stories
  for (let fl = 1; fl < midFloors; fl++) {
    const fy = yBrickTop + fl * midH;
    b.wallQuad(e, 0.05, e.len - 0.05, fy - 0.07, fy + 0.07, 0.038, isCornerTower ? C.creamShade : C.roseLine);
  }
  // Cream limestone attic band (top story) + horizontal fascia string course
  b.wallQuad(e, 0.02, e.len - 0.02, yAtticBot, H - 0.45, 0.032, C.cream);
  b.edgeBox(e, mStart * 0.25, e.len - mEnd * 0.25, yAtticBot - 0.12, yAtticBot + 0.12, 0.0, 0.12, C.creamBright);

  // Strong projecting cream cornice overhang along roofline
  const c0 = e.startConvex ? -0.45 : 0.35;
  const c1 = e.endConvex ? e.len + 0.45 : e.len - 0.35;
  if (c1 - c0 > 1.0) {
    b.edgeBox(e, c0, c1, H - 0.62, H - 0.36, 0.0, 0.28, C.creamShade);
    b.edgeBox(e, c0, c1, H - 0.36, H + 0.06, 0.0, 0.56, C.creamBright);
  }

  // 3. Window bays across brick 1st floor, arched 2nd floor, mid floors, and top cream attic floor
  const bayTarget = isCornerTower ? 3.5 : 3.2;
  const nBays = Math.max(1, Math.min(10, Math.floor(span / bayTarget)));
  const bayW = span / nBays;

  // Pick optional full-height recessed blue-grey glazed stairwell shaft on long non-corner faces (Photos 7 & 11)
  const stairBay = addStairwell && nBays >= 4 ? Math.floor(nBays * 0.32) : -1;
  const stairBay2 = addStairwell && nBays >= 8 ? Math.floor(nBays * 0.72) : -1;

  for (let bi = 0; bi < nBays; bi++) {
    const bs0 = mStart + bi * bayW;
    const bs1 = bs0 + bayW;
    const mid = (bs0 + bs1) * 0.5;

    // Full-height vertical blue-grey glazed stairwell curtain wall (floors 2..top)
    if (bi === stairBay || bi === stairBay2) {
      const sw = Math.min(2.2, bayW * 0.72);
      b.wallQuad(e, mid - sw * 0.5 - 0.08, mid + sw * 0.5 + 0.08, 0.45, H - 0.55, 0.05, C.mullionDark);
      b.wallQuad(e, mid - sw * 0.5, mid + sw * 0.5, 0.48, H - 0.62, 0.072, C.stairGlass, 0.48);
      // Slim vertical & horizontal curtain-wall mullions
      b.wallQuad(e, mid - 0.05, mid + 0.05, 0.48, H - 0.62, 0.082, C.mullionDark);
      for (let fl = 0; fl < upperFloors; fl++) {
        const ly = yBrickTop + fl * midH;
        if (ly < H - 0.8) b.wallQuad(e, mid - sw * 0.5, mid + sw * 0.5, ly - 0.06, ly + 0.06, 0.082, C.mullionDark);
      }
      continue;
    }

    const winW = Math.min(1.38, bayW * 0.46);
    const ws0 = mid - winW * 0.5, ws1 = mid + winW * 0.5;

    // 1st floor rectangular dark window in deep red brick base
    const g1 = roomHash(seed + ei * 11, 0, bi) > 0.48 ? 0.52 : 0.22;
    b.wallQuad(e, ws0 - 0.08, ws1 + 0.08, 0.92, yFloor2 - 0.45, 0.05, C.cream);
    b.wallQuad(e, ws0, ws1, 1.00, yFloor2 - 0.52, 0.072, C.glass, g1);

    // 2nd floor ICONIC ARCHED WINDOW in deep red brick base (Photos 4, 7, 8, 11!)
    const g2 = roomHash(seed + ei * 11, 1, bi) > 0.50 ? 0.48 : 0.0;
    b.archedWallQuad(e, ws0 - 0.10, ws1 + 0.10, yFloor2 + 0.44, yBrickTop - 0.40, 0.05, C.cream);
    b.archedWallQuad(e, ws0, ws1, yFloor2 + 0.52, yBrickTop - 0.48, 0.072, C.glass, g2);

    // Mid-story residential windows (crisp vertical proportions — taller than wide, matching real photos!)
    for (let fl = 0; fl < midFloors; fl++) {
      const fy0 = yBrickTop + fl * midH;
      const wy0 = fy0 + midH * 0.22;
      const wy1 = fy0 + midH * 0.80;
      const hv = roomHash(seed + ei * 17, fl + 2, bi);
      const glow = hv > 0.66 ? 0.50 : hv > 0.42 ? 0.34 : 0.0;

      // CVA apartment French balconies / dark railings on selected wide faces (Photo 4 right side!)
      if (isBalconyEdge && bi % 2 === 1 && fl >= 1 && bayW >= 3.0) {
        const bw = Math.min(2.05, bayW * 0.66);
        b.wallQuad(e, mid - bw * 0.5, mid + bw * 0.5, fy0 + 0.26, wy1 + 0.08, 0.068, C.glass, glow);
        b.edgeBox(e, mid - bw * 0.5 - 0.06, mid + bw * 0.5 + 0.06, fy0 + 0.10, fy0 + 0.26, 0.0, 0.36, C.cream);
        b.edgeBox(e, mid - bw * 0.5, mid + bw * 0.5, fy0 + 0.96, fy0 + 1.04, 0.28, 0.35, C.mullionDark);
        b.edgeBox(e, mid - bw * 0.5, mid - bw * 0.5 + 0.07, fy0 + 0.26, fy0 + 0.98, 0.28, 0.35, C.mullionDark, 0, true);
        b.edgeBox(e, mid + bw * 0.5 - 0.07, mid + bw * 0.5, fy0 + 0.26, fy0 + 0.98, 0.28, 0.35, C.mullionDark, 0, true);
      } else {
        // Classic narrow vertical GFRC-framed residential window
        b.wallQuad(e, ws0 - 0.06, ws1 + 0.06, wy0 - 0.07, wy0 + 0.03, 0.06, C.cream);
        b.wallQuad(e, ws0, ws1, wy0, wy1, 0.068, C.glass, glow);
      }
    }

    // Top cream attic story window (slightly taller classical window)
    const ay0 = yAtticBot + 0.45, ay1 = H - 0.90;
    if (ay1 - ay0 > 0.8) {
      const ha = roomHash(seed + ei * 23, upperFloors + 2, bi);
      const aglow = ha > 0.58 ? 0.46 : 0.0;
      b.wallQuad(e, ws0 - 0.05, ws1 + 0.05, ay0 - 0.06, ay0 + 0.02, 0.06, C.creamBright);
      b.wallQuad(e, ws0, ws1, ay0, ay1, 0.070, C.glass, aglow);
    }
  }

  // 4. Neat trimmed dark-green foundation hedge hugging the red brick base (Photos 7 & 8!)
  if (addHedge && e.len >= 7.5) {
    const hs0 = mStart + 0.5, hs1 = e.len - mEnd - 0.5;
    if (hs1 - hs0 > 2.0) {
      b.edgeBox(e, hs0, hs1, -1.5, 0.92, 0.04, 0.95, C.hedge, 0, true);
      b.edgeBox(e, hs0 + 0.08, hs1 - 0.08, 0.92, 1.08, 0.12, 0.88, C.hedgeTop, 0, true);
    }
  }
}

// ============================================================================
// 1. CAMPUS VILLAGE 2 (OSM w594034896) — 10 stories, h = 34.5 m, 28 vertices
//    Modeled directly from Photos 2, 3, 5, 9, 10, 12!
// ============================================================================
export function campusVillage2({ THREE, building, paint, mergeGeometries, material }) {
  const { cx, cz, pts, edges } = prepareFootprint(building);
  const yBase = building.base || 0;
  const H = building.h || 34.5;
  const b = createMeshBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    precast: '#e8e5dd',       // crisp off-white/warm-white precast panels (Photos 3, 5, 10)
    precastShade: '#d5d2c9',  // subtle precast panel joint & soffit tone
    slateUpper: '#8d969e',    // cool medium slate-grey upper band on west wing (Photo 10)
    podiumGrey: '#747c84',    // cool grey 2nd-floor podium band on east north-wing (Photo 5)
    brick: '#8d4738',         // warm red-brown brick 2-story recessed base (Photos 3, 5, 10)
    terraPier: '#9d5d4a',     // monumental east terracotta-rust accent pier (Photo 5)
    terraRoof: '#9e5f4d',     // terracotta-rust NW rooftop mechanical penthouse screen (Photos 9, 10, 12)
    spartanBlue: '#1f61ad',   // iconic vibrant Spartan-blue corner lounge tower vertical fins & mullions (Photo 3!)
    blueGlass: '#4b86aa',     // sky-reflective full-height corner study lounge curtain glass (Photos 3, 10)
    cedarSoffit: '#c9883a',   // warm golden-cedar wood overhang soffit atop blue tower & stair slot (Photos 3, 5)
    resGlass: '#2e4150',      // narrow vertical dark residential windows
    lobbyGlass: '#2b4456',    // ground-floor glazed lobby doors & windows
    mullionDark: '#30373f',   // dark aluminum mullions & canopy trim
    roofWhite: '#d8d5cd',     // clean light-white roof membrane (Photos 9, 10, 12)
    hvac: '#bcc1c6',          // rooftop HVAC equipment
  };

  const yPodium2 = 6.2;       // 2-story tall open colonnade & red brick base (Photo 3!)
  const yRoof = H - 0.30;
  const upperFloors = 8;      // floors 3..10 above 2-story base (10 stories total)
  const floorH = (H - 0.85 - yPodium2) / upperFloors;

  // 1. Primary footprint shell (sunk -0.70 m below building.base)
  b.ringWalls(edges, Y_FOOT, yPodium2, C.brick);
  b.ringWalls(edges, yPodium2, H, C.precast);
  b.ringCap(pts, yRoof, C.roofWhite);
  b.parapetCoping(edges, yRoof, H + 0.18, 0.28, 0.08, C.precast, 0.7);

  // 2. ICONIC SW CORNER CANTILEVERED SPARTAN-BLUE GLASS STUDY LOUNGE TOWER (Photos 2, 3, 10!)
  // Wraps the SW corner (u in [-14.7, -5.8], v in [28.0, 36.9]) from Floor 3 (y = 6.4 m) to Roof (H + 0.45 m),
  // supported below by a slim round corner column over the open 2-story brick porch!
  {
    const bu0 = -14.88, bu1 = -5.75, bv0 = 28.0, bv1 = 37.05;
    // Recessed open 2-story corner porch backing + slim round column (Photo 3!)
    b.uvBox(bu0 + 0.4, bu1, yPodium2 - 0.55, yPodium2 + 0.12, bv0, bv1 - 0.2, C.precastShade);
    b.uvCyl(-13.8, 35.8, Y_FOOT, yPodium2 - 0.4, 0.34, 0.36, 10, '#a6aaae');
    // Blue-teal full-height curtain wall shell (floors 3..10) + crisp white cantilevered soffit slab underneath (Photo 3!)
    b.uvBox(bu0 - 0.08, bu1 + 0.04, yPodium2 - 0.30, yPodium2 + 0.14, bv0 - 0.04, bv1 + 0.08, C.precast);
    b.uvBox(bu0, bu1, yPodium2 + 0.14, H + 0.05, bv0, bv1, C.blueGlass, 0.58);
    // Iconic vibrant Spartan-blue vertical corner & accent fins + floor band mullions (Photo 3!)
    for (const fu of [bu0 - 0.06, bu0 + 3.0, bu0 + 6.0, bu1 - 0.15]) {
      b.uvBox(fu - 0.14, fu + 0.14, yPodium2 + 0.05, H + 0.20, bv1 - 0.12, bv1 + 0.16, C.spartanBlue);
    }
    for (const fv of [bv0 + 0.2, bv0 + 3.2, bv0 + 6.2, bv1 - 0.15]) {
      b.uvBox(bu0 - 0.16, bu0 + 0.12, yPodium2 + 0.05, H + 0.20, fv - 0.14, fv + 0.14, C.spartanBlue);
    }
    // Horizontal Spartan-blue floor spandrel ribbons wrapping both faces of the glass tower
    for (let fl = 0; fl <= upperFloors; fl++) {
      const fy = yPodium2 + 0.12 + fl * floorH;
      b.uvBox(bu0 - 0.10, bu1 + 0.05, fy - 0.12, fy + 0.12, bv0, bv1 + 0.10, C.spartanBlue);
    }
    // Iconic cantilevered roof eyebrow canopy with warm golden-cedar wood soffit (Photo 3!)
    b.uvBox(bu0 - 1.05, bu1 + 0.35, H + 0.02, H + 0.20, bv0 - 0.25, bv1 + 1.05, C.cedarSoffit);
    b.uvBox(bu0 - 1.10, bu1 + 0.40, H + 0.20, H + 0.52, bv0 - 0.30, bv1 + 1.10, C.precast);
  }

  // 3. Facade articulation tailored per real orientation (South colonnade, West pool side, East quad side!)
  for (let ei = 0; ei < edges.length; ei++) {
    const e = edges[ei];
    if (e.len < 4.8) continue;

    const isSouthMain = e.nv > 0.7 && e.mv > 32;            // e#7: South face (Photo 3)
    const isWestLong = e.nu < -0.7 && e.mv > -15;           // e#10: West face facing SRAC pool (Photo 10)
    const isEastSouthPier = e.nu > 0.7 && e.mv > 20 && e.mv < 31.5; // e#4: East south-wing terracotta pier (Photo 5!)
    const isEastSouthPorch = e.nu > 0.7 && e.mv >= 31.5;    // e#6: East south-wing corner porch & white panel (Photo 5!)
    const isEastNorthMain = e.nu > 0.7 && e.mv < 12;        // e#26: East north-wing facing CV quad (Photo 5!)

    // Special case: East South-Wing Monumental Terracotta-Rust Pier (Photo 5!)
    if (isEastSouthPier) {
      b.wallQuad(e, 0.0, e.len, Y_FOOT, H - 0.15, 0.06, C.terraPier);
      // Subtle vertical architectural reveal grooves on lower pier face (seen in Photo 5!)
      for (const frac of [0.22, 0.34, 0.48, 0.62, 0.76]) {
        const s = e.len * frac;
        b.wallQuad(e, s - 0.04, s + 0.04, 0.5, 8.8, 0.08, C.mullionDark);
      }
      // Full-height recessed vertical glazed stairwell slot + golden cedar eyebrow at south edge (Photo 5!)
      b.wallQuad(e, e.len - 1.55, e.len - 0.05, 6.2, H - 0.55, 0.09, C.blueGlass, 0.52);
      b.wallQuad(e, e.len - 0.84, e.len - 0.76, 6.2, H - 0.55, 0.11, C.mullionDark);
      b.edgeBox(e, e.len - 1.85, e.len + 0.25, H - 0.55, H - 0.15, 0.0, 0.85, C.cedarSoffit);
      continue;
    }

    // Special case: East South-Wing Open Corner Breezeway + Clean Concrete Wall (Photo 5 left!)
    if (isEastSouthPorch) {
      // Corner concrete pier + upper beam framing the 2-story open red-brick porch
      b.edgeBox(e, e.len - 1.05, e.len + 0.15, Y_FOOT, yPodium2, -0.05, 0.42, C.precast, 0, true);
      b.edgeBox(e, 0.0, e.len + 0.15, yPodium2 - 0.65, yPodium2 + 0.15, -0.05, 0.32, C.precast);
      b.wallQuad(e, 0.4, e.len - 1.2, 0.3, yPodium2 - 0.9, 0.05, C.lobbyGlass, 0.55);
      // Subtle architectural precast panel joint lines above
      for (let fl = 0; fl < upperFloors; fl++) {
        const fy = yPodium2 + fl * floorH;
        b.wallQuad(e, 0.1, e.len - 0.1, fy, fy + 0.08, 0.03, C.precastShade);
      }
      continue;
    }

    // Compute active window span (on South Main face e#7, exclude the SW blue glass tower section!)
    let sStart = e.startConvex ? 0.55 : 0.95;
    let sEnd = e.len - (e.endConvex ? 0.55 : 0.95);
    if (isSouthMain) {
      // e#7 runs from u=+15.2 (s=0) to u=-14.6 (s=29.9); SW blue corner starts at u=-5.75 (s=20.95)
      sEnd = Math.min(sEnd, 20.6);
    }
    const span = sEnd - sStart;
    if (span < 2.6) continue;

    // Ground/2-story base treatment
    if (isSouthMain) {
      // Iconic 2-story white concrete colonnade piers over recessed red-brick lobby (Photo 3!)
      const nCols = 4;
      for (let k = 0; k <= nCols; k++) {
        const sc = sStart + span * (k / nCols);
        b.edgeBox(e, sc - 0.48, sc + 0.48, Y_FOOT, yPodium2, -0.05, 0.68, C.precast, 0, true);
      }
      b.edgeBox(e, sStart - 0.5, sEnd + 0.4, yPodium2 - 0.62, yPodium2 + 0.18, -0.05, 0.68, C.precast);
      // Glazed ground lobby doors inside the recessed brick wall
      b.wallQuad(e, sStart + 1.0, sEnd - 1.0, 0.25, 3.6, 0.05, C.lobbyGlass, 0.68);
    } else if (isEastNorthMain) {
      // Cool medium-grey 2nd-floor podium band above glazed ground lobby + white columns (Photo 5!)
      b.wallQuad(e, 0.05, e.len - 0.05, 3.6, yPodium2 + 1.2, 0.04, C.podiumGrey);
      b.wallQuad(e, sStart + 0.6, sEnd - 0.6, 0.25, 3.4, 0.05, C.lobbyGlass, 0.68);
      const nCols = Math.max(3, Math.round(span / 5.2));
      for (let k = 0; k <= nCols; k++) {
        const sc = sStart + span * (k / nCols);
        b.edgeBox(e, sc - 0.28, sc + 0.28, Y_FOOT, 3.7, -0.05, 0.28, C.precast, 0, true);
      }
    } else {
      // Red-brown brick 2-story base with slim vertical white precast piers & ground lobby windows (Photo 10!)
      const nCols = Math.max(2, Math.round(span / 4.8));
      for (let k = 0; k <= nCols; k++) {
        const sc = sStart + span * (k / nCols);
        b.edgeBox(e, sc - 0.24, sc + 0.24, Y_FOOT, yPodium2, -0.04, 0.16, C.precast, 0, true);
      }
      b.wallQuad(e, sStart + 0.5, sEnd - 0.5, 0.40, 3.5, 0.05, C.lobbyGlass, 0.62);
    }

    // West facade upper slate-grey zone (Floors 7..10, Photo 10!)
    if (isWestLong) {
      const ySlateBot = yPodium2 + floorH * 4.0;
      b.wallQuad(e, 0.04, e.len - 0.04, ySlateBot, H - 0.25, 0.032, C.slateUpper);
    }

    // Crisp vertical columns of narrow modern rectangular windows (Photos 3, 5, 10!)
    const nBays = Math.max(2, Math.floor(span / 2.75));
    const bayW = span / nBays;

    for (let fl = 0; fl < upperFloors; fl++) {
      const fy0 = yPodium2 + fl * floorH;
      const wy0 = fy0 + floorH * 0.24;
      const wy1 = fy0 + floorH * 0.80;

      // Subtle precast horizontal panel seam
      b.wallQuad(e, sStart, sEnd, fy0, fy0 + 0.10, 0.038, C.precastShade);

      for (let bi = 0; bi < nBays; bi++) {
        const mid = sStart + (bi + 0.5) * bayW;
        const winW = Math.min(1.12, bayW * 0.44);
        const ws0 = mid - winW * 0.5, ws1 = mid + winW * 0.5;
        const hv = roomHash(202 + ei * 13, fl, bi);
        const glow = hv > 0.64 ? 0.54 : hv > 0.38 ? 0.36 : 0.0;

        // West facade floors 3..6 cool blue-grey recessed spandrel strips between white vertical piers (Photo 10)
        if (isWestLong && fl < 4) {
          b.wallQuad(e, ws0 - 0.10, ws1 + 0.10, fy0 + 0.10, fy0 + floorH, 0.045, '#b8c3ca');
        }
        b.wallQuad(e, ws0, ws1, wy0, wy1, 0.068, C.resGlass, glow);
      }
    }
  }

  // 4. Rooftop terracotta-rust NW mechanical penthouse screen + white HVAC enclosures (Photos 9, 10, 12!)
  b.penthouseUV(-11.8, 3.8, yRoof, H + 3.2, -35.2, -25.2, C.terraRoof, C.precast, C.mullionDark, C.roofWhite);
  b.penthouseUV(-8.5, 8.5, yRoof, H + 2.4, -6.5, 4.5, C.precast, C.precastShade, C.mullionDark, C.roofWhite);
  b.uvBox(-6.0, 5.0, yRoof, H + 1.5, 25.5, 32.0, C.hvac, 0, true);

  return b.finish(cx, yBase, cz);
}

// ============================================================================
// 2. CAMPUS VILLAGE C / THE SUITES (OSM w25774740) — 7 stories, h = 26.7 m, 30 vertices
//    Modeled directly from Photos 4, 7, 8, 9, 11, 12!
// ============================================================================
export function campusVillageC({ THREE, building, paint, mergeGeometries, material }) {
  const { cx, cz, pts, edges } = prepareFootprint(building);
  const yBase = building.base || 0;
  const H = building.h || 26.7;
  const b = createMeshBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    brick: '#7e372a',         // 2-story deep red brick base (Photos 4, 7, 8, 11)
    rose: '#be8b7b',          // warm dusty terracotta-rose mid GFRC panels
    roseLine: '#ad7b6c',      // subtle precast panel joint line
    cream: '#dfd4c0',         // warm cream-beige limestone corner towers & attic band
    creamBright: '#ece4d4',   // projecting cornice & stone string courses
    creamShade: '#c9beaa',    // cornice soffit shadow
    glass: '#2d3f4d',         // crisp dark suite windows
    stairGlass: '#36586e',    // full-height blue-grey glazed stairwell shafts (Photos 7, 11)
    mullionDark: '#2c333a',   // dark aluminum mullions
    roofRed: '#a3382e',       // iconic terracotta-red hipped standing-seam metal roof (Photos 9, 12!)
    roofFlat: '#c6c0b4',      // flat cream mechanical corner roof caps
    hedge: '#3c5a31',         // neat trimmed dark-green foundation hedges (Photo 7!)
    hedgeTop: '#4f7140',
  };

  const yBrickTop = 7.4;      // 2-story deep red brick base
  const yAtticBot = H - 3.6;  // top cream limestone attic story
  const yRoof = H - 0.25;

  // 1. Exact 30-vertex footprint extrusion (sunk -0.70 m below building.base)
  b.ringWalls(edges, Y_FOOT, yBrickTop, C.brick);
  b.ringWalls(edges, yBrickTop, H, C.cream);
  b.ringCap(pts, yRoof, C.roofFlat);
  b.parapetCoping(edges, yRoof, H + 0.14, 0.26, 0.08, C.creamBright, 0.6);

  // 2. Facade decoration matching real CVC (cream south end tower on left of Photo 4, dusty rose main wings!)
  for (let ei = 0; ei < edges.length; ei++) {
    const e = edges[ei];
    const isSouthEndTower = e.mv > 26.5; // cream corner tower facing central quad (Photo 4 left!)
    const isEastEndTower = e.mu > 35.5;
    const isNWCorner = e.mu < -12.0 && e.mv < -18.0;
    const isCornerTower = isSouthEndTower || isEastEndTower || isNWCorner;
    const addHedge = e.nu < -0.5 || e.nv < -0.5; // hedges along Paseo de San Carlos & West walkway (Photos 7 & 8!)

    decoratePhase1Edge(b, e, ei, {
      H, yBrickTop, yAtticBot, upperFloors: 5,
      isCornerTower,
      addStairwell: !isCornerTower && e.len >= 14.0,
      addHedge,
      minLen: 4.5,
      seed: 310,
      C,
    });
  }

  // Curved courtyard entry portico canopy at the inner L-corner (Photo 11 left!)
  b.uvBox(-3.5, 4.5, 3.85, 4.35, -7.2, -3.2, C.creamBright);
  b.uvCyl(3.8, -3.8, Y_FOOT, 3.9, 0.24, 0.26, 8, C.cream);
  b.uvCyl(-0.2, -3.8, Y_FOOT, 3.9, 0.24, 0.26, 8, C.cream);

  // 3. ICONIC TERRACOTTA-RED HIPPED STANDING-SEAM METAL ROOFS over BOTH L-wings + cream mechanical caps (Photos 9 & 12!)
  // North/East L-wing hipped red roof
  b.hippedRoofUV(-12.5, 35.5, -25.4, -6.4, H, H + 4.4, C.roofRed, 0.20);
  // West/South L-wing hipped red roof
  b.hippedRoofUV(-20.2, -1.6, -16.0, 27.2, H, H + 4.4, C.roofRed, 0.20);
  // Small cream flat-roofed mechanical / stair corner towers (clearly seen on Aerial Photos 9 & 12)
  b.penthouseUV(-20.2, -13.0, yRoof, H + 1.4, -24.0, -16.5, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
  b.penthouseUV(-16.5, -5.0, yRoof, H + 1.2, 28.0, 36.2, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
  b.penthouseUV(34.5, 40.2, yRoof, H + 1.2, -22.2, -13.5, C.cream, C.creamBright, C.mullionDark, C.roofFlat);

  return b.finish(cx, yBase, cz);
}

// ============================================================================
// 3. CAMPUS VILLAGE B (OSM w25774742) — EXACT 2-TIER MASSING (15-story central
//    tower h = 48.4 m + 7-story North & South wings h = 26.2 m), 134 vertices!
//    Modeled directly from Photos 2, 4, 9, 10, 12!
// ============================================================================
export function campusVillageB({ THREE, building, paint, mergeGeometries, material }) {
  const { cx, cz, pts } = prepareFootprint(building);
  const yBase = building.base || 0;
  const H_TOWER = building.h || 48.4;
  const H_WING = H_TOWER - 22.2; // 26.2 m on the flat pad; measured down from the tower roof. 7-story North & South wings along S 10th St (Photos 9, 10, 12!)
  const b = createMeshBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    brick: '#7e372a',         // 2-story deep red brick base
    rose: '#c28d7c',          // warm dusty terracotta-rose central tower & wing mid GFRC
    roseLine: '#b07c6c',      // precast floor joint line
    cream: '#dfd4c0',         // warm cream-beige limestone flanking towers, portico & attic
    creamBright: '#eee6d6',   // projecting cornice, clock pediment & portico arch trim
    creamShade: '#c8bda8',    // cornice shadow
    glass: '#2d3f4d',         // crisp dark vertical residential windows
    stairGlass: '#324f64',    // full-height blue-grey curtain-wall slots flanking center bay (Photo 4!)
    marketGlass: '#2e4c60',   // Village Market & Resident Activity Center ground glazing
    mullionDark: '#2c333a',   // dark bronze/charcoal mullions & clock hands
    roofRed: '#a3382e',       // iconic terracotta-red hipped clock tower & wing roofs (Photos 9, 10, 12!)
    roofFlat: '#c6c0b4',      // flat cream mechanical tower roofs
    clockWhite: '#f4f1e8',    // round white clock face + tall white rooftop spire
    hedge: '#3c5a31',
    hedgeTop: '#4f7140',
  };

  const yBrickTop = 7.2;

  // Split the exact 134-vertex OSM ring into 3 zero-gap polygons (verified diff = 0.0 m²!):
  //   - North 7-story wing: v#11..v#43
  //   - South 7-story wing: v#76..v#108
  //   - Central 15-story tower: v#0..v#11 + v#43..v#76 + v#108..v#133
  const has134 = pts.length === 134;
  const northPts = has134 ? pts.slice(11, 44) : [];
  const southPts = has134 ? pts.slice(76, 109) : [];
  const towerPts = has134 ? [...pts.slice(0, 12), ...pts.slice(43, 77), ...pts.slice(108)] : pts;

  const northEdges = northPts.length >= 3 ? buildEdges(northPts) : [];
  const southEdges = southPts.length >= 3 ? buildEdges(southPts) : [];
  const towerEdges = buildEdges(towerPts);

  // 1. Extrude North & South 7-story wings (H_WING = 26.2 m) + terracotta-red hipped roofs
  for (const [wPts, wEdges, seedBase] of [[northPts, northEdges, 410], [southPts, southEdges, 450]]) {
    if (!wPts.length) continue;
    b.ringWalls(wEdges, Y_FOOT, yBrickTop, C.brick);
    b.ringWalls(wEdges, yBrickTop, H_WING, C.cream);
    b.ringCap(wPts, H_WING - 0.25, C.roofFlat);
    b.parapetCoping(wEdges, H_WING - 0.25, H_WING + 0.14, 0.24, 0.08, C.creamBright, 1.2);

    for (let ei = 0; ei < wEdges.length; ei++) {
      const e = wEdges[ei];
      // Skip shared internal seam edge between wing and central 15-story tower
      if (Math.abs(e.mv + 34.9) < 0.8 && Math.abs(e.nv) > 0.7) continue;
      if (Math.abs(e.mv - 30.1) < 0.8 && Math.abs(e.nv) > 0.7) continue;
      const isEndTower = e.mv < -70.0 || e.mv > 69.5;
      decoratePhase1Edge(b, e, ei, {
        H: H_WING, yBrickTop, yAtticBot: H_WING - 3.6, upperFloors: 5,
        isCornerTower: isEndTower,
        addStairwell: false,
        addHedge: false,
        minLen: 4.5,
        seed: seedBase,
        C,
      });
    }
  }

  // Terracotta-red hipped metal roofs on North & South 7-story wings + cream end mechanical towers (Photos 9, 10, 12!)
  if (has134) {
    b.hippedRoofUV(-8.9, 8.9, -71.0, -34.8, H_WING, H_WING + 4.3, C.roofRed, 0.42);
    b.penthouseUV(-8.2, 8.0, H_WING - 0.25, H_WING + 1.5, -80.2, -70.5, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
    b.hippedRoofUV(-8.9, 8.9, 30.2, 70.5, H_WING, H_WING + 4.3, C.roofRed, 0.42);
    b.penthouseUV(-8.5, 8.6, H_WING - 0.25, H_WING + 1.5, 69.8, 79.8, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
  }

  // 2. Extrude Central 15-Story Anchor Tower (H_TOWER = 48.4 m)
  const yAtticT = H_TOWER - 4.4;
  b.ringWalls(towerEdges, Y_FOOT, yBrickTop, C.brick);
  b.ringWalls(towerEdges, yBrickTop, H_TOWER, C.cream);
  b.ringCap(towerPts, H_TOWER - 0.30, C.roofFlat);
  b.parapetCoping(towerEdges, H_TOWER - 0.30, H_TOWER + 0.16, 0.26, 0.08, C.creamBright, 1.2);

  // Decorate Central 15-story tower edges (filtered to >= 4.5 m to stay cleanly within triangle budget!)
  for (let ei = 0; ei < towerEdges.length; ei++) {
    const e = towerEdges[ei];
    if (e.len < 4.5) continue;

    const mStart = e.startConvex ? 0.48 : 0.85;
    const mEnd = e.endConvex ? 0.48 : 0.85;
    const span = e.len - mStart - mEnd;
    if (span < 2.6) continue;

    // Identify the central west terracotta-rose tower face (v in [-12.5, +8.5], u < -36) vs flanking cream towers!
    const isWestCenterRose = e.nu < -0.5 && e.mu < -36.5 && e.mv > -13.0 && e.mv < 9.0;
    const isEastRose = e.nu > 0.5 && e.mv > -20 && e.mv < 16;
    const isRoseBay = isWestCenterRose || isEastRose;

    // Ground floor: Village Market & RAC dark glazed storefront under cream belt course
    b.wallQuad(e, mStart, e.len - mEnd, 0.35, 3.6, 0.05, C.marketGlass, 0.72);
    b.wallQuad(e, 0.05, e.len - 0.05, 3.6, 3.95, 0.06, C.cream);
    b.edgeBox(e, mStart * 0.25, e.len - mEnd * 0.25, yBrickTop - 0.18, yBrickTop + 0.18, 0.0, 0.16, C.cream);

    // Mid-shaft wall panel color (terracotta-rose on center bay, warm cream on flanking corner towers!)
    if (isRoseBay) {
      b.wallQuad(e, 0.04, e.len - 0.04, yBrickTop + 0.18, yAtticT, 0.028, C.rose);
      // Cream vertical pilasters framing center bay (Photo 4!)
      b.edgeBox(e, 0.04, 0.65, yBrickTop + 0.18, yAtticT, 0.0, 0.14, C.cream, 0, true);
      b.edgeBox(e, e.len - 0.65, e.len - 0.04, yBrickTop + 0.18, yAtticT, 0.0, 0.14, C.cream, 0, true);
    }

    // Attic cornice band at top of 15-story tower (flush ends avoid protruding horns on chamfered corners!)
    b.edgeBox(e, mStart * 0.25, e.len - mEnd * 0.25, yAtticT - 0.14, yAtticT + 0.14, 0.0, 0.14, C.creamBright);
    const c0 = e.startConvex ? 0.0 : 0.35;
    const c1 = e.endConvex ? e.len : e.len - 0.35;
    if (c1 - c0 > 1.2) {
      b.edgeBox(e, c0, c1, H_TOWER - 0.65, H_TOWER - 0.35, 0.0, 0.24, C.creamShade);
      b.edgeBox(e, c0, c1, H_TOWER - 0.35, H_TOWER + 0.12, 0.0, 0.46, C.creamBright);
    }

    // Tight classical grid of crisp vertical windows across 13 upper floors (2nd..14th) + attic
    const nBays = Math.max(1, Math.min(5, Math.floor(span / 2.65)));
    const bayW = span / nBays;
    const shaftFloors = 12; // floors 3..14
    const floorH = (yAtticT - yBrickTop) / shaftFloors;

    // Arched 2nd-floor windows in brick base
    for (let bi = 0; bi < nBays; bi++) {
      const mid = mStart + (bi + 0.5) * bayW;
      const winW = Math.min(1.18, bayW * 0.46);
      const g2 = roomHash(420 + ei * 13, 1, bi) > 0.48 ? 0.50 : 0.0;
      b.archedWallQuad(e, mid - winW * 0.5 - 0.08, mid + winW * 0.5 + 0.08, 4.2, yBrickTop - 0.42, 0.05, C.cream);
      b.archedWallQuad(e, mid - winW * 0.5, mid + winW * 0.5, 4.28, yBrickTop - 0.50, 0.072, C.glass, g2);
    }

    // Floors 3..14 vertical windows + subtle horizontal floor lines every 2 floors
    for (let fl = 0; fl < shaftFloors; fl++) {
      const fy0 = yBrickTop + fl * floorH;
      const wy0 = fy0 + floorH * 0.22;
      const wy1 = fy0 + floorH * 0.78;
      if (fl % 2 === 1) {
        b.wallQuad(e, mStart * 0.4, e.len - mEnd * 0.4, fy0 - 0.06, fy0 + 0.08, 0.04, isRoseBay ? C.roseLine : C.creamShade);
      }
      for (let bi = 0; bi < nBays; bi++) {
        const mid = mStart + (bi + 0.5) * bayW;
        const winW = Math.min(1.14, bayW * 0.45);
        const hv = roomHash(404 + ei * 19, fl + 2, bi);
        const glow = hv > 0.66 ? 0.54 : hv > 0.44 ? 0.40 : hv > 0.28 ? 0.24 : 0.0;
        b.wallQuad(e, mid - winW * 0.5, mid + winW * 0.5, wy0, wy1, 0.068, C.glass, glow);
      }
    }

    // Top cream attic story windows (arched tops on west monument facade!)
    for (let bi = 0; bi < nBays; bi++) {
      const mid = mStart + (bi + 0.5) * bayW;
      const winW = Math.min(1.22, bayW * 0.48);
      const ha = roomHash(477 + ei * 11, 15, bi) > 0.56 ? 0.48 : 0.0;
      b.archedWallQuad(e, mid - winW * 0.5, mid + winW * 0.5, yAtticT + 0.55, H_TOWER - 0.95, 0.070, C.glass, ha);
    }
  }

  // 3. FULL-HEIGHT RECESSED BLUE-GREY GLASS CURTAIN-WALL SLOTS flanking the west central rose bay (Photo 4!)
  // Located right in the real OSM notches at v in [-16.2, -12.3] and [+8.4, +11.6], u = -39.5..-37.2
  for (const [sv0, sv1] of [[-16.1, -12.3], [8.4, 11.6]]) {
    b.uvBox(-39.6, -37.2, yBrickTop, H_TOWER - 0.8, sv0, sv1, C.stairGlass, 0.44);
    for (let fl = 0; fl < 13; fl++) {
      const fy = yBrickTop + fl * 3.15;
      b.uvBox(-39.75, -37.1, fy - 0.08, fy + 0.08, sv0 - 0.05, sv1 + 0.05, C.mullionDark);
    }
  }

  // 4. GRAND DOUBLE-HEIGHT CREAM LIMESTONE WEST ENTRANCE PORTICO / ARCADE (Photo 4 center!)
  // Faces west straight down the palm-lined Campus Village central quad (v in [-12.0, +8.0], u = -43.8..-40.6)
  {
    const pu0 = -43.9, pu1 = -40.5, pv0 = -12.2, pv1 = 8.2;
    const yPorticoTop = 9.0;
    // Recessed glazed double-height entrance lobby behind the portico
    b.uvBox(-41.8, -40.6, 0.1, 7.6, -9.2, 5.2, C.marketGlass, 0.76);
    // Classical cream limestone portico piers & flanking pavilions
    for (const [a, q] of [[-12.2, -9.4], [-5.2, -4.1], [0.1, 1.2], [5.4, 8.2]]) {
      b.uvBox(pu0, pu1, Y_FOOT, yPorticoTop, a, q, C.cream, 0, true);
    }
    // Deep cream limestone entablature beam & projecting cornice cap above the arched entry
    b.uvBox(pu0 - 0.18, pu1 + 0.10, 6.2, yPorticoTop, pv0 - 0.18, pv1 + 0.18, C.cream);
    b.uvBox(pu0 - 0.42, pu1 + 0.18, yPorticoTop - 0.35, yPorticoTop + 0.25, pv0 - 0.42, pv1 + 0.42, C.creamBright);
    // Raised central sign parapet tablet above the center archway ("San José State University / Campus Village B")
    b.uvBox(pu0 - 0.25, pu0 + 0.95, yPorticoTop + 0.25, yPorticoTop + 1.45, -5.6, 1.6, C.creamBright);
    b.uvBox(pu0 - 0.32, pu0 - 0.18, yPorticoTop + 0.55, yPorticoTop + 1.15, -4.8, 0.8, C.rose);
  }

  // 5. ICONIC CENTRAL CLOCK TOWER CROWN, TERRACOTTA-RED HIPPED ROOF, ROUND CLOCK & TALL WHITE SPIRE (Photos 2, 4, 9, 10!)
  {
    const cu0 = -41.5, cu1 = -18.5, cv0 = -11.4, cv1 = 7.4;
    const cmU = (cu0 + cu1) * 0.5, cmV = (cv0 + cv1) * 0.5;
    // Raised cream stone clock-tower base parapet & arched west pediment gable
    b.uvBox(cu0 - 0.2, cu0 + 3.2, H_TOWER - 0.2, H_TOWER + 3.4, cmV - 4.4, cmV + 4.4, C.cream);
    b.uvBox(cu0 - 0.35, cu0 + 3.3, H_TOWER + 3.2, H_TOWER + 3.75, cmV - 4.7, cmV + 4.7, C.creamBright);
    // Stepped arched crest above clock face
    b.uvBox(cu0 - 0.25, cu0 + 2.8, H_TOWER + 3.75, H_TOWER + 4.65, cmV - 3.2, cmV + 3.2, C.creamBright);
    b.uvBox(cu0 - 0.20, cu0 + 2.5, H_TOWER + 4.65, H_TOWER + 5.25, cmV - 2.0, cmV + 2.0, C.creamBright);
    // ROUND WHITE CLOCK FACE facing west (-u) with dark bronze bezel & clock hands (Photos 4 & 10!)
    const clockY = H_TOWER + 2.05;
    b.uvClockDisc(cu0 - 0.26, clockY, cmV, 1.62, 16, C.mullionDark);
    b.uvClockDisc(cu0 - 0.32, clockY, cmV, 1.42, 16, C.clockWhite, 0.72);
    // Clock hands (10:10 classical reading!)
    b.uvBox(cu0 - 0.42, cu0 - 0.33, clockY - 0.07, clockY + 1.05, cmV - 0.08, cmV + 0.08, C.mullionDark);
    b.uvBox(cu0 - 0.42, cu0 - 0.33, clockY - 0.08, clockY + 0.08, cmV - 0.05, cmV + 0.88, C.mullionDark);

    // ICONIC TERRACOTTA-RED HIPPED STANDING-SEAM METAL ROOF crowning the central 15-story tower!
    b.hippedRoofUV(cu0 + 0.8, cu1, cv0, cv1, H_TOWER + 0.4, H_TOWER + 6.5, C.roofRed, 0.55);
    // Cream cupola lantern base & TALL WHITE FINIAL SPIRE (seen from miles away in Photos 2, 4, 9, 10!)
    b.uvBox(cmU - 2.4, cmU + 2.4, H_TOWER + 5.8, H_TOWER + 7.2, cmV - 2.2, cmV + 2.2, C.creamBright);
    b.uvBox(cmU - 1.4, cmU + 1.4, H_TOWER + 7.2, H_TOWER + 8.0, cmV - 1.4, cmV + 1.4, C.roofRed);
    b.uvCyl(cmU, cmV, H_TOWER + 7.9, H_TOWER + 14.8, 0.06, 0.32, 8, C.clockWhite);
  }

  // Flanking cream flat-roofed mechanical corner towers on the 15-story core (Photos 9 & 10!)
  b.penthouseUV(-37.5, -24.0, H_TOWER - 0.3, H_TOWER + 2.2, -28.0, -16.5, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
  b.penthouseUV(-37.5, -24.0, H_TOWER - 0.3, H_TOWER + 2.2, 13.5, 24.5, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
  b.penthouseUV(-6.0, 6.5, H_TOWER - 0.3, H_TOWER + 2.6, -26.5, -18.0, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
  b.penthouseUV(-6.0, 6.5, H_TOWER - 0.3, H_TOWER + 2.6, 15.0, 24.0, C.cream, C.creamBright, C.mullionDark, C.roofFlat);

  return b.finish(cx, yBase, cz);
}

// ============================================================================
// 4. CAMPUS VILLAGE A (OSM w25774741) — 8 stories, h = 28.5 m, 42 vertices
//    Modeled directly from Photos 4 (right side), 9 (foreground), 12!
// ============================================================================
export function campusVillageA({ THREE, building, paint, mergeGeometries, material }) {
  const { cx, cz, pts, edges } = prepareFootprint(building);
  const yBase = building.base || 0;
  const H = building.h || 28.5;
  const b = createMeshBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    brick: '#7e372a',         // 2-story deep red brick base (Photo 4 right side!)
    rose: '#be8b7b',          // warm dusty terracotta-rose mid GFRC panels
    roseLine: '#ad7b6c',
    cream: '#dfd4c0',         // warm cream-beige limestone corner towers & top attic band
    creamBright: '#ece4d4',   // projecting cornice & stone string courses
    creamShade: '#c9beaa',
    glass: '#2d3f4d',         // crisp dark apartment windows
    stairGlass: '#36586e',    // full-height blue-grey glazed stairwell shafts
    mullionDark: '#2c333a',   // dark aluminum mullions & French balcony railings
    roofRed: '#a3382e',       // iconic terracotta-red hipped standing-seam metal roof (Photos 9 & 12!)
    roofFlat: '#c6c0b4',      // flat cream mechanical corner roof caps
    hedge: '#3c5a31',
    hedgeTop: '#4f7140',
  };

  const yBrickTop = 7.6;      // 2-story deep red brick base
  const yAtticBot = H - 3.6;  // top cream limestone attic story
  const yRoof = H - 0.25;

  // 1. Exact 42-vertex footprint extrusion (sunk -0.70 m below building.base)
  b.ringWalls(edges, Y_FOOT, yBrickTop, C.brick);
  b.ringWalls(edges, yBrickTop, H, C.cream);
  b.ringCap(pts, yRoof, C.roofFlat);
  b.parapetCoping(edges, yRoof, H + 0.14, 0.26, 0.08, C.creamBright, 0.6);

  // 2. Facade decoration matching real CVA (cream north end tower on right of Photo 4, dusty rose apartment wings with balconies!)
  for (let ei = 0; ei < edges.length; ei++) {
    const e = edges[ei];
    const isNorthEndTower = e.mv < -24.5; // cream corner tower facing central quad (Photo 4 right!)
    const isEastEndTower = e.mu > 19.5;
    const isSWCorner = e.mu < -12.0 && e.mv > 17.0;
    const isCornerTower = isNorthEndTower || isEastEndTower || isSWCorner;
    const isBalconyEdge = !isCornerTower && (e.nu < -0.5 || e.nv > 0.5) && e.len >= 6.5;

    decoratePhase1Edge(b, e, ei, {
      H, yBrickTop, yAtticBot, upperFloors: 6,
      isCornerTower,
      isBalconyEdge,
      addStairwell: !isCornerTower && e.len >= 13.0,
      addHedge: e.nu < -0.5 && e.mv > -24.0,
      minLen: 4.0,
      seed: 510,
      C,
    });
  }

  // 3. ICONIC TERRACOTTA-RED HIPPED STANDING-SEAM METAL ROOFS over BOTH L-wings + cream mechanical corner towers (Photos 9 & 12!)
  // West/North L-wing hipped red roof (tucked cleanly inside chamfered SW corner)
  b.hippedRoofUV(-18.5, -1.0, -24.6, 21.0, H, H + 4.4, C.roofRed, 0.18);
  // South/East L-wing hipped red roof
  b.hippedRoofUV(-15.5, 20.2, 6.2, 22.6, H, H + 4.4, C.roofRed, 0.18);
  // Cream flat-roofed mechanical / stair corner towers (clearly seen on Aerial Photo 9!)
  b.penthouseUV(-17.8, -5.8, yRoof, H + 1.3, -34.5, -25.0, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
  b.penthouseUV(19.5, 25.2, yRoof, H + 1.3, 7.6, 21.6, C.cream, C.creamBright, C.mullionDark, C.roofFlat);
  b.penthouseUV(-15.5, -6.5, yRoof, H + 1.5, 10.5, 19.5, C.cream, C.creamBright, C.mullionDark, C.roofFlat);

  return b.finish(cx, yBase, cz);
}

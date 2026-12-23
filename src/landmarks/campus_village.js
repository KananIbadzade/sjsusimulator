// landmarks/campus_village.js: SJSU Campus Village residential complex — photo-accurate rebuild of all four dorms:
//   - campusVillage2 (OSM w594034896): Campus Village 2 — 10-story 2016 SCB/Sundt residence hall (main roof 35.3 m,
//     parapet 36.15 m, central terracotta penthouse 39.75/40.65 m, SE stair bulkhead 37.45/37.85 m world Y) with SW
//     full-height glass corner study lounge tower + Spartan-blue sculptural lounge frames + golden-yellow cantilevered
//     canopy, open cream Floor 1 colonnade over low sloping red-brick base, cool grey Floor 2 podium band, cream precast
//     Floors 3–10 with vertical grey-panel window bays in 3-3-2 tiers, solid terracotta-rust NW wing, and east inner
//     courtyard blue-glass stairwell/lounge shaft.
//     Seen: SW corner, west facade, south colonnade, terracotta NW wing & golden soffits (OCMI portfolio photos
//     hero-image.jpg, gallery.jpg, thumbnail-1.jpg); all roofs, central penthouse, SE bulkhead, terracotta NW wing &
//     east inner courtyard glass tower (local data-images/main-campus/CV2/campus-village-2.jpg overhead).
//     Measured: main roof 35.3 m, parapet 36.15 m, central penthouse U=[179.4,192.6] V=[127.8,145.6] at 39.75/40.65 m,
//     SE bulkhead U=[191.5,197.5] V=[159.0,163.2] at 37.45/37.85 m, sloping grade 2.52 m (south) to 0.63 m (north)
//     (cached USGS 2020 LiDAR & terrain heightAt).
//     Inferred: north facade (V=98.9) and east north-wing lower colonnade windows mirror the west/south precast + grey
//     podium language; east inner courtyard south-wing bays mirror the south facade.
//   - campusVillageC (OSM w25774740): Campus Village C / The Suites — 7-story Phase 1 Niles Bolton L-wing (h = 26.7 m)
//     with 2-story deep red brick base & arched 2nd-floor windows, dusty terracotta-rose mid GFRC + cream corner towers,
//     full-height blue-grey glass stairwells, cream attic cornice, terracotta-red hipped metal roofs & perimeter hedges.
//   - campusVillageB (OSM w25774742): Campus Village B — U-shaped 15-story tower (roof 48.3 m above the pad) round a
//     one-story link, lift cores, two 9-story wings on S 10th St with hipped roofs, 7-story end blocks, clock gable,
//     red hip, cupola and spikes, plaza entrance with balconies.
//     Seen: west front, chamfers and entrance (three ground photos); south, west and court faces and the roofs (campus map
//     overhead); 10th Street side, ramp court and the San Salvador corner (Mapillary 360 street images).
//     Measured: every roof level and mass outline (2020 LiDAR), window rows (photo cameras).
//     Inferred: north faces mirror the south ones; upper wing windows on 10th St behind trees; outer face of the north
//     end block; spire tip (photos, LiDAR caught it lower).
//   - campusVillageA (OSM w25774741): Campus Village A — L-shaped eight-story dorm: hipped red roof with a small hip over
//     each bay, pink bays with balconies, cream corner towers, brick base, two lower flat-roofed ends, one-story brick
//     block at the south-west corner, street terrace with steps and a ramp.
//     Seen: south-west corner with the west and south walls (ground photo); San Salvador Street side from the east with the
//     porch, steps and ramp rails (Mapillary, driving west, December 2019); roofs, west and south walls (campus map overhead).
//     Measured: eave line, roof slope, roof boxes, flat roofs and terrace level (2020 LiDAR), floor rows and belts (photo).
//     Inferred: the court, north and east walls (windows mirror the west side); ramp slope; the ramp and terrace are narrower
//     than the real ones, because the sidewalk of the game starts earlier.
//
// Each builder accepts { THREE, building, heightAt, palette, paint, mergeGeometries, material } and returns ONE
// merged non-indexed THREE.Mesh (1 draw call, <= 20,000 triangles, 0 NaNs), standing on building.base with walls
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
    hippedRoofUV, ringWalls, ringCap, parapetCoping, penthouseUV, finish, bucket, pushFaceTri,
  };
}

// Shared Phase 1 Niles Bolton GFRC facade decorator used across CVC, CVA, and CVB wings:
// 2-story deep red brick base with cream belt courses & arched 2nd-floor windows, dusty terracotta-rose
// mid-story GFRC panels alternating with warm cream-beige corner towers, full-height blue-grey glazed
// stairwell shafts, warm cream limestone top attic band & strong projecting cornice overhang.
function decoratePhase1Edge(b, e, ei, opts) {
  const {
    H, yBrickTop, yAtticBot, upperFloors, isCornerTower,
    addStairwell = false, addHedge = false,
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

      // Classic narrow vertical GFRC-framed residential window
      b.wallQuad(e, ws0 - 0.06, ws1 + 0.06, wy0 - 0.07, wy0 + 0.03, 0.06, C.cream);
      b.wallQuad(e, ws0, ws1, wy0, wy1, 0.068, C.glass, glow);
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
// 1. CAMPUS VILLAGE 2 (OSM w594034896) — 10 stories, 28 vertices
//    Refined from OCMI exterior photos, CV2 overhead map, and 2020 USGS LiDAR.
// ============================================================================
export function campusVillage2({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const { cx, cz, pts, edges } = prepareFootprint(building);
  const yBase = building.base || 1.41;
  const b = createMeshBuilder(THREE, paint, mergeGeometries, material);

  // Exact SJSU Campus Village campus-grid frame (+U = ENE, +V = SSE, world metres)
  const CA = 0.8585, SA = 0.5128;
  const ROT_UV = Math.atan2(SA, CA);
  const toUV = (x, z) => [CA * x - SA * z, SA * x + CA * z];
  const fromUV = (u, v) => [CA * u + SA * v, -SA * u + CA * v];
  const Y = yWorld => yWorld - yBase;

  function boxUV(u0, u1, y0w, y1w, v0, v1, hex, glow = 0, skipBottom = false) {
    const w = u1 - u0, h = y1w - y0w, d = v1 - v0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const [wx, wz] = fromUV((u0 + u1) * 0.5, (v0 + v1) * 0.5);
    b.box(wx - cx, Y((y0w + y1w) * 0.5), wz - cz, w, h, d, ROT_UV, hex, glow, skipBottom);
  }

  function cylUV(u, v, y0w, y1w, rTop, rBot, segs, hex, glow = 0) {
    if (y1w - y0w <= 0.01) return;
    const [wx, wz] = fromUV(u, v);
    const lx = wx - cx, lz = wz - cz, y0 = Y(y0w), y1 = Y(y1w);
    const arr = b.bucket(hex, glow);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b0 = [lx + c0 * rBot, y0, lz + s0 * rBot];
      const b1 = [lx + c1 * rBot, y0, lz + s1 * rBot];
      const t0 = [lx + c0 * rTop, y1, lz + s0 * rTop];
      const t1 = [lx + c1 * rTop, y1, lz + s1 * rTop];
      const mnX = (c0 + c1) * 0.5, mnZ = (s0 + s1) * 0.5;
      b.pushFaceTri(arr, b0, b1, t1, mnX, 0, mnZ);
      b.pushFaceTri(arr, b0, t1, t0, mnX, 0, mnZ);
    }
  }

  const C = {
    precast: '#e5dfd3',       // warm cream-white architectural precast (OCMI photos)
    precastShade: '#d2cbc0',  // horizontal panel seams & soffit shadow
    stairGrey: '#d7d3ca',     // pale cool-grey NW bevel & smooth east end panels
    podiumGrey: '#989fa5',    // cool medium-grey Floor 2 precast podium band (OCMI photos)
    bayGrey: '#a3a9ae',       // vertical recessed grey-panel window strips on Floors 3–10
    brick: '#944a3b',         // warm red-brown brick low retaining/planter base wall
    terra: '#9c4c3b',         // solid terracotta-rust NW wing, central penthouse & SE bulkhead
    terraShade: '#843e30',    // terracotta trim & reveal shadow
    spartanBlue: '#1259a8',   // Spartan-blue sculptural lounge frame on SW glass tower
    loungeGlass: '#4f7d96',   // sky-reflective blue-grey curtain wall glass (SW & east shafts)
    mullionLight: '#bac2c8',  // crisp silver-grey curtain-wall mullions
    goldSoffit: '#c9911c',    // warm golden-yellow soffit atop SW glass tower & NW corner
    resGlass: '#293a47',      // narrow vertical dark residential windows
    lobbyGlass: '#243746',    // deeply recessed Floor 1 lobby storefront glazing
    mullionDark: '#323942',   // dark frames, door mullions & penthouse louvers
    roofDark: '#7b756d',      // warm medium-dark grey/taupe flat roof membrane (CV2 overhead)
    coping: '#d7d2c8',        // light grey-cream parapet coping
  };

  // Measured world-Y levels (2020 USGS LiDAR + OCMI ground photos)
  const Y_FOOT_W = -0.20;     // 0.83 m below lowest north ground (0.63 m) so no wall ever floats
  const Y_FL2_BOT = 6.70;     // top of tall Floor 1 open colonnade & lobby
  const Y_FL2_TOP = 10.10;    // top of Floor 2 cool-grey podium band
  const UPPER_FLOORS = 8;     // Floors 3..10
  const FLOOR_H = 3.15;       // 8 * 3.15 = 25.20 -> roof deck 35.30 m
  const Y_ROOF = 35.30;       // LiDAR main roof deck (35.12–35.4 m)
  const Y_PARAPET = 36.15;    // LiDAR main parapet top (36.0–36.4 m)

  // Sample terrain height safely at an edge point (offset slightly outward onto the real grade)
  const groundAt = (e, s) => {
    if (!heightAt) return yBase;
    const wx = cx + e.ax + e.tx * s + e.nx * 0.8;
    const wz = cz + e.az + e.tz * s + e.nz * 0.8;
    const g = heightAt(wx, wz);
    return Number.isFinite(g) ? g : yBase;
  };

  // Annotate every edge with exact world (U, V) midpoint & normal
  const wEdges = edges.map((e, ei) => {
    const [aU, aV] = toUV(e.ax + cx, e.az + cz);
    const [bU, bV] = toUV(e.bx + cx, e.bz + cz);
    const [nU, nV] = toUV(e.nx, e.nz);
    const mU = (aU + bU) * 0.5, mV = (aV + bV) * 0.5;
    // NW terracotta wing: e#14 (west court east wall), e#15 (west court south wall), e#16 (narrow west end).
    // Excludes north main wall e#23 (nV < -0.7), west court south return e#11/e#13 (nV < -0.7), and NW stair bevel e#17..22.
    const isTerraNW = (mV < 127.0 && mU < 185.6 && nV > -0.7 && !(mV < 107.0 && mU < 172.5));
    const isNWBevel = mV <= 107.2 && mU <= 172.5 && mV >= 98.5 && nV > -0.7;
    return { ...e, ei, aU, aV, bU, bV, mU, mV, nU, nV, isTerraNW, isNWBevel };
  });

  // 1. Primary footprint shell (sunk to Y_FOOT_W = -0.20 m world Y), dark taupe roof & parapet coping.
  // Skip the solid outer shell across the SW corner glass lounge tower (e#8 and west end of e#7) so its recessed
  // Floor 1–2 glazed corner lobby and round corner column are unobstructed.
  for (const e of wEdges) {
    const wallCol = e.isTerraNW ? C.terra : e.isNWBevel ? C.stairGrey : C.precast;
    const isSWWest = e.nU < -0.7 && e.mV > 165.0;
    const isSWSouth = e.nV > 0.7 && e.mV > 170.0 && e.len > 20.0;
    if (isSWWest) {
      // Enclosed cleanly by the SW glass lounge tower block below
    } else if (isSWSouth) {
      b.wallQuad(e, 0, 20.65, Y(Y_FOOT_W), Y(Y_PARAPET), 0, wallCol);
    } else {
      b.wallQuad(e, 0, e.len, Y(Y_FOOT_W), Y(Y_PARAPET), 0, wallCol);
    }
    // Inner parapet wall drop down to roof deck so parapet has realistic thickness from above
    const arr = b.bucket(C.coping);
    const q = (s, yw) => [e.ax + e.tx * s - e.nx * 0.30, Y(yw), e.az + e.tz * s - e.nz * 0.30];
    b.pushFaceTri(arr, q(0, Y_ROOF), q(e.len, Y_ROOF), q(e.len, Y_PARAPET), -e.nx, 0, -e.nz);
    b.pushFaceTri(arr, q(0, Y_ROOF), q(e.len, Y_PARAPET), q(0, Y_PARAPET), -e.nx, 0, -e.nz);
  }
  b.ringCap(pts, Y(Y_ROOF), C.roofDark);
  b.parapetCoping(edges, Y(Y_PARAPET - 0.14), Y(Y_PARAPET + 0.06), 0.32, 0.08, C.coping, 0.6);

  // 2. ICONIC SW CORNER GLASS LOUNGE TOWER (OCMI photos + CV2 overhead)
  // World U in [170.00, 179.35], V in [165.20, 174.05]
  {
    const u0 = 170.00, u1 = 179.35, v0 = 165.20, v1 = 174.05;
    // Recessed Floor 1–2 glazed corner lobby + slender round corner column + low concrete base curb (OCMI thumb!)
    boxUV(u0 + 0.55, u1 + 0.05, Y_FOOT_W, Y_FL2_TOP - 0.15, v0 - 0.05, v1 - 0.55, C.lobbyGlass, 0.52, true);
    // Floor 1–2 glass lobby mullions (silver-grey framing wrapping both West & South corner lobby walls)
    for (const fu of [u0 + 0.62, u0 + 2.7, u0 + 5.0, u0 + 7.2, u1 - 0.10]) {
      boxUV(fu - 0.06, fu + 0.06, Y_FOOT_W, Y_FL2_TOP - 0.15, v1 - 0.62, v1 - 0.48, C.mullionLight, 0, true);
    }
    for (const fv of [v0 + 0.10, v0 + 2.4, v0 + 4.8, v0 + 6.9, v1 - 0.62]) {
      boxUV(u0 + 0.48, u0 + 0.62, Y_FOOT_W, Y_FL2_TOP - 0.15, fv - 0.06, fv + 0.06, C.mullionLight, 0, true);
    }
    // Horizontal Floor 1/2 lobby spandrel beam + low light-concrete base curb
    boxUV(u0 + 0.48, u1 + 0.05, Y_FL2_BOT - 0.16, Y_FL2_BOT + 0.16, v0 - 0.05, v1 - 0.48, C.mullionLight);
    boxUV(u0 + 0.44, u1 + 0.05, Y_FOOT_W, 3.15, v0 - 0.05, v1 - 0.44, C.precastShade, 0, true);
    // Round corner column & north/east recessed piers supporting the cantilevered Floor 3–10 glass tower
    cylUV(u0 + 0.72, v1 - 0.72, Y_FOOT_W, Y_FL2_TOP - 0.10, 0.34, 0.36, 10, '#c0c4c8');
    // Cantilevered Floor 3 underside soffit slab
    boxUV(u0 - 0.06, u1 + 0.06, Y_FL2_TOP - 0.30, Y_FL2_TOP + 0.10, v0 - 0.06, v1 + 0.06, C.precast);

    // Floors 3–10 full-height sky-reflective blue-grey curtain wall
    const yGlassTop = Y_ROOF + 0.45;
    boxUV(u0, u1, Y_FL2_TOP + 0.10, yGlassTop, v0, v1, C.loungeGlass, 0.48);

    // Crisp light-silver aluminum curtain-wall mullions (4 bays on each exposed face + floor spandrels)
    for (let k = 0; k <= 4; k++) {
      const fu = u0 + (u1 - u0) * (k / 4);
      const fv = v0 + (v1 - v0) * (k / 4);
      boxUV(fu - 0.065, fu + 0.065, Y_FL2_TOP + 0.06, yGlassTop, v1 - 0.06, v1 + 0.09, C.mullionLight, 0, true);
      boxUV(u0 - 0.09, u0 + 0.06, Y_FL2_TOP + 0.06, yGlassTop, fv - 0.065, fv + 0.065, C.mullionLight, 0, true);
    }
    for (let fl = 0; fl <= UPPER_FLOORS; fl++) {
      const fy = Y_FL2_TOP + 0.10 + fl * FLOOR_H;
      if (fy > yGlassTop) continue;
      boxUV(u0 - 0.08, u1 + 0.04, fy - 0.11, fy + 0.11, v0, v1 + 0.08, C.mullionLight);
      // Mid-story thin horizontal transom rail
      if (fl < UPPER_FLOORS) {
        const tm = fy + FLOOR_H * 0.52;
        boxUV(u0 - 0.05, u1 + 0.02, tm - 0.04, tm + 0.04, v0, v1 + 0.05, C.mullionLight);
      }
    }

    // Iconic Spartan-Blue sculptural frame wrapping the stacked 3-story study lounges on the West face (OCMI thumb!)
    const vBlueSpine = v1 - 2.35; // bold vertical blue spine ~2.35 m north of the SW corner on the West face
    boxUV(u0 - 0.34, u0 + 0.04, Y_FL2_TOP + 0.05, yGlassTop, vBlueSpine - 0.16, vBlueSpine + 0.16, C.spartanBlue);
    // Projecting horizontal Spartan-blue accent ledges at Floors 3, 6, and 9 wrapping back north across the West glass
    for (const fy of [Y_FL2_TOP + 0.12, Y_FL2_TOP + 3 * FLOOR_H + 0.12, Y_FL2_TOP + 6 * FLOOR_H + 0.12]) {
      boxUV(u0 - 0.36, u0 + 0.04, fy - 0.16, fy + 0.16, v0 + 0.05, vBlueSpine + 0.16, C.spartanBlue);
    }
    // Matching thin vertical blue accent strip at the north join of the West glass tower
    boxUV(u0 - 0.18, u0 + 0.04, Y_FL2_TOP + 0.05, yGlassTop, v0 - 0.02, v0 + 0.18, C.spartanBlue);

    // Iconic cantilevered roof eyebrow canopy with warm golden-yellow soffit & crisp white fascia (OCMI thumb!)
    boxUV(u0 - 1.15, u1 + 0.25, yGlassTop, yGlassTop + 0.26, v0 - 0.20, v1 + 1.15, C.goldSoffit);
    boxUV(u0 - 1.20, u1 + 0.30, yGlassTop + 0.26, yGlassTop + 0.62, v0 - 0.25, v1 + 1.20, C.precast);
    boxUV(u0 - 1.05, u1 + 0.15, yGlassTop + 0.60, yGlassTop + 0.68, v0 - 0.10, v1 + 1.05, C.roofDark, 0, true);
    // Slim top guardrail along the cantilevered canopy edge
    boxUV(u0 - 1.18, u1 + 0.28, yGlassTop + 0.62, yGlassTop + 0.96, v1 + 1.08, v1 + 1.18, C.precastShade);
    boxUV(u0 - 1.18, u0 - 1.08, yGlassTop + 0.62, yGlassTop + 0.96, v0 - 0.22, v1 + 1.18, C.precastShade);
  }

  // 3. CENTRAL ELEVATED TERRACOTTA PENTHOUSE (LiDAR U=[179.4, 192.6], V=[127.8, 145.6], roof 39.75 / parapet 40.65 m)
  {
    const pu0 = 179.4, pu1 = 192.6, pv0 = 127.8, pv1 = 145.6;
    const yDeck = 39.75, yTop = 40.65;
    boxUV(pu0, pu1, Y_ROOF - 0.10, yTop, pv0, pv1, C.terra, 0, true);
    // Dark taupe penthouse roof recessed inside coping
    boxUV(pu0 + 0.26, pu1 - 0.26, yDeck, yTop + 0.02, pv0 + 0.26, pv1 - 0.26, C.roofDark, 0, true);
    // Light parapet coping rim around the central penthouse (4 clean edges, no z-fight)
    boxUV(pu0 - 0.08, pu1 + 0.08, yTop - 0.14, yTop + 0.08, pv0 - 0.08, pv0 + 0.28, C.coping);
    boxUV(pu0 - 0.08, pu1 + 0.08, yTop - 0.14, yTop + 0.08, pv1 - 0.28, pv1 + 0.08, C.coping);
    boxUV(pu0 - 0.08, pu0 + 0.28, yTop - 0.14, yTop + 0.08, pv0 + 0.28, pv1 - 0.28, C.coping);
    boxUV(pu1 - 0.28, pu1 + 0.08, yTop - 0.14, yTop + 0.08, pv0 + 0.28, pv1 - 0.28, C.coping);
    // Subtle dark mechanical louver grilles on the east & north penthouse faces
    boxUV(pu1 - 0.02, pu1 + 0.06, Y_ROOF + 1.3, yDeck - 0.9, pv0 + 3.2, pv1 - 3.2, C.mullionDark, 0, true);
    boxUV(pu0 + 2.8, pu1 - 2.8, Y_ROOF + 1.3, yDeck - 0.9, pv0 - 0.06, pv0 + 0.02, C.mullionDark, 0, true);
  }

  // 4. SE WING SMALL TERRACOTTA STAIR/MECH BULKHEAD (LiDAR U=[191.5, 197.5], V=[159.0, 163.2], 37.45/37.85 m + CV2 overhead)
  {
    const bu0 = 191.5, bu1 = 197.5, bv0 = 159.0, bv1 = 163.2;
    const yDeck = 37.45, yTop = 37.85;
    boxUV(bu0, bu1, Y_ROOF - 0.10, yTop, bv0, bv1, C.terra, 0, true);
    boxUV(bu0 + 0.20, bu1 - 0.20, yDeck, yTop + 0.02, bv0 + 0.20, bv1 - 0.20, C.roofDark, 0, true);
    boxUV(bu0 - 0.06, bu1 + 0.06, yTop - 0.12, yTop + 0.06, bv0 - 0.06, bv0 + 0.22, C.coping);
    boxUV(bu0 - 0.06, bu1 + 0.06, yTop - 0.12, yTop + 0.06, bv1 - 0.22, bv1 + 0.06, C.coping);
    boxUV(bu0 - 0.06, bu0 + 0.22, yTop - 0.12, yTop + 0.06, bv0 + 0.22, bv1 - 0.22, C.coping);
    boxUV(bu1 - 0.22, bu1 + 0.06, yTop - 0.12, yTop + 0.06, bv0 + 0.22, bv1 - 0.22, C.coping);
    // Small roof access door on the south-west bulkhead wall (visible in CV2 overhead!)
    boxUV(bu0 - 0.05, bu0 + 0.02, Y_ROOF + 0.2, Y_ROOF + 2.1, bv0 + 1.2, bv0 + 2.4, C.precast, 0, true);
    // Low terracotta parapet accent wrapping the SE east edge (e#4, seen in CV2 overhead)
    boxUV(200.6, 201.76, Y_ROOF, Y_PARAPET + 0.55, 159.0, 162.8, C.terra, 0, true);
    boxUV(200.55, 201.82, Y_PARAPET + 0.45, Y_PARAPET + 0.62, 158.95, 162.85, C.coping);
  }

  // 5. NW TERRACOTTA CORNER GOLDEN-YELLOW ROOF OVERHANG SOFFIT (seen at top-left of OCMI hero photo!)
  boxUV(168.68, 170.60, Y_PARAPET - 0.32, Y_PARAPET - 0.10, 106.65, 107.45, C.goldSoffit);
  boxUV(168.65, 170.65, Y_PARAPET - 0.10, Y_PARAPET + 0.12, 106.62, 107.48, C.terra);

  // 6. EAST INNER COURTYARD FULL-HEIGHT BLUE-GLASS STAIR/LOUNGE SHAFT (seen in CV2 overhead!)
  // Sits at the recessed inner east notch U=[185.1, 191.2], V=[144.8, 147.1] right beneath the central penthouse
  {
    const gu0 = 185.10, gu1 = 191.20, gv0 = 144.80, gv1 = 147.05;
    boxUV(gu0, gu1, Y_FL2_BOT, Y_PARAPET + 0.45, gv0, gv1, C.loungeGlass, 0.46, true);
    // Horizontal & vertical light-silver curtain-wall mullions
    for (let fl = 0; fl <= UPPER_FLOORS + 1; fl++) {
      const fy = Y_FL2_BOT + fl * FLOOR_H;
      if (fy <= Y_PARAPET + 0.35) {
        boxUV(gu0 - 0.06, gu1 + 0.06, fy - 0.09, fy + 0.09, gv0 - 0.06, gv1 + 0.06, C.mullionLight);
      }
    }
    for (const fu of [gu0 + 0.05, gu0 + 2.05, gu0 + 4.05, gu1 - 0.05]) {
      boxUV(fu - 0.06, fu + 0.06, Y_FL2_BOT, Y_PARAPET + 0.45, gv1 - 0.06, gv1 + 0.08, C.mullionLight, 0, true);
    }
    // Terracotta-rust roof cap & west framing return tying into the central penthouse
    boxUV(gu0 - 0.08, gu1 + 0.08, Y_PARAPET + 0.45, Y_PARAPET + 0.78, gv0 - 0.08, gv1 + 0.08, C.terra);
    boxUV(gu0 - 0.12, gu1 + 0.12, Y_PARAPET + 0.74, Y_PARAPET + 0.88, gv0 - 0.12, gv1 + 0.12, C.coping);
  }

  // Helper: draw the cream precast + Floor 1 colonnade + sloping low brick base + Floor 2 grey band + 3-3-2 vertical
  // grey-panel window bays seen on West & South facades (OCMI photos + CV2 overhead).
  function decoratePrecastEdge(e, sStart, sEnd, opts = {}) {
    const {
      nBays,
      colonnadeDepth = 0.48,
      colonnadeCols = 5,
      brickHeight = 1.05,
      skipColonnade = false,
      seed = 210,
    } = opts;
    const span = sEnd - sStart;
    if (span < 2.2) return;

    // A. Floor 1: open cream colonnade piers + recessed dark glass lobby + low sloping red-brick base wall
    if (!skipColonnade) {
      const nSegs = Math.max(2, colonnadeCols);
      for (let k = 0; k < nSegs; k++) {
        const a = sStart + span * (k / nSegs);
        const c = sStart + span * ((k + 1) / nSegs);
        const gMid = groundAt(e, (a + c) * 0.5);
        const yBrickTop = Math.min(Y_FL2_BOT - 2.35, Math.max(gMid + brickHeight, yBase + 0.15));
        // Low warm red-brown brick base/planter wall following local terrain grade
        b.edgeBox(e, a + 0.34, c - 0.34, Y(Y_FOOT_W), Y(yBrickTop), -0.02, 0.22, C.brick, 0, true);
        b.edgeBox(e, a + 0.32, c - 0.32, Y(yBrickTop), Y(yBrickTop + 0.10), -0.02, 0.26, C.precastShade, 0, true);
        // Deeply recessed Floor 1 lobby storefront glazing above the low brick wall
        b.wallQuad(e, a + 0.38, c - 0.38, Y(yBrickTop + 0.10), Y(Y_FL2_BOT - 0.45), 0.04, C.lobbyGlass, 0.56);
        // Slim vertical mullion dividing each lobby glass bay
        const m = (a + c) * 0.5;
        b.wallQuad(e, m - 0.04, m + 0.04, Y(yBrickTop + 0.10), Y(Y_FL2_BOT - 0.45), 0.055, C.mullionDark);
      }
      // Tall cream-white colonnade piers standing proud from below grade up to Floor 2 slab
      for (let k = 0; k <= nSegs; k++) {
        const sc = sStart + span * (k / nSegs);
        b.edgeBox(e, sc - 0.38, sc + 0.38, Y(Y_FOOT_W), Y(Y_FL2_BOT), -0.04, colonnadeDepth, C.precast, 0, true);
      }
      // Cream Floor 2 colonnade lintel beam
      b.edgeBox(e, sStart - 0.38, sEnd + 0.38, Y(Y_FL2_BOT - 0.48), Y(Y_FL2_BOT + 0.18), -0.04, colonnadeDepth, C.precast);
    }

    // B. Floor 2: cool medium-grey precast band between cream piers (OCMI photos!)
    b.wallQuad(e, sStart - 0.20, sEnd + 0.20, Y(Y_FL2_BOT + 0.18), Y(Y_FL2_TOP - 0.16), 0.032, C.podiumGrey);
    // Crisp horizontal cream floor-tier ribbons at Floors 2/3, 5/6, and 8/9
    for (const yBelt of [Y_FL2_TOP, Y_FL2_TOP + 3 * FLOOR_H, Y_FL2_TOP + 6 * FLOOR_H]) {
      b.edgeBox(e, sStart - 0.25, sEnd + 0.25, Y(yBelt - 0.18), Y(yBelt + 0.18), 0.0, 0.11, C.precast);
    }

    // C. Vertical window bays: narrow windows on Floor 2 + 3-3-2 vertical recessed grey-panel window strips on Floors 3–10
    const bays = nBays || Math.max(2, Math.round(span / 3.05));
    const bayW = span / bays;
    for (let bi = 0; bi < bays; bi++) {
      const mid = sStart + (bi + 0.5) * bayW;
      const winW = Math.min(1.06, bayW * 0.38);
      const stripW = Math.min(1.48, bayW * 0.52);
      const ws0 = mid - winW * 0.5, ws1 = mid + winW * 0.5;
      const ss0 = mid - stripW * 0.5, ss1 = mid + stripW * 0.5;

      // Floor 2 narrow window set inside the grey podium panel
      const g2 = roomHash(seed + e.ei * 11, 1, bi) > 0.55 ? 0.44 : 0.0;
      b.wallQuad(e, ws0, ws1, Y(Y_FL2_BOT + 0.72), Y(Y_FL2_TOP - 0.52), 0.062, C.resGlass, g2);

      // Floors 3–10: vertical recessed grey-panel strip grouped into 3-story, 3-story, and 2-story tiers (OCMI photos!)
      const tiers = [
        [0, 3], // Floors 3, 4, 5
        [3, 6], // Floors 6, 7, 8
        [6, 8], // Floors 9, 10
      ];
      for (const [f0, f1] of tiers) {
        const ty0 = Y_FL2_TOP + f0 * FLOOR_H + 0.18;
        const ty1 = Y_FL2_TOP + f1 * FLOOR_H - 0.18;
        // Alternating vertical grey precast channel strip (matches OCMI gallery & CV2 overhead!)
        if ((bi + f0) % 2 === 0 || bays <= 3) {
          b.wallQuad(e, ss0, ss1, Y(ty0), Y(ty1), 0.036, C.bayGrey);
        }
        for (let fl = f0; fl < f1; fl++) {
          const fy0 = Y_FL2_TOP + fl * FLOOR_H;
          const wy0 = fy0 + FLOOR_H * 0.24;
          const wy1 = fy0 + FLOOR_H * 0.84;
          const hv = roomHash(seed + e.ei * 17, fl + 2, bi);
          const glow = hv > 0.66 ? 0.50 : hv > 0.40 ? 0.30 : 0.0;
          b.wallQuad(e, ws0, ws1, Y(wy0), Y(wy1), 0.068, C.resGlass, glow);
        }
      }
    }
  }

  // Helper: draw the solid terracotta-rust NW wing facade (OCMI hero/gallery + CV2 overhead)
  function decorateTerracottaEdge(e, nBays, hasGroundSign = false, seed = 260) {
    const mStart = e.startConvex ? 0.75 : 1.05;
    const mEnd = e.endConvex ? 0.75 : 1.05;
    const span = e.len - mStart - mEnd;
    if (span < 1.8) return;
    const bayW = span / nBays;

    // Subtle ground plinth & dark base reveal sunk cleanly below grade
    const gMid = groundAt(e, e.len * 0.5);
    b.wallQuad(e, 0.02, e.len - 0.02, Y(Y_FOOT_W), Y(Math.max(gMid + 0.45, yBase - 0.2)), 0.025, C.terraShade);

    if (hasGroundSign) {
      // Subtle crisp off-white "Campus Village 2" signage bar near lower south corner of e#16 (OCMI hero photo)
      b.wallQuad(e, 0.75, 2.35, Y(gMid + 2.45), Y(gMid + 2.72), 0.05, C.precast);
    } else {
      // Ground-floor recessed dark windows on inner courtyard terracotta walls (e#14, e#15)
      for (let bi = 0; bi < nBays; bi++) {
        const mid = mStart + (bi + 0.5) * bayW;
        const winW = Math.min(1.10, bayW * 0.44);
        b.wallQuad(e, mid - winW * 0.5, mid + winW * 0.5, Y(gMid + 1.15), Y(Y_FL2_BOT - 0.90), 0.062, C.lobbyGlass, 0.46);
      }
    }

    // Floors 2..10 crisp rectangular windows in terracotta-rust walls (9 rows, matching OCMI hero!)
    for (let bi = 0; bi < nBays; bi++) {
      const mid = mStart + (bi + 0.5) * bayW;
      const winW = Math.min(1.06, bayW * 0.42);
      const ws0 = mid - winW * 0.5, ws1 = mid + winW * 0.5;
      // Floor 2 window
      const g2 = roomHash(seed + e.ei * 13, 1, bi) > 0.55 ? 0.42 : 0.0;
      b.wallQuad(e, ws0, ws1, Y(Y_FL2_BOT + 0.75), Y(Y_FL2_TOP - 0.55), 0.062, C.resGlass, g2);
      // Floors 3..10 windows
      for (let fl = 0; fl < UPPER_FLOORS; fl++) {
        const fy0 = Y_FL2_TOP + fl * FLOOR_H;
        const hv = roomHash(seed + e.ei * 19, fl + 2, bi);
        const glow = hv > 0.65 ? 0.48 : hv > 0.38 ? 0.28 : 0.0;
        b.wallQuad(e, ws0, ws1, Y(fy0 + FLOOR_H * 0.25), Y(fy0 + FLOOR_H * 0.80), 0.062, C.resGlass, glow);
      }
    }
  }

  // 7. Apply real per-orientation facade decoration across all 28 footprint edges
  for (const e of wEdges) {
    if (e.len < 4.5) continue;

    // A. Solid terracotta-rust NW wing (e#14 west court east wall, e#15 west court south wall, e#16 narrow west end)
    if (e.isTerraNW) {
      if (e.len > 15.0) {
        decorateTerracottaEdge(e, 6, false, 261);       // e#15: 6 columns (CV2 overhead)
      } else if (e.len > 10.0) {
        decorateTerracottaEdge(e, 4, false, 262);       // e#14: 4 columns (CV2 overhead)
      } else {
        decorateTerracottaEdge(e, 2, true, 263);        // e#16: 2 columns + lower sign bar (OCMI hero)
      }
      continue;
    }

    // B. NW bevel light-grey stair corner (e#20) — plain smooth stair shaft, no fake windows
    if (e.isNWBevel) continue;

    // C. South Main Facade (e#7: U=200.0 -> 170.1, len 29.86 m)
    if (e.nV > 0.7 && e.mV > 170) {
      // s = 0..18.2 is the colonnade & 6 upper bays; s = 18.2..20.6 is the smooth pier beside the SW glass tower;
      // s = 20.6..29.86 is the SW glass corner tower itself.
      decoratePrecastEdge(e, 0.75, 18.2, {
        nBays: 6, colonnadeDepth: 0.62, colonnadeCols: 4, brickHeight: 0.85, seed: 211,
      });
      // Smooth corner pier between colonnade and SW glass tower (OCMI thumb right edge!)
      b.wallQuad(e, 18.2, 20.6, Y(Y_FL2_BOT + 0.18), Y(Y_FL2_TOP - 0.16), 0.032, C.podiumGrey);
      continue;
    }

    // D. SW glass tower west edge (e#8) — already modeled by the SW glass tower block
    if (e.nU < -0.7 && e.mV > 165) continue;

    // E. West Long Facade facing SRAC pool & lawn (e#10: len 39.15 m — OCMI hero & gallery!)
    if (e.nU < -0.7 && e.mV > 125 && e.mV < 166) {
      decoratePrecastEdge(e, 0.85, e.len - 0.85, {
        nBays: 12, colonnadeDepth: 0.56, colonnadeCols: 8, brickHeight: 1.05, seed: 212,
      });
      continue;
    }

    // F. East North-Wing Main Facade facing sloping road & CVC (e#26: len 39.05 m)
    if (e.nU > 0.7 && e.mV < 147 && e.len > 20) {
      // Leave smooth light-grey precast end panel at the south 3.4 m adjacent to the east court glass shaft
      decoratePrecastEdge(e, 0.85, e.len - 3.6, {
        nBays: 11, colonnadeDepth: 0.44, colonnadeCols: 7, brickHeight: 1.00, seed: 213,
      });
      b.wallQuad(e, e.len - 3.6, e.len, Y(Y_FL2_BOT), Y(Y_PARAPET), 0.03, C.stairGrey);
      continue;
    }

    // G. East Inner Court North Wall (e#27: len 11.3 m — light grey end panel east of the glass shaft)
    if (e.nV > 0.7 && e.mV > 144 && e.mV < 149) {
      b.wallQuad(e, 0.0, e.len - 2.6, Y(Y_FL2_BOT), Y(Y_PARAPET), 0.03, C.stairGrey);
      // Recessed lobby glass at ground level under the smooth panel
      const gMid = groundAt(e, e.len * 0.4);
      b.wallQuad(e, 0.5, e.len - 2.8, Y(gMid + 0.9), Y(Y_FL2_BOT - 0.45), 0.05, C.lobbyGlass, 0.52);
      continue;
    }

    // H. East Inner Court West Wall (e#2: len 13.6 m — north 3.2 m terracotta return beside glass shaft + 3 bays)
    if (e.nU > 0.7 && e.mV > 145 && e.mV < 160 && e.mU < 188) {
      b.wallQuad(e, 0.0, 3.2, Y(Y_FOOT_W), Y(Y_PARAPET), 0.04, C.terra);
      decoratePrecastEdge(e, 3.4, e.len - 0.8, {
        nBays: 3, colonnadeDepth: 0.36, colonnadeCols: 2, brickHeight: 0.95, seed: 214,
      });
      continue;
    }

    // I. East Inner Court South Wall (e#3: len 16.6 m)
    if (e.nV < -0.7 && e.mV > 157 && e.mV < 161) {
      decoratePrecastEdge(e, 0.95, e.len - 0.85, {
        nBays: 5, colonnadeDepth: 0.40, colonnadeCols: 3, brickHeight: 0.95, seed: 215,
      });
      continue;
    }

    // J. SE East Face (e#4: len 9.0 m) & SE Corner Step (e#6: len 6.05 m)
    if (e.nU > 0.7 && e.mV > 158 && e.mV < 168.5) {
      decoratePrecastEdge(e, 0.75, e.len - 0.75, {
        nBays: 3, colonnadeDepth: 0.42, colonnadeCols: 2, brickHeight: 0.90, seed: 216,
      });
      continue;
    }
    if (e.nU > 0.7 && e.mV >= 168.5) {
      // SE corner open colonnade pier + recessed lobby glass + Floor 2 grey panel + clean precast upper wall
      const gMid = groundAt(e, e.len * 0.5);
      b.edgeBox(e, e.len - 0.95, e.len + 0.10, Y(Y_FOOT_W), Y(Y_FL2_BOT), -0.04, 0.48, C.precast, 0, true);
      b.edgeBox(e, 0.0, e.len + 0.10, Y(Y_FL2_BOT - 0.48), Y(Y_FL2_BOT + 0.18), -0.04, 0.48, C.precast);
      b.edgeBox(e, 0.2, e.len - 1.0, Y(Y_FOOT_W), Y(gMid + 0.85), -0.02, 0.20, C.brick, 0, true);
      b.wallQuad(e, 0.35, e.len - 1.10, Y(gMid + 0.92), Y(Y_FL2_BOT - 0.48), 0.05, C.lobbyGlass, 0.55);
      b.wallQuad(e, 0.05, e.len - 0.05, Y(Y_FL2_BOT + 0.18), Y(Y_FL2_TOP - 0.16), 0.032, C.podiumGrey);
      for (const yBelt of [Y_FL2_TOP, Y_FL2_TOP + 3 * FLOOR_H, Y_FL2_TOP + 6 * FLOOR_H]) {
        b.edgeBox(e, 0.0, e.len, Y(yBelt - 0.18), Y(yBelt + 0.18), 0.0, 0.10, C.precast);
      }
      continue;
    }

    // K. North Main Wall (e#23: len 26.8 m), NE step (e#24: len 8.1 m), and West Court South Return (e#11, e#13)
    const bays = Math.max(2, Math.round((e.len - 1.5) / 3.1));
    decoratePrecastEdge(e, 0.80, e.len - 0.80, {
      nBays: bays,
      colonnadeDepth: 0.40,
      colonnadeCols: Math.max(2, Math.round(e.len / 5.2)),
      brickHeight: 1.00,
      seed: 217 + e.ei,
    });
  }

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
export function campusVillageB({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const { cx, cz, edges: outline } = prepareFootprint(building);
  const yBase = building.base || 0;
  const b = createMeshBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    brick: '#7e372a',         // two-storey brick base (one storey on the end blocks)
    rose: '#c28d7c',          // pink precast
    roseLine: '#b07c6c',
    cream: '#dfd4c0',         // cream precast window strips and attic
    creamBright: '#eee6d6',   // cornices, copings, gable arch
    creamShade: '#c8bda8',
    glass: '#2d3f4d',
    stairGlass: '#324f64',    // tall glazed slots
    marketGlass: '#2e4c60',
    mullionDark: '#2c333a',
    roofRed: '#a3382e',
    roofShade: '#8f3129',     // the hip sides that face away from the south-west
    roofFlat: '#c6c0b4',
    louver: '#8d8a85',
    clockWhite: '#f4f1e8',
  };

  // All sizes below are in the campus frame (u = east-north-east, v = south-south-east, metres) and in world levels
  // for the measured pad of 2.21 m; Y() turns a level into a height above the pad. The building mirrors about v = VM.
  const VM = 183.85, Y = y => y - 2.21, FOOT = Y(-1.8);
  const W = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];
  const P = (u, y, v) => { const [x, z] = W(u, v); return [x - cx, Y(y), z - cz]; };
  const tri = (hex, a, c, d, up = [0, 1, 0]) => b.pushFaceTri(b.bucket(hex), P(...a), P(...c), P(...d), ...up);
  const quad = (hex, a, c, d, e, up) => { tri(hex, a, c, d, up); tri(hex, a, d, e, up); };
  const dir = (u, v) => { const [x, z] = W(u, v); return [x, 0, z]; };
  const block = (hex, u0, u1, y0, y1, v0, v1, glow = 0) => {
    const [x, , z] = P((u0 + u1) / 2, 0, (v0 + v1) / 2);
    b.box(x, Y((y0 + y1) / 2), z, u1 - u0, y1 - y0, v1 - v0, Math.atan2(0.5128, 0.8585), hex, glow);
  };

  const BELT = 7.2, BRICK = 12.0, LOW = 8.3, ROW0 = 13.5, PITCH = 2.96; // window rows measured from two photos; LOW is the brick top of the one-storey bases
  const rowsTo = top => { const r = []; for (let y = ROW0; y < top; y += PITCH) r.push(y); return r; };
  let seed = 400;

  // A wall mass: outline in (u, v), roof level, parapet top. Each edge gets its outward normal and mid-point back in (u, v).
  function mass(outline, yRoof, yTop, { brick = BRICK, pinkTo = () => 0, coping = true, hidden = () => false } = {}) {
    const pts = ringToLocal(outline.map(([u, v]) => W(u, v)), cx, cz), edges = buildEdges(pts);
    b.ringCap(pts, Y(yRoof), C.roofFlat);
    for (const e of edges) {
      const mx = (e.ax + e.bx) / 2 + cx, mz = (e.az + e.bz) / 2 + cz;
      e.U = 0.8585 * mx - 0.5128 * mz; e.V = 0.5128 * mx + 0.8585 * mz;
      e.NU = 0.8585 * e.nx - 0.5128 * e.nz; e.NV = 0.5128 * e.nx + 0.8585 * e.nz;
      if (!hidden(e)) {
        const base = typeof brick === 'function' ? brick(e) : brick, pink = Math.max(base, pinkTo(e));
        b.wallQuad(e, 0, e.len, FOOT, Y(base), 0, C.brick);
        b.wallQuad(e, 0, e.len, Y(base), Y(pink), 0, C.rose);
        b.wallQuad(e, 0, e.len, Y(pink), Y(yTop), 0, C.cream);
        if (!coping) continue;
        const arr = b.bucket(C.cream), q = (s, y) => [e.ax + e.tx * s - e.nx * 0.3, Y(y), e.az + e.tz * s - e.nz * 0.3]; // parapet, roof side
        b.pushFaceTri(arr, q(0, yRoof), q(e.len, yRoof), q(e.len, yTop), -e.nx, 0, -e.nz); b.pushFaceTri(arr, q(0, yRoof), q(e.len, yTop), q(0, yTop), -e.nx, 0, -e.nz);
      }
    }
    if (coping) b.parapetCoping(edges.filter(e => !hidden(e)), Y(yTop) - 0.22, Y(yTop) + 0.05, 0.32, 0.12, C.creamBright, 0.3);
    return edges;
  }
  const along = (e, u, v) => { const [x, , z] = P(u, 0, v); return (x - e.ax) * e.tx + (z - e.az) * e.tz; };
  // Trim band: front, top and underside, with an end cap only at an outer corner (the back is never seen)
  const band = (e, y, h, out, hex) => {
    const s0 = e.startConvex ? -out : 0.01, s1 = e.endConvex ? e.len + out : e.len - 0.01, y0 = Y(y) - h / 2, y1 = Y(y) + h / 2, arr = b.bucket(hex);
    const p = (s, yy, o) => [e.ax + e.tx * s + e.nx * o, yy, e.az + e.tz * s + e.nz * o];
    const f = (a, c, d, g, ...n) => { b.pushFaceTri(arr, a, c, d, ...n); b.pushFaceTri(arr, a, d, g, ...n); };
    b.wallQuad(e, s0, s1, y0, y1, out, hex);
    f(p(s0, y1, 0), p(s1, y1, 0), p(s1, y1, out), p(s0, y1, out), 0, 1, 0); f(p(s0, y0, 0), p(s1, y0, 0), p(s1, y0, out), p(s0, y0, out), 0, -1, 0);
    if (e.startConvex) f(p(s0, y0, 0), p(s0, y1, 0), p(s0, y1, out), p(s0, y0, out), -e.tx, 0, -e.tz);
    if (e.endConvex) f(p(s1, y0, 0), p(s1, y1, 0), p(s1, y1, out), p(s1, y0, out), e.tx, 0, e.tz);
  };
  const strip = (e, s0, s1, y0, y1, hex, out = 0.03) => b.wallQuad(e, Math.max(0.01, s0), Math.min(e.len - 0.01, s1), Y(y0), Y(y1), out, hex);

  // One window: dark frame, two panes (upper and lower sash); a sill on the tower only, to save triangles
  function windowAt(e, s, y, w = 1.2, h = 1.66, arched = false) {
    const h2 = h / 2, glow = [0, 0, 0.24, 0.4, 0.52][Math.floor(roomHash(seed + e.index * 17, Math.round(y * 3), Math.round(s * 5)) * 5)];
    const f = arched ? b.archedWallQuad : b.wallQuad;
    f(e, s - w / 2, s + w / 2, Y(y) - h2, Y(y) + h2, 0.13, C.mullionDark);
    f(e, s - w / 2 + 0.09, s + w / 2 - 0.09, Y(y) - 0.02, Y(y) + h2 - 0.09, 0.17, C.glass, glow);
    b.wallQuad(e, s - w / 2 + 0.09, s + w / 2 - 0.09, Y(y) - h2 + 0.09, Y(y) - 0.1, 0.17, C.glass, glow);
    if (w >= 1.2) b.wallQuad(e, s - w / 2 - 0.08, s + w / 2 + 0.08, Y(y) - h2 - 0.14, Y(y) - h2, 0.15, C.creamBright);
  }
  // Tall glazing with a mullion grid
  function curtain(e, s0, s1, y0, y1, cols = 2, glow = 0.3) {
    b.wallQuad(e, s0, s1, Y(y0), Y(y1), 0.1, C.stairGlass, glow);
    for (let i = 0; i <= cols; i++) { const s = s0 + (s1 - s0) * i / cols; b.wallQuad(e, s - 0.05, s + 0.05, Y(y0), Y(y1), 0.16, C.mullionDark); }
    for (let y = y0; y < y1; y += PITCH / 2) b.wallQuad(e, s0, s1, Y(y) - 0.05, Y(y) + 0.05, 0.15, C.mullionDark);
  }

  // Tower wall: pink shaft with cream window strips, cream attic, belts and cornices. `attic` is where the cream starts.
  function towerFace(e, cols, { attic = 41.55, pink = true, top = 50.2, arched = false, brickRows = true, base = 'windows', low = false } = {}) {
    if (e.len < 0.9) return;
    if (cols.length && pink) {
      strip(e, Math.min(...cols) - 1.0, Math.max(...cols) + 1.0, BRICK + 2.9, attic, C.cream, 0.07);
      for (const y of rowsTo(attic - 1).slice(1)) for (const s of cols) strip(e, s - 0.5, s + 0.5, y - 1.72, y - 1.18, C.rose, 0.1);
    }
    if (low) band(e, LOW, 0.4, 0.18, C.cream); else { band(e, BELT, 0.3, 0.12, C.creamShade); band(e, BRICK, 0.4, 0.18, C.cream); }
    band(e, attic, 0.24, 0.14, C.creamBright); band(e, 44.55, 0.3, 0.24, C.creamBright); band(e, top, 0.3, 0.26, C.creamBright);
    const rows = rowsTo(50);
    for (const s of cols) {
      rows.forEach((y, i) => windowAt(e, s, y, 1.2, 1.66, arched && i === rows.length - 1));
      if (!brickRows) continue;
      windowAt(e, s, 9.5, 1.4, 2.3, arched);
      if (base === 'windows') windowAt(e, s, 5.1, 1.4, 2.1);
    }
    if (base === 'shop' && cols.length) { // dark shopfront under the brick on the plaza side
      b.wallQuad(e, 0.7, e.len - 0.7, Y(2.75), Y(6.2), 0.1, C.marketGlass, 0.6);
      for (const s of [0.7, e.len / 3, e.len * 2 / 3, e.len - 0.7]) b.wallQuad(e, s - 0.09, s + 0.09, Y(2.75), Y(6.2), 0.14, C.mullionDark);
    }
  }

  // ---- North and south halves (mirror images; the end blocks differ) ----
  for (const north of [true, false]) {
    const m = v => (north ? v : 2 * VM - v), M = list => list.map(([u, v]) => [u, m(v)]);
    const on = (e, u, v, tol = 0.6) => Math.abs(e.U - u) < tol && Math.abs(m(e.V) - v) < tol; // mid-point test
    const out = e => (north ? e.NV : -e.NV);                                                  // -1 = away from the centre
    const at = (e, list, v) => list.map(q => (v === undefined ? along(e, e.U, m(q)) : along(e, q, m(v))));
    seed += 40;

    // 15-storey arm: roof 50.5, parapet 52.2
    const arm = mass(M([[260, 161.05], [262.2, 161.05], [267.1, 156.3], [267.15, 154.15], [275.3, 154.15], [275.3, 152.25], [285.65, 152.25],
      [285.65, 155.2], [285.65, 171.6], [279.6, 171.6], [279.6, 168.2], [277.6, 168.2], [274, 173.55], [262.8, 173.55], [262.8, 169.95], [260, 169.95]]), 50.5, 52.2,
    { brick: e => (e.U > 274 && out(e) > -0.9 ? LOW : BRICK), pinkTo: e => (e.U < 276 ? 41.55 : 0) || (out(e) < -0.5 ? 41.55 : 0), hidden: e => on(e, 268.4, 173.55) || on(e, 285.65, 163.4) });
    for (const e of arm) {
      if (on(e, 260, 165.5)) towerFace(e, at(e, [163.3, 165.5, 167.7]), { arched: true, base: 'shop' });
      else if (on(e, 271.2, 154.15)) towerFace(e, at(e, [268.9, 271.2, 273.5], 154.15));
      else if (on(e, 280.5, 152.25)) towerFace(e, at(e, [277, 279.3, 281.6, 283.9], 152.25));
      else if (on(e, 264.6, 158.7)) { // chamfer: two tall glazed strips, paired windows in the attic
        towerFace(e, [], {});
        for (const s of [e.len / 2 - 1.45, e.len / 2 + 1.45]) {
          curtain(e, s - 0.8, s + 0.8, 12.9, 40.9);
          windowAt(e, s, 43.1, 2.0); windowAt(e, s, 46.06, 2.0); windowAt(e, s, 49.0, 2.0, 1.7, true);
          windowAt(e, s, 9.5, 2.0, 2.4, true); windowAt(e, s, 5.0, 2.0, 2.6);
        }
      } else if (on(e, 262.8, 171.75)) { // glazed slot between arm and clock block
        curtain(e, 0.1, e.len - 0.1, 12.6, 44.2, 4); curtain(e, 0.1, e.len - 0.1, 44.9, 50.2, 4);
        band(e, 44.55, 0.7, 0.14, C.cream);
      } else if (on(e, 275.8, 170.9, 0.9)) curtain(e, 0.6, e.len - 0.6, 9, 50, 3);
      else if (on(e, 282.6, 171.6)) {
        towerFace(e, [], { pink: false, low: true });
        for (const s of at(e, [280.7, 282.6, 284.5], 171.6)) for (let y = ROW0 - PITCH; y < 50; y += PITCH) windowAt(e, s, y, 1.1);
      } else if (e.len > 0.9 && !on(e, 268.4, 173.55) && !on(e, 285.65, 163.4)) towerFace(e, [], { pink: e.U < 276, low: e.U > 274 && out(e) > -0.9 });
    }

    // Raised corner beside the lift core: roof 50.5, parapet 53.3
    const inner = e => e.NU < -0.5 || out(e) > 0.5;
    for (const e of mass(M([[285.65, 155.2], [291.5, 155.2], [291.5, 161.7], [297.3, 161.7], [297.3, 163.4], [285.65, 163.4]]), 50.5, 53.3, {}))
      if (!inner(e)) for (const y of [44.55, 50.4]) band(e, y, 0.3, 0.2, C.creamBright);
    // Lift and stair core: roof 56.4, parapet 57.6
    for (const e of mass(M([[285.65, 163.3], [299.3, 163.3], [299.3, 170.9], [291.1, 170.9], [291.1, 171.6], [285.65, 171.6]]), 56.4, 57.6, { brick: LOW })) {
      if (out(e) > 0.5) band(e, LOW, 0.4, 0.18, C.cream);
      for (const y of [41.55, 46.9, 51.6, 54.2]) band(e, y, 0.26, 0.14, C.creamBright);
      if (on(e, 295.2, 170.9)) {
        const [a, s, c] = at(e, [292.9, 295.2, 297.5], 170.9);
        for (let y = ROW0 - PITCH; y < 45; y += PITCH) windowAt(e, s, y, 1.1);
        curtain(e, s - 0.6, s + 0.6, 47.3, 51.2, 1);
        for (const q of [a, c]) b.wallQuad(e, q - 0.55, q + 0.55, Y(47.3), Y(51.2), 0.12, C.louver);
        for (const q of [a, s, c]) b.wallQuad(e, q - 0.55, q + 0.55, Y(52.2), Y(53.5), 0.12, C.louver);
      }
    }
    // Flat 10th Street corner: roof 32.3, parapet 34.0
    for (const e of mass(M([[299.3, 163.2], [310.1, 163.2], [310.1, 171], [308.2, 171], [308.2, 171.85], [300.8, 171.85], [300.8, 170.9], [299.3, 170.9]]), 32.3, 34, { brick: LOW, hidden: e => e.NU < -0.5 && e.U < 300 })) {
      for (const [y, h] of [[3.15, 0.6], [LOW, 0.4], [26.8, 0.24], [32.6, 0.3]]) if (e.U > 300) band(e, y, h, 0.16, C.creamBright);
      const cols = on(e, 304.5, 171.85) ? at(e, [303.6, 306.4], 171.85) : on(e, 310.1, 167.1) ? at(e, [165.3, 168.9]) : [];
      for (const s of cols) { for (let y = 9.8; y < 31; y += PITCH) windowAt(e, s, y, 1.15); windowAt(e, s, 5.6, 1.4, 3.4, true); }
    }

    // 9-storey wing: three bays to the court, four to 10th Street, deep reveals between. Eaves 32.75, ridge 35.7
    const gap = north ? 111.95 : 111.1;
    const wing = mass(M([[290.4, 155.2], [292.5, 153.6], [292.5, 151.4], [294.2, 151.4], [294.2, 150.45], [290.8, 150.45], [290.8, 139.75], [294.2, 139.75],
      [294.2, 138.9], [290.8, 138.9], [290.8, 128.2], [294.2, 128.2], [294.2, 127.3], [290.8, 127.3], [290.8, 116.4], [293.8, 116.4], [293.8, gap], [306, gap],
      [306, 116.5], [309.2, 116.5], [309.2, 127.3], [305.9, 127.3], [305.9, 128.25], [309.2, 128.25], [309.2, 139.1], [305.9, 139.1], [305.9, 139.9], [309.2, 139.9],
      [309.2, 150.65], [305.9, 150.65], [305.9, 151.6], [309.2, 151.6], [309.2, 162.4], [305.9, 162.4], [305.9, 163.2], [299.3, 163.2], [299.3, 161.7], [291.5, 161.7], [291.5, 155.2]]),
    32.1, 32.93, { coping: false, pinkTo: e => (m(e.V) > 151.41 || m(e.V) < gap + 0.2 ? (e.U > 305 && m(e.V) > gap + 0.2 ? 26.8 : 0) : 26.8), hidden: e => (e.NU < -0.5 && on(e, 291.5, 158.5)) || (out(e) > 0.5 && m(e.V) > 160 && e.U < 305) }); // only where the taller blocks cover it: the last street bay keeps its end wall
    for (const e of wing) {
      const court = e.NU < -0.9 && Math.abs(e.U - 290.8) < 0.3, street = e.NU > 0.9 && Math.abs(e.U - 309.2) < 0.3;
      const glazed = on(e, 291.45, 154.4), side = on(e, 292.5, 152.5);
      if (m(e.V) > 151.41 && e.U < 292.6 && !glazed && !side) continue;
      if (glazed || side) {
        band(e, 32.85, 0.5, 0.16, C.creamBright);
        const back = (s, y) => [e.ax + e.tx * s, Y(y), e.az + e.tz * s]; // roof side of this short parapet
        for (const t of [[back(0, 32), back(e.len, 32), back(e.len, 33.1)], [back(0, 32), back(e.len, 33.1), back(0, 33.1)]]) b.pushFaceTri(b.bucket(C.cream), ...t, -e.nx, 0, -e.nz);
        if (glazed) { curtain(e, 0.45, e.len - 0.45, 12.7, 31.6, 2); windowAt(e, e.len / 2, 9.6, 1.7, 2); b.wallQuad(e, e.len / 2 - 0.9, e.len / 2 + 0.9, Y(2.6), Y(5.3), 0.12, C.marketGlass, 0.6); }
        else for (const y of rowsTo(32)) windowAt(e, e.len / 2, y, 1.1);
        band(e, BRICK, 0.4, 0.16, C.cream); band(e, BELT, 0.3, 0.1, C.creamShade);
        continue;
      }
      if (e.len > 0.95 && m(e.V) > gap + 0.2) {
        band(e, LOW, 0.3, 0.1, C.creamShade); band(e, BRICK, 0.4, 0.16, C.cream); band(e, 26.8, 0.24, 0.12, C.creamBright);
        if (street) band(e, 3.15, 0.6, 0.14, C.cream); // water table
      }
      if (e.NU > 0.9 && Math.abs(e.U - 305.9) < 0.3 && e.len < 1.3) { // glazed reveal between the street bays
        b.wallQuad(e, 0.06, e.len - 0.06, Y(LOW), Y(31.8), 0.05, C.stairGlass, 0.3);
        for (let y = ROW0 - 1.45; y < 31; y += PITCH) b.wallQuad(e, 0.06, e.len - 0.06, Y(y) - 0.2, Y(y) + 0.2, 0.09, C.mullionDark);
      }
      if (m(e.V) > gap + 0.2 || e.len < 6) band(e, 32.58, 0.58, 0.42, C.creamBright);
      if (court || street) for (const f of [0.24, 0.5, 0.76]) {
        const s = e.len * f, mid = f === 0.5, wall = mid ? b.archedWallQuad : b.wallQuad;
        for (const y of rowsTo(32)) windowAt(e, s, y, 1.15);
        wall(e, s - 0.75, s + 0.75, Y(3.9), Y(mid ? 11.1 : 10.7), 0.13, C.mullionDark); // unbroken two-storey strip, arched in the middle
        b.wallQuad(e, s - 0.63, s + 0.63, Y(4), Y(6.7), 0.17, C.glass, 0.24); wall(e, s - 0.63, s + 0.63, Y(7.8), Y(mid ? 10.95 : 10.55), 0.17, C.glass, 0.24);
      }
    }
    // Wing roof, fitted to the LiDAR points: a main ridge at 35.55 with a gentle slope to a break line at 34.5 and a steep
    // edge below it, cross ridges at the same height over the street bays, lower hips over the court bays, vents between
    {
      const E = 32.85, EM = 32.95, RU = 300.05, RY = 35.55, KY = 34.5, uW = 293.9, uE = 306.2, kW = 295, kE = 304.1, vN = gap - 0.1, vR = vN + 6, vS = 163.3;
      const vK = vN + 6 * (KY - EM) / (RY - EM), M3 = a => a.map(([u, y, v]) => [u, y, m(v)]);
      const q = (...a) => quad(C.roofRed, ...M3(a)), dark = (...a) => quad(C.roofShade, ...M3(a)), t = (...a) => tri(C.roofRed, ...M3(a));
      for (const [f, ue, k] of [[q, uW, kW], [dark, uE, kE]]) {
        f([k, KY, vK], [k, KY, vS], [RU, RY, vS], [RU, RY, vR]); f([ue, EM, vN], [ue, EM, vS], [k, KY, vS], [k, KY, vK]);
      }
      q([uW, EM, vN], [uE, EM, vN], [kE, KY, vK], [kW, KY, vK]); t([kW, KY, vK], [kE, KY, vK], [RU, RY, vR]);
      const wallEnd = M3([[uW, 32, vS], [uE, 32, vS], [uE, EM, vS], [kE, KY, vS], [RU, RY, vS], [kW, KY, vS], [uW, EM, vS]]);
      for (let i = 1; i < 6; i++) tri(C.cream, wallEnd[0], wallEnd[i], wallEnd[i + 1], dir(0, north ? 1 : -1));
      const bay = (a, c, u0, uh, ui, top) => { // eave line u0, hip end up to uh, ridge on to ui
        const v0 = a - 0.38, v1 = c + 0.38, vm = (a + c) / 2;
        t([u0, E, v0], [u0, E, v1], [uh, top, vm]);
        (north ? dark : q)([u0, E, v0], [ui, E, v0], [ui, top, vm], [uh, top, vm]); (north ? q : dark)([u0, E, v1], [ui, E, v1], [ui, top, vm], [uh, top, vm]);
      };
      for (const [a, c] of [[116.4, 127.3], [128.2, 138.9], [139.75, 150.45]]) bay(a, c, 290.42, 295.2, 298, 34.6);
      for (const [a, c] of [[116.5, 127.3], [128.25, 139.1], [139.9, 150.65], [151.6, 162.4]]) bay(a, c, 309.58, 304, RU, RY);
      for (const [d, k, list] of [[1, kW, [127.75, 139.3, 151]], [-1, kE, [127.75, 139.5, 151.1]]]) for (const v of list) {
        const slope = (RY - KY) / Math.abs(RU - k), u0 = k + d * 0.4, y0 = KY + 0.4 * slope, y1 = y0 + 0.65, u1 = u0 + d * 0.65 / slope;
        tri(C.mullionDark, [u0, y0, m(v - 0.95)], [u0, y0, m(v + 0.95)], [u0, y1, m(v)], dir(-d, 0));
        for (const w of [-1.15, 1.15]) t([u0 - d * 0.25, y0 - 0.1, v + w], [u0 - d * 0.25, y1 + 0.03, v], [u1, y1 + 0.03, v]);
      }
      const bu = north ? 297.6 : 301.4, bv = m(114.3); // roof hatch, top 36.6
      block(C.cream, bu - 1.6, bu + 1.6, 32.5, 36.2, bv - 1.6, bv + 1.6); block(C.creamBright, bu - 1.75, bu + 1.75, 36.2, 36.6, bv - 1.75, bv + 1.75);
    }

    // 7-storey end block: roof 26.1, parapet 27.3, one-storey brick base
    const end = north
      ? [[294.7, 103.85], [305.45, 103.85], [305.45, 106.2], [308.6, 106.2], [308.6, 113.6], [306, 113.6], [306, 111.95], [294.7, 111.95]]
      : [[290.2, 252.7], [293.8, 252.7], [293.8, 256.6], [308.1, 256.6], [308.1, 264.4], [304.95, 264.4], [304.95, 266.8], [295.75, 266.8], [295.75, 266.4], [290.2, 266.4]];
    const endCols = north
      ? [[300.1, 103.85, 'u', [296.6, 300.1, 303.6]], [307, 106.2, 'u', [307]], [294.7, 107.9, 'v', [105.4, 107.9, 110.4]], [308.6, 109.9, 'v', [108.2, 111.6]]]
      : [[293, 266.4, 'u', [291.8, 294.2]], [300.35, 266.8, 'u', [297.2, 300.35, 303.5]], [306.5, 264.4, 'u', [306.5]], [290.2, 259.55, 'v', [254.6, 257.9, 261.2, 264.5]], [308.1, 260.5, 'v', [259.1, 261.1]]];
    for (const e of mass(end, 26.1, 27.3, { brick: LOW, hidden: e => (north ? e.NV > 0.5 && e.V < 112.5 : e.NV < -0.5 && e.V > 255) })) {
      band(e, 3.15, 0.6, 0.14, C.cream); band(e, LOW, 0.4, 0.16, C.cream); band(e, 23.0, 0.24, 0.12, C.creamBright); band(e, 26.2, 0.3, 0.22, C.creamBright);
      const f = endCols.find(q => Math.abs(e.U - q[0]) < 0.6 && Math.abs(e.V - q[1]) < 0.6);
      if (f) for (const q of f[3]) { const s = f[2] === 'u' ? along(e, q, e.V) : along(e, e.U, q); for (let y = 24.6; y > 9; y -= PITCH) windowAt(e, s, y, 1.15); windowAt(e, s, 5.6, 1.3, 3.2, true); }
      if (!north && f?.[0] === 308.1) { const s = along(e, 308.1, 257.6); b.wallQuad(e, s - 0.55, s + 0.55, Y(2.4), Y(5.2), 0.2, C.mullionDark); } // street door
    }
    if (!north) mass([[306, 251.45], [308.1, 251.45], [308.1, 256.6], [306, 256.6]], 32, 32.9, { hidden: e => e.NU < -0.5 });
  }

  // ---- Clock block: roof 50.4, parapet 52.1, gable to 55.7 ----
  const CB = [180.45, 187.25], uF = 258.05;
  const clock = mass([[258.6, 173.55], [258.6, CB[0]], [uF, CB[0]], [uF, CB[1]], [258.6, CB[1]], [258.6, 194.15], [276.8, 194.15], [276.8, 173.55]], 50.4, 52.1, { brick: e => (e.NU > 0.5 ? LOW : BRICK), pinkTo: () => 44.55 });
  for (const e of clock) {
    if (e.NU < -0.5) {
      const mid = e.U < 258.3, side = e.V < VM ? -1 : 1;
      const cols = (mid ? [VM - 1.62, VM + 1.62] : [VM + side * 4.85, VM + side * 8.1]).map(v => along(e, e.U, v));
      towerFace(e, [], { attic: 44.55, pink: true });
      if (!mid) { strip(e, Math.min(...cols) - 1.35, Math.max(...cols) + 1.35, BRICK, 44.4, C.cream, 0.07);
        for (const y of rowsTo(44)) for (const s of cols) strip(e, s - 0.55, s + 0.55, y - 1.72, y - 1.18, C.rose, 0.1); }
      rowsTo(50).forEach((y, i) => { for (const s of cols) windowAt(e, s, y, 1.25, 1.66, !mid && i === 12); });
      band(e, 44.55, 0.45, 0.5, C.creamBright);
    } else if (e.NU > 0.5) { // 10th Street side: three window columns each side of a full-height glazed strip
      strip(e, 0, e.len, LOW, 12.1, C.cream);
      band(e, 12.1, 0.3, 0.14, C.creamBright); band(e, 44.55, 0.3, 0.3, C.creamBright); band(e, 50.3, 0.3, 0.26, C.creamBright);
      for (const d of [-7.8, -5.4, -3, 3, 5.4, 7.8]) for (const y of rowsTo(50)) windowAt(e, along(e, e.U, VM + d), y, 1.15);
      const s = along(e, e.U, VM); curtain(e, s - 0.7, s + 0.7, 12.4, 52, 1);
    } else if (e.len > 1) towerFace(e, [], { attic: 44.55 });
  }
  // Arched gable, clock and the two red barrel vaults
  {
    const R = 3.4, yS = 51.8, N = 12, arc = (r, i) => [yS + r * Math.sin(Math.PI * i / N), VM - r * Math.cos(Math.PI * i / N)];
    for (const [u0, u1, d] of [[uF - 0.02, 265.6, -1], [277.0, 270.8, 1]]) for (let i = 0; i < N; i++) {
      const [ya, va] = arc(R, i), [yb, vb] = arc(R, i + 1), [yc, vc] = arc(R + 0.3, i), [yd, vd] = arc(R + 0.3, i + 1), am = Math.PI * (i + 0.5) / N;
      const [x, z] = W(0, -Math.cos(am)), up = [x, Math.sin(am), z], lip = u0 + d * 0.55;
      tri(C.cream, [u0, yS, VM], [u0, ya, va], [u0, yb, vb], dir(d, 0));
      quad(C.creamBright, [lip, ya, va], [lip, yc, vc], [lip, yd, vd], [lip, yb, vb], dir(d, 0));   // arch trim
      quad(C.creamShade, [lip, ya, va], [u0, ya, va], [u0, yb, vb], [lip, yb, vb], up.map(q => -q)); // its underside
      quad(C.roofRed, [lip, yc, vc], [u1, yc, vc], [u1, yd, vd], [lip, yd, vd], up);
    }
    const y = 52.15, face = clock.find(e => e.U < 258.3 && e.NU < -0.5), sc = along(face, uF, VM);
    const ring = (r, out, hex, glow = 0) => { for (let i = 0; i < 20; i++) { const p = a => { const s = sc + r * Math.cos(a), o = out; return [face.ax + face.tx * s + face.nx * o, Y(y) + r * Math.sin(a), face.az + face.tz * s + face.nz * o]; };
      const o = [face.ax + face.tx * sc + face.nx * out, Y(y), face.az + face.tz * sc + face.nz * out]; b.pushFaceTri(b.bucket(hex, glow), o, p(i * Math.PI / 10), p((i + 1) * Math.PI / 10), face.nx, 0, face.nz); } };
    b.edgeBox(face, sc - R, sc + R, Y(50.05), Y(52.3), 0, 0.1, C.cream); // plain field behind the clock, over the cornice
    ring(1.62, 0.3, C.creamShade); ring(1.5, 0.32, C.mullionDark); ring(1.4, 0.34, C.clockWhite, 0.5); ring(1.02, 0.36, C.mullionDark); ring(0.96, 0.38, C.clockWhite, 0.5);
    const hand = (a, len, w) => { const d = [Math.sin(a), Math.cos(a)], q = (r, k) => { const s = sc - (d[0] * r + d[1] * k), h = d[1] * r - d[0] * k; return [face.ax + face.tx * s + face.nx * 0.41, Y(y) + h, face.az + face.tz * s + face.nz * 0.41]; };
      const A = b.bucket(C.mullionDark); b.pushFaceTri(A, q(-0.15, -w), q(len, -w), q(len, w), face.nx, 0, face.nz); b.pushFaceTri(A, q(-0.15, -w), q(len, w), q(-0.15, w), face.nx, 0, face.nz); };
    hand(-0.12, 1.1, 0.045); hand(4.4, 0.8, 0.06);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = sc + 1.28 * Math.cos(a), h = 1.28 * Math.sin(a); b.wallQuad(face, s - 0.13, s + 0.13, Y(y) + h - 0.13, Y(y) + h + 0.13, 0.4, C.mullionDark); }
  }
  // Red hip, cupola (roof 59.8, parapet 60.7) and three spikes
  {
    const a = [260.9, 275.2, 173.3, 194.4], c = [265.2, 271.1, 179.4, 188.9], y0 = 52.4, y1 = 57.7;
    const lo = [[a[0], y0, a[2]], [a[1], y0, a[2]], [a[1], y0, a[3]], [a[0], y0, a[3]]], hi = [[c[0], y1, c[2]], [c[1], y1, c[2]], [c[1], y1, c[3]], [c[0], y1, c[3]]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(C.roofRed, lo[i], lo[j], hi[j], hi[i]); }
    block(C.creamShade, a[0] + 0.25, a[1] - 0.25, 50.3, y0 - 0.02, a[2] + 0.25, a[3] - 0.25);
    block(C.cream, c[0], c[1], 57, 59.8, c[2], c[3]);
    block(C.creamBright, c[0] - 0.3, c[1] + 0.3, 58.3, 58.6, c[2] - 0.3, c[3] + 0.3);
    block(C.creamBright, c[0] - 0.4, c[1] + 0.4, 59.8, 60.3, c[2] - 0.4, c[3] + 0.4); block(C.cream, c[0] - 0.15, c[1] + 0.15, 60.3, 60.7, c[2] - 0.15, c[3] + 0.15);
    const spike = (v, top, r) => { for (let i = 0; i < 8; i++) { const p = k => [268.2 + r * Math.cos(k * Math.PI / 4), 60.6, v + r * Math.sin(k * Math.PI / 4)], k = (i + 0.5) * Math.PI / 4; tri(C.clockWhite, p(i), p(i + 1), [268.2, top, v], dir(Math.cos(k), Math.sin(k))); } };
    spike(184.4, 67.6, 0.36); spike(182.2, 62.7, 0.2); spike(186.6, 62.7, 0.2); // tip from two photos: LiDAR caught it at 65.0
  }

  // ---- One-storey link between the arms on the 10th Street side: roof 7.3, parapet 8.5 ----
  for (const e of mass([[276.8, 171.6], [286.15, 171.6], [286.15, 180.1], [290.05, 180.1], [290.05, 188.25], [286.15, 188.25], [286.15, 196.1], [276.8, 196.1]], 7.3, 8.5, { brick: 6.6 })) {
    band(e, 6.6, 0.3, 0.12, C.creamBright);
    if (e.NU < 0.5) continue;
    if (e.U > 288) { // cream portico with an arched door
      strip(e, 1, e.len - 1, 2.4, 8.4, C.cream, 0.14); b.archedWallQuad(e, e.len / 2 - 1.25, e.len / 2 + 1.25, Y(2.6), Y(6), 0.18, C.marketGlass, 0.4);
      for (const s of [1.9, e.len - 1.9]) b.wallQuad(e, s - 0.4, s + 0.4, Y(3.4), Y(5.6), 0.18, C.glass, 0.24);
      block(C.cream, 288.8, 290.25, 8.4, 9.3, VM - 3.1, VM + 3.1);
    } else { // garden deck over a garage opening, arched windows above
      band(e, 2.2, 0.6, 0.3, C.cream); b.wallQuad(e, 0.6, e.len - 0.6, Y(-1.2), Y(1.8), 0.08, C.mullionDark);
      for (const f of [0.2, 0.5, 0.8]) b.archedWallQuad(e, e.len * f - 0.8, e.len * f + 0.8, Y(2.9), Y(5.7), 0.1, C.glass, 0.4);
    }
  }

  // Brick skirt on the footprint line where the ground falls away to 10th Street, in front of the shared foundation strip
  for (const e of outline) {
    const low = Math.min(...[0, 0.25, 0.5, 0.75, 1].map(t => heightAt(e.ax + cx + (e.bx - e.ax) * t + e.nx * 0.5, e.az + cz + (e.bz - e.az) * t + e.nz * 0.5)));
    if (low < yBase - 0.3) b.wallQuad(e, e.startConvex ? -0.04 : 0, e.endConvex ? e.len + 0.04 : e.len, FOOT, Y(2.25), 0.04, C.brick);
  }

  // ---- Plaza entrance: side pavilions, balcony bays, taller sign gable with a red vault behind it ----
  const colliders = [];
  {
    const G = 2.0, D = 184, body = (hex, ...q) => block(hex, ...q);
    const pier = (u0, v0, v1, y1) => { block(C.cream, u0, 258.4, G, y1, v0, v1); block(C.creamShade, u0 - 0.1, 258.35, G, 3.3, v0 - 0.1, v1 + 0.1); colliders.push([[u0, v0], [257.3, v0], [257.3, v1], [u0, v1]].map(([u, v]) => W(u, v))); };
    for (const s of [-1, 1]) {
      const vv = (a, c) => (s < 0 ? [D - c, D - a] : [D + a, D + c]);
      // outer pavilion, closed, with a dark window pair over a dark shopfront
      const o = vv(10, 14.35); body(C.cream, 257.0, 262.6, G, 11.9, ...o); block(C.creamBright, 256.8, 262.7, 11.9, 12.2, o[0] - 0.12, o[1] + 0.12);
      const w = vv(10.9, 13.5); block(C.glass, 256.94, 257.05, 7.9, 10.4, ...w, 0.2); block(C.marketGlass, 256.94, 257.05, 2.75, 6.3, ...w, 0.5); block(C.mullionDark, 256.4, 257.02, 6.35, 6.55, w[0] - 0.2, w[1] + 0.2);
      colliders.push([[257, o[0]], [257.35, o[0]], [257.35, o[1]], [257, o[1]]].map(([u, v]) => W(u, v)));
      // side bay: end pier, balcony slab and rail, entablature
      pier(255.2, ...vv(8.1, 9.95), 10.9);
      body(C.cream, 255.35, 258.5, 6.5, 7.75, ...vv(4.2, 8.1)); block(C.mullionDark, 255.45, 255.52, 8.65, 8.75, ...vv(4.2, 8.1));
      for (let k = 4.4; k < 8.1; k += 0.4) block(C.mullionDark, 255.46, 255.51, 7.75, 8.65, ...vv(k, k + 0.05));
      body(C.cream, 255.1, 258.6, 10.9, 12.2, ...vv(4.2, 10)); block(C.creamBright, 254.9, 258.6, 12.2, 12.5, ...vv(4.2, 10.15)); block(C.creamBright, 254.95, 255.2, 10.8, 11, ...vv(4.2, 10.05));
      pier(253.8, ...vv(2.55, 4.2), 13); // gable pier
    }
    body(C.cream, 253.95, 258.5, 6.5, 7.75, D - 2.55, D + 2.55); block(C.mullionDark, 254.05, 254.12, 8.65, 8.75, D - 2.55, D + 2.55);
    for (let k = -2.4; k < 2.5; k += 0.4) block(C.mullionDark, 254.06, 254.11, 7.75, 8.65, D + k, D + k + 0.05);
    // sign wall with a shallow arch (rise 0.9) and a blank plaque
    for (let i = 0; i < 10; i++) { const v = k => D - 2.55 + 0.51 * k, y = k => 9.75 + 0.9 * (1 - ((k - 5) / 5) ** 2);
      quad(C.cream, [253.9, y(i), v(i)], [253.9, y(i + 1), v(i + 1)], [253.9, 13, v(i + 1)], [253.9, 13, v(i)], dir(-1, 0));
      quad(C.creamShade, [253.9, y(i), v(i)], [253.9, y(i + 1), v(i + 1)], [255.6, y(i + 1), v(i + 1)], [255.6, y(i), v(i)], [0, -1, 0]); }
    block(C.cream, 255.6, 258.5, 10.6, 13, D - 2.55, D + 2.55);
    block(C.creamBright, 253.82, 253.93, 11.2, 12.4, D - 1.9, D + 1.9);
    block(C.creamBright, 253.6, 258.5, 12.95, 13.1, D - 4.4, D + 4.4);
    for (let i = 0; i < 6; i++) { const p = k => [255.6 - 1.9 * Math.cos(k * Math.PI / 6), 13.1 + 0.45 * Math.sin(k * Math.PI / 6)], [ua, ya] = p(i), [uc, yc] = p(i + 1);
      quad(C.roofRed, [ua, ya, D - 4.3], [ua, ya, D + 4.3], [uc, yc, D + 4.3], [uc, yc, D - 4.3]);
      for (const s of [-1, 1]) tri(C.roofRed, [255.6, 13.1, D + s * 4.3], [ua, ya, D + s * 4.3], [uc, yc, D + s * 4.3], dir(0, s)); }
    // recessed entrance doors and the balcony wall behind the openings
    block(C.marketGlass, 257.2, 258.55, 2.75, 6.5, D - 8.1, D + 8.1, 0.55);
    for (const k of [-6.9, -5.4, -1.7, -0.85, 0, 0.85, 1.7, 5.4, 6.9]) block(C.mullionDark, 257.12, 257.25, 2.75, 6.5, D + k - 0.06, D + k + 0.06);
    block(C.rose, 257.6, 258.56, 7.7, 10.95, D - 8.1, D + 8.1);
    for (const k of [-6.9, -5.3, -1.5, 0, 1.5, 5.3, 6.9]) block(C.glass, 257.52, 257.62, 7.9, 10.0, D + k - 0.55, D + k + 0.55, 0.25);
  }

  const mesh = b.finish(cx, yBase, cz);
  const ring = building.rings[0];
  mesh.userData.collide = [typeof ring[0] === 'number' ? Array.from({ length: ring.length / 2 }, (_, i) => [ring[2 * i], ring[2 * i + 1]]) : ring, ...colliders];
  return mesh;
}

// ============================================================================
// 4. CAMPUS VILLAGE A (OSM w25774741): eight floors, L-shaped, see the header for the evidence
// ============================================================================
export function campusVillageA({ THREE, building, paint, mergeGeometries, material }) {
  const { cx, cz } = prepareFootprint(building);
  const yBase = building.base || 0;
  const b = createMeshBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    brick: '#92503f',
    rose: '#cd9e8e',          // pink precast bays
    roseLine: '#b98a7b',
    cream: '#e2d2b6',         // corner towers and the two top floors
    creamBright: '#eadfca',   // belts, sills, balcony slabs
    creamShade: '#cbbb9f',
    glass: '#34495a',
    frame: '#24363a',         // dark green window frames and rails
    brown: '#4a352e',         // gutters and downpipes
    roofRed: '#94504a',
    roofShade: '#74393a',     // the slopes that face the court, as on Village B
    ridge: '#a5605a',
    roofFlat: '#8f8a83',
    door: '#5d3a31',
    paving: '#cbc6bb',
    pipe: '#a9aaa8',          // pale tube rails of the ramp
    hedge: '#3c5a31',
  };

  // All sizes below are in the campus frame (u = east-north-east, v = south-south-east, metres) and in world levels.
  const Y = y => y - yBase, FOOT = 0.6, EAVE = 28.35, PITCH = 0.497;
  const W = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];
  const P = (u, y, v) => { const [x, z] = W(u, v); return [x - cx, Y(y), z - cz]; };
  const dir = (u, v) => { const [x, z] = W(u, v); return [x, 0, z]; };
  const tri = (hex, a, c, d, n = [0, 1, 0]) => b.pushFaceTri(b.bucket(hex), P(...a), P(...c), P(...d), ...n);
  const quad = (hex, a, c, d, e, n) => { tri(hex, a, c, d, n); tri(hex, a, d, e, n); };
  const block = (hex, u0, u1, y0, y1, v0, v1) => {
    const [x, , z] = P((u0 + u1) / 2, 0, (v0 + v1) / 2);
    b.box(x, Y((y0 + y1) / 2), z, u1 - u0, y1 - y0, v1 - v0, Math.atan2(0.5128, 0.8585), hex);
  };
  // Square bar between two points, for rails, posts and pipes
  const bar = (hex, a, c, w = 0.05) => {
    const A = new THREE.Vector3(...P(...a)), D = new THREE.Vector3(...P(...c)), d = D.clone().sub(A).normalize();
    const p = new THREE.Vector3(d.z, 0, -d.x); if (p.lengthSq() < 0.01) p.set(...dir(1, 0));
    p.normalize(); const q = p.clone().cross(d), arr = b.bucket(hex);
    for (const [m, n] of [[p, q], [q, p], [p.clone().negate(), q], [q.clone().negate(), p]]) {
      const at = (o, k) => o.clone().addScaledVector(m, w / 2).addScaledVector(n, k * w / 2).toArray();
      b.pushFaceTri(arr, at(A, -1), at(A, 1), at(D, 1), ...m); b.pushFaceTri(arr, at(A, -1), at(D, 1), at(D, -1), ...m);
    }
  };

  // Eave line of the high roof (fitted to the LiDAR); `o` moves it in to the walls. Bays stand 0.5 m proud.
  const WB = [[215.4, 223.7], [228.8, 237], [237.3, 245.4], [250.8, 258.9]], EB = WB.slice(0, 3);
  const high = o => [[227.45 + o, 211.02 + o],
    ...WB.flatMap(([p, r]) => [[227.45 + o, p + o], [226.95 + o, p + o], [226.95 + o, r - o], [227.45 + o, r - o]]),
    [227.45 + o, 261.1 - o], [234.42 + o, 261.1 - o], [234.42 + o, 265.45 - o], [243.8 - o, 265.45 - o], [243.8 - o, 264.95 - o],
    [250 + o, 264.95 - o], [250 + o, 265.45 - o], [257.3 - o, 265.45 - o], [257.3 - o, 264.95 - o], [259.55 - o, 264.95 - o],
    [259.55 - o, 262.78 - o], [263.17 - o, 262.78 - o], [263.17 - o, 246.15 + o],
    [257.3 - o, 246.15 + o], [257.3 - o, 245.65 + o], [250 + o, 245.65 + o], [250 + o, 246.15 + o], [246.4 - o, 246.15 + o],
    ...[...EB].reverse().flatMap(([p, r]) => [[246.4 - o, r - o], [246.9 - o, r - o], [246.9 - o, p + o], [246.4 - o, p + o]]),
    [246.4 - o, 211.02 + o]];
  const walls = high(0.5), eaves = high(0);
  // Lower masses, each listed from one end of the shared wall to the other
  const north = [[241.5, 211.52], [241.5, 204.9], [232.1, 204.9], [232.1, 206.5], [228.4, 206.5], [228.4, 211.52]];
  const east = [[262, 262.28], [262, 264.5], [268.6, 264.5], [268.6, 262.7], [272.4, 262.7], [272.4, 248.3], [268.6, 248.3], [268.6, 246.9], [262.67, 246.9]];
  const corner = [[229.4, 260.6], [229.4, 264], [234.92, 264]];

  // 1. Walls and windows. Floor rows, belts and colors were measured from the south-west corner photo.
  const ROWS = [0, 1, 2, 3, 4, 5, 6].map(i => 7.65 + 3.06 * i), BELT = 6.05;
  const strip = (e, s0, s1, y0, y1, hex, out, glow = 0) => b.wallQuad(e, Math.max(0.01, s0), Math.min(e.len - 0.01, s1), Y(y0), Y(y1), out, hex, glow);
  function windowAt(e, s, y0, y1, w, panes = 1, arched = false) {
    const glow = [0, 0, 0.2, 0.35, 0.48][Math.floor(roomHash(510 + e.index * 17, Math.round(y0 * 3), Math.round(s * 5)) * 5)], pw = w / panes;
    if (arched) {
      b.archedWallQuad(e, s - w / 2, s + w / 2, Y(y0), Y(y1), 0.05, C.frame);
      b.archedWallQuad(e, s - w / 2 + 0.08, s + w / 2 - 0.08, Y(y0) + 0.08, Y(y1) - 0.08, 0.08, C.glass, glow);
    } else {
      strip(e, s - w / 2, s + w / 2, y0, y1, C.frame, 0.05);
      for (let i = 0; i < panes; i++) strip(e, s - w / 2 + i * pw + 0.07, s - w / 2 + (i + 1) * pw - 0.07, y0 + 0.07, y1 - 0.07, C.glass, 0.08, glow);
    }
    strip(e, s - w / 2, s + w / 2, y0 + (y1 - y0) * 0.36, y0 + (y1 - y0) * 0.36 + 0.07, C.frame, 0.09);
    strip(e, s - w / 2 - 0.1, s + w / 2 + 0.1, y0 - 0.16, y0, C.creamBright, 0.09);
  }
  function balcony(e, s, y) {
    const at = (ds, yy, o) => { const x = e.ax + e.tx * (s + ds) + e.nx * o + cx, z = e.az + e.tz * (s + ds) + e.nz * o + cz; return [0.8585 * x - 0.5128 * z, yy, 0.5128 * x + 0.8585 * z]; };
    b.edgeBox(e, s - 1.05, s + 1.05, Y(y) - 0.2, Y(y), 0, 0.46, C.creamBright);
    for (const h of [0.12, 1.05]) { bar(C.frame, at(-1, y + h, 0.4), at(1, y + h, 0.4), 0.06); for (const k of [-1, 1]) bar(C.frame, at(k, y + h, 0.02), at(k, y + h, 0.4), 0.06); }
    for (let k = -1; k <= 1.01; k += 0.25) bar(C.frame, at(k, y, 0.4), at(k, y + 1.05, 0.4), 0.035);
  }
  // One column of openings. n: narrow, b: balcony doors, w: wide, p: narrow with a square window below, t: no ground window, g: stair glass
  function column(e, s, kind, top) {
    if (kind === 'g') {
      strip(e, s - 1.1, s + 1.1, 2.7, top - 1.2, C.frame, 0.05);
      for (let y = 2.8; y < top - 2; y += 1.53) for (const k of [-1.02, 0.04]) strip(e, s + k, s + k + 0.98, y, y + 1.43, C.glass, 0.08, 0.3);
      return;
    }
    ROWS.filter(y => y < top - 1.4).forEach((y, i) => {
      if (kind === 'b' && i < 5) { windowAt(e, s, y - 1.3, y + 0.83, 1.75, 2); balcony(e, s, y - 1.32); }
      else windowAt(e, s, y - 0.82, y + 0.83, kind === 'b' || kind === 'w' ? 1.75 : 1, kind === 'b' || kind === 'w' ? 2 : 1);
    });
    if (kind === 'n') windowAt(e, s, 2.85, 5.25, 1, 1, true);
    if (kind === 'p') windowAt(e, s, 3, 4.9, 1);
    if (kind === 'b') { strip(e, s - 1.1, s + 1.1, 2.6, 5.9, C.creamBright, 0.03); windowAt(e, s, 2.72, 5.2, 1.75, 2); }
    if (kind === 'w') { strip(e, s - 1.1, s + 1.1, 2.6, 5.3, C.creamBright, 0.03); windowAt(e, s, 2.8, 4.9, 1.75, 2); }
  }
  // look(e) returns { brick, pink, cols }: the top of the brick, the top of the pink, and [offset, kind] columns
  function mass(outline, top, look) {
    const edges = buildEdges(ringToLocal(outline.map(([u, v]) => W(u, v)), cx, cz));
    for (const e of edges) {
      const mx = (e.ax + e.bx) / 2 + cx, mz = (e.az + e.bz) / 2 + cz;
      e.U = 0.8585 * mx - 0.5128 * mz; e.V = 0.5128 * mx + 0.8585 * mz;
      e.NU = 0.8585 * e.nx - 0.5128 * e.nz; e.NV = 0.5128 * e.nx + 0.8585 * e.nz;
      const { brick = BELT, pink = 0, cols = [] } = look(e), p = Math.max(brick, pink);
      b.wallQuad(e, 0, e.len, Y(FOOT), Y(brick), 0, C.brick);
      b.wallQuad(e, 0, e.len, Y(brick), Y(p), 0, C.rose);
      b.wallQuad(e, 0, e.len, Y(p), Y(top), 0, C.cream);
      const a = e.startConvex ? -0.07 : 0.07, z = e.endConvex ? e.len + 0.07 : e.len - 0.07;
      for (const [y, h] of [[BELT, 0.28], [brick, 0.24], [2.5, 0.16], ...(top < 10 || brick === 6.65 ? [[3.45, 0.14]] : [])]) if (y < top - 0.3) b.edgeBox(e, a, z, Y(y) - h / 2, Y(y) + h / 2, 0, 0.07, C.creamBright);
      if (pink) b.edgeBox(e, a, z, Y(pink) - 0.09, Y(pink) + 0.09, 0, 0.07, C.creamBright);
      for (const y of ROWS) if (y - 1.45 > brick + 0.3 && y < top - 1.4) strip(e, 0, e.len, y - 1.48, y - 1.42, y < p ? C.roseLine : C.creamShade, 0.02);
      for (const [s, kind] of cols) column(e, e.len / 2 + s, kind, top);
    }
    return edges;
  }
  const BAY = { brick: 8.9, pink: 21.3 }, triple = d => [[-d, 'n'], [0, 'b'], [d, 'n']];
  const topEdges = mass(walls, EAVE - 0.3, e => {
    if (e.len < 0.7) return BAY; // the sides of a bay
    const west = e.NU < -0.9, court = e.NU > 0.9 && e.U < 250, south = e.NV > 0.9, back = e.NV < -0.9 && e.V > 240;
    if (west && e.U > 230) return e.V > 255 && e.U < 240 ? { brick: 6.65, cols: [[262.6 - e.V, 't']] } : {};
    if (west && e.U < 227.6) return { ...BAY, cols: triple(2.4) };
    if (court && e.U > 246.1) return { ...BAY, cols: triple(2.4) };
    if ((south && e.V > 264.7) || (back && e.V < 246.4)) return { ...BAY, cols: triple(2.3) };
    if (south && e.V > 264 && e.U < 250) return { ...BAY, cols: [[-1.65, 'w'], [1.65, 'w']] };
    if (south && e.V < 261) return { brick: 6.65, cols: [[e.U - 230.35, 't']] };
    if ((west || court) && e.V > 223 && e.V < 251) return { pink: 21.3, cols: e.len < 3 ? [] : court ? [[0, 'g']] : [[-1.35, 'w'], [1.35, 'w']] };
    if (west && e.len > 4) return { cols: [[0, 'p']] };
    if (back && e.len > 4) return { pink: 21.3, cols: [[0, 'w']] };
    return {};
  });
  for (const e of topEdges) b.edgeBox(e, e.startConvex ? -0.14 : 0.14, e.endConvex ? e.len + 0.14 : e.len - 0.14, Y(27.45), Y(27.85), 0, 0.14, C.creamBright);
  const flat = (ring, deck, top, look) => {
    const edges = mass(ring, top, look);
    b.ringCap(ringToLocal(ring.map(([u, v]) => W(u, v)), cx, cz), Y(deck), C.roofFlat);
    b.parapetCoping(edges, Y(deck), Y(top) - 0.15, 0.3, 0, top < 10 ? C.brick : C.cream, 0.3);
    b.parapetCoping(edges, Y(top) - 0.15, Y(top) + 0.04, 0.32, 0.1, C.creamBright, 0.3);
  };
  flat(north, 24.95, 26.08, e => ({ cols: e.NV < -0.9 && e.len > 5 ? [[-2.2, 'p'], [2.2, 'p']] : e.NU < -0.9 && e.len > 4 ? [[0, 'p']] : [] }));
  flat([...east, [262.67, 262.28]], 21.9, 23.05, e => (e.NV > 0.9 && e.V > 264 ? { brick: 8.9, pink: 18.4, cols: triple(2.3) }
    : { brick: 8.9, cols: e.NV > 0.9 && e.U > 268 ? [[0, 'n']] : e.NU > 0.9 && e.len > 9 ? [[-4, 'p'], [4, 'p']] : [] }));
  flat([...corner, [234.92, 260.6]], 5.5, 6.15, () => ({}));
  block(C.door, 234.05, 234.85, 1.2, 3.35, 263.9, 264.05);

  // 2. High roof: three hips that cut into each other, a small hip over each bay, brown gutters, plain roof boxes
  const hip = (u0, u1, v0, v1) => {
    const h = Math.min(u1 - u0, v1 - v0) / 2, y = EAVE + h * PITCH, a = [u0 + h, y, v0 + h], c = [u1 - h, y, v1 - h], q = (u, v) => [u, EAVE, v];
    const [k, m] = v1 - v0 > u1 - u0 ? [c, a] : [a, c], line = (...p) => bar(C.ridge, ...p, 0.2);
    quad(C.roofRed, q(u0, v0), q(u0, v1), k, a); quad(C.roofShade, q(u1, v0), q(u1, v1), c, m);
    quad(C.roofShade, q(u0, v0), q(u1, v0), m, a); quad(C.roofRed, q(u0, v1), q(u1, v1), c, k);
    line(a, c); line(a, q(u0, v0)); line(c, q(u1, v1)); line(m, q(u1, v0)); line(k, q(u0, v1));
  };
  hip(227.45, 246.4, 211.02, 261.1); hip(234.42, 259.55, 246.15, 264.95); hip(234.42, 263.17, 246.15, 262.78);
  const bayHip = (p, r, f, hex = C.roofRed) => { // f(t, s, y): t = depth behind the main eave
    const h = (r - p) / 2, y = EAVE + h * PITCH, m = (p + r) / 2, A = f(-0.5, p, EAVE), B = f(-0.5, r, EAVE), K = f(h - 0.5, m, y), M = f(h, m, y);
    tri(hex, A, B, K); quad(C.roofShade, A, K, M, f(0, p, EAVE)); quad(C.roofRed, B, K, M, f(0, r, EAVE));
    for (const q of [A, B, M]) bar(C.ridge, q, K, 0.2);
  };
  for (const [p, r] of WB) bayHip(p, r, (t, s, y) => [227.45 + t, y, s]);
  for (const [p, r] of EB) bayHip(p, r, (t, s, y) => [246.4 - t, y, s], C.roofShade);
  for (const [p, r] of [[234.42, 243.8], [250, 257.3]]) bayHip(p, r, (t, s, y) => [s, y, 264.95 - t]);
  bayHip(250, 257.3, (t, s, y) => [s, y, 246.15 + t], C.roofShade);
  eaves.forEach(([u, v], i) => {
    const j = (i + 1) % eaves.length, [p, r] = eaves[j], [wu, wv] = walls[i], [wp, wr] = walls[j], L = Math.hypot(p - u, r - v), n = dir((v - r) / L, (p - u) / L);
    quad(C.brown, [u, EAVE - 0.3, v], [p, EAVE - 0.3, r], [p, EAVE, r], [u, EAVE, v], n);
    quad(C.creamShade, [u, EAVE - 0.3, v], [p, EAVE - 0.3, r], [wp, EAVE - 0.3, wr], [wu, EAVE - 0.3, wv], [0, -1, 0]);
  });
  const roofBox = (u0, u1, v0, v1, deck, top) => {
    for (const [a, c, d, e] of [[u0, u1, v0, v0 + 0.3], [u0, u1, v1 - 0.3, v1], [u0, u0 + 0.3, v0 + 0.3, v1 - 0.3], [u1 - 0.3, u1, v0 + 0.3, v1 - 0.3]]) block(C.cream, a, c, 28.6, top, d, e);
    block(C.roofFlat, u0 + 0.3, u1 - 0.3, deck - 0.2, deck, v0 + 0.3, v1 - 0.3);
  };
  roofBox(239.8, 247.6, 247.9, 259.5, 33.45, 34.72); roofBox(233.9, 240, 213.9, 218.1, 32.28, 33.48); roofBox(257.7, 261.3, 250.9, 258.6, 31.7, 31.95);
  block(C.cream, 259.7, 260.5, 31.6, 33.88, 256.5, 257.4);
  for (const [, r] of WB) bar(C.brown, [227.83, FOOT, r - 0.36], [227.83, EAVE - 0.3, r - 0.36], 0.14);
  for (const [u, v] of [[235.3, 265.05], [257, 264.55], [234.8, 260.72]]) bar(C.brown, [u, v < 264 ? 5.5 : FOOT, v], [u, EAVE - 0.3, v], 0.14);

  // 3. Street terrace, three flights of steps, and the two-way ramp at the east end. Walkable parts: [u0, u1, v0, v1, level at
  //    the start, level at the end, axis of the slope]. The sidewalk of the game starts at v 266.4 to 266.9, so all ends before it.
  const T = 2.6, DECKS = [], RAILS = [];
  const deck = (u0, u1, v0, v1, ya = T, yb = T, axis = 'u', steps = 0) => {
    DECKS.push([u0, u1, v0, v1, ya, yb, axis]);
    if (steps) { for (let i = 0; i < steps; i++) block(C.brick, u0, u1, 1, ya + (yb - ya) * (i + 0.5) / steps, v0 + (v1 - v0) * i / steps, v0 + (v1 - v0) * (i + 1) / steps); return; }
    const c = [[u0, ya, v0], [u1, yb, v0], [u1, yb, v1], [u0, ya, v1]], out = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    quad(C.paving, ...c);
    c.forEach((p, i) => { const q = c[(i + 1) % 4], n = dir(...out[i]), lo = ([u, y, v], d) => [u, y - d, v], at = o => [p, q].map(([u, y, v]) => [u + out[i][0] * o, y, v + out[i][1] * o]);
      quad(C.brick, [p[0], FOOT, p[2]], [q[0], FOOT, q[2]], q, p, n);
      const [f, g] = at(0.02); quad(C.creamBright, lo(f, 0.16), lo(g, 0.16), g, f, n); });
  };
  const rail = (a, c, hex = C.frame, from = 0) => { // `from`: the player can pass the first metres, so that the landings stay open
    const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / (hex === C.frame ? 0.25 : 1.6))), at = (k, h) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k + h, a[2] + (c[2] - a[2]) * k];
    for (const h of hex === C.frame ? [0.12, 1] : [0.5, 0.95]) bar(hex, at(0, h), at(1, h), 0.055);
    for (let i = 0; i <= n; i++) bar(hex, at(i / n, 0), at(i / n, 1), i % 5 && hex === C.frame ? 0.03 : 0.055);
    RAILS.push([Math.min(a[0], c[0]), Math.max(a[0], c[0]), Math.min(a[2], c[2]) + from, Math.max(a[2], c[2])]);
  };
  deck(235, 238.35, 264, 265.75); deck(240.25, 252.7, 264, 265.75); deck(254.6, 259.2, 264, 265.75);
  for (const u of [238.35, 252.7]) {
    deck(u, u + 1.9, 264, 265.3); deck(u, u + 1.9, 265.3, 266.55, T, 1.35, 'v', 6);
    for (const k of [0.06, 1.84]) rail([u + k, T, 265.3], [u + k, 1.35, 266.53], C.frame, 0.45);
  }
  deck(259.2, 261.6, 262, 264.9); deck(259.6, 261.6, 264.9, 266.3, T, 1.35, 'v', 6);
  deck(261.6, 267.2, 262, 266.3); deck(267.2, 278.6, 264.9, 266.3, T, 1.42); deck(267.2, 278.6, 262.5, 264.9); deck(276.8, 278.6, 261.3, 262.5);
  for (const k of [259.66, 261.54]) rail([k, T, 264.95], [k, 1.35, 266.28], C.frame, 0.45);
  rail([261.66, T, 266.24], [267.2, T, 266.24]); rail([267.2, T, 266.24], [278.5, 1.43, 266.24], C.pipe); rail([269.8, T, 264.84], [278.54, T, 264.84]);
  rail([278.54, T, 261.6], [278.54, T, 264.84]); rail([272.5, T, 262.56], [276.8, T, 262.56]);
  // Porch in the recess: glazed doors and a small red roof on two posts
  block(C.frame, 259.6, 261.5, T, 4.9, 262.25, 262.36); for (const u of [259.7, 260.6]) block(C.glass, u, u + 0.8, T + 0.1, 4.8, 262.3, 262.4);
  quad(C.roofRed, [259.1, 6.6, 262.35], [261.95, 6.6, 262.35], [261.95, 5.6, 265.1], [259.1, 5.6, 265.1]);
  block(C.brown, 259.1, 261.95, 5.42, 5.59, 262.3, 265.1); for (const u of [259.3, 261.75]) bar(C.brown, [u, T, 264.8], [u, 5.4, 264.8], 0.16);
  for (const [p, r] of [[215.5, 224], [225, 236.5], [238, 246], [247, 258]]) block(C.hedge, 226.3, 227.1, 1, 2.75, p, r);

  const mesh = b.finish(cx, yBase, cz);
  const solid = [];
  for (const p of walls) {
    solid.push(p);
    if (p === walls[17]) solid.push(...corner);
    if (Math.abs(p[0] - 259.05) < 0.01 && p[1] < 263) solid.push(...east);
  }
  mesh.userData.collide = [[...solid, ...north].map(([u, v]) => W(u, v))];
  mesh.userData.open = true; // the walls follow the LiDAR, not the map outline, and reach below the ground themselves
  const level = ([u0, u1, v0, v1, ya, yb, axis], u, v) => ya + (yb - ya) * Math.min(1, Math.max(0, axis === 'u' ? (u - u0) / (u1 - u0) : (v - v0) / (v1 - v0)));
  const toUV = (x, z) => [0.8585 * x - 0.5128 * z, 0.5128 * x + 0.8585 * z];
  mesh.userData.floorAt = (x, z, y = Infinity) => {
    const [u, v] = toUV(x, z); let h = -Infinity;
    for (const d of DECKS) if (u >= d[0] && u <= d[1] && v >= d[2] && v <= d[3]) { const l = level(d, u, v); if (l <= y + 0.6) h = Math.max(h, l); }
    return h;
  };
  mesh.userData.resolveCollision = (pos, r) => {
    let [u, v] = toUV(pos.x, pos.z);
    if (u < 225 || u > 280 || v < 214 || v > 268 || pos.y > 4.5) return;
    const push = (u0, u1, v0, v1) => {
      const d = [u - u0 + r, u1 + r - u, v - v0 + r, v1 + r - v], m = Math.min(...d);
      if (m <= 0) return;
      if (m === d[0]) u = u0 - r; else if (m === d[1]) u = u1 + r; else if (m === d[2]) v = v0 - r; else v = v1 + r;
    };
    for (const d of DECKS) if (pos.y < level(d, u, v) - 0.5) push(...d);
    for (const q of RAILS) push(...q);
    push(226.3, 227.1, 215.5, 258);
    [pos.x, pos.z] = W(u, v);
  };
  return mesh;
}

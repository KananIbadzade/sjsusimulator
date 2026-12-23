// landmarks/campus_village_c.js: SJSU Campus Village C / The Suites (OSM w25774740)
//
// 7-story L-shaped Phase 1 Niles Bolton residential hall (eave 25.55 m, ridge 30.30 m world Y) with a lower 5-story
// flat-roofed cream south end pavilion (deck 21.78 m, parapet 23.01 m), inner-junction flat-roofed mechanical penthouse
// (deck 30.80 m, parapet 31.85 m), south roof square cupola (top 29.55 m), terracotta-red hipped standing-seam metal
// roofs with cross-hips and triangular dormers, 2-story deep red brick base with arched 2nd-floor windows and continuous
// sloping foundation plinth, 4 dusty terracotta-rose mid stories, 7th-floor warm cream attic band, full-height blue-grey
// glazed stairwell/lounge bays, curved courtyard corner entry portico, and west entry ramp beside the road descending
// north toward CV2.
//
// Sources seen:
//   - Overhead: local data-images/main-campus/CVC/campus-village-c.jpg & CV2/campus-village-2.jpg
//   - Ground (Wikimedia Commons, Category:Campus Village Building C):
//       * File:Residence Hall (2529554643).jpg (NW corner, north Paseo facade, west sloping facade & service door)
//       * File:Sjsu freshmen dorm.JPG (inner courtyard, north wing courtyard facade, curved corner portico & glazed bays)
//   - Ground (south pavilion & west entry):
//       * local data-images/main-campus/CVB/clock-tower-plaza.jpg (Building C Residence Hall 5-story south pavilion)
//       * Niles Bolton Associates portfolio photo SanJoseStateUniversity_02.jpg (west wing + 5-story south pavilion + ramp)
//   - Measured (USGS 3DEP CA_SantaClaraCounty_2020 LiDAR, cached):
//       * Main eaves 25.49–25.68 m, roof pitch 0.475, ridges 30.26–30.32 m world Y
//       * Inner-junction penthouse U=[235.9, 246.0] V=[108.5, 119.1], deck 30.75 m, parapet 31.85 m
//       * South cupola U=[234.6, 238.4] V=[151.8, 155.3], top 29.55 m
//       * South 5-story pavilion deck 21.78 m, parapet 23.01 m
//       * Ground: courtyard 2.74 m, south plaza 2.42 m, sloping north along west road to 0.94 m at NW corner, north Paseo 0.98–1.10 m
//   - Inferred: north facade stairwell slot spacing mirrors the courtyard north-wing bays; east face of the 5-story
//     south pavilion mirrors its south/west window spacing; east-end proud bay windows mirror the main wing bays.
//
// Exports a single merged non-indexed THREE.Mesh (1 draw call, <= 20,000 triangles) sharing solidMaterial(true).

// Exact SJSU Campus Village (CVA/CVB/CVC) campus-grid frame: +U = ENE, +V = SSE (metres)
const CA = 0.8585;
const SA = 0.5128;
const ROT_UV = Math.atan2(SA, CA); // box rotation matching W(u, v)

function W(u, v) {
  return [CA * u + SA * v, -SA * u + CA * v];
}

function toUV(x, z) {
  return [CA * x - SA * z, SA * x + CA * z];
}

function roomHash(seed, floor, bay) {
  let h = (seed * 374761393 + floor * 668265263 + bay * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function ringToLocal(raw, cx, cz) {
  const world = typeof raw[0] === 'number'
    ? Array.from({ length: raw.length / 2 }, (_, i) => [raw[i * 2], raw[i * 2 + 1]])
    : raw;
  const pts = world.map(([x, z]) => [x - cx, z - cz]);
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    area += ax * bz - bx * az;
  }
  if (area < 0) pts.reverse();
  return pts;
}

function buildEdges(pts, cx, cz) {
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
    const [aU, aV] = toUV(ax + cx, az + cz);
    const [bU, bV] = toUV(bx + cx, bz + cz);
    const [nU, nV] = toUV(nx, nz);
    edges.push({
      index: i, ax, az, bx, bz, len, tx, tz, nx, nz,
      aU, aV, bU, bV, mU: (aU + bU) * 0.5, mV: (aV + bV) * 0.5, nU, nV,
      rotY: Math.atan2(-tz, tx),
      startConvex: convex[i],
      endConvex: convex[j],
    });
  }
  return edges;
}

function createBuilder(THREE, paint, mergeGeometries, material, cx, cz, yBase) {
  const buckets = new Map();
  const Y = y => y - yBase;
  const P = (u, y, v) => { const [x, z] = W(u, v); return [x - cx, Y(y), z - cz]; };
  const dir = (u, v) => { const [x, z] = W(u, v); return [x, 0, z]; };

  function bucket(hex, glow = 0) {
    const g = Math.round(glow * 100) / 100;
    const key = `${hex}|${g}`;
    let entry = buckets.get(key);
    if (!entry) { entry = { hex, glow: g, pos: [] }; buckets.set(key, entry); }
    return entry.pos;
  }

  function pushTri(arr, ax, ay, az, bx, by, bz, cx_, cy_, cz_) {
    arr.push(ax, ay, az, bx, by, bz, cx_, cy_, cz_);
  }

  function pushFaceTri(arr, a, b, c, tnx, tny, tnz) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const crx = e1y * e2z - e1z * e2y;
    const cry = e1z * e2x - e1x * e2z;
    const crz = e1x * e2y - e1y * e2x;
    if (crx * tnx + cry * tny + crz * tnz >= 0) {
      pushTri(arr, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    } else {
      pushTri(arr, a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
    }
  }

  const tri = (hex, a, b, c, n = [0, 1, 0], glow = 0) => pushFaceTri(bucket(hex, glow), P(...a), P(...b), P(...c), ...n);
  const quad = (hex, a, b, c, d, n = [0, 1, 0], glow = 0) => { tri(hex, a, b, c, n, glow); tri(hex, a, c, d, n, glow); };

  function boxLocal(lx, ly, lz, w, h, d, rotY, hex, glow = 0, skipBottom = false) {
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
    const c = Math.cos(rotY), s = Math.sin(rotY);
    const p = (x, y, z) => [lx + x * c + z * s, ly + y, lz - x * s + z * c];
    const v000 = p(-hx, -hy, -hz), v100 = p(hx, -hy, -hz);
    const v110 = p(hx, hy, -hz),   v010 = p(-hx, hy, -hz);
    const v001 = p(-hx, -hy, hz),  v101 = p(hx, -hy, hz);
    const v111 = p(hx, hy, hz),    v011 = p(-hx, hy, hz);
    const arr = bucket(hex, glow);
    const q = (a, b, r, t) => {
      pushTri(arr, a[0], a[1], a[2], b[0], b[1], b[2], r[0], r[1], r[2]);
      pushTri(arr, a[0], a[1], a[2], r[0], r[1], r[2], t[0], t[1], t[2]);
    };
    q(v101, v100, v110, v111); // +X
    q(v000, v001, v011, v010); // -X
    q(v011, v111, v110, v010); // +Y
    if (!skipBottom) q(v000, v100, v101, v001); // -Y
    q(v001, v101, v111, v011); // +Z
    q(v100, v000, v010, v110); // -Z
  }

  function block(hex, u0, u1, y0, y1, v0, v1, glow = 0, skipBottom = false) {
    const [lx, , lz] = P((u0 + u1) * 0.5, 0, (v0 + v1) * 0.5);
    boxLocal(lx, Y((y0 + y1) * 0.5), lz, u1 - u0, y1 - y0, v1 - v0, ROT_UV, hex, glow, skipBottom);
  }

  function wallQuad(e, s0, s1, y0, y1, out, hex, glow = 0) {
    if (s1 - s0 <= 0.01 || y1 - y0 <= 0.01) return;
    const ox = e.nx * out, oz = e.nz * out;
    const x0 = e.ax + e.tx * s0 + ox, z0 = e.az + e.tz * s0 + oz;
    const x1 = e.ax + e.tx * s1 + ox, z1 = e.az + e.tz * s1 + oz;
    const yy0 = Y(y0), yy1 = Y(y1);
    const arr = bucket(hex, glow);
    pushTri(arr, x0, yy0, z0, x0, yy1, z0, x1, yy1, z1);
    pushTri(arr, x0, yy0, z0, x1, yy1, z1, x1, yy0, z1);
  }

  function edgeBox(e, s0, s1, y0, y1, out0, out1, hex, glow = 0, skipBottom = false) {
    const w = s1 - s0, h = y1 - y0, d = out1 - out0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const sm = (s0 + s1) * 0.5, om = (out0 + out1) * 0.5;
    boxLocal(e.ax + e.tx * sm + e.nx * om, Y((y0 + y1) * 0.5), e.az + e.tz * sm + e.nz * om, w, h, d, e.rotY, hex, glow, skipBottom);
  }

  // Semicircular arched wall quad (used for CVC's 2nd-floor brick arched windows & south pavilion ground arches)
  function archedWallQuad(e, s0, s1, y0, y1, out, hex, glow = 0) {
    const w = s1 - s0, h = y1 - y0;
    if (w <= 0.04 || h <= 0.04) return;
    const r = Math.min(w * 0.5, h * 0.45);
    const ySpring = y1 - r;
    wallQuad(e, s0, s1, y0, ySpring, out, hex, glow);
    const sm = (s0 + s1) * 0.5;
    const ox = e.nx * out, oz = e.nz * out;
    const pt = (s, y) => [e.ax + e.tx * s + ox, Y(y), e.az + e.tz * s + oz];
    const center = pt(sm, ySpring);
    const arr = bucket(hex, glow);
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const a0 = Math.PI * (1 - i / segs);
      const a1 = Math.PI * (1 - (i + 1) / segs);
      const p0 = pt(sm + Math.cos(a0) * (w * 0.5), ySpring + Math.sin(a0) * r);
      const p1 = pt(sm + Math.cos(a1) * (w * 0.5), ySpring + Math.sin(a1) * r);
      pushFaceTri(arr, center, p0, p1, e.nx, 0, e.nz);
    }
  }

  // Square bar between two world-UV points (for ridges, hips, gutters, downspouts, railings)
  function bar(hex, a, c, w = 0.06) {
    const A = new THREE.Vector3(...P(...a));
    const D = new THREE.Vector3(...P(...c));
    const d = D.clone().sub(A);
    if (d.lengthSq() < 1e-6) return;
    d.normalize();
    const p = new THREE.Vector3(d.z, 0, -d.x);
    if (p.lengthSq() < 0.01) p.set(...dir(1, 0));
    p.normalize();
    const q = p.clone().cross(d);
    const arr = bucket(hex, 0);
    for (const [m, n] of [[p, q], [q, p], [p.clone().negate(), q], [q.clone().negate(), p]]) {
      const at = (o, k) => o.clone().addScaledVector(m, w * 0.5).addScaledVector(n, k * w * 0.5).toArray();
      pushFaceTri(arr, at(A, -1), at(A, 1), at(D, 1), m.x, m.y, m.z);
      pushFaceTri(arr, at(A, -1), at(D, 1), at(D, -1), m.x, m.y, m.z);
    }
  }

  function cyl(u, v, y0, y1, rTop, rBot, segs, hex, glow = 0) {
    if (y1 - y0 <= 0.01) return;
    const [lx, , lz] = P(u, 0, v);
    const yy0 = Y(y0), yy1 = Y(y1);
    const arr = bucket(hex, glow);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b0 = [lx + c0 * rBot, yy0, lz + s0 * rBot];
      const b1 = [lx + c1 * rBot, yy0, lz + s1 * rBot];
      const t0 = [lx + c0 * rTop, yy1, lz + s0 * rTop];
      const t1 = [lx + c1 * rTop, yy1, lz + s1 * rTop];
      const mnX = (c0 + c1) * 0.5, mnZ = (s0 + s1) * 0.5;
      pushFaceTri(arr, b0, b1, t1, mnX, 0, mnZ);
      pushFaceTri(arr, b0, t1, t0, mnX, 0, mnZ);
      if (rTop > 0.005) pushFaceTri(arr, [lx, yy1, lz], t0, t1, 0, 1, 0);
    }
  }

  function ringCapUV(uvPts, y, hex) {
    const pts = ringToLocal(uvPts.map(([u, v]) => W(u, v)), cx, cz);
    const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    const yy = Y(y);
    const arr = bucket(hex, 0);
    for (const [i0, i1, i2] of tris) {
      const a = pts[i0], b = pts[i1], c = pts[i2];
      const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if (ny >= 0) pushTri(arr, a[0], yy, a[1], b[0], yy, b[1], c[0], yy, c[1]);
      else pushTri(arr, a[0], yy, a[1], c[0], yy, c[1], b[0], yy, b[1]);
    }
  }

  function finish() {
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
    mesh.position.set(cx, yBase, cz);
    return mesh;
  }

  return { Y, P, dir, tri, quad, block, wallQuad, edgeBox, archedWallQuad, bar, cyl, ringCapUV, finish };
}

export default function campusVillageC({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const raw = building.rings[0];
  const worldPts = typeof raw[0] === 'number'
    ? Array.from({ length: raw.length / 2 }, (_, i) => [raw[i * 2], raw[i * 2 + 1]])
    : raw;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of worldPts) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  const cx = building.box ? (building.box[0] + building.box[2]) * 0.5 : (x0 + x1) * 0.5;
  const cz = building.box ? (building.box[1] + building.box[3]) * 0.5 : (z0 + z1) * 0.5;
  const yBase = building.base || 0;

  const b = createBuilder(THREE, paint, mergeGeometries, material, cx, cz, yBase);

  // Palette harmonised with Phase 1 siblings CVA & CVB and verified against Wikimedia & Niles Bolton photos
  const C = {
    brick: '#894436',         // 2-story deep red brick base & continuous sloping foundation plinth
    rose: '#c59282',          // dusty terracotta-rose mid GFRC panels (floors 3–6)
    roseLine: '#b17f70',      // crisp horizontal precast panel joints
    cream: '#e1d2b8',         // warm cream GFRC (floor 7 attic, 5-story south pavilion, penthouse)
    creamBright: '#ede2cd',   // projecting cornices, belt courses, sills, coping
    creamShade: '#c8b89e',    // cornice soffits & recessed shadow trim
    glass: '#2f4554',         // dark residential suite glass
    stairGlass: '#395d74',    // blue-grey full-height glazed stairwell/atrium bays
    lobbyGlass: '#263d4d',    // ground-floor entrance & lobby doors
    frame: '#25373a',         // dark forest-charcoal aluminum window frames & railings
    brown: '#4d3730',         // rain gutters, downspouts, NW service door
    roofRed: '#964e48',       // terracotta-burgundy standing-seam metal roof (sunlit slopes)
    roofShade: '#76393a',     // shaded roof slopes (adds crisp 3D facet readability from above)
    ridge: '#a75f59',         // ridge & hip cap trim
    roofFlat: '#8f8a83',      // flat grey membrane decks (south pavilion, penthouse, cupola)
    paving: '#ccc6bb',        // west entry landing & ADA ramp deck
    shrub: '#3b5d31',         // terrain-hugging foundation shrubs
    shrubLit: '#4e733f',
  };

  // World-Y architectural levels (measured from 2020 LiDAR + photo proportions)
  const FOOT = 0.0;           // well below lowest NW ground (0.94 m) so no wall ever floats
  const SILL1 = 3.25;         // continuous cream water-table belt below 1st-floor windows
  const BELT1 = 6.10;         // cream belt between Floor 1 & Floor 2 (and brick top on 5-story south pavilion)
  const BRICK_TOP = 9.35;     // projecting cream cornice atop 2-story brick on 7-story L-wing
  const MID_H = 3.05;         // floors 3..6 height (4 stories -> 9.35 .. 21.55)
  const ATTIC_BOT = 21.55;    // bottom of cream 7th-floor attic band
  const EAVE = 25.55;         // main L-wing roof eave (LiDAR: 25.49–25.68 m)
  const RIDGE = 30.30;        // main L-wing roof ridge (LiDAR: 30.26–30.32 m, pitch 0.475)
  const PAV_DECK = 21.78;     // south 5-story pavilion flat roof deck (LiDAR: 21.78 m)
  const PAV_TOP = 23.01;      // south 5-story pavilion parapet top (LiDAR: 23.01 m)

  // Clean UV outlines fitted directly to the 30-vertex OSM footprint (aligned to exact campus grid)
  // 1. Main 7-story L-wing (V = 99.15 .. 152.45, U = 226.10 .. 288.15)
  const mainRingUV = [
    [226.10, 100.82], [234.34, 100.82], [234.34, 99.15], [285.88, 99.15],
    [285.88, 102.59], [288.15, 102.59], [288.15, 110.64], [285.88, 110.64],
    [285.88, 119.28], [245.97, 119.28], [245.50, 143.69], [246.03, 143.69],
    [246.03, 152.43], [226.12, 152.43], [226.12, 143.61], [226.61, 143.61],
    [226.12, 127.18], [226.62, 127.18], [226.12, 110.92], [226.60, 110.92],
  ];

  // 2. Recessed 5-story link notch between main wing and south pavilion (V = 152.43 .. 153.76)
  const linkRingUV = [
    [228.70, 152.43], [243.26, 152.43], [243.26, 153.76], [228.70, 153.76],
  ];

  // 3. Lower 5-story flat-roofed cream South End Pavilion (V = 153.76 .. 162.74)
  const pavRingUV = [
    [227.15, 153.76], [244.95, 153.76], [244.45, 162.74], [237.55, 162.74],
    [237.55, 162.18], [233.90, 162.18], [233.90, 162.74], [227.68, 162.74],
  ];

  // Helper: convert UV ring to local edges
  const edgesOf = uvRing => buildEdges(ringToLocal(uvRing.map(([u, v]) => W(u, v)), cx, cz), cx, cz);

  // Helper: position s along an edge from a world U or V coordinate
  const sFromU = (e, u) => {
    const d = e.bU - e.aU;
    return Math.abs(d) > 0.05 ? ((u - e.aU) / d) * e.len : e.len * 0.5;
  };
  const sFromV = (e, v) => {
    const d = e.bV - e.aV;
    return Math.abs(d) > 0.05 ? ((v - e.aV) / d) * e.len : e.len * 0.5;
  };

  // Helper: dark-green-framed rectangular or semicircular-arched residential window with cream sill
  function drawWindow(e, s, y0, y1, w, opts = {}) {
    const { arched = false, panes = 1, seed = 300, sill = true, glowOverride = null } = opts;
    if (s - w * 0.5 < 0.12 || s + w * 0.5 > e.len - 0.12) return;
    const hv = roomHash(seed + e.index * 19, Math.round(y0 * 2), Math.round(s * 3));
    const glow = glowOverride !== null ? glowOverride : (hv > 0.68 ? 0.48 : hv > 0.45 ? 0.28 : 0.0);
    const frameW = 0.08;
    if (arched) {
      b.archedWallQuad(e, s - w * 0.5, s + w * 0.5, y0, y1, 0.045, C.frame);
      b.archedWallQuad(e, s - w * 0.5 + frameW, s + w * 0.5 - frameW, y0 + frameW, y1 - frameW, 0.068, C.glass, glow);
      // Horizontal transom mullion bar at arch springline
      const yTransom = y1 - Math.min(w * 0.5, (y1 - y0) * 0.45);
      b.wallQuad(e, s - w * 0.5 + 0.04, s + w * 0.5 - 0.04, yTransom - 0.04, yTransom + 0.04, 0.078, C.frame);
    } else {
      b.wallQuad(e, s - w * 0.5, s + w * 0.5, y0, y1, 0.045, C.frame);
      const pw = (w - frameW * (panes + 1)) / panes;
      for (let i = 0; i < panes; i++) {
        const ps0 = s - w * 0.5 + frameW + i * (pw + frameW);
        b.wallQuad(e, ps0, ps0 + pw, y0 + frameW, y1 - frameW, 0.068, C.glass, glow);
      }
      // Subtle lower operable sash bar
      const yBar = y0 + (y1 - y0) * 0.34;
      b.wallQuad(e, s - w * 0.5 + 0.04, s + w * 0.5 - 0.04, yBar - 0.035, yBar + 0.035, 0.078, C.frame);
    }
    if (sill) {
      b.edgeBox(e, s - w * 0.5 - 0.09, s + w * 0.5 + 0.09, y0 - 0.14, y0 + 0.02, 0.0, 0.10, C.creamBright);
    }
  }

  // Helper: full-height blue-grey glazed stairwell / lounge curtain wall (Floors 2..7 on main wing!)
  function drawGlazedBay(e, s, w, yBot, yTop, panes = 2, addGroundWindow = true) {
    if (s - w * 0.5 < 0.1 || s + w * 0.5 > e.len - 0.1) return;
    // Frame surround
    b.wallQuad(e, s - w * 0.5 - 0.08, s + w * 0.5 + 0.08, yBot, yTop, 0.048, C.frame);
    // Glazed curtain backing
    b.wallQuad(e, s - w * 0.5, s + w * 0.5, yBot + 0.06, yTop - 0.06, 0.070, C.stairGlass, 0.44);
    // Vertical mullions
    for (let i = 1; i < panes; i++) {
      const ms = s - w * 0.5 + (w * i) / panes;
      b.wallQuad(e, ms - 0.045, ms + 0.045, yBot + 0.05, yTop - 0.05, 0.082, C.frame);
    }
    // Horizontal floor spandrels & intermediate transom bars
    for (let y = yBot; y < yTop - 0.5; y += 1.52) {
      const thick = Math.abs((y - BRICK_TOP) % MID_H) < 0.4 ? 0.08 : 0.045;
      b.wallQuad(e, s - w * 0.5, s + w * 0.5, y - thick, y + thick, 0.082, C.frame);
    }
    // 1st-floor brick rectangular window centered beneath the stairwell bay (seen in Wikimedia photos!)
    if (addGroundWindow && yBot >= BELT1 - 0.2) {
      drawWindow(e, s, 3.50, 5.55, Math.min(w * 0.85, 1.55), { panes: Math.min(2, panes), seed: 420 });
    }
  }

  // Helper: regular 7-story column of residential windows (Floor 1 rect brick, Floor 2 arched brick, Floors 3–6 rose, Floor 7 cream)
  function drawMainColumn(e, s, seed = 310, skipFloor1 = false) {
    if (!skipFloor1) drawWindow(e, s, 3.50, 5.55, 1.24, { panes: 1, seed });
    drawWindow(e, s, 6.62, 8.82, 1.30, { arched: true, seed: seed + 1 });
    for (let fl = 0; fl < 4; fl++) {
      const fy = BRICK_TOP + fl * MID_H;
      drawWindow(e, s, fy + 0.62, fy + 2.38, 1.06, { panes: 1, seed: seed + fl * 7 });
    }
    // Floor 7 cream attic window (taller & slightly wider, matching all ground photos)
    drawWindow(e, s, ATTIC_BOT + 0.58, 24.48, 1.32, { panes: 2, seed: seed + 53 });
  }

  // =========================================================================
  // 1. MAIN 7-STORY L-WING SHELL, BELTS, CORNICE & FACADE ARTICULATION
  // =========================================================================
  const mainEdges = edgesOf(mainRingUV);
  b.ringCapUV(mainRingUV, EAVE - 0.15, C.roofFlat);

  for (const e of mainEdges) {
    // Base wall layers: continuous brick down to world Y = 0.0, 4 rose floors, cream 7th floor
    b.wallQuad(e, 0, e.len, FOOT, BRICK_TOP, 0, C.brick);
    b.wallQuad(e, 0, e.len, BRICK_TOP, ATTIC_BOT, 0, C.rose);
    b.wallQuad(e, 0, e.len, ATTIC_BOT, EAVE - 0.25, 0, C.cream);

    // Horizontal stone belts & GFRC panel joints (omit on hidden south join face at V = 152.43 inside the link)
    const isSouthEndHidden = e.nV > 0.8 && Math.abs(e.mV - 152.43) < 0.3;
    const a = e.startConvex ? -0.10 : 0.06;
    const z = e.endConvex ? e.len + 0.10 : e.len - 0.06;
    if (e.len > 0.25) {
      // Water-table belt at Floor 1 sill level (runs level into the sloping west lawn!)
      b.edgeBox(e, a, z, SILL1 - 0.12, SILL1 + 0.12, 0, 0.08, C.creamBright);
      // Mid-brick belt between Floor 1 & Floor 2
      b.edgeBox(e, a, z, BELT1 - 0.13, BELT1 + 0.13, 0, 0.09, C.creamBright);
      // Projecting cornice atop 2-story brick base
      b.edgeBox(e, a, z, BRICK_TOP - 0.16, BRICK_TOP + 0.16, 0, 0.16, C.creamBright);
      // Precast horizontal floor joint lines across Floors 3–6
      for (let fl = 1; fl < 4; fl++) {
        const fy = BRICK_TOP + fl * MID_H;
        b.wallQuad(e, 0.02, e.len - 0.02, fy - 0.04, fy + 0.04, 0.022, C.roseLine);
      }
      // Cream string course below Floor 7 attic story
      b.edgeBox(e, a, z, ATTIC_BOT - 0.11, ATTIC_BOT + 0.11, 0, 0.12, C.creamBright);
      // Projecting cream eaves cornice + brown rain gutter fascia + soffit
      const ca0 = e.startConvex ? -0.50 : 0.35;
      const ca1 = e.endConvex ? e.len + 0.50 : e.len - 0.35;
      if (ca1 - ca0 > 0.6) {
        b.edgeBox(e, ca0, ca1, EAVE - 0.65, EAVE - 0.34, 0, 0.24, C.creamShade);
        b.edgeBox(e, ca0, ca1, EAVE - 0.34, EAVE - 0.20, 0, 0.50, C.creamBright);
        b.edgeBox(e, ca0, ca1, EAVE - 0.22, EAVE + 0.04, 0.34, 0.54, C.brown);
      }
    }

    if (isSouthEndHidden || e.len < 2.2) continue;

    // --- A. COURTYARD SOUTH FACE OF NORTH WING (V = 119.28, U = 285.88 -> 245.97, length 39.9 m) ---
    // Exact bay rhythm verified from Wikimedia Sjsu_freshmen_dorm.JPG + campus-village-c.jpg:
    //   wide atrium glass (U=248.3), 2 cols (252.8, 255.8), stair glass (259.2), 4 cols (262.5..272.4),
    //   stair glass (275.8), 2 cols (279.6, 283.0)
    if (e.nV > 0.8 && Math.abs(e.mV - 119.28) < 0.4) {
      drawGlazedBay(e, sFromU(e, 248.4), 3.7, BELT1 + 0.35, 24.55, 4, false); // wide corner atrium above curved portico
      for (const u of [252.7, 255.8]) drawMainColumn(e, sFromU(e, u), 311);
      drawGlazedBay(e, sFromU(e, 259.2), 2.15, BELT1 + 0.15, 24.55, 2, true);
      for (const u of [262.6, 265.9, 269.2, 272.5]) drawMainColumn(e, sFromU(e, u), 312);
      drawGlazedBay(e, sFromU(e, 275.8), 2.15, BELT1 + 0.15, 24.55, 2, true);
      for (const u of [279.6, 283.1]) drawMainColumn(e, sFromU(e, u), 313);
      continue;
    }

    // --- B. NORTH FACE OF NORTH WING (Paseo de San Carlos, V = 99.15 & 100.82) ---
    if (e.nV < -0.8 && Math.abs(e.mV - 100.82) < 0.4) {
      // NW corner stepped bay (U = 226.10..234.34, length 8.24 m): 2 columns (seen in Wikimedia NW photo!)
      for (const u of [228.5, 232.0]) drawMainColumn(e, sFromU(e, u), 320);
      continue;
    }
    if (e.nV < -0.8 && Math.abs(e.mV - 99.15) < 0.4) {
      // Main Paseo facade (U = 234.34..285.88, length 51.54 m): mirrors courtyard stairwells + regular dorm bays
      for (const u of [236.8, 240.1, 243.4, 246.7, 250.0, 253.3, 256.2]) drawMainColumn(e, sFromU(e, u), 321);
      drawGlazedBay(e, sFromU(e, 259.2), 2.15, BELT1 + 0.15, 24.55, 2, true);
      for (const u of [262.6, 265.9, 269.2, 272.5]) drawMainColumn(e, sFromU(e, u), 322);
      drawGlazedBay(e, sFromU(e, 275.8), 2.15, BELT1 + 0.15, 24.55, 2, true);
      for (const u of [279.5, 283.0]) drawMainColumn(e, sFromU(e, u), 323);
      continue;
    }

    // --- C. EAST END OF NORTH WING (U = 285.88 & proud center bay U = 288.15) ---
    if (e.nU > 0.8 && e.mU > 284) {
      if (e.len > 7.5 && e.mV < 111) {
        // Proud central east bay (V = 102.59..110.64)
        for (const v of [104.8, 108.4]) drawMainColumn(e, sFromV(e, v), 330);
      } else if (e.len > 7.5) {
        // South east return (V = 110.64..119.28)
        for (const v of [113.0, 116.8]) drawMainColumn(e, sFromV(e, v), 331);
      } else if (e.len > 2.5) {
        // North east return (V = 99.15..102.59)
        drawMainColumn(e, e.len * 0.5, 332);
      }
      continue;
    }

    // --- D. WEST FACADE OF WEST WING (facing road descending north toward CV2, U ≈ 226.1..226.6) ---
    // Exact bay rhythm verified from Wikimedia NW photo, Niles Bolton photo & CV2 overhead:
    //   NW end (V=100.8..110.9): 2 cols + 1st glazed bay right before jog
    //   Mid-north (V=110.9..127.2): 4 cols + 2nd glazed bay right before jog
    //   Mid-south (V=127.2..143.6): 4 cols + 3rd glazed bay right before jog
    //   South end (V=143.6..152.4): 2 cols before the 5-story cream south pavilion!
    if (e.nU < -0.8 && e.mU < 228) {
      if (e.mV < 111) {
        // NW segment V = 110.92 -> 100.82 (10.1 m)
        for (const v of [103.3, 106.5]) drawMainColumn(e, sFromV(e, v), 340);
        drawGlazedBay(e, sFromV(e, 109.5), 2.10, BELT1 + 0.15, 24.55, 2, true);
        // Dark brown ground-level service door tucked into tall NW brick plinth (seen in Wikimedia NW photo!)
        const sDoor = sFromV(e, 101.9);
        b.wallQuad(e, sDoor - 0.65, sDoor + 0.65, 0.85, 3.05, 0.045, C.frame);
        b.wallQuad(e, sDoor - 0.55, sDoor + 0.55, 0.92, 2.98, 0.065, C.brown);
      } else if (e.mV < 127.5) {
        // Mid-north segment V = 127.18 -> 110.92 (16.3 m)
        for (const v of [113.4, 116.6, 119.8, 123.0]) drawMainColumn(e, sFromV(e, v), 341);
        drawGlazedBay(e, sFromV(e, 125.9), 2.10, BELT1 + 0.15, 24.55, 2, true);
      } else if (e.mV < 144) {
        // Mid-south segment V = 143.61 -> 127.18 (16.4 m)
        for (const v of [129.8, 133.0, 136.2, 139.4]) drawMainColumn(e, sFromV(e, v), 342);
        drawGlazedBay(e, sFromV(e, 142.3), 2.10, BELT1 + 0.15, 24.55, 2, true);
      } else {
        // South segment V = 152.43 -> 143.61 (8.8 m) — 2 columns right beside the 5-story cream pavilion!
        for (const v of [146.5, 149.9]) drawMainColumn(e, sFromV(e, v), 343);
      }
      continue;
    }

    // --- E. COURTYARD EAST FACE OF WEST WING (U ≈ 245.5..246.0, V = 119.28..152.43) ---
    if (e.nU > 0.8 && e.mU > 243 && e.mU < 248) {
      if (e.mV < 143.7) {
        // Main courtyard segment V = 119.28 -> 143.69 (24.4 m)
        // Corner glazed entry sits below canopy at V=119.3..123.0; regular bays & glazed stairwells south of it
        drawMainColumn(e, sFromV(e, 123.3), 350, true);
        drawGlazedBay(e, sFromV(e, 126.4), 2.10, BELT1 + 0.15, 24.55, 2, true);
        for (const v of [129.8, 133.0, 136.2, 139.4]) drawMainColumn(e, sFromV(e, v), 351);
        drawGlazedBay(e, sFromV(e, 142.3), 2.10, BELT1 + 0.15, 24.55, 2, true);
      } else {
        // South courtyard bay V = 143.69 -> 152.43 (8.74 m)
        for (const v of [146.5, 149.9]) drawMainColumn(e, sFromV(e, v), 352);
      }
    }
  }

  // Vertical dark-brown downspouts at bay jogs (clearly visible in Wikimedia NW & courtyard photos)
  for (const [du, dv] of [
    [226.45, 110.92], [226.45, 127.18], [226.45, 143.61],
    [234.18, 100.65], [250.6, 119.42], [274.2, 119.42], [245.85, 143.69],
  ]) {
    b.bar(C.brown, [du, 1.0, dv], [du, EAVE - 0.20, dv], 0.13);
  }

  // =========================================================================
  // 2. LOWER 5-STORY CREAM SOUTH END PAVILION & RECESSED LINK (V = 152.4..162.7)
  //    Verified from clock-tower-plaza.jpg, Niles Bolton photo, campus-village-c.jpg & LiDAR!
  //    1-story red brick base (to 6.10 m) + 4 upper cream GFRC floors + frieze/cornice + parapet (23.01 m)
  // =========================================================================
  const PAV_FLOORS = [6.95, 10.10, 13.25, 16.40]; // 4 upper window sills (Floors 2..5)
  const PAV_CORNICE = 21.45;

  // Recessed connector link (1-story brick + cream upper body to 21.8 m, deck 21.2 m)
  const linkEdges = edgesOf(linkRingUV);
  b.ringCapUV(linkRingUV, 21.2, C.roofFlat);
  for (const e of linkEdges) {
    if (Math.abs(e.nV) > 0.8) continue; // north & south faces meet main wing and pavilion
    b.wallQuad(e, 0, e.len, FOOT, BELT1, 0, C.brick);
    b.wallQuad(e, 0, e.len, BELT1, 22.15, 0, C.cream);
    b.edgeBox(e, 0, e.len, BELT1 - 0.13, BELT1 + 0.13, 0, 0.08, C.creamBright);
    b.edgeBox(e, 0, e.len, 22.00, 22.25, -0.25, 0.12, C.creamBright);
    // West link notch recessed ground entry doorway (leading onto the ADA west ramp!)
    if (e.nU < -0.8) {
      const sm = e.len * 0.5;
      b.wallQuad(e, sm - 0.55, sm + 0.55, 2.60, 5.15, 0.04, C.frame);
      b.wallQuad(e, sm - 0.45, sm + 0.45, 2.65, 5.05, 0.06, C.lobbyGlass, 0.45);
    }
  }

  // Main 5-story cream South End Pavilion
  const pavEdges = edgesOf(pavRingUV);
  b.ringCapUV(pavRingUV, PAV_DECK, C.roofFlat);
  for (const e of pavEdges) {
    const isNorthJoin = e.nV < -0.8 && Math.abs(e.mV - 153.76) < 0.3;
    b.wallQuad(e, 0, e.len, FOOT, BELT1, 0, C.brick);
    b.wallQuad(e, 0, e.len, BELT1, PAV_TOP, 0, C.cream);

    // Parapet inside face & bright coping
    const a = e.startConvex ? -0.10 : 0.06;
    const z = e.endConvex ? e.len + 0.10 : e.len - 0.06;
    if (!isNorthJoin) {
      b.edgeBox(e, a, z, SILL1 - 0.10, SILL1 + 0.10, 0, 0.07, C.creamBright);
      b.edgeBox(e, a, z, BELT1 - 0.14, BELT1 + 0.16, 0, 0.14, C.creamBright);
      // Horizontal cream GFRC panel seam lines at each floor + attic frieze belt
      for (const fy of [9.35, 12.50, 15.65, 18.80]) {
        b.wallQuad(e, 0.02, e.len - 0.02, fy - 0.04, fy + 0.04, 0.022, C.creamShade);
      }
      // Strong projecting cornice & stepped parapet coping (seen prominently in clock-tower-plaza.jpg!)
      b.edgeBox(e, a - 0.06, z + 0.06, 19.65, 19.85, 0, 0.12, C.creamBright);
      b.edgeBox(e, a - 0.16, z + 0.16, PAV_CORNICE - 0.25, PAV_CORNICE, 0, 0.24, C.creamShade);
      b.edgeBox(e, a - 0.26, z + 0.26, PAV_CORNICE, PAV_CORNICE + 0.22, 0, 0.42, C.creamBright);
      b.edgeBox(e, a - 0.06, z + 0.06, PAV_TOP - 0.20, PAV_TOP + 0.06, -0.34, 0.14, C.creamBright);
      // Inner parapet wall above flat deck
      b.edgeBox(e, 0.05, e.len - 0.05, PAV_DECK, PAV_TOP - 0.18, -0.32, -0.02, C.cream);
    }

    if (isNorthJoin || e.len < 1.2) continue;

    // West face of South Pavilion (V = 162.74 -> 153.76, length 9.0 m):
    // Verified in clock-tower-plaza.jpg & Niles Bolton photo:
    //   North 2/3 (V=153.8..159.4): proud blank cream GFRC wall with "Building C / Residence Hall" at Floor 2
    //   South 1/3 (V=159.4..162.7): 1 vertical column of 4 cream windows (Floors 2..5) + 1 brick ground window
    if (e.nU < -0.8) {
      const sBlankEnd = sFromV(e, 159.3); // edge runs south->north (162.74 -> 153.76), so s=0 is south!
      // Subtle stepped vertical corner pier framing the blank signage panel
      b.edgeBox(e, sBlankEnd, e.len - 0.05, BELT1 + 0.16, PAV_TOP - 0.20, 0, 0.14, C.cream);
      // Crisp horizontal GFRC joints on the proud blank panel (location of "Building C / Residence Hall" wall)
      for (const fy of [9.35, 12.50, 15.65, 18.80]) {
        b.wallQuad(e, sBlankEnd + 0.04, e.len - 0.08, fy - 0.04, fy + 0.04, 0.155, C.creamShade);
      }

      // Single vertical window column near SW corner (V ≈ 160.9)
      const sWin = sFromV(e, 160.9);
      drawWindow(e, sWin, 3.55, 5.45, 1.16, { seed: 360 });
      for (let i = 0; i < PAV_FLOORS.length; i++) {
        drawWindow(e, sWin, PAV_FLOORS[i], PAV_FLOORS[i] + 1.92, 1.16, { seed: 361 + i * 5 });
      }
      continue;
    }

    // South face of South Pavilion (V ≈ 162.74 & central recessed bay V = 162.18):
    // Verified in clock-tower-plaza.jpg & campus-village-c.jpg:
    //   Central recessed full-height blue-grey glass bay (U = 233.9..237.55)
    //   Flanked by 2 window columns on the east (U = 239.4, 242.4) and 2 on the west (U = 229.6, 232.3),
    //   with arched ground-floor brick windows!
    if (e.nV > 0.8) {
      if (Math.abs(e.mV - 162.18) < 0.2) {
        // Central recessed glazed bay (U = 237.55 -> 233.90, width 3.65 m)
        drawGlazedBay(e, e.len * 0.5, e.len - 0.35, BELT1 + 0.15, 19.50, 3, false);
        // Arched ground brick pair under the center glazed bay
        drawWindow(e, e.len * 0.32, 3.50, 5.55, 1.10, { arched: true, seed: 365 });
        drawWindow(e, e.len * 0.68, 3.50, 5.55, 1.10, { arched: true, seed: 366 });
      } else if (e.mU > 237.5) {
        // East flank of south face (U = 244.45 -> 237.55, 6.9 m)
        for (const u of [239.4, 242.5]) {
          const s = sFromU(e, u);
          drawWindow(e, s, 3.50, 5.55, 1.16, { arched: true, seed: 367 });
          for (let i = 0; i < PAV_FLOORS.length; i++) {
            drawWindow(e, s, PAV_FLOORS[i], PAV_FLOORS[i] + 1.92, 1.14, { seed: 368 + i * 5 });
          }
        }
      } else {
        // West flank of south face (U = 233.90 -> 227.68, 6.2 m)
        for (const u of [229.5, 232.2]) {
          const s = sFromU(e, u);
          drawWindow(e, s, 3.50, 5.55, 1.16, { arched: true, seed: 369 });
          for (let i = 0; i < PAV_FLOORS.length; i++) {
            drawWindow(e, s, PAV_FLOORS[i], PAV_FLOORS[i] + 1.92, 1.14, { seed: 370 + i * 5 });
          }
        }
      }
      continue;
    }

    // East face of South Pavilion (U ≈ 244.7, V = 153.76 -> 162.74, facing courtyard plaza)
    if (e.nU > 0.8) {
      for (const v of [156.2, 159.9]) {
        const s = sFromV(e, v);
        drawWindow(e, s, 3.50, 5.55, 1.18, { arched: true, seed: 372 });
        for (let i = 0; i < PAV_FLOORS.length; i++) {
          drawWindow(e, s, PAV_FLOORS[i], PAV_FLOORS[i] + 1.92, 1.16, { seed: 373 + i * 5 });
        }
      }
    }
  }

  // =========================================================================
  // 3. WATER-TIGHT L-SHAPED HIPPED STANDING-SEAM METAL ROOF + CROSS-HIPS +
  //    TRIANGULAR DORMERS + INNER-JUNCTION PENTHOUSE + SOUTH CUPOLA
  //    Matched directly to 2020 LiDAR + campus-village-c.jpg + Wikimedia photos!
  // =========================================================================
  {
    const uW = 225.60, uI = 246.50, uE = 286.38;
    const vN = 98.65,  vI = 119.78, vS = 152.95;
    const uR = 236.05, vR = 109.22; // exact L-ridge corner (half-width 10.45 m on both wings!)
    const uRE = 275.93;             // east ridge end
    const vRS = 142.50;             // south ridge end

    const C0 = [uW, EAVE, vN], EN = [uE, EAVE, vN], ES = [uE, EAVE, vI];
    const CI = [uI, EAVE, vI], SE = [uI, EAVE, vS], SW = [uW, EAVE, vS];
    const RL = [uR, RIDGE, vR], RE = [uRE, RIDGE, vR], RS = [uR, RIDGE, vRS];

    // Six clean non-overlapping roof slopes (two-tone roofRed vs roofShade for crisp 3D facets)
    b.quad(C.roofShade, C0, EN, RE, RL); // North outer slope (North Wing)
    b.tri(C.roofShade, EN, ES, RE);      // East end hip
    b.quad(C.roofRed, ES, CI, RL, RE);   // Courtyard south slope (North Wing)
    b.quad(C.roofShade, CI, SE, RS, RL); // Courtyard east slope (West Wing)
    b.tri(C.roofRed, SE, SW, RS);        // South end hip (above 5-story pavilion)
    b.quad(C.roofRed, SW, C0, RL, RS);   // West outer slope (West Wing)

    // Crisp standing-seam ridge, hip & valley caps
    for (const [p1, p2] of [
      [RL, RE], [RL, RS], [C0, RL], [EN, RE], [ES, RE], [SW, RS], [SE, RS], [CI, RL],
    ]) {
      b.bar(C.ridge, p1, p2, 0.18);
    }

    // East-end proud bay cross-hip projection (U = 286.0 .. 288.65, V = 102.1 .. 111.1)
    {
      const p0 = [288.65, EAVE, 102.10], p1 = [288.65, EAVE, 111.10];
      const b0 = [284.15, EAVE, 102.10], b1 = [284.15, EAVE, 111.10];
      const peak = [284.15, EAVE + 4.5 * 0.475, 106.60];
      const back = [280.80, EAVE + 4.5 * 0.475, 106.60];
      b.tri(C.roofShade, p0, p1, peak);
      b.quad(C.roofShade, b0, p0, peak, back);
      b.quad(C.roofRed, p1, b1, back, peak);
      b.bar(C.ridge, p0, peak, 0.14);
      b.bar(C.ridge, p1, peak, 0.14);
      b.bar(C.ridge, peak, back, 0.15);
    }

    // Cross-hipped roof gables/peaks over the glazed stairwell & atrium bays (seen in both Wikimedia photos!)
    // Sits flush at the main eave (no floating overhang) with solid hip slopes & closed eaves base
    function bayCrossHip(uMid, vMid, halfW, dirU, dirV) {
      const h = halfW * 0.72;
      const yBaseHip = EAVE - 0.04;
      const yPeak = EAVE + h;
      const depth = (h / 0.475) + 0.6;
      const tU = -dirV, tV = dirU;
      const A = [uMid - tU * halfW, yBaseHip, vMid - tV * halfW];
      const B = [uMid + tU * halfW, yBaseHip, vMid + tV * halfW];
      const K = [uMid - dirU * (halfW * 0.62), yPeak, vMid - dirV * (halfW * 0.62)];
      const M = [uMid - dirU * depth, yPeak, vMid - dirV * depth];
      const B0 = [uMid - dirU * depth - tU * halfW, yBaseHip, vMid - dirV * depth - tV * halfW];
      const B1 = [uMid - dirU * depth + tU * halfW, yBaseHip, vMid - dirV * depth + tV * halfW];
      const frontCol = (dirV > 0 || dirU < 0) ? C.roofRed : C.roofShade;
      const frontN = b.dir(dirU, dirV);
      b.tri(frontCol, A, B, K, [frontN[0] * 0.75, 0.65, frontN[2] * 0.75]);
      b.quad(C.roofShade, B0, A, K, M);
      b.quad(C.roofRed, B, B1, M, K);
      b.bar(C.ridge, A, K, 0.11);
      b.bar(C.ridge, B, K, 0.11);
      b.bar(C.ridge, K, M, 0.12);
    }
    // North Wing courtyard glazed bays (3 peaks seen in Wikimedia courtyard photo!)
    bayCrossHip(248.4, vI, 2.5, 0, 1);
    bayCrossHip(259.2, vI, 1.9, 0, 1);
    bayCrossHip(275.8, vI, 1.9, 0, 1);
    // North Wing north glazed bays
    bayCrossHip(259.2, vN, 1.9, 0, -1);
    bayCrossHip(275.8, vN, 1.9, 0, -1);
    // West Wing west glazed bays (seen in Wikimedia NW photo & CV2 overhead!)
    bayCrossHip(uW, 109.5, 1.9, -1, 0);
    bayCrossHip(uW, 125.9, 1.9, -1, 0);
    bayCrossHip(uW, 142.3, 1.9, -1, 0);
    // West Wing courtyard glazed bays
    bayCrossHip(uI, 126.4, 1.9, 1, 0);
    bayCrossHip(uI, 142.3, 1.9, 1, 0);

    // Small triangular hipped roof dormers on the broad roof planes (matching campus-village-c.jpg!)
    function roofDormer(uMid, vMid, yBaseSlope, dirU, dirV, w = 2.6, h = 1.15) {
      const tU = -dirV, tV = dirU;
      const hw = w * 0.5;
      const frontDist = 0.65;
      const backDist = (h / 0.475) + 0.5;
      const FL = [uMid + dirU * frontDist - tU * hw, yBaseSlope - 0.15, vMid + dirV * frontDist - tV * hw];
      const FR = [uMid + dirU * frontDist + tU * hw, yBaseSlope - 0.15, vMid + dirV * frontDist + tV * hw];
      const PK = [uMid + dirU * (frontDist - 0.25), yBaseSlope + h, vMid + dirV * (frontDist - 0.25)];
      const BK = [uMid - dirU * backDist, yBaseSlope + h, vMid - dirV * backDist];
      // Front shadowed triangular louver face + two pitched hip cheeks
      b.tri(C.brown, FL, FR, PK, b.dir(dirU, dirV));
      b.tri(C.roofShade, FL, PK, BK);
      b.tri(C.roofRed, FR, BK, PK);
      b.bar(C.ridge, PK, BK, 0.09);
    }
    // North Wing south & north roof dormers
    roofDormer(254.2, 114.6, 27.65, 0, 1);
    roofDormer(267.8, 114.6, 27.65, 0, 1);
    roofDormer(254.2, 103.9, 27.65, 0, -1);
    roofDormer(267.8, 103.9, 27.65, 0, -1);
    // West Wing west & east roof dormers + NW hip dormer
    roofDormer(230.6, 118.2, 27.65, -1, 0);
    roofDormer(230.6, 134.8, 27.65, -1, 0);
    roofDormer(241.5, 134.8, 27.65, 1, 0);
    roofDormer(230.8, 103.9, 27.65, 0, -1, 2.2, 0.95);

    // Inner-Junction Flat-Roofed Mechanical Penthouse (EXACT LiDAR U=[235.9, 245.9] V=[108.5, 119.1], deck 30.80, parapet 31.85!)
    {
      const pu0 = 235.9, pu1 = 245.9, pv0 = 108.5, pv1 = 119.1;
      const pDeck = 30.80, pTop = 31.85;
      b.block(C.cream, pu0, pu1, 26.0, pDeck, pv0, pv1, 0, true);
      // Four parapet walls + bright coping around flat recessed roof deck
      b.block(C.cream, pu0, pu1, pDeck, pTop, pv0, pv0 + 0.35);
      b.block(C.cream, pu0, pu1, pDeck, pTop, pv1 - 0.35, pv1);
      b.block(C.cream, pu0, pu0 + 0.35, pDeck, pTop, pv0 + 0.35, pv1 - 0.35);
      b.block(C.cream, pu1 - 0.35, pu1, pDeck, pTop, pv0 + 0.35, pv1 - 0.35);
      b.block(C.roofFlat, pu0 + 0.35, pu1 - 0.35, pDeck - 0.15, pDeck + 0.04, pv0 + 0.35, pv1 - 0.35, 0, true);
      b.block(C.creamBright, pu0 - 0.12, pu1 + 0.12, pTop - 0.12, pTop + 0.08, pv0 - 0.12, pv0 + 0.42);
      b.block(C.creamBright, pu0 - 0.12, pu1 + 0.12, pTop - 0.12, pTop + 0.08, pv1 - 0.42, pv1 + 0.12);
      b.block(C.creamBright, pu0 - 0.12, pu0 + 0.42, pTop - 0.12, pTop + 0.08, pv0 + 0.42, pv1 - 0.42);
      b.block(C.creamBright, pu1 - 0.42, pu1 + 0.12, pTop - 0.12, pTop + 0.08, pv0 + 0.42, pv1 - 0.42);
    }

    // South Roof Square Cream Cupola / Hatch (perched cleanly on the south red hip slope behind the 5-story pavilion!)
    // Seen clearly in campus-village-c.jpg, campus-village-2.jpg, and clock-tower-plaza.jpg (LiDAR top 29.55 m)
    {
      const cu0 = 234.4, cu1 = 237.8, cv0 = 149.2, cv1 = 152.5;
      const cDeck = 29.05, cTop = 29.55;
      b.block(C.cream, cu0, cu1, 25.5, cDeck, cv0, cv1, 0, true);
      b.block(C.cream, cu0, cu1, cDeck, cTop, cv0, cv0 + 0.28);
      b.block(C.cream, cu0, cu1, cDeck, cTop, cv1 - 0.28, cv1);
      b.block(C.cream, cu0, cu0 + 0.28, cDeck, cTop, cv0 + 0.28, cv1 - 0.28);
      b.block(C.cream, cu1 - 0.28, cu1, cDeck, cTop, cv0 + 0.28, cv1 - 0.28);
      b.block(C.roofFlat, cu0 + 0.28, cu1 - 0.28, cDeck - 0.10, cDeck + 0.04, cv0 + 0.28, cv1 - 0.28, 0, true);
      b.block(C.creamBright, cu0 - 0.08, cu1 + 0.08, cTop - 0.08, cTop + 0.06, cv0 - 0.08, cv0 + 0.34);
      b.block(C.creamBright, cu0 - 0.08, cu1 + 0.08, cTop - 0.08, cTop + 0.06, cv1 - 0.34, cv1 + 0.08);
      b.block(C.creamBright, cu0 - 0.08, cu0 + 0.34, cTop - 0.08, cTop + 0.06, cv0 + 0.34, cv1 - 0.34);
      b.block(C.creamBright, cu1 - 0.34, cu1 + 0.08, cTop - 0.08, cTop + 0.06, cv0 + 0.34, cv1 - 0.34);
      // Dark brown rain leader down the south face of the cupola (seen in clock-tower-plaza.jpg!)
      b.bar(C.brown, [cu0 + 0.7, 25.5, cv1 + 0.08], [cu0 + 0.7, cTop - 0.2, cv1 + 0.08], 0.12);
    }
  }

  // =========================================================================
  // 4. CURVED COURTYARD CORNER ENTRY PORTICO (verified in Wikimedia courtyard photo!)
  //    Wraps the inner L-corner (U = 245.97, V = 119.28) cleanly at Floor 1/2 belt height
  // =========================================================================
  {
    const uIn = 245.97, vIn = 119.28;
    const yCanBot = 5.90, yCanTop = 6.46;
    const rad = 4.6;
    const segs = 10;
    const fanPts = [[uIn, vIn]];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 0.5;
      fanPts.push([uIn + Math.cos(a) * rad, vIn + Math.sin(a) * rad]);
    }
    // Top & bottom curved canopy slabs + curved bullnose rim fascia
    b.ringCapUV(fanPts, yCanTop, C.creamBright);
    for (let i = 1; i <= segs; i++) {
      const [uA, vA] = fanPts[i], [uB, vB] = fanPts[i + 1];
      // Soffit underside
      b.tri(C.creamShade, [uIn, yCanBot, vIn], [uB, yCanBot, vB], [uA, yCanBot, vA], [0, -1, 0]);
      // Outer fascia rim
      const n = b.dir((uA + uB) * 0.5 - uIn, (vA + vB) * 0.5 - vIn);
      b.quad(C.cream, [uA, yCanBot, vA], [uB, yCanBot, vB], [uB, yCanTop - 0.12, vB], [uA, yCanTop - 0.12, vA], n);
      b.quad(C.creamBright, [uA, yCanTop - 0.12, vA], [uB, yCanTop - 0.12, vB], [uB, yCanTop + 0.04, vB], [uA, yCanTop + 0.04, vA], n);
    }
    // Three slim cream portico columns standing cleanly down into courtyard grade
    for (const ang of [0.22, 0.78, 1.35]) {
      const cu = uIn + Math.cos(ang) * (rad - 0.55);
      const cv = vIn + Math.sin(ang) * (rad - 0.55);
      b.cyl(cu, cv, 1.8, yCanBot + 0.02, 0.22, 0.24, 8, C.cream);
      b.cyl(cu, cv, 2.5, 3.15, 0.28, 0.28, 8, C.creamShade);
    }
    // Recessed glazed double entrance doors & transom on both inner corner walls beneath the canopy
    b.block(C.frame, 246.3, 250.2, 2.55, 5.80, vIn - 0.02, vIn + 0.10);
    b.block(C.lobbyGlass, 246.45, 250.05, 2.65, 5.65, vIn + 0.02, vIn + 0.13, 0.52);
    for (const mu of [247.35, 248.25, 249.15]) b.block(C.frame, mu - 0.04, mu + 0.04, 2.65, 5.70, vIn + 0.06, vIn + 0.15);
    b.block(C.frame, 246.4, 250.1, 4.95, 5.05, vIn + 0.06, vIn + 0.15);

    b.block(C.frame, uIn - 0.02, uIn + 0.10, 2.55, 5.80, 119.6, 122.8);
    b.block(C.lobbyGlass, uIn + 0.02, uIn + 0.13, 2.65, 5.65, 119.75, 122.65, 0.52);
    b.block(C.frame, uIn + 0.06, uIn + 0.15, 2.65, 5.70, 121.15, 121.25);
  }

  // =========================================================================
  // 5. WEST ENTRY LANDING & ACCESSIBLE RAMP BESIDE THE SLOPING ROAD
  //    Verified in Niles Bolton photo & clock-tower-plaza.jpg (at V = 152.5..158.8)
  // =========================================================================
  const RAMP = { u0: 225.75, u1: 227.15, vTop: 154.0, vBot: 158.8, yTop: 2.65, yBot: 2.28 };
  {
    const [wxBot, wzBot] = W((RAMP.u0 + RAMP.u1) * 0.5, RAMP.vBot);
    RAMP.yBot = heightAt(wxBot, wzBot) + 0.03;
    const landU0 = 225.75, landU1 = 228.72, landV0 = 152.45, landV1 = RAMP.vTop;

    // Upper entry landing in the recessed notch
    b.block(C.brick, landU0, landU1, FOOT, RAMP.yTop - 0.14, landV0, landV1, 0, true);
    b.block(C.paving, landU0 - 0.04, landU1, RAMP.yTop - 0.14, RAMP.yTop, landV0, landV1 + 0.04);

    // Sloping concrete ADA ramp running south along the west face of the 5-story south pavilion
    const rQuad = [
      [RAMP.u0, RAMP.yTop, RAMP.vTop], [RAMP.u1, RAMP.yTop, RAMP.vTop],
      [RAMP.u1, RAMP.yBot, RAMP.vBot], [RAMP.u0, RAMP.yBot, RAMP.vBot],
    ];
    b.quad(C.paving, ...rQuad);
    // Brick retaining side & cream cap strip on outer (-U) face of ramp
    b.quad(C.brick, [RAMP.u0, FOOT, RAMP.vBot], [RAMP.u0, FOOT, RAMP.vTop], [RAMP.u0, RAMP.yTop, RAMP.vTop], [RAMP.u0, RAMP.yBot, RAMP.vBot], b.dir(-1, 0));
    b.quad(C.creamBright, [RAMP.u0 - 0.02, RAMP.yBot - 0.14, RAMP.vBot], [RAMP.u0 - 0.02, RAMP.yTop - 0.14, RAMP.vTop], [RAMP.u0 - 0.02, RAMP.yTop, RAMP.vTop], [RAMP.u0 - 0.02, RAMP.yBot, RAMP.vBot], b.dir(-1, 0));

    // Black wrought-iron picket railing along outer edge of landing & ramp (seen in Niles Bolton photo!)
    const rail = (a, c) => {
      const len = Math.hypot(c[0] - a[0], c[2] - a[2]);
      const n = Math.max(2, Math.round(len / 0.35));
      for (const h of [0.14, 0.96]) b.bar(C.frame, [a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]], 0.05);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const pu = a[0] + (c[0] - a[0]) * t, py = a[1] + (c[1] - a[1]) * t, pv = a[2] + (c[2] - a[2]) * t;
        b.bar(C.frame, [pu, py, pv], [pu, py + 0.96, pv], i % 4 === 0 ? 0.05 : 0.028);
      }
    };
    rail([landU0 + 0.08, RAMP.yTop, landV0 + 0.15], [landU0 + 0.08, RAMP.yTop, landV1]);
    rail([RAMP.u0 + 0.08, RAMP.yTop, RAMP.vTop], [RAMP.u0 + 0.08, RAMP.yBot, RAMP.vBot]);
  }

  // =========================================================================
  // 6. TERRAIN-HUGGING LOW FOUNDATION SHRUBS (anchored to local heightAt!)
  //    Replaces floating hedge walls; hugs the west slope cleanly from NW corner to south end
  // =========================================================================
  function shrubRun(uA, vA, uB, vB, width = 0.85, hAboveGround = 0.72) {
    const len = Math.hypot(uB - uA, vB - vA);
    const segs = Math.max(1, Math.round(len / 3.8));
    const du = (uB - uA) / len, dv = (vB - vA) / len;
    const nu = -dv, nv = du;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs, tm = (t0 + t1) * 0.5;
      const u0 = uA + (uB - uA) * t0, v0 = vA + (vB - vA) * t0;
      const u1 = uA + (uB - uA) * t1, v1 = vA + (vB - vA) * t1;
      const um = uA + (uB - uA) * tm, vm = vA + (vB - vA) * tm;
      const [wx, wz] = W(um, vm);
      const gy = heightAt(wx, wz);
      const minU = Math.min(u0, u1) - Math.abs(nu) * width * 0.5;
      const maxU = Math.max(u0, u1) + Math.abs(nu) * width * 0.5;
      const minV = Math.min(v0, v1) - Math.abs(nv) * width * 0.5;
      const maxV = Math.max(v0, v1) + Math.abs(nv) * width * 0.5;
      b.block(C.shrub, minU, maxU, gy - 0.35, gy + hAboveGround, minV, maxV, 0, true);
      b.block(C.shrubLit, minU + 0.08, maxU - 0.08, gy + hAboveGround, gy + hAboveGround + 0.12, minV + 0.08, maxV - 0.08, 0, true);
    }
  }
  // West facade low shrubs (stopping clear of NW service door at V=101.9 and west entry ramp at V=152.4)
  shrubRun(225.55, 103.6, 225.55, 151.6, 0.85, 0.72);
  // North Paseo low shrubs (matching Wikimedia NW photo!)
  shrubRun(226.8, 100.3, 233.6, 100.3, 0.85, 0.68);
  shrubRun(235.0, 98.6, 285.0, 98.6, 0.85, 0.68);

  const mesh = b.finish();
  // Walls follow exact perimeter and extend down to world Y = 0.0 (well below grade everywhere),
  // so skip index.js's plain beige foundation strip.
  mesh.userData.open = true;

  // Walkable surface on the west entry landing & ADA ramp
  mesh.userData.floorAt = (x, z, y = Infinity) => {
    const [u, v] = toUV(x, z);
    if (u >= 225.75 && u <= 228.72 && v >= 152.45 && v <= RAMP.vTop) {
      return RAMP.yTop <= y + 0.6 ? RAMP.yTop : -Infinity;
    }
    if (u >= RAMP.u0 && u <= RAMP.u1 && v >= RAMP.vTop && v <= RAMP.vBot) {
      const t = (v - RAMP.vTop) / (RAMP.vBot - RAMP.vTop);
      const h = RAMP.yTop + (RAMP.yBot - RAMP.yTop) * t;
      return h <= y + 0.6 ? h : -Infinity;
    }
    return -Infinity;
  };

  return mesh;
}

// landmarks/dorm_plaza.js: SJSU Campus Village & Joe West Hall Surroundings — uphill ramp corridor,
// CV2 corner raised planters & autumn trees, central quad concrete bench blocks, Victorian globe lamps,
// fire hydrants, Paseo de San Carlos stainless bollards, and CVC inner courtyard curved retaining wall +
// walkable sloped green lawn mound (Photo 11!).
//
// Anchored at Campus Village central quad origin (QX = 285.0, QZ = 38.0) in campus-grid UV (T = -0.533 rad,
// +u = ENE toward CVB, +v = SSE toward CVA/JWH). Single merged non-indexed THREE.Mesh (1 draw call, <= 12,000 tris).

const QX = 285.0;
const QZ = 38.0;
const T = -0.533;
const COS_T = Math.cos(T);
const SIN_T = Math.sin(T);

function uvToWorld(u, v) {
  return [QX + u * COS_T - v * SIN_T, QZ + u * SIN_T + v * COS_T];
}

function worldToUV(x, z) {
  const dx = x - QX, dz = z - QZ;
  return [dx * COS_T + dz * SIN_T, -dx * SIN_T + dz * COS_T];
}

// Smooth walkable sloped green lawn mound in CVC inner courtyard (Photo 11!)
// Centered at (u = 37.5, v = -41.0), spanning ~22 m x 18 m, rising gently +0.90 m toward the north-east
const MOUND_U = 37.5;
const MOUND_V = -41.0;
const MOUND_RU = 11.5;
const MOUND_RV = 9.5;
const MOUND_H = 0.90;

function moundDelta(x, z) {
  const [u, v] = worldToUV(x, z);
  const du = (u - MOUND_U) / MOUND_RU;
  const dv = (v - MOUND_V) / MOUND_RV;
  const r2 = du * du + dv * dv;
  if (r2 >= 1) return 0;
  const t = 1 - r2;
  // Slightly asymmetric rise toward back-right like Photo 11
  const bias = 0.85 + 0.15 * Math.max(-1, Math.min(1, du * 0.5 - dv * 0.5));
  return MOUND_H * t * t * bias;
}

// The uphill walk ends at a retaining wall (LiDAR: walk level up to v = 9.0, the Dining Commons yard from 9.6, up to
// 3.4 m lower). The terrain grid can only draw that step as a slope one cell wide, so the walk is a slab with a real edge.
const WALK = { u0: -100, u1: -22, v0: 4.4, v1: 9.3 };

export default function campusVillagePlaza({ THREE, heightAt, paint, mergeGeometries, material }) {
  const y0 = heightAt(QX, QZ);
  const parts = [];

  const C = {
    walk: '#dad5ca',          // the uphill walk, as painted by ground.js
    conc: '#d9d3c7',          // light architectural concrete walls & curbs
    concDark: '#b6afa2',      // shaded concrete wall footings & seat bases
    benchTop: '#e3ddd1',      // warm stone bench tops & bollards
    wood: '#7a563c',          // wooden park bench slats & dark wood planters
    planterDark: '#4a3d35',   // dark wood-slat square planters around CV2 (Photo 3!)
    soil: '#5a493b',          // dark mulch / soil bed
    shrub: '#395b2f',         // lush trimmed dark-green shrubs
    shrubLit: '#4d733e',      // sunlit shrub tops
    grassGold: '#b8a572',     // ornamental fountain grasses at CV2 SW corner (Photo 3!)
    autumnA: '#c67e3e',       // small multi-stem autumn-gold trees at CV2 corner (Photo 3!)
    autumnB: '#b06434',
    bark: '#624f40',
    iron: '#282d33',          // black wrought-iron fence & Victorian lamp posts
    lampGlow: '#ffe5ad',      // warm evening lamp globe glow
    bollardSteel: '#bfc5cc',  // brushed stainless-steel Paseo bollards (Photo 8!)
    bollardYel: '#e2b526',    // yellow safety bollards at ramp dock gate (Photo 2!)
    hydrantYel: '#e0b524',    // yellow fire hydrant at CVA corner (Photo 4!)
    hydrantRed: '#c5362e',    // red fire hydrants at CV2 east lawn (Photo 5!)
    lawnBase: '#5d9244',      // CVC courtyard lawn mound grass tones (matching palette.grass)
    lawnMid: '#689d4c',
    lawnCrest: '#74a955',
  };

  const buckets = new Map();
  function bucket(hex, glow = 0) {
    const g = Math.round(glow * 100) / 100;
    const key = `${hex}|${g}`;
    let entry = buckets.get(key);
    if (!entry) { entry = { hex, glow: g, pos: [] }; buckets.set(key, entry); }
    return entry.pos;
  }
  const tri = (arr, a, b, c) => arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);

  function gy(u, v) {
    const [wx, wz] = uvToWorld(u, v);
    return heightAt(wx, wz) - y0;
  }

  // Oriented box in campus-grid UV space, vertically anchored to local ground elevation at its center
  function uvBox(u0, u1, dy0, dy1, v0, v1, hex, glow = 0, skipBottom = false, baseOverride = null) {
    const w = u1 - u0, h = dy1 - dy0, d = v1 - v0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const um = (u0 + u1) * 0.5, vm = (v0 + v1) * 0.5;
    const [wx, wz] = uvToWorld(um, vm);
    const cx = wx - QX, cz = wz - QZ;
    const baseY = baseOverride !== null ? baseOverride : (heightAt(wx, wz) - y0);
    const cy = baseY + (dy0 + dy1) * 0.5;
    const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
    const c = Math.cos(-T), s = Math.sin(-T);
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

  // Top of the uphill walk at u, level across it. Measured near its inner edge: the terrain steps down to the yard under
  // the outer part.
  const walkY = u => gy(u, 3.6) + 0.05;

  // Sloped ribbon wall following terrain heightAt(u, v) smoothly along u from uA to uB at fixed v
  function slopedWallU(uA, uB, vMid, halfThick, hBot, hTop, segs, hex, level = null) {
    for (let i = 0; i < segs; i++) {
      const a = uA + (uB - uA) * (i / segs);
      const b = uA + (uB - uA) * ((i + 1) / segs);
      uvBox(a, b, hBot, hTop, vMid - halfThick, vMid + halfThick, hex, 0, true, level && level((a + b) / 2));
    }
  }

  // Vertical cylinder in campus-grid UV space
  function uvCyl(u, v, dy0, dy1, rTop, rBot, segs, hex, glow = 0, baseOverride = null) {
    const [wx, wz] = uvToWorld(u, v);
    const cx = wx - QX, cz = wz - QZ;
    const baseY = baseOverride ?? heightAt(wx, wz) - y0;
    const yA = baseY + dy0, yB = baseY + dy1;
    const arr = bucket(hex, glow);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b0 = [cx + c0 * rBot, yA, cz + s0 * rBot];
      const b1 = [cx + c1 * rBot, yA, cz + s1 * rBot];
      const t0 = [cx + c0 * rTop, yB, cz + s0 * rTop];
      const t1 = [cx + c1 * rTop, yB, cz + s1 * rTop];
      tri(arr, b0, t1, b1); tri(arr, b0, t0, t1);
      if (rTop > 0.005) tri(arr, [cx, yB, cz], t1, t0);
    }
  }

  // Black Victorian globe-hood campus lamp post (Photos 4, 5, 6, 7, 11!)
  function lampPost(u, v, h = 4.2, baseY = null) {
    uvCyl(u, v, -0.20, 0.35, 0.14, 0.18, 6, C.iron, 0, baseY);
    uvCyl(u, v, 0.35, h - 0.55, 0.06, 0.09, 6, C.iron, 0, baseY);
    uvCyl(u, v, h - 0.55, h - 0.15, 0.18, 0.11, 6, C.lampGlow, 0.85, baseY);
    uvCyl(u, v, h - 0.15, h + 0.05, 0.04, 0.28, 6, C.iron, 0, baseY);
  }

  // Fire hydrant (yellow at CVA corner Photo 4; red at CV2 east lawn Photo 5!)
  function hydrant(u, v, hex) {
    uvCyl(u, v, -0.15, 0.58, 0.11, 0.13, 7, hex);
    uvCyl(u, v, 0.58, 0.72, 0.04, 0.14, 7, hex);
    uvBox(u - 0.18, u + 0.18, 0.34, 0.46, v - 0.07, v + 0.07, hex);
  }

  // Warm stone / concrete block bench (Photo 4 foreground right & center!)
  function stoneBench(u, v, alongU = true) {
    if (alongU) {
      uvBox(u - 1.15, u + 1.15, -0.15, 0.42, v - 0.34, v + 0.34, C.concDark, 0, true);
      uvBox(u - 1.20, u + 1.20, 0.42, 0.52, v - 0.38, v + 0.38, C.benchTop);
    } else {
      uvBox(u - 0.34, u + 0.34, -0.15, 0.42, v - 1.15, v + 1.15, C.concDark, 0, true);
      uvBox(u - 0.38, u + 0.38, 0.42, 0.52, v - 1.20, v + 1.20, C.benchTop);
    }
  }

  // Park bench with wooden slats (Photo 11 CVC courtyard!)
  function woodBench(u, v, alongU = true) {
    if (alongU) {
      uvBox(u - 0.95, u + 0.95, 0.38, 0.46, v - 0.28, v + 0.28, C.wood);
      uvBox(u - 0.95, u + 0.95, 0.56, 0.88, v - 0.30, v - 0.22, C.wood);
      uvBox(u - 0.82, u - 0.70, -0.15, 0.42, v - 0.24, v + 0.24, C.iron, 0, true);
      uvBox(u + 0.70, u + 0.82, -0.15, 0.42, v - 0.24, v + 0.24, C.iron, 0, true);
    } else {
      uvBox(u - 0.28, u + 0.28, 0.38, 0.46, v - 0.95, v + 0.95, C.wood);
      uvBox(u - 0.30, u - 0.22, 0.56, 0.88, v - 0.95, v + 0.95, C.wood);
      uvBox(u - 0.24, u + 0.24, -0.15, 0.42, v - 0.82, v - 0.70, C.iron, 0, true);
      uvBox(u - 0.24, u + 0.24, -0.15, 0.42, v + 0.70, v + 0.82, C.iron, 0, true);
    }
  }

  // =========================================================================
  // 1. UPHILL RAMP CORRIDOR (SRAC South Wall <-> Dining Commons -> CV2 / Dorm Quad, Photo 2!)
  //    Slopes smoothly uphill from u = -100 (SRAC/DC gap) to u = -56 (CV2 SW corner!)
  // =========================================================================
  {
    const walk = bucket(C.walk), face = bucket(C.conc), n = Math.round((WALK.u1 - WALK.u0) / 2);
    const at = (u, v, y) => { const [x, z] = uvToWorld(u, v); return [x - QX, y, z - QZ]; };
    for (let i = 0; i < n; i++) {
      const a = WALK.u0 + 2 * i, b = a + 2, ya = walkY(a), yb = walkY(b), da = Math.min(ya, gy(a, 12)) - 0.3, db = Math.min(yb, gy(b, 12)) - 0.3;
      tri(walk, at(a, WALK.v0, ya), at(a, WALK.v1, ya), at(b, WALK.v1, yb)); tri(walk, at(a, WALK.v0, ya), at(b, WALK.v1, yb), at(b, WALK.v0, yb));
      tri(face, at(a, WALK.v1, ya), at(a, WALK.v1, da), at(b, WALK.v1, db)); tri(face, at(a, WALK.v1, ya), at(b, WALK.v1, db), at(b, WALK.v1, yb));
    }
  }
  // Solid concrete wall above the Dining Commons yard; at the low west end it carries an iron fence (pictures of August 2024)
  slopedWallU(-94, -54, 9.1, 0.24, -0.45, 0.98, 24, C.conc, walkY);
  slopedWallU(-106.4, -94, 9.1, 0.24, -0.45, 0.5, 5, C.conc, walkY);
  slopedWallU(-106.4, -92, 9.1, 0.04, 2.28, 2.38, 5, C.iron, walkY);
  slopedWallU(-106.4, -92, 9.1, 0.04, 0.70, 0.78, 5, C.iron, walkY);
  for (let u = -106.3; u <= -92; u += 0.6) {
    const thick = Math.abs(Math.round(u) % 5) === 0 ? 0.06 : 0.02;
    uvBox(u - thick, u + thick, 0.50, 2.38, 9.05, 9.15, C.iron, 0, true, walkY(u));
  }
  // Low concrete curb hugging the SRAC south wall on the north side of the uphill walk
  slopedWallU(-96, -64, 4.2, 0.20, -0.40, 0.35, 6, C.concDark);
  // Yellow safety bollards flanking the Dining Commons gated service entrance (Photo 2 right!)
  for (const [bu, bv] of [[-107.4, 11.6], [-107.4, 16.2]]) {
    uvCyl(bu, bv, -0.15, 1.05, 0.11, 0.11, 7, C.bollardYel);
  }
  // Ramp corridor streetlamps
  lampPost(-82, 8.5, 4.4, walkY(-82));
  lampPost(-66, 8.5, 4.4, walkY(-66));

  // =========================================================================
  // 2. CV2 SW CORNER LANDSCAPED TERRACE & EAST PLAZA (Photos 3 & 5!)
  //    Raised concrete planter/retaining walls, trimmed shrubs, ornamental grasses,
  //    dark wood-slat planters with autumn-gold ornamental trees, modern lamps & red hydrants!
  // =========================================================================
  // Raised concrete planter wall along the south edge of CV2 plaza (Photo 3 foreground right!)
  slopedWallU(-54, -28, 7.6, 0.32, -0.45, 0.82, 6, C.conc, walkY);
  slopedWallU(-54, -28, 7.6, 0.36, 0.82, 0.92, 6, C.benchTop, walkY);
  // Its south side, the soil between the two and small white flowers
  slopedWallU(-54, -22.9, 9.1, 0.2, -0.45, 0.92, 7, C.conc, walkY); // up to the post of the fence at Joe West Hall, so nobody falls in between
  uvBox(-28, -27.76, -0.45, 0.92, 7.45, 9.1, C.conc, 0, true, walkY(-28));
  slopedWallU(-54, -28, 8.4, 0.5, 0.3, 0.8, 6, C.soil, walkY);
  for (let u = -53.4; u < -28.4; u += 0.9) uvBox(u, u + 0.34, 0.8, 0.98, 8.2 + (u * 7.3 % 0.3), 8.55, Math.round(u * 1.1) % 3 ? C.shrubLit : '#eef0ee', 0, true, walkY(u));

  // Lush trimmed green shrubs & golden fountain grass beds right outside CV2 SW corner (Photo 3!)
  for (const [u0, u1, v0, v1] of [
    [-55.0, -48.0, -3.2, -0.4],
    [-44.0, -37.5, -3.0, -0.4],
    [-35.0, -28.0, -3.0, -0.4],
  ]) {
    uvBox(u0, u1, -0.25, 0.72, v0, v1, C.shrub, 0, true);
    uvBox(u0 + 0.18, u1 - 0.18, 0.72, 0.88, v0 + 0.15, v1 - 0.15, C.shrubLit, 0, true);
  }
  // Ornamental fountain grass tufts between CV2 shrubs
  for (const [gu, gv] of [[-46.8, -1.8], [-45.5, -2.0], [-36.3, -1.8]]) {
    uvBox(gu - 0.55, gu + 0.55, -0.15, 0.62, gv - 0.50, gv + 0.50, C.grassGold, 0, true);
  }

  // Square dark wood-slat planters with organic faceted low-poly autumn-gold trees lining CV2 south plaza (Photo 3!)
  for (const [pu, pv] of [[-41.5, 2.2], [-34.5, 2.2], [-27.8, 2.2]]) {
    uvBox(pu - 0.86, pu + 0.86, -0.20, 0.66, pv - 0.86, pv + 0.86, C.planterDark, 0, true);
    uvBox(pu - 0.76, pu + 0.76, 0.62, 0.70, pv - 0.76, pv + 0.76, C.soil, 0, true);
    uvCyl(pu, pv, 0.64, 2.15, 0.07, 0.11, 5, C.bark);
    const [wx, wz] = uvToWorld(pu, pv);
    const gyBase = heightAt(wx, wz) - y0;
    for (const [du, dv, dy, rad, hex] of [
      [0.0, 0.0, 2.85, 1.05, C.autumnA],
      [0.55, 0.35, 2.55, 0.78, C.autumnB],
      [-0.50, -0.30, 2.65, 0.76, C.autumnA],
    ]) {
      const [bx, bz] = uvToWorld(pu + du, pv + dv);
      const sg = new THREE.IcosahedronGeometry(rad, 0).scale(1, 0.82, 1).translate(bx - QX, gyBase + dy, bz - QZ);
      const sni = sg.index ? sg.toNonIndexed() : sg;
      if (sni.attributes.uv) sni.deleteAttribute('uv');
      sni.computeVertexNormals();
      paint(sni, hex, 0);
      parts.push(sni);
    }
  }
  // Red fire hydrants along CV2 east lawn edge (Photo 5!)
  hydrant(-20.5, -31.0, C.hydrantRed);
  hydrant(-13.5, -45.0, C.hydrantRed);

  // =========================================================================
  // 3. CAMPUS VILLAGE CENTRAL QUAD (Photos 4 & 10!)
  //    Concrete bench blocks, CVB front bollard cubes, Victorian globe lamps, yellow hydrant!
  // =========================================================================
  // Warm concrete block benches framing the central axial promenade (Photo 4!)
  stoneBench(-12.0, 6.8, true);
  stoneBench(-12.0, -6.8, true);
  stoneBench(4.0, 6.8, true);
  stoneBench(4.0, -6.8, true);
  stoneBench(17.5, 6.8, true);
  stoneBench(17.5, -6.8, true);

  // 4 architectural stone bollard/seat cubes across CVB's front promenade (Photo 4 center!)
  for (const bv of [-7.5, -2.6, 2.6, 7.5]) {
    uvBox(24.0, 25.0, -0.20, 0.58, bv - 0.50, bv + 0.50, C.benchTop, 0, true);
  }

  // Black Victorian globe-hood lamp posts marching along the central quad & side promenades (Photos 4, 5, 6, 7!)
  const lampCoords = [
    [-22.0, -5.8], [-22.0, 5.8],
    [-8.0, -14.5], [-8.0, 14.5],
    [8.0, -14.5],  [8.0, 14.5],
    [22.0, -14.5], [22.0, 14.5],
    [-21.0, -28.0], [-21.0, -52.0], [-21.0, -72.0], // CV2 <-> CVC walk
    [-12.0, 32.0], [-12.0, 52.0], [-12.0, 72.0],    // JWH <-> CVA walk (Photo 6!)
    [16.0, -34.0], [28.0, -28.0], [42.0, -28.0],    // CVC inner courtyard (Photo 11!)
    [-14.0, -83.5], [14.0, -83.5], [44.0, -83.5],   // Paseo de San Carlos north edge (Photo 8!)
  ];
  for (const [lu, lv] of lampCoords) lampPost(lu, lv);

  // Bright yellow fire hydrant at CVA NW lawn corner (exact match to Photo 4 right side!)
  hydrant(-1.5, 22.8, C.hydrantYel);

  // =========================================================================
  // 4. PASEO DE SAN CARLOS STAINLESS BOLLARDS (Photo 8!)
  // =========================================================================
  for (const bv of [-86.5, -83.8, -81.1]) {
    uvCyl(-34.0, bv, -0.15, 0.92, 0.09, 0.09, 7, C.bollardSteel);
  }

  // =========================================================================
  // 5. CVC INNER COURTYARD CURVED STONE RETAINING WALL, PARK BENCHES &
  //    WALKABLE SLOPED GREEN LAWN MOUND (Photo 11!)
  // =========================================================================
  // Curved warm cast-stone retaining seat wall along the south-west arc of the lawn mound
  const arcSegs = 12;
  for (let i = 0; i < arcSegs; i++) {
    const a0 = Math.PI * 0.55 + (i / arcSegs) * Math.PI * 0.85;
    const a1 = Math.PI * 0.55 + ((i + 1) / arcSegs) * Math.PI * 0.85;
    const am = (a0 + a1) * 0.5;
    const uA = MOUND_U + Math.cos(am) * (MOUND_RU - 0.4);
    const vA = MOUND_V + Math.sin(am) * (MOUND_RV - 0.4);
    uvBox(uA - 0.85, uA + 0.85, -0.25, 0.56, vA - 0.35, vA + 0.35, C.conc, 0, true);
    uvBox(uA - 0.90, uA + 0.90, 0.56, 0.65, vA - 0.40, vA + 0.40, C.benchTop);
  }
  // Wooden park benches nestled along the north & east rim of the courtyard lawn (Photo 11!)
  woodBench(32.5, -51.5, true);
  woodBench(38.5, -51.5, true);
  woodBench(44.5, -51.5, true);

  // Merge hardscape buckets first
  for (const { hex, glow, pos } of buckets.values()) {
    if (pos.length === 0) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    paint(g, hex, glow);
    parts.push(g);
  }

  // Smooth walkable sloped green lawn mound mesh in CVC courtyard (smooth vertex normals, like smith_carlos_statue.js!)
  {
    const rings = [0.22, 0.46, 0.70, 0.90, 1.0];
    const angSegs = 28;
    const kPos = [], kCol = [], kGlow = [], kIdx = [];
    const colBase = new THREE.Color(C.lawnBase);
    const colMid = new THREE.Color(C.lawnMid);
    const colCrest = new THREE.Color(C.lawnCrest);
    const tmp = new THREE.Color();

    const addV = (du, dv) => {
      const [wx, wz] = uvToWorld(MOUND_U + du, MOUND_V + dv);
      const d = moundDelta(wx, wz);
      const wy = heightAt(wx, wz) - y0 + (d > 0 ? d + 0.03 : -0.14);
      kPos.push(wx - QX, wy, wz - QZ);
      const hn = Math.max(0, Math.min(1, d / MOUND_H));
      if (hn <= 0.5) tmp.lerpColors(colBase, colMid, hn * 2);
      else tmp.lerpColors(colMid, colCrest, (hn - 0.5) * 2);
      kCol.push(tmp.r, tmp.g, tmp.b);
      kGlow.push(0);
    };

    addV(0, 0);
    for (const rn of rings) {
      for (let i = 0; i < angSegs; i++) {
        const a = (i / angSegs) * Math.PI * 2;
        addV(rn * MOUND_RU * Math.cos(a), rn * MOUND_RV * Math.sin(a));
      }
    }
    for (let i = 0; i < angSegs; i++) {
      const iN = (i + 1) % angSegs;
      kIdx.push(0, 1 + iN, 1 + i);
    }
    for (let r = 0; r < rings.length - 1; r++) {
      const r0 = 1 + r * angSegs, r1 = 1 + (r + 1) * angSegs;
      for (let i = 0; i < angSegs; i++) {
        const iN = (i + 1) % angSegs;
        kIdx.push(r0 + i, r1 + iN, r1 + i, r0 + i, r0 + iN, r1 + iN);
      }
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(kPos, 3));
    mg.setAttribute('color', new THREE.Float32BufferAttribute(kCol, 3));
    mg.setAttribute('aGlow', new THREE.Float32BufferAttribute(kGlow, 1));
    mg.setIndex(kIdx);
    mg.computeVertexNormals();
    const mni = mg.toNonIndexed();
    parts.push(mni);
  }

  const geo = mergeGeometries(parts, false);
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(QX, y0, QZ);

  // Walkable surface: the uphill walk slab, and the CVC inner courtyard sloped lawn mound
  mesh.userData.floorAt = (x, z) => {
    const [u, v] = worldToUV(x, z);
    if (u >= WALK.u0 && u <= WALK.u1 && v >= WALK.v0 && v <= WALK.v1) return y0 + walkY(u);
    const d = moundDelta(x, z);
    return d > 0 ? heightAt(x, z) + d : -Infinity;
  };

  // Collision outlines for the uphill ramp Dining Commons security fence & CV2 raised planter wall
  const uvRect = (u0, u1, v0, v1) => [
    uvToWorld(u0, v0), uvToWorld(u1, v0), uvToWorld(u1, v1), uvToWorld(u0, v1),
  ];
  mesh.userData.collide = [
    uvRect(-106.4, -54.0, 8.7, 9.5), // Dining Commons ramp security fence
    uvRect(-54.2, -28, 7.2, 9.4),   // CV2 south raised planter retaining wall
    uvRect(-28.2, -22.9, 8.8, 9.4), // and its end
  ];

  return mesh;
}

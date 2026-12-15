// landmarks/smith_carlos_statue.js: San José State University — "Victory Salute"
// Tommie Smith & John Carlos 1968 Olympic Statue Plaza by Rigo 23 (2005).
//
// Location: Tower Lawn, GPS 37.335500 N, -121.882556 W -> local metres (-120.0, -33.2),
// between Tower Hall, Robert D. Clark Hall, Central Classroom Building, and Dwight Bentel Hall.
//
// Local coordinates (centered at (-120.0, y0, -33.2), facing south +z toward Tower Lawn approach):
//   -x = viewer's left (west): #2 empty Peter Norman solidarity stand & Tommie Smith's raised right fist
//    0 = center:               #1 tall gold stand & Tommie Smith (total height ~6.7 m / 22 ft)
//   +x = viewer's right (east): #3 bronze stand & John Carlos's raised left fist
//
// Single merged BufferGeometry with shared emissive-capable solidMaterial (1 draw call, <= 10k tris).

export default function smithCarlosStatue({ THREE, heightAt, palette, paint, mergeGeometries, material }) {
  const CX = -120.0;
  const CZ = -33.2;
  const y0 = heightAt(CX, CZ);

  // Palette matched to SJSU ground-level reference photos of Rigo 23's sculpture & Tower Lawn plaza
  const PLAZA_LIGHT   = palette?.paving || '#d4cec2';
  const PLAZA_TRIM    = '#bfb7a8';
  const PLAZA_DARK    = '#8e8679';
  const CURB_TERRA    = '#c18766'; // low terracotta-toned curved concrete seating curbs on Tower Lawn
  const CURB_CAP      = '#dbd1c1';
  const PODIUM_CONC   = '#e0dcd2'; // clean architectural concrete of the 3-tier Olympic podium
  const PODIUM_SIDE   = '#ccc7bb'; // foundation slab & shadowed step faces
  const PODIUM_NUM    = '#1e2126'; // crisp black numerals 1, 2, 3
  const TILE_WHITE    = '#f2efe7'; // Peter Norman white ceramic tile plaque & race bibs
  const TILE_DARK     = '#2a2e36';
  const RING_BLUE     = '#1a64b8';
  const RING_YELLOW   = '#e0ad26';
  const RING_BLACK    = '#1c1e22';
  const RING_GREEN    = '#268a4a';
  const RING_RED      = '#c8322c';

  // Heroic sculpture materials (Rigo 23 cobalt/navy ceramic mosaic tracksuits + dark bronze-patina skin)
  const MOSAIC_NAVY   = ['#15223e', '#1b2c50', '#213866', '#28457e', '#1a2a4b', '#2f5294'];
  const MOSAIC_DARK   = ['#121d36', '#172646', '#1e325c', '#233c6e'];
  const SUIT_NAVY     = '#1b2c50';
  const SUIT_INDIGO   = '#131d33';
  const SUIT_GOLD_ACC = '#d1a236';
  const STRIPE_RED    = '#c9332d';
  const STRIPE_WHT    = '#eeebe2';
  const BRONZE_SKIN   = '#4e3728';
  const BRONZE_HIGH   = '#644936';
  const HAIR_DARK     = '#211c19';
  const GLOVE_BLACK   = '#17191d';
  const GLOVE_HIGH    = '#272a31';
  const SOCK_BLACK    = '#1d2026';
  const SHOE_BODY     = '#353942';
  const WOOD_BOX      = '#9e744b';
  const WOOD_INNER    = '#dcd1bc';
  const MEDAL_RIBBON  = '#287a49';
  const MEDAL_GOLD    = '#e0b038';
  const MEDAL_BRONZE  = '#b5703c';
  const PLAQUE_BRONZE = '#735d46';
  const PLAQUE_RIM    = '#be9869';
  const UPLIGHT_WARM  = '#ffe0a3';
  const FIXTURE_DARK  = '#2c3037';

  const parts = [];
  const push = (geo, col, glow = 0) => {
    parts.push(paint(geo, col, glow));
  };

  // Per-facet ceramic mosaic painter: gives Rigo 23's tracksuit surfaces authentic faceted blue tile variation
  // with zero extra geometry or draw calls (runs once at build time on non-indexed triangles).
  function pushMosaic(geo, hexList = MOSAIC_NAVY, seed = 1, glow = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const count = g.attributes.position.count;
    const cols = new Float32Array(count * 3);
    const glows = new Float32Array(count).fill(glow);
    const paletteCols = hexList.map(h => new THREE.Color(h));
    for (let i = 0; i < count; i += 3) {
      const tri = i / 3;
      const h = Math.abs(Math.sin(tri * 12.9898 + seed * 78.233) * 43758.5453) % 1;
      const c = paletteCols[Math.floor(h * paletteCols.length) % paletteCols.length];
      for (let k = 0; k < 3; k++) {
        cols[(i + k) * 3] = c.r;
        cols[(i + k) * 3 + 1] = c.g;
        cols[(i + k) * 3 + 2] = c.b;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glows, 1));
    parts.push(g);
  }

  // Axis-aligned box spanning [x0, x1] x [yBot, yTop] x [z0, z1]
  const box = (x0, x1, yBot, yTop, z0, z1, col, glow = 0) => {
    const dx = x1 - x0, dy = yTop - yBot, dz = z1 - z0;
    if (dx <= 0 || dy <= 0 || dz <= 0) return;
    push(new THREE.BoxGeometry(dx, dy, dz).translate((x0 + x1) / 2, (yBot + yTop) / 2, (z0 + z1) / 2), col, glow);
  };

  // Tapered rectangular frustum (CCW outward winding in right-handed X/Y/Z)
  function frustum(x0, x1, z0, z1, tx0, tx1, tz0, tz1, yBot, yTop, col, glow = 0) {
    const p = [
      [x0, yBot, z0], [x1, yBot, z0], [x1, yBot, z1], [x0, yBot, z1],     // 0..3 bottom
      [tx0, yTop, tz0], [tx1, yTop, tz0], [tx1, yTop, tz1], [tx0, yTop, tz1], // 4..7 top
    ];
    const quads = [
      [3, 2, 6, 7], // +z front
      [1, 0, 4, 5], // -z back
      [0, 3, 7, 4], // -x left
      [2, 1, 5, 6], // +x right
      [4, 7, 6, 5], // +y top
      [0, 1, 2, 3], // -y bottom
    ];
    const pos = [];
    for (const [a, b, c, d] of quads) {
      pos.push(...p[a], ...p[b], ...p[c], ...p[a], ...p[c], ...p[d]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  // Tapered limb/column segment connecting 3D point a to b (optional ceramic mosaic mode)
  const UP = new THREE.Vector3(0, 1, 0);
  function limb(ax, ay, az, bx, by, bz, rBot, rTop, col, seg = 8, scaleZ = 1, glow = 0, mosaicSeed = 0, hSeg = 1) {
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx, by, bz);
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(rTop, rBot, len, seg, hSeg);
    if (scaleZ !== 1) g.scale(1, 1, scaleZ);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
    g.applyQuaternion(q);
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    if (mosaicSeed) pushMosaic(g, Array.isArray(col) ? col : MOSAIC_NAVY, mosaicSeed, glow);
    else push(g, col, glow);
  }

  // Sculpted joint/sphere/ellipsoid at (x, y, z)
  function blob(x, y, z, rx, ry, rz, col, ws = 8, hs = 6, rotX = 0, rotY = 0, rotZ = 0, glow = 0, mosaicSeed = 0) {
    const g = new THREE.SphereGeometry(1, ws, hs);
    g.scale(rx, ry, rz);
    if (rotX) g.rotateX(rotX);
    if (rotY) g.rotateY(rotY);
    if (rotZ) g.rotateZ(rotZ);
    g.translate(x, y, z);
    if (mosaicSeed) pushMosaic(g, Array.isArray(col) ? col : MOSAIC_NAVY, mosaicSeed, glow);
    else push(g, col, glow);
  }

  // Oriented box centered at (x, y, z)
  function obox(x, y, z, w, h, d, rx, ry, rz, col, glow = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    push(g, col, glow);
  }

  // Horizontal ring / arc band on XZ plane (from a0 to a1 radians, 0 = +x, PI/2 = +z)
  function arcWall(rIn, rOut, yBot, yTop, a0, a1, segs, col, glow = 0) {
    const pos = [];
    const quad = (p0, p1, p2, p3) => {
      pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    };
    for (let i = 0; i < segs; i++) {
      const t0 = a0 + (a1 - a0) * (i / segs);
      const t1 = a0 + (a1 - a0) * ((i + 1) / segs);
      const c0 = Math.cos(t0), s0 = Math.sin(t0);
      const c1 = Math.cos(t1), s1 = Math.sin(t1);
      const ib0 = [rIn * c0, yBot, rIn * s0], ib1 = [rIn * c1, yBot, rIn * s1];
      const it0 = [rIn * c0, yTop, rIn * s0], it1 = [rIn * c1, yTop, rIn * s1];
      const ob0 = [rOut * c0, yBot, rOut * s0], ob1 = [rOut * c1, yBot, rOut * s1];
      const ot0 = [rOut * c0, yTop, rOut * s0], ot1 = [rOut * c1, yTop, rOut * s1];
      quad(ob1, ob0, ot0, ot1);
      quad(ib0, ib1, it1, it0);
      quad(ot0, it0, it1, ot1);
      if (i === 0) quad(ob0, ib0, it0, ot0);
      if (i === segs - 1) quad(ib1, ob1, ot1, it1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  // =========================================================================
  // 1. CIRCULAR MEMORIAL PLAZA PAD & CURVED TERRACOTTA SEATING CURBS
  //    Plinths sunk 0.50 m below terrain so there is never a slope gap.
  // =========================================================================
  push(new THREE.CylinderGeometry(7.15, 7.30, 0.58, 28, 1).translate(0, -0.21, 0), PLAZA_LIGHT);

  // Outer perimeter curb ring & inner memorial circle border (proud by 2 cm to avoid z-fighting)
  arcWall(6.76, 7.22, -0.50, 0.11, 0, Math.PI * 2, 28, PLAZA_TRIM);
  arcWall(4.30, 4.62, 0.08, 0.105, 0, Math.PI * 2, 28, PLAZA_DARK);

  // Radial paving accent bands (4 cardinal compass rays inside the plaza)
  box(-0.22, 0.22, 0.08, 0.10, 4.62, 6.76, PLAZA_TRIM);
  box(-0.22, 0.22, 0.08, 0.10, -6.76, -4.62, PLAZA_TRIM);
  box(-6.76, -4.62, 0.08, 0.10, -0.22, 0.22, PLAZA_TRIM);
  box(4.62, 6.76, 0.08, 0.10, -0.22, 0.22, PLAZA_TRIM);

  // Three low curved terracotta-sandstone seating/retaining curbs framing the plaza
  // Wide south opening keeps the full 3-tier podium & bronze plaque completely clear from Tower Lawn
  const seatArcs = [
    [-Math.PI * 0.84, -Math.PI * 0.16], // North rear curved bench arc
    [Math.PI * 0.08, Math.PI * 0.31],   // Southeast flanking bench arc
    [Math.PI * 0.69, Math.PI * 0.92],   // Southwest flanking bench arc
  ];
  for (const [a0, a1] of seatArcs) {
    const segs = Math.max(6, Math.round((a1 - a0) * 8));
    arcWall(6.32, 7.00, -0.50, 0.46, a0, a1, segs, CURB_TERRA);
    arcWall(6.26, 7.06, 0.46, 0.53, a0 - 0.01, a1 + 0.01, segs, CURB_CAP);
    // Subtle warm under-lip night glow strip along the inner seating curb
    arcWall(6.28, 6.34, 0.41, 0.455, a0 + 0.03, a1 - 0.03, segs, UPLIGHT_WARM, 0.65);
  }

  // =========================================================================
  // 2. ICONIC 3-TIER OLYMPIC VICTORY PODIUM (faithful to Rigo 23 / SJSU photos)
  //    Viewer facing north (-z):
  //      Left (-x)  = #2 Empty Peter Norman solidarity stand (top y = 0.80 m)
  //      Center (0) = #1 Tallest stand for Tommie Smith      (top y = 1.28 m)
  //      Right (+x) = #3 Lowest stand for John Carlos        (top y = 0.58 m)
  // =========================================================================
  // Concrete foundation step slab under podium (sunk 0.50 m below ground)
  box(-2.96, 2.96, -0.50, 0.22, -1.00, 1.12, PODIUM_SIDE);
  // Subtle polychrome blue/gold ceramic mosaic reveal accent along front step riser
  box(-2.98, 2.98, 0.08, 0.14, -1.02, 1.14, PLAZA_DARK);
  box(-2.80, 2.80, 0.145, 0.205, 1.115, 1.145, SUIT_NAVY);
  box(-1.05, 1.05, 0.155, 0.195, 1.128, 1.158, SUIT_GOLD_ACC);
  // Warm night uplight grazing strips tucked right against podium base front & back
  box(-2.68, 2.68, 0.21, 0.245, 0.86, 0.92, UPLIGHT_WARM, 0.88);
  box(-2.55, 2.55, 0.21, 0.245, -0.78, -0.72, UPLIGHT_WARM, 0.55);

  // Podium #1 (Center, tallest, slightly battered/flared upward and projecting forward)
  const Y1_TOP = 1.28;
  frustum(-1.00, 1.00, -0.62, 0.78, -1.08, 1.08, -0.68, 0.88, 0.22, Y1_TOP, PODIUM_CONC);

  // Podium #2 (Viewer's left, empty for visitors — Peter Norman's spot)
  const Y2_TOP = 0.80;
  frustum(-2.60, -1.00, -0.58, 0.62, -2.68, -1.04, -0.62, 0.68, 0.22, Y2_TOP, PODIUM_CONC);

  // Podium #3 (Viewer's right, John Carlos)
  const Y3_TOP = 0.58;
  frustum(1.00, 2.56, -0.58, 0.62, 1.04, 2.64, -0.62, 0.68, 0.22, Y3_TOP, PODIUM_CONC);

  // Clean subtle coping reveal on the top rim of each podium tier
  box(-1.09, 1.09, Y1_TOP - 0.04, Y1_TOP - 0.005, -0.695, 0.895, PLAZA_TRIM);
  box(-2.69, -1.04, Y2_TOP - 0.032, Y2_TOP - 0.005, -0.635, 0.695, PLAZA_TRIM);
  box(1.04, 2.65, Y3_TOP - 0.032, Y3_TOP - 0.005, -0.635, 0.695, PLAZA_TRIM);

  // --- Peter Norman's white ceramic tile plaque inlaid on top of empty #2 stand ---
  // ("FELLOW ATHLETE AUSTRALIAN PETER NORMAN STOOD HERE IN SOLIDARITY TAKE A STAND")
  box(-2.24, -1.44, Y2_TOP, Y2_TOP + 0.016, -0.42, 0.44, TILE_DARK);
  box(-2.21, -1.47, Y2_TOP + 0.012, Y2_TOP + 0.024, -0.39, 0.41, TILE_WHITE);
  for (let row = 0; row < 5; row++) {
    const rz = -0.30 + row * 0.145;
    box(-2.12, -1.56, Y2_TOP + 0.022, Y2_TOP + 0.030, rz - 0.016, rz + 0.016, TILE_DARK);
  }

  // --- Podium Front Graphics: Bold Numerals "1", "2", "3" & 5 Interlocking Olympic Rings ---
  const frontZ1 = y => 0.78 + (0.88 - 0.78) * ((y - 0.22) / (Y1_TOP - 0.22)) + 0.028;
  const frontZ2 = y => 0.62 + (0.68 - 0.62) * ((y - 0.22) / (Y2_TOP - 0.22)) + 0.028;
  const frontZ3 = y => 0.62 + (0.68 - 0.62) * ((y - 0.22) / (Y3_TOP - 0.22)) + 0.028;

  // Bold numeral "1" centered high on #1 front face
  obox(0, 1.04, frontZ1(1.04), 0.055, 0.26, 0.032, -0.094, 0, 0, PODIUM_NUM);

  // 5 Interlocking Olympic Rings on #1 front face (sized to read cleanly from 15–30 m)
  const rings = [
    [-0.30, 0.69, RING_BLUE],
    [0.00,  0.69, RING_BLACK],
    [0.30,  0.69, RING_RED],
    [-0.15, 0.55, RING_YELLOW],
    [0.15,  0.55, RING_GREEN],
  ];
  for (const [rx, ry, rcol] of rings) {
    const g = new THREE.TorusGeometry(0.125, 0.022, 6, 14);
    g.rotateX(-0.094);
    g.translate(rx, ry, frontZ1(ry) + 0.006);
    push(g, rcol, 0.16);
  }

  // Bold numeral "2" on #2 front face
  const x2 = -1.84;
  const stroke2 = (dx, y, w, h) => obox(x2 + dx, y, frontZ2(y), w, h, 0.032, -0.10, 0, 0, PODIUM_NUM);
  stroke2(0.0, 0.65, 0.16, 0.038);
  stroke2(0.062, 0.59, 0.038, 0.12);
  stroke2(0.0, 0.53, 0.16, 0.038);
  stroke2(-0.062, 0.47, 0.038, 0.12);
  stroke2(0.0, 0.41, 0.17, 0.038);

  // Bold numeral "3" on #3 front face
  const x3 = 1.80;
  const stroke3 = (dx, y, w, h) => obox(x3 + dx, y, frontZ3(y), w, h, 0.032, -0.16, 0, 0, PODIUM_NUM);
  stroke3(0.0, 0.49, 0.14, 0.032);
  stroke3(0.054, 0.445, 0.032, 0.095);
  stroke3(0.010, 0.40, 0.12, 0.030);
  stroke3(0.054, 0.355, 0.032, 0.095);
  stroke3(0.0, 0.31, 0.14, 0.032);

  // Two iconic black Puma suede track shoes resting on the podium (real detail from SJSU photos)
  function trackShoe(sx, sy, sz, rotY) {
    obox(sx, sy + 0.025, sz, 0.38, 0.05, 0.14, 0, rotY, 0, STRIPE_WHT);
    obox(sx, sy + 0.08, sz, 0.36, 0.09, 0.13, 0, rotY, 0, SHOE_BODY);
    obox(sx - Math.cos(rotY) * 0.07, sy + 0.135, sz + Math.sin(rotY) * 0.07, 0.18, 0.06, 0.125, 0, rotY, 0, SOCK_BLACK);
  }
  trackShoe(0.70, Y1_TOP, 0.36, -0.18);  // Smith's shoe on right edge of #1
  trackShoe(2.32, Y3_TOP, 0.28, -0.12);  // Carlos's shoe on outer right edge of #3

  // =========================================================================
  // 3. FOREGROUND CIRCULAR BRONZE COMMEMORATIVE PLAQUE PEDESTAL (added 2008)
  //    Cleanly sloped top drum so the tilted bronze disk never clips the concrete!
  // =========================================================================
  const PZ = 2.72;
  const plaqueTilt = 0.34; // ~19.5 deg tilted toward approaching viewer (+z)
  box(-0.56, 0.56, -0.50, 0.17, PZ - 0.56, PZ + 0.56, PODIUM_SIDE);
  // Concrete pedestal drum (kept cleanly below the lowest front edge of the tilted plaque)
  push(new THREE.CylinderGeometry(0.41, 0.43, 0.25, 16, 1).translate(0, 0.295, PZ), PODIUM_CONC);
  // Sloped concrete backing cradle matching the exact plaque tilt angle (zero clipping!)
  const cradle = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 16, 1);
  cradle.rotateX(plaqueTilt);
  cradle.translate(0, 0.51, PZ - 0.02);
  push(cradle, PODIUM_CONC);
  // Circular bronze commemorative plaque disk & polished laurel rim resting flush on top
  const plaqueDisk = new THREE.CylinderGeometry(0.45, 0.45, 0.045, 18, 1);
  plaqueDisk.rotateX(plaqueTilt);
  plaqueDisk.translate(0, 0.595, PZ + 0.01);
  push(plaqueDisk, PLAQUE_BRONZE, 0.14);
  const plaqueRim = new THREE.TorusGeometry(0.42, 0.025, 6, 18);
  plaqueRim.rotateX(Math.PI / 2 + plaqueTilt);
  plaqueRim.translate(0, 0.622, PZ + 0.018);
  push(plaqueRim, PLAQUE_RIM, 0.24);
  // Subtle warm accent uplight collar at base of plaque pedestal
  const plaqueGlow = new THREE.TorusGeometry(0.45, 0.02, 5, 16);
  plaqueGlow.rotateX(Math.PI / 2);
  plaqueGlow.translate(0, 0.18, PZ);
  push(plaqueGlow, UPLIGHT_WARM, 0.85);

  // 4 ground architectural uplight fixtures aimed up at the monument at night
  const uplights = [[-2.05, 1.58], [0.0, 1.68], [2.00, 1.58], [0.0, -1.48]];
  for (const [ux, uz] of uplights) {
    push(new THREE.CylinderGeometry(0.14, 0.16, 0.11, 8, 1).translate(ux, 0.115, uz), FIXTURE_DARK);
    push(new THREE.CylinderGeometry(0.10, 0.10, 0.03, 8, 1).translate(ux, 0.175, uz), UPLIGHT_WARM, 1.0);
  }

  // =========================================================================
  // 4. HEROIC SCULPTURE HELPERS (Organic sculpted heads, fists, mosaic limbs)
  // =========================================================================
  function sculptedHead(hx, hy, hz, scale, yaw = 0, bowTilt = 0.66) {
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    // Athletic bronze neck leaning forward into the bowed head
    limb(hx, hy - 0.24 * scale, hz - 0.05 * scale,
      hx + sy * 0.04 * scale, hy + 0.04 * scale, hz + cy * 0.06 * scale,
      0.135 * scale, 0.118 * scale, BRONZE_SKIN, 8);
    // Sculpted cranium (smooth athletic proportions, bowed solemnly downward)
    blob(hx + sy * 0.06 * scale, hy + 0.18 * scale, hz + cy * 0.08 * scale,
      0.168 * scale, 0.222 * scale, 0.198 * scale, BRONZE_SKIN, 10, 7, bowTilt, yaw, 0);
    // Tapered jawline / chin tucked downward toward chest
    blob(hx + sy * 0.12 * scale, hy + 0.02 * scale, hz + cy * 0.14 * scale,
      0.115 * scale, 0.115 * scale, 0.125 * scale, BRONZE_SKIN, 8, 6, bowTilt, yaw, 0);
    // Close-cropped dark hair cap wrapping crown & back of head
    blob(hx + sy * 0.01 * scale, hy + 0.25 * scale, hz + cy * 0.02 * scale,
      0.172 * scale, 0.165 * scale, 0.194 * scale, HAIR_DARK, 10, 6, bowTilt - 0.18, yaw, 0);
    // Subtle sculpted cheekbones & nose bridge (organic ellipsoids, no harsh boxes)
    blob(hx + sy * 0.17 * scale, hy + 0.09 * scale, hz + cy * 0.19 * scale,
      0.042 * scale, 0.065 * scale, 0.058 * scale, BRONZE_HIGH, 6, 5, bowTilt, yaw, 0);
    blob(hx + sy * 0.13 * scale, hy + 0.14 * scale, hz + cy * 0.16 * scale,
      0.118 * scale, 0.048 * scale, 0.065 * scale, BRONZE_HIGH, 7, 5, bowTilt, yaw, 0);
  }

  function clenchedFist(fx, fy, fz, scale, handedness) {
    // handedness: -1 = right hand (thumb on inner +x side), +1 = left hand (thumb on inner -x side)
    // Black glove wrist cuff
    limb(fx, fy - 0.14 * scale, fz, fx, fy - 0.01 * scale, fz, 0.088 * scale, 0.096 * scale, GLOVE_BLACK, 8);
    // Sculpted clenched fist mass (bold, crisp silhouette at 15–50 m)
    blob(fx, fy + 0.125 * scale, fz, 0.132 * scale, 0.150 * scale, 0.122 * scale, GLOVE_BLACK, 9, 7);
    // Curled fingers knuckle ridge across front of fist
    blob(fx, fy + 0.155 * scale, fz + 0.052 * scale, 0.120 * scale, 0.088 * scale, 0.072 * scale, GLOVE_HIGH, 8, 5);
    // Wrapped thumb locking across front lower knuckles
    obox(fx - handedness * 0.025 * scale, fy + 0.055 * scale, fz + 0.095 * scale,
      0.155 * scale, 0.062 * scale, 0.058 * scale, 0, 0, handedness * 0.22, GLOVE_HIGH);
  }

  // Sculpted mosaic track leg: natural calf/thigh taper, bare bronze ankle & foot, red-white outer stripes
  function trackLeg(footX, footZ, hipX, hipZ, yBase, legLen, outerDir, seed) {
    const yCuff = yBase + 0.42;
    const yKnee = yBase + legLen * 0.50;
    const yHip  = yBase + legLen;
    const kneeX = footX + (hipX - footX) * 0.48;
    const kneeZ = footZ + (hipZ - footZ) * 0.48 + 0.055;

    // Shoeless sculpted foot planted firmly on podium (black-socked/bronze tone matching real statue)
    blob(footX, yBase + 0.058, footZ + 0.11, 0.092, 0.058, 0.225, BRONZE_SKIN, 8, 5, 0, outerDir * 0.10, 0);
    blob(footX, yBase + 0.082, footZ - 0.03, 0.082, 0.082, 0.100, BRONZE_SKIN, 7, 5);
    // Bare bronze lower shin rising into cropped track pant cuff
    limb(footX, yBase + 0.09, footZ - 0.01,
      footX * 0.82 + kneeX * 0.18, yCuff + 0.04, footZ * 0.80 + kneeZ * 0.20,
      0.084, 0.108, BRONZE_SKIN, 8);
    // Lower mosaic track pant leg (cuff to knee, multi-segment for rich faceted ceramic mosaic!)
    limb(footX * 0.80 + kneeX * 0.20, yCuff, footZ * 0.80 + kneeZ * 0.20, kneeX, yKnee, kneeZ,
      0.152, 0.188, MOSAIC_NAVY, 9, 1.08, 0, seed, 3);
    // Sculpted knee & upper thigh mosaic track pant leg (knee to hip)
    blob(kneeX, yKnee, kneeZ, 0.186, 0.170, 0.200, MOSAIC_NAVY, 8, 5, 0, 0, 0, 0, seed + 1);
    limb(kneeX, yKnee - 0.04, kneeZ, hipX, yHip, hipZ,
      0.188, 0.228, MOSAIC_NAVY, 9, 1.10, 0, seed + 2, 3);

    // Iconic red & white vertical USA racing stripes running down outer seam of leg
    const sxBot = footX * 0.80 + kneeX * 0.20 + outerDir * 0.156;
    const sxMid = kneeX + outerDir * 0.192;
    const sxTop = hipX + outerDir * 0.226;
    limb(sxBot, yCuff + 0.02, footZ * 0.80 + kneeZ * 0.20, sxMid, yKnee, kneeZ, 0.034, 0.036, STRIPE_WHT, 5);
    limb(sxMid, yKnee, kneeZ, sxTop, yHip - 0.04, hipZ, 0.036, 0.038, STRIPE_WHT, 5);
    limb(sxBot + outerDir * 0.014, yCuff + 0.02, footZ * 0.80 + kneeZ * 0.20,
      sxMid + outerDir * 0.014, yKnee, kneeZ, 0.020, 0.022, STRIPE_RED, 5);
    limb(sxMid + outerDir * 0.014, yKnee, kneeZ,
      sxTop + outerDir * 0.014, yHip - 0.04, hipZ, 0.022, 0.024, STRIPE_RED, 5);
  }

  // =========================================================================
  // 5. TOMMIE SMITH (Center #1 stand, y = 1.28 m -> fist peak ~6.74 m / 22 ft)
  //    Zipped cobalt/navy ceramic mosaic USA tracksuit, white bib "307", gold medal,
  //    right arm raised boldly upward-outward with black-gloved fist (viewer's LEFT),
  //    left arm lowered holding wooden medal box, head solemnly bowed.
  // =========================================================================
  {
    const sx = -0.02, sz = 0.02, yB = Y1_TOP; // standing on #1 at y = 1.28 m
    const legLen = 2.02;                      // hip at y = 3.30 m
    const yHip = yB + legLen;
    const yWaist = yHip + 0.18;               // 3.48 m
    const yChest = yWaist + 0.72;             // 4.20 m
    const yShould = yWaist + 1.06;            // 4.54 m

    // Sculpted ceramic mosaic track legs (natural stance)
    trackLeg(sx - 0.21, sz + 0.02, sx - 0.19, sz, yB, legLen, -1, 11);
    trackLeg(sx + 0.20, sz + 0.04, sx + 0.19, sz, yB, legLen, +1, 21);

    // Pelvis / hips bridge in ceramic mosaic
    blob(sx, yHip + 0.02, sz, 0.41, 0.24, 0.27, MOSAIC_NAVY, 10, 6, 0, 0, 0, 0, 31);

    // Ribbed red-white-navy tracksuit waistband
    limb(sx, yHip + 0.08, sz, sx, yWaist + 0.07, sz, 0.375, 0.365, STRIPE_WHT, 10, 0.72);
    limb(sx, yHip + 0.13, sz, sx, yWaist + 0.02, sz, 0.388, 0.382, STRIPE_RED, 10, 0.72);

    // Organic sculpted V-tapered athletic torso (zipped cobalt/navy ceramic mosaic jacket)
    limb(sx, yWaist + 0.04, sz, sx, yChest, sz + 0.01, 0.355, 0.445, MOSAIC_NAVY, 11, 0.66, 0, 41, 3);
    limb(sx, yChest - 0.04, sz + 0.01, sx, yShould + 0.02, sz - 0.01, 0.445, 0.485, MOSAIC_NAVY, 11, 0.62, 0, 45, 2);
    // Broad sculpted shoulder cap & deltoids
    blob(sx, yShould - 0.03, sz - 0.01, 0.49, 0.16, 0.26, MOSAIC_NAVY, 10, 5, 0, 0, 0, 0, 49);
    blob(sx - 0.44, yShould - 0.03, sz - 0.01, 0.19, 0.18, 0.19, MOSAIC_NAVY, 8, 6, 0, 0, 0, 0, 51);
    blob(sx + 0.44, yShould - 0.04, sz - 0.01, 0.19, 0.18, 0.19, MOSAIC_NAVY, 8, 6, 0, 0, 0, 0, 53);
    // High athletic collar
    limb(sx, yShould - 0.02, sz - 0.01, sx, yShould + 0.14, sz + 0.01, 0.21, 0.18, SUIT_INDIGO, 9, 0.92);

    // White race bib ("307") nestled flush on front torso
    obox(sx - 0.03, yWaist + 0.44, sz + 0.285, 0.34, 0.32, 0.032, -0.06, 0, 0, STRIPE_WHT);
    obox(sx - 0.11, yWaist + 0.44, sz + 0.305, 0.045, 0.17, 0.018, -0.06, 0, 0, TILE_DARK);
    obox(sx - 0.02, yWaist + 0.44, sz + 0.305, 0.065, 0.17, 0.018, -0.06, 0, 0, TILE_DARK);
    obox(sx + 0.07, yWaist + 0.44, sz + 0.305, 0.045, 0.17, 0.018, -0.06, 0, 0, TILE_DARK);

    // Red/white vertical "USA" emblem & circular white OPHR human-rights badge on left chest (+x)
    obox(sx + 0.19, yChest + 0.05, sz + 0.282, 0.105, 0.30, 0.032, -0.06, 0, 0, STRIPE_RED);
    obox(sx + 0.19, yChest + 0.05, sz + 0.300, 0.042, 0.24, 0.018, -0.06, 0, 0, STRIPE_WHT);
    blob(sx + 0.21, yChest + 0.24, sz + 0.285, 0.062, 0.062, 0.026, STRIPE_WHT, 8, 5);

    // Green Olympic medal ribbon + Gold Medal on chest
    limb(sx - 0.15, yShould + 0.05, sz + 0.16, sx - 0.02, yChest - 0.06, sz + 0.295, 0.030, 0.026, MEDAL_RIBBON, 6);
    limb(sx + 0.15, yShould + 0.05, sz + 0.16, sx + 0.02, yChest - 0.06, sz + 0.295, 0.030, 0.026, MEDAL_RIBBON, 6);
    push(new THREE.CylinderGeometry(0.085, 0.085, 0.032, 10, 1).rotateX(Math.PI / 2).translate(sx, yChest - 0.12, sz + 0.305),
      MEDAL_GOLD, 0.18);

    // Solemnly bowed sculpted bronze head (crown ~5.32 m)
    sculptedHead(sx, yShould + 0.26, sz + 0.04, 1.40, -0.10, 0.66);

    // --- RAISED RIGHT ARM (viewer's LEFT, -x) dynamic upward-outward triumph (~6.74 m / 22 ft!) ---
    const shR = [sx - 0.45, yShould - 0.02, sz - 0.01];
    const elR = [sx - 0.84, yShould + 0.86, sz + 0.06];
    const wrR = [sx - 1.15, yShould + 1.84, sz + 0.12];
    limb(shR[0], shR[1], shR[2], elR[0], elR[1], elR[2], 0.165, 0.145, MOSAIC_NAVY, 8, 1, 0, 61, 2);
    const cuR0 = [shR[0] * 0.18 + elR[0] * 0.82, shR[1] * 0.18 + elR[1] * 0.82, shR[2] * 0.18 + elR[2] * 0.82];
    const cuR1 = [shR[0] * 0.02 + elR[0] * 0.98, shR[1] * 0.02 + elR[1] * 0.98, shR[2] * 0.02 + elR[2] * 0.98];
    limb(cuR0[0], cuR0[1], cuR0[2], cuR1[0], cuR1[1], cuR1[2], 0.155, 0.152, STRIPE_WHT, 8);
    limb(cuR0[0] * 0.5 + cuR1[0] * 0.5, cuR0[1] * 0.5 + cuR1[1] * 0.5, cuR0[2] * 0.5 + cuR1[2] * 0.5,
      cuR1[0], cuR1[1], cuR1[2], 0.162, 0.158, STRIPE_RED, 8);
    // Muscular bare bronze forearm & iconic raised black-gloved right fist
    blob(elR[0], elR[1], elR[2], 0.126, 0.126, 0.126, BRONZE_SKIN, 7, 5);
    limb(elR[0], elR[1], elR[2], wrR[0], wrR[1], wrR[2], 0.126, 0.092, BRONZE_HIGH, 8);
    clenchedFist(wrR[0] - 0.03, wrR[1] + 0.12, wrR[2] + 0.01, 1.42, -1);

    // --- LOWERED LEFT ARM (viewer's RIGHT, +x) cradling the wooden Olympic medal box ---
    const shL = [sx + 0.45, yShould - 0.04, sz - 0.01];
    const elL = [sx + 0.58, yWaist + 0.42, sz + 0.05];
    const haL = [sx + 0.44, yHip - 0.06, sz + 0.26];
    limb(shL[0], shL[1], shL[2], elL[0], elL[1], elL[2], 0.162, 0.145, MOSAIC_NAVY, 8, 1, 0, 65, 2);
    limb(elL[0] * 0.84 + shL[0] * 0.16, elL[1] * 0.84 + shL[1] * 0.16, elL[2] * 0.84 + shL[2] * 0.16,
      elL[0], elL[1], elL[2], 0.154, 0.150, STRIPE_RED, 8);
    blob(elL[0], elL[1], elL[2], 0.122, 0.122, 0.122, BRONZE_SKIN, 7, 5);
    limb(elL[0], elL[1], elL[2], haL[0], haL[1], haL[2], 0.122, 0.090, BRONZE_HIGH, 8);
    blob(haL[0], haL[1], haL[2], 0.105, 0.120, 0.095, BRONZE_SKIN, 7, 5);

    // Rectangular wooden medal/olive-branch presentation box held at left hip
    obox(sx + 0.30, yHip - 0.02, sz + 0.28, 0.62, 0.34, 0.08, 0.04, 0.08, -0.06, WOOD_BOX);
    obox(sx + 0.30, yHip - 0.02, sz + 0.315, 0.52, 0.25, 0.028, 0.04, 0.08, -0.06, WOOD_INNER);
  }

  // =========================================================================
  // 6. JOHN CARLOS (Right #3 stand, y = 0.58 m -> fist peak ~5.60 m)
  //    Unzipped ceramic mosaic USA jacket over dark shirt & protest beads,
  //    bronze medal, left arm raised with iconic slight inward elbow bend &
  //    black-gloved fist (viewer's RIGHT), right arm relaxed, head bowed.
  // =========================================================================
  {
    const cx = 1.66, cz = -0.04, yB = Y3_TOP; // standing on #3 at y = 0.58 m
    const legLen = 1.96;                      // hip at y = 2.54 m
    const yHip = yB + legLen;
    const yWaist = yHip + 0.17;               // 2.71 m
    const yChest = yWaist + 0.70;             // 3.41 m
    const yShould = yWaist + 1.03;            // 3.74 m

    // Sculpted ceramic mosaic track legs
    trackLeg(cx - 0.20, cz + 0.02, cx - 0.19, cz, yB, legLen, -1, 71);
    trackLeg(cx + 0.20, cz + 0.02, cx + 0.19, cz, yB, legLen, +1, 81);

    // Pelvis / hips bridge in ceramic mosaic
    blob(cx, yHip + 0.02, cz, 0.40, 0.23, 0.26, MOSAIC_NAVY, 10, 6, 0, 0, 0, 0, 91);

    // Sculpted athletic torso (cobalt/navy ceramic mosaic jacket with open front dark-shirt inset)
    limb(cx, yWaist + 0.04, cz, cx, yChest, cz + 0.01, 0.345, 0.435, MOSAIC_DARK, 11, 0.66, 0, 101, 3);
    limb(cx, yChest - 0.04, cz + 0.01, cx, yShould + 0.02, cz - 0.01, 0.435, 0.475, MOSAIC_NAVY, 11, 0.62, 0, 105, 2);
    // Open unzipped jacket front vertical chest channel (dark inner shirt visible down center)
    obox(cx, (yWaist + yShould) * 0.51, cz + 0.245, 0.17, yShould - yWaist - 0.04, 0.08, -0.05, 0, 0, SUIT_INDIGO);
    // Tapered open jacket lapel ridges flanking the dark inner shirt
    limb(cx - 0.14, yWaist + 0.08, cz + 0.22, cx - 0.18, yShould - 0.04, cz + 0.24, 0.09, 0.10, MOSAIC_NAVY, 7, 0.75, 0, 109, 2);
    limb(cx + 0.14, yWaist + 0.08, cz + 0.22, cx + 0.18, yShould - 0.04, cz + 0.24, 0.09, 0.10, MOSAIC_NAVY, 7, 0.75, 0, 113, 2);
    // Red-white ribbed jacket hem bands on left/right sides (leaving open center gap)
    limb(cx, yWaist + 0.02, cz, cx, yWaist + 0.11, cz, 0.365, 0.360, STRIPE_WHT, 10, 0.72);
    limb(cx, yWaist + 0.045, cz, cx, yWaist + 0.085, cz, 0.376, 0.372, STRIPE_RED, 10, 0.72);
    obox(cx, yWaist + 0.065, cz + 0.255, 0.16, 0.10, 0.06, 0, 0, 0, SUIT_INDIGO);

    // Broad sculpted shoulders & open collar
    blob(cx, yShould - 0.03, cz - 0.01, 0.47, 0.15, 0.25, MOSAIC_NAVY, 10, 5, 0, 0, 0, 0, 117);
    blob(cx - 0.42, yShould - 0.04, cz - 0.01, 0.185, 0.175, 0.185, MOSAIC_NAVY, 8, 6, 0, 0, 0, 0, 119);
    blob(cx + 0.42, yShould - 0.03, cz - 0.01, 0.185, 0.175, 0.185, MOSAIC_NAVY, 8, 6, 0, 0, 0, 0, 121);
    limb(cx, yShould - 0.02, cz - 0.02, cx, yShould + 0.12, cz - 0.01, 0.21, 0.185, SUIT_NAVY, 9, 0.90);

    // Split white race bib ("5" on right panel, "9" on left panel)
    obox(cx - 0.24, yWaist + 0.35, cz + 0.268, 0.19, 0.27, 0.028, -0.05, -0.18, 0, STRIPE_WHT);
    obox(cx - 0.24, yWaist + 0.35, cz + 0.285, 0.07, 0.15, 0.016, -0.05, -0.18, 0, TILE_DARK);
    obox(cx + 0.24, yWaist + 0.35, cz + 0.268, 0.20, 0.28, 0.028, -0.05, 0.18, 0, STRIPE_WHT);
    obox(cx + 0.24, yWaist + 0.35, cz + 0.285, 0.07, 0.15, 0.016, -0.05, 0.18, 0, TILE_DARK);

    // Vertical red/white "USA" & circular white OPHR badge on left chest (+x)
    obox(cx + 0.23, yChest + 0.18, cz + 0.272, 0.10, 0.25, 0.030, -0.05, 0.15, 0, STRIPE_RED);
    obox(cx + 0.23, yChest + 0.18, cz + 0.288, 0.04, 0.20, 0.016, -0.05, 0.15, 0, STRIPE_WHT);
    blob(cx + 0.27, yChest + 0.34, cz + 0.275, 0.060, 0.060, 0.025, STRIPE_WHT, 8, 5);

    // Green Olympic medal ribbon + Bronze Medal + colorful Pan-African protest beads down open chest
    limb(cx - 0.12, yShould + 0.04, cz + 0.15, cx - 0.02, yChest - 0.05, cz + 0.285, 0.028, 0.024, MEDAL_RIBBON, 6);
    limb(cx + 0.12, yShould + 0.04, cz + 0.15, cx + 0.02, yChest - 0.05, cz + 0.285, 0.028, 0.024, MEDAL_RIBBON, 6);
    push(new THREE.CylinderGeometry(0.082, 0.082, 0.032, 10, 1).rotateX(Math.PI / 2).translate(cx, yChest - 0.11, cz + 0.295),
      MEDAL_BRONZE, 0.16);
    const beadCols = [STRIPE_RED, SUIT_GOLD_ACC, RING_GREEN, GLOVE_BLACK];
    for (let i = 0; i < 6; i++) {
      const by = yWaist + 0.16 + i * 0.085;
      blob(cx - 0.045, by, cz + 0.285, 0.025, 0.030, 0.025, beadCols[i % 4], 6, 4);
      blob(cx + 0.045, by, cz + 0.285, 0.025, 0.030, 0.025, beadCols[(i + 2) % 4], 6, 4);
    }

    // Solemnly bowed sculpted bronze head (turned slightly inward toward Smith, crown ~4.52 m)
    sculptedHead(cx, yShould + 0.24, cz + 0.04, 1.38, -0.22, 0.68);

    // --- RAISED LEFT ARM (viewer's RIGHT, +x) with iconic inward-bent elbow salute (~5.60 m peak) ---
    const shL = [cx + 0.44, yShould - 0.03, cz - 0.01];
    const elL = [cx + 0.78, yShould + 0.70, cz + 0.03];
    const wrL = [cx + 0.54, yShould + 1.50, cz + 0.12];
    limb(shL[0], shL[1], shL[2], elL[0], elL[1], elL[2], 0.162, 0.145, MOSAIC_NAVY, 8, 1, 0, 131, 2);
    const cuL0 = [shL[0] * 0.18 + elL[0] * 0.82, shL[1] * 0.18 + elL[1] * 0.82, shL[2] * 0.18 + elL[2] * 0.82];
    const cuL1 = [shL[0] * 0.02 + elL[0] * 0.98, shL[1] * 0.02 + elL[1] * 0.98, shL[2] * 0.02 + elL[2] * 0.98];
    limb(cuL0[0], cuL0[1], cuL0[2], cuL1[0], cuL1[1], cuL1[2], 0.154, 0.150, STRIPE_WHT, 8);
    limb(cuL0[0] * 0.5 + cuL1[0] * 0.5, cuL0[1] * 0.5 + cuL1[1] * 0.5, cuL0[2] * 0.5 + cuL1[2] * 0.5,
      cuL1[0], cuL1[1], cuL1[2], 0.160, 0.156, STRIPE_RED, 8);
    blob(elL[0], elL[1], elL[2], 0.124, 0.124, 0.124, BRONZE_SKIN, 7, 5);
    limb(elL[0], elL[1], elL[2], wrL[0], wrL[1], wrL[2], 0.124, 0.090, BRONZE_HIGH, 8);
    clenchedFist(wrL[0] - 0.03, wrL[1] + 0.12, wrL[2] + 0.01, 1.40, +1);

    // --- LOWERED RIGHT ARM (inner side, resting calmly along thigh) ---
    const shR = [cx - 0.44, yShould - 0.04, cz - 0.01];
    const elR = [cx - 0.52, yWaist + 0.36, cz + 0.03];
    const haR = [cx - 0.44, yHip - 0.16, cz + 0.12];
    limb(shR[0], shR[1], shR[2], elR[0], elR[1], elR[2], 0.158, 0.142, MOSAIC_NAVY, 8, 1, 0, 135, 2);
    limb(elR[0] * 0.84 + shR[0] * 0.16, elR[1] * 0.84 + shR[1] * 0.16, elR[2] * 0.84 + shR[2] * 0.16,
      elR[0], elR[1], elR[2], 0.150, 0.146, STRIPE_RED, 8);
    blob(elR[0], elR[1], elR[2], 0.118, 0.118, 0.118, BRONZE_SKIN, 7, 5);
    limb(elR[0], elR[1], elR[2], haR[0], haR[1], haR[2], 0.118, 0.088, BRONZE_HIGH, 8);
    blob(haR[0], haR[1], haR[2], 0.095, 0.125, 0.090, BRONZE_SKIN, 7, 5);
  }

  // Merge all parts into ONE non-indexed BufferGeometry (1 draw call)
  const clean = parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    if (ni.attributes.normal) ni.deleteAttribute('normal');
    return ni;
  });
  const geo = mergeGeometries(clean, false);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(CX, y0, CZ);
  return mesh;
}

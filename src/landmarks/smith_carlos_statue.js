// landmarks/smith_carlos_statue.js: San José State University — "Victory Salute"
// Tommie Smith & John Carlos 1968 Olympic Statue Plaza by Rigo 23 (2005),
// paired with the circular terracotta brick seating plaza to the north (-120.7, -52.5)
// and the smooth walkable grassy knoll behind the statue (-113.5, -21.5).
//
// Location: Tower Lawn, GPS 37.335500 N, -121.882556 W -> local metres (-120.0, -33.2),
// between Tower Hall, Robert D. Clark Hall, Central Classroom Building, and Dwight Bentel Hall.
//
// Statue local coordinates (before rotating by STATUE_ROT = Math.PI + 0.30 to face NNW toward
// the circular terracotta plaza & Clark Hall):
//   -x = viewer's left:  #2 empty Peter Norman solidarity stand & Tommie Smith's raised right fist
//    0 = center:         #1 tall gold stand & Tommie Smith (total height ~6.7 m / 22 ft)
//   +x = viewer's right: #3 bronze stand & John Carlos's raised left fist
//
// Single merged BufferGeometry with shared emissive-capable solidMaterial (1 draw call, <= 15k tris).

export default function smithCarlosStatue({ THREE, heightAt, palette, paint, mergeGeometries, material }) {
  const CX = -120.0;
  const CZ = -33.2;
  const y0 = heightAt(CX, CZ);
  const STATUE_ROT = Math.PI + 0.30; // faces NNW directly toward circular terracotta plaza & Clark Hall

  // Palette matched to SJSU ground-level reference photos of Rigo 23's sculpture & Tower Lawn
  const PLAZA_CONC    = '#dcd7cc'; // flush circular light-concrete plaza pad
  const PLAZA_MEDAL   = '#e5e1d7'; // slightly lighter inner circular stone medallion
  const PLAZA_JOINT   = '#c2bcb0'; // subtle radial expansion joint lines
  const PLAZA_TRIM    = '#bfb7a8';
  const PLAZA_DARK    = '#8e8679';
  const BRICK_TERRA   = '#b5553e'; // curved terracotta-red brick seat walls & planters
  const BRICK_CAP     = '#c9694f'; // overhanging terracotta brick seat/planter cap
  const PLANTER_SOIL  = '#5a493b'; // dark planter soil bed
  const LAVENDER_A    = '#7b6aa6'; // purple lavender spikes
  const LAVENDER_B    = '#8d7ab8'; // sunlit lavender highlight
  const GRASS_TUFT_A  = '#5c7a48'; // silver-green ornamental grass & lavender foliage
  const GRASS_TUFT_B  = '#768e62'; // silver-green ornamental grass highlight
  const BIN_BODY      = '#cfc5b4'; // square tan concrete campus trash receptacles
  const BIN_TRIM      = '#dfd7c8'; // concrete bevel trim collar
  const BIN_BASE      = '#ada394'; // recessed concrete toe-kick
  const BIN_LID       = '#272c31'; // dark recessed trash lid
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

  const statueParts = [];
  const parts = [];
  let targetParts = statueParts;
  const push = (geo, col, glow = 0) => {
    targetParts.push(paint(geo, col, glow));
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
    targetParts.push(g);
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

  // Horizontal ring / arc band on XZ plane centered at (ox, oz) (from a0 to a1 radians, 0 = +x, PI/2 = +z)
  function arcWall(rIn, rOut, yBot, yTop, a0, a1, segs, col, glow = 0, ox = 0, oz = 0) {
    const pos = [];
    const quad = (p0, p1, p2, p3) => {
      pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    };
    for (let i = 0; i < segs; i++) {
      const t0 = a0 + (a1 - a0) * (i / segs);
      const t1 = a0 + (a1 - a0) * ((i + 1) / segs);
      const c0 = Math.cos(t0), s0 = Math.sin(t0);
      const c1 = Math.cos(t1), s1 = Math.sin(t1);
      const ib0 = [ox + rIn * c0, yBot, oz + rIn * s0], ib1 = [ox + rIn * c1, yBot, oz + rIn * s1];
      const it0 = [ox + rIn * c0, yTop, oz + rIn * s0], it1 = [ox + rIn * c1, yTop, oz + rIn * s1];
      const ob0 = [ox + rOut * c0, yBot, oz + rOut * s0], ob1 = [ox + rOut * c1, yBot, oz + rOut * s1];
      const ot0 = [ox + rOut * c0, yTop, oz + rOut * s0], ot1 = [ox + rOut * c1, yTop, oz + rOut * s1];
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
  // 1 & 2. COMPACT LAWN FOUNDATION SLAB & ICONIC 3-TIER OLYMPIC VICTORY PODIUM
  //    Stands directly on the green grassy lawn on a clean 6.2 x 2.8 m concrete
  //    foundation slab (sunk -0.50 m to +0.22 m), rotated to face NNW toward the
  //    circular terracotta plaza & Clark Hall.
  //      Left (-x)  = #2 Empty Peter Norman solidarity stand (top y = 0.80 m)
  //      Center (0) = #1 Tallest stand for Tommie Smith      (top y = 1.28 m)
  //      Right (+x) = #3 Lowest stand for John Carlos        (top y = 0.58 m)
  // =========================================================================
  // Compact architectural concrete foundation slab directly on lawn (6.20 x 2.80 m, sunk -0.50 m)
  box(-3.10, 3.10, -0.50, 0.22, -1.32, 1.48, PODIUM_SIDE);
  // Subtle polychrome blue/gold ceramic mosaic reveal accent along front step riser
  box(-3.12, 3.12, 0.08, 0.14, -1.34, 1.50, PLAZA_DARK);
  box(-2.90, 2.90, 0.145, 0.205, 1.475, 1.505, SUIT_NAVY);
  box(-1.05, 1.05, 0.155, 0.195, 1.488, 1.518, SUIT_GOLD_ACC);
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

  // 4 ground architectural uplight fixtures sunk cleanly into the lawn around the slab
  const uplights = [[-2.05, 1.72], [0.0, 1.80], [2.00, 1.72], [0.0, -1.56]];
  for (const [ux, uz] of uplights) {
    push(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 8, 1).translate(ux, -0.02, uz), FIXTURE_DARK);
    push(new THREE.CylinderGeometry(0.10, 0.10, 0.025, 8, 1).translate(ux, 0.125, uz), UPLIGHT_WARM, 1.0);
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

  // Rotate entire statue + 3-tier podium + foundation slab + bronze plaque + uplights
  // by STATUE_ROT (Math.PI + 0.30) so it faces NNW toward the circular plaza & Clark Hall.
  for (const g of statueParts) {
    g.rotateY(STATUE_ROT);
    parts.push(g);
  }
  targetParts = parts;

  // =========================================================================
  // 7. REAL CIRCULAR TERRACOTTA BRICK SEATING PLAZA AT (-120.7, -52.5)
  //    Flush concrete circle, lighter inner medallion, 6 radial expansion joints,
  //    2 symmetrical curved terracotta brick seat walls / planters with lavender
  //    & silver-green ornamental grass, and 2 square tan concrete trash bins.
  // =========================================================================
  const PLAZA_WX = -120.7;
  const PLAZA_WZ = -52.5;
  const PX = PLAZA_WX - CX; // -0.7 m local
  const PZ_LOC = PLAZA_WZ - CZ; // -19.3 m local
  const PY = heightAt(PLAZA_WX, PLAZA_WZ) - y0;

  // Flush circular light-concrete plaza pad (r = 6.2 m, sunk -0.45 m to +0.08 m above local ground)
  push(
    new THREE.CylinderGeometry(6.20, 6.32, 0.53, 32, 1).translate(PX, PY - 0.185, PZ_LOC),
    PLAZA_CONC
  );

  // Slightly lighter inner circular stone medallion (r = 2.65 m) + subtle stone trim border
  push(
    new THREE.CylinderGeometry(2.65, 2.65, 0.022, 28, 1).translate(PX, PY + 0.083, PZ_LOC),
    PLAZA_MEDAL
  );
  arcWall(2.65, 2.80, PY + 0.078, PY + 0.091, 0, Math.PI * 2, 28, PLAZA_JOINT, 0, PX, PZ_LOC);

  // 6 subtle radial expansion joint lines across the concrete surround
  for (let k = 0; k < 6; k++) {
    const ang = k * (Math.PI / 3) + 0.20;
    const rMid = 4.46;
    obox(
      PX + Math.cos(ang) * rMid, PY + 0.084, PZ_LOC + Math.sin(ang) * rMid,
      3.32, 0.008, 0.032, 0, -ang, 0, PLAZA_JOINT
    );
  }

  // Two symmetrical curved terracotta-red brick seat walls / planters framing east & west arcs
  // (wide open walkways north toward Clark Hall and south toward the statue lawn)
  const plazaArcs = [
    [-0.55, 0.95],                      // ENE / East curved seat wall & planter
    [Math.PI - 0.95, Math.PI + 0.55],   // WSW / West curved seat wall & planter
  ];
  for (let arcIdx = 0; arcIdx < plazaArcs.length; arcIdx++) {
    const [a0, a1] = plazaArcs[arcIdx];
    const segs = 14;
    const endAng = 0.032; // brick end-wall angular thickness (~18 cm at r = 5.6 m)

    // Stepped curved terracotta brick seat wall (r = 4.25..5.15 m) + overhanging brick cap at y = 0.48 m
    arcWall(4.25, 5.15, PY - 0.45, PY + 0.41, a0, a1, segs, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(4.20, 5.18, PY + 0.41, PY + 0.48, a0 - 0.008, a1 + 0.008, segs, BRICK_CAP, 0, PX, PZ_LOC);
    // Subtle warm night under-lip grazing light tucked beneath the seat overhang
    arcWall(4.22, 4.26, PY + 0.375, PY + 0.405, a0 + 0.04, a1 - 0.04, segs, UPLIGHT_WARM, 0.58, PX, PZ_LOC);

    // Taller outer planter curb walls (r = 5.15..6.05 m, y = 0.62 m) with inner backing lip & closed end caps
    arcWall(5.15, 5.30, PY + 0.48, PY + 0.56, a0 + endAng, a1 - endAng, segs, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(5.13, 5.32, PY + 0.56, PY + 0.62, a0 + endAng - 0.005, a1 - endAng + 0.005, segs, BRICK_CAP, 0, PX, PZ_LOC);
    arcWall(5.90, 6.05, PY - 0.45, PY + 0.56, a0, a1, segs, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(5.88, 6.08, PY + 0.56, PY + 0.62, a0 - 0.008, a1 + 0.008, segs, BRICK_CAP, 0, PX, PZ_LOC);
    // Closed radial end walls of the planter bed
    arcWall(5.15, 5.90, PY - 0.45, PY + 0.56, a0, a0 + endAng, 1, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(5.13, 5.90, PY + 0.56, PY + 0.62, a0 - 0.008, a0 + endAng + 0.004, 1, BRICK_CAP, 0, PX, PZ_LOC);
    arcWall(5.15, 5.90, PY - 0.45, PY + 0.56, a1 - endAng, a1, 1, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(5.13, 5.90, PY + 0.56, PY + 0.62, a1 - endAng - 0.004, a1 + 0.008, 1, BRICK_CAP, 0, PX, PZ_LOC);

    // Dark soil bed inside the curved planter curb
    arcWall(5.29, 5.91, PY + 0.40, PY + 0.55, a0 + endAng, a1 - endAng, segs, PLANTER_SOIL, 0, PX, PZ_LOC);

    // Lush purple lavender & silver-green ornamental grass tufts along the planter arc
    const plantCount = 11;
    const ySoil = PY + 0.54;
    for (let i = 0; i < plantCount; i++) {
      const frac = (i + 0.5) / plantCount;
      const a = a0 + endAng + 0.04 + frac * (a1 - a0 - 2 * endAng - 0.08);
      const rOff = ((i % 3) - 1) * 0.09;
      const rPlant = 5.60 + rOff;
      const lx = PX + Math.cos(a) * rPlant;
      const lz = PZ_LOC + Math.sin(a) * rPlant;
      const seed = arcIdx * 31 + i * 7;

      if (i % 2 === 0) {
        // Purple lavender bush: silver-green foliage cushion + 4 blooming purple flower spikes
        const bush = new THREE.IcosahedronGeometry(0.27, 0);
        bush.scale(1.12, 0.72, 1.12);
        bush.rotateY(seed * 0.61);
        bush.translate(lx, ySoil + 0.14, lz);
        push(bush, i % 4 === 0 ? GRASS_TUFT_A : GRASS_TUFT_B);

        for (let s = 0; s < 4; s++) {
          const sa = seed + s * 1.57;
          const sr = 0.09 + (s % 2) * 0.05;
          const spike = new THREE.ConeGeometry(0.058, 0.34, 4);
          spike.rotateZ((s % 2 === 0 ? 1 : -1) * 0.18);
          spike.rotateY(sa);
          spike.translate(lx + Math.cos(sa) * sr, ySoil + 0.36 + (s % 2) * 0.05, lz + Math.sin(sa) * sr);
          push(spike, s % 2 === 0 ? LAVENDER_A : LAVENDER_B);
        }
      } else {
        // Silver-green ornamental grass tuft: compact crown + 4 fanned slender grass blades
        const crown = new THREE.IcosahedronGeometry(0.21, 0);
        crown.scale(1.05, 0.65, 1.05);
        crown.translate(lx, ySoil + 0.10, lz);
        push(crown, GRASS_TUFT_A);

        for (let b = 0; b < 4; b++) {
          const ba = seed * 0.4 + b * (Math.PI / 2) + 0.35;
          const blade = new THREE.BoxGeometry(0.055, 0.48 + (b % 2) * 0.10, 0.024);
          blade.translate(0, 0.24, 0);
          blade.rotateX(0.42);
          blade.rotateY(ba);
          blade.translate(lx, ySoil + 0.06, lz);
          push(blade, b % 2 === 0 ? GRASS_TUFT_B : GRASS_TUFT_A);
        }
      }
    }
  }

  // Two square tan concrete campus trash receptacles (0.68 x 0.68 x 0.94 m)
  // positioned symmetrically right at the two north/front tips of the curved terracotta planters
  for (const binAngle of [-0.68, Math.PI + 0.68]) {
    const rBin = 5.25;
    const bx = PX + Math.cos(binAngle) * rBin;
    const bz = PZ_LOC + Math.sin(binAngle) * rBin;
    const rotY = -binAngle;
    const yDeck = PY + 0.08;

    obox(bx, yDeck + 0.035, bz, 0.60, 0.07, 0.60, 0, rotY, 0, BIN_BASE);    // recessed concrete toe-kick
    obox(bx, yDeck + 0.460, bz, 0.68, 0.78, 0.68, 0, rotY, 0, BIN_BODY);    // main tan concrete body
    obox(bx, yDeck + 0.878, bz, 0.70, 0.055, 0.70, 0, rotY, 0, BIN_TRIM);   // beveled concrete collar
    obox(bx, yDeck + 0.923, bz, 0.64, 0.035, 0.64, 0, rotY, 0, BIN_BODY);   // top rim (total h = 0.94 m)
    obox(bx, yDeck + 0.935, bz, 0.42, 0.028, 0.42, 0, rotY, 0, BIN_LID);    // dark recessed lid
  }

  // =========================================================================
  // 8. SMOOTH WALKABLE GRASSY KNOLL / LITTLE HILL BEHIND THE STATUE (-113.5, -21.5)
  //    Elliptical cos^2 dome (rx = 14.5 m, rz = 10.5 m, rot = -0.52 rad, peak +1.65 m)
  //    strictly clear of the statue podium (r > 4.2 m from (-120.0, -33.2)),
  //    feathered -0.08 m into the terrain at the perimeter with exact floorAt() match.
  // =========================================================================
  const KNOLL_WX = -113.5;
  const KNOLL_WZ = -21.5;
  const KNOLL_RX = 14.5;
  const KNOLL_RZ = 10.5;
  const KNOLL_ROT = -0.52;
  const KNOLL_PEAK = 1.65;
  const K_COS = Math.cos(KNOLL_ROT);
  const K_SIN = Math.sin(KNOLL_ROT);

  function hillSurfaceDelta(wx, wz) {
    const dx = wx - KNOLL_WX;
    const dz = wz - KNOLL_WZ;
    const u = dx * K_COS + dz * K_SIN;
    const v = -dx * K_SIN + dz * K_COS;
    const r2 = (u * u) / (KNOLL_RX * KNOLL_RX) + (v * v) / (KNOLL_RZ * KNOLL_RZ);
    if (r2 >= 1) return -0.08;
    const rNorm = Math.sqrt(r2);

    // Keep hill strictly clear of the statue podium (r > 4.2 m from (-120.0, -33.2))
    const sd = Math.hypot(wx - CX, wz - CZ);
    let statueClear = 1;
    if (sd <= 4.2) {
      statueClear = 0;
    } else if (sd < 6.8) {
      const t = (sd - 4.2) / 2.6;
      statueClear = t * t * (3 - 2 * t);
    }

    const c = Math.cos(Math.PI * 0.5 * rNorm);
    const rimSink = 0.08 * Math.pow(rNorm, 10);
    return KNOLL_PEAK * c * c * statueClear - rimSink - 0.08 * (1 - statueClear);
  }

  function hillDelta(wx, wz) {
    const d = hillSurfaceDelta(wx, wz);
    return d > 0 ? d : 0;
  }

  {
    const angSegs = 24;
    const rings = [0.14, 0.28, 0.42, 0.56, 0.70, 0.82, 0.90, 0.96, 1.0];
    const colBase = new THREE.Color('#5c9043');
    const colMid = new THREE.Color(palette?.grass || '#639948');
    const colCrest = new THREE.Color('#6ca14e');
    const tmpCol = new THREE.Color();

    const kPos = [];
    const kCol = [];
    const kGlow = [];
    const kIdx = [];

    const addVert = (u, v) => {
      const wx = KNOLL_WX + u * K_COS - v * K_SIN;
      const wz = KNOLL_WZ + u * K_SIN + v * K_COS;
      const delta = hillSurfaceDelta(wx, wz);
      const wy = heightAt(wx, wz) - y0 + delta;
      kPos.push(wx - CX, wy, wz - CZ);

      const hNorm = Math.max(0, Math.min(1, delta / KNOLL_PEAK));
      if (hNorm <= 0.5) tmpCol.lerpColors(colBase, colMid, hNorm * 2);
      else tmpCol.lerpColors(colMid, colCrest, (hNorm - 0.5) * 2);
      kCol.push(tmpCol.r, tmpCol.g, tmpCol.b);
      kGlow.push(0);
    };

    // Vertex 0: crest center
    addVert(0, 0);
    for (let r = 0; r < rings.length; r++) {
      const rn = rings[r];
      for (let i = 0; i < angSegs; i++) {
        const a = (i / angSegs) * Math.PI * 2;
        addVert(rn * KNOLL_RX * Math.cos(a), rn * KNOLL_RZ * Math.sin(a));
      }
    }

    // Center fan (upward +y CCW winding)
    for (let i = 0; i < angSegs; i++) {
      const iNext = (i + 1) % angSegs;
      kIdx.push(0, 1 + iNext, 1 + i);
    }
    // Concentric rings
    for (let r = 0; r < rings.length - 1; r++) {
      const row0 = 1 + r * angSegs;
      const row1 = 1 + (r + 1) * angSegs;
      for (let i = 0; i < angSegs; i++) {
        const iNext = (i + 1) % angSegs;
        const p00 = row0 + i, p01 = row0 + iNext;
        const p10 = row1 + i, p11 = row1 + iNext;
        kIdx.push(p00, p11, p10, p00, p01, p11);
      }
    }

    const knollGeo = new THREE.BufferGeometry();
    knollGeo.setAttribute('position', new THREE.Float32BufferAttribute(kPos, 3));
    knollGeo.setAttribute('color', new THREE.Float32BufferAttribute(kCol, 3));
    knollGeo.setAttribute('aGlow', new THREE.Float32BufferAttribute(kGlow, 1));
    knollGeo.setIndex(kIdx);
    knollGeo.computeVertexNormals(); // silky-smooth interpolated lawn normals across the dome
    knollGeo.userData.smooth = true;
    parts.push(knollGeo);
  }

  // Merge all parts into ONE non-indexed BufferGeometry (1 draw call)
  const clean = parts.map(g => {
    const smooth = g.userData?.smooth;
    if (smooth && !g.attributes.normal) g.computeVertexNormals();
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    if (!smooth) {
      if (ni.attributes.normal) ni.deleteAttribute('normal');
      ni.computeVertexNormals();
    }
    return ni;
  });
  const geo = mergeGeometries(clean, false);

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(CX, y0, CZ);

  // Walkable surface height over the grassy knoll (-Infinity outside so terrain takes over)
  mesh.userData.floorAt = (x, z) => {
    const d = hillDelta(x, z);
    return d > 0 ? heightAt(x, z) + d : -Infinity;
  };

  // Tight world-space collision polygons:
  // 1) Statue 3-tier podium foundation (6.2 x 2.8 m, rotated to match STATUE_ROT)
  // 2-3) Two curved terracotta brick planter arcs at (-120.7, -52.5) as clean 6-point curved hulls
  const cosS = Math.cos(STATUE_ROT);
  const sinS = Math.sin(STATUE_ROT);
  const statueToWorld = (lx, lz) => [
    CX + lx * cosS + lz * sinS,
    CZ - lx * sinS + lz * cosS,
  ];
  const arcHull6 = (a0, a1, rIn, rOut) => {
    const aMid = (a0 + a1) * 0.5;
    return [
      [PLAZA_WX + Math.cos(a0) * rOut, PLAZA_WZ + Math.sin(a0) * rOut],
      [PLAZA_WX + Math.cos(aMid) * rOut, PLAZA_WZ + Math.sin(aMid) * rOut],
      [PLAZA_WX + Math.cos(a1) * rOut, PLAZA_WZ + Math.sin(a1) * rOut],
      [PLAZA_WX + Math.cos(a1) * rIn, PLAZA_WZ + Math.sin(a1) * rIn],
      [PLAZA_WX + Math.cos(aMid) * rIn, PLAZA_WZ + Math.sin(aMid) * rIn],
      [PLAZA_WX + Math.cos(a0) * rIn, PLAZA_WZ + Math.sin(a0) * rIn],
    ];
  };
  mesh.userData.collide = [
    [
      statueToWorld(-3.10, -1.32),
      statueToWorld(3.10, -1.32),
      statueToWorld(3.10, 1.48),
      statueToWorld(-3.10, 1.48),
    ],
    arcHull6(-0.55, 0.95, 4.25, 6.12),
    arcHull6(Math.PI - 0.95, Math.PI + 0.55, 4.25, 6.12),
  ];

  return mesh;
}

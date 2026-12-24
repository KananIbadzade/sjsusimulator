// landmarks/clark_hall.js: Robert D. Clark Hall (CL, OSM w411542659).
//
// Sources seen:
// - data-images/main-campus/CL/ground-front.jpg (Wikimedia Commons DSC03919, Daderot, CC0, 2012-02-02): SW corner
//   towers, overhanging square caps with corner shadow notches, slit windows, SW exterior stairs & railings, west end
//   3-tier projecting dark-glass bays & ground greenhouse canopy, terracotta mansard above west outer tower, south
//   entrance pavilion.
// - SJSU Events Calendar photo (localist-images.azureedge.net/.../7607ea0cb893b570ff59cd1f330d3d05d06f51c3.jpg):
//   elevated full south facade showing 8-bay 5th-floor loggia, south & west terracotta mansards, two south rooftop
//   mechanical penthouses, 3 sawtooth solar-bay tiers (Tier 3 stops at pavilion east edge), and south pavilion.
// - Calisphere / SJSU Special Collections (calisphere.org/clip/500x500/19256/27e558b51badec0f9ec130d3fc9f2620,
//   Choice March 1984 cover): close-up south facade & terracotta pavilion, confirming vertical Floor 2 windows above
//   the pavilion (no Tier 3 angled glass or Canopy 1 there) and east ground-floor storefront piers.
// - data-images/main-campus/CL/clark-hall.jpg, ADM/administration.jpg, ENG/engineering.jpg, and
//   data-images/details/benches-tables-fountains/clark-hall-tables.jpg: overhead roof solar panel layout, flat north
//   parapet (no north mansard), SE & SW exterior stairs.
//   Note: Concept3D overhead maps/details README depict a single continuous sloped blue glass canopy on the south face;
//   real photos and LiDAR show three stacked sawtooth solar-bay tiers instead, so the model matches real life.
// - Street level pictures of July and August 2024 from all sides: the entrance with its name, the ground floor east of it,
//   the two outside stairs with their middle landing, the two boards on the south-west tower (drawn as plain fields and
//   words), and the north wall, which is flat with four rows of windows.
//
// Measured (USGS 3DEP 2020 LiDAR, above local ground):
// - 4 tall inner corner towers: 24.10 m (SW 24.11, SE 24.15, NW 24.02, NE 24.14)
// - 4 outer corner towers & east/west outer wings: 16.90 m (16.86-17.00)
// - Floor 5 loggia eave / mansard base: 19.65 m; main flat roof deck: 21.05 m; mansard ridge / north parapet: 22.85 m
// - 4 rooftop mechanical penthouses (NW, NE, SW, SE): 24.35-24.55 m; south-center roof box: 22.45 m
// - South pavilion roof: 3.95 m front eave sloping to 6.05 m at main wall
// - North facade: straight vertical wall at v = -19.55 with horizontal spandrels at ~5, 9, 13, 17, 20-23 m (no canopy)
//
// Inferred (not directly seen in ground photos):
// - North facade window & pier rhythm (matched to LiDAR spandrel elevations and 8-bay campus structural grid)
// - East end bay glazing (mirrored from west end photo + LiDAR) and NW/NE exterior corner exit landings
// - Exact north-half mechanical penthouse louver orientation and individual solar panel row spacing.

import { walkKit } from './walk_kit.js';
import { addBlockText } from './garage_kit.js';

export default function clarkHall({ THREE, building, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;

  // Derive exact campus-grid orientation from the longest outer edge of the 28-vertex footprint (55.02 m north wall).
  const outerW = building.rings[0];
  let bestL = 0, theta = -0.53606;
  for (let i = 0; i < outerW.length; i++) {
    const a = outerW[i], b = outerW[(i + 1) % outerW.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L > bestL) { bestL = L; theta = Math.atan2(dz, dx); }
  }
  const cosT = Math.cos(theta), sinT = Math.sin(theta);
  const toUV = ([wx, wz]) => {
    const dx = wx - cx, dz = wz - cz;
    return [dx * cosT + dz * sinT, -dx * sinT + dz * cosT];
  };

  // Palette calibrated from DSC03919, SJSU south elevation photo, and Calisphere close-up.
  const C = {
    conc: '#d9d6ce',        // pale California board-formed architectural concrete
    concLight: '#e3e0d8',   // sunlit upper coping / fascia edge
    concDark: '#bbb8b0',    // formwork lift joints, recessed concrete jambs & shaded beams
    concShadow: '#5a5955',  // deep recessed triangular corner-cap shadow pockets & deep soffits
    base: '#b0ada5',        // sunk concrete foundation plinth
    tile: '#df9064',        // warm California peach-terracotta Spanish barrel-tile mansard & entrance roof
    tileRib: '#c7774c',     // terracotta barrel-tile flute ribs
    tileTrim: '#57463d',    // dark bronze-brown eave drip strip beneath terracotta tiles
    canopy: '#b8c1c8',      // upward-facing sunlit silver-grey standing-seam solar canopies
    canopyRib: '#5c646c',   // charcoal standing-seam ribs across sloped canopies
    glassMirror: '#445660', // downward-sloping reflective bronze-slate tinted glass
    glassVision: '#24323d', // recessed dark-tinted vision windows (warm night glow)
    pane: '#5f6654',        // olive tint of the ground floor glass
    blue: '#2453a6', gold: '#e2b23c', sand: '#efe6c8', door: '#d9dbd8',
    mullion: '#2a3036',     // dark bronze-charcoal window mullions, drip noses, lettering bar
    rail: '#eceae4',        // crisp white exterior metal stair railings & support columns
    roof: '#9b9a94',        // flat upper roof membrane inside the mansard/parapet
    mech: '#aeb3b8',        // rooftop corrugated metal mechanical penthouses
    mechRib: '#93999f',     // vertical panel ribs on mechanical penthouses
    vent: '#4b5259',        // mechanical louver grilles & angled intake hoods
    solar: '#233349',       // rooftop photovoltaic solar panel arrays
    solarFrame: '#455467',  // solar array rack trim / module seams
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));

  // Axis-aligned box in local (u, y, v) coordinates.
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const w = u1 - u0, h = yB - yA, d = v1 - v0;
    if (w <= 0.004 || h <= 0.004 || d <= 0.004) return;
    push(new THREE.BoxGeometry(w, h, d).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  };

  // Vertical cylinder in local (u, y, v).
  const cyl = (u, v, r, yA, yB, seg, col) => {
    const h = yB - yA;
    if (h <= 0.004) return;
    push(new THREE.CylinderGeometry(r, r, h, seg, 1).translate(u, (yA + yB) / 2, v), col, 0);
  };

  // Vertical prism extruded from a 2D (u, v) polygon from yA to yB.
  function prismUV(pts, yA, yB, col, glow = 0) {
    const shape = new THREE.Shape();
    pts.forEach(([u, v], i) => { if (i === 0) shape.moveTo(u, -v); else shape.lineTo(u, -v); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col, glow);
  }

  // Solid sloped plank along U (facing +v or -v): runs from (v0, y0) to (v1, y1) with thickness `thick`.
  function slopedV(u0, u1, y0, v0, y1, v1, thick, col, glow = 0) {
    const w = u1 - u0, dy = y1 - y0, dv = v1 - v0, L = Math.hypot(dv, dy);
    if (w <= 0.004 || L <= 0.004) return;
    const g = new THREE.BoxGeometry(w, L, thick);
    g.rotateX(Math.atan2(dv, dy));
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2);
    push(g, col, glow);
  }

  // Solid sloped plank along V (facing +u or -u): runs from (u0, y0) to (u1, y1) with thickness `thick`.
  function slopedU(v0, v1, y0, u0, y1, u1, thick, col, glow = 0) {
    const d = v1 - v0, dy = y1 - y0, du = u1 - u0, L = Math.hypot(du, dy);
    if (d <= 0.004 || L <= 0.004) return;
    const g = new THREE.BoxGeometry(thick, L, d);
    g.rotateZ(Math.atan2(-du, dy));
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2);
    push(g, col, glow);
  }

  // ============================================================================
  // 1. EXACT 28-VERTEX FOUNDATION PLINTH (sunk 0.85 m below building.base)
  // ============================================================================
  const ringUV = outerW.map(toUV);
  prismUV(ringUV, -0.85, 0.28, C.base);

  // ============================================================================
  // 2. CENTRAL BUILDING CORE & MEASURED 2020 LIDAR ELEVATIONS
  //    - Ground (Floor 1):       0.28 ..  4.50 m
  //    - Floors 2-4:             4.50 .. 16.55 m (3 x ~4.0 m stories)
  //    - Outer flanking towers:  0.28 .. 16.90 m (LiDAR 16.86-17.00 m)
  //    - Floor 5 loggia:        16.55 .. 19.65 m (rises above outer towers!)
  //    - Terracotta mansard:    19.65 .. 22.85 m (S, W, E slopes; flat N parapet)
  //    - Main flat roof deck:   21.05 m (sits recessed inside the 22.85 m rim)
  //    - Tall inner towers:      0.28 .. 24.10 m (LiDAR 24.02-24.15 m)
  // ============================================================================
  const H_LOGGIA_BOT = 16.55;
  const H_OUTER_TOWER = 16.90;
  const H_EAVE = 19.65;
  const H_ROOF = 21.05;
  const H_RIDGE = 22.85;
  const H_TALL_TOWER = 24.10;

  // Recessed core behind the 4 facades (split into N-S and E-W blocks so nothing clips the 45-deg tower chamfers).
  box(-28.2, 28.2, 0.28, H_EAVE, -18.4, 20.65, C.concDark);
  box(-35.6, 35.6, 0.28, H_EAVE, -14.8, 14.8, C.concDark);
  // East & West outer wing cores kept behind the recessed end ground-floor glazing (u = +-40.45..40.65).
  box(-40.3, -35.6, 0.28, H_OUTER_TOWER - 0.14, -7.2, 7.2, C.concDark);
  box(-41.0, -35.6, H_OUTER_TOWER - 0.16, H_OUTER_TOWER - 0.02, -7.1, 7.1, C.roof);
  box(35.6, 40.3, 0.28, H_OUTER_TOWER - 0.14, -7.2, 7.2, C.concDark);
  box(35.6, 41.0, H_OUTER_TOWER - 0.16, H_OUTER_TOWER - 0.02, -7.1, 7.1, C.roof);
  // Upper mansard attic enclosure & flat roof membrane inside the S/W/E terracotta slopes and N parapet.
  box(-33.6, 33.6, H_EAVE - 0.1, H_ROOF - 0.06, -18.9, 19.8, C.concDark);
  box(-33.5, 33.5, H_ROOF - 0.10, H_ROOF, -18.85, 19.75, C.roof);
  // Inner parapet curb walls backing the sloped mansard ridges down to the 21.05 m flat roof deck.
  box(-33.7, 33.7, H_ROOF, H_RIDGE - 0.04, 19.65, 20.05, C.concDark); // south inner mansard back
  box(-33.7, -33.3, H_ROOF, H_RIDGE - 0.04, -18.8, 19.8, C.concDark); // west inner mansard back
  box(33.3, 33.7, H_ROOF, H_RIDGE - 0.04, -18.8, 19.8, C.concDark);   // east inner mansard back

  // ============================================================================
  // 3. EIGHT CHAMFERED CONCRETE CORNER TOWERS (4 tall inner + 4 shorter outer)
  //    Matched to ground-front.jpg (DSC03919) & SJSU south elevation photo:
  //    45-degree chamfered outer corner, monolithic overhanging square cap
  //    forming the deep dark triangular corner shadow notch, crisp narrow stair
  //    slit windows tucked in the inner corner, subtle formwork lift joints.
  // ============================================================================
  function chamferTower(u0, u1, v0, v1, h, cornerSignU, cornerSignV, cham, capH, isTall) {
    const cU = cornerSignU > 0 ? u1 : u0;
    const cV = cornerSignV > 0 ? v1 : v0;
    const pts = [];
    const corners = [
      [u0, v0, -1, -1],
      [u1, v0, 1, -1],
      [u1, v1, 1, 1],
      [u0, v1, -1, 1],
    ];
    for (let i = 0; i < 4; i++) {
      const [cu, cv, su, sv] = corners[i];
      if (su === cornerSignU && sv === cornerSignV) {
        const prev = corners[(i + 3) % 4];
        const next = corners[(i + 1) % 4];
        pts.push(
          [cu + Math.sign(prev[0] - cu) * cham, cv + Math.sign(prev[1] - cv) * cham],
          [cu + Math.sign(next[0] - cu) * cham, cv + Math.sign(next[1] - cv) * cham]
        );
      } else {
        pts.push([cu, cv]);
      }
    }
    // Main chamfered concrete monolith shaft up to underside of overhanging square cap.
    prismUV(pts, 0.25, h - capH, C.conc);

    // Overhanging full-square monolithic concrete cap & deep shaded corner shadow pocket.
    const capOver = 0.26;
    const capU0 = cornerSignU < 0 ? u0 - capOver : u0;
    const capU1 = cornerSignU > 0 ? u1 + capOver : u1;
    const capV0 = cornerSignV < 0 ? v0 - capOver : v0;
    const capV1 = cornerSignV > 0 ? v1 + capOver : v1;
    const capCU = cornerSignU > 0 ? capU1 : capU0;
    const capCV = cornerSignV > 0 ? capV1 : capV0;

    // Deep dark recessed triangular shadow soffit directly beneath the overhanging square cap.
    const notchPts = [
      [capCU - cornerSignU * 0.04, capCV - cornerSignV * 0.04],
      [cU - cornerSignU * (cham - 0.06), capCV - cornerSignV * 0.04],
      [capCU - cornerSignU * 0.04, cV - cornerSignV * (cham - 0.06)],
    ];
    prismUV(notchPts, h - capH - 0.14, h - capH - 0.01, C.concShadow);

    // Flush monolithic overhanging square cap (no protruding bright collar, matching DSC03919).
    box(capU0, capU1, h - capH, h, capV0, capV1, C.conc);
    // Subtle recessed flat roof membrane inside the tower parapet rim.
    box(u0 + 0.45, u1 - 0.45, h - 0.08, h + 0.02, v0 + 0.45, v1 - 0.45, C.roof);

    // Subtle horizontal board-formed concrete formwork lift seams (restrained to match DSC03919).
    for (let y = 4.2; y < h - capH - 0.6; y += 4.0) {
      prismUV(pts.map(([u, v]) => [
        u === u0 ? u - 0.015 : u === u1 ? u + 0.015 : u + cornerSignU * 0.012,
        v === v0 ? v - 0.015 : v === v1 ? v + 0.015 : v + cornerSignV * 0.012,
      ]), y, y + 0.042, C.concDark);
    }

    if (isTall) {
      // Narrow vertical dark stairwell slit windows tucked tightly near the inner re-entrant corner (DSC03919).
      const innerFaceU = cornerSignU > 0 ? u1 + 0.02 : u0 - 0.02;
      const slitU0 = cornerSignU > 0 ? innerFaceU - 0.04 : innerFaceU - 0.04;
      const slitU1 = cornerSignU > 0 ? innerFaceU + 0.04 : innerFaceU + 0.04;
      const sv = cornerSignV > 0 ? v0 + 0.58 : v1 - 0.58;
      for (const wy of [6.0, 10.0, 14.0, 18.0]) {
        box(slitU0, slitU1, wy, wy + 1.25, sv - 0.22, sv + 0.22, C.glassVision, 0.85);
      }
      // Rooftop lightning rod / mast (visible on SW and SE tall towers in DSC03919 & SJSU photo).
      cyl((u0 + u1) / 2 - cornerSignU * 0.6, (v0 + v1) / 2, 0.045, h, h + 2.3, 6, C.mullion);
    } else {
      // Small square upper punch window near the inner edge of the outer tower face (visible on SW-W in DSC03919).
      const winFaceV = cornerSignV > 0 ? v1 : v0;
      const wa = cornerSignV > 0 ? winFaceV - 0.04 : winFaceV - 0.07;
      const wb = cornerSignV > 0 ? winFaceV + 0.07 : winFaceV + 0.04;
      const wu = cornerSignU < 0 ? u1 - 1.65 : u0 + 1.65;
      box(wu - 0.55, wu + 0.55, 12.65, 13.75, wa, wb, C.mullion);
      box(wu - 0.44, wu + 0.44, 12.76, 13.64, cornerSignV > 0 ? wb - 0.03 : wa - 0.02, cornerSignV > 0 ? wb + 0.02 : wa + 0.03, C.glassVision, 0.9);
    }
  }

  // Four Tall Inner Corner Towers (H = 24.10 m, 2.20 m chamfer + 1.60 m square cap)
  chamferTower(-35.95, -27.85, 14.80, 22.30, H_TALL_TOWER, -1, 1, 2.20, 1.60, true);    // SW tall tower
  chamferTower(27.95, 35.95, 15.20, 22.15, H_TALL_TOWER, 1, 1, 2.20, 1.60, true);       // SE tall tower
  chamferTower(-36.02, -27.55, -22.05, -14.80, H_TALL_TOWER, -1, -1, 2.20, 1.60, true); // NW tall tower
  chamferTower(27.45, 36.28, -22.02, -14.80, H_TALL_TOWER, 1, -1, 2.20, 1.60, true);    // NE tall tower

  // Four Shorter Outer Flanking Corner Towers (H = 16.90 m, 1.95 m chamfer + 1.32 m square cap)
  chamferTower(-43.45, -35.90, 7.15, 14.85, H_OUTER_TOWER, -1, 1, 1.95, 1.32, false);   // SW-West outer tower
  chamferTower(-43.58, -36.00, -15.25, -7.10, H_OUTER_TOWER, -1, -1, 1.95, 1.32, false); // NW-West outer tower
  chamferTower(35.90, 43.58, 7.20, 15.24, H_OUTER_TOWER, 1, 1, 1.95, 1.32, false);      // SE-East outer tower
  chamferTower(36.25, 43.48, -15.22, -7.12, H_OUTER_TOWER, 1, -1, 1.95, 1.32, false);   // NE-East outer tower

  // ============================================================================
  // 3B. EXTERIOR CORNER STAIRS & WHITE METAL RAILINGS
  //     Matched to DSC03919 (SW corner) & clark-hall-tables.jpg (SE corner):
  //     - Upper 2nd-floor recessed exit door + small white-railed balcony on a
  //       slim white column against the outer tower return.
  //     - Lower raised concrete/steel landing supported on white columns (open
  //       underneath for bike parking) with white horizontal-bar rails and a
  //       sloped exterior stair run descending to the south walk.
  // ============================================================================
  function horizontalRail(u0, u1, v0, v1, baseY, sides) {
    // sides: { n, s, w, e } booleans for which edges get horizontal bars
    const h = 1.06;
    const postSet = new Set();
    const addPost = (u, v) => {
      const key = `${Math.round(u * 20)},${Math.round(v * 20)}`;
      if (postSet.has(key)) return;
      postSet.add(key);
      box(u - 0.035, u + 0.035, baseY, baseY + h, v - 0.035, v + 0.035, C.rail);
    };
    if (sides.n) { addPost(u0 + 0.04, v0 + 0.04); addPost(u1 - 0.04, v0 + 0.04); }
    if (sides.s) { addPost(u0 + 0.04, v1 - 0.04); addPost(u1 - 0.04, v1 - 0.04); }
    if (sides.w) { addPost(u0 + 0.04, v0 + 0.04); addPost(u0 + 0.04, v1 - 0.04); }
    if (sides.e) { addPost(u1 - 0.04, v0 + 0.04); addPost(u1 - 0.04, v1 - 0.04); }
    for (const dy of [0.24, 0.50, 0.76, 1.02]) {
      const y = baseY + dy;
      if (sides.s) box(u0, u1, y - 0.025, y + 0.025, v1 - 0.06, v1, C.rail);
      if (sides.n) box(u0, u1, y - 0.025, y + 0.025, v0, v0 + 0.06, C.rail);
      if (sides.w) box(u0, u0 + 0.06, y - 0.025, y + 0.025, v0, v1, C.rail);
      if (sides.e) box(u1 - 0.06, u1, y - 0.025, y + 0.025, v0, v1, C.rail);
    }
  }

  const walk = walkKit();
  function southCornerStair(signU) { // signU = -1 for SW corner, +1 for SE corner. A flight along the tower, a landing, a flight back to the door
    const at = u => signU * u, span = (a, b) => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
    const outEdgeV = signU < 0 ? 14.85 : 15.24, V0 = 22.4, V1 = 23.9, MID = 2.5, TOP = 4.35, side = 37.75;
    const slab = (a, b, v0, v1, y) => { const [u0, u1] = span(a, b); box(u0, u1, y - 0.2, y, v0, v1, C.concDark); walk.box(u0, u1, v0, v1, y - 0.2, y); };
    const leg = (u, v, y) => box(at(u) - 0.06, at(u) + 0.06, -0.1, y - 0.2, v - 0.06, v + 0.06, C.rail);
    const bars = (put, solid) => { for (const h of [0.3, 0.55, 0.8, 1.05]) put(h); solid(); };
    // First flight: up along the south face, away from the entrance
    const [f0, f1] = span(29.7, 34), steps = 14, low = 0.12;
    for (let i = 0; i < steps; i++) {
      const a = 29.7 + 4.3 * i / steps, y = low + (MID - low) * (i + 1) / steps, [u0, u1] = span(a, a + 4.3 / steps + 0.02);
      box(u0, u1, Math.max(-0.1, y - 0.36), y, V0 + 0.05, V1 - 0.05, C.concDark);
    }
    walk.ramp(f0, f1, V0, V1, signU < 0 ? MID : low, signU < 0 ? low : MID, 'u', { rise: (MID - low) / steps, deep: 0.35 });
    slab(34, side, V0, V1, MID);
    for (const u of [34.2, side - 0.12]) for (const v of [V0 + 0.12, V1 - 0.12]) leg(u, v, MID);
    // Second flight: back along the side of the tall tower, up to the door in the shorter one
    const n = 11, B = 17.4;
    const [s0, s1] = span(35.98, side);
    for (let i = 0; i < n; i++) {
      const v = V0 - (V0 - B) * i / n, y = MID + (TOP - MID) * (i + 1) / n;
      box(s0, s1, y - 0.36, y, v - (V0 - B) / n - 0.02, v, C.concDark);
    }
    walk.ramp(s0, s1, B, V0, TOP, MID, 'v', { rise: (TOP - MID) / n, deep: 0.35 });
    slab(35.98, side, outEdgeV, B, TOP);
    leg(side - 0.12, B - 0.12, TOP);
    const [d0, d1] = span(36.35, 37.35);
    box(d0, d1, TOP, TOP + 2.1, outEdgeV - 0.04, outEdgeV + 0.05, C.door);
    box(d0 - 0.09, d1 + 0.09, TOP, TOP + 2.2, outEdgeV - 0.05, outEdgeV + 0.02, C.concShadow);
    // Railings: along the outer side of both flights and round the landings
    const rail = 0.05, o0 = Math.min(at(side), at(side - 0.05)), slope1 = Math.atan2(MID - low, 4.3);
    bars(h => {
      const g = new THREE.BoxGeometry(4.3 / Math.cos(slope1), 0.045, rail).rotateZ(signU * slope1).translate(at(31.85), (low + MID) / 2 + h, V1 - 0.03);
      push(g, C.rail);
      const [a, b] = span(34, side); box(a, b, MID + h - 0.022, MID + h + 0.022, V1 - 0.05, V1, C.rail);
      box(o0, o0 + 0.05, MID + h - 0.022, MID + h + 0.022, V0, V1, C.rail);
      slopedV(o0, o0 + 0.05, MID + h, V0, TOP + h, B, 0.045, C.rail);
      box(o0, o0 + 0.05, TOP + h - 0.022, TOP + h + 0.022, outEdgeV, B, C.rail);
    }, () => {
      walk.wall(f0, f1, V1 - 0.05, V1, 0, MID + 1.05); walk.wall(...span(34, side), V1 - 0.05, V1, MID - 0.2, MID + 1.05);
      walk.wall(o0, o0 + 0.05, V0, V1, MID - 0.2, MID + 1.05); walk.wall(o0, o0 + 0.05, outEdgeV, V0, MID, TOP + 1.05);
    });
    for (const [u, v, y] of [[29.75, V1 - 0.03, low], [34, V1 - 0.03, MID], [side - 0.03, V1 - 0.03, MID], [side - 0.03, V0, MID], [side - 0.03, B, TOP], [side - 0.03, outEdgeV + 0.1, TOP]])
      box(at(u) - 0.035, at(u) + 0.035, y - 0.1, y + 1.08, v - 0.035, v + 0.035, C.rail);
  }
  southCornerStair(-1); // SW exterior stair (ground-front.jpg + clark-hall.jpg)
  southCornerStair(1);  // SE exterior stair (clark-hall-tables.jpg + clark-hall.jpg)

  // Two boards on the south face of the south-west tower
  {
    const v = 22.3, board = (u0, u1, yA, yB, out, col) => box(u0, u1, yA, yB, v - 0.02, v + out, col);
    const say = (text, y, h, col, maxW) => addBlockText(text, { sCenter: -30.9, yCenter: y, letterH: h, maxW, emitRect: (a, b, p, q) => board(a, b, p, q, 0.13, col) });
    for (const [a, b] of [[6.6, 14.9], [15.2, 23.2]]) { board(-33.35, -28.45, a, b, 0.06, C.concLight); board(-33.25, -28.55, a + 0.1, b - 0.1, 0.09, C.blue); }
    board(-33.24, -28.56, 20.6, 23.08, 0.11, C.sand); board(-33.24, -28.56, 20.3, 20.6, 0.11, C.gold);
    say('CHAMPIONS', 17.2, 0.85, C.gold, 4.3); say('BUILT HERE', 16.1, 0.85, C.gold, 4.3);
    board(-33.24, -28.56, 6.72, 8.5, 0.11, C.sand); board(-33.24, -28.56, 8.5, 8.9, 0.11, C.gold);
  }

  // Inferred low exit landings tucked inside NW & NE corner re-entrants
  function northCornerLanding(signU) {
    const u0 = signU < 0 ? -37.65 : 36.28;
    const u1 = signU < 0 ? -36.02 : 37.90;
    const v0 = -17.6, v1 = -15.25, y = 2.15;
    box(u0, u1, y - 0.24, y, v0, v1, C.concDark);
    const legU = signU < 0 ? u0 + 0.12 : u1 - 0.12;
    box(legU - 0.07, legU + 0.07, 0.25, y - 0.22, v0 + 0.15, v0 + 0.29, C.rail);
    box(legU - 0.07, legU + 0.07, 0.25, y - 0.22, v1 - 0.29, v1 - 0.15, C.rail);
    horizontalRail(u0, u1, v0, v1, y, { n: true, w: signU < 0, e: signU > 0 });
  }
  northCornerLanding(-1);
  northCornerLanding(1);

  // ============================================================================
  // 4. SOUTH MAIN FACADE (facing +v toward Rose Garden, Tower Hall & Victory Salute)
  //    Verified against SJSU Events Calendar photo, Calisphere Choice 1984 cover,
  //    DSC03919, and 2020 LiDAR:
  //    - 5th-floor recessed concrete loggia with 8 bays (7 rhythmic piers)
  //    - Sloped terracotta Spanish barrel-tile mansard crown (19.65 .. 22.85 m)
  //    - 3 stacked sawtooth solar-bay tiers on Floors 4, 3, 2; Tier 3 angled glass
  //      and Canopy 1 run on the EAST half only (u = -3.72 .. 27.95), while the
  //      WEST half above the terracotta entrance pavilion has recessed vertical
  //      Floor 2 ribbon windows directly above the pavilion roof ridge.
  //    - Recessed east ground-floor dark storefront glazing with concrete pilasters
  // ============================================================================
  {
    const u0 = -27.85, u1 = 27.95, pavU1 = -3.72, faceV = 22.15;
    const span = u1 - u0;

    // --- A. 5th Floor Concrete Loggia (y = 16.55 .. 19.65 m) ---
    box(u0, u1, H_LOGGIA_BOT, 17.68, faceV - 0.55, faceV + 0.08, C.conc);
    box(u0, u1, 19.04, H_EAVE, faceV - 0.55, faceV + 0.08, C.conc);
    box(u0, u1, 17.55, 17.72, faceV - 1.65, faceV - 0.50, C.concDark);
    box(u0, u1, 19.00, 19.16, faceV - 1.65, faceV - 0.50, C.concShadow);
    // Deeply recessed 5th-floor dark ribbon glazing (glows warmly at night)
    box(u0 + 0.15, u1 - 0.15, 17.68, 19.06, faceV - 1.52, faceV - 1.32, C.glassVision, 1.0);
    for (let u = u0 + 2.0; u < u1 - 1.0; u += 2.35) {
      box(u - 0.05, u + 0.05, 17.68, 19.06, faceV - 1.36, faceV - 1.24, C.mullion);
    }
    // 8 rhythmic bays (7 intermediate concrete piers, exact count from SJSU photo)
    const pierCount = 8, pierStep = span / pierCount;
    for (let i = 1; i < pierCount; i++) {
      const pu = u0 + i * pierStep;
      box(pu - 0.36, pu + 0.36, H_LOGGIA_BOT, H_EAVE, faceV - 0.65, faceV + 0.10, C.conc);
    }

    // --- B. Terracotta Spanish Barrel-Tile Mansard Crown (y = 19.65 .. 22.85 m) ---
    box(u0 - 0.05, u1 + 0.05, H_EAVE - 0.16, H_EAVE + 0.08, faceV - 0.10, faceV + 0.28, C.tileTrim);
    slopedV(u0, u1, H_EAVE, faceV + 0.22, H_RIDGE, 19.95, 0.24, C.tile);
    for (let u = u0 + 0.60; u < u1 - 0.35; u += 1.12) {
      slopedV(u - 0.085, u + 0.085, H_EAVE + 0.03, faceV + 0.34, H_RIDGE - 0.03, 20.07, 0.08, C.tileRib);
    }
    box(u0 - 0.05, u1 + 0.05, H_RIDGE - 0.06, H_RIDGE + 0.18, 19.68, 20.12, C.concDark);

    // --- C. Floors 4, 3, 2 — Three Stacked Sawtooth Solar-Bay Tiers ---
    const tiers = [
      { yTop: 16.55, yGlassBot: 15.02, yWinBot: 13.80, yCanopyBot: 12.50, splitAtPav: false }, // Floor 4 + Canopy 3
      { yTop: 12.50, yGlassBot: 10.98, yWinBot: 9.78, yCanopyBot: 8.50, splitAtPav: false },   // Floor 3 + Canopy 2
      { yTop: 8.50, yGlassBot: 6.98, yWinBot: 5.78, yCanopyBot: 4.50, splitAtPav: true },      // Floor 2 + Canopy 1 (east half)
    ];

    const mullionStep = 1.72;
    for (const t of tiers) {
      const mU0 = t.splitAtPav ? pavU1 : u0;

      // 1. Downward-sloping reflective bronze-slate mirror glass
      slopedV(mU0, u1, t.yGlassBot, faceV - 1.38, t.yTop, faceV + 0.20, 0.14, C.glassMirror, 0.18);
      for (let u = mU0 + 0.86; u < u1 - 0.45; u += mullionStep) {
        slopedV(u - 0.045, u + 0.045, t.yGlassBot, faceV - 1.32, t.yTop, faceV + 0.26, 0.07, C.mullion);
      }

      // 2. Recessed vertical dark-tinted vision windows
      box(mU0 + 0.1, u1 - 0.1, t.yWinBot, t.yGlassBot + 0.06, faceV - 1.56, faceV - 1.36, C.glassVision, 1.0);
      for (let u = mU0 + 0.86; u < u1 - 0.45; u += mullionStep) {
        box(u - 0.045, u + 0.045, t.yWinBot, t.yGlassBot + 0.04, faceV - 1.42, faceV - 1.28, C.mullion);
      }
      box(mU0, u1, t.yWinBot - 0.12, t.yWinBot + 0.06, faceV - 1.70, faceV - 1.30, C.concDark);

      // 3. Upward-sloping sunlit silver-grey standing-seam solar canopy
      slopedV(mU0, u1, t.yCanopyBot, faceV + 0.28, t.yWinBot + 0.04, faceV - 1.42, 0.14, C.canopy);
      for (let u = mU0 + 0.86; u < u1 - 0.45; u += mullionStep) {
        slopedV(u - 0.045, u + 0.045, t.yCanopyBot + 0.02, faceV + 0.34, t.yWinBot + 0.06, faceV - 1.36, 0.07, C.canopyRib);
      }
      box(mU0, u1, t.yCanopyBot - 0.07, t.yCanopyBot + 0.08, faceV + 0.20, faceV + 0.38, C.mullion);

      // 4. Floor 2 WEST HALF above the terracotta entrance pavilion (verified in Calisphere & SJSU photo):
      //    Vertical recessed ribbon windows directly between Canopy 2 soffit and pavilion roof ridge (no angled glass).
      if (t.splitAtPav) {
        box(u0, pavU1, t.yTop - 0.18, t.yTop, faceV - 1.65, faceV - 0.80, C.concShadow);
        box(u0 + 0.1, pavU1 - 0.05, 5.95, t.yTop - 0.14, faceV - 1.56, faceV - 1.36, C.glassVision, 1.0);
        for (let u = u0 + 0.86; u < pavU1 - 0.40; u += mullionStep) {
          box(u - 0.045, u + 0.045, 5.95, t.yTop - 0.14, faceV - 1.42, faceV - 1.28, C.mullion);
        }
        box(u0 + 0.1, pavU1 - 0.05, 7.62, 7.72, faceV - 1.42, faceV - 1.28, C.mullion);
      }
    }

    // --- D. East Ground Floor: a plain concrete wall with a pair of white doors, then a long row of windows between piers ---
    box(pavU1, u1, 0.28, 4.50, faceV - 1.65, faceV - 1.25, C.conc);
    box(0.6, 2.7, 0.28, 2.55, faceV - 1.27, faceV - 1.19, C.concShadow);
    for (const u of [0.7, 1.68]) { box(u, u + 0.92, 0.3, 2.48, faceV - 1.22, faceV - 1.15, C.door); box(u + 0.22, u + 0.7, 1.3, 2.2, faceV - 1.18, faceV - 1.13, C.glassVision, 1.0); }
    for (let u = 6.2; u < 26; u += 5.4) {
      box(u, u + 4.7, 0.95, 3.2, faceV - 1.27, faceV - 1.2, C.mullion);
      for (let k = 0; k < 3; k++) box(u + 0.1 + k * 1.53, u + 1.53 + k * 1.53, 1.05, 3.1, faceV - 1.22, faceV - 1.17, C.glassVision, 1.0);
      box(u - 0.62, u - 0.08, 0.28, 4.54, faceV - 1.30, faceV - 0.95, C.conc);
    }
  }

  // ============================================================================
  // 5. PROJECTING SOUTH ENTRANCE PAVILION (u = -27.85 .. -3.72, v = 20.9 .. 24.92)
  //    Matched to SJSU Events Calendar photo, Calisphere Choice 1984 cover,
  //    DSC03919, and LiDAR (eave 3.95 m at v = 24.95 sloping to 6.05 m at v = 21.1).
  // ============================================================================
  const ENTRY = [-16.45, -11.85, 22.95]; // the open recess of the main doors: u from, u to, v of the doors
  {
    const pavU0 = -27.85, pavU1 = -3.72, pavV = 24.92;
    // Flanking concrete end walls
    box(pavU0, pavU0 + 0.62, 0.25, 4.00, 21.1, pavV, C.conc);
    box(pavU1 - 0.62, pavU1, 0.25, 4.00, 21.1, pavV, C.conc);
    // Horizontal concrete entrance fascia beam & dark eave drip trim
    box(pavU0, pavU1, 3.22, 3.98, pavV - 0.52, pavV + 0.04, C.conc);
    box(pavU0 - 0.03, pavU1 + 0.03, 3.90, 4.02, pavV - 0.06, pavV + 0.10, C.concLight);
    box(pavU0, pavU1, 3.96, 4.10, pavV - 0.14, pavV + 0.06, C.tileTrim);
    // Shaded soffit ceiling under the entrance overhang
    box(pavU0 + 0.60, pavU1 - 0.60, 3.18, 3.30, 22.6, pavV - 0.48, C.concDark);
    addBlockText('ROBERT D. CLARK HALL', { sCenter: -14.15, yCenter: 3.6, letterH: 0.32, maxW: 5.4, emitRect: (a, b, p, q) => box(a, b, p, q, pavV + 0.03, pavV + 0.09, C.mullion) });

    // Two slim concrete columns framing the central entrance portal (matches SJSU photo & Calisphere)
    box(-16.95, -16.45, 0.25, 3.26, pavV - 0.52, pavV - 0.04, C.conc);
    box(-11.85, -11.35, 0.25, 3.26, pavV - 0.52, pavV - 0.04, C.conc);

    // Large panes of olive glass on both sides, and the doors 2 m behind the front between them
    for (const [a, b] of [[pavU0 + 0.62, ENTRY[0]], [ENTRY[1], pavU1 - 0.62]]) {
      const n = Math.round((b - a) / 2.3);
      box(a, b, 0.2, 3.22, pavV - 0.75, pavV - 0.55, C.pane, 0.6);
      for (let k = 0; k <= n; k++) { const u = a + (b - a) * k / n; box(u - 0.06, u + 0.06, 0.2, 3.22, pavV - 0.6, pavV - 0.47, C.mullion); }
      for (const y of [0.2, 3.12]) box(a, b, y, y + 0.1, pavV - 0.58, pavV - 0.49, C.mullion);
    }
    box(ENTRY[0], ENTRY[1], 0.2, 3.22, ENTRY[2] - 0.2, ENTRY[2], C.pane, 0.8);
    box(ENTRY[0] - 0.12, ENTRY[0], 0.2, 3.22, ENTRY[2], pavV - 0.5, C.pane); box(ENTRY[1], ENTRY[1] + 0.12, 0.2, 3.22, ENTRY[2], pavV - 0.5, C.pane);
    box(ENTRY[0], ENTRY[1], 0.2, 0.3, ENTRY[2], pavV + 0.04, C.concDark);
    for (let k = 0; k <= 4; k++) { const u = ENTRY[0] + (ENTRY[1] - ENTRY[0]) * k / 4; box(u - 0.07, u + 0.07, 0.3, 3.22, ENTRY[2] - 0.02, ENTRY[2] + 0.08, C.mullion); }
    box(ENTRY[0], ENTRY[1], 2.3, 2.44, ENTRY[2] - 0.02, ENTRY[2] + 0.07, C.mullion);
    for (const u of [-14.45, -13.95]) box(u, u + 0.05, 1.2, 1.7, ENTRY[2] + 0.06, ENTRY[2] + 0.14, C.rail);

    // Sloping terracotta barrel-tile shed roof (LiDAR: 3.95 m front -> 6.05 m back)
    slopedV(pavU0 + 0.34, pavU1 - 0.34, 4.02, pavV - 0.02, 6.08, 20.95, 0.22, C.tile);
    for (let u = pavU0 + 0.85; u < pavU1 - 0.55; u += 1.08) {
      slopedV(u - 0.08, u + 0.08, 4.06, pavV + 0.08, 6.12, 21.02, 0.08, C.tileRib);
    }
    // Concrete triangular gable side walls enclosing the east & west ends of the pavilion roof
    function pavilionGable(uA, uB) {
      const shape = new THREE.Shape();
      shape.moveTo(20.95, 3.95);
      shape.lineTo(pavV + 0.02, 3.95);
      shape.lineTo(pavV + 0.02, 4.14);
      shape.lineTo(20.95, 6.22);
      shape.closePath();
      const g = new THREE.ExtrudeGeometry(shape, { depth: uB - uA, bevelEnabled: false, curveSegments: 1 });
      g.rotateY(-Math.PI / 2);
      g.translate(uB, 0, 0);
      push(g, C.conc);
    }
    pavilionGable(pavU0, pavU0 + 0.42);
    pavilionGable(pavU1 - 0.42, pavU1);
  }

  // ============================================================================
  // 6. NORTH FACADE (facing -v toward Administration & north parking lot)
  //    A flat concrete wall up to the 22.85 m parapet, with four rows of windows (pictures of 2024). Eight windows in a row,
  //    each of five panes. The ground floor is closed, with two service doors (inferred).
  // ============================================================================
  {
    const u0 = -27.55, u1 = 27.45, faceV = -19.55;
    box(u0, u1, 0.28, H_RIDGE, faceV, faceV + 0.65, C.conc);
    box(u0 - 0.04, u1 + 0.04, H_RIDGE - 0.14, H_RIDGE + 0.06, faceV - 0.04, faceV + 0.72, C.concLight);
    for (const y of [4.5, 8.5, 12.5, 16.5, 20.4]) box(u0, u1, y, y + 0.05, faceV - 0.015, faceV + 0.1, C.concDark);
    for (const y of [5.75, 9.75, 13.75, 17.7]) for (let k = 0; k < 8; k++) {
      const a = u0 + 0.95 + k * (u1 - u0) / 8;
      box(a, a + 5, y, y + 1.35, faceV - 0.03, faceV + 0.1, C.mullion);
      for (let i = 0; i < 5; i++) box(a + 0.06 + i * 0.98, a + 0.98 + i * 0.98, y + 0.08, y + 1.27, faceV - 0.05, faceV + 0.1, C.glassMirror, 0.7);
    }
    for (const u of [-18, 14]) box(u, u + 1.9, 0.28, 2.5, faceV - 0.05, faceV + 0.1, C.vent);
  }

  // ============================================================================
  // 7. END FACADES (WEST -u AND EAST +u, BETWEEN THE OUTER CORNER TOWERS)
  //    Matched to ground-front.jpg (DSC03919, west side) + 2020 LiDAR:
  //    - Ground-floor recessed glazing with sloped greenhouse glass canopy
  //    - 3 stacked projecting dark-glass bay ribbons on Floors 2-4 spanning up
  //      to the 16.90 m outer tower roof line
  //    - Upper 5th-floor recessed loggia + terracotta mansard (19.65 .. 22.85 m)
  //      spanning between the tall inner corner towers
  // ============================================================================
  function buildEndFacade(v0, v1, bayU, dir) {
    const out = (d) => bayU + dir * d;
    const wA = Math.min(out(-1.6), out(0.0)), wB = Math.max(out(-1.6), out(0.0));

    // --- A. Ground-Floor Recessed Glass & Sloped Greenhouse Canopy (y = 0.28 .. 4.10 m) ---
    const gfA = Math.min(out(-1.35), out(-1.15)), gfB = Math.max(out(-1.35), out(-1.15));
    box(gfA, gfB, 0.28, 3.15, v0 + 0.15, v1 - 0.15, C.glassVision, 1.0);
    const gmA = Math.min(out(-1.20), out(-1.08)), gmB = Math.max(out(-1.20), out(-1.08));
    for (let v = v0 + 1.4; v < v1 - 0.6; v += 2.2) {
      box(gmA, gmB, 0.28, 3.15, v - 0.05, v + 0.05, C.mullion);
    }
    slopedU(v0 + 0.08, v1 - 0.08, 2.95, out(-0.18), 4.02, out(-1.45), 0.12, C.glassMirror, 0.2);
    for (let v = v0 + 1.4; v < v1 - 0.6; v += 2.2) {
      slopedU(v - 0.05, v + 0.05, 2.95, out(-0.12), 4.02, out(-1.39), 0.07, C.mullion);
    }
    const gnA = Math.min(out(-0.24), out(-0.10)), gnB = Math.max(out(-0.24), out(-0.10));
    box(gnA, gnB, 2.86, 3.02, v0 + 0.05, v1 - 0.05, C.mullion);

    // --- B. Floors 2, 3, 4 — 3 Stacked Projecting Dark-Glass Bay Ribbons (exact DSC03919 rhythm) ---
    for (const yBase of [4.65, 8.65, 12.65]) {
      // Concrete floor spandrel beam + deep shaded louver recess directly beneath
      box(wA, wB, yBase - 0.50, yBase + 0.14, v0, v1, C.conc);
      const srA = Math.min(out(-1.55), out(-0.30)), srB = Math.max(out(-1.55), out(-0.30));
      box(srA, srB, yBase - 1.08, yBase - 0.48, v0 + 0.1, v1 - 0.1, C.concShadow);
      // Projecting vertical dark tinted ribbon glass
      const vgA = Math.min(out(-0.10), out(0.16)), vgB = Math.max(out(-0.10), out(0.16));
      box(vgA, vgB, yBase + 0.14, yBase + 2.14, v0 + 0.1, v1 - 0.1, C.glassVision, 1.0);
      // Angled upper reflective glass skylight sloping back into the concrete fascia above
      slopedU(v0 + 0.1, v1 - 0.1, yBase + 2.14, out(0.14), yBase + 2.88, out(-1.18), 0.12, C.glassMirror, 0.22);
      const muA = Math.min(out(0.10), out(0.22)), muB = Math.max(out(0.10), out(0.22));
      for (let v = v0 + 1.25; v < v1 - 0.55; v += 1.62) {
        box(muA, muB, yBase + 0.12, yBase + 2.16, v - 0.045, v + 0.045, C.mullion);
        slopedU(v - 0.045, v + 0.045, yBase + 2.14, out(0.19), yBase + 2.88, out(-1.13), 0.07, C.mullion);
      }
      box(muA, muB, yBase + 0.10, yBase + 0.20, v0 + 0.08, v1 - 0.08, C.mullion);
      box(muA, muB, yBase + 2.08, yBase + 2.19, v0 + 0.08, v1 - 0.08, C.mullion);
    }
    // Top concrete roof parapet fascia flush with the 16.90 m outer towers
    box(wA, wB, 15.95, H_OUTER_TOWER, v0, v1, C.conc);

    // --- C. Upper 5th-Floor Loggia & Terracotta Mansard on East/West Ends (16.55 .. 22.85 m) ---
    const endU = dir * 35.85;
    const eOut = (d) => endU + dir * d;
    const lfA = Math.min(eOut(-0.50), eOut(0.05)), lfB = Math.max(eOut(-0.50), eOut(0.05));
    box(lfA, lfB, H_LOGGIA_BOT, 17.68, -14.8, 14.8, C.conc);
    box(lfA, lfB, 19.04, H_EAVE, -14.8, 14.8, C.conc);
    const gA = Math.min(eOut(-1.45), eOut(-1.25)), gB = Math.max(eOut(-1.45), eOut(-1.25));
    box(gA, gB, 17.68, 19.06, -14.5, 14.5, C.glassVision, 1.0);
    const epA = Math.min(eOut(-0.60), eOut(0.08)), epB = Math.max(eOut(-0.60), eOut(0.08));
    for (const pv of [-9.2, -3.1, 3.1, 9.2]) {
      box(epA, epB, H_LOGGIA_BOT, H_EAVE, pv - 0.34, pv + 0.34, C.conc);
    }
    const eeA = Math.min(eOut(-0.14), eOut(0.24)), eeB = Math.max(eOut(-0.14), eOut(0.24));
    box(eeA, eeB, H_EAVE - 0.16, H_EAVE + 0.08, -14.85, 14.85, C.tileTrim);
    slopedU(-14.85, 14.85, H_EAVE, eOut(0.18), H_RIDGE, eOut(-2.15), 0.24, C.tile);
    for (let v = -14.2; v <= 14.2; v += 1.15) {
      slopedU(v - 0.08, v + 0.08, H_EAVE + 0.03, eOut(0.30), H_RIDGE - 0.03, eOut(-2.03), 0.08, C.tileRib);
    }
    const erA = Math.min(eOut(-2.40), eOut(-1.95)), erB = Math.max(eOut(-2.40), eOut(-1.95));
    box(erA, erB, H_RIDGE - 0.06, H_RIDGE + 0.18, -14.85, 14.85, C.concDark);
  }

  // West bay facade (facing -u toward IT / Dudley Moorhead / Tower Hall)
  buildEndFacade(-7.14, 7.15, -41.80, -1);
  // East bay facade (facing +u toward 7th Street Paseo / Engineering)
  buildEndFacade(-7.12, 7.22, 41.98, 1);

  // ============================================================================
  // 8. ROOFTOP MECHANICAL PENTHOUSES & PHOTOVOLTAIC SOLAR ARRAYS
  //    - 4 louvered grey metal mechanical penthouses positioned from 2020 LiDAR
  //      (NW, NE, SW, SE at 24.4-24.5 m, rising ~1.6 m above the 22.85 m ridge
  //      as seen in the SJSU south elevation photo) + south-center roof box.
  //    - Dark navy-blue rooftop solar panel arrays arranged around the equipment
  //      per clark-hall.jpg, clark-hall-tables.jpg, ADM, and ENG overhead maps.
  // ============================================================================
  function mechBox(u0, u1, v0, v1, h) {
    const baseY = H_ROOF - 0.04;
    box(u0, u1, baseY, baseY + h, v0, v1, C.mech);
    box(u0 - 0.10, u1 + 0.10, baseY + h, baseY + h + 0.16, v0 - 0.10, v1 + 0.10, C.concDark);
    // Vertical corrugated cladding ribs on south & north faces
    for (let u = u0 + 1.2; u < u1 - 0.6; u += 1.55) {
      box(u - 0.04, u + 0.04, baseY + 0.1, baseY + h - 0.05, v1 - 0.02, v1 + 0.05, C.mechRib);
      box(u - 0.04, u + 0.04, baseY + 0.1, baseY + h - 0.05, v0 - 0.05, v0 + 0.02, C.mechRib);
    }
    // Louvered intake hood on east end
    box(u1 - 0.05, u1 + 1.05, baseY + h * 0.25, baseY + h * 0.92, v0 + 0.55, v1 - 0.55, C.vent);
    box(u1 - 0.05, u1 + 1.15, baseY + h * 0.90, baseY + h + 0.06, v0 + 0.45, v1 - 0.45, C.concDark);
  }
  mechBox(-19.5, -10.7, 7.6, 13.2, 3.45);   // SW mechanical penthouse (LiDAR 24.5 m)
  mechBox(11.6, 20.8, 7.6, 13.2, 3.45);     // SE mechanical penthouse (LiDAR 24.5 m)
  mechBox(-19.8, -10.4, -13.8, -7.2, 3.35); // NW mechanical penthouse (LiDAR 24.4 m)
  mechBox(10.4, 20.4, -13.8, -7.2, 3.35);   // NE mechanical penthouse (LiDAR 24.4 m)
  // Low roof curb connecting north equipment zone (LiDAR 22.85 m at v = -14) & south-center box (LiDAR 22.45 m)
  box(-10.4, 10.4, H_ROOF - 0.04, H_RIDGE - 0.05, -14.1, -13.1, C.concDark);
  box(0.8, 4.6, H_ROOF - 0.04, 22.45, 15.5, 17.6, C.mech);
  box(0.7, 4.7, 22.45, 22.58, 15.4, 17.7, C.concDark);

  // Rooftop photovoltaic solar panel banks (matched to clark-hall.jpg layout around roof equipment)
  function solarBank(u0, u1, v0, v1) {
    const rowStep = 2.6;
    for (let v = v0; v + 1.8 <= v1 + 0.01; v += rowStep) {
      slopedV(u0, u1, H_ROOF + 0.16, v + 1.8, H_ROOF + 0.44, v, 0.07, C.solar);
      box(u0, u1, H_ROOF, H_ROOF + 0.24, v + 0.15, v + 0.30, C.solarFrame);
    }
  }
  solarBank(-31.0, -21.5, -12.0, -1.5); // West-north array
  solarBank(-31.0, -21.5, 2.5, 15.5);   // West-south array
  solarBank(-9.5, 8.5, -11.5, -1.0);    // Center-north array
  solarBank(-9.5, 9.5, 1.5, 14.0);      // Center-south array
  solarBank(22.2, 31.0, -12.0, 14.5);   // East array

  // ============================================================================
  // 9. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL, NON-INDEXED)
  // ============================================================================
  const cleaned = parts.map(g => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    return ng;
  });
  const geo = mergeGeometries(cleaned, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  // The recess of the main doors is open: the outline follows it.
  const toWorld = (u, v) => [cx + u * cosT - v * sinT, cz + u * sinT + v * cosT];
  const front = ringUV.findIndex(([u, v], i) => { const [p, q] = ringUV[(i + 1) % ringUV.length]; return v > 24 && q > 24 && Math.min(u, p) < ENTRY[0] && Math.max(u, p) > ENTRY[1]; });
  const back = ringUV[front][0] > ringUV[(front + 1) % ringUV.length][0], [e0, e1] = back ? [ENTRY[1], ENTRY[0]] : ENTRY;
  mesh.userData.collide = [[...outerW.slice(0, front + 1), ...[[e0, 24.95], [e0, ENTRY[2]], [e1, ENTRY[2]], [e1, 24.95]].map(p => toWorld(...p)), ...outerW.slice(front + 1)]];
  walk.box(ENTRY[0], ENTRY[1], ENTRY[2], 24.96, -1, 0.3);
  walk.install(mesh);
  return mesh;
}

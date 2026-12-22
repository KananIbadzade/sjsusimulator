// landmarks/clark_hall.js: Robert D. Clark Hall (CL, OSM w411542659).
//
// Built from real ground-level and aerial photos of SJSU's Robert D. Clark Hall (opened 1982 as Clark Library,
// renovated 2006): monolithic light California architectural concrete with 8 double-stepped 45-degree chamfered
// corner towers (each topped by a proud square overhanging cornice cap with a crisp recessed corner shadow
// notch), three stacked sawtooth sloped solar-bay glass & silver-grey ribbed sun-shade tiers on Floors 2-4,
// a recessed 5th-floor concrete loggia with rhythmic structural piers, a four-sided Spanish terracotta
// barrel-tile mansard roof crown, two louvered rooftop mechanical penthouses, and the projecting south
// terracotta-roofed entrance pavilion facing the Rose Garden and Victory Salute.
// Mapped onto the 28-vertex OSM footprint in its native campus-grid frame (~ -30.7 deg), merged into ONE
// vertex-colored mesh sharing solidMaterial(true) (1 draw call, <= 20k triangles, warm lit night windows).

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

  // Architectural palette calibrated from SJSU Clark Hall photos (Wikimedia DSC03919 + SJSU Concept3D DJI_0050 +
  // Victory Salute ground view) and harmonized with look.js natural Silicon Valley daylight.
  const C = {
    conc: '#d6d3cb',        // warm light California board-formed concrete (corner towers, loggia, piers, fascia)
    concLight: '#e3e0d9',   // sunlit upper concrete cornice / coping trim
    concDark: '#b7b4ac',    // formwork reveal bands, recessed concrete jambs & shaded beams
    concShadow: '#5e5d59',  // deep recessed triangular corner-cap shadow pockets & dark overhangs
    base: '#b0ada5',        // sunk concrete foundation plinth
    tile: '#df9064',        // sun-baked California peach-terracotta Spanish barrel-tile mansard & entrance roof
    tileRib: '#c7774c',     // terracotta barrel-tile flute ribs for crisp tile rhythm
    tileTrim: '#57463d',    // dark bronze-brown drip eave gutter strip beneath terracotta tiles
    canopy: '#b6bfc6',      // upward-facing sunlit silver-grey ribbed sloped solar canopies (reflects sky)
    canopyRib: '#5c646c',   // anodized charcoal standing-seam ribs across sloped canopies
    glassMirror: '#4b5f68', // downward-sloping reflective bronze-slate tinted glass fascia
    glassVision: '#263541', // recessed dark-tinted vision windows (glow warmly at night)
    mullion: '#2a3036',     // dark bronze-charcoal window mullions, drip edges, lettering bar
    rail: '#eceae4',        // crisp white exterior metal stair railings between corner towers
    roof: '#9d9c96',        // flat upper roof membrane inside the terracotta mansard
    mech: '#b8bcc0',        // rooftop corrugated metal mechanical penthouses
    mechRib: '#9aa0a6',     // vertical panel ribs on mechanical penthouses
    vent: '#4f565d',        // mechanical louver grilles & angled intake hoods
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
  // 2. CENTRAL BUILDING CORE & 5TH-FLOOR STRUCTURAL MASS
  //    Height calibration from building.h = 22.2 m and photos:
  //    - Ground (Floor 1):       0.28 ..  4.05 m
  //    - Floors 2-4 solar bays:  4.05 .. 13.70 m (3 stacked sawtooth tiers)
  //    - Floor 5 loggia:        13.70 .. 16.80 m (recessed windows + concrete piers)
  //    - Terracotta mansard:    16.80 .. 19.95 m (4-sided sloped Spanish tile roof)
  //    - Outer corner towers:    0.28 .. 16.65 m (west & east outer flanking towers)
  //    - Inner tall towers:      0.28 .. 22.20 m (4 monolithic stair/elevator shafts)
  // ============================================================================
  const H_LOGGIA_BOT = 13.70;
  const H_EAVE = 16.80;
  const H_RIDGE = 19.95;
  const H_OUTER_TOWER = 16.65;
  const H_TALL_TOWER = 22.2;

  // Recessed core behind the 4 facades (leaves deep shadow pockets inside the sawtooth bays & 5th-floor loggia).
  box(-35.6, 35.6, 0.28, H_EAVE, -18.2, 19.8, C.concDark);
  // East & West recessed bay cores connecting the central block out toward u = +-40.5.
  box(-40.5, -35.6, 0.28, H_EAVE, -7.2, 7.2, C.concDark);
  box(35.6, 40.5, 0.28, H_EAVE, -7.2, 7.2, C.concDark);
  // Upper mansard attic core & flat roof deck inside the 4-sided terracotta skirt.
  box(-33.4, 33.4, H_EAVE - 0.1, H_RIDGE - 0.12, -17.3, 19.1, C.concDark);
  box(-33.2, 33.2, H_RIDGE - 0.16, H_RIDGE - 0.02, -17.1, 18.9, C.roof);

  // ============================================================================
  // 3. EIGHT CHAMFERED BRUTALIST CORNER TOWERS (4 tall inner + 4 shorter outer)
  //    Each tower has a bold 45-degree chamfered outer corner topped by a proud
  //    full-square overhanging cornice cap, forming Clark Hall's signature deep
  //    recessed triangular corner shadow notch (wiki_clark_dsc03919.jpg).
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

    // Deep dark recessed triangular corner shadow pocket directly beneath the overhanging square cap!
    // Sits flush against the 45-degree chamfer face and rises 0.55 m under the cap soffit so the dark
    // triangular shadow notch reads crisply from every angle (exact match to DSC03919 & crop_sw_pavilion).
    const capOver = 0.28;
    const capU0 = cornerSignU < 0 ? u0 - capOver : u0;
    const capU1 = cornerSignU > 0 ? u1 + capOver : u1;
    const capV0 = cornerSignV < 0 ? v0 - capOver : v0;
    const capV1 = cornerSignV > 0 ? v1 + capOver : v1;
    const capCU = cornerSignU > 0 ? capU1 : capU0;
    const capCV = cornerSignV > 0 ? capV1 : capV0;

    // Dark shaded soffit triangle directly beneath the overhanging corner cap (offset clear of chamfer wall
    // to prevent any coplanar z-fighting while keeping the crisp triangular shadow notch seen in DSC03919).
    const notchPts = [
      [capCU - cornerSignU * 0.04, capCV - cornerSignV * 0.04],
      [cU - cornerSignU * (cham - 0.06), capCV - cornerSignV * 0.04],
      [capCU - cornerSignU * 0.04, cV - cornerSignV * (cham - 0.06)],
    ];
    prismUV(notchPts, h - capH - 0.10, h - capH - 0.01, C.concShadow);

    // Proud full-square overhanging top concrete cap / parapet block.
    box(capU0, capU1, h - capH, h, capV0, capV1, C.conc);
    // Crisp sunlit coping rim & recessed flat roof inset on top of tower.
    box(capU0 - 0.04, capU1 + 0.04, h - 0.16, h + 0.04, capV0 - 0.04, capV1 + 0.04, C.concLight);
    box(u0 + 0.45, u1 - 0.45, h - 0.06, h + 0.06, v0 + 0.45, v1 - 0.45, C.roof);

    // Horizontal board-formed concrete formwork lift seams wrapping the chamfered shaft (seen in DSC03919).
    for (let y = 3.7; y < h - capH - 0.8; y += 3.4) {
      prismUV(pts.map(([u, v]) => [
        u === u0 ? u - 0.025 : u === u1 ? u + 0.025 : u + cornerSignU * 0.018,
        v === v0 ? v - 0.025 : v === v1 ? v + 0.025 : v + cornerSignV * 0.018,
      ]), y, y + 0.065, C.concDark);
    }

    if (isTall) {
      // Narrow vertical dark stairwell slit windows on the inner stepped return wall (seen in DSC03919).
      const innerFaceU = cornerSignU > 0 ? u1 + 0.02 : u0 - 0.02;
      const slitU0 = cornerSignU > 0 ? innerFaceU - 0.04 : innerFaceU - 0.05;
      const slitU1 = cornerSignU > 0 ? innerFaceU + 0.05 : innerFaceU + 0.04;
      const sv = cornerSignV > 0 ? v0 + 1.20 : v1 - 1.20;
      for (const wy of [4.8, 8.6, 12.4, 16.2]) {
        box(slitU0, slitU1, wy, wy + 1.48, sv - 0.34, sv + 0.34, C.glassVision, 0.85);
      }
      // Subtle rooftop lightning rod / mast (visible on SW and SE tall towers in photos).
      cyl((u0 + u1) / 2 - cornerSignU * 0.7, (v0 + v1) / 2, 0.05, h, h + 2.2, 6, C.mullion);
    } else {
      // Small square upper punch window on the outer tower face (clearly visible on SW-West tower in DSC03919!).
      const winFaceV = cornerSignV > 0 ? v1 : v0;
      const wa = cornerSignV > 0 ? winFaceV - 0.04 : winFaceV - 0.08;
      const wb = cornerSignV > 0 ? winFaceV + 0.08 : winFaceV + 0.04;
      const wu = (u0 + u1) / 2 + cornerSignU * 0.55;
      box(wu - 0.65, wu + 0.65, 11.9, 13.15, wa, wb, C.mullion);
      box(wu - 0.52, wu + 0.52, 12.02, 13.03, cornerSignV > 0 ? wb - 0.04 : wa - 0.02, cornerSignV > 0 ? wb + 0.02 : wa + 0.04, C.glassVision, 0.9);
    }
  }

  // Four Tall Inner Corner Towers (H = 22.2 m, wide 2.15 m chamfer + proud 1.45 m square cap)
  chamferTower(-35.95, -27.85, 14.80, 22.30, H_TALL_TOWER, -1, 1, 2.15, 1.45, true);    // SW tall tower
  chamferTower(27.95, 35.95, 15.20, 22.15, H_TALL_TOWER, 1, 1, 2.15, 1.45, true);       // SE tall tower
  chamferTower(-36.02, -27.55, -22.05, -14.80, H_TALL_TOWER, -1, -1, 2.15, 1.45, true); // NW tall tower
  chamferTower(27.45, 36.28, -22.02, -14.80, H_TALL_TOWER, 1, -1, 2.15, 1.45, true);    // NE tall tower

  // Four Shorter Outer Flanking Corner Towers (H = 16.65 m, 1.95 m chamfer + proud 1.22 m square cap)
  chamferTower(-43.45, -35.90, 7.15, 14.85, H_OUTER_TOWER, -1, 1, 1.95, 1.22, false);   // SW-West outer tower
  chamferTower(-43.58, -36.00, -15.25, -7.10, H_OUTER_TOWER, -1, -1, 1.95, 1.22, false); // NW-West outer tower
  chamferTower(35.90, 43.58, 7.20, 15.24, H_OUTER_TOWER, 1, 1, 1.95, 1.22, false);      // SE-East outer tower
  chamferTower(36.25, 43.48, -15.22, -7.12, H_OUTER_TOWER, 1, -1, 1.95, 1.22, false);   // NE-East outer tower

  // Open white-metal exterior stair-landing balconies tucked into the corner steps (seen in DSC03919 & crop_se_tower!).
  function cornerStairRail(u0, u1, v0, v1, baseY) {
    // Concrete landing slab + slim open white metal corner posts & 3 horizontal rail bars
    box(u0, u1, baseY - 0.30, baseY, v0, v1, C.concDark);
    const posts = [[u0 + 0.05, v0 + 0.05], [u1 - 0.05, v0 + 0.05], [u0 + 0.05, v1 - 0.05], [u1 - 0.05, v1 - 0.05]];
    for (const [pu, pv] of posts) {
      box(pu - 0.04, pu + 0.04, baseY, baseY + 1.08, pv - 0.04, pv + 0.04, C.rail);
    }
    for (const dy of [0.36, 0.70, 1.04]) {
      const y = baseY + dy;
      box(u0, u1, y - 0.03, y + 0.03, v1 - 0.07, v1, C.rail);
      box(u0, u1, y - 0.03, y + 0.03, v0, v0 + 0.07, C.rail);
      box(u0, u0 + 0.07, y - 0.03, y + 0.03, v0, v1, C.rail);
      box(u1 - 0.07, u1, y - 0.03, y + 0.03, v0, v1, C.rail);
    }
  }
  cornerStairRail(-37.8, -35.95, 14.85, 17.5, 2.40);   // SW corner exterior stair landing
  cornerStairRail(35.95, 37.8, 15.24, 17.7, 2.40);     // SE corner exterior stair landing
  cornerStairRail(-37.8, -36.02, -17.5, -15.25, 2.40); // NW corner exterior stair landing
  cornerStairRail(36.28, 37.9, -17.5, -15.22, 2.40);   // NE corner exterior stair landing

  // ============================================================================
  // 4. LONG FACADES (SOUTH +v AND NORTH -v):
  //    - 5th-floor recessed concrete loggia with 8 rhythmic structural piers
  //    - 3 stacked sawtooth sloped solar-bay glass & sunlit silver-grey canopy tiers
  //    - Ground-floor recessed dark storefront glazing
  //    - Terracotta Spanish barrel-tile mansard roof crown
  // ============================================================================
  function buildLongFacade(u0, u1, faceV, dir, hasSouthPavilion) {
    const out = (d) => faceV + dir * d;
    const span = u1 - u0;

    // --- A. 5th Floor Concrete Loggia (y = 13.70 .. 16.80 m) ---
    const fA = Math.min(out(-0.42), out(0.0)), fB = Math.max(out(-0.42), out(0.0));
    box(u0, u1, H_LOGGIA_BOT, 14.92, fA, fB, C.conc);
    box(u0, u1, 16.12, H_EAVE, fA, fB, C.conc);
    const dA = Math.min(out(-1.55), out(-0.40)), dB = Math.max(out(-1.55), out(-0.40));
    box(u0, u1, 14.78, 14.95, dA, dB, C.concDark);
    box(u0, u1, 16.10, 16.25, dA, dB, C.concShadow);
    // Deeply recessed 5th-floor dark ribbon windows (glow warmly at night!)
    const g5A = Math.min(out(-1.45), out(-1.28)), g5B = Math.max(out(-1.45), out(-1.28));
    box(u0 + 0.15, u1 - 0.15, 14.92, 16.14, g5A, g5B, C.glassVision, 1.0);
    const m5A = Math.min(out(-1.32), out(-1.20)), m5B = Math.max(out(-1.32), out(-1.20));
    for (let u = u0 + 2.0; u < u1 - 1.0; u += 2.35) {
      box(u - 0.05, u + 0.05, 14.92, 16.14, m5A, m5B, C.mullion);
    }
    // 8 rhythmic structural concrete piers framing the 5th-floor loggia bays (matched to DJI_0050)
    const pierCount = 8;
    const pierStep = span / pierCount;
    const pA = Math.min(out(-0.55), out(0.06)), pB = Math.max(out(-0.55), out(0.06));
    for (let i = 1; i < pierCount; i++) {
      const pu = u0 + i * pierStep;
      box(pu - 0.34, pu + 0.34, H_LOGGIA_BOT, H_EAVE, pA, pB, C.conc);
    }

    // --- B. Terracotta Spanish Barrel-Tile Mansard Roof Crown (y = 16.80 .. 19.95 m) ---
    // Dark bronze eave drip strip directly under terracotta tiles
    const eA = Math.min(out(-0.18), out(0.16)), eB = Math.max(out(-0.18), out(0.16));
    box(u0 - 0.05, u1 + 0.05, H_EAVE - 0.16, H_EAVE + 0.08, eA, eB, C.tileTrim);
    // Main sloped terracotta roof skirt (sloping inward 1.95 m while rising 3.15 m)
    slopedV(u0, u1, H_EAVE, out(0.10), H_RIDGE, out(-1.85), 0.24, C.tile);
    // Finer terracotta Spanish barrel-tile flute ribs along the mansard slope (1.12 m spacing)
    for (let u = u0 + 0.60; u < u1 - 0.35; u += 1.12) {
      slopedV(u - 0.085, u + 0.085, H_EAVE + 0.03, out(0.22), H_RIDGE - 0.03, out(-1.73), 0.08, C.tileRib);
    }
    // Crisp concrete/grey-metal top ridge coping cap
    const rA = Math.min(out(-2.12), out(-1.68)), rB = Math.max(out(-2.12), out(-1.68));
    box(u0 - 0.05, u1 + 0.05, H_RIDGE - 0.06, H_RIDGE + 0.20, rA, rB, C.concDark);

    // --- C. Floors 2, 3, 4 — Iconic Sawtooth Sloped Solar-Bay Ribbons ---
    // Exact 3-tier profile verified from crop_glass_bands.jpg & crop_se_tower.jpg:
    //   1. Downward-facing angled reflective glass sloping INWARD from outer nose to recessed window head
    //   2. Recessed vertical vision window band (glow = 1.0 at night!)
    //   3. Upward-facing bright sunlit silver-grey ribbed solar canopy sloping OUTWARD to crisp horizontal nose
    const tiers = [
      { yTop: 13.70, yGlassBot: 12.56, yWinBot: 11.50, yCanopyBot: 10.46, skipPav: false }, // Floor 4 + Canopy 3
      { yTop: 10.46, yGlassBot: 9.32, yWinBot: 8.26, yCanopyBot: 7.22, skipPav: false },    // Floor 3 + Canopy 2
      { yTop: 7.22, yGlassBot: 6.08, yWinBot: 5.02, yCanopyBot: 3.98, skipPav: hasSouthPavilion }, // Floor 2 + Canopy 1
    ];

    const mullionStep = 1.72; // crisp fine standing-seam & mullion rhythm matched to crop_glass_bands.jpg
    for (const t of tiers) {
      // 1. Upper downward-facing angled reflective mirror glass (runs full span u0..u1)
      slopedV(u0, u1, t.yGlassBot, out(-1.22), t.yTop, out(0.20), 0.14, C.glassMirror, 0.18);
      for (let u = u0 + 0.9; u < u1 - 0.45; u += mullionStep) {
        slopedV(u - 0.045, u + 0.045, t.yGlassBot, out(-1.16), t.yTop, out(0.26), 0.07, C.mullion);
      }

      // 2. Recessed vertical dark-tinted vision windows (warm night glow!)
      const wA = Math.min(out(-1.42), out(-1.22)), wB = Math.max(out(-1.42), out(-1.22));
      box(u0 + 0.1, u1 - 0.1, t.yWinBot, t.yGlassBot + 0.06, wA, wB, C.glassVision, 1.0);
      const wmA = Math.min(out(-1.28), out(-1.14)), wmB = Math.max(out(-1.28), out(-1.14));
      for (let u = u0 + 0.9; u < u1 - 0.45; u += mullionStep) {
        box(u - 0.045, u + 0.045, t.yWinBot, t.yGlassBot + 0.04, wmA, wmB, C.mullion);
      }
      // Recessed concrete floor-slab sill behind canopy top
      const sA = Math.min(out(-1.58), out(-1.16)), sB = Math.max(out(-1.58), out(-1.16));
      box(u0, u1, t.yWinBot - 0.12, t.yWinBot + 0.06, sA, sB, C.concDark);

      // 3. Upward-facing sunlit silver-grey ribbed solar canopy sloping outward to crisp horizontal nose
      const cU0 = t.skipPav ? -3.72 : u0;
      const cU1 = u1;
      slopedV(cU0, cU1, t.yCanopyBot, out(0.26), t.yWinBot + 0.04, out(-1.28), 0.14, C.canopy);
      for (let u = cU0 + 0.85; u < cU1 - 0.45; u += mullionStep) {
        slopedV(u - 0.045, u + 0.045, t.yCanopyBot + 0.02, out(0.32), t.yWinBot + 0.06, out(-1.22), 0.07, C.canopyRib);
      }
      // Crisp dark horizontal drip-nose edge along the outward tip of each solar canopy
      const nA = Math.min(out(0.18), out(0.36)), nB = Math.max(out(0.18), out(0.36));
      box(cU0, cU1, t.yCanopyBot - 0.07, t.yCanopyBot + 0.08, nA, nB, C.mullion);
    }

    // --- D. Ground Floor Recessed Storefront Glazing & Concrete Piers (y = 0.28 .. 3.98 m) ---
    const gfU0 = hasSouthPavilion ? -3.72 : u0;
    const gfA = Math.min(out(-1.50), out(-1.30)), gfB = Math.max(out(-1.50), out(-1.30));
    box(gfU0 + 0.1, u1 - 0.1, 0.28, 3.98, gfA, gfB, C.glassVision, 1.0);
    const gmA = Math.min(out(-1.34), out(-1.22)), gmB = Math.max(out(-1.34), out(-1.22));
    for (let u = gfU0 + 1.4; u < u1 - 0.6; u += 2.2) {
      box(u - 0.05, u + 0.05, 0.28, 3.98, gmA, gmB, C.mullion);
    }
    box(gfU0 + 0.1, u1 - 0.1, 2.52, 2.64, gmA, gmB, C.mullion);
    // Concrete structural ground-floor pilasters every ~7 m
    const gpA = Math.min(out(-1.55), out(-0.85)), gpB = Math.max(out(-1.55), out(-0.85));
    for (let u = gfU0 + 6.5; u < u1 - 3.0; u += 7.0) {
      box(u - 0.36, u + 0.36, 0.28, 4.05, gpA, gpB, C.conc);
    }
  }

  // South main facade (facing +v toward Rose Garden, Tower Lawn & Victory Salute)
  buildLongFacade(-27.85, 27.95, 21.35, 1, true);
  // North main facade (facing -v toward Administration Building & E. San Fernando St)
  buildLongFacade(-27.55, 27.45, -19.55, -1, false);

  // ============================================================================
  // 5. PROJECTING SOUTH ENTRANCE PAVILION (u = -27.85 .. -3.72, v = 21.35 .. 24.92)
  //    Matched directly to crop_sw_pavilion.jpg & wiki_clark_dsc03919.jpg!
  //    Single-story terracotta Spanish barrel-tile shed roof + light-concrete
  //    fascia beam + deeply recessed dark-glass main entrance & Career Center bays.
  // ============================================================================
  const pavU0 = -27.85, pavU1 = -3.72, pavV = 24.92;
  // Concrete end walls / flanking piers & recessed shaded ceiling soffit
  box(pavU0, pavU0 + 0.68, 0.25, 4.25, 21.2, pavV, C.conc);
  box(pavU1 - 0.68, pavU1, 0.25, 4.25, 21.2, pavV, C.conc);
  // Crisp horizontal concrete entrance fascia beam (carries ROBERT D. CLARK HALL signage)
  box(pavU0, pavU1, 3.48, 4.28, pavV - 0.55, pavV + 0.04, C.conc);
  box(pavU0 - 0.04, pavU1 + 0.04, 4.18, 4.30, pavV - 0.06, pavV + 0.12, C.concLight);
  box(pavU0, pavU1, 4.24, 4.38, pavV - 0.16, pavV + 0.06, C.tileTrim);
  // Shaded soffit ceiling under the entrance overhang
  box(pavU0 + 0.65, pavU1 - 0.65, 3.44, 3.56, 22.4, pavV - 0.50, C.concDark);
  // Subtle dark architectural nameplate bar centered above main entry doors ("ROBERT D. CLARK HALL")
  box(-18.2, -12.6, 3.74, 3.96, pavV + 0.03, pavV + 0.10, C.mullion);

  // Two intermediate concrete columns framing the central entrance portal (matches crop_sw_pavilion.jpg!)
  box(-19.25, -18.70, 0.25, 3.52, pavV - 0.55, pavV - 0.05, C.conc);
  box(-12.65, -12.10, 0.25, 3.52, pavV - 0.55, pavV - 0.05, C.conc);

  // Recessed ground-floor storefront glass & central double doors (warm glow at night!)
  box(pavU0 + 0.68, pavU1 - 0.68, 0.28, 3.48, 22.90, 23.12, C.glassVision, 1.0);
  // Side glass return inside the deep entrance vestibule
  box(pavU0 + 0.68, pavU0 + 0.84, 0.28, 3.48, 23.12, pavV - 0.45, C.glassVision, 0.8);
  // Vertical aluminum mullions & horizontal door transom bar across the pavilion glass
  for (let u = pavU0 + 2.1; u < pavU1 - 1.0; u += 1.92) {
    box(u - 0.05, u + 0.05, 0.28, 3.48, 23.08, 23.18, C.mullion);
  }
  box(pavU0 + 0.68, pavU1 - 0.68, 2.48, 2.60, 23.08, 23.18, C.mullion);

  // Sloping Terracotta Barrel-Tile Shed Roof over the South Entrance Pavilion
  slopedV(pavU0 + 0.34, pavU1 - 0.34, 4.30, pavV - 0.02, 6.56, 20.95, 0.22, C.tile);
  for (let u = pavU0 + 0.85; u < pavU1 - 0.55; u += 1.08) {
    slopedV(u - 0.08, u + 0.08, 4.34, pavV + 0.08, 6.60, 21.02, 0.08, C.tileRib);
  }
  // Crisp concrete triangular gable side walls enclosing the east & west ends of the pavilion roof
  function pavilionGable(uA, uB) {
    const shape = new THREE.Shape();
    shape.moveTo(21.0, 4.20);
    shape.lineTo(pavV + 0.02, 4.20);
    shape.lineTo(pavV + 0.02, 4.42);
    shape.lineTo(21.0, 6.72);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: uB - uA, bevelEnabled: false, curveSegments: 1 });
    g.rotateY(-Math.PI / 2);
    g.translate(uB, 0, 0);
    push(g, C.conc);
  }
  pavilionGable(pavU0, pavU0 + 0.42);
  pavilionGable(pavU1 - 0.42, pavU1);

  // Subtle North Entrance concrete canopy overhang (west-of-center on north side, facing Administration)
  box(-22.5, -10.5, 3.65, 4.18, -21.25, -19.55, C.conc);
  box(-22.3, -21.7, 0.25, 3.68, -21.10, -20.55, C.conc);
  box(-11.1, -10.5, 0.25, 3.68, -21.10, -20.55, C.conc);

  // ============================================================================
  // 6. END FACADES (WEST -u AND EAST +u, BETWEEN THE OUTER CORNER TOWERS)
  //    Matched directly to wiki_clark_dsc03919.jpg (left side) & crop_sw_pavilion.jpg!
  //    - 3 stacked projecting dark-glass greenhouse bay ribbons on Floors 2-4
  //    - Sloped ground-floor greenhouse glass canopy over recessed dark glass
  //    - Upper 5th-floor recessed loggia + terracotta mansard roof spanning between
  //      the tall inner corner towers (rising cleanly behind the shorter outer towers!)
  // ============================================================================
  function buildEndFacade(v0, v1, bayU, dir) {
    const out = (d) => bayU + dir * d;
    const wA = Math.min(out(-1.6), out(0.0)), wB = Math.max(out(-1.6), out(0.0));

    // --- A. Ground-Floor Recessed Glass & Sloped Greenhouse Canopy (y = 0.28 .. 3.70 m) ---
    const gfA = Math.min(out(-1.35), out(-1.15)), gfB = Math.max(out(-1.35), out(-1.15));
    box(gfA, gfB, 0.28, 2.95, v0 + 0.15, v1 - 0.15, C.glassVision, 1.0);
    const gmA = Math.min(out(-1.20), out(-1.08)), gmB = Math.max(out(-1.20), out(-1.08));
    for (let v = v0 + 1.4; v < v1 - 0.6; v += 2.2) {
      box(gmA, gmB, 0.28, 2.95, v - 0.05, v + 0.05, C.mullion);
    }
    slopedU(v0 + 0.08, v1 - 0.08, 2.75, out(-0.20), 3.68, out(-1.45), 0.12, C.glassMirror, 0.2);
    for (let v = v0 + 1.4; v < v1 - 0.6; v += 2.2) {
      slopedU(v - 0.05, v + 0.05, 2.75, out(-0.14), 3.68, out(-1.39), 0.07, C.mullion);
    }
    const gnA = Math.min(out(-0.26), out(-0.12)), gnB = Math.max(out(-0.26), out(-0.12));
    box(gnA, gnB, 2.66, 2.82, v0 + 0.05, v1 - 0.05, C.mullion);

    // --- B. Floors 2, 3, 4 — 3 Stacked Projecting Dark-Glass Bay Ribbons (exact DSC03919 profile!) ---
    for (const yBase of [4.25, 7.45, 10.65]) {
      box(wA, wB, yBase - 0.42, yBase + 0.18, v0, v1, C.conc);
      const srA = Math.min(out(-1.55), out(-0.25)), srB = Math.max(out(-1.55), out(-0.25));
      box(srA, srB, yBase - 0.62, yBase - 0.40, v0 + 0.1, v1 - 0.1, C.concShadow);
      // Projecting vertical dark tinted ribbon glass (glows warmly at night!)
      const vgA = Math.min(out(-0.10), out(0.14)), vgB = Math.max(out(-0.10), out(0.14));
      box(vgA, vgB, yBase + 0.18, yBase + 1.88, v0 + 0.1, v1 - 0.1, C.glassVision, 1.0);
      // Crisp angled upper glass skylight cap sloping back into the concrete fascia above
      slopedU(v0 + 0.1, v1 - 0.1, yBase + 1.88, out(0.12), yBase + 2.52, out(-1.15), 0.12, C.glassMirror, 0.22);
      const muA = Math.min(out(0.08), out(0.20)), muB = Math.max(out(0.08), out(0.20));
      for (let v = v0 + 1.25; v < v1 - 0.55; v += 1.75) {
        box(muA, muB, yBase + 0.16, yBase + 1.90, v - 0.045, v + 0.045, C.mullion);
        slopedU(v - 0.045, v + 0.045, yBase + 1.88, out(0.17), yBase + 2.52, out(-1.10), 0.07, C.mullion);
      }
      box(muA, muB, yBase + 0.14, yBase + 0.24, v0 + 0.08, v1 - 0.08, C.mullion);
      box(muA, muB, yBase + 1.82, yBase + 1.93, v0 + 0.08, v1 - 0.08, C.mullion);
    }
    box(wA, wB, 13.55, 14.35, v0, v1, C.conc);

    // --- C. Upper 5th-Floor Loggia & Terracotta Mansard Roof on East/West Ends ---
    const endU = dir * 35.75;
    const eOut = (d) => endU + dir * d;
    const lfA = Math.min(eOut(-0.45), eOut(0.0)), lfB = Math.max(eOut(-0.45), eOut(0.0));
    box(lfA, lfB, H_LOGGIA_BOT, 14.95, -14.8, 14.8, C.conc);
    box(lfA, lfB, 16.12, H_EAVE, -14.8, 14.8, C.conc);
    const gA = Math.min(eOut(-1.40), eOut(-1.22)), gB = Math.max(eOut(-1.40), eOut(-1.22));
    box(gA, gB, 14.95, 16.14, -14.5, 14.5, C.glassVision, 1.0);
    const epA = Math.min(eOut(-0.55), eOut(0.06)), epB = Math.max(eOut(-0.55), eOut(0.06));
    for (const pv of [-9.2, -3.1, 3.1, 9.2]) {
      box(epA, epB, H_LOGGIA_BOT, H_EAVE, pv - 0.34, pv + 0.34, C.conc);
    }
    const eeA = Math.min(eOut(-0.18), eOut(0.16)), eeB = Math.max(eOut(-0.18), eOut(0.16));
    box(eeA, eeB, H_EAVE - 0.16, H_EAVE + 0.08, -14.85, 14.85, C.tileTrim);
    slopedU(-14.85, 14.85, H_EAVE, eOut(0.10), H_RIDGE, eOut(-1.85), 0.24, C.tile);
    for (let v = -14.2; v <= 14.2; v += 1.15) {
      slopedU(v - 0.08, v + 0.08, H_EAVE + 0.03, eOut(0.22), H_RIDGE - 0.03, eOut(-1.73), 0.08, C.tileRib);
    }
    const erA = Math.min(eOut(-2.12), eOut(-1.68)), erB = Math.max(eOut(-2.12), eOut(-1.68));
    box(erA, erB, H_RIDGE - 0.06, H_RIDGE + 0.20, -14.85, 14.85, C.concDark);
  }

  // West bay facade (facing -u toward UTS / Dudley Moorhead / Tower Hall)
  buildEndFacade(-7.14, 7.15, -41.80, -1);
  // East bay facade (facing +u toward 7th Street Paseo / Engineering)
  buildEndFacade(-7.12, 7.22, 41.98, 1);

  // ============================================================================
  // 7. ROOFTOP MECHANICAL PENTHOUSES (2 louvered grey metal boxes seen in DJI_0050!)
  // ============================================================================
  function mechBox(u0, u1, v0, v1, h) {
    const baseY = H_RIDGE - 0.06;
    box(u0, u1, baseY, baseY + h, v0, v1, C.mech);
    box(u0 - 0.10, u1 + 0.10, baseY + h, baseY + h + 0.16, v0 - 0.10, v1 + 0.10, C.concDark);
    // Subtle vertical metal cladding panel ribs on south & north faces
    for (let u = u0 + 1.2; u < u1 - 0.6; u += 1.45) {
      box(u - 0.04, u + 0.04, baseY + 0.1, baseY + h - 0.05, v1 - 0.02, v1 + 0.05, C.mechRib);
      box(u - 0.04, u + 0.04, baseY + 0.1, baseY + h - 0.05, v0 - 0.05, v0 + 0.02, C.mechRib);
    }
    // Angled metal intake hood on east end (clearly visible on both penthouses in crop_glass_bands.jpg!)
    box(u1 - 0.05, u1 + 1.15, baseY + h * 0.20, baseY + h * 0.94, v0 + 0.55, v1 - 0.55, C.vent);
    box(u1 - 0.05, u1 + 1.25, baseY + h * 0.90, baseY + h + 0.06, v0 + 0.45, v1 - 0.45, C.concDark);
  }
  mechBox(-20.8, -10.0, -4.6, 4.6, 2.35);
  mechBox(7.0, 16.6, -4.3, 4.3, 2.15);

  // ============================================================================
  // 8. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL, NON-INDEXED)
  // ============================================================================
  const cleaned = parts.map(g => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    return ng;
  });
  const geo = mergeGeometries(cleaned, false);
  geo.scale(1, (building.h || 22.2) / 22.2, 1); // drawn for h = 22.2: keeps the roof level when the pad moves
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  return mesh;
}

// landmarks/spartan_memorial.js: NAISSC — Native American Indigenous Student Success Center /
// Spartan Memorial Chapel (OSM w25780815, built 1952).
//
// Verified and updated for Wave 10 (NAISSC) against:
// - USGS 3DEP 2020 LiDAR (53 Class 6 roof returns over w25780815): symmetric gable roof peaking at
//   4.90 m above building.base (slope ~0.315 / 17.5 deg, main eaves ~3.00 m, catslides ~2.54 m).
// - Local overhead campus map illustrations (data-images/main-campus/NAISSC/
//   native-american-indigenous-student-success-center.jpg and SPM/spartan-memorial.jpg): warm
//   terracotta-russet mission clay tile roof, SE full-height gable glazing + solid dark wood NE
//   half, open covered SW-SE entry portico where the accessible route enters, NE catslide wing.
// - SJSU Newsroom daylight ground-level exterior photos (blogs.sjsu.edu/newsroom/files/2026/11/
//   IMG_6919.jpg, IMG_6920.jpg, IMG_6928.jpg): SE gable SW stacked grey-tan ledgestone corner pier,
//   continuous floor-to-roof dark glass sanctuary wall with bold vertical taupe-brown wood posts
//   (no horizontal transom bar), pale concrete sill curb, wood-edged mulched planter bed along SE
//   glass, deep dark taupe-brown bargeboard/soffit, protruding SE timber purlins, curved tile edge.
// - SJSU Newsroom & Spartan Media Group interior photos (blogs.sjsu.edu/newsroom/files/2026/11/
//   IMG_4677.jpg; spartanmediagroup.net/wp-content/uploads/2023/04/IMG_8791-scaled.jpeg and
//   2023/05/IMG_0616-scaled.jpeg): pipe organ backing the solid NE half of the SE gable, full-height
//   SE sanctuary glass, rhythmic 3-pane side window bays separated by structural bays, flat entry.
// - Calisphere SJSU Archives exterior/interior photographs:
//   * 374822272abf153eb83179923f3a9451 ("University chapel"): SW main facade with full-height
//     stacked ledgestone piers alternating with 3-pane unbroken vertical window bays over vertical
//     wood wainscot, covered SW-SE entry portico with dark 3-panel double wood doors between stone
//     piers, flat grade-level concrete entry apron, corrugated Spanish barrel clay roof tiles, and
//     exposed dark timber rafter tails.
//   * 906a99d90c0c04328b389b98251f1201 ("Back view of university chapel building"): NE lawn facade
//     with matching full-height stacked ledgestone piers + 3-pane vertical windows and NW-NE catslide
//     wing with stone piers, recessed dark wood side door, and low concrete threshold slab.
//   * 4536031804dea2198a8085d034213b47 ("Outside view of the university chapel building") &
//     4158671ca92ff034cfb2d3667a81e6b5 ("Inside view"): NW redwood board-and-batten gable with a
//     centered 4-bay full-height peaked stained-glass window rising into the gable peak over a low
//     stacked-stone planter, clean single projecting ridge beam (no NW side purlins).
//
// Geometry: mapped onto the exact 8-vertex OSM footprint in its native NW->SE axis frame
// (u = SE, v = SW), sunk -0.60 m below building.base, merged into ONE vertex-colored mesh (1 draw call).

export default function spartanMemorial({ THREE, building, paint, mergeGeometries, material }) {
  const y0 = building.base;
  const rawRing = building.rings[0];
  const outerW = typeof rawRing[0] === 'number'
    ? Array.from({ length: rawRing.length / 2 }, (_, i) => [rawRing[i * 2], rawRing[i * 2 + 1]])
    : rawRing;

  // Derive exact NW -> SE long axis (+u) from the footprint's long edges (~50.8 deg from +x toward +z).
  let sx = 0, sz = 0;
  for (let i = 0; i < outerW.length; i++) {
    const a = outerW[i], b = outerW[(i + 1) % outerW.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 5) continue;
    const deg = Math.atan2(dz, dx) * 180 / Math.PI;
    if (deg > 35 && deg < 65) { sx += dx; sz += dz; }
    else if (deg < -115 && deg > -145) { sx -= dx; sz -= dz; }
  }
  const uRad = (sx || sz) ? Math.atan2(sz, sx) : 50.808 * Math.PI / 180;
  const rotY = -uRad;
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);

  const rawUV = outerW.map(([wx, wz]) => [wx * cosR - wz * sinR, wx * sinR + wz * cosR]);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const [u, v] of rawUV) {
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const uMid = (minU + maxU) / 2;
  const vMid = (minV + maxV) / 2;
  const ox = uMid * cosR + vMid * sinR;
  const oz = -uMid * sinR + vMid * cosR;

  // Exact aligned footprint bounds (verified against w25780815 in data/sjsu.json):
  //   Main hall: u = -11.35..+11.35 (22.70 m NW->SE), v = -5.89..+6.33 (12.22 m NE->SW)
  //   NE catslide entry wing: u = -11.30..-4.57, v = -7.47..-5.89
  //   SW projecting covered entry portico: u = +1.57..+11.30, v = +6.33..+7.45
  const U_NW = -11.35, U_SE = 11.35;
  const V_NE = -5.89, V_SW = 6.33;
  const V_RIDGE = 0.14; // aligned to 2020 LiDAR ridge fit
  const U_NE_W0 = -11.30, U_NE_W1 = -4.57, V_NE_W = -7.47;
  const U_SW_W0 = 1.57, U_SW_W1 = 11.30, V_SW_W = 7.45;

  // Low-pitched California Mid-Century Craftsman gable roof profile calibrated to USGS 3DEP 2020 LiDAR:
  //   roof top = roofY(v) + 0.11 -> 4.90 m at ridge, ~3.00 m at main eaves, ~2.54 m over catslides
  const H_RIDGE = 4.79;
  const ROOF_SLOPE = 0.315; // ~17.5 deg
  const roofY = v => H_RIDGE - Math.abs(v - V_RIDGE) * ROOF_SLOPE;

  // Palette calibrated from SJSU Newsroom daylight photos (IMG_6919/6920/6928) & overhead map
  const C = {
    redwood: '#53392a',       // warm weathered California redwood vertical siding
    redwoodBatten: '#442e22', // proud vertical board-and-batten ribs
    timberDark: '#4a3d34',    // weathered dark taupe-brown fascia, bargeboards, purlins & frames
    timberMid: '#5d4e42',     // vertical glass mullions & secondary timber trim
    stoneBase: '#9b8f7e',     // muted weathered grey-tan California ledgestone masonry
    stoneLight: '#afa493',    // pale weathered buff-grey ledgestone accent courses
    stoneWarm: '#8a7e6e',     // deeper warm-taupe horizontal stone courses
    stoneCap: '#b9afa0',      // dressed stone coping cap on planters
    roofPan: '#8a5540',       // recessed mission-tile roof pan
    roofTileA: '#9f664d',     // sunlit warm terracotta-russet barrel tile rib
    roofTileB: '#935b44',     // mid terracotta-russet barrel tile rib
    roofTileC: '#7e4d3a',     // deeper shaded russet barrel tile rib
    roofRidge: '#774837',     // mission-tile ridge cap
    roofSoffit: '#493c33',    // dark weathered timber roof soffit underside (IMG_6919/6920)
    glass: '#2f4550',         // deep reflective chapel vision glass (glows warm at night)
    glassSanctuary: '#354f5b',// full-height SE sanctuary gable glass
    glassStained: '#2c4654',  // NW peaked stained-glass sanctuary window
    glassBack: '#1d282f',     // opaque interior shadow backing behind glazing
    doorWood: '#4e3628',      // dark weathered wood chapel entrance doors (cal_chapel & cal_back)
    doorPanel: '#3e2a1f',     // recessed square door panels & stile shadow
    doorHardware: '#7c7061',  // subtle bronze door pulls
    concrete: '#cbc4b7',      // concrete foundation plinth, curb & flat entry aprons
    concreteDark: '#b6afa2',  // concrete foundation curb shadow
    mulch: '#5a4434',         // dark wood-chip garden mulch bed along SE glass (IMG_6919/6920)
    edging: '#6e523f',        // low timber landscape edging border
    shrub: '#3a5930',         // trimmed dark-green evergreen planter shrubs
    shrubLight: '#4c6e3e',    // sunlit upper foliage accent
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));

  // Axis-aligned box in local (u, y, v) coordinates
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const w = u1 - u0, h = yB - yA, d = v1 - v0;
    if (w <= 0.004 || h <= 0.004 || d <= 0.004) return;
    push(new THREE.BoxGeometry(w, h, d).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  };

  // Extrude a 2D (v, y) cross-section along u from u0 to u1.
  function extrudeAlongU(vyPts, u0, u1, col, glow = 0) {
    if (u1 - u0 <= 0.004) return;
    const shape = new THREE.Shape();
    vyPts.forEach(([v, y], i) => { if (i === 0) shape.moveTo(-v, y); else shape.lineTo(-v, y); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: u1 - u0, bevelEnabled: false, curveSegments: 1 });
    g.rotateY(Math.PI / 2);
    g.translate(u0, 0, 0);
    push(g, col, glow);
  }

  // Sloped roof or soffit slab spanning u0..u1, v0..v1 (must stay on one side of V_RIDGE)
  function roofSlopeSlab(u0, u1, v0, v1, yOffBot, yOffTop, col) {
    const y0b = roofY(v0) + yOffBot, y0t = roofY(v0) + yOffTop;
    const y1b = roofY(v1) + yOffBot, y1t = roofY(v1) + yOffTop;
    extrudeAlongU([[v0, y0b], [v1, y1b], [v1, y1t], [v0, y0t]], u0, u1, col);
  }

  // Layered horizontal California ledgestone courses on an exterior wall face
  function stoneCourses(axis, pos, dir, span0, span1, yBot, yTopFn, seed = 0) {
    const courseH = 0.19;
    const tones = [C.stoneLight, C.stoneWarm, C.stoneBase, C.stoneWarm, C.stoneLight];
    const emitBlock = (a, b, y0c, y1c, thick, col) => {
      if (b - a < 0.08) return;
      if (axis === 'u') {
        box(dir > 0 ? pos : pos - thick, dir > 0 ? pos + thick : pos, y0c, y1c, a, b, col);
      } else {
        box(a, b, y0c, y1c, dir > 0 ? pos : pos - thick, dir > 0 ? pos + thick : pos, col);
      }
    };
    let idx = seed;
    for (let y = yBot; ; y += courseH) {
      const topA = yTopFn(span0), topB = yTopFn(span1);
      if (y >= Math.max(topA, topB) - 0.06) break;
      if (y + courseH > topA || y + courseH > topB) {
        const nSub = 4;
        for (let k = 0; k < nSub; k++) {
          const a = span0 + (span1 - span0) * (k / nSub);
          const b = span0 + (span1 - span0) * ((k + 1) / nSub);
          const yt = Math.min(yTopFn(a), yTopFn(b)) - 0.06;
          if (yt <= y + 0.05) continue;
          const y1 = Math.min(y + courseH - 0.03, yt);
          const col = tones[(idx + k) % tones.length];
          const thick = 0.020 + ((idx + k) % 3) * 0.008;
          emitBlock(a + 0.01, b - 0.01, y, y1, thick, col);
        }
        idx++;
        continue;
      }
      const len = span1 - span0;
      const segs = len > 2.4 ? 2 : 1;
      const stagger = ((idx % 2) ? 0.40 : 0.60);
      for (let k = 0; k < segs; k++) {
        const t0 = k === 0 ? 0 : stagger;
        const t1 = k === segs - 1 ? 1 : stagger;
        const a = span0 + len * t0 + 0.012;
        const b = span0 + len * t1 - 0.012;
        const col = tones[(idx * 2 + k) % tones.length];
        const thick = 0.020 + ((idx + k) % 3) * 0.008;
        emitBlock(a, b, y, y + courseH - 0.03, thick, col);
      }
      idx++;
    }
  }

  // Proud vertical redwood board-and-batten ribs along a wall
  function battensU(uFace, dir, v0, v1, yBot, yTopFn, spacing = 0.56) {
    const n = Math.max(1, Math.floor((v1 - v0) / spacing));
    const t = 0.030, w = 0.044;
    const u0 = dir > 0 ? uFace : uFace - t;
    const u1 = dir > 0 ? uFace + t : uFace;
    for (let i = 0; i <= n; i++) {
      const v = v0 + (v1 - v0) * (i / n);
      const yTop = yTopFn(v) - 0.08;
      if (yTop - yBot < 0.15) continue;
      box(u0, u1, yBot, yTop, v - w / 2, v + w / 2, C.redwoodBatten);
    }
  }

  function battensV(vFace, dir, u0, u1, yBot, yTop, spacing = 0.48) {
    const n = Math.max(1, Math.floor((u1 - u0) / spacing));
    const t = 0.028, w = 0.042;
    const v0 = dir > 0 ? vFace : vFace - t;
    const v1 = dir > 0 ? vFace + t : vFace;
    for (let i = 0; i <= n; i++) {
      const u = u0 + (u1 - u0) * (i / n);
      box(u - w / 2, u + w / 2, yBot, yTop, v0, v1, C.redwoodBatten);
    }
  }

  // Full-height stacked ledgestone side pier projecting slightly proud of the side wall
  // (directly matching Calisphere 374822272abf153eb83179923f3a9451 & 906a99d90c0c04328b389b98251f1201)
  function sideStonePier(vWall, dir, u0, u1, projOut, seed = 0) {
    const vIn = dir > 0 ? vWall - 0.08 : vWall + 0.08;
    const vOut = dir > 0 ? vWall + projOut : vWall - projOut;
    const vA = Math.min(vIn, vOut), vB = Math.max(vIn, vOut);
    const yTop = roofY(vWall) - 0.04;
    box(u0, u1, -0.58, yTop, vA, vB, C.stoneBase);
    stoneCourses('v', vOut, dir, u0 + 0.01, u1 - 0.01, 0.08, () => yTop, seed);
    stoneCourses('u', u0, -1, vA + 0.02, vB - 0.02, 0.08, () => yTop, seed + 2);
    stoneCourses('u', u1, 1, vA + 0.02, vB - 0.02, 0.08, () => yTop, seed + 4);
  }

  // 3-pane vertical chapel side window bay over a low vertical-board redwood wainscot
  // (no horizontal transom bar — directly matching Calisphere SW & NE exterior photos + SMG interior)
  function sideWindowBay(vWall, dir, u0, u1, yTop) {
    const yWainTop = 0.78;
    // Low vertical-board redwood wainscot below sill
    battensV(vWall, dir, u0 + 0.14, u1 - 0.14, 0.12, yWainTop, 0.36);
    // Horizontal dark-timber sill & top eave header
    const vS0 = dir > 0 ? vWall - 0.02 : vWall - 0.16;
    const vS1 = dir > 0 ? vWall + 0.16 : vWall + 0.02;
    const vF0 = dir > 0 ? vWall - 0.02 : vWall - 0.14;
    const vF1 = dir > 0 ? vWall + 0.14 : vWall + 0.02;
    const vG0 = dir > 0 ? vWall + 0.015 : vWall - 0.055;
    const vG1 = dir > 0 ? vWall + 0.055 : vWall - 0.015;
    box(u0 - 0.02, u1 + 0.02, yWainTop - 0.04, yWainTop + 0.05, vS0, vS1, C.timberDark);
    box(u0 - 0.02, u1 + 0.02, yTop - 0.10, yTop + 0.04, vF0, vF1, C.timberDark);
    // Three unbroken full-height vertical glass panes
    box(u0 + 0.05, u1 - 0.05, yWainTop + 0.04, yTop - 0.08, vG0, vG1, C.glass, 0.85);
    // 4 vertical mullions (2 outer jambs tucked against stone piers + 2 inner slender mullions)
    for (let i = 0; i <= 3; i++) {
      const u = u0 + (u1 - u0) * (i / 3);
      const hw = (i === 0 || i === 3) ? 0.065 : 0.052;
      box(u - hw, u + hw, 0.12, yTop, vF0, vF1, C.timberDark);
    }
  }

  // Low-poly faceted evergreen foliage cluster matching campus tree styling (replaces boxy green bricks)
  function shrubMound(u, y, v, ru, ry, rv, col) {
    const g = new THREE.DodecahedronGeometry(1, 0);
    g.scale(ru, ry, rv);
    g.translate(u, y, v);
    push(g, col);
  }

  // ============================================================================
  // 1. FOUNDATION PLINTH (SUNK -0.60 m BELOW building.base) & GRADE-LEVEL APRONS
  // ============================================================================
  // Main hall plinth + NE wing plinth + SW covered portico plinth (aligned to actual wall/pier bounds
  // so no stray concrete shelf protrudes under SW Bay 4's lawn)
  box(U_NW - 0.04, U_SE + 0.04, -0.60, 0.12, V_NE - 0.03, V_SW + 0.03, C.concreteDark);
  box(U_NE_W0, U_NE_W1, -0.60, 0.115, V_NE_W, V_NE + 0.04, C.concrete);
  box(3.50, U_SW_W1 + 0.04, -0.60, 0.115, V_SW - 0.04, V_SW_W + 0.04, C.concrete);

  // Flat grade-level concrete entrance porch floor & plaza apron on SW-SE portico
  // (Calisphere 374822272abf153eb83179923f3a9451: flush accessible plaza with no stairs)
  box(3.50, U_SW_W1 + 0.06, -0.45, 0.115, V_SW_W - 0.02, V_SW_W + 1.10, C.concrete);

  // Compact pale concrete threshold slab right in front of the NE back doorway
  // (Calisphere 906a99d90c0c04328b389b98251f1201)
  box(-9.20, -6.30, -0.45, 0.11, V_NE_W - 0.68, V_NE_W + 0.04, C.concrete);

  // ============================================================================
  // 2. MAIN 1-STORY REDWOOD SANCTUARY MASS (GABLE CROSS-SECTION ALONG u)
  // ============================================================================
  const mainSection = [
    [V_NE, 0.14],
    [V_SW, 0.14],
    [V_SW, roofY(V_SW) - 0.04],
    [V_RIDGE, H_RIDGE - 0.04],
    [V_NE, roofY(V_NE) - 0.04],
  ];
  extrudeAlongU(mainSection, U_NW, U_SE - 0.45, C.redwood);

  // SE gable end solid NE half (v = V_NE .. -1.25, backing the interior pipe organ) reaches U_SE;
  // SE sanctuary glass bay (v = -1.25 .. +5.45) stays cleanly recessed at U_SE - 0.45.
  const seSolidSection = [
    [V_NE, 0.14],
    [-1.25, 0.14],
    [-1.25, roofY(-1.25) - 0.04],
    [V_NE, roofY(V_NE) - 0.04],
  ];
  extrudeAlongU(seSolidSection, U_SE - 0.45, U_SE, C.redwood);

  // ============================================================================
  // 3. SW MAIN ENTRANCE ELEVATION (Calisphere 374822272abf153eb83179923f3a9451)
  //    Full-height stacked ledgestone piers + 4 bays of 3-pane vertical windows +
  //    open covered SE-SW entry portico with dark 3-panel double wood doors
  // ============================================================================
  const ySwWall = roofY(V_SW) - 0.06;
  const swPierNW0 = 3.50, swPierNW1 = 4.70;
  const swPierSE0 = 9.95, swPierSE1 = U_SW_W1 + 0.04;

  // Main SW stacked-stone piers (from ground to eaves)
  sideStonePier(V_SW, 1, U_NW - 0.02, -10.50, 0.18, 1);
  sideStonePier(V_SW, 1, -7.65, -6.80, 0.18, 3);
  sideStonePier(V_SW, 1, -3.95, -3.10, 0.18, 5);
  sideStonePier(V_SW, 1, -0.25, 0.60, 0.18, 2);

  // 4 rhythmic 3-pane vertical window bays between the SW stone piers
  // (Bay 4's SE pane tucks cleanly under the catslide roof step-out, matching cal_chapel.jpg)
  sideWindowBay(V_SW, 1, -10.50, -7.65, ySwWall);
  sideWindowBay(V_SW, 1, -6.80, -3.95, ySwWall);
  sideWindowBay(V_SW, 1, -3.10, -0.25, ySwWall);
  sideWindowBay(V_SW, 1, 0.60, swPierNW0, ySwWall);

  // SW-SE Covered Entrance Portico piers projecting to V_SW_W = +7.45
  const swPorticoSection = [
    [V_SW - 0.10, -0.58],
    [V_SW_W + 0.02, -0.58],
    [V_SW_W + 0.02, roofY(V_SW_W) - 0.04],
    [V_SW - 0.10, roofY(V_SW) - 0.04],
  ];
  extrudeAlongU(swPorticoSection, swPierNW0, swPierNW1, C.stoneBase);
  stoneCourses('u', swPierNW0, -1, V_SW + 0.02, V_SW_W, 0.08, roofY, 6);
  stoneCourses('u', swPierNW1, 1, V_SW + 0.02, V_SW_W, 0.08, roofY, 3);
  stoneCourses('v', V_SW_W + 0.02, 1, swPierNW0 + 0.01, swPierNW1 - 0.01, 0.08, () => roofY(V_SW_W), 1);

  // SE-SW Corner Stone Mass (spans v = +5.45 .. +7.45 across the SE gable return, matching IMG_6920)
  const swCornerSection = [
    [5.45, -0.58],
    [V_SW_W + 0.02, -0.58],
    [V_SW_W + 0.02, roofY(V_SW_W) - 0.04],
    [5.45, roofY(5.45) - 0.04],
  ];
  extrudeAlongU(swCornerSection, swPierSE0, swPierSE1, C.stoneBase);
  stoneCourses('u', swPierSE1, 1, 5.47, V_SW_W, 0.08, roofY, 2);
  stoneCourses('u', swPierSE0, -1, V_SW + 0.02, V_SW_W, 0.08, roofY, 5);
  stoneCourses('v', V_SW_W + 0.02, 1, swPierSE0 + 0.01, swPierSE1 - 0.01, 0.08, () => roofY(V_SW_W), 4);

  // Recessed SW-SE Covered Porch Entry Wall (at v = V_SW, between swPierNW1 and swPierSE0)
  // Dark vertical redwood siding flanking centered 3-panel double wood doors (cal_chapel.jpg)
  const swD0 = 6.18, swD1 = 8.48, swDMid = (swD0 + swD1) / 2, swDH = 2.26;
  battensV(V_SW, 1, swPierNW1 + 0.10, swD0 - 0.14, 0.12, ySwWall - 0.04, 0.38);
  battensV(V_SW, 1, swD1 + 0.14, swPierSE0 - 0.10, 0.12, ySwWall - 0.04, 0.38);
  battensV(V_SW, 1, swD0 - 0.08, swD1 + 0.08, swDH + 0.10, ySwWall - 0.04, 0.38);
  // Heavy dark timber portal frame
  box(swD0 - 0.11, swD0 + 0.05, 0.11, swDH + 0.09, V_SW - 0.02, V_SW + 0.16, C.timberDark);
  box(swD1 - 0.05, swD1 + 0.11, 0.11, swDH + 0.09, V_SW - 0.02, V_SW + 0.16, C.timberDark);
  box(swD0 - 0.11, swD1 + 0.11, swDH - 0.06, swDH + 0.09, V_SW - 0.02, V_SW + 0.16, C.timberDark);
  // Double wood door leaves + center meeting stile
  box(swD0 + 0.05, swD1 - 0.05, 0.12, swDH - 0.06, V_SW + 0.005, V_SW + 0.065, C.doorWood);
  box(swDMid - 0.032, swDMid + 0.032, 0.12, swDH - 0.06, V_SW + 0.04, V_SW + 0.09, C.timberDark);
  // 3 stacked square recessed panels on each door leaf (seen directly in cal_chapel.jpg!)
  for (const [l0, l1] of [[swD0 + 0.24, swDMid - 0.20], [swDMid + 0.20, swD1 - 0.24]]) {
    for (const [py0, py1] of [[0.34, 0.78], [0.94, 1.38], [1.54, 1.98]]) {
      box(l0, l1, py0, py1, V_SW + 0.055, V_SW + 0.082, C.doorPanel);
    }
  }
  // Subtle bronze door pulls near center stile
  box(swDMid - 0.13, swDMid - 0.09, 0.94, 1.18, V_SW + 0.07, V_SW + 0.12, C.doorHardware);
  box(swDMid + 0.09, swDMid + 0.13, 0.94, 1.18, V_SW + 0.07, V_SW + 0.12, C.doorHardware);

  // ============================================================================
  // 4. NE BACK LAWN ELEVATION (Calisphere 906a99d90c0c04328b389b98251f1201)
  //    Full-height stacked ledgestone piers + 4 bays of 3-pane vertical windows +
  //    NW-NE catslide wing with stone piers & recessed dark wood side door
  // ============================================================================
  const yNeWall = roofY(V_NE) - 0.06;

  // Main NE stacked-stone piers (from ground to eaves)
  sideStonePier(V_NE, -1, 6.55, 7.40, 0.18, 2);
  sideStonePier(V_NE, -1, 2.70, 3.55, 0.18, 4);
  sideStonePier(V_NE, -1, -1.15, -0.30, 0.18, 1);

  // SE-NE Corner Stone Pier (narrow return on SE gable matching cal_back.jpg & overhead map)
  const ePierV0 = V_NE - 0.18, ePierV1 = V_NE + 0.62;
  const ePierSection = [
    [ePierV0, -0.58],
    [ePierV1, -0.58],
    [ePierV1, roofY(ePierV1) - 0.04],
    [ePierV0, roofY(ePierV0) - 0.04],
  ];
  extrudeAlongU(ePierSection, 10.40, U_SE + 0.03, C.stoneBase);
  stoneCourses('u', U_SE + 0.03, 1, ePierV0 + 0.02, ePierV1 - 0.02, 0.08, roofY, 3);
  stoneCourses('v', ePierV0, -1, 10.42, U_SE + 0.01, 0.08, () => roofY(ePierV0), 1);
  stoneCourses('u', 10.40, -1, ePierV0 + 0.02, V_NE - 0.01, 0.08, roofY, 5);

  // 4 rhythmic 3-pane vertical window bays along the NE lawn facade
  // (NW bay tucks cleanly under the catslide overhang of the NW-NE wing, matching cal_back.jpg)
  sideWindowBay(V_NE, -1, 7.40, 10.40, yNeWall);
  sideWindowBay(V_NE, -1, 3.55, 6.55, yNeWall);
  sideWindowBay(V_NE, -1, -0.30, 2.70, yNeWall);
  sideWindowBay(V_NE, -1, U_NE_W1, -1.15, yNeWall);

  // NW-NE Catslide Entry Wing (u = -11.30 .. -4.57, v = -7.47 .. -5.89)
  // Two stacked-stone piers framing a recessed dark-wood back doorway (cal_back.jpg)
  const nePierSE0 = -5.68, nePierSE1 = U_NE_W1;
  const nePierNW0 = U_NE_W0, nePierNW1 = -9.85;
  const neWingPierSection = [
    [V_NE_W - 0.02, -0.58],
    [V_NE + 0.06, -0.58],
    [V_NE + 0.06, roofY(V_NE) - 0.04],
    [V_NE_W - 0.02, roofY(V_NE_W) - 0.04],
  ];
  extrudeAlongU(neWingPierSection, nePierSE0, nePierSE1, C.stoneBase);
  stoneCourses('u', nePierSE1, 1, V_NE_W, V_NE - 0.02, 0.08, roofY, 5);
  stoneCourses('u', nePierSE0, -1, V_NE_W, -6.88, 0.08, roofY, 2);
  stoneCourses('v', V_NE_W - 0.02, -1, nePierSE0 + 0.01, nePierSE1 - 0.01, 0.08, () => roofY(V_NE_W), 3);

  extrudeAlongU(neWingPierSection, nePierNW0, nePierNW1, C.stoneBase);
  stoneCourses('u', nePierNW0, -1, V_NE_W, V_NE - 0.02, 0.08, roofY, 1);
  stoneCourses('u', nePierNW1, 1, V_NE_W, -6.88, 0.08, roofY, 4);
  stoneCourses('v', V_NE_W - 0.02, -1, nePierNW0 + 0.01, nePierNW1 - 0.01, 0.08, () => roofY(V_NE_W), 6);

  // Solid recessed enclosure behind NE catslide doorway (at v = -6.92, 0.55 m behind outer piers)
  const neRecessV = -6.92;
  const neRecessSection = [
    [neRecessV, -0.58],
    [V_NE + 0.06, -0.58],
    [V_NE + 0.06, roofY(V_NE) - 0.04],
    [neRecessV, roofY(neRecessV) - 0.04],
  ];
  extrudeAlongU(neRecessSection, nePierNW1 - 0.02, nePierSE0 + 0.02, C.redwood);
  const yNeRecTop = roofY(neRecessV) - 0.06;
  // Dark wood recessed side door (matching cal_back.jpg — dark wood surround, no bright cream trim)
  const neD0 = -8.70, neD1 = -6.85, neDH = 2.18;
  battensV(neRecessV, -1, nePierNW1 + 0.12, neD0 - 0.12, 0.12, yNeRecTop, 0.36);
  battensV(neRecessV, -1, neD1 + 0.12, nePierSE0 - 0.12, 0.12, yNeRecTop, 0.36);
  box(neD0 - 0.09, neD0 + 0.05, 0.11, neDH + 0.08, neRecessV - 0.14, neRecessV + 0.02, C.timberDark);
  box(neD1 - 0.05, neD1 + 0.09, 0.11, neDH + 0.08, neRecessV - 0.14, neRecessV + 0.02, C.timberDark);
  box(neD0 - 0.09, neD1 + 0.09, neDH - 0.05, neDH + 0.08, neRecessV - 0.14, neRecessV + 0.02, C.timberDark);
  box(neD0 + 0.05, neD1 - 0.05, 0.12, neDH - 0.05, neRecessV - 0.06, neRecessV - 0.005, C.doorWood);
  box(neD0 + 0.16, neD1 - 0.16, 0.24, neDH - 0.18, neRecessV - 0.075, neRecessV - 0.05, C.doorPanel);
  box(neD0 + 0.22, neD0 + 0.26, 0.96, 1.18, neRecessV - 0.11, neRecessV - 0.065, C.doorHardware);

  // ============================================================================
  // 5. NW GABLE FACADE (Calisphere 4536031804dea2198a8085d034213b47 & 4158671ca92ff034cfb2d3667a81e6b5)
  //    Redwood Board-and-Batten + 4-Bay Full-Height Peaked Stained-Glass Window + Low Stone Planter
  // ============================================================================
  const nwGV0 = -1.94, nwGV1 = 2.22; // 4.16 m wide, centered on V_RIDGE = 0.14
  const nwGBot = 0.66;

  // Proud vertical redwood battens flanking the peaked window on both sides
  battensU(U_NW, -1, V_NE + 0.16, nwGV0 - 0.18, 0.14, roofY, 0.50);
  battensU(U_NW, -1, nwGV1 + 0.18, V_SW - 0.16, 0.14, roofY, 0.50);

  // Full-height peaked 4-bay stained-glass window rising cleanly parallel to the gable roof
  const nwGlassPoly = [
    [nwGV0 + 0.05, nwGBot + 0.04],
    [nwGV1 - 0.05, nwGBot + 0.04],
    [nwGV1 - 0.05, roofY(nwGV1 - 0.05) - 0.24],
    [V_RIDGE, H_RIDGE - 0.24],
    [nwGV0 + 0.05, roofY(nwGV0 + 0.05) - 0.24],
  ];
  extrudeAlongU(nwGlassPoly, U_NW - 0.08, U_NW - 0.02, C.glassStained, 0.88);
  // Sloped timber gable head trim paralleling the roof pitch above the 4 peaked panes
  roofSlopeSlab(U_NW - 0.20, U_NW + 0.02, nwGV0 - 0.08, V_RIDGE, -0.28, -0.14, C.timberDark);
  roofSlopeSlab(U_NW - 0.20, U_NW + 0.02, V_RIDGE, nwGV1 + 0.08, -0.28, -0.14, C.timberDark);
  // Bottom timber sill
  box(U_NW - 0.22, U_NW + 0.02, nwGBot - 0.05, nwGBot + 0.06, nwGV0 - 0.08, nwGV1 + 0.08, C.timberDark);
  // 5 vertical timber mullions rising cleanly to the sloped roof header (no horizontal transom bar!)
  for (let i = 0; i <= 4; i++) {
    const v = nwGV0 + (nwGV1 - nwGV0) * (i / 4);
    const yTop = roofY(v) - 0.16;
    const hw = (i === 0 || i === 4) ? 0.090 : 0.068;
    box(U_NW - 0.20, U_NW + 0.02, nwGBot, yTop, v - hw, v + hw, C.timberDark);
  }

  // Low projecting stacked-ledgestone planter box directly beneath NW peaked window (cal_outside.jpg)
  const pU0 = U_NW - 0.72, pU1 = U_NW + 0.04;
  const pV0 = nwGV0 - 0.12, pV1 = nwGV1 + 0.12, pH = 0.58;
  box(pU0, pU1, -0.50, pH, pV0, pV1, C.stoneBase);
  stoneCourses('u', pU0, -1, pV0 + 0.02, pV1 - 0.02, 0.06, () => pH, 0);
  stoneCourses('v', pV0, -1, pU0 + 0.02, pU1 - 0.04, 0.06, () => pH, 2);
  stoneCourses('v', pV1, 1, pU0 + 0.02, pU1 - 0.04, 0.06, () => pH, 4);
  box(pU0 - 0.04, pU1 + 0.02, pH - 0.03, pH + 0.05, pV0 - 0.04, pV1 + 0.04, C.stoneCap);
  // Low organic dark-green evergreen foliage clusters nestled inside NW planter (cal_outside.jpg)
  for (const [sv, ru, ry, rv, col] of [
    [pV0 + 0.60, 0.30, 0.28, 0.48, C.shrub],
    [pV0 + 1.32, 0.28, 0.24, 0.44, C.shrubLight],
    [pV0 + 2.08, 0.30, 0.30, 0.50, C.shrub],
    [pV1 - 1.40, 0.28, 0.25, 0.46, C.shrubLight],
    [pV1 - 0.62, 0.31, 0.32, 0.50, C.shrub],
  ]) {
    shrubMound((pU0 + pU1) / 2 - 0.04, pH + ry * 0.65, sv, ru, ry, rv, col);
  }

  // ============================================================================
  // 6. SE GABLE FACADE (IMG_6919/6920/6928, SMG_8791/0616 & NAISSC overhead map)
  //    Full-height floor-to-roof sanctuary glass wall (no transom) + solid NE redwood wall +
  //    SW-SE stone corner pier + wood-edged mulched planter bed
  // ============================================================================
  const gV0 = -1.25, gV1 = 5.45;
  // Low flush pale concrete sill curb along the SE floor-to-roof glass sanctuary wall (IMG_6919/6928)
  box(U_SE - 0.46, U_SE + 0.04, -0.45, 0.17, gV0, gV1, C.concreteDark);
  box(U_SE - 0.44, U_SE + 0.08, 0.15, 0.22, gV0 - 0.04, gV1 + 0.04, C.concrete);

  // Opaque interior backing behind SE full-height gable glass
  const seGlassBack = [
    [gV0 + 0.05, 0.22],
    [gV1 - 0.05, 0.22],
    [gV1 - 0.05, roofY(gV1 - 0.05) - 0.15],
    [V_RIDGE, H_RIDGE - 0.15],
    [gV0 + 0.05, roofY(gV0 + 0.05) - 0.15],
  ];
  extrudeAlongU(seGlassBack, U_SE - 0.44, U_SE - 0.34, C.glassBack);

  // Full-height floor-to-roof sloped chapel glass curtain wall (continuous vertical panes, no transom)
  const seGlassSheet = [
    [gV0 + 0.04, 0.22],
    [gV1 - 0.04, 0.22],
    [gV1 - 0.04, roofY(gV1 - 0.04) - 0.13],
    [V_RIDGE, H_RIDGE - 0.13],
    [gV0 + 0.04, roofY(gV0 + 0.04) - 0.13],
  ];
  extrudeAlongU(seGlassSheet, U_SE - 0.34, U_SE - 0.26, C.glassSanctuary, 0.90);

  // Bold deep vertical taupe-brown wood posts & subtle glass seam dividers (IMG_6919 & IMG_6928)
  const nSeBays = 5;
  for (let i = 0; i <= nSeBays; i++) {
    const v = gV0 + (gV1 - gV0) * (i / nSeBays);
    const yTop = roofY(v) - 0.05;
    const halfW = (i === 0 || i === nSeBays) ? 0.095 : 0.072;
    box(U_SE - 0.36, U_SE - 0.08, 0.20, yTop, v - halfW, v + halfW, C.timberMid);
    if (i < nSeBays) {
      const vMidBay = v + (gV1 - gV0) / (nSeBays * 2);
      const yMidTop = roofY(vMidBay) - 0.11;
      box(U_SE - 0.29, U_SE - 0.22, 0.22, yMidTop, vMidBay - 0.016, vMidBay + 0.016, C.timberMid);
    }
  }
  box(U_SE - 0.35, U_SE - 0.10, 0.20, 0.28, gV0, gV1, C.timberDark);

  // Continuous vertical redwood board-and-batten across NE half of SE gable (backs pipe organ)
  battensU(U_SE, 1, ePierV1 + 0.14, gV0 - 0.12, 0.14, roofY, 0.50);

  // Low wood-edged mulched planting bed along the SE glass & SW stone pier (IMG_6919/6920/6928)
  const bedU0 = U_SE + 0.04, bedU1 = U_SE + 1.28, bedV0 = -0.85, bedV1 = 6.55;
  box(bedU0, bedU1, -0.45, 0.05, bedV0, bedV1, C.mulch);
  box(bedU1 - 0.05, bedU1 + 0.02, -0.35, 0.09, bedV0 - 0.03, bedV1 + 0.03, C.edging);
  box(bedU0, bedU1 + 0.02, -0.35, 0.09, bedV0 - 0.04, bedV0 + 0.02, C.edging);
  box(bedU0, bedU1 + 0.02, -0.35, 0.09, bedV1 - 0.02, bedV1 + 0.04, C.edging);
  // Faceted evergreen shrub clusters matching the foliage beside the SW stone pier & SE glass
  shrubMound(U_SE + 0.62, 0.44, 5.72, 0.46, 0.48, 0.62, C.shrub);
  shrubMound(U_SE + 0.68, 0.64, 5.18, 0.42, 0.56, 0.54, C.shrubLight);
  shrubMound(U_SE + 0.56, 0.32, 1.55, 0.42, 0.34, 0.60, C.shrub);
  shrubMound(U_SE + 0.64, 0.42, 1.12, 0.36, 0.38, 0.48, C.shrubLight);

  // ============================================================================
  // 7. LOW-PITCHED WIDE-OVERHANG MISSION CLAY TILE GABLE ROOF & TIMBERWORK
  //    Calibrated to USGS 3DEP 2020 LiDAR + Calisphere barrel-tile roof photos
  // ============================================================================
  const U_ROOF0 = U_NW - 0.85; // -12.20 (NW gable rake overhang)
  const U_ROOF1 = U_SE + 0.90; // +12.25 (SE gable rake overhang)
  const V_EAVE_NE_MAIN = V_NE - 0.85;     // -6.74
  const V_EAVE_NE_WING = V_NE_W - 0.82;   // -8.29 (catslide over NE wing)
  const V_EAVE_SW_MAIN = V_SW + 0.85;     // +7.18
  const V_EAVE_SW_BAY  = V_SW_W + 0.80;   // +8.25 (catslide over SW covered portico)
  const U_NE_CAT_END = U_NE_W1 + 0.68;    // -3.89 (matches cal_back.jpg catslide overhang)
  const U_SW_CAT_START = U_SW_W0 - 0.68;  // +0.89 (matches cal_chapel.jpg catslide overhang)

  // Continuous gable roof soffit & base tile pan
  roofSlopeSlab(U_ROOF0, U_ROOF1, V_EAVE_NE_MAIN, V_RIDGE, -0.14, 0.00, C.roofSoffit);
  roofSlopeSlab(U_ROOF0, U_ROOF1, V_EAVE_NE_MAIN, V_RIDGE, 0.00, 0.09, C.roofPan);
  roofSlopeSlab(U_ROOF0, U_NE_CAT_END, V_EAVE_NE_WING, V_EAVE_NE_MAIN, -0.14, 0.00, C.roofSoffit);
  roofSlopeSlab(U_ROOF0, U_NE_CAT_END, V_EAVE_NE_WING, V_EAVE_NE_MAIN, 0.00, 0.09, C.roofPan);

  roofSlopeSlab(U_ROOF0, U_ROOF1, V_RIDGE, V_EAVE_SW_MAIN, -0.14, 0.00, C.roofSoffit);
  roofSlopeSlab(U_ROOF0, U_ROOF1, V_RIDGE, V_EAVE_SW_MAIN, 0.00, 0.09, C.roofPan);
  roofSlopeSlab(U_SW_CAT_START, U_ROOF1, V_EAVE_SW_MAIN, V_EAVE_SW_BAY, -0.14, 0.00, C.roofSoffit);
  roofSlopeSlab(U_SW_CAT_START, U_ROOF1, V_EAVE_SW_MAIN, V_EAVE_SW_BAY, 0.00, 0.09, C.roofPan);

  // Down-slope Spanish barrel mission clay tile ribs (ridge -> eave, scalloped eave drip edge)
  const tileTones = [C.roofTileA, C.roofTileB, C.roofTileC, C.roofTileB];
  const tileStep = 0.56;
  const tileHalfW = 0.115;
  let ti = 0;
  for (let u = U_ROOF0 + 0.28; u <= U_ROOF1 - 0.24; u += tileStep, ti++) {
    const col = tileTones[ti % tileTones.length];
    const vNeEnd = u <= U_NE_CAT_END - 0.10 ? V_EAVE_NE_WING - 0.06 : V_EAVE_NE_MAIN - 0.06;
    const vSwEnd = u >= U_SW_CAT_START + 0.10 ? V_EAVE_SW_BAY + 0.06 : V_EAVE_SW_MAIN + 0.06;
    roofSlopeSlab(u - tileHalfW, u + tileHalfW, vNeEnd, V_RIDGE, 0.07, 0.145, col);
    roofSlopeSlab(u - tileHalfW, u + tileHalfW, V_RIDGE, vSwEnd, 0.07, 0.145, col);
  }

  // Bold dark timber ridge beam protruding past both gables + mission-tile ridge cap
  box(U_ROOF0 - 0.22, U_ROOF1 + 0.22, H_RIDGE - 0.30, H_RIDGE - 0.05, V_RIDGE - 0.10, V_RIDGE + 0.10, C.timberDark);
  box(U_ROOF0 - 0.06, U_ROOF1 + 0.06, H_RIDGE + 0.05, H_RIDGE + 0.20, V_RIDGE - 0.17, V_RIDGE + 0.17, C.roofRidge);

  // Thick dark taupe-brown timber gable bargeboards (rake fascia boards) on NW and SE gable ends
  roofSlopeSlab(U_ROOF0 - 0.05, U_ROOF0 + 0.10, V_EAVE_NE_WING, V_RIDGE, -0.25, 0.13, C.timberDark);
  roofSlopeSlab(U_ROOF0 - 0.05, U_ROOF0 + 0.10, V_RIDGE, V_EAVE_SW_MAIN, -0.25, 0.13, C.timberDark);
  roofSlopeSlab(U_ROOF1 - 0.10, U_ROOF1 + 0.05, V_EAVE_NE_MAIN, V_RIDGE, -0.25, 0.13, C.timberDark);
  roofSlopeSlab(U_ROOF1 - 0.10, U_ROOF1 + 0.05, V_RIDGE, V_EAVE_SW_BAY, -0.25, 0.13, C.timberDark);

  // Exposed protruding dark timber purlin lookout beams under SE gable rake ONLY
  // (seen directly in IMG_6919.jpg; NW gable has clean rake with center ridge beam only per cal_outside.jpg)
  for (const pv of [-4.45, -2.25, 2.55, 4.75, 6.95]) {
    const py = roofY(pv);
    box(U_SE - 0.08, U_ROOF1 + 0.16, py - 0.30, py - 0.10, pv - 0.08, pv + 0.08, C.timberDark);
  }

  // Eave fascia boards along NE & SW eaves
  box(U_ROOF0, U_NE_CAT_END, roofY(V_EAVE_NE_WING) - 0.19, roofY(V_EAVE_NE_WING) + 0.06, V_EAVE_NE_WING - 0.04, V_EAVE_NE_WING + 0.06, C.timberDark);
  box(U_NE_CAT_END - 0.04, U_ROOF1, roofY(V_EAVE_NE_MAIN) - 0.19, roofY(V_EAVE_NE_MAIN) + 0.06, V_EAVE_NE_MAIN - 0.04, V_EAVE_NE_MAIN + 0.06, C.timberDark);
  box(U_ROOF0, U_SW_CAT_START + 0.04, roofY(V_EAVE_SW_MAIN) - 0.19, roofY(V_EAVE_SW_MAIN) + 0.06, V_EAVE_SW_MAIN - 0.06, V_EAVE_SW_MAIN + 0.04, C.timberDark);
  box(U_SW_CAT_START, U_ROOF1, roofY(V_EAVE_SW_BAY) - 0.19, roofY(V_EAVE_SW_BAY) + 0.06, V_EAVE_SW_BAY - 0.06, V_EAVE_SW_BAY + 0.04, C.timberDark);

  // Exposed dark timber rafter tails under NE and SW overhanging eaves (cal_chapel & cal_back)
  for (let u = U_NW + 0.35; u <= U_SE - 0.30; u += 1.15) {
    const vNeWall = u <= U_NE_W1 + 0.25 ? V_NE_W : V_NE;
    const vNeTip  = u <= U_NE_CAT_END - 0.08 ? V_EAVE_NE_WING - 0.02 : V_EAVE_NE_MAIN - 0.02;
    roofSlopeSlab(u - 0.045, u + 0.045, vNeTip, vNeWall + 0.06, -0.24, -0.10, C.timberDark);

    const vSwWall = V_SW;
    const vSwTip  = u >= U_SW_CAT_START + 0.08 ? V_EAVE_SW_BAY + 0.02 : V_EAVE_SW_MAIN + 0.02;
    roofSlopeSlab(u - 0.045, u + 0.045, vSwWall - 0.06, vSwTip, -0.24, -0.10, C.timberDark);
  }

  // ============================================================================
  // 8. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL, NON-INDEXED, NO UVS)
  // ============================================================================
  const cleaned = parts.map(g => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    return ng;
  });
  const geo = mergeGeometries(cleaned, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;
  return mesh;
}

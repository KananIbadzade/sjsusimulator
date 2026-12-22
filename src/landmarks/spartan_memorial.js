// landmarks/spartan_memorial.js: Spartan Memorial Chapel / NAISSC (SPM, OSM w25780815, built 1952).
//
// Verified and updated for Wave 7 against:
// - USGS 3DEP 2020 LiDAR (51 Class 6 roof returns over w25780815): symmetric gable roof peaking at
//   4.90 m above building.base (slope ~0.315 / 17.5 deg, main eaves ~3.00 m, NE catslide ~2.53 m).
// - Local overhead campus map illustration (data-images/main-campus/SPM/spartan-memorial.jpg and
//   NAISSC/native-american-indigenous-student-success-center.jpg): warm russet/terracotta-cedar
//   tiled roof, SE full-height gable glazing + solid dark wood NE half, open covered SW-SE entry
//   portico framed by two corner stone piers where the accessible route enters, NE catslide wing.
// - SJSU Newsroom daylight ground-level exterior photos (blogs.sjsu.edu/newsroom/files/2026/11/
//   IMG_6919.jpg, IMG_6920.jpg, IMG_6928.jpg): SE gable SW stacked grey-tan ledgestone corner pier,
//   continuous floor-to-roof dark glass sanctuary wall with slender vertical taupe-brown wood
//   mullions (no mid-height horizontal transom bar), low pale concrete base curb, thick dark
//   taupe-brown bargeboard/soffit, bold protruding timber purlins, and russet curved tile edge.
// - SJSU Newsroom interior photo (blogs.sjsu.edu/newsroom/files/2026/11/IMG_4677.jpg): pipe organ
//   occupying the solid NE half of the SE gable wall (confirming no SE doors there) and tall
//   continuous SW side sanctuary windows.
// - Inferred (no direct ground photo loaded; preserved from prior model, scaled to LiDAR eaves):
//   NW gable 4-bay window & stone planter, NE stacked-stone wing side door & punched windows,
//   and NE sanctuary side window bays.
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
  // With mesh.rotation.y = rotY:
  //   world_x = ox + u * cos(rotY) + v * sin(rotY)
  //   world_z = oz - u * sin(rotY) + v * cos(rotY)
  // Setting rotY = -uRad aligns local +u along (cos uRad, sin uRad) = SE, and local +v along SW.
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
  const ringUV = rawUV.map(([u, v]) => [u - uMid, v - vMid]);

  // Exact aligned footprint bounds (verified against w25780815 in data/sjsu.json):
  //   Main hall: u = -11.35..+11.35 (22.70 m NW->SE), v = -5.89..+6.33 (12.22 m NE->SW)
  //   NE stone entry wing: u = -11.30..-4.57, v = -7.47..-5.89
  //   SW projecting covered entry portico: u = +1.57..+11.30, v = +6.33..+7.45
  const U_NW = -11.35, U_SE = 11.35;
  const V_NE = -5.89, V_SW = 6.33;
  const V_RIDGE = 0.14; // aligned to 2020 LiDAR ridge fit (RMSE 0.043 m across 51 Class 6 points)
  const U_NE_W0 = -11.30, U_NE_W1 = -4.57, V_NE_W = -7.47;
  const U_SW_W0 = 1.57, U_SW_W1 = 11.30, V_SW_W = 7.45;

  // Low-pitched California Mid-Century Craftsman gable roof profile calibrated to USGS 3DEP 2020 LiDAR:
  //   roof top = roofY(v) + 0.11 -> 4.90 m at ridge, ~3.00 m at main eaves, ~2.54 m over NE wing
  const H_RIDGE = 4.79;
  const ROOF_SLOPE = 0.315; // ~17.5 deg (matches LiDAR 17.53 deg fit)
  const roofY = v => H_RIDGE - Math.abs(v - V_RIDGE) * ROOF_SLOPE;

  // Palette calibrated from SJSU Newsroom daylight exterior photos (IMG_6919/6920/6928) & overhead map
  const C = {
    redwood: '#53392a',       // warm weathered California redwood vertical siding
    redwoodBatten: '#442e22', // proud vertical board-and-batten ribs
    timberDark: '#4a3d34',    // weathered dark taupe-brown fascia, bargeboards, purlins & frames
    timberMid: '#5d4e42',     // vertical glass mullions & secondary timber trim
    stoneBase: '#9b8f7e',     // muted weathered grey-tan California ledgestone masonry
    stoneLight: '#afa493',    // pale weathered buff-grey ledgestone accent courses
    stoneWarm: '#8a7e6e',     // deeper warm-taupe horizontal stone courses
    stoneJoint: '#6e6457',    // mortar shadow reveals & plinth base shadow
    stoneCap: '#b9afa0',      // dressed stone coping cap on planters & sills
    roof: '#8c5a46',          // warm weathered russet/terracotta-cedar tiled roof (overhead & IMG_6919)
    roofRidge: '#754938',     // tile course lines & ridge cap
    roofSoffit: '#493c33',    // dark weathered timber roof soffit underside (IMG_6919/6920)
    glass: '#2f4550',         // deep reflective chapel vision glass (glows warm at night)
    glassSanctuary: '#364f5b',// full-height SE sanctuary gable glass
    glassBack: '#1d282f',     // opaque interior shadow backing behind glazing
    doorCream: '#ded6c7',     // light painted door trim on NE stone wing entry
    doorWood: '#634632',      // warm wood entry doors
    concrete: '#cbc4b7',      // concrete foundation plinth, curb & walkway pads
    concreteDark: '#b6afa2',  // concrete step risers & sill curb shadow
    shrub: '#3d5c33',         // trimmed dark-green evergreen planter shrubs
    shrubLight: '#4e7040',    // sunlit upper foliage trim
    lantern: '#e6c989',       // warm entry sconce lantern lens
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));

  // Axis-aligned box in local (u, y, v) coordinates
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const w = u1 - u0, h = yB - yA, d = v1 - v0;
    if (w <= 0.004 || h <= 0.004 || d <= 0.004) return;
    push(new THREE.BoxGeometry(w, h, d).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  };

  // Vertical prism extruded from a 2D (u, v) polygon from yA to yB
  function prismUV(pts, yA, yB, col, glow = 0) {
    const shape = new THREE.Shape();
    pts.forEach(([u, v], i) => { if (i === 0) shape.moveTo(u, -v); else shape.lineTo(u, -v); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col, glow);
  }

  // Extrude a 2D (v, y) cross-section along u from u0 to u1.
  // Shape coords are (-v, y); rotateY(+PI/2) maps (-v, y, z) -> (z, y, +v), preserving right-handedness.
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
  // axis = 'u' (face at fixed u, spanning v0..v1) or 'v' (face at fixed v, spanning u0..u1)
  // cutouts = optional array of [sMin, sMax, yMin, yMax] openings to keep clear of stone relief
  function stoneCourses(axis, pos, dir, span0, span1, yBot, yTopFn, seed = 0, cutouts = []) {
    const courseH = 0.17;
    const tones = [C.stoneLight, C.stoneWarm, C.stoneBase, C.stoneWarm, C.stoneLight];
    const emitBlock = (a, b, y0c, y1c, thick, col) => {
      // Subtract any overlapping cutout spans horizontally
      let segs = [[a, b]];
      for (const [c0, c1, cy0, cy1] of cutouts) {
        if (y1c <= cy0 || y0c >= cy1) continue;
        const next = [];
        for (const [sA, sB] of segs) {
          if (sB <= c0 || sA >= c1) { next.push([sA, sB]); continue; }
          if (sA < c0) next.push([sA, c0]);
          if (sB > c1) next.push([c1, sB]);
        }
        segs = next;
      }
      for (const [sA, sB] of segs) {
        if (sB - sA < 0.08) continue;
        if (axis === 'u') {
          box(dir > 0 ? pos : pos - thick, dir > 0 ? pos + thick : pos, y0c, y1c, sA, sB, col);
        } else {
          box(sA, sB, y0c, y1c, dir > 0 ? pos : pos - thick, dir > 0 ? pos + thick : pos, col);
        }
      }
    };
    let idx = seed;
    for (let y = yBot; ; y += courseH) {
      const topA = yTopFn(span0), topB = yTopFn(span1);
      if (y >= Math.max(topA, topB) - 0.06) break;
      if (y + courseH > topA || y + courseH > topB) {
        const nSub = 6;
        for (let k = 0; k < nSub; k++) {
          const a = span0 + (span1 - span0) * (k / nSub);
          const b = span0 + (span1 - span0) * ((k + 1) / nSub);
          const yt = Math.min(yTopFn(a), yTopFn(b)) - 0.06;
          if (yt <= y + 0.05) continue;
          const y1 = Math.min(y + courseH - 0.03, yt);
          const col = tones[(idx + k) % tones.length];
          const thick = 0.022 + ((idx + k) % 3) * 0.008;
          emitBlock(a + 0.01, b - 0.01, y, y1, thick, col);
        }
        idx++;
        continue;
      }
      const len = span1 - span0;
      const segs = len > 4.0 ? 3 : len > 1.8 ? 2 : 1;
      const stagger = ((idx % 2) ? 0.38 : 0.62);
      for (let k = 0; k < segs; k++) {
        const t0 = k === 0 ? 0 : (segs === 2 ? stagger : (k === 1 ? stagger * 0.65 : 0.68 + (idx % 2) * 0.08));
        const t1 = k === segs - 1 ? 1 : (segs === 2 ? stagger : (k === 0 ? stagger * 0.65 : 0.68 + (idx % 2) * 0.08));
        const a = span0 + len * t0 + 0.015;
        const b = span0 + len * t1 - 0.015;
        const col = tones[(idx * 2 + k) % tones.length];
        const thick = 0.022 + ((idx + k) % 3) * 0.009;
        emitBlock(a, b, y, y + courseH - 0.03, thick, col);
      }
      idx++;
    }
  }

  // Proud vertical redwood board-and-batten ribs along a wall
  function battensU(uFace, dir, v0, v1, yBot, yTopFn, spacing = 0.62) {
    const n = Math.max(1, Math.floor((v1 - v0) / spacing));
    const t = 0.032, w = 0.048;
    const u0 = dir > 0 ? uFace : uFace - t;
    const u1 = dir > 0 ? uFace + t : uFace;
    for (let i = 0; i <= n; i++) {
      const v = v0 + (v1 - v0) * (i / n);
      const yTop = yTopFn(v) - 0.08;
      if (yTop - yBot < 0.15) continue;
      box(u0, u1, yBot, yTop, v - w / 2, v + w / 2, C.redwoodBatten);
    }
  }

  function battensV(vFace, dir, u0, u1, yBot, yTop, spacing = 0.62) {
    const n = Math.max(1, Math.floor((u1 - u0) / spacing));
    const t = 0.032, w = 0.048;
    const v0 = dir > 0 ? vFace : vFace - t;
    const v1 = dir > 0 ? vFace + t : vFace;
    for (let i = 0; i <= n; i++) {
      const u = u0 + (u1 - u0) * (i / n);
      box(u - w / 2, u + w / 2, yBot, yTop, v0, v1, C.redwoodBatten);
    }
  }

  // Multi-bay vertical timber chapel window mounted cleanly on a fixed-u wall face
  // Glass sits proud of the solid wall inside a deep projecting heavy-timber surround (no wall occlusion).
  function chapelWindowU(uFace, dir, v0, v1, yBot, yTop, nBays, opts = {}) {
    const {
      depth = 0.18,
      glassCol = C.glass,
      glow = 0.85,
      sillOut = 0.24,
    } = opts;
    const uBase = dir > 0 ? uFace : uFace - 0.02;
    const uG0 = dir > 0 ? uFace + 0.02 : uFace - 0.06;
    const uG1 = dir > 0 ? uFace + 0.06 : uFace - 0.02;
    const uF0 = dir > 0 ? uFace - 0.02 : uFace - depth;
    const uF1 = dir > 0 ? uFace + depth : uFace + 0.02;
    // Glowing glass sheet proud of solid wall
    box(uG0, uG1, yBot + 0.05, yTop - 0.06, v0 + 0.05, v1 - 0.05, glassCol, glow);
    // Deep heavy dark timber surround (header, sill, jambs, mullions) framing the recessed glass
    box(uF0, uF1, yTop - 0.12, yTop + 0.05, v0 - 0.06, v1 + 0.06, C.timberDark);
    const sMin = dir > 0 ? uBase : uFace - sillOut;
    const sMax = dir > 0 ? uFace + sillOut : uBase + 0.02;
    box(sMin, sMax, yBot - 0.06, yBot + 0.07, v0 - 0.08, v1 + 0.08, C.timberDark);
    for (let i = 0; i <= nBays; i++) {
      const v = v0 + (v1 - v0) * (i / nBays);
      const halfW = (i === 0 || i === nBays) ? 0.085 : 0.065;
      box(uF0, uF1, yBot, yTop, v - halfW, v + halfW, C.timberDark);
    }
    if (yTop - yBot > 1.8) {
      const yTr = yBot + (yTop - yBot) * 0.72;
      const t0 = dir > 0 ? uG0 : uFace - depth * 0.75;
      const t1 = dir > 0 ? uFace + depth * 0.75 : uG1;
      box(t0, t1, yTr - 0.038, yTr + 0.038, v0, v1, C.timberDark);
    }
  }

  // Multi-bay vertical timber chapel window mounted cleanly on a fixed-v side wall face
  function chapelWindowV(vFace, dir, u0, u1, yBot, yTop, nBays, opts = {}) {
    const {
      depth = 0.17,
      glassCol = C.glass,
      glow = 0.85,
      sillOut = 0.22,
    } = opts;
    const vBase = dir > 0 ? vFace : vFace - 0.02;
    const vG0 = dir > 0 ? vFace + 0.02 : vFace - 0.06;
    const vG1 = dir > 0 ? vFace + 0.06 : vFace - 0.02;
    const vF0 = dir > 0 ? vFace - 0.02 : vFace - depth;
    const vF1 = dir > 0 ? vFace + depth : vFace + 0.02;
    box(u0 + 0.05, u1 - 0.05, yBot + 0.05, yTop - 0.06, vG0, vG1, glassCol, glow);
    box(u0 - 0.06, u1 + 0.06, yTop - 0.12, yTop + 0.05, vF0, vF1, C.timberDark);
    const sMin = dir > 0 ? vBase : vFace - sillOut;
    const sMax = dir > 0 ? vFace + sillOut : vBase + 0.02;
    box(u0 - 0.08, u1 + 0.08, yBot - 0.06, yBot + 0.07, sMin, sMax, C.timberDark);
    for (let i = 0; i <= nBays; i++) {
      const u = u0 + (u1 - u0) * (i / nBays);
      const halfW = (i === 0 || i === nBays) ? 0.085 : 0.065;
      box(u - halfW, u + halfW, yBot, yTop, vF0, vF1, C.timberDark);
    }
    if (yTop - yBot > 1.7) {
      const yTr = yBot + (yTop - yBot) * 0.72;
      const t0 = dir > 0 ? vG0 : vFace - depth * 0.75;
      const t1 = dir > 0 ? vFace + depth * 0.75 : vG1;
      box(u0, u1, yTr - 0.038, yTr + 0.038, t0, t1, C.timberDark);
    }
  }

  // ============================================================================
  // 1. FOUNDATION PLINTH (EXACT 8-VERTEX FOOTPRINT, SUNK -0.60 m) & APRON PADS
  // ============================================================================
  prismUV(ringUV, -0.60, 0.12, C.concrete);
  // Subtle darker perimeter foundation curb shadow band
  box(U_NW - 0.05, U_SE + 0.05, -0.58, 0.13, V_NE - 0.04, V_SW + 0.04, C.concreteDark);

  // Concrete walkway apron pad leading into the NE stacked-stone entry door
  box(U_NE_W0 - 0.20, U_NE_W0 + 4.30, -0.45, 0.05, V_NE_W - 1.55, V_NE_W + 0.04, C.concrete);
  box(U_NE_W0 + 1.05, U_NE_W0 + 3.25, 0.05, 0.12, V_NE_W - 0.45, V_NE_W + 0.04, C.concreteDark);

  // Paved concrete entry porch apron extending cleanly flush with the SW-SE portico plinth
  box(U_SW_W0 - 0.20, U_SW_W1 + 0.10, -0.45, 0.115, V_SW_W - 0.04, V_SW_W + 0.65, C.concrete);

  // ============================================================================
  // 2. MAIN 1-STORY REDWOOD SANCTUARY MASS (GABLE CROSS-SECTION ALONG u)
  // ============================================================================
  // Main redwood hall extends from U_NW to U_SE, inset slightly at the SE glazed bay
  // so the floor-to-roof SE sanctuary glass wall sits cleanly recessed under the gable.
  const mainSection = [
    [V_NE, 0.14],
    [V_SW, 0.14],
    [V_SW, roofY(V_SW) - 0.04],
    [V_RIDGE, H_RIDGE - 0.04],
    [V_NE, roofY(V_NE) - 0.04],
  ];
  // Solid redwood sanctuary core from NW wall to just behind the SE sanctuary glass bay
  extrudeAlongU(mainSection, U_NW, U_SE - 0.45, C.redwood);

  // SE gable end wall (u = U_SE - 0.45 .. U_SE) split cleanly:
  //   NE solid redwood section (v = V_NE .. -0.60, backing the interior pipe organ) reaches U_SE;
  //   SW glass sanctuary section (v = -0.60 .. V_SW) stays recessed at U_SE - 0.45 for full-height glazing.
  const seSolidSection = [
    [V_NE, 0.14],
    [-0.60, 0.14],
    [-0.60, roofY(-0.60) - 0.04],
    [V_NE, roofY(V_NE) - 0.04],
  ];
  extrudeAlongU(seSolidSection, U_SE - 0.45, U_SE, C.redwood);

  // ============================================================================
  // 3. NW-NE STACKED GREY-TAN LEDGESTONE ENTRY WING
  //    u = -11.30..-4.57, v = -7.47..-5.89, roof catslide sweeps smoothly over it
  // ============================================================================
  const neWingSection = [
    [V_NE_W, -0.58],
    [V_NE + 0.06, -0.58],
    [V_NE + 0.06, roofY(V_NE) - 0.04],
    [V_NE_W, roofY(V_NE_W) - 0.04],
  ];
  extrudeAlongU(neWingSection, U_NE_W0, U_NE_W1, C.stoneBase);

  // Layered horizontal California ledgestone courses wrapping NW, NE, and SE-return of wing
  const uDoor0 = -10.10, uDoor1 = -8.50, yDoorTop = 2.12;
  stoneCourses('u', U_NE_W0, -1, V_NE_W + 0.02, V_NE - 0.02, 0.10, roofY, 1, [[-7.16, -6.16, 0.98, 2.22]]);
  stoneCourses('v', V_NE_W, -1, U_NE_W0 + 0.02, U_NE_W1 - 0.02, 0.10, () => roofY(V_NE_W), 3, [
    [uDoor0 - 0.10, uDoor1 + 0.10, 0.08, yDoorTop + 0.10],
    [-6.62, -5.42, 0.98, 2.12],
  ]);
  stoneCourses('u', U_NE_W1, 1, V_NE_W + 0.02, V_NE - 0.02, 0.10, roofY, 5);

  // Punched dark-timber vertical window in NW stone face
  chapelWindowU(U_NE_W0, -1, -7.08, -6.24, 1.04, 2.16, 1, { depth: 0.15, glow: 0.80, sillOut: 0.20 });

  // Side entry doorway on NE stone face inside a crisp cream-painted portal surround
  box(uDoor0 - 0.08, uDoor0 + 0.08, 0.12, yDoorTop + 0.08, V_NE_W - 0.17, V_NE_W + 0.02, C.doorCream);
  box(uDoor1 - 0.08, uDoor1 + 0.08, 0.12, yDoorTop + 0.08, V_NE_W - 0.17, V_NE_W + 0.02, C.doorCream);
  box(uDoor0 - 0.08, uDoor1 + 0.08, yDoorTop - 0.08, yDoorTop + 0.08, V_NE_W - 0.17, V_NE_W + 0.02, C.doorCream);
  // Warm wood entry door leaf + glowing upper glass lite
  box(uDoor0 + 0.08, uDoor1 - 0.08, 0.14, yDoorTop - 0.08, V_NE_W - 0.055, V_NE_W - 0.005, C.doorWood);
  box(uDoor0 + 0.28, uDoor1 - 0.28, 1.04, yDoorTop - 0.18, V_NE_W - 0.08, V_NE_W - 0.045, C.glass, 0.78);
  // Entry wall sconce lantern next to NE doorway
  box(uDoor1 + 0.24, uDoor1 + 0.42, 1.56, 1.84, V_NE_W - 0.16, V_NE_W - 0.02, C.timberDark);
  box(uDoor1 + 0.27, uDoor1 + 0.39, 1.60, 1.80, V_NE_W - 0.18, V_NE_W - 0.05, C.lantern, 0.95);

  // Secondary punched window in NE stone wing face (closer to SE end of stone wing)
  chapelWindowV(V_NE_W, -1, -6.55, -5.50, 1.04, 2.06, 1, { depth: 0.14, glow: 0.80, sillOut: 0.19 });

  // ============================================================================
  // 4. SE-SW COVERED ENTRY PORTICO (u = +1.57..+11.30, v = +6.33..+7.45)
  //    Open covered porch under catslide roof framed by two stacked-stone piers
  //    (matching spartan-memorial.jpg accessible entry route & IMG_6919/6920 SW stone pier)
  // ============================================================================
  const swStoneSection = [
    [V_SW - 0.10, -0.58],
    [V_SW_W + 0.02, -0.58],
    [V_SW_W + 0.02, roofY(V_SW_W) - 0.04],
    [V_SW - 0.10, roofY(V_SW) - 0.04],
  ];
  // SE-SW corner stone pier (seen directly in IMG_6919 & IMG_6920) and NW portico stone pier
  const swPierNW1 = U_SW_W0 + 1.18;
  const swPierSE0 = U_SW_W1 - 1.24;
  extrudeAlongU(swStoneSection, swPierSE0, U_SW_W1 + 0.02, C.stoneBase);
  extrudeAlongU(swStoneSection, U_SW_W0 - 0.02, swPierNW1, C.stoneBase);
  // Ledgestone courses on all exposed faces of both portico piers
  stoneCourses('u', U_SW_W1 + 0.02, 1, V_SW - 0.06, V_SW_W, 0.10, roofY, 2);
  stoneCourses('u', swPierSE0, -1, V_SW + 0.02, V_SW_W, 0.10, roofY, 5);
  stoneCourses('v', V_SW_W + 0.02, 1, swPierSE0, U_SW_W1, 0.10, () => roofY(V_SW_W), 4);
  stoneCourses('u', U_SW_W0 - 0.02, -1, V_SW - 0.06, V_SW_W, 0.10, roofY, 6);
  stoneCourses('u', swPierNW1, 1, V_SW + 0.02, V_SW_W, 0.10, roofY, 3);
  stoneCourses('v', V_SW_W + 0.02, 1, U_SW_W0, swPierNW1, 0.10, () => roofY(V_SW_W), 1);

  // Recessed main SW portico wall at v = V_SW between the two stone piers (u = swPierNW1 .. swPierSE0)
  const ySwPorticoTop = roofY(V_SW) - 0.06;
  // Recessed NAISSC / chapel double timber-and-glass entrance doors (where accessible route enters)
  const swD0 = U_SW_W0 + 1.75, swD1 = U_SW_W0 + 3.75, swDH = 2.38;
  const swDMid = (swD0 + swD1) / 2;
  box(swD0 - 0.10, swD0 + 0.08, 0.10, swDH + 0.08, V_SW - 0.02, V_SW + 0.18, C.timberDark);
  box(swD1 - 0.08, swD1 + 0.10, 0.10, swDH + 0.08, V_SW - 0.02, V_SW + 0.18, C.timberDark);
  box(swD0 - 0.10, swD1 + 0.10, swDH - 0.08, swDH + 0.08, V_SW - 0.02, V_SW + 0.18, C.timberDark);
  box(swD0 + 0.08, swD1 - 0.08, 0.14, 2.02, V_SW + 0.005, V_SW + 0.055, C.doorWood);
  box(swD0 + 0.20, swDMid - 0.10, 0.88, 1.90, V_SW + 0.04, V_SW + 0.08, C.glass, 0.80);
  box(swDMid + 0.10, swD1 - 0.20, 0.88, 1.90, V_SW + 0.04, V_SW + 0.08, C.glass, 0.80);
  box(swDMid - 0.045, swDMid + 0.045, 0.14, 2.04, V_SW + 0.03, V_SW + 0.12, C.timberDark);
  box(swD0 + 0.06, swD1 - 0.06, 2.00, 2.08, V_SW + 0.02, V_SW + 0.14, C.timberDark);
  box(swD0 + 0.08, swD1 - 0.08, 2.08, swDH - 0.08, V_SW + 0.03, V_SW + 0.075, C.glass, 0.82);
  // Warm sconce lantern beside SW portico doors
  box(swD0 - 0.36, swD0 - 0.18, 1.56, 1.84, V_SW + 0.02, V_SW + 0.15, C.timberDark);
  box(swD0 - 0.33, swD0 - 0.21, 1.60, 1.80, V_SW + 0.05, V_SW + 0.17, C.lantern, 0.95);

  // Tall 3-bay sanctuary glazing along recessed SW portico wall east of the doors (matching IMG_4677 interior)
  box(swD1 + 0.25, swPierSE0 - 0.02, 0.08, 0.62, V_SW - 0.06, V_SW + 0.08, C.stoneBase);
  box(swD1 + 0.22, swPierSE0, 0.60, 0.68, V_SW - 0.06, V_SW + 0.12, C.stoneCap);
  stoneCourses('v', V_SW + 0.08, 1, swD1 + 0.28, swPierSE0 - 0.06, 0.12, () => 0.60, 2);
  chapelWindowV(V_SW, 1, swD1 + 0.45, swPierSE0 - 0.28, 0.68, ySwPorticoTop - 0.20, 3, {
    depth: 0.16,
    glassCol: C.glassSanctuary,
    glow: 0.86,
  });
  battensV(V_SW, 1, swPierNW1 + 0.12, swD0 - 0.14, 0.14, ySwPorticoTop - 0.04, 0.56);
  battensV(V_SW, 1, swD0 - 0.06, swD1 + 0.06, swDH + 0.10, ySwPorticoTop - 0.04, 0.56);

  // ============================================================================
  // 5. NW GABLE FACADE (Redwood Board-and-Batten + 4-Bay Window + Stone Planter)
  // ============================================================================
  // Proud vertical redwood battens across NW gable wall left, right, and upper gable triangle
  battensU(U_NW, -1, V_NE + 0.18, -2.55, 0.16, roofY, 0.58);
  battensU(U_NW, -1, 2.75, V_SW - 0.18, 0.16, roofY, 0.58);
  battensU(U_NW, -1, -2.35, 2.55, 3.28, roofY, 0.58);

  // Centered 4-bay vertical chapel window in dark taupe-brown timber frame
  chapelWindowU(U_NW, -1, -2.35, 2.55, 0.86, 3.22, 4, {
    depth: 0.20,
    glassCol: C.glass,
    glow: 0.86,
    sillOut: 0.24,
  });

  // Projecting stacked ledgestone planter box directly beneath NW window bay
  const pU0 = U_NW - 0.82, pU1 = U_NW + 0.05;
  const pV0 = -2.58, pV1 = 2.78, pH = 0.82;
  box(pU0, pU1, -0.50, pH, pV0, pV1, C.stoneBase);
  stoneCourses('u', pU0, -1, pV0 + 0.02, pV1 - 0.02, 0.08, () => pH, 0);
  stoneCourses('v', pV0, -1, pU0 + 0.02, pU1 - 0.04, 0.08, () => pH, 2);
  stoneCourses('v', pV1, 1, pU0 + 0.02, pU1 - 0.04, 0.08, () => pH, 4);
  // Dressed stone coping ledge around top of planter box
  box(pU0 - 0.05, pU1 + 0.02, pH - 0.04, pH + 0.05, pV0 - 0.05, pV1 + 0.05, C.stoneCap);
  // Subtle trimmed dark-green evergreen shrubs tucked neatly inside the planter box
  box(pU0 + 0.14, pU1 - 0.18, pH + 0.02, pH + 0.34, pV0 + 0.22, pV0 + 1.25, C.shrub);
  box(pU0 + 0.20, pU1 - 0.24, pH + 0.32, pH + 0.44, pV0 + 0.30, pV0 + 1.15, C.shrubLight);
  box(pU0 + 0.14, pU1 - 0.18, pH + 0.02, pH + 0.32, pV1 - 1.25, pV1 - 0.22, C.shrub);
  box(pU0 + 0.20, pU1 - 0.24, pH + 0.30, pH + 0.42, pV1 - 1.15, pV1 - 0.30, C.shrubLight);

  // ============================================================================
  // 6. SE GABLE FACADE (IMG_6919/6920/6928 & spartan-memorial.jpg!)
  //    Full-height floor-to-roof sanctuary glass wall (no mid transom bar) + solid NE redwood wall
  // ============================================================================
  // Low flush pale concrete sill curb along the SE floor-to-roof glass sanctuary wall (IMG_6919/6928)
  const gV0 = -0.60, gV1 = V_SW - 0.08;
  box(U_SE - 0.46, U_SE + 0.04, -0.45, 0.18, gV0, gV1, C.concreteDark);
  box(U_SE - 0.44, U_SE + 0.08, 0.16, 0.23, gV0 - 0.04, gV1 + 0.04, C.concrete);

  // Opaque interior backing behind SE full-height gable glass
  const seGlassBack = [
    [gV0 + 0.05, 0.23],
    [gV1 - 0.05, 0.23],
    [gV1 - 0.05, roofY(gV1 - 0.05) - 0.15],
    [V_RIDGE, H_RIDGE - 0.15],
    [gV0 + 0.05, roofY(gV0 + 0.05) - 0.15],
  ];
  extrudeAlongU(seGlassBack, U_SE - 0.44, U_SE - 0.34, C.glassBack);

  // Full-height floor-to-roof sloped chapel glass curtain wall (continuous vertical panes, no mid transom!)
  const seGlassSheet = [
    [gV0 + 0.04, 0.23],
    [gV1 - 0.04, 0.23],
    [gV1 - 0.04, roofY(gV1 - 0.04) - 0.13],
    [V_RIDGE, H_RIDGE - 0.13],
    [gV0 + 0.04, roofY(gV0 + 0.04) - 0.13],
  ];
  extrudeAlongU(seGlassSheet, U_SE - 0.34, U_SE - 0.26, C.glassSanctuary, 0.90);

  // Slender vertical taupe-brown wood posts & fine pane seam dividers (directly matching IMG_6919 & IMG_6928)
  const nSeBays = 5;
  for (let i = 0; i <= nSeBays; i++) {
    const v = gV0 + (gV1 - gV0) * (i / nSeBays);
    const yTop = roofY(v) - 0.05;
    const halfW = (i === 0 || i === nSeBays) ? 0.095 : 0.068;
    box(U_SE - 0.36, U_SE - 0.10, 0.20, yTop, v - halfW, v + halfW, C.timberMid);
    if (i < nSeBays) {
      const vMidBay = v + (gV1 - gV0) / (nSeBays * 2);
      const yMidTop = roofY(vMidBay) - 0.11;
      box(U_SE - 0.29, U_SE - 0.21, 0.22, yMidTop, vMidBay - 0.018, vMidBay + 0.018, C.timberMid);
    }
  }
  // Low horizontal timber sill rail only (no mid-height horizontal bar per IMG_6919/6928)
  box(U_SE - 0.35, U_SE - 0.12, 0.21, 0.29, gV0, gV1, C.timberDark);

  // Right (NE) half of SE gable (v = V_NE .. -0.60): solid redwood board-and-batten (backs pipe organ)
  // plus East stacked-stone corner pier (matching spartan-memorial.jpg)
  const ePierV0 = V_NE - 0.02, ePierV1 = V_NE + 1.05;
  const ePierSection = [
    [ePierV0, -0.58],
    [ePierV1, -0.58],
    [ePierV1, roofY(ePierV1) - 0.04],
    [ePierV0, roofY(ePierV0) - 0.04],
  ];
  extrudeAlongU(ePierSection, U_SE - 1.22, U_SE + 0.03, C.stoneBase);
  stoneCourses('u', U_SE + 0.03, 1, ePierV0 + 0.02, ePierV1 - 0.02, 0.10, roofY, 3);
  stoneCourses('v', ePierV0, -1, U_SE - 1.20, U_SE + 0.01, 0.10, () => roofY(ePierV0), 1);

  // Continuous vertical redwood board-and-batten across NE half of SE gable (no doors per spartan-memorial.jpg & IMG_4677)
  battensU(U_SE, 1, ePierV1 + 0.16, gV0 - 0.12, 0.16, roofY, 0.54);

  // ============================================================================
  // 7. NE & SW MAIN SIDE ELEVATIONS (Redwood Battens + Rhythmic Chapel Windows + Stone Plinth)
  // ============================================================================
  // NE main wall (v = V_NE, u = U_NE_W1..-4.57 .. U_SE - 1.22)
  const yNeWall = roofY(V_NE) - 0.06;
  // Low stacked-stone base plinth running cleanly between the NE stone wing and East corner pier
  box(U_NE_W1, U_SE - 1.20, -0.50, 0.72, V_NE - 0.06, V_NE + 0.10, C.stoneBase);
  box(U_NE_W1 - 0.02, U_SE - 1.18, 0.69, 0.78, V_NE - 0.10, V_NE + 0.08, C.stoneCap);
  stoneCourses('v', V_NE - 0.06, -1, U_NE_W1 + 0.06, U_SE - 1.24, 0.12, () => 0.70, 3);
  // Three rhythmic 2-bay recessed chapel side windows along the NE sanctuary wall
  const neWins = [[-3.30, -0.40], [1.10, 4.00], [5.50, 8.40]];
  for (const [wu0, wu1] of neWins) {
    chapelWindowV(V_NE, -1, wu0, wu1, 0.80, yNeWall - 0.20, 2, { depth: 0.17, glow: 0.85 });
  }
  // Vertical redwood battens between NE windows
  battensV(V_NE, -1, U_NE_W1 + 0.15, -3.45, 0.78, yNeWall - 0.05, 0.56);
  battensV(V_NE, -1, -0.25, 0.95, 0.78, yNeWall - 0.05, 0.56);
  battensV(V_NE, -1, 4.15, 5.35, 0.78, yNeWall - 0.05, 0.56);
  battensV(V_NE, -1, 8.55, U_SE - 1.34, 0.78, yNeWall - 0.05, 0.56);

  // SW main wall NW segment (v = V_SW, u = U_NW .. U_SW_W0)
  const ySwWall = roofY(V_SW) - 0.06;
  box(U_NW, U_SW_W0, -0.50, 0.72, V_SW - 0.10, V_SW + 0.06, C.stoneBase);
  box(U_NW - 0.02, U_SW_W0 + 0.02, 0.69, 0.78, V_SW - 0.08, V_SW + 0.10, C.stoneCap);
  stoneCourses('v', V_SW + 0.06, 1, U_NW + 0.06, U_SW_W0 - 0.06, 0.12, () => 0.70, 5);
  // Two rhythmic 2-bay recessed chapel side windows on the SW NW-segment
  const swWins = [[-9.40, -6.40], [-4.50, -1.50]];
  for (const [wu0, wu1] of swWins) {
    chapelWindowV(V_SW, 1, wu0, wu1, 0.80, ySwWall - 0.20, 2, { depth: 0.17, glow: 0.85 });
  }
  battensV(V_SW, 1, U_NW + 0.18, -9.55, 0.78, ySwWall - 0.05, 0.56);
  battensV(V_SW, 1, -6.25, -4.65, 0.78, ySwWall - 0.05, 0.56);
  battensV(V_SW, 1, -1.35, U_SW_W0 - 0.18, 0.78, ySwWall - 0.05, 0.56);

  // ============================================================================
  // 8. LOW-PITCHED WIDE-OVERHANG CALIFORNIA CRAFTSMAN GABLE ROOF & TIMBERWORK
  // ============================================================================
  const U_ROOF0 = U_NW - 0.90; // -12.25 (deep NW gable rake overhang)
  const U_ROOF1 = U_SE + 0.90; // +12.25 (deep SE gable rake overhang)
  const V_EAVE_NE_MAIN = V_NE - 0.85;     // -6.74
  const V_EAVE_NE_WING = V_NE_W - 0.82;   // -8.29 (catslide over NE stone wing)
  const V_EAVE_SW_MAIN = V_SW + 0.85;     // +7.18
  const V_EAVE_SW_BAY  = V_SW_W + 0.80;   // +8.25 (catslide over SW covered portico)

  // Main continuous gable roof slopes (dark timber soffit deck + warm russet/terracotta tiled roof top)
  // NE slope (v from V_EAVE_NE_MAIN to V_RIDGE, full length U_ROOF0..U_ROOF1)
  roofSlopeSlab(U_ROOF0, U_ROOF1, V_EAVE_NE_MAIN, V_RIDGE, -0.14, 0.00, C.roofSoffit);
  roofSlopeSlab(U_ROOF0, U_ROOF1, V_EAVE_NE_MAIN, V_RIDGE, 0.00, 0.11, C.roof);
  // NE catslide roof extension sweeping smoothly over the NW-NE stacked-stone wing
  roofSlopeSlab(U_ROOF0, U_NE_W1 + 0.68, V_EAVE_NE_WING, V_EAVE_NE_MAIN, -0.14, 0.00, C.roofSoffit);
  roofSlopeSlab(U_ROOF0, U_NE_W1 + 0.68, V_EAVE_NE_WING, V_EAVE_NE_MAIN, 0.00, 0.11, C.roof);

  // SW slope (v from V_RIDGE to V_EAVE_SW_MAIN, full length U_ROOF0..U_ROOF1)
  roofSlopeSlab(U_ROOF0, U_ROOF1, V_RIDGE, V_EAVE_SW_MAIN, -0.14, 0.00, C.roofSoffit);
  roofSlopeSlab(U_ROOF0, U_ROOF1, V_RIDGE, V_EAVE_SW_MAIN, 0.00, 0.11, C.roof);
  // SW catslide roof extension sweeping smoothly over the SE-SW covered portico
  roofSlopeSlab(U_SW_W0 - 0.68, U_ROOF1, V_EAVE_SW_MAIN, V_EAVE_SW_BAY, -0.14, 0.00, C.roofSoffit);
  roofSlopeSlab(U_SW_W0 - 0.68, U_ROOF1, V_EAVE_SW_MAIN, V_EAVE_SW_BAY, 0.00, 0.11, C.roof);

  // Subtle horizontal tile/shake course ridges on both slopes for sunlit roof texture
  for (let k = 1; k <= 6; k++) {
    const dv = k * 1.15;
    const vN = V_RIDGE - dv, vS = V_RIDGE + dv;
    if (vN > V_EAVE_NE_MAIN + 0.18) {
      roofSlopeSlab(U_ROOF0 + 0.04, U_ROOF1 - 0.04, vN - 0.07, vN, 0.10, 0.14, C.roofRidge);
    } else if (vN > V_EAVE_NE_WING + 0.18) {
      roofSlopeSlab(U_ROOF0 + 0.04, U_NE_W1 + 0.64, vN - 0.07, vN, 0.10, 0.14, C.roofRidge);
    }
    if (vS < V_EAVE_SW_MAIN - 0.18) {
      roofSlopeSlab(U_ROOF0 + 0.04, U_ROOF1 - 0.04, vS, vS + 0.07, 0.10, 0.14, C.roofRidge);
    } else if (vS < V_EAVE_SW_BAY - 0.18) {
      roofSlopeSlab(U_SW_W0 - 0.64, U_ROOF1 - 0.04, vS, vS + 0.07, 0.10, 0.14, C.roofRidge);
    }
  }

  // Bold dark timber ridge beam protruding past both gables + crisp roof ridge cap
  box(U_ROOF0 - 0.22, U_ROOF1 + 0.22, H_RIDGE - 0.30, H_RIDGE - 0.05, V_RIDGE - 0.10, V_RIDGE + 0.10, C.timberDark);
  box(U_ROOF0 - 0.06, U_ROOF1 + 0.06, H_RIDGE + 0.04, H_RIDGE + 0.18, V_RIDGE - 0.15, V_RIDGE + 0.15, C.roofRidge);

  // Thick dark taupe-brown timber gable bargeboards (rake fascia boards) on NW and SE gable ends
  // NW bargeboard (covers NE wing catslide to SW main eave)
  roofSlopeSlab(U_ROOF0 - 0.05, U_ROOF0 + 0.10, V_EAVE_NE_WING, V_RIDGE, -0.26, 0.12, C.timberDark);
  roofSlopeSlab(U_ROOF0 - 0.05, U_ROOF0 + 0.10, V_RIDGE, V_EAVE_SW_MAIN, -0.26, 0.12, C.timberDark);
  // SE bargeboard (covers NE main eave to SW portico catslide)
  roofSlopeSlab(U_ROOF1 - 0.10, U_ROOF1 + 0.05, V_EAVE_NE_MAIN, V_RIDGE, -0.26, 0.12, C.timberDark);
  roofSlopeSlab(U_ROOF1 - 0.10, U_ROOF1 + 0.05, V_RIDGE, V_EAVE_SW_BAY, -0.26, 0.12, C.timberDark);

  // Exposed protruding dark timber purlin lookout beams under both NW and SE gable rakes (IMG_6919!)
  const purlinVs = [-6.55, -4.45, -2.25, 2.55, 4.75, 6.95];
  for (const pv of purlinVs) {
    const py = roofY(pv);
    // NW rake purlins (skip outer SW portico purlin on NW end where main eave ends at +7.18)
    if (pv <= V_SW + 0.20) {
      box(U_ROOF0 - 0.14, U_NW + 0.08, py - 0.30, py - 0.10, pv - 0.08, pv + 0.08, C.timberDark);
    }
    // SE rake purlins (skip outer NE wing purlin on SE end where main eave ends at -6.74)
    if (pv >= V_NE - 0.20) {
      box(U_SE - 0.08, U_ROOF1 + 0.14, py - 0.30, py - 0.10, pv - 0.08, pv + 0.08, C.timberDark);
    }
  }

  // Eave fascia boards along NE & SW eaves
  box(U_ROOF0, U_NE_W1 + 0.68, roofY(V_EAVE_NE_WING) - 0.20, roofY(V_EAVE_NE_WING) + 0.09, V_EAVE_NE_WING - 0.04, V_EAVE_NE_WING + 0.06, C.timberDark);
  box(U_NE_W1 + 0.64, U_ROOF1, roofY(V_EAVE_NE_MAIN) - 0.20, roofY(V_EAVE_NE_MAIN) + 0.09, V_EAVE_NE_MAIN - 0.04, V_EAVE_NE_MAIN + 0.06, C.timberDark);
  box(U_ROOF0, U_SW_W0 - 0.64, roofY(V_EAVE_SW_MAIN) - 0.20, roofY(V_EAVE_SW_MAIN) + 0.09, V_EAVE_SW_MAIN - 0.06, V_EAVE_SW_MAIN + 0.04, C.timberDark);
  box(U_SW_W0 - 0.68, U_ROOF1, roofY(V_EAVE_SW_BAY) - 0.20, roofY(V_EAVE_SW_BAY) + 0.09, V_EAVE_SW_BAY - 0.06, V_EAVE_SW_BAY + 0.04, C.timberDark);

  // Exposed dark timber rafter tails under NE and SW overhanging eaves (spacing ~1.25 m)
  for (let u = U_NW + 0.35; u <= U_SE - 0.30; u += 1.25) {
    // NE eave rafter tails (step out over NE stone wing when u <= U_NE_W1 + 0.4)
    const vNeWall = u <= U_NE_W1 + 0.40 ? V_NE_W : V_NE;
    const vNeTip  = u <= U_NE_W1 + 0.40 ? V_EAVE_NE_WING - 0.02 : V_EAVE_NE_MAIN - 0.02;
    roofSlopeSlab(u - 0.045, u + 0.045, vNeTip, vNeWall + 0.06, -0.24, -0.10, C.timberDark);

    // SW eave rafter tails (span full portico soffit from V_SW out to V_EAVE_SW_BAY over the open porch!)
    const vSwWall = V_SW;
    const vSwTip  = u >= U_SW_W0 - 0.40 ? V_EAVE_SW_BAY + 0.02 : V_EAVE_SW_MAIN + 0.02;
    roofSlopeSlab(u - 0.045, u + 0.045, vSwWall - 0.06, vSwTip, -0.24, -0.10, C.timberDark);
  }

  // ============================================================================
  // 9. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL, NON-INDEXED, NO UVS)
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

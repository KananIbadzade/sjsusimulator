// landmarks/duncan_hall.js: Carl D. Duncan Hall of Science (DH) — SJSU (OSM w25774763, completed 1967).
// Modeled from real daylight & aerial photographs (Spartan Media Group, SJSU Events, Allana Buick & Bers,
// SJSU ISB groundbreaking photos, and Flickr aerial/exterior/roof views):
// - Aligned to the exact 12-vertex U/C-shaped OSM outer ring (twin 84 m parallel wings connected by an east central
//   spine, with a 46 m deep west-opening courtyard).
// - Crisp off-white / pale limestone-cream mid-century precast concrete 3D eggcrate brise-soleil facade grid
//   (~0.88 m deep) spanning 5 uniform upper lab stories above a deeply recessed ground-floor colonnade/loggia
//   raised on a concrete terrace plinth with dark metal railings and wide central entrance steps.
// - 11 structural bays along each 84 m outer facade (6 bays along each 46 m courtyard facade), each structural bay
//   subdivided by 2 thinner intermediate vertical concrete mullions into 3 tall recessed dark glass window openings
//   with dark aluminum transoms and center mullions.
// - Monolithic off-white concrete wing end walls with recessed central vertical stairwell window slots; east & west
//   spine walls with central vertical lobby window stacks and recessed ground-floor breezeway entries.
// - Rooftop parapet coping, tall perimeter rooftop safety guardrail, central concrete mechanical & meteorology
//   penthouse with weather masts, South Wing rooftop biology greenhouse & observatory dome, and North Wing lab
//   exhaust / HVAC units.
export default function duncanHall({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const y0 = building.base;

  // Exact 12-vertex OSM outer ring in local coordinates around (cx, cz):
  //   0->1 (84.1 m, SE): South Wing outer facade (San Salvador St / South Campus Shuttle)
  //   1->2 (23.5 m, SW): South Wing west end wall (facing West Garage)
  //   2->3 (46.2 m, NW): South Wing courtyard facade
  //   3->4 (25.6 m, SW): Central Spine west courtyard wall
  //   4->5 (46.2 m, SE): North Wing courtyard facade
  //   5->6 (24.9 m, SW): North Wing west end wall (facing West Garage)
  //   6->7 (84.3 m, NW): North Wing outer facade (facing ISB & campus lawn)
  //   7->8 (24.9 m, NE): North Wing east end wall (facing South Garage)
  //   8->9 ( 6.5 m, SE): North Wing east spine return
  //   9->10(25.7 m, NE): Central Spine east wall (facing South Garage)
  //  10->11( 6.3 m, NW): South Wing east spine return
  //  11->0 (23.4 m, NE): South Wing east end wall (facing South Garage)
  const ring = building.rings[0].map(([x, z]) => [x - cx, z - cz]);
  const N = ring.length;

  // Palette derived from real daylight photos of Duncan Hall, harmonized with look.js two-tone lighting
  const C = {
    concrete: '#e7e3da',       // bright warm off-white precast concrete grid, piers & end walls
    concreteBright: '#efeae2', // crisp parapet coping, fascia & sun-catching shelf edges
    concreteSoffit: '#bdb8ae', // shaded underside of deep brise-soleil eggcrate shelves
    concreteShade: '#aba59b',  // deeply shadowed recessed Level 1 colonnade core wall (ambient occlusion)
    colonnadeCeil: '#9f998f',  // deep shaded loggia ceiling soffit behind colonnade piers
    plinth: '#d6d1c7',         // raised concrete terrace plinth & apron
    steps: '#bfb9ae',          // broad entrance steps & risers
    planter: '#e2ddd4',        // crisp white concrete terrace planter curb (North lawn east bays)
    foliage: '#4a773a',        // lush planter greenery along North terrace
    foliageHi: '#5c8c46',      // sunlit upper planter shrub foliage
    glass: '#24313b',          // deep dark charcoal-slate recessed lab window glass
    glassAlt: '#2e3e4a',       // subtle lighter sky-reflection glass variation
    glassLobby: '#1e2b34',     // ground-floor glazed entrance doors & sidelights
    mullionDark: '#1c2227',    // dark anodized aluminum window transoms, mullions & railings
    bronzeSign: '#3a342e',     // dark bronze wall signage plaque ("CARL D. DUNCAN HALL OF SCIENCE")
    soffitLight: '#e9e4d8',    // warm recessed colonnade ceiling fixtures (glows at night)
    roofDeck: '#8c847a',       // weathered warm brown-grey rooftop membrane/gravel deck
    roofRail: '#cfd4d8',       // tall light-silver rooftop perimeter safety guardrail
    mechWall: '#dcd8cf',       // rooftop concrete mechanical & meteorology penthouse
    mechLouver: '#687076',     // dark horizontal mechanical louvers on penthouse & HVAC units
    hvacMetal: '#b7bcc0',      // galvanized rooftop air handlers, ductwork & exhaust stacks
    stackTop: '#474e54',       // lab fume-hood stack nozzles
    greenhouseFrame: '#dde2e6',// crisp aluminum ribs on South Wing rooftop biology greenhouse
    greenhouseGlass: '#7fa1b2',// translucent pale blue-silver rooftop greenhouse glazing
    domeBase: '#cfc9bf',       // rooftop observatory drum base
    domeShell: '#e8ebee',      // rooftop observatory faceted dome
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));

  // --- Geometry Helpers ---
  // Outward 2D normal for CCW ring in XZ plane (+x east, +z south): outward = (dz/L, -dx/L)
  const edgeInfo = (a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [dz / L, -dx / L, L, dx / L, dz / L];
  };

  function lineIntersect(p1, p2, p3, p4) {
    const a1 = p2[1] - p1[1], b1 = p1[0] - p2[0], c1 = a1 * p1[0] + b1 * p1[1];
    const a2 = p4[1] - p3[1], b2 = p3[0] - p4[0], c2 = a2 * p3[0] + b2 * p3[1];
    const det = a1 * b2 - a2 * b1;
    if (Math.abs(det) < 1e-6) return p2;
    return [(b2 * c1 - b1 * c2) / det, (a1 * c2 - a2 * c1) / det];
  }

  // Exact per-edge inward offset using line-line intersection (exact on both convex and 90-deg concave corners!)
  function offsetPoly(pts, edgeInsets) {
    const m = pts.length;
    const shifted = pts.map((a, i) => {
      const b = pts[(i + 1) % m];
      const [nx, nz] = edgeInfo(a, b);
      const d = Array.isArray(edgeInsets) ? edgeInsets[i] : edgeInsets;
      return [[a[0] - nx * d, a[1] - nz * d], [b[0] - nx * d, b[1] - nz * d]];
    });
    return pts.map((_, i) => {
      const prev = shifted[(i - 1 + m) % m];
      const curr = shifted[i];
      return lineIntersect(prev[0], prev[1], curr[0], curr[1]);
    });
  }

  function extrudePoly(pts, yA, yB, col, capTop = true, capBot = false, glow = 0) {
    const pos = [];
    const pushTri = (ax, ay, az, bx, by, bz, cx2, cy2, cz2) => {
      pos.push(ax, ay, az, bx, by, bz, cx2, cy2, cz2);
    };
    const m = pts.length;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % m];
      pushTri(a[0], yA, a[1], b[0], yB, b[1], b[0], yA, b[1]);
      pushTri(a[0], yA, a[1], a[0], yB, a[1], b[0], yB, b[1]);
    }
    if (capTop || capBot) {
      const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
      const tris = THREE.ShapeUtils.triangulateShape(contour, []);
      for (const [i0, i1, i2] of tris) {
        const p0 = pts[i0], p1 = pts[i1], p2 = pts[i2];
        const crossY = (p1[1] - p0[1]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[1] - p0[1]);
        const [a, b, c] = crossY >= 0 ? [p0, p1, p2] : [p0, p2, p1];
        if (capTop) pushTri(a[0], yB, a[1], b[0], yB, b[1], c[0], yB, c[1]);
        if (capBot) pushTri(a[0], yA, a[1], c[0], yA, c[1], b[0], yA, b[1]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(geo, col, glow);
  }

  // Oriented box placed relative to edge a->b: along [s0, s1], vertical [yA, yB], outward [outA, outB]
  function edgeBox(a, b, s0, s1, yA, yB, outA, outB, col, glow = 0) {
    const [nx, nz, L, tx, tz] = edgeInfo(a, b);
    const w = s1 - s0, h = yB - yA, d = outB - outA;
    if (w <= 0.01 || h <= 0.01 || d <= 0.01 || L < 0.05) return;
    const sm = (s0 + s1) * 0.5;
    const om = (outA + outB) * 0.5;
    const ym = (yA + yB) * 0.5;
    const px = a[0] + tx * sm + nx * om;
    const pz = a[1] + tz * sm + nz * om;
    const theta = Math.atan2(-tz, tx);
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.rotateY(theta);
    geo.translate(px, ym, pz);
    push(geo, col, glow);
  }

  // Local wing orthogonal axes (U = campus W->E along edge 6->7, V = campus N->S into building)
  const [n6x, n6z, , ux, uz] = edgeInfo(ring[6], ring[7]);
  const vx = -n6x, vz = -n6z; // +V points SSE (from North Wing to South Wing)
  const angU = Math.atan2(-uz, ux); // Three.js rotateY angle aligning +X with +U and +Z with +V
  const uvToXZ = (u, v) => [u * ux + v * vx, u * uz + v * vz];

  function uvBox(u0, u1, v0, v1, yA, yB, col, glow = 0) {
    const w = u1 - u0, d = v1 - v0, h = yB - yA;
    if (w <= 0.01 || d <= 0.01 || h <= 0.01) return;
    const [px, pz] = uvToXZ((u0 + u1) * 0.5, (v0 + v1) * 0.5);
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.rotateY(angU);
    geo.translate(px, (yA + yB) * 0.5, pz);
    push(geo, col, glow);
  }

  function uvCyl(u, v, yA, yB, rTop, rBot, col, segs = 10, glow = 0) {
    const [px, pz] = uvToXZ(u, v);
    const geo = new THREE.CylinderGeometry(rTop, rBot, yB - yA, segs, 1);
    geo.translate(px, (yA + yB) * 0.5, pz);
    push(geo, col, glow);
  }

  // --- Elevation Levels (matched to photos & 30.1 m LiDAR total height) ---
  // 1 tall ground-floor recessed colonnade + 5 uniform upper lab stories + parapet + rooftop penthouse
  const yPlinthBot = -0.80;      // sunk below building.base
  const yTerrace = 0.72;         // raised concrete colonnade terrace above campus lawn
  const yL2Bot = 5.15;           // underside of Level 2 concrete floor slab (4.43 m clear loggia height)
  const floorH = 4.06;           // 5 upper science lab floors (high lab plenum ceiling)
  const slabH = 0.58;            // crisp horizontal precast concrete floor slab fascia thickness
  const yTopWindowHead = yL2Bot + 5 * floorH; // 25.45 m
  const yParapet = 26.85;        // 1.40 m solid crisp white parapet fascia above 6th floor windows
  const yRoofDeck = 26.15;       // recessed rooftop membrane deck
  const yRoofRailTop = 28.00;    // tall light-silver rooftop perimeter safety rail

  // =========================================================================
  // 1. SUNK CONCRETE TERRACE PLINTH (full footprint + 0.35 m apron on colonnade sides)
  // =========================================================================
  const plinthRing = offsetPoly(ring, [
    -0.38, 0.0, -0.35, -0.25, -0.35, 0.0, -0.38, 0.0, 0.0, -0.25, 0.0, 0.0,
  ]);
  extrudePoly(plinthRing, yPlinthBot, yTerrace, C.plinth, true, false);

  // Crisp shadow reveal lip along top edge of terrace plinth
  for (const eIdx of [0, 2, 4, 6]) {
    const a = ring[eIdx], b = ring[(eIdx + 1) % N];
    const [, , L] = edgeInfo(a, b);
    edgeBox(a, b, -0.02, L + 0.02, yTerrace - 0.14, yTerrace + 0.03, 0.28, 0.43, C.concreteBright);
  }

  // =========================================================================
  // 2. GROUND FLOOR (LEVEL 1): DEEPLY RECESSED CORE, LOGGIA & MAIN ENTRANCES
  // =========================================================================
  // Recessed 3.85 m on the 4 long colonnade faces; recessed 2.0 m on W/E spine breezeways;
  // flush (0.0 m) on the 4 monolithic wing end walls (bookending the colonnade cleanly like the photos!).
  const l1CoreRing = offsetPoly(ring, [
    3.95, 0.0, 3.75, 2.0, 3.75, 0.0, 3.95, 0.0, 0.0, 2.0, 0.0, 0.0,
  ]);
  extrudePoly(l1CoreRing, yTerrace - 0.04, yL2Bot + 0.04, C.concreteShade, true, false);

  // Shaded colonnade ceiling soffit plate (deep underside of Level 2 overhang)
  const upperGridHull = offsetPoly(ring, [
    0.88, 0.0, 0.88, 0.0, 0.88, 0.0, 0.88, 0.0, 0.0, 0.0, 0.0, 0.0,
  ]);
  // Darkened soffit layer under the cantilevered Level 2 slab + crisp white outer Level 2 fascia
  extrudePoly(offsetPoly(ring, 0.06), yL2Bot - 0.02, yL2Bot + 0.14, C.colonnadeCeil, false, true);
  extrudePoly(ring, yL2Bot, yL2Bot + slabH, C.concrete, true, false);

  // =========================================================================
  // 3. UPPER BUILDING CORE (LEVELS 2–6: y = 5.73 .. 25.45 m) & PARAPET CROWN
  // =========================================================================
  // Upper recessed core: inset 0.88 m on the 4 long eggcrate window edges (0, 2, 4, 6) so the
  // dark windows sit deeply recessed behind the 3D concrete brise-soleil grid, while the 4 end walls
  // and central spine walls remain crisp, monolithic, flush off-white concrete!
  extrudePoly(upperGridHull, yL2Bot + slabH - 0.04, yTopWindowHead + 0.04, C.concrete, false, false);

  // Top parapet fascia ring (full outer ring from top of 6th floor windows to roof parapet)
  extrudePoly(ring, yTopWindowHead, yRoofDeck, C.concrete, true, true);
  const roofInner = offsetPoly(ring, 0.58);
  // Recessed roof membrane deck
  extrudePoly(roofInner, yRoofDeck - 0.04, yRoofDeck + 0.06, C.roofDeck, true, false);
  // Crisp parapet walls & bright concrete coping around all 12 edges
  for (let i = 0; i < N; i++) {
    const a = ring[i], b = ring[(i + 1) % N];
    const [, , L] = edgeInfo(a, b);
    edgeBox(a, b, -0.02, L + 0.02, yRoofDeck, yParapet, -0.58, 0.0, C.concrete);
    edgeBox(a, b, -0.04, L + 0.04, yParapet - 0.14, yParapet + 0.08, -0.62, 0.06, C.concreteBright);
  }

  // =========================================================================
  // 4. ICONIC 3D PRECAST CONCRETE EGGCRATE FACADES + GROUND COLONNADES
  // =========================================================================
  // Applied to all 4 long window facades:
  //   Edge 6 (84.3 m, North Wing outer — ISB / campus lawn, runs W->E): 11 structural bays,
  //     planter terrace at East bays [9, 10] (left side in spartan_daily_duncan.png), sign at bay 7, steps at [4, 5, 6]
  //   Edge 0 (84.1 m, South Wing outer — San Salvador St shuttle, runs E->W): 11 structural bays, steps at [4, 5, 6]
  //   Edge 2 (46.2 m, South Wing courtyard): 6 structural bays, steps at [2, 3]
  //   Edge 4 (46.2 m, North Wing courtyard): 6 structural bays, steps at [2, 3]
  const facadeConfigs = [
    { idx: 6, bays: 11, entryBays: [4, 5, 6], signBay: 7, planterBays: [9, 10], isNorth: true, isOuter: true },
    { idx: 0, bays: 11, entryBays: [4, 5, 6], signBay: 7, planterBays: [],      isNorth: false, isOuter: true },
    { idx: 2, bays: 6,  entryBays: [2, 3],    signBay: -1, planterBays: [],     isNorth: false, isOuter: false },
    { idx: 4, bays: 6,  entryBays: [2, 3],    signBay: -1, planterBays: [],     isNorth: false, isOuter: false },
  ];

  // Deterministic pseudo-random helper for realistic night window glow distribution
  const bayHash = (a, b, c) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };

  for (const cfg of facadeConfigs) {
    const a = ring[cfg.idx], b = ring[(cfg.idx + 1) % N];
    const [, , L] = edgeInfo(a, b);
    const bayW = L / cfg.bays;
    const pierW = 0.58;        // primary vertical structural column/pier width
    const finW = 0.30;         // thinner intermediate vertical concrete mullion width (2 per bay -> 3 lights)
    const gridDepth = 0.88;    // deep brise-soleil projection from recessed glass (-0.88) to outer face (0.0)

    // A. Horizontal projecting precast concrete floor slabs (Levels 3, 4, 5, 6)
    for (let fl = 1; fl < 5; fl++) {
      const ySlab = yL2Bot + fl * floorH;
      edgeBox(a, b, 0.02, L - 0.02, ySlab, ySlab + slabH, -gridDepth, 0.0, C.concrete);
      // Shaded underside band inside brise-soleil shelf for deep eggcrate relief
      edgeBox(a, b, 0.06, L - 0.06, ySlab - 0.06, ySlab + 0.02, -gridDepth + 0.06, -0.04, C.concreteSoffit);
      // Crisp sunlit leading nose trim slightly proud on slab edge
      edgeBox(a, b, 0.02, L - 0.02, ySlab + slabH - 0.10, ySlab + slabH, -0.02, 0.03, C.concreteBright);
    }
    // Level 2 leading edge trim
    edgeBox(a, b, 0.02, L - 0.02, yL2Bot + slabH - 0.10, yL2Bot + slabH, -0.02, 0.03, C.concreteBright);

    // B. Primary full-height structural piers (Ground terrace -> Parapet!)
    //    Forms the square colonnade piers below AND the main vertical eggcrate columns above
    for (let k = 0; k <= cfg.bays; k++) {
      const s = k * bayW;
      const isStart = k === 0, isEnd = k === cfg.bays;
      const s0 = isStart ? 0.0 : s - pierW * 0.5;
      const s1 = isEnd ? L : s + pierW * 0.5;
      // Upper pier (Levels 2–6, full brise-soleil depth)
      edgeBox(a, b, s0, s1, yL2Bot + slabH - 0.02, yTopWindowHead + 0.02, -gridDepth, 0.02, C.concrete);
      // Ground-floor square colonnade column (skip corner ends where flush end wall already bookends,
      // except inner concave spine corners where a clean column still stands!)
      const isFlushBookend = cfg.isOuter ? (isStart || isEnd) : (cfg.idx === 2 ? isStart : isEnd);
      if (!isFlushBookend) {
        edgeBox(a, b, s - 0.34, s + 0.34, yTerrace - 0.02, yL2Bot + 0.02, -0.72, -0.02, C.concrete);
      } else {
        // Subtle corner pilaster framing outer end of colonnade
        edgeBox(a, b, s0, s1, yTerrace - 0.02, yL2Bot + 0.02, -0.82, 0.01, C.concrete);
      }
    }

    // C. Two thinner intermediate vertical concrete mullions inside every structural bay (3 glass lights/bay)
    for (let k = 0; k < cfg.bays; k++) {
      const b0 = k * bayW + pierW * 0.5;
      const b1 = (k + 1) * bayW - pierW * 0.5;
      const clearW = b1 - b0;
      const m1 = b0 + clearW / 3;
      const m2 = b0 + (clearW * 2) / 3;
      for (const sm of [m1, m2]) {
        edgeBox(a, b, sm - finW * 0.5, sm + finW * 0.5, yL2Bot + slabH, yTopWindowHead, -gridDepth, -0.03, C.concrete);
      }

      // Slim dark vertical aluminum center mullion inside each of the 3 window lights (runs across all 5 floors)
      const subW = (clearW - 2 * finW) / 3;
      const c1 = b0 + subW * 0.5;
      const c2 = m1 + finW * 0.5 + subW * 0.5;
      const c3 = m2 + finW * 0.5 + subW * 0.5;
      for (const sc of [c1, c2, c3]) {
        edgeBox(a, b, sc - 0.035, sc + 0.035, yL2Bot + slabH, yTopWindowHead, -gridDepth + 0.02, -gridDepth + 0.09, C.mullionDark);
      }

      // D. Recessed dark architectural glass panes (5 upper floors per structural bay)
      //    Exterior windows use paintLit(geo, glassHex, 1) on active evening labs so Duncan Hall glows warmly at Night!
      for (let fl = 0; fl < 5; fl++) {
        const yWinA = yL2Bot + fl * floorH + slabH + 0.04;
        const yWinB = yL2Bot + (fl + 1) * floorH - 0.06;
        const hVal = bayHash(cfg.idx, k, fl);
        // Realistic evening lab occupancy: ~45% bright active labs (glow = 1), ~25% soft ambient (0.42), ~30% dark (0.06)
        const glow = hVal > 0.55 ? 1 : hVal > 0.30 ? 0.42 : 0.06;
        const gCol = (k + fl) % 3 === 0 ? C.glassAlt : C.glass;
        edgeBox(a, b, b0 - 0.02, b1 + 0.02, yWinA, yWinB, -gridDepth + 0.01, -gridDepth + 0.05, gCol, glow);
      }

      // E. Ground-floor colonnade details per bay (terraces, railings, entrance steps, doors, planters, signage)
      const isEntry = cfg.entryBays.includes(k);
      const isPlanter = cfg.planterBays.includes(k);
      const bayCenter = (k + 0.5) * bayW;

      // Recessed colonnade ceiling light strip (glows warmly inside the shaded arcade at night!)
      edgeBox(a, b, bayCenter - 1.35, bayCenter + 1.35, yL2Bot - 0.10, yL2Bot - 0.01, -2.55, -2.15, C.soffitLight, 0.72);

      if (isPlanter) {
        // Raised white concrete planter bed + layered lush greenery (East bays on North lawn, spartan_daily_duncan.png)
        edgeBox(a, b, k * bayW + 0.25, (k + 1) * bayW - 0.25, yTerrace - 0.02, yTerrace + 0.82, -0.35, 0.42, C.planter);
        edgeBox(a, b, k * bayW + 0.45, (k + 1) * bayW - 0.45, yTerrace + 0.78, yTerrace + 1.55, -0.22, 0.28, C.foliage);
        edgeBox(a, b, k * bayW + 1.15, (k + 1) * bayW - 1.35, yTerrace + 1.45, yTerrace + 2.35, -0.10, 0.22, C.foliageHi);
      } else if (isEntry) {
        // Broad concrete entrance steps descending from raised terrace to plaza/lawn
        const stepCount = 4;
        for (let st = 0; st < stepCount; st++) {
          const yStTop = yTerrace * (1 - (st + 1) / (stepCount + 1));
          const out0 = 0.38 + st * 0.34;
          const out1 = out0 + 0.36;
          edgeBox(a, b, k * bayW + 0.36, (k + 1) * bayW - 0.36, -0.15, yStTop, out0, out1, st % 2 === 0 ? C.plinth : C.steps);
        }
        // Glazed main double-door lobby storefront on recessed Level 1 core wall (out = -3.95 or -3.75)
        const coreOut = cfg.isOuter ? -3.95 : -3.75;
        edgeBox(a, b, b0 + 0.25, b1 - 0.25, yTerrace + 0.06, yL2Bot - 0.24, coreOut, coreOut + 0.14, C.glassLobby, 1);
        // Dark aluminum entrance frame, header lintel & transom bar
        edgeBox(a, b, b0 + 0.18, b1 - 0.18, yL2Bot - 0.30, yL2Bot - 0.10, coreOut + 0.02, coreOut + 0.22, C.mullionDark);
        edgeBox(a, b, b0 + 0.20, b1 - 0.20, yTerrace + 2.55, yTerrace + 2.70, coreOut + 0.06, coreOut + 0.20, C.mullionDark);
        for (const df of [0.22, 0.5, 0.78]) {
          const sd = b0 + (b1 - b0) * df;
          edgeBox(a, b, sd - 0.06, sd + 0.06, yTerrace + 0.04, yL2Bot - 0.22, coreOut + 0.06, coreOut + 0.20, C.mullionDark);
        }
      } else {
        // Dark metal perimeter terrace guardrail between colonnade columns
        const r0 = k * bayW + 0.36, r1 = (k + 1) * bayW - 0.36;
        edgeBox(a, b, r0, r1, yTerrace + 0.92, yTerrace + 0.99, 0.22, 0.29, C.mullionDark); // top rail
        edgeBox(a, b, r0, r1, yTerrace + 0.14, yTerrace + 0.20, 0.22, 0.29, C.mullionDark); // bottom rail
        for (let p = 1; p <= 3; p++) {
          const sp = r0 + ((r1 - r0) * p) / 4;
          edgeBox(a, b, sp - 0.03, sp + 0.03, yTerrace, yTerrace + 0.95, 0.22, 0.28, C.mullionDark);
        }
        // Recessed ground-floor classroom/lab strip windows on alternate non-entry bays (framed with mullions!)
        const coreOut = cfg.isOuter ? -3.95 : -3.75;
        if (k === cfg.signBay) {
          // Iconic dark bronze wall lettering bar ("CARL D. DUNCAN HALL OF SCIENCE") on recessed wall
          edgeBox(a, b, bayCenter - 2.35, bayCenter + 2.35, yTerrace + 2.48, yTerrace + 2.72, coreOut, coreOut + 0.10, C.bronzeSign);
          edgeBox(a, b, bayCenter - 1.95, bayCenter + 1.95, yTerrace + 2.02, yTerrace + 2.26, coreOut, coreOut + 0.10, C.bronzeSign);
        } else if (k % 2 === 1) {
          const w0 = b0 + 0.55, w1 = b1 - 0.55;
          const wy0 = yTerrace + 1.10, wy1 = yL2Bot - 0.55;
          edgeBox(a, b, w0, w1, wy0, wy1, coreOut, coreOut + 0.10, C.glass, 0.52);
          // Crisp dark window frame + 2 vertical mullions + mid transom so night glow reads architecturally
          edgeBox(a, b, w0 - 0.06, w1 + 0.06, wy1 - 0.06, wy1 + 0.06, coreOut + 0.04, coreOut + 0.16, C.mullionDark);
          edgeBox(a, b, w0 - 0.06, w1 + 0.06, wy0 - 0.06, wy0 + 0.06, coreOut + 0.04, coreOut + 0.16, C.mullionDark);
          edgeBox(a, b, w0, w1, wy0 + (wy1 - wy0) * 0.62, wy0 + (wy1 - wy0) * 0.62 + 0.07, coreOut + 0.04, coreOut + 0.15, C.mullionDark);
          for (const mf of [0, 1 / 3, 2 / 3, 1]) {
            const sm = w0 + (w1 - w0) * mf;
            edgeBox(a, b, sm - 0.045, sm + 0.045, wy0, wy1, coreOut + 0.04, coreOut + 0.16, C.mullionDark);
          }
        }
      }
    }

    // Horizontal dark anodized aluminum transom bar across each floor's windows (1 box/floor/facade!)
    for (let fl = 0; fl < 5; fl++) {
      const yTransom = yL2Bot + fl * floorH + slabH + (floorH - slabH) * 0.66;
      edgeBox(a, b, 0.25, L - 0.25, yTransom - 0.04, yTransom + 0.04, -gridDepth + 0.03, -gridDepth + 0.10, C.mullionDark);
    }
  }

  // =========================================================================
  // 5. MONOLITHIC CONCRETE WING END WALLS (Edges 1, 5, 7, 11)
  // =========================================================================
  // Seen directly in flickr_aerial.jpg & sjsu_events_dh_card.jpg: smooth off-white concrete end walls
  // with a single crisp narrow recessed vertical stairwell window slot spanning Levels 2–6!
  for (const eIdx of [1, 5, 7, 11]) {
    const a = ring[eIdx], b = ring[(eIdx + 1) % N];
    const [, , L] = edgeInfo(a, b);
    const mid = L * 0.5;
    const slotW = 1.65;

    // Subtle recessed architectural stairwell frame & dark glass stack (Levels 2–6, above solid Level 1 base)
    edgeBox(a, b, mid - slotW * 0.5 - 0.16, mid + slotW * 0.5 + 0.16, yL2Bot + slabH, yTopWindowHead + 0.08, 0.0, 0.08, C.concreteSoffit);
    for (let fl = 0; fl < 5; fl++) {
      const yA = yL2Bot + fl * floorH + slabH + 0.10;
      const yB = yL2Bot + (fl + 1) * floorH - 0.14;
      edgeBox(a, b, mid - slotW * 0.5, mid + slotW * 0.5, yA, yB, 0.06, 0.12, C.glass, 0.72);
      // Crisp white concrete floor spandrel divider across the stairwell window slot
      if (fl < 4) {
        edgeBox(a, b, mid - slotW * 0.5 - 0.18, mid + slotW * 0.5 + 0.18, yB, yB + slabH + 0.24, 0.04, 0.16, C.concrete);
      }
    }
    // Vertical center mullion in stairwell slot
    edgeBox(a, b, mid - 0.04, mid + 0.04, yL2Bot + slabH + 0.10, yTopWindowHead - 0.14, 0.10, 0.15, C.mullionDark);

    // Subtle horizontal architectural reveal bands aligning with Level 2 slab and parapet
    edgeBox(a, b, 0.0, L, yL2Bot, yL2Bot + 0.14, 0.0, 0.06, C.concreteSoffit);
    edgeBox(a, b, 0.0, L, yTopWindowHead, yTopWindowHead + 0.14, 0.0, 0.06, C.concreteSoffit);

    // Subtle ground-level stairwell egress door in pale shaded concrete frame (visually distinct from upper slot)
    edgeBox(a, b, mid - 1.20, mid + 1.20, yTerrace, yTerrace + 2.60, 0.0, 0.10, C.concreteShade);
    edgeBox(a, b, mid - 0.95, mid + 0.95, yTerrace + 0.04, yTerrace + 2.38, 0.08, 0.14, C.mullionDark);
  }

  // =========================================================================
  // 6. CENTRAL SPINE WEST (COURTYARD) & EAST WALLS (Edges 3 & 9)
  // =========================================================================
  // Seen in flickr_aerial.jpg: solid off-white concrete spine wall with a wider central vertical
  // elevator/corridor lobby window stack (5 upper stories) and recessed glazed ground breezeway!
  for (const eIdx of [3, 9]) {
    const a = ring[eIdx], b = ring[(eIdx + 1) % N];
    const [, , L] = edgeInfo(a, b);
    const mid = L * 0.5;
    const stackW = 5.4;

    // Ground-floor recessed breezeway glazing + flanking piers
    edgeBox(a, b, mid - 3.6, mid + 3.6, yTerrace + 0.05, yL2Bot - 0.20, -2.0, -1.86, C.glassLobby, 1.0);
    edgeBox(a, b, mid - 3.8, mid - 3.1, yTerrace - 0.02, yL2Bot + 0.02, -0.75, -0.02, C.concrete);
    edgeBox(a, b, mid + 3.1, mid + 3.8, yTerrace - 0.02, yL2Bot + 0.02, -0.75, -0.02, C.concrete);
    // Breezeway steps
    for (let st = 0; st < 3; st++) {
      edgeBox(a, b, mid - 3.4, mid + 3.4, -0.15, yTerrace * (1 - (st + 1) / 4), 0.25 + st * 0.34, 0.60 + st * 0.34, C.steps);
    }

    // Upper 5-story central vertical lobby window stack with projecting concrete fins & slabs
    edgeBox(a, b, mid - stackW * 0.5 - 0.35, mid - stackW * 0.5, yL2Bot, yTopWindowHead + 0.10, 0.0, 0.42, C.concrete);
    edgeBox(a, b, mid + stackW * 0.5, mid + stackW * 0.5 + 0.35, yL2Bot, yTopWindowHead + 0.10, 0.0, 0.42, C.concrete);
    for (let fl = 0; fl < 5; fl++) {
      const yA = yL2Bot + fl * floorH + slabH;
      const yB = yL2Bot + (fl + 1) * floorH;
      edgeBox(a, b, mid - stackW * 0.5, mid + stackW * 0.5, yA, yB, 0.02, 0.08, C.glassAlt, 1.0);
      // Crisp horizontal concrete floor shelf across the lobby window stack
      edgeBox(a, b, mid - stackW * 0.5 - 0.35, mid + stackW * 0.5 + 0.35, yA - slabH, yA, 0.0, 0.40, C.concrete);
    }
    // 2 slim vertical mullions dividing the lobby glass into 3 tall panes
    for (const f of [-1 / 6, 1 / 6]) {
      const sm = mid + f * stackW;
      edgeBox(a, b, sm - 0.05, sm + 0.05, yL2Bot + slabH, yTopWindowHead, 0.06, 0.16, C.mullionDark);
    }
  }

  // =========================================================================
  // 7. ROOFTOP ARCHITECTURE (y = 26.15 .. 34.5 m)
  // =========================================================================
  // A. Tall light-silver perimeter rooftop safety guardrail (distinctive silhouette in sjsu_events_dh_card.jpg!)
  for (let i = 0; i < N; i++) {
    const a = ring[i], b = ring[(i + 1) % N];
    const [, , L] = edgeInfo(a, b);
    if (L < 4.0) continue;
    // Top rail & mid rail set slightly back on top of parapet
    edgeBox(a, b, 0.25, L - 0.25, yRoofRailTop - 0.07, yRoofRailTop, -0.34, -0.26, C.roofRail);
    edgeBox(a, b, 0.25, L - 0.25, yParapet + 0.52, yParapet + 0.58, -0.34, -0.26, C.roofRail);
    const posts = Math.max(2, Math.round(L / 4.2));
    for (let k = 0; k <= posts; k++) {
      const s = 0.35 + ((L - 0.70) * k) / posts;
      edgeBox(a, b, s - 0.035, s + 0.035, yParapet + 0.04, yRoofRailTop, -0.34, -0.26, C.roofRail);
    }
  }

  // B. Central Spine Rooftop Concrete Mechanical & Meteorology Penthouse (y = 26.15 .. 30.50 m)
  //    Directly observed rising above the center in sjsu_events_dh_card.jpg & flickr_aerial.jpg!
  const yPentTop = 30.45;
  uvBox(6.0, 33.5, -10.4, 11.8, yRoofDeck, yPentTop, C.mechWall);
  // Crisp coping cap around penthouse
  uvBox(5.8, 33.7, -10.6, 12.0, yPentTop - 0.20, yPentTop + 0.10, C.concreteBright);
  // Penthouse upper meteorology observation room / elevator overrun core (rising to ~32.3 m)
  uvBox(14.5, 28.0, -5.8, 6.8, yPentTop, yPentTop + 1.85, C.mechWall);
  uvBox(14.3, 28.2, -6.0, 7.0, yPentTop + 1.70, yPentTop + 1.92, C.concreteBright);
  // Horizontal dark mechanical louvers & meteorology lab ribbon windows on penthouse faces
  uvBox(8.0, 31.5, -10.50, -10.35, yParapet + 0.9, yPentTop - 0.75, C.mechLouver);
  uvBox(8.0, 31.5, 11.75, 11.90, yParapet + 0.9, yPentTop - 0.75, C.mechLouver);
  uvBox(5.88, 6.05, -7.8, 9.2, yParapet + 1.0, yPentTop - 0.85, C.glassAlt, 0.80); // West meteorology lab windows
  uvBox(33.45, 33.62, -7.8, 9.2, yParapet + 1.0, yPentTop - 0.85, C.mechLouver);
  // Two tall slim meteorological sensor masts / weather antennas on penthouse (seen in sjsu_events_dh_card.jpg!)
  uvCyl(18.5, -1.5, yPentTop + 1.85, yPentTop + 6.4, 0.08, 0.12, C.roofRail, 6);
  uvCyl(18.5, -1.5, yPentTop + 6.0, yPentTop + 6.15, 0.65, 0.65, C.roofRail, 6); // crossbar boom
  uvCyl(24.0, 3.2, yPentTop + 1.85, yPentTop + 5.2, 0.07, 0.10, C.roofRail, 6);
  // White meteorological instrument shelter / radome next to masts
  uvBox(15.4, 17.6, 2.2, 4.4, yPentTop + 1.85, yPentTop + 3.05, C.concreteBright);

  // C. South Wing Rooftop Biology Greenhouse (clearly visible along SE South Wing roof in flickr_aerial.jpg!)
  //    Located at u in [6.0, 35.0], v in [25.0, 33.0]
  const ghU0 = 6.0, ghU1 = 35.0, ghV0 = 25.2, ghV1 = 32.8;
  const yGhBase = yRoofDeck + 0.75;
  const yGhEave = yRoofDeck + 2.65;
  const yGhRidge = yRoofDeck + 3.95;
  // Concrete knee wall base
  uvBox(ghU0, ghU1, ghV0, ghV1, yRoofDeck, yGhBase, C.mechWall);
  // Translucent glass walls (soft warm glow at night!)
  uvBox(ghU0 + 0.15, ghU1 - 0.15, ghV0 + 0.15, ghV1 - 0.15, yGhBase, yGhEave, C.greenhouseGlass, 0.55);
  // Pitched gabled glasshouse roof (2 sloped prisms + triangular end gables)
  {
    const ghW = ghU1 - ghU0, ghD = ghV1 - ghV0;
    const halfD = ghD * 0.5, rise = yGhRidge - yGhEave;
    const slopeLen = Math.hypot(halfD, rise);
    const slopeAng = Math.atan2(rise, halfD);
    const [gx, gz] = uvToXZ((ghU0 + ghU1) * 0.5, (ghV0 + ghV1) * 0.5);
    // Two pitched glass roof slopes
    for (const side of [-1, 1]) {
      const pGeo = new THREE.BoxGeometry(ghW - 0.1, 0.12, slopeLen);
      pGeo.rotateX(side * slopeAng);
      pGeo.translate(0, yGhEave + rise * 0.5, side * halfD * 0.5);
      pGeo.rotateY(angU);
      pGeo.translate(gx, 0, gz);
      push(pGeo, C.greenhouseGlass, 0.48);
    }
    // Crisp white aluminum ridge beam & vertical/roof framing ribs every ~4.1 m
    uvBox(ghU0 - 0.08, ghU1 + 0.08, (ghV0 + ghV1) * 0.5 - 0.10, (ghV0 + ghV1) * 0.5 + 0.10, yGhRidge - 0.10, yGhRidge + 0.12, C.greenhouseFrame);
    const ribs = 7;
    for (let r = 0; r <= ribs; r++) {
      const ru = ghU0 + ((ghU1 - ghU0) * r) / ribs;
      uvBox(ru - 0.08, ru + 0.08, ghV0 + 0.05, ghV0 + 0.25, yGhBase, yGhEave + 0.08, C.greenhouseFrame);
      uvBox(ru - 0.08, ru + 0.08, ghV1 - 0.25, ghV1 - 0.05, yGhBase, yGhEave + 0.08, C.greenhouseFrame);
    }
  }

  // D. Rooftop Observatory Dome (SJSU Astronomy Observatory on South Wing roof, west of greenhouse)
  const obsU = -4.5, obsV = 25.0;
  uvBox(obsU - 3.6, obsU + 3.6, obsV - 3.6, obsV + 3.6, yRoofDeck, yRoofDeck + 1.35, C.domeBase);
  uvCyl(obsU, obsV, yRoofDeck + 1.35, yRoofDeck + 2.75, 2.35, 2.35, C.domeBase, 12);
  {
    const [ox, oz] = uvToXZ(obsU, obsV);
    const domeGeo = new THREE.SphereGeometry(2.38, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.52);
    domeGeo.translate(ox, yRoofDeck + 2.70, oz);
    push(domeGeo, C.domeShell);
    // Dark telescope shutter slit rib over the observatory dome
    const slitGeo = new THREE.BoxGeometry(0.55, 2.35, 2.55);
    slitGeo.rotateY(angU);
    slitGeo.translate(ox, yRoofDeck + 3.90, oz);
    push(slitGeo, C.mechLouver);
  }

  // E. South Wing West & North Wing Rooftop Lab HVAC / Fume-Hood Exhaust Monitors
  //    Clearly visible as rows of silver-grey rooftop duct enclosures & exhaust stacks in flickr_aerial.jpg!
  // South Wing west lab HVAC bank (u in [-36, -13], v in [18.5, 31.5])
  uvBox(-35.5, -14.0, 20.0, 25.0, yRoofDeck, yRoofDeck + 1.85, C.hvacMetal);
  uvBox(-34.5, -15.0, 20.4, 24.6, yRoofDeck + 1.85, yRoofDeck + 2.15, C.mechLouver);
  uvBox(-34.0, -16.0, 27.5, 30.8, yRoofDeck, yRoofDeck + 1.25, C.hvacMetal);
  for (let s = 0; s < 5; s++) {
    const su = -33.0 + s * 4.4;
    uvCyl(su, 22.5, yRoofDeck + 2.0, yRoofDeck + 3.35, 0.42, 0.46, C.hvacMetal, 8);
    uvCyl(su, 22.5, yRoofDeck + 3.35, yRoofDeck + 3.55, 0.46, 0.46, C.stackTop, 8);
  }

  // North Wing rooftop lab exhaust yard & mechanical penthouse block (u in [-36, +34], v in [-32, -17])
  uvBox(-35.5, -8.0, -29.5, -20.5, yRoofDeck, yRoofDeck + 1.75, C.hvacMetal);
  uvBox(-34.5, -9.0, -29.0, -21.0, yRoofDeck + 1.75, yRoofDeck + 2.05, C.mechLouver);
  uvBox(4.0, 32.0, -29.0, -19.5, yRoofDeck, yRoofDeck + 2.10, C.mechWall);
  uvBox(4.5, 31.5, -29.1, -19.4, yRoofDeck + 1.25, yRoofDeck + 1.90, C.mechLouver);
  // Rows of fume-hood lab exhaust stacks across North Wing roof
  for (let s = 0; s < 7; s++) {
    const su = -33.0 + s * 4.0;
    uvCyl(su, -25.0, yRoofDeck + 1.95, yRoofDeck + 3.25, 0.40, 0.44, C.hvacMetal, 8);
    uvCyl(su, -25.0, yRoofDeck + 3.25, yRoofDeck + 3.45, 0.44, 0.44, C.stackTop, 8);
  }
  for (let s = 0; s < 5; s++) {
    const su = 8.0 + s * 5.2;
    uvCyl(su, -24.2, yRoofDeck + 2.05, yRoofDeck + 3.40, 0.44, 0.48, C.hvacMetal, 8);
    uvCyl(su, -24.2, yRoofDeck + 3.40, yRoofDeck + 3.60, 0.48, 0.48, C.stackTop, 8);
  }

  // =========================================================================
  // 8. MERGE ALL PARTS INTO ONE DRAW CALL WITH FLAT FACE NORMALS
  // =========================================================================
  const geo = mergeGeometries(parts.map(g => {
    const nonIdx = g.index ? g.toNonIndexed() : g;
    if (nonIdx.attributes.uv) nonIdx.deleteAttribute('uv');
    if (nonIdx.attributes.normal) nonIdx.deleteAttribute('normal');
    return nonIdx;
  }));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  return mesh;
}

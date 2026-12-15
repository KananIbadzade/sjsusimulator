// landmarks/isb.js: Interdisciplinary Science Building (ISB) — SJSU (OSM w1078071070, opened 2023).
// Modeled directly from real exterior photographs (Flad Architects, McCarthy Building Companies, Bagatelos Glass, SJSU):
// - Aligned to the exact 19-vertex OSM outer ring; upper 7 stories terminate cleanly at the flush SE curtain-wall line
//   (keeping the low SE OSM projection as a 1-story ground base matching flad_1.jpg / mccarthy_hero.jpg).
// - Sweeping rounded NE corner and gently undulating NNW Paseo de San Carlos curtain wall with knife-slim silver fins,
//   visible interior feature stairwell flights, and a deep cantilevered ground-floor colonnade on dark cylindrical columns.
// - Long ENE (campus lawn) and WSW (West Garage) facades featuring ISB's glass-dominant staggered "barcode" rhythm of
//   slim pearl-silver vertical aluminum strips alternating with wider blue-teal glass vision bays.
// - Recessed dark shadow reveal above Level 7 across the barcode bays ONLY, beneath a continuous Level 8 finned crown.
// - Setback curved-corner louvered rooftop mechanical screen with twin banks of laboratory fume-hood exhaust stacks.
export default function interdisciplinaryScienceBuilding({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const H = building.h || 30.3;
  const y0 = building.base;

  // Exact 19-vertex OSM outer ring shifted into local coordinates around (cx, cz)
  const rawRing = building.rings[0].map(([x, z]) => [x - cx, z - cz]);
  const N = rawRing.length;

  // Upper tower ring (Levels 2..8): matches the exact OSM footprint everywhere except it trims the 1-story SE
  // ground-level bump (vertices 11->12->13->14) back to the flush ENE curtain-wall plane seen in flad_1.jpg & mccarthy_hero.jpg.
  // Compute flush SE corner by intersecting edge 10->11 line with edge 13->14 line.
  function lineIntersect(p1, p2, p3, p4) {
    const a1 = p2[1] - p1[1], b1 = p1[0] - p2[0], c1 = a1 * p1[0] + b1 * p1[1];
    const a2 = p4[1] - p3[1], b2 = p3[0] - p4[0], c2 = a2 * p3[0] + b2 * p3[1];
    const det = a1 * b2 - a2 * b1;
    if (Math.abs(det) < 1e-6) return p2;
    return [(b2 * c1 - b1 * c2) / det, (a1 * c2 - a2 * c1) / det];
  }
  const seFlush = lineIntersect(rawRing[10], rawRing[11], rawRing[13], rawRing[14]);
  // Tower ring (17 vertices): 0..10, seFlush, 14, 15, 16, 17, 18
  // Indices in towerRing:
  //   0: WSW north lounge wrap (0->1)
  //   1..2: NW rounded corner (1->2->3)
  //   3..4: NNW undulating Paseo wave (3->4->5)
  //   5..8: NE sweeping rounded corner (5->6->7->8->9)
  //   9: ENE north segment (9->10, 24.0 m)
  //   10: ENE south segment (10->seFlush, ~31.7 m, runs flush all the way to SE corner!)
  //   11..15: SSE Duncan Hall stepped south end (seFlush->14->15->16->17->18)
  //   16: WSW long lab facade (18->0, 44.2 m)
  const towerRing = [
    ...rawRing.slice(0, 11),
    seFlush,
    rawRing[14], rawRing[15], rawRing[16], rawRing[17], rawRing[18],
  ];
  const TN = towerRing.length; // 17

  // Palette derived from real daylight photos of ISB, harmonized with SJSU look.js
  const C = {
    glassMain: '#315c6e',       // signature California blue-teal architectural vision glass
    glassDeep: '#223e4c',       // darker teal-charcoal spandrel / Level 8 / lobby glass
    glassReflect: '#447488',    // bright sky-tinted glass reflection panels
    panelLight: '#e2e6e9',      // crisp bright pearl-silver barcode vertical strips
    panelMid: '#ccd3d8',        // subtle secondary silver-grey architectural panels
    panelDark: '#7f8991',       // darker slate service / south core panels
    fin: '#a5b0b8',             // anodized pewter-silver vertical fins (slim & refined)
    finBright: '#cfd6dc',       // crisp upper parapet coping & horizontal sill trim
    baseDark: '#333c43',        // dark charcoal colonnade columns, soffit & service base
    spandrelDark: '#203540',    // Level 2 cantilevered fascia band & Level 7 shadow reveal
    interiorWarm: '#baa270',    // muted warm architectural stairwell backdrop
    stairFlight: '#dfd3b4',     // crisp sunlit diagonal feature stair flights behind NNW glass
    roofDeck: '#c4c9cb',        // cool light TPO roof membrane
    mechWall: '#9aa3aa',        // setback rooftop mechanical screen wall
    mechLouver: '#757f87',      // horizontal louver shadow stripes on mechanical screen
    stack: '#8a949b',           // lab fume-hood exhaust stacks (strobic fans)
    stackTop: '#475057',        // dark exhaust stack nozzles
    plinth: palette.base || '#c2bbb0',
    paving: '#d1cbc0',          // light concrete apron under cantilevered colonnade
  };

  const parts = [];
  const push = (geo, col) => parts.push(paint(geo, col, col === C.glassMain ? 0.26 : 0));

  // --- Geometry Helpers ---
  // Outward 2D normal for CCW ring in XZ plane (+x east, +z south): outward = (dz/L, -dx/L)
  const edgeNormal = (a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [dz / L, -dx / L, L, dx / L, dz / L];
  };

  function insetPoly(pts, dists) {
    const m = pts.length;
    return pts.map((p, i) => {
      const prev = pts[(i - 1 + m) % m], next = pts[(i + 1) % m];
      const [n1x, n1z] = edgeNormal(prev, p);
      const [n2x, n2z] = edgeNormal(p, next);
      const d = Array.isArray(dists) ? dists[i] : dists;
      let mx = n1x + n2x, mz = n1z + n2z;
      const ml = Math.hypot(mx, mz) || 1;
      mx /= ml; mz /= ml;
      const dot = Math.max(0.45, mx * n1x + mz * n1z);
      const k = d / dot;
      return [p[0] - mx * k, p[1] - mz * k];
    });
  }

  function extrudePoly(pts, yA, yB, col, capTop = true, capBot = false) {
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
    push(geo, col);
  }

  function edgeBox(a, b, s0, s1, yA, yB, outA, outB, col) {
    const [nx, nz, L, tx, tz] = edgeNormal(a, b);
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
    push(geo, col);
  }

  // Diagonal bar along edge a->b from (s0, y0) to (s1, y1), thickness th, outward [outA, outB]
  function edgeDiag(a, b, s0, yA, s1, yB, th, outA, outB, col) {
    const [nx, nz, , tx, tz] = edgeNormal(a, b);
    const ds = s1 - s0, dy = yB - yA;
    const len = Math.hypot(ds, dy);
    if (len < 0.05) return;
    const pitch = Math.atan2(dy, ds);
    const theta = Math.atan2(-tz, tx);
    const sm = (s0 + s1) * 0.5, ym = (yA + yB) * 0.5, om = (outA + outB) * 0.5;
    const geo = new THREE.BoxGeometry(len, th, outB - outA);
    geo.rotateZ(pitch);
    geo.rotateY(theta);
    geo.translate(a[0] + tx * sm + nx * om, ym, a[1] + tz * sm + nz * om);
    push(geo, col);
  }

  function finAt(px, pz, nx, nz, yA, yB, width, outA, outB, col) {
    const h = yB - yA, d = outB - outA;
    if (h <= 0.01 || d <= 0.01) return;
    const tx = -nz, tz = nx;
    const om = (outA + outB) * 0.5;
    const theta = Math.atan2(-tz, tx);
    const geo = new THREE.BoxGeometry(width, h, d);
    geo.rotateY(theta);
    geo.translate(px + nx * om, (yA + yB) * 0.5, pz + nz * om);
    push(geo, col);
  }

  function columnAt(px, pz, yA, yB, radius, col, segs = 10) {
    const geo = new THREE.CylinderGeometry(radius, radius, yB - yA, segs, 1);
    geo.translate(px, (yA + yB) * 0.5, pz);
    push(geo, col);
  }

  // --- Elevation Story Levels (matching real 8-story proportions, total H = 30.3 m) ---
  const yPlinthBot = -0.8;
  const yGround = 0.0;
  const yColonnadeTop = 4.25;              // Level 1 recessed colonnade / lobby ceiling
  const yL2FasciaTop = 5.45;               // Dark cantilevered Level 2 spandrel fascia
  const floorH = 3.38;                     // Levels 2..7 = 6 stories * 3.38 m = 20.28 m
  const yL7Top = yL2FasciaTop + 6 * floorH;// 25.73 m
  const yRevealTop = yL7Top + 0.48;        // 26.21 m — dark shadow slot above barcode bays
  const yParapet = H;                      // 30.30 m — top of Level 8 crown
  const yRoofDeck = H - 0.55;              // 29.75 m — recessed roof membrane

  // =========================================================================
  // 1. SUNK CONCRETE PLINTH & CANTILEVERED COLONNADE APRON (Full OSM footprint)
  // =========================================================================
  extrudePoly(rawRing, yPlinthBot, 0.06, C.plinth, true, false);
  const apronRing = insetPoly(towerRing, -0.4);
  extrudePoly(apronRing, yPlinthBot, 0.03, C.paving, true, false);

  // Low 1-story architectural service/link base over the SE OSM bump (11->12->13->seFlush)
  const seBump = [rawRing[11], rawRing[12], rawRing[13], seFlush];
  extrudePoly(seBump, yPlinthBot, yColonnadeTop, C.baseDark, true, false);
  extrudePoly(insetPoly(seBump, -0.05), yColonnadeTop - 0.16, yColonnadeTop + 0.06, C.fin, true, false);

  // =========================================================================
  // 2. GROUND FLOOR (LEVEL 1): RECESSED GLAZED LOBBY + DARK CYLINDRICAL COLUMNS
  // =========================================================================
  const groundInsetDists = towerRing.map((_, i) => {
    if (i >= 1 && i <= 9) return 2.85;   // deep NNW & rounded-corner cantilevered colonnade
    if (i === 10) return 2.55;           // ENE campus lawn colonnade
    if (i === 11) return 1.25;           // clean transition to SE end
    if (i === 0) return 1.15;            // clean transition to WSW service wall
    return 0.30;                         // flush dark charcoal base on SSE & WSW service sides
  });
  const groundCore = insetPoly(towerRing, groundInsetDists);
  extrudePoly(groundCore, 0.04, yColonnadeTop + 0.05, C.baseDark, true, false);

  // Ground-floor dark storefront glazing + slim mullions along ENE & NNW recessed lobby
  for (let i = 1; i <= 10; i++) {
    const a = groundCore[i], b = groundCore[(i + 1) % TN];
    const [, , L] = edgeNormal(a, b);
    if (L < 0.8) continue;
    const isMainEntry = (i === 3 || i === 4 || i === 9);
    edgeBox(a, b, 0.22, L - 0.22, 0.14, yColonnadeTop - 0.18, 0.02, 0.12, isMainEntry ? C.glassMain : C.glassDeep);
    // Warm lobby reception depth behind main NNW entrance doors
    if (i === 4) {
      edgeBox(a, b, L * 0.20, L * 0.78, 0.24, yColonnadeTop - 0.38, 0.13, 0.16, C.interiorWarm);
    }
    const bays = Math.max(1, Math.round(L / 2.5));
    for (let k = 0; k <= bays; k++) {
      const s = (k / bays) * L;
      edgeBox(a, b, Math.max(0, s - 0.06), Math.min(L, s + 0.06), 0.10, yColonnadeTop - 0.04, 0.02, 0.18, C.baseDark);
    }
  }

  // Bold dark-charcoal cylindrical colonnade columns (0.42 m radius — matching bagatelos_2.jpg & bagatelos_4.jpg)
  const colLine = insetPoly(towerRing, 0.85);
  const colEdgeConfigs = [
    { idx: 1, fracs: [0.55] },
    { idx: 3, fracs: [0.22, 0.86] },
    { idx: 4, fracs: [0.34, 0.88] },
    { idx: 6, fracs: [0.5] },
    { idx: 8, fracs: [0.65] },
    { idx: 9, fracs: [0.22, 0.56, 0.90] },
    { idx: 10, fracs: [0.20, 0.48, 0.76, 0.96] },
  ];
  for (const cfg of colEdgeConfigs) {
    const a = colLine[cfg.idx], b = colLine[(cfg.idx + 1) % TN];
    for (const f of cfg.fracs) {
      columnAt(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, yGround, yColonnadeTop + 0.08, 0.42, C.baseDark, 10);
    }
  }

  // =========================================================================
  // 3. CANTILEVERED LEVEL 2 DARK SPANDREL FASCIA & SOFFIT (y = 4.25..5.45 m)
  // =========================================================================
  extrudePoly(towerRing, yColonnadeTop, yL2FasciaTop, C.spandrelDark, true, true);
  for (let i = 0; i < TN; i++) {
    const a = towerRing[i], b = towerRing[(i + 1) % TN];
    const [, , L] = edgeNormal(a, b);
    edgeBox(a, b, 0, L, yColonnadeTop, yColonnadeTop + 0.13, 0.02, 0.09, C.fin);
    edgeBox(a, b, 0, L, yL2FasciaTop - 0.11, yL2FasciaTop + 0.02, 0.02, 0.09, C.fin);
  }

  // =========================================================================
  // 4. MAIN TOWER BODY — LEVELS 2 TO 8 (y = 5.45..30.30 m)
  // =========================================================================
  // Main glazed tower volume runs flush up to yL7Top on all faces
  extrudePoly(towerRing, yL2FasciaTop, yL7Top, C.glassMain, true, false);

  // Recessed shadow slot between Level 7 and Level 8:
  // Inset ONLY the barcode lab facades (edges 9-south, 10, 16) while keeping the north glass-lounge
  // curve (edges 0..8 and north half of 9) continuously flush from Level 2 to Level 8 (matching flad_1.jpg)!
  const revealInsetDists = towerRing.map((_, i) => {
    if (i === 10 || i === 11 || i === 16) return 0.46; // deep dark shadow recess above barcode bays
    return 0.04;                                       // stays flush behind north lounge glass
  });
  const revealRing = insetPoly(towerRing, revealInsetDists);
  extrudePoly(revealRing, yL7Top - 0.04, yRevealTop + 0.04, C.spandrelDark, true, false);
  // Crisp flush glass continuation over the north glass-lounge zone (edges 0..8 + first 9.2 m of edge 9) across the reveal band
  for (let i = 0; i <= 8; i++) {
    const a = towerRing[i], b = towerRing[(i + 1) % TN];
    const [, , L] = edgeNormal(a, b);
    edgeBox(a, b, 0, L, yL7Top - 0.04, yRevealTop + 0.04, -0.05, 0.02, C.glassDeep);
  }
  edgeBox(towerRing[9], towerRing[10], 0, 9.2, yL7Top - 0.04, yRevealTop + 0.04, -0.05, 0.02, C.glassDeep);

  // Level 8 continuous dark-glass + dense-fin crown (y = 26.21..30.30 m)
  extrudePoly(towerRing, yRevealTop, yRoofDeck, C.glassDeep, true, true);
  const parapetInner = insetPoly(towerRing, 0.55);
  extrudePoly(parapetInner, yRoofDeck - 0.02, yRoofDeck + 0.06, C.roofDeck, true, false);
  for (let i = 0; i < TN; i++) {
    const a = towerRing[i], b = towerRing[(i + 1) % TN];
    const [, , L] = edgeNormal(a, b);
    edgeBox(a, b, -0.02, L + 0.02, yRoofDeck, yParapet, -0.52, 0.04, C.glassDeep);
    edgeBox(a, b, -0.04, L + 0.04, yParapet - 0.22, yParapet + 0.08, -0.55, 0.11, C.finBright);
  }

  // =========================================================================
  // 5. FLOOR SPANDREL BANDS, NORTH FEATURE STAIRWELL & GLASS REFLECTION VARIATION
  // =========================================================================
  // Crisp dark-teal horizontal floor spandrels across ALL glazed curtain walls so all 8 stories read clearly
  for (let fl = 1; fl <= 5; fl++) {
    const ySp = yL2FasciaTop + fl * floorH;
    for (let i = 0; i <= 10; i++) {
      const a = towerRing[i], b = towerRing[(i + 1) % TN];
      const [, , L] = edgeNormal(a, b);
      edgeBox(a, b, 0, L, ySp - 0.30, ySp + 0.30, 0.02, 0.07, C.glassDeep);
      // Thin bright silver horizontal transom accent line
      edgeBox(a, b, 0, L, ySp - 0.04, ySp + 0.04, 0.07, 0.10, C.fin);
    }
    // WSW facade floor bands too
    {
      const a = towerRing[16], b = towerRing[0];
      const [, , L] = edgeNormal(a, b);
      edgeBox(a, b, 0, L, ySp - 0.30, ySp + 0.30, 0.02, 0.07, C.glassDeep);
      edgeBox(a, b, 0, L, ySp - 0.04, ySp + 0.04, 0.07, 0.10, C.fin);
    }
  }

  // Iconic warm interior feature stairwell visible behind the NNW Paseo curtain wall (edge 4, matching flad_2.jpg right!)
  {
    const a4 = towerRing[4], b4 = towerRing[5];
    const [, , L4] = edgeNormal(a4, b4);
    const st0 = L4 * 0.16, st1 = L4 * 0.58;
    for (let fl = 0; fl < 6; fl++) {
      const yA = yL2FasciaTop + fl * floorH + 0.34;
      const yB = yL2FasciaTop + (fl + 1) * floorH - 0.34;
      // Subtle muted warm interior stairwell wall tint
      edgeBox(a4, b4, st0, st1, yA, yB, 0.01, 0.04, C.interiorWarm);
      // Criss-crossing diagonal architectural stair flights inside the atrium
      const sL = fl % 2 === 0 ? st0 + 0.3 : st1 - 0.3;
      const sR = fl % 2 === 0 ? st1 - 0.3 : st0 + 0.3;
      edgeDiag(a4, b4, sL, yA + 0.15, sR, yB - 0.15, 0.32, 0.04, 0.08, C.stairFlight);
    }
    // Subtle sky-reflection glass sheen panels on alternating NE curved corner & NNW wave bays
    for (let i = 3; i <= 8; i++) {
      const a = towerRing[i], b = towerRing[(i + 1) % TN];
      const [, , L] = edgeNormal(a, b);
      for (let fl = 0; fl < 6; fl++) {
        if ((i + fl) % 2 === 1 && !(i === 4 && fl < 6)) {
          const yA = yL2FasciaTop + fl * floorH + 0.34;
          const yB = yL2FasciaTop + (fl + 1) * floorH - 0.34;
          edgeBox(a, b, 0.14, L - 0.14, yA, yB, 0.01, 0.05, C.glassReflect);
        }
      }
    }
  }

  // =========================================================================
  // 6. SIGNATURE GLASS-DOMINANT STAGGERED "BARCODE" FACADES (ENE & WSW)
  // =========================================================================
  // Closely tuned to flad_1.jpg, bagatelos_5.jpg, and mccarthy_hero.jpg:
  // Repeating 2.55 m module = [slim 0.96 m pearl-silver vertical panel strip (with staggered 1-2 floor glass cutouts)]
  // + [wider 1.59 m continuous blue-teal vision glass bay (with occasional 1-floor panel accent)].
  // Overall ~38% pearl-silver vertical panels, ~62% blue-teal vision glass — crisp, airy, modern!
  const stripPatterns = [
    [[0, 2], [3, 6]],   // slim vertical column: white on L2-3, glass L4, white L5-7
    [[1, 4], [5, 6]],   // glass L2, white L3-5, glass L6, white L7
    [[0, 3], [4, 6]],
    [[0, 1], [2, 5]],
    [[1, 3], [4, 6]],
    [[0, 2], [3, 5]],
    [[0, 4], [5, 6]],
    [[1, 5]],
    [[0, 2], [4, 6]],
    [[0, 3], [5, 6]],
    [[1, 4], [5, 6]],
    [[0, 1], [2, 6]],
    [[0, 3], [4, 5]],
    [[1, 3], [4, 6]],
    [[0, 2], [3, 6]],
    [[1, 5]],
    [[0, 4], [5, 6]],
    [[0, 2], [3, 5]],
  ];

  // Occasional staggered white accent panel in the wider glass bay (matches the playful barcode rhythm in bagatelos_5.jpg)
  const glassBayAccents = [
    [], [[4, 5]], [], [[1, 2]], [], [[3, 4]], [], [], [[2, 3]], [], [[5, 6]], [], [[0, 1]], [], [[4, 5]], [], [[2, 3]], [],
  ];

  function addBarcodeZone(a, b, sStart, sEnd, offset = 0) {
    const span = sEnd - sStart;
    if (span < 2.2) return;
    const modCount = Math.max(2, Math.round(span / 2.55));
    const modW = span / modCount;
    const stripW = modW * 0.40; // slim vertical white aluminum strip (~1.02 m)
    for (let k = 0; k < modCount; k++) {
      const m0 = sStart + k * modW;
      const mMid = m0 + stripW;
      const m1 = m0 + modW;
      const idx = (k + offset) % stripPatterns.length;
      // A. Slim vertical pearl-silver panel column
      for (const [f0, f1] of stripPatterns[idx]) {
        const yA = yL2FasciaTop + f0 * floorH + 0.04;
        const yB = yL2FasciaTop + f1 * floorH - 0.04;
        const col = (k + f0) % 4 === 0 ? C.panelMid : C.panelLight;
        edgeBox(a, b, m0 + 0.07, mMid - 0.07, yA, yB, 0.04, 0.16, col);
      }
      // B. Wider blue-teal glass bay (with subtle sky reflection + rare 1-floor panel accent)
      for (const [f0, f1] of glassBayAccents[idx]) {
        const yA = yL2FasciaTop + f0 * floorH + 0.04;
        const yB = yL2FasciaTop + f1 * floorH - 0.04;
        edgeBox(a, b, mMid + 0.08, m1 - 0.08, yA, yB, 0.04, 0.15, C.panelLight);
      }
      // Subtle sky-catching blue-teal glass sheen on upper floors of glass bays
      if (k % 2 === 0) {
        edgeBox(a, b, mMid + 0.09, m1 - 0.09, yL2FasciaTop + 3 * floorH + 0.34, yL2FasciaTop + 4 * floorH - 0.34, 0.01, 0.05, C.glassReflect);
      }
      // Crisp slender vertical mullions framing both the panel strip and glass bay
      edgeBox(a, b, m0 - 0.045, m0 + 0.045, yL2FasciaTop, yL7Top, 0.04, 0.19, C.fin);
      edgeBox(a, b, mMid - 0.045, mMid + 0.045, yL2FasciaTop, yL7Top, 0.04, 0.19, C.fin);
    }
    edgeBox(a, b, sEnd - 0.045, sEnd + 0.045, yL2FasciaTop, yL7Top, 0.04, 0.19, C.fin);
  }

  // ENE Campus Lawn facade (edges 9 and 10 running flush to seFlush!):
  // Edge 9 (23.97 m): first 9.2 m from NE curve (vertex 9) is full-height lounge glass; remaining 14.77 m is barcode.
  // Edge 10 (31.7 m): full flush length to SE corner is barcode!
  {
    const [, , L9] = edgeNormal(towerRing[9], towerRing[10]);
    const [, , L10] = edgeNormal(towerRing[10], towerRing[11]);
    addBarcodeZone(towerRing[9], towerRing[10], 9.2, L9 - 0.12, 0);
    addBarcodeZone(towerRing[10], towerRing[11], 0.12, L10 - 0.55, 6);
    // Clean slim corner frame at SE Duncan Hall edge (matching crisp glass-and-aluminum edge in flad_1.jpg)
    edgeBox(towerRing[10], towerRing[11], L10 - 0.55, L10, yColonnadeTop, yParapet, 0.02, 0.18, C.fin);
  }

  // WSW West Garage facade (edge 16: vertex 18 -> vertex 0, 44.18 m):
  {
    const [, , L16] = edgeNormal(towerRing[16], towerRing[0]);
    addBarcodeZone(towerRing[16], towerRing[0], 1.2, L16 - 1.2, 3);
    edgeBox(towerRing[16], towerRing[0], 0, 1.2, yL2FasciaTop, yParapet, 0.02, 0.18, C.panelMid);
  }

  // =========================================================================
  // 7. KNIFE-SLIM PROJECTING VERTICAL ANODIZED ALUMINUM FINS
  // =========================================================================
  // Tuned to flad_2.jpg, bagatelos_main.jpg, sjsu_exterior.jpg:
  // Slim 0.09 m width, 0.44 m projection, ~1.8–2.0 m spacing so deep blue-teal glass reads boldly between every fin!
  const fullFinEdges = [
    { idx: 0, s0: 0.4, s1: null, step: 2.05, depth: 0.38 },  // WSW north glass lounge wrap
    { idx: 1, s0: 0.2, s1: null, step: 1.75, depth: 0.44 },  // NW rounded corner seg 1
    { idx: 2, s0: 0.2, s1: null, step: 1.75, depth: 0.44 },  // NW rounded corner seg 2
    { idx: 3, s0: 0.3, s1: null, step: 1.95, depth: 0.44 },  // NNW undulating wave west
    { idx: 4, s0: 0.3, s1: null, step: 1.95, depth: 0.44 },  // NNW undulating wave east
    { idx: 5, s0: 0.2, s1: null, step: 1.65, depth: 0.46 },  // NE sweeping curve seg 1
    { idx: 6, s0: 0.2, s1: null, step: 1.65, depth: 0.46 },  // NE sweeping curve seg 2
    { idx: 7, s0: 0.2, s1: null, step: 1.65, depth: 0.46 },  // NE sweeping curve seg 3
    { idx: 8, s0: 0.2, s1: null, step: 1.65, depth: 0.46 },  // NE sweeping curve seg 4
    { idx: 9, s0: 0.3, s1: 9.0,  step: 1.85, depth: 0.42 },  // ENE north lounge glass wrap
  ];

  for (const cfg of fullFinEdges) {
    const a = towerRing[cfg.idx], b = towerRing[(cfg.idx + 1) % TN];
    const [nx, nz, L, tx, tz] = edgeNormal(a, b);
    const sStart = cfg.s0, sEnd = cfg.s1 != null ? Math.min(cfg.s1, L) : L - 0.2;
    const span = sEnd - sStart;
    if (span <= 0.1) continue;
    const count = Math.max(1, Math.round(span / cfg.step));
    for (let k = 0; k <= count; k++) {
      const s = sStart + (span * k) / count;
      finAt(a[0] + tx * s, a[1] + tz * s, nx, nz, yColonnadeTop, yParapet + 0.04, 0.09, 0.02, cfg.depth, C.fin);
    }
  }

  // Level 8 Crown Dense Vertical Fins along ENE & WSW barcode spans (continuous top crown matching flad_1.jpg)
  const crownFinEdges = [
    { idx: 9,  s0: 9.3, s1: null, step: 1.32 },
    { idx: 10, s0: 0.4, s1: null, step: 1.32 },
    { idx: 16, s0: 1.2, s1: null, step: 1.40 },
  ];
  for (const cfg of crownFinEdges) {
    const a = towerRing[cfg.idx], b = towerRing[(cfg.idx + 1) % TN];
    const [nx, nz, L, tx, tz] = edgeNormal(a, b);
    const sStart = cfg.s0, sEnd = cfg.s1 != null ? cfg.s1 : L - 0.4;
    const span = sEnd - sStart;
    const count = Math.max(2, Math.round(span / cfg.step));
    for (let k = 0; k <= count; k++) {
      const s = sStart + (span * k) / count;
      finAt(a[0] + tx * s, a[1] + tz * s, nx, nz, yRevealTop, yParapet + 0.04, 0.09, 0.02, 0.34, C.fin);
    }
  }

  // =========================================================================
  // 8. SOUTH / DUNCAN HALL SERVICE END (towerRing Edges 11..15)
  // =========================================================================
  for (let i = 11; i <= 15; i++) {
    const a = towerRing[i], b = towerRing[(i + 1) % TN];
    const [nx, nz, L, tx, tz] = edgeNormal(a, b);
    if (L < 0.5) continue;
    const isNotch = (i === 13); // recessed central stair/corridor notch
    if (isNotch) {
      edgeBox(a, b, 0.15, L - 0.15, yL2FasciaTop, yL7Top, 0.02, 0.10, C.glassDeep);
    } else {
      const col = (i === 11 || i === 15) ? C.panelMid : C.panelDark;
      edgeBox(a, b, 0.04, L - 0.04, yL2FasciaTop, yL7Top, 0.02, 0.12, col);
      for (let fl = 1; fl <= 5; fl++) {
        const ySp = yL2FasciaTop + fl * floorH;
        edgeBox(a, b, 0.04, L - 0.04, ySp - 0.09, ySp + 0.09, 0.12, 0.17, C.baseDark);
      }
    }
    if (i === 11 || i === 15) {
      const count = Math.max(2, Math.round(L / 1.8));
      for (let k = 0; k <= count; k++) {
        const s = (L * k) / count;
        finAt(a[0] + tx * s, a[1] + tz * s, nx, nz, yRevealTop, yParapet + 0.04, 0.09, 0.02, 0.30, C.fin);
      }
    }
  }

  // =========================================================================
  // 9. ROOFTOP SETBACK MECHANICAL SCREEN & LABORATORY EXHAUST STACKS
  // =========================================================================
  // Curved-corner horizontal-louvered silver screen set back ~4.0 m from the main tower hull,
  // topped by twin banks of lab fume-hood exhaust stacks (clearly seen in mccarthy_hero.jpg & flad_2.jpg right).
  const hullIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16];
  const hullRing = hullIndices.map(idx => towerRing[idx]);
  const mechOuter = insetPoly(hullRing, 4.0);
  const yMechBot = yRoofDeck;
  const yMechTop = yParapet + 3.65;

  extrudePoly(mechOuter, yMechBot, yMechTop, C.mechWall, true, false);

  for (let i = 0; i < mechOuter.length; i++) {
    const a = mechOuter[i], b = mechOuter[(i + 1) % mechOuter.length];
    const [, , L] = edgeNormal(a, b);
    if (L < 0.4) continue;
    // 4 horizontal louver shadow bands
    for (let k = 0; k < 4; k++) {
      const yl = yParapet + 0.45 + k * 0.74;
      edgeBox(a, b, 0, L, yl, yl + 0.22, 0.02, 0.11, C.mechLouver);
    }
    // Crisp top coping on mechanical screen
    edgeBox(a, b, -0.04, L + 0.04, yMechTop - 0.24, yMechTop + 0.08, -0.08, 0.15, C.finBright);
  }

  // Twin penthouse equipment blocks & two rows of 6 laboratory exhaust stacks (strobic fans)
  const angU = -30.5 * Math.PI / 180;
  const ux = Math.cos(angU), uz = Math.sin(angU);
  const vx = -uz, vz = ux; // +V points SSE
  const toLocal = (u, v) => [u * ux + v * vx, u * uz + v * vz];

  for (const vc of [-11.5, 9.5]) {
    const [bx, bz] = toLocal(-3.2, vc);
    const housing = new THREE.BoxGeometry(10.8, 1.45, 13.5);
    housing.rotateY(-angU);
    housing.translate(bx, yMechTop + 0.725, bz);
    push(housing, C.mechLouver);

    for (let s = 0; s < 6; s++) {
      const sv = vc - 5.2 + s * 2.08;
      const [sx, sz] = toLocal(-3.2, sv);
      columnAt(sx, sz, yMechTop + 1.3, yMechTop + 2.65, 0.54, C.stack, 8);
      columnAt(sx, sz, yMechTop + 2.65, yMechTop + 2.88, 0.58, C.stackTop, 8);
    }
  }

  // =========================================================================
  // 10. MERGE ALL PARTS INTO ONE DRAW CALL WITH FLAT FACE NORMALS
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

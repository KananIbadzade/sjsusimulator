// landmarks/isb.js: Interdisciplinary Science Building (ISB) — SJSU (OSM w1078071070, official opening 29 January 2024).
// Seen: SJSU web photos of 16 August 2023 (north-east corner and east wall, from the lawn and from below) and of
//   29 January 2024 (same corner, ground floor from close by), a street photo
//   from Paseo de San Carlos of 15 November 2022 (north face, looking south-east) and a drawn overhead view (roof, west and south walls).
// - East wall: grey metal panels and glass, shifted from floor to floor, a thin dark joint at each floor, a ribbed metal
//   skirt at the bottom. A wedge-shaped dark slot under the finned top band runs from the glass corner to the bend in the wall.
// - North face: blue glass with slim fins and a paler glass band at each floor, up to the roof edge.
// - Ground floor: thick grey metal columns at the corner, dark rectangular piers along the east wall, dark flat ceiling
//   with short light strips, glass set back behind the corner and a plain grey-brown wall beside it.
// - South wall (overhead only): light grey panels, a black top band and one dark glass slot.
// Measured (LiDAR, April 2020): floors 4.85 m apart, first upper floor at 6.4, roof deck 40.4, roof edge 41.85, roof screen
//   44.7, north roof unit 46.3, south roof box 44.0 with a 45.3 edge.
// Inferred: size and height of the two louvered roof boxes and of the ducts, west wall panel pattern, plain west base wall.
// From an earlier version, not checked again: columns and lobby of the north face, the low base at the south-east corner.
export default function interdisciplinaryScienceBuilding({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const y0 = building.base;

  // Exact 19-vertex OSM outer ring shifted into local coordinates around (cx, cz)
  const rawRing = building.rings[0].map(([x, z]) => [x - cx, z - cz]);
  const N = rawRing.length;

  // Upper tower ring (Levels 2..8): matches the exact OSM footprint everywhere except it trims the 1-story SE
  // ground-level bump (vertices 11->12->13->14) back to the flush ENE curtain-wall plane.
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
    glassMain: '#2d5870',       // blue vision glass
    glassDeep: '#223e4c',       // darker teal-charcoal spandrel / Level 8 / lobby glass
    glassBand: '#41708a',       // paler glass band at each floor
    panelLight: '#e2e6e9',      // crisp bright pearl-silver barcode vertical strips
    panelMid: '#bcc3cd',        // silver-grey metal panels
    panelSouth: '#c2c2be',      // light grey south wall and west base
    southBand: '#2b2b2a',       // black band at the top of the south wall
    fin: '#a5b0b8',             // anodized pewter-silver vertical fins (slim & refined)
    finBright: '#cfd6dc',       // crisp upper parapet coping & horizontal sill trim
    baseDark: '#333c43',        // dark charcoal colonnade columns, soffit & service base
    spandrelDark: '#203540',    // dark slot under the top band
    interiorWarm: '#baa270',    // warm lobby wall
    soffit: '#4c4d50',          // dark grey ceiling and piers of the ground floor
    column: '#7b7f84',          // grey metal columns
    lobbyWall: '#7e7771',       // grey-brown wall panels beside the entrance
    roofDeck: '#a39b95',        // taupe roof deck
    mechWall: '#9a9ba6',        // roof screen and equipment walls
    stack: '#8a949b',           // duct posts
    mechLouver: '#625f5c',      // dark louvered roof of the equipment boxes
    duct: '#b9b2a8',            // ducts beside the equipment boxes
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

  // --- Levels above building.base, from the LiDAR floors ---
  const yPlinthBot = -0.8;
  const yGround = 0.0;
  const yColonnadeTop = 4.25;              // Level 1 recessed colonnade / lobby ceiling
  const yL2FasciaTop = 5.2;                // Level 2 floor
  const floorH = 4.85;                     // Levels 2..8
  const yL7Top = yL2FasciaTop + 6 * floorH;// 34.3 m, Level 8 floor
  const yRevealTop = yL7Top + 1.2;         // top of the dark slot on the east wall
  const yRoofDeck = 39.17;                 // roof deck
  const yParapet = 40.62;                  // roof edge
  const glassEnd = 9.2;                    // length of the glass corner on edge 9; panels start after it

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
    if (i === 5 || i === 6) { edgeBox(a, b, 0, L, 0.05, yColonnadeTop, 0.02, 0.12, C.lobbyWall); continue; }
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

  // Round metal columns at the glass corner and the north face
  const colLine = insetPoly(towerRing, 0.85);
  const colEdgeConfigs = [
    { idx: 1, fracs: [0.55] },
    { idx: 3, fracs: [0.22, 0.86] },
    { idx: 4, fracs: [0.34, 0.88] },
    { idx: 6, fracs: [0.5] },
    { idx: 9, fracs: [0.3] },
  ];
  for (const cfg of colEdgeConfigs) {
    const a = colLine[cfg.idx], b = colLine[(cfg.idx + 1) % TN];
    for (const f of cfg.fracs) {
      columnAt(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, yGround, yColonnadeTop, 0.55, C.column, 14);
    }
  }

  // Dark rectangular piers with deep bays along the east wall
  for (const [i, s0] of [[9, glassEnd + 0.8], [10, 1.6]]) {
    const L = edgeNormal(towerRing[i], towerRing[i + 1])[2];
    for (let s = s0; s < L - 1.2; s += 4) edgeBox(towerRing[i], towerRing[i + 1], s, s + 1.2, 0, yColonnadeTop, -2.6, -0.15, C.soffit);
  }

  // =========================================================================
  // 3. LEVEL 2 FASCIA & SOFFIT
  // =========================================================================
  extrudePoly(towerRing, yColonnadeTop, yL2FasciaTop, C.glassBand, true, false);
  extrudePoly(towerRing, yColonnadeTop - 0.05, yColonnadeTop, C.soffit, false, true);
  for (const [i, s] of [[4, 3], [6, 0.8], [8, 0.8], [9, 2], [9, 5], [9, 8]]) edgeBox(towerRing[i], towerRing[i + 1], s, s + 0.1, yColonnadeTop - 0.07, yColonnadeTop - 0.04, -2, -1, C.panelLight);
  for (let i = 0; i < TN; i++) {
    const a = towerRing[i], b = towerRing[(i + 1) % TN];
    const [, , L] = edgeNormal(a, b);
    edgeBox(a, b, 0, L, yColonnadeTop, yColonnadeTop + 0.13, 0.02, 0.09, C.fin);
    edgeBox(a, b, 0, L, yL2FasciaTop - 0.11, yL2FasciaTop + 0.02, 0.02, 0.09, C.fin);
  }
  // Ribbed metal skirt below the panel walls (east and west)
  for (const [i, s0] of [[9, glassEnd], [10, 0], [16, 0]]) {
    const a = towerRing[i], b = towerRing[(i + 1) % TN];
    const [nx, nz, L, tx, tz] = edgeNormal(a, b);
    edgeBox(a, b, s0, L, yColonnadeTop - 0.03, yL2FasciaTop + 0.05, 0.02, 0.12, C.panelMid);
    for (let s = s0 + 0.4; s < L - 0.1; s += 0.8) finAt(a[0] + tx * s, a[1] + tz * s, nx, nz, yColonnadeTop - 0.03, yL2FasciaTop, 0.1, 0.12, 0.2, C.fin);
  }
  // Plain light base wall on the west side
  edgeBox(groundCore[16], groundCore[0], 0, edgeNormal(groundCore[16], groundCore[0])[2], yPlinthBot, yColonnadeTop - 0.02, 0.02, 0.12, C.panelSouth);

  // =========================================================================
  // 4. MAIN TOWER BODY — LEVELS 2 TO 8
  // =========================================================================
  // Main glazed tower volume runs flush up to yL7Top on all faces
  extrudePoly(towerRing, yL2FasciaTop, yL7Top, C.glassMain, true, false);

  // Dark slot under the top band: a wedge, deepest at the glass corner, that ends at the bend in the east wall (vertex 10)
  const [nx9, nz9, L9, tx9, tz9] = edgeNormal(towerRing[9], towerRing[10]);
  const slotOut = [towerRing[9][0] + tx9 * glassEnd, towerRing[9][1] + tz9 * glassEnd];
  const slotIn = [slotOut[0] - nx9 * 0.95, slotOut[1] - nz9 * 0.95];
  extrudePoly([...towerRing.slice(0, 10), slotOut, slotIn, ...towerRing.slice(10)], yL7Top, yRevealTop, C.glassMain, false, false);
  edgeBox(slotIn, towerRing[10], 0, L9 - glassEnd - 0.3, yL7Top, yRevealTop, -0.1, 0.03, C.spandrelDark);
  edgeBox(slotOut, towerRing[10], 0, L9 - glassEnd, yRevealTop - 0.08, yRevealTop, -0.94, -0.01, C.spandrelDark);

  // Level 8 glass, up to the roof deck, then the roof edge wall
  extrudePoly(towerRing, yRevealTop, yRoofDeck - 0.06, C.glassMain, true, true);
  const parapetInner = insetPoly(towerRing, 0.35);
  extrudePoly(parapetInner, yRoofDeck - 0.1, yRoofDeck, C.roofDeck, true, false);
  for (let i = 0; i < TN; i++) {
    const a = towerRing[i], b = towerRing[(i + 1) % TN];
    const [, , L] = edgeNormal(a, b);
    edgeBox(a, b, 0, L, yRoofDeck - 0.06, yParapet - 0.1, -0.35, 0, C.glassMain);
    edgeBox(a, b, -0.04, L + 0.04, yParapet - 0.12, yParapet, -0.4, 0.11, C.fin);
  }

  // =========================================================================
  // 5. PALER GLASS BAND AT EACH FLOOR OF THE NORTH GLASS (edges 0..8 and the first part of edge 9)
  // =========================================================================
  for (let fl = 1; fl <= 7; fl++) {
    const ySp = yL2FasciaTop + fl * floorH;
    for (let i = 0; i <= 9; i++) {
      const a = towerRing[i], b = towerRing[i + 1];
      const L = i === 9 ? glassEnd : edgeNormal(a, b)[2];
      edgeBox(a, b, 0, L, ySp - 0.95, ySp + 0.1, 0.01, 0.05, C.glassBand);
    }
  }

  // =========================================================================
  // 6. PANEL AND GLASS WALLS (ENE & WSW)
  // =========================================================================
  // One grey panel and one glass bay per module; the panel shifts a little from floor to floor, some bays have a narrow white strip.
  function addBarcodeZone(a, b, sStart, sEnd, offset = 0) {
    const modCount = Math.round((sEnd - sStart) / 2.55);
    const modW = (sEnd - sStart) / modCount;
    for (let fl = 0; fl < 6; fl++) {
      const yA = yL2FasciaTop + fl * floorH, yB = yA + floorH;
      for (let k = 0; k < modCount; k++) {
        const h = (k * 7 + fl * 5 + offset * 3 + (k * fl) % 4) % 11;
        const m0 = sStart + k * modW + (h % 3) * 0.32;
        edgeBox(a, b, m0, m0 + modW * 0.42, yA, yB, 0.02, 0.14, C.panelMid);
        if (h % 4 === 2) edgeBox(a, b, m0 + modW * 0.54, m0 + modW * 0.54 + 0.36, yA, yB, 0.02, 0.15, C.panelLight);
      }
      // Thin dark joint at each floor, over panels and glass
      edgeBox(a, b, sStart, sEnd, yB - 0.08, yB + 0.08, 0.02, 0.17, C.baseDark);
    }
  }

  // East: edge 9 after the glass corner, then edge 10 to the south-east corner
  {
    const [, , L10] = edgeNormal(towerRing[10], towerRing[11]);
    addBarcodeZone(towerRing[9], towerRing[10], glassEnd, L9, 0);
    addBarcodeZone(towerRing[10], towerRing[11], 0, L10 - 0.3, 6);
    edgeBox(towerRing[10], towerRing[11], L10 - 0.3, L10, yColonnadeTop, yParapet, 0.02, 0.18, C.fin);
  }

  // West (edge 16: vertex 18 -> vertex 0)
  {
    const [, , L16] = edgeNormal(towerRing[16], towerRing[0]);
    addBarcodeZone(towerRing[16], towerRing[0], 0.3, L16 - 0.1, 3);
    edgeBox(towerRing[16], towerRing[0], 0, 0.3, yL2FasciaTop, yParapet, 0.02, 0.18, C.fin);
  }

  // =========================================================================
  // 7. KNIFE-SLIM PROJECTING VERTICAL ANODIZED ALUMINUM FINS
  // =========================================================================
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
    for (let k = 0; k < count + (cfg.s1 ? 1 : 0); k++) { // one fin where two edges meet
      const s = sStart + (span * k) / count;
      finAt(a[0] + tx * s, a[1] + tz * s, nx, nz, yColonnadeTop, yParapet + 0.04, 0.09, 0.02, cfg.depth, C.fin);
    }
  }

  // Level 8 Crown Dense Vertical Fins along ENE & WSW barcode spans
  const crownFinEdges = [
    { idx: 9,  s0: 9.3, s1: null, step: 1.32 },
    { idx: 10, s0: 0.4, s1: null, step: 1.32, y: yL7Top + 0.1 },
    { idx: 16, s0: 0.6, s1: null, step: 1.40, y: yL7Top + 0.1 },
  ];
  for (const cfg of crownFinEdges) {
    const a = towerRing[cfg.idx], b = towerRing[(cfg.idx + 1) % TN];
    const [nx, nz, L, tx, tz] = edgeNormal(a, b);
    const sStart = cfg.s0, sEnd = cfg.s1 != null ? cfg.s1 : L - 0.4;
    const span = sEnd - sStart;
    const count = Math.max(2, Math.round(span / cfg.step));
    for (let k = 0; k <= count; k++) {
      const s = sStart + (span * k) / count;
      finAt(a[0] + tx * s, a[1] + tz * s, nx, nz, cfg.y || yRevealTop, yParapet + 0.04, 0.09, 0.02, 0.34, C.fin);
    }
  }

  // =========================================================================
  // 8. SOUTH / DUNCAN HALL SERVICE END (towerRing Edges 11..15)
  // =========================================================================
  for (let i = 11; i <= 15; i++) {
    const a = towerRing[i], b = towerRing[(i + 1) % TN];
    const [, , L] = edgeNormal(a, b);
    if (i >= 12 && i <= 14) { // the dark glass slot
      edgeBox(a, b, 0, L, yPlinthBot, yParapet - 0.12, 0.02, 0.10, C.glassDeep);
      continue;
    }
    edgeBox(a, b, 0, L, yPlinthBot, yL7Top, 0.02, 0.12, C.panelSouth);
    edgeBox(a, b, 0, L, yL7Top, yParapet - 0.12, 0.02, 0.10, C.southBand);
    for (let y = yL2FasciaTop; y < yL7Top - 1; y += floorH / 3) edgeBox(a, b, 0, L, y - 0.03, y + 0.03, 0.12, 0.14, C.mechWall);
  }

  // =========================================================================
  // 9. ROOF: SCREEN WALL (open to the south), EQUIPMENT BOXES
  // =========================================================================
  // Campus frame (u, v) and world level -> local
  const at = (u, v) => [0.8585 * u + 0.5128 * v - cx, -0.5128 * u + 0.8585 * v - cz];
  const roofBox = (u0, u1, v0, v1, top, col, bot = yRoofDeck + y0) => extrudePoly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], bot - y0, top - y0, col, true, bot > yRoofDeck + y0);
  const arc = (u, v, r, a0) => [0, 1, 2, 3, 4, 5].map(k => at(u + r * Math.cos(a0 + k * Math.PI / 10), v + r * Math.sin(a0 + k * Math.PI / 10)));
  const screen = [at(-258.2, 156.7), at(-259.6, 156.7), ...arc(-254.9, 112.3, 4.7, Math.PI), ...arc(-241.6, 111.4, 3.8, -Math.PI / 2), at(-237.8, 156.7), at(-241.6, 156.7)];
  for (let i = 0; i < screen.length - 1; i++) {
    const a = screen[i], b = screen[i + 1], L = edgeNormal(a, b)[2];
    edgeBox(a, b, -0.05, L + 0.05, yRoofDeck, 44.6 - y0, -0.13, 0.13, C.mechWall);
    edgeBox(a, b, -0.05, L + 0.05, 44.58 - y0, 44.7 - y0, -0.17, 0.17, C.finBright);
  }
  // North unit and the plain south box, each with a raised edge
  for (const [u0, u1, v0, v1, top, edge] of [[-255.4, -248.3, 112.4, 118, 46.2, 46.4], [-255.3, -247.1, 156.8, 161.5, 44, 45.3]]) {
    roofBox(u0, u1, v0, v1, top, C.panelSouth);
    for (const [p, q, r, t] of [[u0, u1, v0, v0 + 0.2], [u0, u1, v1 - 0.2, v1], [u0, u0 + 0.2, v0, v1], [u1 - 0.2, u1, v0, v1]]) roofBox(p, q, r, t, edge, C.panelSouth, top - 0.05);
  }
  // Two louvered boxes with a lower link between them, and the ducts at their sides
  roofBox(-255.6, -244, 130, 139.5, 43.6, C.mechLouver);
  for (const [v0, v1] of [[118, 130], [139.5, 151.3]]) {
    roofBox(-256.2, -243.4, v0, v1, 46.1, C.mechWall);
    roofBox(-256.3, -243.3, v0 - 0.1, v1 + 0.1, 46.3, C.mechLouver, 46.1);
    roofBox(-250, -249.6, v0, v1, 46.36, C.duct, 46.2);
    for (const [u0, u1] of [[-258, -256.9], [-242.7, -241.6]]) {
      roofBox(u0, u1, v0 + 0.5, v1 - 0.5, 43.9, C.duct, 43.1);
      for (const v of [v0 + 0.7, (v0 + v1) / 2, v1 - 0.9]) roofBox(u0 + 0.4, u0 + 0.6, v, v + 0.2, 43.2, C.stack);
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

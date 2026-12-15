// landmarks/student_union.js: Diaz Compean Student Union (SU) — OSM w25774831.
// Researched from Perkins&Will architectural photos (2017 expansion + 1969 Ernest Kump brutalist core):
// 1. Original 1969 Ernest Kump cast-concrete brutalist square hall (67m x 67m, 6 rhythmic pier bays per side,
//    paired vertical columns, stepped cantilevered concrete roof beams with open sunlit clerestory loggia,
//    recessed glass & crisp white architectural panels, corner terrace balconies, and central pitched atrium skylights).
// 2. Sweeping curved West Expansion Wing along 7th St Paseo / Plaza (deeply recessed ground-floor glass curtain wall,
//    cantilevered silver-white lower canopy, finely dappled perforated aluminum 2nd-floor scrim, dramatic overhanging
//    aluminum roof visor & west C-frame entrance nose, plus NW warm cast-concrete box & cantilevered glass lounge).
// 3. Neutral 2-story glass atrium buffer connectors (north & south) with broad concrete plaza entry steps.
// 4. Iconic 25m perforated aluminum Student Union Beacon Tower at the south plaza entrance (wrapping w1460567278),
//    with east-side vertical silver C-spine, 3-sided dappled perforated screen, open clerestory, and cantilevered cap.
// 5. East Expansion Wing along 9th St / East Plaza (silver-white C-frame, perforated screen, recessed glass & doors,
//    Spartan Blue "Student Union Theater" plaza monument wall, and open diagonal exterior terrace staircase).
export default function studentUnion({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;

  // Campus-grid alignment derived from Kump NNW bay edge (-30.62 deg -> mesh.rotation.y = +30.62 deg).
  // Local +X (u) = ENE (-30.62 deg), local +Z (v) = SSE (+59.38 deg).
  const ry = 0.5344;

  // Natural Silicon Valley daylight palette grounded in Perkins&Will exterior photos
  const C = {
    kump: '#bbb4a6',        // 1969 Kump cast-in-place warm grey brutalist concrete
    kumpDark: '#999284',    // deeper concrete pier reveals & haunch underside
    kumpSoffit: '#857f73',  // shadowed underside of cantilevered concrete roof beams
    kumpPanel: '#e7e9e8',   // crisp white architectural cladding panels inside Kump bays
    alum: '#e1e6ea',        // brushed silver-white aluminum C-frames & cantilevered canopies
    alumTrim: '#c3ccd3',    // secondary aluminum fascia / cassette ribs / railings
    alumSoffit: '#aab4bc',  // shaded underside of cantilevered aluminum canopies
    scrimBase: '#d4dce2',   // perforated aluminum rainscreen base sheet
    scrimLight: '#b8c3cc',  // light dappled perforation tone
    scrimMid: '#919fa9',    // medium dappled perforation tone
    scrimDark: '#697885',   // deep dappled perforation tone
    scrimBack: '#374754',   // dark recessed glass backing behind perforated screen
    westConc: '#aba090',    // warm taupe cast-concrete shear volume on NW wing
    westConcLine: '#8d8375',// architectural concrete form reveal strips
    glass: palette.glass || '#3d5364',
    glassDark: '#2b404f',   // deep shadowed ground-floor curtain wall glass
    glassBright: '#4f6d82', // sunlit reflective upper glass accent
    mullion: '#596670',     // dark anodized aluminum mullions
    doorFrame: '#d2d9df',   // brushed aluminum entry door frames
    plinth: '#c5beb2',      // ground plinth, retaining walls, planters
    steps: '#d5cfc4',       // concrete plaza entry steps
    roof: '#b3b1ab',        // flat roof deck membrane
    roofMech: '#c6c9cc',    // rooftop mechanical screens & penthouses
    skyFrame: '#e4e8ec',    // central atrium skylight frames
    skyGlass: '#7ba3be',    // sunlit atrium skylight glass
    spartanBlue: '#0055a2', // Student Union Theater monument sign band
    signText: '#f2f5f8',    // crisp lettering bar accent
  };

  const parts = [];
  const push = (g, col) => parts.push(paint(g, col, col === C.glassDark ? 0.46 : col === C.glass ? 0.22 : 0));

  // Axis-aligned box in local (u, y, v)
  const box = (u0, u1, yb, yt, v0, v1, col) => {
    const w = u1 - u0, h = yt - yb, d = v1 - v0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    push(new THREE.BoxGeometry(w, h, d).translate((u0 + u1) / 2, (yb + yt) / 2, (v0 + v1) / 2), col);
  };

  // Vertical extruded polygon from local (u, v) ring
  const prism = (uvPts, yb, yt, col) => {
    const shape = new THREE.Shape();
    uvPts.forEach(([u, v], i) => (i === 0 ? shape.moveTo(u, -v) : shape.lineTo(u, -v)));
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yt - yb, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yb, 0);
    push(g, col);
  };

  // Oriented box along horizontal segment (u0,v0) -> (u1,v1).
  // Right-hand outward normal n = (-dv/L, du/L) in (u,v) plan (points +v for +u edge).
  const segBox = (u0, v0, u1, v1, yb, yt, thick, offN, col, padEnds = 0) => {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv);
    if (L < 0.05 || yt - yb <= 0.005 || thick <= 0.005) return;
    const nx = -dv / L, nz = du / L;
    const cu = (u0 + u1) / 2 + nx * offN, cv = (v0 + v1) / 2 + nz * offN;
    const ang = Math.atan2(-dv, du);
    const g = new THREE.BoxGeometry(L + padEnds * 2, yt - yb, thick);
    g.rotateY(ang);
    g.translate(cu, (yb + yt) / 2, cv);
    push(g, col);
  };

  // Deterministic pseudo-random hash in [0, 1)
  const h2 = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Finely dappled perforated aluminum rainscreen along segment (u0,v0) -> (u1,v1) facing outward along n = (-dv/L, du/L).
  // Uses compact horizontal perforated strips & soft-contrast foliage-dapple clusters so it reads as delicate perforated
  // metal mesh at 15-60 m (matching pw_01, pw_02, pw_04, pw_06, pw_09) while keeping triangle count well under budget!
  function addScrimSeg(u0, v0, u1, v1, yb, yt, offN, seed = 0, rows = 4, colStep = 1.45) {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv);
    if (L < 0.5) return;
    const H = yt - yb;
    const nx = -dv / L, nz = du / L;
    const ang = Math.atan2(-dv, du);

    // Main perforated silver-white sheet + top/bottom cassette rails
    segBox(u0, v0, u1, v1, yb, yt, 0.12, offN, C.scrimBase, 0.05);
    segBox(u0, v0, u1, v1, yb, yb + 0.12, 0.16, offN + 0.02, C.alumTrim, 0.05);
    segBox(u0, v0, u1, v1, yt - 0.12, yt, 0.16, offN + 0.02, C.alumTrim, 0.05);

    // Subtle cassette panel seams (vertical every ~3.2m + 1 horizontal mid-seam on tall panels)
    const nPanels = Math.max(1, Math.round(L / 3.2));
    for (let p = 1; p < nPanels; p++) {
      const t = p / nPanels;
      const g = new THREE.BoxGeometry(0.06, H - 0.18, 0.06);
      g.rotateY(ang);
      g.translate(u0 + du * t + nx * (offN + 0.05), (yb + yt) / 2, v0 + dv * t + nz * (offN + 0.05));
      push(g, C.alumTrim);
    }

    // Organic foliage-dappled perforation texture: fine horizontal/square clusters in 3 soft tonal steps
    const cols = Math.max(3, Math.round(L / colStep));
    const cellW = L / cols, cellH = (H - 0.28) / rows;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        // Multi-frequency organic wave mimics tree-canopy perforation pattern in Perkins&Will photos
        const uGlob = (c + seed * 5.3) * 0.52;
        const vGlob = r * 0.85;
        const wave = 0.5 + 0.32 * Math.sin(uGlob + Math.cos(vGlob * 1.4)) + 0.18 * Math.cos(uGlob * 2.1 - vGlob * 1.7);
        const rnd = h2(c + seed * 19, r + seed * 11);
        const score = wave * 0.65 + rnd * 0.35;
        if (score < 0.36) continue;
        const col = score > 0.72 ? C.scrimDark : score > 0.54 ? C.scrimMid : C.scrimLight;
        const pw = cellW * (0.58 + 0.34 * h2(c + 7, r + seed));
        const ph = cellH * (0.42 + 0.38 * h2(r + 13, c + seed));
        const jitU = (h2(c + 2, r + 9) - 0.5) * cellW * 0.22;
        const t = (c + 0.5) / cols + jitU / L;
        if (t < 0.03 || t > 0.97) continue;
        const pu = u0 + du * t + nx * (offN + 0.08);
        const pv = v0 + dv * t + nz * (offN + 0.08);
        const py = yb + 0.14 + (r + 0.5) * cellH;
        const g = new THREE.BoxGeometry(pw, ph, 0.03);
        g.rotateY(ang);
        g.translate(pu, py, pv);
        push(g, col);
      }
    }
  }

  // Curtain wall glazing with vertical aluminum mullions & horizontal transoms along (u0,v0) -> (u1,v1)
  function addCurtainWall(u0, v0, u1, v1, yb, yt, offN, bayW = 3.0, transoms = 1, glassCol = C.glass) {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv);
    if (L < 0.4) return;
    const nx = -dv / L, nz = du / L;
    const ang = Math.atan2(-dv, du);
    segBox(u0, v0, u1, v1, yb, yt, 0.22, offN, glassCol, 0.04);
    const nBays = Math.max(1, Math.round(L / bayW));
    for (let i = 0; i <= nBays; i++) {
      const t = i / nBays;
      const g = new THREE.BoxGeometry(0.10, yt - yb, 0.10);
      g.rotateY(ang);
      g.translate(u0 + du * t + nx * (offN + 0.13), (yb + yt) / 2, v0 + dv * t + nz * (offN + 0.13));
      push(g, C.mullion);
    }
    for (let k = 1; k <= transoms; k++) {
      const ty = yb + ((yt - yb) * k) / (transoms + 1);
      segBox(u0, v0, u1, v1, ty - 0.05, ty + 0.05, 0.10, offN + 0.13, C.mullion, 0.02);
    }
  }

  // =========================================================================
  // 1. ORIGINAL 1969 ERNEST KUMP BRUTALIST MAIN HALL
  //    Footprint: u in [0.4, 67.6] (67.2m), v in [-33.6, 33.7] (67.3m), H = 18.7m
  //    6 structural bays (~9.6m module) per side, paired concrete piers,
  //    stepped cantilevered roof girders with open sunlit clerestory loggia!
  // =========================================================================
  const kU0 = 0.4, kU1 = 67.6, kV0 = -33.6, kV1 = 33.7;
  const kPiersU = [5.2, 14.5, 24.2, 34.0, 43.8, 53.5, 62.8];
  const kPiersV = [-28.8, -19.4, -9.7, 0.0, 9.7, 19.4, 28.8];

  // Ground plinth sunk 1.0m below building.base
  prism([
    [kU0 + 4.8, kV0], [kU1 - 4.8, kV0], [kU1 - 4.8, kV0 + 4.8], [kU1, kV0 + 4.8],
    [kU1, kV1 - 4.8], [kU1 - 4.8, kV1 - 4.8], [kU1 - 4.8, kV1], [kU0 + 4.8, kV1],
    [kU0 + 4.8, kV1 - 4.8], [kU0, kV1 - 4.8], [kU0, kV0 + 4.8], [kU0 + 4.8, kV0 + 4.8],
  ], -1.0, 0.35, C.plinth);

  // Enclosed interior building mass (recessed ~3.2m inside the cantilevered concrete overhang)
  const inU0 = 3.8, inU1 = 64.2, inV0 = -30.2, inV1 = 30.3;
  box(inU0 + 0.4, inU1 - 0.4, 0.35, 5.0, inV0 + 0.4, inV1 - 0.4, C.glassDark);
  box(inU0 - 0.35, inU1 + 0.35, 4.9, 5.45, inV0 - 0.35, inV1 + 0.35, C.kump);
  box(inU0 - 0.35, inU1 + 0.35, 9.0, 9.45, inV0 - 0.35, inV1 + 0.35, C.kump);
  box(inU0 - 0.35, inU1 + 0.35, 12.6, 13.35, inV0 - 0.35, inV1 + 0.35, C.kump);
  box(inU0 + 0.3, inU1 - 0.3, 5.45, 12.6, inV0 + 0.3, inV1 - 0.3, C.glassDark);

  // Kump bay infill facades (matching pw_06.jpg crisp white cladding + dark corner glass bays & pw_02.jpg)
  for (let i = 0; i < 6; i++) {
    const bu0 = kPiersU[i] + 0.85, bu1 = kPiersU[i + 1] - 0.85;
    const bv0 = kPiersV[i] + 0.85, bv1 = kPiersV[i + 1] - 0.85;

    // NNW facade (v = inV0)
    addCurtainWall(bu1, inV0, bu0, inV0, 0.35, 4.9, 0.15, 2.8, 1, C.glassDark);
    if (i === 0 || i === 5) {
      const mid = (bu0 + bu1) / 2;
      box(bu0, mid, 5.45, 12.6, inV0 - 0.25, inV0 + 0.15, C.kumpPanel);
      addCurtainWall(bu1, inV0, mid, inV0, 5.45, 12.6, 0.18, 2.4, 2, C.glass);
    } else if (i % 2 === 1) {
      box(bu0 + 0.2, bu1 - 0.2, 5.45, 12.6, inV0 - 0.25, inV0 + 0.15, C.kumpPanel);
      addCurtainWall(bu1 - 1.2, inV0, bu0 + 1.2, inV0, 6.2, 8.6, 0.28, 2.2, 0, C.glass);
    } else {
      addCurtainWall(bu1, inV0, bu0, inV0, 5.45, 12.6, 0.18, 2.6, 2, C.glass);
    }

    // SSE facade (v = inV1)
    addCurtainWall(bu0, inV1, bu1, inV1, 0.35, 4.9, 0.15, 2.8, 1, C.glassDark);
    if (i === 0 || i === 5) {
      const mid = (bu0 + bu1) / 2;
      box(mid, bu1, 5.45, 12.6, inV1 - 0.15, inV1 + 0.25, C.kumpPanel);
      addCurtainWall(bu0, inV1, mid, inV1, 5.45, 12.6, 0.18, 2.4, 2, C.glass);
    } else if (i % 2 === 0) {
      box(bu0 + 0.2, bu1 - 0.2, 5.45, 12.6, inV1 - 0.15, inV1 + 0.25, C.kumpPanel);
      addCurtainWall(bu0 + 1.2, inV1, bu1 - 1.2, inV1, 9.6, 12.1, 0.28, 2.2, 0, C.glass);
    } else {
      addCurtainWall(bu0, inV1, bu1, inV1, 5.45, 12.6, 0.18, 2.6, 2, C.glass);
    }

    // ENE facade (u = inU1; bays 0..3 open to East Plaza as in pw_06.jpg!)
    if (i < 4) {
      addCurtainWall(inU1, bv1, inU1, bv0, 0.35, 4.9, 0.15, 2.8, 1, C.glassDark);
      if (i === 0) {
        box(inU1 - 0.15, inU1 + 0.28, 5.45, 12.6, bv0 + 2.3, bv1 - 0.1, C.kumpPanel);
        addCurtainWall(inU1, bv0 + 2.3, inU1, bv0, 5.45, 12.6, 0.22, 2.0, 2, C.glass);
      } else if (i === 1) {
        box(inU1 - 0.15, inU1 + 0.28, 5.45, 12.6, bv0 + 0.2, bv1 - 1.9, C.kumpPanel);
        addCurtainWall(inU1, bv1, inU1, bv1 - 1.9, 5.45, 12.6, 0.22, 1.8, 2, C.glass);
      } else {
        addCurtainWall(inU1, bv1, inU1, bv0, 5.45, 12.6, 0.18, 2.6, 2, C.glass);
      }
    }

    // WSW facade (u = inU0; bays 0 & 5 exposed beside glass atrium connectors as in pw_02.jpg!)
    if (i === 0 || i === 5) {
      addCurtainWall(inU0, bv0, inU0, bv1, 0.35, 4.9, 0.15, 2.6, 1, C.glassDark);
      addCurtainWall(inU0, bv0, inU0, bv1, 5.45, 12.6, 0.18, 2.6, 2, C.glass);
      // 2nd-level concrete terrace balcony & sleek silver guard rail visible on right side of pw_02.jpg!
      if (i === 5) {
        box(inU0 - 2.6, inU0, 5.1, 5.65, bv0 - 0.4, bv1 + 0.4, C.kump);
        box(inU0 - 2.55, inU0 - 2.45, 5.65, 6.75, bv0 - 0.3, bv1 + 0.3, C.alumTrim);
      }
    }
  }

  // Monumental Kump Paired Vertical Piers & Stepped Cantilevered Roof Beams (pw_02.jpg, pw_06.jpg)
  const beamBot = 15.6, beamTop = 18.6, fasciaBot = 16.4;

  // NNW & SSE pier lines (7 stations along u)
  for (let i = 0; i < kPiersU.length; i++) {
    const u = kPiersU[i];
    for (const sgn of [-1, 1]) {
      const pvOuter = sgn < 0 ? kV0 + 1.1 : kV1 - 1.1;
      const pvInner = sgn < 0 ? inV0 - 0.1 : inV1 + 0.1;
      const vMin = Math.min(pvOuter, pvInner), vMax = Math.max(pvOuter, pvInner);
      // Sleeker paired brutalist vertical pier fins with crisp 0.36m shadow reveal groove
      box(u - 0.85, u - 0.18, -0.8, beamTop + 0.15, vMin, vMax, C.kump);
      box(u + 0.18, u + 0.85, -0.8, beamTop + 0.15, vMin, vMax, C.kump);
      box(u - 0.18, u + 0.18, -0.8, beamTop - 0.3, vMin + 0.32, vMax - 0.32, C.kumpDark);
      // Stepped proud cantilevered roof girder projecting boldly past the fascia (pw_06.jpg skyline!)
      const tipV0 = sgn < 0 ? kV0 - 0.45 : inV1 - 1.2;
      const tipV1 = sgn < 0 ? inV0 + 1.2 : kV1 + 0.45;
      box(u - 0.95, u + 0.95, beamBot, beamTop + 0.2, tipV0, tipV1, C.kump);
      // Underside stepped concrete bracket haunch
      const hV0 = sgn < 0 ? kV0 + 0.35 : inV1 - 0.4;
      const hV1 = sgn < 0 ? inV0 + 0.4 : kV1 - 0.35;
      box(u - 0.72, u + 0.72, 13.4, beamBot, hV0, hV1, C.kumpDark);
    }
  }

  // ENE & WSW pier lines (7 stations along v)
  for (let i = 0; i < kPiersV.length; i++) {
    const v = kPiersV[i];
    for (const sgn of [-1, 1]) {
      const eastJoin = sgn > 0 && v > 8;
      const westJoin = sgn < 0 && v > -18 && v < 18;
      const puOuter = sgn < 0 ? kU0 + 1.1 : kU1 - 1.1;
      const puInner = sgn < 0 ? inU0 - 0.1 : inU1 + 0.1;
      const uMin = Math.min(puOuter, puInner), uMax = Math.max(puOuter, puInner);
      const pierBot = eastJoin || westJoin ? 10.6 : -0.8;
      box(uMin, uMax, pierBot, beamTop + 0.15, v - 0.85, v - 0.18, C.kump);
      box(uMin, uMax, pierBot, beamTop + 0.15, v + 0.18, v + 0.85, C.kump);
      box(uMin + 0.32, uMax - 0.32, pierBot, beamTop - 0.3, v - 0.18, v + 0.18, C.kumpDark);

      // Stepped proud cantilevered concrete roof girder
      const tipU0 = sgn < 0 ? kU0 - 0.45 : inU1 - 1.2;
      const tipU1 = sgn < 0 ? inU0 + 1.2 : kU1 + 0.45;
      box(tipU0, tipU1, beamBot, beamTop + 0.2, v - 0.95, v + 0.95, C.kump);
      const hU0 = sgn < 0 ? kU0 + 0.35 : inU1 - 0.4;
      const hU1 = sgn < 0 ? inU0 + 0.4 : kU1 - 0.35;
      box(hU0, hU1, 13.4, beamBot, v - 0.72, v + 0.72, C.kumpDark);
    }
  }

  // Continuous perimeter cantilevered concrete fascia beams (leaving open 3.05m sunlit clerestory gap!)
  box(kU0 + 4.0, kU1 - 4.0, fasciaBot, beamTop, kV0 - 0.05, kV0 + 1.35, C.kump);
  box(kU0 + 4.0, kU1 - 4.0, fasciaBot, beamTop, kV1 - 1.35, kV1 + 0.05, C.kump);
  box(kU0 - 0.05, kU0 + 1.35, fasciaBot, beamTop, kV0 + 4.0, kV1 - 4.0, C.kump);
  box(kU1 - 1.35, kU1 + 0.05, fasciaBot, beamTop, kV0 + 4.0, kV1 - 4.0, C.kump);

  // Shaded soffit strip under perimeter concrete beams
  box(kU0 + 4.2, kU1 - 4.2, fasciaBot - 0.25, fasciaBot, kV0 + 0.1, kV0 + 1.45, C.kumpSoffit);
  box(kU0 + 4.2, kU1 - 4.2, fasciaBot - 0.25, fasciaBot, kV1 - 1.45, kV1 - 0.1, C.kumpSoffit);
  box(kU0 + 0.1, kU0 + 1.45, fasciaBot - 0.25, fasciaBot, kV0 + 4.2, kV1 - 4.2, C.kumpSoffit);
  box(kU1 - 1.45, kU1 - 0.1, fasciaBot - 0.25, fasciaBot, kV0 + 4.2, kV1 - 4.2, C.kumpSoffit);

  // Corner concrete notch transitions linking perimeter beams
  for (const [cu, cv] of [[kU0 + 2.6, kV0 + 2.6], [kU1 - 2.6, kV0 + 2.6], [kU0 + 2.6, kV1 - 2.6], [kU1 - 2.6, kV1 - 2.6]]) {
    box(cu - 2.1, cu + 2.1, fasciaBot, beamTop, cv - 2.1, cv + 2.1, C.kump);
    box(cu - 1.9, cu + 1.9, 13.6, fasciaBot, cv - 1.9, cv + 1.9, C.kumpDark);
  }

  // Kump inner roof deck & iconic pitched white-framed central atrium skylights (visible in pw_06.jpg!)
  box(inU0 + 1.8, inU1 - 1.8, 13.35, 14.3, inV0 + 1.8, inV1 - 1.8, C.roof);
  box(inU0 + 1.2, inU1 - 1.2, 14.3, 15.5, inV0 + 1.2, inV0 + 8.8, C.kump);
  box(inU0 + 1.2, inU1 - 1.2, 14.3, 15.5, inV1 - 8.8, inV1 - 1.2, C.kump);
  box(inU0 + 1.2, inU0 + 8.8, 14.3, 15.5, inV0 + 8.8, inV1 - 8.8, C.kump);
  box(inU1 - 8.8, inU1 - 1.2, 14.3, 15.5, inV0 + 8.8, inV1 - 8.8, C.kump);

  // Three pitched triangular atrium skylight ridges with crisp white ribs & blue sky-lit glass
  for (let s = 0; s < 3; s++) {
    const su0 = 16.2 + s * 12.0, su1 = su0 + 10.4;
    const sv0 = -15.2, sv1 = 15.2;
    const g = new THREE.CylinderGeometry(0.15, 5.2, 3.8, 4, 1);
    g.rotateY(Math.PI / 4);
    g.scale(1.0, 1.0, (sv1 - sv0) / 7.4);
    g.translate((su0 + su1) / 2, 14.3 + 1.9, (sv0 + sv1) / 2);
    push(g, C.skyFrame);
    // Tinted skylight glazing slopes slightly proud
    box(su0 + 1.8, su1 - 1.8, 14.5, 16.5, sv0 + 2.2, sv1 - 2.2, C.skyGlass);
    box(su0 + 4.9, su0 + 5.5, 16.5, 18.2, sv0 + 1.8, sv1 - 1.8, C.skyFrame);
  }

  // =========================================================================
  // 2. SWEEPING CURVED WEST EXPANSION WING (7th St Paseo & Plaza)
  //    Follows exact OSM curve v82..v78 on south and v85..v88 on north!
  //    Matches pw_01.jpg, pw_04.jpg, pw_08.jpg
  // =========================================================================
  const rawSouthCtrl = [
    new THREE.Vector2(-102.9, 9.9),  // v82 (west nose corner)
    new THREE.Vector2(-81.2, 10.0),  // v81
    new THREE.Vector2(-59.4, 11.7),  // v80
    new THREE.Vector2(-38.1, 15.6),  // v79
    new THREE.Vector2(-17.2, 21.2),  // v78 (south atrium junction)
  ];
  const southCurve = new THREE.SplineCurve(rawSouthCtrl);
  const N_SEG = 12;
  const sPts = southCurve.getPoints(N_SEG).map(p => [p.x, p.y]);

  function offsetPoly(pts, d) {
    return pts.map((p, i) => {
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
      const du = next[0] - prev[0], dv = next[1] - prev[1], L = Math.hypot(du, dv) || 1;
      return [p[0] + (dv / L) * d, p[1] - (du / L) * d];
    });
  }

  const sPtsGlass = offsetPoly(sPts, 2.8);    // recessed ground-floor glass curtain wall
  const sPtsGCore = offsetPoly(sPts, 3.3);    // solid ground-floor core strictly BEHIND glass!
  const sPtsUpper = offsetPoly(sPts, 1.5);    // 2nd-floor backing wall behind perforated scrim
  const sPtsUCore = offsetPoly(sPts, 2.0);    // solid 2nd-floor core strictly BEHIND scrim/glass!
  const sPtsCanopy = offsetPoly(sPts, -0.55); // cantilevered lower canopy outer lip
  const sPtsVisor = offsetPoly(sPts, -0.95);  // dramatic overhanging upper roof visor outer lip
  const sPtsPlanter = offsetPoly(sPts, -4.6); // low south plaza planter curb

  // West Wing ground plinth (sunk -1.0m to +0.35m) following exact OSM footprint
  prism([
    [-99.0, -31.4], [-25.9, -31.4], [-14.1, -30.3], [-14.0, -20.8],
    [-16.5, 19.1], ...sPts.slice().reverse(), [-103.0, -4.7], [-98.9, -4.6],
  ], -1.0, 0.35, C.plinth);

  // Split West Wing enclosed cores so they NEVER protrude in front of ground glass or west nose!
  // Ground-floor interior core (u >= -98.2, strictly behind sPtsGCore)
  prism([
    [-98.2, -30.5], [-26.2, -30.5], [-15.2, -29.6], [-15.2, 17.5],
    ...sPtsGCore.slice(1).reverse(), [-98.2, sPtsGCore[0][1]],
  ], 0.35, 4.75, C.glassDark);

  // Second-floor interior core (u >= -98.4, strictly behind sPtsUCore & behind west nose scrim)
  prism([
    [-98.4, -30.6], [-26.2, -30.6], [-15.2, -29.8], [-15.2, 18.2],
    ...sPtsUCore.slice(1).reverse(), [-98.4, sPtsUCore[0][1]],
  ], 4.75, 11.4, C.scrimBack);

  // West Wing flat roof slab inside the perimeter parapets (u >= -99.0; west nose has its own C-frame visor!)
  prism([
    [-99.0, -31.0], [-25.9, -31.0], [-14.4, -30.0], [-14.4, 19.2],
    ...sPtsVisor.slice(1).reverse(), [-99.0, sPtsVisor[0][1]],
  ], 11.4, 12.05, C.roof);

  // Architectural rooftop mechanical screens & skylit clerestory strip on West Wing roof (aerial realism!)
  box(-78.0, -34.0, 12.05, 13.6, -22.5, -10.5, C.roofMech);
  box(-77.5, -34.5, 13.6, 13.85, -22.0, -11.0, C.alumTrim);
  box(-62.0, -26.0, 12.05, 13.1, -6.5, 2.5, C.roofMech);
  box(-61.5, -26.5, 13.1, 13.35, -6.0, 2.0, C.alumTrim);

  // Sweeping curved South Facade (pw_01.jpg & pw_08.jpg!)
  // Start glass/scrim neatly at u = -99.2 on the west nose corner so the cantilevered nose projects cleanly!
  for (let i = 0; i < N_SEG; i++) {
    const [au, av] = sPts[i], [bu, bv] = sPts[i + 1];
    const [gau, gav] = i === 0 ? [-99.4, sPtsGlass[0][1]] : sPtsGlass[i];
    const [gbu, gbv] = sPtsGlass[i + 1];
    const [uau, uav] = i === 0 ? [-99.6, sPtsUpper[0][1]] : sPtsUpper[i];
    const [ubu, ubv] = sPtsUpper[i + 1];
    const [cau, cav] = sPtsCanopy[i], [cbu, cbv] = sPtsCanopy[i + 1];
    const [vau, vav] = sPtsVisor[i], [vbu, vbv] = sPtsVisor[i + 1];

    // Ground-floor deeply recessed full-height sunlit glass curtain wall (y = 0.35..4.68m, pw_01 & pw_08!)
    addCurtainWall(gau, gav, gbu, gbv, 0.35, 4.68, 0.0, 2.8, 1, C.glass);

    // Lower cantilevered canopy horizontal soffit + crisp bright silver-white fascia edge (y = 4.60..5.28m)
    prism([[gau, gav], [gbu, gbv], [cbu, cbv], [cau, cav]], 4.66, 5.20, C.alumSoffit);
    segBox(cau, cav, cbu, cbv, 4.60, 5.28, 0.38, -0.12, C.alum, 0.14);

    // Second-floor dark recessed backing glass behind the perforated screen (y = 5.20..11.45m)
    segBox(uau, uav, ubu, ubv, 5.20, 11.45, 0.30, 0.0, C.scrimBack, 0.08);

    // Finely dappled perforated aluminum sunscreen (y = 5.28..9.88m, proud by 0.52m — pw_01.jpg!)
    addScrimSeg(uau, uav, ubu, ubv, 5.28, 9.88, 0.52, i + 1, 4, 1.55);

    // Slender structural support columns in the dark shadow clerestory gap under upper visor (pw_01.jpg!)
    if (i % 2 === 1) {
      const du = bu - au, dv = bv - av, L = Math.hypot(du, dv) || 1;
      const cu = (uau + ubu) / 2 + (-dv / L) * 0.42, cv = (uav + ubv) / 2 + (du / L) * 0.42;
      box(cu - 0.16, cu + 0.16, 9.85, 11.5, cv - 0.16, cv + 0.16, C.alumTrim);
    }

    // Dramatic upper cantilevered roof visor & shaded soffit (y = 11.45..12.88m, pw_01.jpg!)
    prism([[uau, uav], [ubu, ubv], [vbu, vbv], [vau, vav]], 11.45, 12.15, C.alumSoffit);
    segBox(vau, vav, vbu, vbv, 11.45, 12.88, 0.46, -0.15, C.alum, 0.18);

    // Low concrete plaza planter / seat wall curving gracefully along the south lawn (pw_01, pw_08)
    if (i >= 1 && i <= N_SEG - 2) {
      segBox(sPtsPlanter[i][0], sPtsPlanter[i][1], sPtsPlanter[i + 1][0], sPtsPlanter[i + 1][1], -0.4, 0.85, 0.65, 0.0, C.plinth, 0.08);
    }
  }

  // --- West End Elevation along 7th Street Paseo (pw_04.jpg!) ---
  // (A) Right/South dramatic silver-white aluminum C-frame entrance nose (u = -104.2..-99.2, v = -4.8..+10.8)
  // Recessed west glass entrance wall (at u = -99.4, facing -u: go v_min -> v_max so outward normal is -u!)
  addCurtainWall(-99.4, -4.1, -99.4, 7.1, 0.35, 4.68, 0.0, 2.2, 1, C.glass);
  // Prominent brushed aluminum double entry doors + portal frame (pw_04.jpg bottom right!)
  box(-99.8, -99.3, 0.35, 3.05, 0.2, 4.6, C.doorFrame);
  box(-99.86, -99.72, 0.45, 2.9, 0.45, 4.35, C.glassDark);
  box(-99.9, -99.75, 0.45, 2.9, 2.33, 2.47, C.doorFrame);
  box(-99.9, -99.75, 0.45, 2.9, 1.38, 1.48, C.doorFrame);
  box(-99.9, -99.75, 0.45, 2.9, 3.32, 3.42, C.doorFrame);

  // Broad concrete entrance steps descending west onto 7th Street Paseo (pw_04.jpg!)
  for (let st = 0; st < 4; st++) {
    const su = -100.2 - st * 0.78;
    box(su - 0.78, su, -0.5, 0.35 - st * 0.14, -4.6, 10.2, C.steps);
  }

  // Bold cantilevered lower entrance canopy (u = -104.2..-99.2, y = 4.60..5.28m)
  box(-104.2, -99.2, 4.66, 5.20, -4.75, 10.45, C.alumSoffit);
  box(-104.35, -103.85, 4.60, 5.28, -4.85, 10.55, C.alum);
  box(-104.2, -99.2, 4.60, 5.28, -4.85, -4.40, C.alum);

  // West nose 2nd-floor perforated aluminum screen (facing -u: go v_min -> v_max so dappled tiles face west!)
  box(-99.8, -98.8, 5.20, 11.45, -4.1, 8.4, C.scrimBack);
  addScrimSeg(-100.2, -3.9, -100.2, 8.3, 5.28, 9.88, 0.25, 41, 4, 1.35);
  // Slender corner support columns visible under the cantilevered roof visor at the west nose
  box(-100.3, -99.95, 9.85, 11.5, 7.6, 7.95, C.alumTrim);

  // Dramatic vertical silver-white aluminum C-frame leg on the north flank of the nose (pw_04.jpg!)
  box(-104.1, -99.2, 4.60, 12.88, -4.95, -4.10, C.alum);
  // Dramatic upper overhanging roof visor of the west nose (joins smoothly with sPtsVisor[0] at v = 10.85)
  box(-104.2, -99.0, 11.45, 12.15, -4.85, 10.65, C.alumSoffit);
  box(-104.35, -103.85, 11.45, 12.88, -4.95, 10.95, C.alum);

  // (B) Recessed narrow vertical glass light-slot between silver C-frame and concrete box (pw_04.jpg!)
  box(-99.0, -97.6, 0.35, 10.6, -6.5, -4.85, C.glass);
  box(-99.1, -98.95, 0.35, 10.6, -5.72, -5.60, C.mullion);

  // (C) Bold warm taupe architectural cast-concrete volume (v = -20.2..-6.5, u = -99.4..-84.0, H = 10.9m, pw_04.jpg!)
  box(-99.4, -84.0, -0.5, 10.9, -20.2, -6.5, C.westConc);
  // Crisp horizontal & vertical board-formed concrete panel reveal joints on the west face (pw_04.jpg!)
  box(-99.48, -99.38, -0.1, 10.9, -13.42, -13.30, C.westConcLine);
  box(-99.48, -99.38, 3.6, 3.70, -20.2, -6.5, C.westConcLine);
  box(-99.48, -99.38, 7.25, 7.35, -20.2, -6.5, C.westConcLine);

  // (D) NW Cantilevered Glass Corner Lounge Box (v = -31.4..-20.2, u = -99.4..-85.0, pw_04.jpg far left!)
  box(-98.8, -85.0, -0.5, 3.8, -30.6, -20.2, C.westConc);
  addCurtainWall(-99.0, -30.6, -99.0, -20.4, 2.4, 3.8, 0.05, 3.0, 0, C.glassDark);
  // Lower & upper projecting white aluminum slabs (pw_04.jpg far left!)
  box(-101.8, -85.0, 3.80, 4.55, -31.6, -20.0, C.alum);
  addCurtainWall(-99.4, -30.8, -99.4, -20.4, 4.55, 10.5, 0.0, 3.1, 1, C.glassBright);
  addCurtainWall(-86.0, -31.0, -99.4, -31.0, 4.55, 10.5, 0.0, 3.1, 1, C.glassBright);
  box(-101.8, -85.0, 10.50, 11.45, -31.6, -20.0, C.alum);
  // Vertical perforated aluminum side shade screen on the outer NW corner (facing -v: go +u -> -u!)
  addScrimSeg(-98.6, -31.35, -101.4, -31.35, 4.65, 10.4, 0.14, 55, 3, 1.2);
  box(-101.6, -101.3, 4.55, 10.55, -31.45, -31.15, C.alumTrim);

  // (E) Long straight NNW Facade of the West Wing (v = -31.4, u = -85.0..-14.1)
  addCurtainWall(-25.8, -31.0, -85.0, -31.0, 0.35, 4.6, 0.0, 3.8, 1, C.glassDark);
  box(-85.0, -25.8, 4.55, 5.15, -31.6, -30.6, C.alum);
  for (let b = 0; b < 6; b++) {
    const uA = -85.0 + b * 9.85, uB = uA + 9.85;
    if (b % 2 === 0) {
      box(uA, uB, 5.15, 11.4, -31.35, -30.6, C.alum);
      addCurtainWall(uB - 1.2, -31.35, uA + 1.2, -31.35, 6.2, 9.6, 0.14, 2.8, 0, C.glass);
    } else {
      addCurtainWall(uB, -31.1, uA, -31.1, 5.15, 11.4, 0.0, 3.2, 1, C.glass);
    }
  }
  box(-85.0, -25.6, 11.2, 12.15, -31.7, -30.6, C.alum);
  box(-26.0, -14.1, 0.35, 11.4, -30.4, -20.5, C.alum);
  addCurtainWall(-14.5, -30.3, -25.5, -30.3, 0.35, 10.6, 0.12, 3.2, 2, C.glass);
  box(-26.0, -14.0, 10.6, 11.6, -30.6, -29.8, C.alum);

  // =========================================================================
  // 3. NEUTRAL GLASS ATRIUM BUFFER CONNECTORS (South Plaza & North Entries)
  //    Directly matches pw_02.jpg center!
  // =========================================================================
  box(-16.5, 3.8, -1.0, 0.35, -20.8, 19.6, C.plinth);
  box(-15.5, 3.8, 0.35, 11.2, -20.2, 19.2, C.roof);

  // South Plaza 2-story glass atrium portal (u = -12.2..+0.6, v = +19.2 — pw_02.jpg center!)
  box(-16.6, -12.2, 0.35, 11.5, 18.8, 20.6, C.alum);
  addCurtainWall(-12.2, 19.2, 0.6, 19.2, 0.35, 10.8, 0.0, 1.8, 2, C.glassBright);
  box(-12.4, 0.8, 10.75, 11.55, 18.8, 20.0, C.alum);
  // Entry doors + crisp aluminum canopy lip (pw_02.jpg)
  box(-9.2, -3.2, 0.35, 3.1, 19.3, 19.75, C.doorFrame);
  box(-9.0, -3.4, 0.45, 2.95, 19.7, 19.82, C.glassDark);
  box(-9.4, -3.0, 3.05, 3.38, 19.2, 20.4, C.alum);
  // Broad welcoming concrete plaza steps (pw_02.jpg foreground!)
  for (let st = 0; st < 5; st++) {
    const sv = 20.2 + st * 0.85;
    box(-11.4, -0.4, -0.6, 0.35 - st * 0.14, sv, sv + 0.85, C.steps);
  }
  box(-12.0, -11.4, -0.6, 0.95, 20.0, 24.6, C.plinth);
  box(-0.4, 0.2, -0.6, 0.95, 20.0, 24.6, C.plinth);

  // North Atrium Buffer Connector (u = -14.0..+0.4, v = -20.5)
  addCurtainWall(0.4, -20.5, -14.0, -20.5, 0.35, 10.8, 0.0, 2.2, 2, C.glass);
  box(-14.2, 0.6, 10.75, 11.55, -21.2, -20.0, C.alum);
  for (let st = 0; st < 3; st++) {
    const sv = -21.0 - st * 0.8;
    box(-11.0, -2.5, -0.6, 0.35 - st * 0.15, sv - 0.8, sv, C.steps);
  }

  // =========================================================================
  // 4. ICONIC PERFORATED STUDENT UNION BEACON TOWER (pw_02.jpg & pw_09.jpg!)
  //    Centered at u = -13.8, v = +26.8 (cleanly wraps w1460567278: 5.0m x 5.0m x 9.8m)
  //    Verified from pw_02 & pw_09: vertical silver spine stands on the EAST (+u) side facing the
  //    atrium, perforated dappled screen wraps SOUTH (+v), WEST (-u), and NORTH (-v), topped by an
  //    open sunlit 1.9m clerestory gap and flat cantilevered silver cap roof at y = 25.0m!
  // =========================================================================
  const twU = -13.8, twV = 26.8, twHW = 2.68; // 5.36m x 5.36m cleanly wraps 5.0m OSM box -> zero z-fighting!
  // Solid concrete base pedestal (sunk -0.8m to +2.4m)
  box(twU - twHW - 0.12, twU + twHW + 0.12, -0.8, 2.4, twV - twHW - 0.12, twV + twHW + 0.12, C.plinth);
  // Inner dark shaft core (cleanly encloses w1460567278 up to y = 22.4m)
  box(twU - twHW + 0.12, twU + twHW - 0.12, 2.4, 22.4, twV - twHW + 0.12, twV + twHW - 0.12, C.scrimBack);
  // Finely dappled perforated aluminum wrap on SOUTH (+v), WEST (-u), and NORTH (-v) faces (pw_02, pw_09!)
  addScrimSeg(twU - twHW, twV + twHW, twU + twHW, twV + twHW, 2.4, 22.4, 0.14, 71, 10, 1.15); // South face
  addScrimSeg(twU - twHW, twV - twHW, twU - twHW, twV + twHW, 2.4, 22.4, 0.14, 79, 10, 1.15); // West face
  addScrimSeg(twU + twHW, twV - twHW, twU - twHW, twV - twHW, 2.4, 22.4, 0.14, 83, 10, 1.15); // North face
  // Iconic silver-white aluminum vertical C-spine on the EAST (+u) side folding into the top cap (pw_02, pw_09!)
  box(twU + twHW - 0.30, twU + twHW + 0.42, 2.4, 25.0, twV - twHW - 0.18, twV + twHW + 0.18, C.alum);
  // Open 1.8m sunlit clerestory gap (y = 22.4..24.2m) supported by 4 crisp corner struts
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    box(twU + su * (twHW - 0.35) - 0.20, twU + su * (twHW - 0.35) + 0.20, 22.3, 24.3,
      twV + sv * (twHW - 0.35) - 0.20, twV + sv * (twHW - 0.35) + 0.20, C.alumTrim);
  }
  // Bold flat cantilevered tower cap roof (y = 24.2..25.05m, cantilevering west past the perforated shaft!)
  box(twU - twHW - 1.45, twU + twHW + 0.45, 24.2, 24.55, twV - twHW - 0.65, twV + twHW + 0.65, C.alumSoffit);
  box(twU - twHW - 1.50, twU + twHW + 0.48, 24.55, 25.05, twV - twHW - 0.70, twV + twHW + 0.70, C.alum);

  // =========================================================================
  // 5. EAST EXPANSION WING & STUDENT UNION THEATER PLAZA (pw_06.jpg left!)
  //    Follows exact OSM vertices v35..v47: u in [66.4, 100.1], v in [6.0, 33.1], H = 11.2m
  // =========================================================================
  const eastFootprint = [
    [66.4, 6.5], [70.6, 6.0], [85.2, 10.3], [100.1, 13.7],
    [100.0, 19.3], [96.2, 20.9], [96.2, 28.4], [97.9, 28.3],
    [97.9, 33.1], [66.4, 33.1],
  ];
  prism(eastFootprint, -1.0, 0.35, C.plinth);

  // Recessed interior volume strictly behind glass/scrim
  const eastBody = [
    [67.2, 8.2], [70.8, 7.8], [85.0, 12.0], [98.5, 15.1],
    [98.5, 18.8], [95.2, 20.4], [95.2, 28.8], [96.8, 28.8],
    [96.8, 31.8], [67.2, 31.8],
  ];
  prism(eastBody, 0.35, 10.4, C.scrimBack);

  // East Wing overhanging silver-white aluminum parapet fascia (y = 9.85..11.25m, pw_06.jpg!)
  prism(eastFootprint, 9.85, 10.55, C.alumSoffit);
  prism(eastFootprint, 10.55, 11.25, C.alum);
  // Subtle rooftop penthouse on East Wing
  box(74.0, 90.0, 11.25, 12.4, 17.0, 27.0, C.roofMech);

  // NNW East Plaza Facade (2 angled segments v38->v37->v36 facing NNW — pw_06.jpg left!)
  const eastNorthSegs = [[100.1, 13.7, 85.2, 10.3], [85.2, 10.3, 70.6, 6.0]];
  eastNorthSegs.forEach(([u0, v0, u1, v1], idx) => {
    addCurtainWall(u0, v0, u1, v1, 0.35, 4.4, -1.05, 2.5, 1, C.glass);
    segBox(u0, v0, u1, v1, 4.35, 4.95, 1.4, -0.4, C.alum, 0.15);
    addScrimSeg(u0, v0, u1, v1, 4.95, 9.85, -0.35, 91 + idx * 11, 4, 1.4);
  });
  // Brushed aluminum theater lobby entry doors on East Wing ground floor
  segBox(93.5, 12.2, 89.2, 11.2, 0.35, 3.05, 0.18, -0.92, C.doorFrame, 0.0);
  segBox(93.2, 12.13, 89.5, 11.27, 0.45, 2.9, 0.22, -0.90, C.glassDark, 0.0);

  // Crisp vertical silver-white aluminum C-frame end piers flanking the East Wing NNW facade (pw_06.jpg!)
  box(98.4, 100.3, 0.35, 11.25, 13.4, 19.5, C.alum);
  box(67.2, 70.8, 0.35, 11.25, 5.9, 8.2, C.alum);

  // ENE & SSE facades of the East Wing
  addCurtainWall(96.2, 28.4, 96.2, 20.8, 0.35, 4.4, 0.0, 2.5, 1, C.glassDark);
  addScrimSeg(96.2, 28.4, 96.2, 20.8, 4.95, 9.85, 0.25, 113, 4, 1.4);
  box(95.4, 98.1, 0.35, 11.25, 28.2, 33.2, C.alum);
  addCurtainWall(67.4, 32.0, 96.8, 32.0, 0.35, 4.4, 0.0, 3.0, 1, C.glass);
  segBox(66.6, 33.1, 97.8, 33.1, 4.35, 4.95, 1.2, -0.5, C.alum, 0.1);
  addScrimSeg(67.4, 32.8, 96.8, 32.8, 4.95, 9.85, 0.2, 121, 4, 1.5);

  // Student Union Theater Plaza Concrete Retaining Wall + Spartan Blue Sign Band (pw_06.jpg foreground!)
  segBox(95.0, 6.2, 71.0, -0.8, -0.6, 1.45, 0.85, 0.0, C.plinth, 0.0);
  segBox(82.5, 2.55, 73.5, -0.05, 0.55, 1.38, 0.12, 0.46, C.spartanBlue, 0.0);
  segBox(81.8, 2.35, 74.2, 0.15, 0.88, 1.06, 0.06, 0.54, C.signText, 0.0);

  // Open diagonal exterior concrete & metal terrace staircase rising along Kump's ENE plaza (pw_06.jpg!)
  // Clean open risers & diagonal stringer/handrail (replaces the bulky solid wall from v1!)
  for (let st = 0; st < 9; st++) {
    const sy = 0.40 + st * 0.48;
    const sv = -1.5 - st * 1.15;
    box(68.0, 71.2, sy - 0.45, sy, sv - 1.18, sv, C.steps);
    // Slender vertical railing posts on the outer stair edge
    if (st % 2 === 0) {
      box(71.05, 71.18, sy, sy + 1.05, sv - 0.65, sv - 0.52, C.alumTrim);
    }
  }
  // Upper stair landing platform + slender diagonal handrail & top landing guard rail
  box(67.6, 71.3, 4.3, 4.75, -13.5, -11.8, C.steps);
  const railGeo = new THREE.BoxGeometry(0.10, 0.12, 10.6);
  railGeo.rotateX(Math.atan2(4.2, 10.2));
  railGeo.translate(71.12, 3.65, -6.7);
  push(railGeo, C.alum);
  box(71.05, 71.18, 5.65, 5.77, -13.5, -11.8, C.alum);

  // =========================================================================
  // MERGE ALL PARTS INTO ONE SINGLE MESH (1 draw call, flat-shaded vertex colors)
  // =========================================================================
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = ry;
  return mesh;
}

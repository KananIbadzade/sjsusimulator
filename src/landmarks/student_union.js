// landmarks/student_union.js: Diaz Compean Student Union (SU) — OSM w25774831.
// Verified against local references, public photography, and 2020 USGS 3DEP LiDAR (building.base = +0.23 m):
// - Local ground photo: data-images/main-campus/SU/ground-paseo.jpg ("Student Union on el paseo de chavez", Wikimedia Commons,
//   2020-06-16) — shows flush grade at "STUDENT UNION WEST" canopy sign, sweeping curved soffit, fine perforated scrim,
//   raised cafe terrace with teal umbrellas, concrete retaining curbs, and Beacon Tower with NNW vertical C-spine.
// - Local overhead detail: data-images/details/benches-tables-fountains/student-union-tables.jpg — shows pinkish-tan raised
//   terrace, 11 teal umbrella cafe tables, square tree planters, large square planter SW of tower, connecting stairs + angled
//   wall, accessible ramp along south of tower, wide 3-rail main south stairs, tower pedestal & cap, blue-glass atrium with
//   white mullions, 2 roof skylights, brownish-grey curved roof, and raised sloped NW solar-panel roof.
// - Public Perkins&Will photos (perkinswill.com/project/san-jose-state-university-student-union/):
//   pw_01 (curved south wing & flush west doors), pw_02 (south plaza, 3-rail main stairs, Beacon Tower NNW spine, Kump corner),
//   pw_04 (NW concrete shear wall & cantilevered glass lounge), pw_06 (east plaza, Kump beams, East Wing, retaining wall,
//   exterior diagonal stair), pw_08 (curved canopy & terrace planters), pw_09 (Beacon Tower NNW spine & open clerestory).
// - 2020 USGS LiDAR heights relative to building.base (+0.23 m): West Paseo grade -0.78 m, West Wing lower canopy +3.3 m,
//   curved south roof +9.5 m, NW sloped solar roof +13.2..+16.5 m, South Atrium +9.55 m, Beacon Tower cap +19.45 m,
//   1969 Kump Hall perimeter beams +13.55 m / inner roof +9.5 m / skylights +15.6 m, East Wing +10.25 m,
//   floor of the theater courtyard near (118, -185) at world height -3.7 m (theater_courtyard.js).
import { addBlockText } from './garage_kit.js';
import { walkKit } from './walk_kit.js';

export default function studentUnion({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;

  // Campus-grid alignment derived from Kump NNW bay edge (-30.62 deg -> mesh.rotation.y = +30.62 deg).
  // Local +X (u) = ENE (-30.62 deg), local +Z (v) = SSE (+59.38 deg).
  const ry = 0.5344;
  const cosR = Math.cos(ry), sinR = Math.sin(ry);

  const C = {
    kump: '#bcb4a4',        // 1969 Kump cast-in-place warm grey brutalist concrete
    kumpDark: '#9a9283',    // deeper concrete pier reveals & haunch underside
    kumpSoffit: '#857e71',  // shadowed underside of cantilevered concrete roof beams
    kumpPanel: '#eaebe9',   // crisp white architectural cladding panels inside Kump bays
    alum: '#e3e7eb',        // brushed silver-white aluminum C-frames & cantilevered canopies
    alumTrim: '#c5ced5',    // secondary aluminum fascia / cassette ribs / railings
    alumSoffit: '#aeb8c0',  // shaded underside of cantilevered aluminum canopies
    scrimBase: '#dce2e7',   // perforated aluminum rainscreen base sheet
    scrimLight: '#c4cdd5',  // light dappled perforation tone
    scrimMid: '#9eaab5',    // medium dappled perforation tone
    scrimDark: '#788794',   // deep dappled perforation tone
    scrimBack: '#394a58',   // dark recessed glass backing behind perforated screen
    westConc: '#aba090',    // warm taupe cast-concrete shear volume on NW wing
    westConcLine: '#8d8375',// architectural concrete form reveal strips
    glass: palette.glass || '#3d5364',
    glassDark: '#2b404f',   // deep shadowed ground-floor curtain wall glass
    glassBright: '#4b6c84', // sunlit reflective upper / atrium glass
    mullion: '#596670',     // dark anodized aluminum mullions
    mullionLt: '#dce2e7',   // crisp light silver-white atrium mullions (pw_02, student-union-tables)
    doorFrame: '#d4dbe1',   // brushed aluminum entry door frames
    plinth: '#c7c0b4',      // concrete retaining walls, curbs, tower pedestal
    plinthDark: '#b2aa9d',  // recessed pedestal panels / shadow base
    terrace: '#d8c3b6',     // pinkish-tan paved south terrace (student-union-tables.jpg)
    steps: '#dad5cc',       // light concrete terrace & plaza steps
    soil: '#7c6f59',        // planter soil bed
    shrub: '#5b7c4a',       // low planter shrubs / ornamental grasses
    umbrella: '#278a94',    // teal cafe umbrellas (student-union-tables.jpg & ground-paseo.jpg)
    umbrellaDk: '#1e6e77',  // shaded umbrella underside / ribs
    tableDark: '#3f474e',   // dark cafe table tops, chairs & poles
    roof: '#9e9790',        // warm brownish-grey lower curved roof (student-union-tables.jpg)
    roofKump: '#b3b0a9',    // Kump flat inner roof membrane
    roofMech: '#c6c9cc',    // rooftop trim / curbs
    solar: '#273c5e',       // dark blue rooftop solar array (student-union-tables.jpg)
    solarFrame: '#6a7886',  // solar array mounting rails
    skyFrame: '#e6eaee',    // central atrium skylight frames
    skyGlass: '#7ba3be',    // sunlit atrium skylight glass
    signCharcoal: '#2e353b',// "STUDENT UNION" dark lettering on west canopy (ground-paseo.jpg)
    signMuted: '#636e77',   // "WEST" slightly lighter lettering on west canopy (ground-paseo.jpg)
    spartanBlue: '#0055a2', // East Plaza retaining wall blue accent band (pw_06.jpg)
    signText: '#f2f5f8',    // light letters on blue signs
    entry: '#c9c4b9',       // concrete of the entrance terraces, their steps and low walls
    entryWall: '#b3b0a8',   // low concrete walls beside them
    entryNose: '#5b5a58',   // dark strip on the front edge of each step of the main entrance
    entryPanel: '#9493a3',  // purple-grey metal panels of the hall's ground floor
    entryLine: '#77768a',   // joints between them
    steel: '#aeb3b5',       // stainless handrails
    white: '#e9ebec',       // white metal panels of the east wing
    whiteLine: '#b9bfc3',   // joints between them
    plaster: '#d8d0c1',     // light plaster of the east wing's ENE wall
    lampGlass: '#fff2ca',   // round wall lights
  };

  const parts = [];
  const push = (g, col) => parts.push(paint(g, col, col === C.glassDark ? 0.44 : col === C.glass ? 0.22 : 0));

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

  // Lightweight front-facing quad (2 triangles) on vertical plane along (u0,v0)->(u1,v1), facing n = (-dv/L, du/L).
  const pushQuad = (ax, ay, az, bx, by, bz, cx2, cy2, cz2, dx, dy, dz, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      ax, ay, az, bx, by, bz, cx2, cy2, cz2,
      ax, ay, az, cx2, cy2, cz2, dx, dy, dz,
    ], 3));
    g.computeVertexNormals();
    push(g, col);
  };

  // Deterministic pseudo-random hash in [0, 1)
  const h2 = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Finely dappled perforated aluminum rainscreen using 2-triangle front-facing quads (6x lighter than boxes)
  // so the perforation reads as delicate modular architectural metal mesh rather than blocky patches.
  function addScrimSeg(u0, v0, u1, v1, yb, yt, offN, seed = 0, rows = 6, colStep = 0.85) {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv);
    if (L < 0.5) return;
    const H = yt - yb;
    const tx = du / L, tz = dv / L;
    const nx = -tz, nz = tx;

    // Perforated silver-white base sheet + top/bottom cassette rails
    segBox(u0, v0, u1, v1, yb, yt, 0.12, offN, C.scrimBase, 0.16);
    segBox(u0, v0, u1, v1, yb, yb + 0.10, 0.15, offN + 0.02, C.alumTrim, 0.16);
    segBox(u0, v0, u1, v1, yt - 0.10, yt, 0.15, offN + 0.02, C.alumTrim, 0.16);

    // Modular panel seams (vertical every ~1.8-2.4m, horizontal mid-seam on tall screens)
    const seamOff = offN + 0.075;
    const nPanels = Math.max(1, Math.round(L / 2.2));
    for (let p = 1; p < nPanels; p++) {
      const s = (p / nPanels) * L;
      const su0 = u0 + tx * (s - 0.022) + nx * seamOff, sv0 = v0 + tz * (s - 0.022) + nz * seamOff;
      const su1 = u0 + tx * (s + 0.022) + nx * seamOff, sv1 = v0 + tz * (s + 0.022) + nz * seamOff;
      pushQuad(su0, yb + 0.10, sv0, su1, yb + 0.10, sv1, su1, yt - 0.10, sv1, su0, yt - 0.10, sv0, C.alumTrim);
    }
    const nHSeams = Math.max(0, Math.floor(H / 2.6) - 1);
    for (let h = 1; h <= nHSeams; h++) {
      const sy = yb + (H * h) / (nHSeams + 1);
      const su0 = u0 + nx * seamOff, sv0 = v0 + nz * seamOff;
      const su1 = u1 + nx * seamOff, sv1 = v1 + nz * seamOff;
      pushQuad(su0, sy - 0.02, sv0, su1, sy - 0.02, sv1, su1, sy + 0.02, sv1, su0, sy + 0.02, sv0, C.alumTrim);
    }

    // Fine foliage-dapple perforation flecks (2 tris each, soft tonal steps)
    const cols = Math.max(4, Math.round(L / colStep));
    const cellW = L / cols, cellH = (H - 0.24) / rows;
    const fleckOff = offN + 0.088;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const uGlob = (c + seed * 4.7) * 0.42;
        const vGlob = r * 0.72;
        const wave = 0.5 + 0.30 * Math.sin(uGlob + Math.cos(vGlob * 1.3)) + 0.20 * Math.cos(uGlob * 1.9 - vGlob * 1.5);
        const rnd = h2(c + seed * 19, r + seed * 11);
        const score = wave * 0.62 + rnd * 0.38;
        if (score < 0.44) continue;
        const col = score > 0.78 ? C.scrimDark : score > 0.60 ? C.scrimMid : C.scrimLight;
        const pw = cellW * (0.42 + 0.26 * h2(c + 7, r + seed));
        const ph = cellH * (0.36 + 0.28 * h2(r + 13, c + seed));
        const sCtr = (c + 0.5 + (h2(c + 2, r + 9) - 0.5) * 0.22) * cellW;
        if (sCtr - pw * 0.5 < 0.06 || sCtr + pw * 0.5 > L - 0.06) continue;
        const py = yb + 0.12 + (r + 0.5) * cellH;
        const s0 = sCtr - pw * 0.5, s1 = sCtr + pw * 0.5;
        const ax = u0 + tx * s0 + nx * fleckOff, az = v0 + tz * s0 + nz * fleckOff;
        const bx = u0 + tx * s1 + nx * fleckOff, bz = v0 + tz * s1 + nz * fleckOff;
        pushQuad(ax, py - ph * 0.5, az, bx, py - ph * 0.5, bz, bx, py + ph * 0.5, bz, ax, py + ph * 0.5, az, col);
      }
    }
  }

  // Curtain wall glazing with vertical aluminum mullions & horizontal transoms along (u0,v0) -> (u1,v1)
  function addCurtainWall(u0, v0, u1, v1, yb, yt, offN, bayW = 3.0, transoms = 1, glassCol = C.glass, mulCol = C.mullion) {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv);
    if (L < 0.4) return;
    const nx = -dv / L, nz = du / L;
    const ang = Math.atan2(-dv, du);
    segBox(u0, v0, u1, v1, yb, yt, 0.22, offN, glassCol, 0.04);
    const nBays = Math.max(1, Math.round(L / bayW));
    for (let i = 0; i <= nBays; i++) {
      const t = i / nBays;
      const g = new THREE.BoxGeometry(0.09, yt - yb, 0.09);
      g.rotateY(ang);
      g.translate(u0 + du * t + nx * (offN + 0.12), (yb + yt) / 2, v0 + dv * t + nz * (offN + 0.12));
      push(g, mulCol);
    }
    for (let k = 1; k <= transoms; k++) {
      const ty = yb + ((yt - yb) * k) / (transoms + 1);
      segBox(u0, v0, u1, v1, ty - 0.045, ty + 0.045, 0.09, offN + 0.12, mulCol, 0.02);
    }
  }

  // =========================================================================
  // 1. ORIGINAL 1969 ERNEST KUMP BRUTALIST MAIN HALL (LiDAR perimeter = 13.55 m!)
  //    Footprint: u in [0.4, 67.6] (67.2 m), v in [-33.6, 33.7] (67.3 m)
  //    6 structural bays (~9.6 m module) per side, paired concrete piers,
  //    stepped cantilevered roof beams with open sunlit clerestory loggia,
  //    inner roof deck at 9.5 m, and central pitched atrium skylights to 15.6 m.
  // =========================================================================
  const kU0 = 0.4, kU1 = 67.6, kV0 = -33.6, kV1 = 33.7;
  const kPiersU = [5.2, 14.5, 24.2, 34.0, 43.8, 53.5, 62.8];
  const kPiersV = [-28.8, -19.4, -9.7, 0.0, 9.7, 19.4, 28.8];

  // Ground plinth sunk below building.base
  prism([
    [kU0 + 4.8, kV0], [kU1 - 4.8, kV0], [kU1 - 4.8, kV0 + 4.8], [kU1, kV0 + 4.8],
    [kU1, kV1 - 4.8], [kU1 - 4.8, kV1 - 4.8], [kU1 - 4.8, kV1], [kU0 + 4.8, kV1],
    [kU0 + 4.8, kV1 - 4.8], [kU0, kV1 - 4.8], [kU0, kV0 + 4.8], [kU0 + 4.8, kV0 + 4.8],
  ], -1.2, 0.15, C.plinth);

  // Enclosed interior building mass (recessed ~3.2 m inside cantilevered concrete overhang)
  const inU0 = 3.8, inU1 = 64.2, inV0 = -30.2, inV1 = 30.3;
  const door = { u0: 34.85, u1: 42.95, v: 21.6 }; // recess of the main entrance (section 1b): its side walls and its back wall
  box(inU0 + 0.4, door.u0 - 0.02, 0.15, 4.35, inV0 + 0.4, inV1 - 0.4, C.glassDark);
  box(door.u1 + 0.02, inU1 - 0.4, 0.15, 4.35, inV0 + 0.4, inV1 - 0.4, C.glassDark);
  box(door.u0, door.u1, 0.15, 4.35, inV0 + 0.4, door.v, C.glassDark);
  box(inU0 - 0.35, inU1 + 0.35, 4.25, 4.75, inV0 - 0.35, inV1 + 0.35, C.kump);
  box(inU0 + 0.3, inU1 - 0.3, 4.75, 9.25, inV0 + 0.3, inV1 - 0.3, C.glassDark);
  box(inU0 - 0.35, inU1 + 0.35, 9.20, 9.75, inV0 - 0.35, inV1 + 0.35, C.kump);

  // Kump bay infill facades (matching pw_06.jpg crisp white cladding + dark glass bays & pw_02.jpg)
  for (let i = 0; i < 6; i++) {
    const bu0 = kPiersU[i] + 0.85, bu1 = kPiersU[i + 1] - 0.85;
    const bv0 = kPiersV[i] + 0.85, bv1 = kPiersV[i + 1] - 0.85;

    // NNW facade (v = inV0)
    addCurtainWall(bu1, inV0, bu0, inV0, 0.15, 4.25, 0.15, 2.8, 1, C.glassDark);
    if (i === 0 || i === 5) {
      const mid = (bu0 + bu1) / 2;
      box(bu0, mid, 4.75, 9.20, inV0 - 0.25, inV0 + 0.15, C.kumpPanel);
      addCurtainWall(bu1, inV0, mid, inV0, 4.75, 9.20, 0.18, 2.4, 1, C.glass);
    } else if (i % 2 === 1) {
      box(bu0 + 0.2, bu1 - 0.2, 4.75, 9.20, inV0 - 0.25, inV0 + 0.15, C.kumpPanel);
      addCurtainWall(bu1 - 1.2, inV0, bu0 + 1.2, inV0, 5.5, 8.2, 0.28, 2.2, 0, C.glass);
    } else {
      addCurtainWall(bu1, inV0, bu0, inV0, 4.75, 9.20, 0.18, 2.6, 1, C.glass);
    }

    // SSE facade (v = inV1); the ground floor of bays 3 to 5 is in section 1b
    if (i < 3) addCurtainWall(bu0, inV1, bu1, inV1, 0.15, 4.25, 0.15, 2.8, 1, C.glassDark);
    if (i === 0 || i === 5) {
      const mid = (bu0 + bu1) / 2;
      box(mid, bu1, 4.75, 9.20, inV1 - 0.15, inV1 + 0.25, C.kumpPanel);
      addCurtainWall(bu0, inV1, mid, inV1, 4.75, 9.20, 0.18, 2.4, 1, C.glass);
    } else if (i % 2 === 0) {
      box(bu0 + 0.2, bu1 - 0.2, 4.75, 9.20, inV1 - 0.15, inV1 + 0.25, C.kumpPanel);
      addCurtainWall(bu0 + 1.2, inV1, bu1 - 1.2, inV1, 5.5, 8.2, 0.28, 2.2, 0, C.glass);
    } else {
      addCurtainWall(bu0, inV1, bu1, inV1, 4.75, 9.20, 0.18, 2.6, 1, C.glass);
    }

    // ENE facade (u = inU1; bays 0..3 open to East Plaza as in pw_06.jpg)
    if (i < 4) {
      addCurtainWall(inU1, bv1, inU1, bv0, 0.15, 4.25, 0.15, 2.8, 1, C.glassDark);
      if (i === 0) {
        box(inU1 - 0.15, inU1 + 0.28, 4.75, 9.20, bv0 + 2.3, bv1 - 0.1, C.kumpPanel);
        addCurtainWall(inU1, bv0 + 2.3, inU1, bv0, 4.75, 9.20, 0.22, 2.0, 1, C.glass);
      } else if (i === 1) {
        box(inU1 - 0.15, inU1 + 0.28, 4.75, 9.20, bv0 + 0.2, bv1 - 1.9, C.kumpPanel);
        addCurtainWall(inU1, bv1, inU1, bv1 - 1.9, 4.75, 9.20, 0.22, 1.8, 1, C.glass);
      } else { // over the courtyard: windows at the height of the bridge, white panels above them (photo of August 2024)
        addCurtainWall(inU1, bv1, inU1, bv0, 4.75, 6.35, 0.18, 2.6, 0, C.glass);
        box(inU1 - 0.15, inU1 + 0.28, 6.35, 9.20, bv0, bv1, C.kumpPanel);
        box(inU1 + 0.28, inU1 + 0.3, 8.1, 8.16, bv0, bv1, C.scrimLight);
      }
    }

    // WSW facade (u = inU0; bays 0 & 5 exposed beside glass atrium connectors as in pw_02.jpg)
    if (i === 0 || i === 5) {
      addCurtainWall(inU0, bv0, inU0, bv1, 0.15, 4.25, 0.15, 2.6, 1, C.glassDark);
      addCurtainWall(inU0, bv0, inU0, bv1, 4.75, 9.20, 0.18, 2.6, 1, C.glass);
      // 2nd-level concrete terrace balcony & sleek silver rail visible on right of pw_02.jpg
      if (i === 5) {
        box(inU0 - 2.6, inU0, 4.30, 4.78, bv0 - 0.4, bv1 + 0.4, C.kump);
        box(inU0 - 2.55, inU0 - 2.45, 4.78, 5.75, bv0 - 0.3, bv1 + 0.3, C.alumTrim);
      }
    }
  }

  // Monumental Kump Paired Vertical Piers & Stepped Cantilevered Roof Beams (LiDAR max = 13.55 m!)
  const beamBot = 11.15, beamTop = 13.48, fasciaBot = 11.75;

  // NNW & SSE pier lines (7 stations along u)
  for (let i = 0; i < kPiersU.length; i++) {
    const u = kPiersU[i];
    for (const sgn of [-1, 1]) {
      const pvOuter = sgn < 0 ? kV0 + 1.1 : kV1 - 1.1;
      const pvInner = sgn < 0 ? inV0 - 0.1 : inV1 + 0.1;
      const vMin = Math.min(pvOuter, pvInner), vMax = Math.max(pvOuter, pvInner);
      const setBack = sgn > 0 && i > 1, foot = setBack ? 4.95 : -0.8; // east of the terrace they stand further back at the ground
      box(u - 0.85, u - 0.18, foot, beamTop + 0.12, vMin, vMax, C.kump);
      box(u + 0.18, u + 0.85, foot, beamTop + 0.12, vMin, vMax, C.kump);
      box(u - 0.18, u + 0.18, foot, beamTop - 0.25, vMin + 0.32, vMax - 0.32, C.kumpDark);
      if (setBack) {
        box(u - 0.85, u - 0.18, -0.8, foot, vMin, vMin + 0.9, C.kump);
        box(u + 0.18, u + 0.85, -0.8, foot, vMin, vMin + 0.9, C.kump);
        box(u - 0.18, u + 0.18, -0.8, foot, vMin, vMin + 0.6, C.kumpDark);
      }
      const tipV0 = sgn < 0 ? kV0 - 0.45 : inV1 - 1.2;
      const tipV1 = sgn < 0 ? inV0 + 1.2 : kV1 + 0.45;
      box(u - 0.95, u + 0.95, beamBot, beamTop + 0.15, tipV0, tipV1, C.kump);
      const hV0 = sgn < 0 ? kV0 + 0.35 : inV1 - 0.4;
      const hV1 = sgn < 0 ? inV0 + 0.4 : kV1 - 0.35;
      box(u - 0.72, u + 0.72, 9.75, beamBot, hV0, hV1, C.kumpDark);
    }
  }

  // ENE & WSW pier lines (7 stations along v; ENE piers near sunken court reach down to -4.3 m!)
  for (let i = 0; i < kPiersV.length; i++) {
    const v = kPiersV[i];
    for (const sgn of [-1, 1]) {
      const eastJoin = sgn > 0 && v > 8;
      const westJoin = sgn < 0 && v > -18 && v < 18;
      const inSunken = sgn > 0 && v >= -11 && v <= 8;
      const puOuter = sgn < 0 ? kU0 + 1.1 : kU1 - 1.1;
      const puInner = sgn < 0 ? inU0 - 0.1 : inU1 + 0.1;
      const uMin = Math.min(puOuter, puInner), uMax = Math.max(puOuter, puInner);
      const pierBot = eastJoin || westJoin ? 9.2 : inSunken ? -4.35 : -0.8;
      box(uMin, uMax, pierBot, beamTop + 0.12, v - 0.85, v - 0.18, C.kump);
      box(uMin, uMax, pierBot, beamTop + 0.12, v + 0.18, v + 0.85, C.kump);
      box(uMin + 0.32, uMax - 0.32, pierBot, beamTop - 0.25, v - 0.18, v + 0.18, C.kumpDark);

      const tipU0 = sgn < 0 ? kU0 - 0.45 : inU1 - 1.2;
      const tipU1 = sgn < 0 ? inU0 + 1.2 : kU1 + 0.45;
      box(tipU0, tipU1, beamBot, beamTop + 0.15, v - 0.95, v + 0.95, C.kump);
      const hU0 = sgn < 0 ? kU0 + 0.35 : inU1 - 0.4;
      const hU1 = sgn < 0 ? inU0 + 0.4 : kU1 - 0.35;
      box(hU0, hU1, 9.75, beamBot, v - 0.72, v + 0.72, C.kumpDark);
    }
  }

  // Continuous perimeter cantilevered concrete fascia beams (leaving open 2.0 m sunlit clerestory gap!)
  box(kU0 + 4.0, kU1 - 4.0, fasciaBot, beamTop, kV0 - 0.05, kV0 + 1.35, C.kump);
  box(kU0 + 4.0, kU1 - 4.0, fasciaBot, beamTop, kV1 - 1.35, kV1 + 0.05, C.kump);
  box(kU0 - 0.05, kU0 + 1.35, fasciaBot, beamTop, kV0 + 4.0, kV1 - 4.0, C.kump);
  box(kU1 - 1.35, kU1 + 0.05, fasciaBot, beamTop, kV0 + 4.0, kV1 - 4.0, C.kump);

  // Shaded soffit strip under perimeter concrete beams
  box(kU0 + 4.2, kU1 - 4.2, fasciaBot - 0.22, fasciaBot, kV0 + 0.1, kV0 + 1.45, C.kumpSoffit);
  box(kU0 + 4.2, kU1 - 4.2, fasciaBot - 0.22, fasciaBot, kV1 - 1.45, kV1 - 0.1, C.kumpSoffit);
  box(kU0 + 0.1, kU0 + 1.45, fasciaBot - 0.22, fasciaBot, kV0 + 4.2, kV1 - 4.2, C.kumpSoffit);
  box(kU1 - 1.45, kU1 - 0.1, fasciaBot - 0.22, fasciaBot, kV0 + 4.2, kV1 - 4.2, C.kumpSoffit);

  // Corner concrete notch transitions linking perimeter beams
  for (const [cu, cv] of [[kU0 + 2.6, kV0 + 2.6], [kU1 - 2.6, kV0 + 2.6], [kU0 + 2.6, kV1 - 2.6], [kU1 - 2.6, kV1 - 2.6]]) {
    box(cu - 2.1, cu + 2.1, fasciaBot, beamTop, cv - 2.1, cv + 2.1, C.kump);
    box(cu - 1.9, cu + 1.9, 9.8, fasciaBot, cv - 1.9, cv + 1.9, C.kumpDark);
  }

  // Kump inner roof deck (LiDAR 9.5 m) & central pitched white-framed atrium skylights (LiDAR 15.6 m!)
  box(inU0 + 1.8, inU1 - 1.8, 9.30, 9.95, inV0 + 1.8, inV1 - 1.8, C.roofKump);
  box(inU0 + 1.2, inU1 - 1.2, 9.95, 11.10, inV0 + 1.2, inV0 + 8.5, C.kump);
  box(inU0 + 1.2, inU1 - 1.2, 9.95, 11.10, inV1 - 8.5, inV1 - 1.2, C.kump);
  box(inU0 + 1.2, inU0 + 8.5, 9.95, 11.10, inV0 + 8.5, inV1 - 8.5, C.kump);
  box(inU1 - 8.5, inU1 - 1.2, 9.95, 11.10, inV0 + 8.5, inV1 - 8.5, C.kump);

  // Central atrium skylights peaking at 15.6 m (matching pw_06.jpg & LiDAR u=22..46, v=-10..+14)
  for (let s = 0; s < 3; s++) {
    const su0 = 18.0 + s * 10.6, su1 = su0 + 9.2;
    const sv0 = -11.5, sv1 = 13.5;
    const g = new THREE.CylinderGeometry(0.15, 4.6, 5.4, 4, 1);
    g.rotateY(Math.PI / 4);
    g.scale(1.0, 1.0, (sv1 - sv0) / 6.6);
    g.translate((su0 + su1) / 2, 10.1 + 2.7, (sv0 + sv1) / 2);
    push(g, C.skyFrame);
    box(su0 + 1.6, su1 - 1.6, 10.4, 13.8, sv0 + 2.0, sv1 - 2.0, C.skyGlass);
    box(su0 + 4.3, su0 + 4.9, 13.8, 15.6, sv0 + 1.6, sv1 - 1.6, C.skyFrame);
  }

  // =========================================================================
  // 1b. MAIN ENTRANCE in the SSE face, from the photo of August 2024 and the LiDAR: the terrace lies at world height
  //     0.78 m, the walk in front at 0.32 m, the foot of the five steps 4.3 m in front of the wall of the hall. The depth of
  //     the recess and the widths of the doors are read from the photo.
  // =========================================================================
  const walks = walkKit(), W = y => y - y0; // W: from world height to the model's own
  const rect = (u0, u1, yb, yt, v, col) => pushQuad(u0, yb, v, u1, yb, v, u1, yt, v, u0, yt, v, col);               // faces SSE
  const rectV = (v0, v1, yb, yt, u, col, out) => (out > 0 ? pushQuad(u, yb, v1, u, yb, v0, u, yt, v0, u, yt, v1, col) : pushQuad(u, yb, v0, u, yb, v1, u, yt, v1, u, yt, v0, col)); // faces ENE or WSW
  const flat = (u0, u1, v0, v1, y, col) => pushQuad(u0, y, v1, u1, y, v1, u1, y, v0, u0, y, v0, col);                   // faces up
  const bar = (a, b, t, col) => { // square steel bar between two points [u, y, v]
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
    const g = new THREE.BoxGeometry(t, L, t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L)));
    push(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), col);
  };
  const lampOn = (u, y, v, out) => parts.push(paint(new THREE.CylinderGeometry(0.13, 0.15, 0.07, 10).rotateZ(-out * Math.PI / 2).translate(u + out * 0.03, y, v), C.lampGlass, 1));
  const mainY = W(0.78), stepV = 33.1;
  box(26.2, 43.9, -0.8, mainY, 30.4, stepV, C.entry);
  box(door.u0, door.u1, 0.1, mainY, door.v, 30.4, C.entry);
  walks.box(26.2, 44.0, 30.4, stepV, -1, mainY);
  walks.box(door.u0, door.u1, door.v, 30.4, -1, mainY);
  for (let k = 0; k < 5; k++) { // the top edge belongs to the terrace, then four treads
    const y = mainY - k * 0.093, v = stepV + k * 0.38;
    if (k) { box(34.4, 43.6, -0.6, y, v - 0.38, v, C.entry); walks.box(34.4, 43.6, v - 0.38, v, -1, y); }
    flat(34.4, 43.6, v - 0.06, v - 0.005, y + 0.006, C.entryNose);
  }
  for (const [u0, u1, out, from] of [[34.0, 34.4, 1, 33.1], [43.6, 44.0, -1, 31.4]]) { // low walls beside the steps, with handrail and a round light
    const face = out > 0 ? u1 : u0, um = (u0 + u1) / 2, r = Math.min(from + 0.3, 33.1);
    box(u0, u1, -0.6, W(1.2), from, 34.95, C.entryWall);
    walks.wall(u0, u1, from, 34.95, -1, W(1.75));
    bar([um, W(1.2), r + 0.03], [um, W(1.62), r + 0.03], 0.05, C.steel); if (r < 33) bar([um, W(1.62), r], [um, W(1.62), 33.1], 0.05, C.steel);
    bar([um, W(1.62), 33.1], [um, W(1.34), 34.8], 0.05, C.steel); bar([um, W(1.34), 34.8], [um, W(1.2), 34.8], 0.05, C.steel);
    lampOn(face, W(0.72), 34.4, out);
  }
  box(26.2, 34.0, -0.6, W(1.12), stepV, 33.45, C.entryWall); walks.wall(26.2, 34.0, stepV, 33.45, -1, W(1.75)); // front and end of the terrace west of the steps
  box(25.9, 26.2, -0.6, W(1.12), 30.4, 33.45, C.entryWall); walks.wall(25.9, 26.2, 30.4, 33.45, -1, W(1.75));
  box(44.9, 62.5, -0.6, W(1.12), 33.4, 33.72, C.entryWall); // low wall on the other side
  // The concrete beam over the recess, with the name
  box(door.u0, door.u1, W(3.15), 4.25, 30.4, 31.12, C.kump);
  box(door.u0, door.u1, 4.25, 4.95, 30.4, 31.2, C.kump);
  box(door.u0, door.u1, 4.2, 4.27, 30.6, 31.22, C.kumpDark);
  addBlockText('STUDENT UNION MAIN', { sCenter: 38.9, yCenter: W(3.75), letterH: 0.34, maxW: 4.6, emitRect: (s0, s1, yb, yt) => rect(s0, s1, yb, yt, 31.14, C.signCharcoal) });
  // Ceiling, side walls and back wall of the recess: plain double doors at the left, then glass doors
  box(door.u0, door.u1, W(3.65), 4.35, door.v, 30.4, C.kumpSoffit);
  for (const [u, out] of [[door.u0, 1], [door.u1, -1]]) {
    rectV(door.v, 30.4, mainY, W(3.65), u, C.entryPanel, out);
    for (const y of [1.5, 2.2, 2.9]) rectV(door.v, 30.4, W(y), W(y + 0.03), u + out * 0.01, C.entryLine, out);
  }
  rect(door.u0, door.u1, mainY, W(3.65), door.v + 0.02, C.entryPanel);
  rect(35.2, 36.9, mainY, W(3.0), door.v + 0.04, '#b9b8b6'); rect(36.04, 36.06, mainY, W(3.0), door.v + 0.05, C.kumpDark);
  rect(37.1, 42.6, mainY, W(3.65), door.v + 0.04, C.doorFrame);
  for (const [u0, u1] of [[37.15, 37.7], [42.0, 42.55]]) rect(u0, u1, mainY + 0.1, W(2.95), door.v + 0.05, C.glassDark);
  for (let k = 0; k < 5; k++) { const u = 37.78 + k * 0.83; rect(u + 0.09, u + 0.74, mainY + 0.22, W(1.75), door.v + 0.05, C.glassDark); rect(u + 0.09, u + 0.74, W(1.85), W(2.9), door.v + 0.05, C.glassDark); }
  for (let k = 0; k < 3; k++) rect(37.15 + k * 1.82, 38.9 + k * 1.82, W(3.05), W(3.6), door.v + 0.05, C.glassDark);
  // Ground floor of the bays to the right: metal panels under a strip of windows
  for (const i of [4, 5]) {
    const u0 = kPiersU[i] + 0.85, u1 = kPiersU[i + 1] - 0.85;
    box(u0, u1, 0.15, W(2.7), 29.8, 30.35, C.entryPanel);
    for (const y of [1.2, 1.95]) rect(u0, u1, W(y), W(y + 0.03), 30.36, C.entryLine);
    box(u0, u1, W(3.35), 4.95, 30.2, 31.1, C.kump);
  }
  // Blue sign panel beside the steps: two faces, a light band above
  box(44.86, 45.0, W(0.4), W(2.25), 32.0, 33.3, C.spartanBlue);
  box(44.85, 45.01, W(2.25), W(2.6), 32.0, 33.3, C.signText);
  addBlockText('STUDENT UNION', { sCenter: 32.65, yCenter: W(2.42), letterH: 0.13, maxW: 1.15, emitRect: (s0, s1, yb, yt) => rectV(s0, s1, yb, yt, 44.84, C.spartanBlue, -1) });

  // =========================================================================
  // 2. SWEEPING CURVED WEST EXPANSION WING (7th St Paseo & South Terrace)
  //    LiDAR: West Paseo grade -0.78 m, lower canopy +3.3..+3.65 m, curved south
  //    roof +9.55 m, NW sloped solar-panel roof +13.2..+16.5 m.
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

  const sPtsGlass = offsetPoly(sPts, 2.7);    // recessed ground-floor glass curtain wall
  const sPtsGCore = offsetPoly(sPts, 3.2);    // solid ground-floor core strictly behind glass
  const sPtsUpper = offsetPoly(sPts, 1.4);    // 2nd-floor backing wall behind perforated scrim
  const sPtsUCore = offsetPoly(sPts, 1.9);    // solid 2nd-floor core strictly behind scrim
  const sPtsCanopy = offsetPoly(sPts, -0.70); // cantilevered lower canopy outer lip
  const sPtsVisor = offsetPoly(sPts, -0.85);  // upper cantilevered roof visor outer lip
  const sPtsPlanter = offsetPoly(sPts, -4.4); // low curved planter curb along south walkway

  // West Wing ground slab sunk below grade (flush with -0.78 m West Paseo, rising gently toward terrace)
  prism([
    [-99.0, -31.4], [-25.9, -31.4], [-14.1, -30.3], [-14.0, -20.8],
    [-16.5, 19.1], ...sPts.slice().reverse(), [-103.0, -4.7], [-98.9, -4.6],
  ], -1.4, -0.74, C.plinth);

  // West Wing ground-floor & 2nd-floor enclosed interior cores (strictly behind glass & scrim)
  prism([
    [-98.2, -30.5], [-26.2, -30.5], [-15.2, -29.6], [-15.2, 17.5],
    ...sPtsGCore.slice(1).reverse(), [-98.2, sPtsGCore[0][1]],
  ], -0.74, 3.15, C.glassDark);

  prism([
    [-98.4, -30.6], [-26.2, -30.6], [-15.2, -29.8], [-15.2, 18.2],
    ...sPtsUCore.slice(1).reverse(), [-98.4, sPtsUCore[0][1]],
  ], 3.15, 8.85, C.scrimBack);

  // West Wing lower curved roof deck at LiDAR 9.0..9.5 m (warm brownish-grey matching student-union-tables.jpg!)
  prism([
    [-99.0, -31.0], [-25.9, -31.0], [-14.4, -30.0], [-14.4, 19.2],
    ...sPtsVisor.slice(1).reverse(), [-99.0, sPtsVisor[0][1]],
  ], 8.85, 9.48, C.roof);

  // Raised NW Sloped Solar-Panel Volume (LiDAR: +13.2 m at v=+2 rising smoothly to +16.5 m at v=-30.5!
  // Matches student-union-tables.jpg top-left solar array & clerestory wall!)
  {
    const srU0 = -92.5, srU1 = -26.5, srV0 = -30.6, srV1 = -0.5;
    const ySouth = 13.35, yNorth = 16.45;
    // Extrude (shapeX=-v, shapeY=y) along +z, then rotateY(+PI/2) -> (z, y, -x) => u in [0, srU1-srU0], v in [srV0, srV1].
    const prof = new THREE.Shape();
    prof.moveTo(-srV1, 9.35);
    prof.lineTo(-srV0, 9.35);
    prof.lineTo(-srV0, yNorth);
    prof.lineTo(-srV1, ySouth);
    prof.closePath();
    const gVol = new THREE.ExtrudeGeometry(prof, { depth: srU1 - srU0, bevelEnabled: false, curveSegments: 1 });
    gVol.rotateY(Math.PI / 2);
    gVol.translate(srU0, 0, 0);
    push(gVol, C.alum);
    // Crisp white horizontal clerestory trim along south face of raised volume (student-union-tables.jpg)
    box(srU0 - 0.1, srU1 + 0.1, 12.75, 13.45, srV1 - 0.25, srV1 + 0.15, C.alum);
    box(srU0 + 1.0, srU1 - 1.0, 10.6, 12.65, srV1 - 0.05, srV1 + 0.12, C.glass);

    // Dark blue solar panel arrays tilted cleanly along the sloped roof (6 rows x 6 bays)
    const slopeAng = Math.atan2(yNorth - ySouth, srV1 - srV0); // tilts down toward +v (south)
    const spanV = srV1 - srV0;
    const nRows = 5, nCols = 8;
    const padU = 3.2, padV = 2.4;
    const cellU = (srU1 - srU0 - padU * 2) / nCols;
    const cellV = (spanV - padV * 2) / nRows;
    for (let r = 0; r < nRows; r++) {
      const vc = srV0 + padV + (r + 0.5) * cellV;
      const tV = (srV1 - vc) / spanV; // 0 at south, 1 at north
      const yc = ySouth + (yNorth - ySouth) * tV + 0.14;
      for (let c = 0; c < nCols; c++) {
        const uc = srU0 + padU + (c + 0.5) * cellU;
        const pg = new THREE.BoxGeometry(cellU - 0.65, 0.10, cellV - 0.70);
        pg.rotateX(slopeAng);
        pg.translate(uc, yc, vc);
        push(pg, C.solar);
      }
    }
  }

  // Sweeping curved South Facade (ground-paseo.jpg, pw_01.jpg, pw_08.jpg, student-union-tables.jpg)
  for (let i = 0; i < N_SEG; i++) {
    const [au, av] = sPts[i], [bu, bv] = sPts[i + 1];
    const [gau, gav] = i === 0 ? [-99.4, sPtsGlass[0][1]] : sPtsGlass[i];
    const [gbu, gbv] = sPtsGlass[i + 1];
    const [uau, uav] = i === 0 ? [-99.6, sPtsUpper[0][1]] : sPtsUpper[i];
    const [ubu, ubv] = sPtsUpper[i + 1];
    const [cau, cav] = sPtsCanopy[i], [cbu, cbv] = sPtsCanopy[i + 1];
    const [vau, vav] = sPtsVisor[i], [vbu, vbv] = sPtsVisor[i + 1];

    // Ground-floor deeply recessed full-height sunlit glass curtain wall (-0.75..3.10 m)
    addCurtainWall(gau, gav, gbu, gbv, -0.75, 3.10, 0.0, 2.7, 1, C.glass);

    // Lower cantilevered canopy horizontal soffit + crisp silver-white fascia edge (3.05..3.65 m, LiDAR ~3.3 m!)
    prism([[gau, gav], [gbu, gbv], [cbu, cbv], [cau, cav]], 3.08, 3.55, C.alumSoffit);
    segBox(cau, cav, cbu, cbv, 3.04, 3.65, 0.34, -0.10, C.alum, 0.14);

    // Second-floor dark recessed backing glass behind perforated screen (3.60..8.80 m)
    segBox(uau, uav, ubu, ubv, 3.60, 8.80, 0.28, 0.0, C.scrimBack, 0.08);

    // Finely dappled perforated aluminum sunscreen (3.68..7.72 m, proud by 0.48 m)
    addScrimSeg(uau, uav, ubu, ubv, 3.68, 7.72, 0.48, i + 1, 5, 0.95);

    // Slender structural support columns in dark shadow clerestory gap under upper visor (pw_01.jpg!)
    if (i % 2 === 1) {
      const du = bu - au, dv = bv - av, L = Math.hypot(du, dv) || 1;
      const cu = (uau + ubu) / 2 + (-dv / L) * 0.40, cv = (uav + ubv) / 2 + (du / L) * 0.40;
      box(cu - 0.14, cu + 0.14, 7.70, 8.85, cv - 0.14, cv + 0.14, C.alumTrim);
    }

    // Upper cantilevered roof visor & shaded soffit (8.75..9.58 m, LiDAR 9.5 m!)
    prism([[uau, uav], [ubu, ubv], [vbu, vbv], [vau, vav]], 8.75, 9.20, C.alumSoffit);
    segBox(vau, vav, vbu, vbv, 8.72, 9.58, 0.42, -0.14, C.alum, 0.16);

    // Low concrete planter / bench curb curving along the south walkway (ground-paseo.jpg & pw_08.jpg!)
    if (i >= 1 && i <= N_SEG - 3) {
      segBox(sPtsPlanter[i][0], sPtsPlanter[i][1], sPtsPlanter[i + 1][0], sPtsPlanter[i + 1][1], -0.95, 0.35, 0.58, 0.0, C.plinth, 0.08);
    }
  }

  // --- West End Elevation along 7th Street Paseo (ground-paseo.jpg, pw_01.jpg, pw_04.jpg) ---
  // (A) Dramatic silver-white aluminum C-frame entrance nose (u = -104.4..-99.2, v = -4.8..+10.8)
  // FLUSH AT GRADE (-0.75 m rel to building.base) — NO steps (verified by ground-paseo.jpg, pw_01.jpg, 2020 LiDAR!)
  addCurtainWall(-99.4, -4.1, -99.4, 7.1, -0.75, 3.10, 0.0, 2.2, 1, C.glass);
  // Brushed aluminum double entry doors flush with 7th St Paseo paving (ground-paseo.jpg left!)
  box(-99.78, -99.30, -0.75, 1.98, 0.4, 4.6, C.doorFrame);
  box(-99.84, -99.70, -0.68, 1.86, 0.62, 4.38, C.glassDark);
  box(-99.88, -99.73, -0.68, 1.86, 2.43, 2.57, C.doorFrame);
  box(-99.88, -99.73, -0.68, 1.86, 1.50, 1.60, C.doorFrame);
  box(-99.88, -99.73, -0.68, 1.86, 3.40, 3.50, C.doorFrame);
  // Subtle flush concrete threshold apron under the west canopy (matches -0.81 m West Paseo paving!)
  box(-104.2, -99.2, -1.20, -0.80, -4.8, 10.6, C.steps);

  // Sweeping cantilevered lower entrance canopy (u = -104.4..-99.2, y = 3.04..3.65 m — ground-paseo.jpg!)
  box(-104.35, -99.2, 3.08, 3.55, -4.75, 10.65, C.alumSoffit);
  box(-104.50, -104.00, 3.04, 3.65, -4.85, 10.85, C.alum);
  box(-104.35, -99.2, 3.04, 3.65, -4.85, -4.40, C.alum);

  // Signed "STUDENT UNION WEST" on the West Canopy Fascia (ground-paseo.jpg!)
  // West face outward normal is -u: (s0 -> s1 along +v) x (yb -> yt along +y) = (0,0,+1) x (0,+1,0) = (-1,0,0) = -u!
  addBlockText('STUDENT UNION', {
    sCenter: 1.35,
    yCenter: 3.35,
    letterH: 0.38,
    maxW: 7.4,
    emitRect: (s0, s1, yb, yt) => {
      pushQuad(-104.54, yb, s0, -104.54, yb, s1, -104.54, yt, s1, -104.54, yt, s0, C.signCharcoal);
    },
  });
  addBlockText('WEST', {
    sCenter: 6.80,
    yCenter: 3.35,
    letterH: 0.38,
    maxW: 2.4,
    emitRect: (s0, s1, yb, yt) => {
      pushQuad(-104.54, yb, s0, -104.54, yb, s1, -104.54, yt, s1, -104.54, yt, s0, C.signMuted);
    },
  });

  // West nose 2nd-floor perforated aluminum screen (y = 3.68..7.72 m, facing -u)
  box(-99.8, -98.8, 3.60, 8.80, -4.1, 8.4, C.scrimBack);
  addScrimSeg(-100.2, -3.9, -100.2, 8.3, 3.68, 7.72, 0.25, 41, 6, 0.85);
  box(-100.3, -99.95, 7.70, 8.85, 7.6, 7.95, C.alumTrim);

  // Vertical silver-white aluminum C-frame leg on the north flank of the west nose (pw_01.jpg & pw_04.jpg!)
  box(-104.25, -99.2, 3.04, 9.58, -4.95, -4.10, C.alum);
  // Upper overhanging roof visor of the west nose (y = 8.72..9.58 m, joins sPtsVisor[0])
  box(-104.35, -99.0, 8.75, 9.20, -4.85, 10.65, C.alumSoffit);
  box(-104.50, -104.00, 8.72, 9.58, -4.95, 10.95, C.alum);

  // (B) Recessed narrow vertical glass light-slot between silver C-frame and concrete box (pw_04.jpg!)
  box(-99.0, -97.6, -0.75, 10.2, -6.5, -4.85, C.glass);
  box(-99.1, -98.95, -0.75, 10.2, -5.72, -5.60, C.mullion);

  // (C) Bold warm taupe architectural cast-concrete volume (v = -20.2..-6.5, LiDAR ~13.4 m west edge, pw_04.jpg!)
  box(-99.4, -92.4, -1.2, 13.35, -20.2, -6.5, C.westConc);
  box(-99.48, -99.38, -0.7, 13.35, -13.42, -13.30, C.westConcLine);
  box(-99.48, -99.38, 3.2, 3.30, -20.2, -6.5, C.westConcLine);
  box(-99.48, -99.38, 7.1, 7.20, -20.2, -6.5, C.westConcLine);
  box(-99.48, -99.38, 10.8, 10.90, -20.2, -6.5, C.westConcLine);

  // (D) NW Cantilevered Glass Corner Lounge Box (v = -31.4..-20.2, pw_04.jpg far left!)
  box(-98.8, -85.0, -1.2, 3.2, -30.6, -20.2, C.westConc);
  addCurtainWall(-99.0, -30.6, -99.0, -20.4, 1.8, 3.2, 0.05, 3.0, 0, C.glassDark);
  box(-101.8, -85.0, 3.20, 3.95, -31.6, -20.0, C.alum);
  addCurtainWall(-99.4, -30.8, -99.4, -20.4, 3.95, 12.6, 0.0, 3.1, 2, C.glassBright);
  addCurtainWall(-86.0, -31.0, -99.4, -31.0, 3.95, 12.6, 0.0, 3.1, 2, C.glassBright);
  box(-101.8, -85.0, 12.60, 13.45, -31.6, -20.0, C.alum);
  addScrimSeg(-98.6, -31.35, -101.4, -31.35, 4.05, 12.5, 0.14, 55, 6, 0.90);
  box(-101.6, -101.3, 3.95, 12.65, -31.45, -31.15, C.alumTrim);

  // (E) Long straight NNW Facade of the West Wing (v = -31.4, u = -85.0..-14.1, LiDAR 13.0..16.5 m)
  addCurtainWall(-25.8, -31.0, -85.0, -31.0, -0.75, 4.0, 0.0, 3.8, 1, C.glassDark);
  box(-85.0, -25.8, 3.95, 4.55, -31.6, -30.6, C.alum);
  for (let b = 0; b < 6; b++) {
    const uA = -85.0 + b * 9.85, uB = uA + 9.85;
    if (b % 2 === 0) {
      box(uA, uB, 4.55, 12.8, -31.35, -30.6, C.alum);
      addCurtainWall(uB - 1.2, -31.35, uA + 1.2, -31.35, 5.6, 11.4, 0.14, 2.8, 1, C.glass);
    } else {
      addCurtainWall(uB, -31.1, uA, -31.1, 4.55, 12.8, 0.0, 3.2, 2, C.glass);
    }
  }
  box(-85.0, -25.6, 12.6, 13.45, -31.7, -30.6, C.alum);
  box(-26.0, -14.1, -0.75, 12.8, -30.4, -20.5, C.alum);
  addCurtainWall(-14.5, -30.3, -25.5, -30.3, -0.75, 12.0, 0.12, 3.2, 2, C.glass);
  box(-26.0, -14.0, 12.0, 12.95, -30.6, -29.8, C.alum);

  // =========================================================================
  // 3. NEUTRAL GLASS ATRIUM BUFFER CONNECTORS (South Plaza & North Entries)
  //    LiDAR roof = 9.55 m. Crisp bright silver-white mullions (pw_02.jpg, student-union-tables.jpg).
  // =========================================================================
  box(-16.5, 3.8, -1.0, 0.55, -20.8, 19.6, C.plinth);
  box(-15.5, 3.8, 0.55, 9.25, -20.2, 19.2, C.roof);

  // Two white atrium roof skylights visible in student-union-tables.jpg north of the tower
  box(-14.2, -4.2, 9.25, 10.35, 9.0, 15.5, C.skyFrame);
  box(-13.8, -4.6, 10.35, 10.48, 9.4, 15.1, C.alumTrim);
  box(-14.2, -4.2, 9.25, 10.25, -1.0, 5.0, C.skyFrame);

  // South Plaza 2-story glass atrium portal (u = -12.2..+0.6, v = +19.2, H = 9.55 m — pw_02.jpg!)
  box(-16.6, -12.2, 0.55, 9.55, 18.8, 20.6, C.alum);
  addCurtainWall(-12.2, 19.2, 0.6, 19.2, 0.55, 8.95, 0.0, 1.6, 2, C.glassBright, C.mullionLt);
  box(-12.4, 0.8, 8.95, 9.58, 18.8, 20.0, C.alum);
  // Double entry doors + crisp aluminum canopy at Upper South Terrace level (y = 0.58 m — pw_02.jpg!)
  box(-9.2, -3.0, 0.58, 3.25, 19.3, 19.72, C.doorFrame);
  box(-9.0, -3.2, 0.64, 3.10, 19.68, 19.80, C.glassDark);
  for (const du of [-7.55, -6.10, -4.65]) {
    box(du - 0.05, du + 0.05, 0.64, 3.10, 19.74, 19.86, C.doorFrame);
  }
  box(-9.4, -2.8, 3.20, 3.52, 19.2, 20.3, C.alum);

  // North Atrium Buffer Connector (u = -14.0..+0.4, v = -20.5, H = 9.55 m)
  addCurtainWall(0.4, -20.5, -14.0, -20.5, 0.15, 8.95, 0.0, 2.2, 2, C.glass, C.mullionLt);
  box(-14.2, 0.6, 8.95, 9.58, -21.2, -20.0, C.alum);
  for (let st = 0; st < 3; st++) {
    const sv = -21.0 - st * 0.8;
    box(-11.0, -2.5, -0.6, 0.15 - st * 0.15, sv - 0.8, sv, C.steps);
  }

  // =========================================================================
  // 4. ICONIC PERFORATED STUDENT UNION BEACON TOWER (LiDAR max = 19.44 m!)
  //    Centered at u = -13.8, v = +26.8 (cleanly wraps w1460567278: 5.0 m x 5.0 m x 9.2 m).
  //    Verified from pw_02, pw_09, ground-paseo.jpg, student-union-tables.jpg:
  //    - Solid silver-white vertical C-spine stands on the NNW (-v) face, folding forward
  //      across the top cap to cantilever past the SSE (+v) face!
  //    - Finely dappled perforated aluminum screen wraps WSW (-u), SSE (+v), and ENE (+u) faces.
  //    - Truly open sunlit clerestory gap (17.30..18.75 m) supported by 4 slender corner struts.
  //    - Architectural concrete/stone pedestal base (-0.8..2.6 m) with corner pilasters.
  // =========================================================================
  const twU = -13.8, twV = 26.8, twHW = 2.68; // 5.36 m x 5.36 m cleanly wraps w1460567278
  // Concrete/stone pedestal base with crisp corner pilasters & recessed side panels (student-union-tables.jpg)
  box(twU - twHW - 0.08, twU + twHW + 0.08, -0.9, 2.55, twV - twHW - 0.08, twV + twHW + 0.08, C.plinthDark);
  box(twU - twHW - 0.16, twU + twHW + 0.16, 2.38, 2.65, twV - twHW - 0.16, twV + twHW + 0.16, C.plinth);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    box(twU + su * (twHW - 0.25) - 0.42, twU + su * (twHW - 0.25) + 0.42, -0.9, 2.55,
      twV + sv * (twHW - 0.25) - 0.42, twV + sv * (twHW - 0.25) + 0.42, C.plinth);
  }
  // Inner dark shaft core (encloses w1460567278 up to y = 17.25 m; stops BELOW clerestory so sky shines through!)
  box(twU - twHW + 0.12, twU + twHW - 0.12, 2.65, 17.25, twV - twHW + 0.12, twV + twHW - 0.12, C.scrimBack);
  // Finely dappled perforated aluminum wrap on SSE (+v), WSW (-u), and ENE (+u) faces!
  addScrimSeg(twU - twHW, twV + twHW, twU + twHW, twV + twHW, 2.65, 17.30, 0.14, 71, 16, 0.56); // SSE (+v)
  addScrimSeg(twU - twHW, twV - twHW, twU - twHW, twV + twHW, 2.65, 17.30, 0.14, 79, 16, 0.56); // WSW (-u)
  addScrimSeg(twU + twHW, twV + twHW, twU + twHW, twV - twHW, 2.65, 17.30, 0.14, 83, 16, 0.56); // ENE (+u)
  // Iconic silver-white aluminum vertical C-spine on the NNW (-v) face folding into the top cap (pw_02, pw_09, ground-paseo!)
  box(twU - twHW - 0.16, twU + twHW + 0.16, 2.65, 19.45, twV - twHW - 0.42, twV - twHW + 0.18, C.alum);
  // Subtle horizontal panel seam lines on the NNW vertical C-spine
  for (let sy = 5.2; sy < 18.5; sy += 2.6) {
    box(twU - twHW - 0.20, twU + twHW + 0.20, sy - 0.03, sy + 0.03, twV - twHW - 0.44, twV - twHW + 0.20, C.alumTrim);
  }
  // Truly open sunlit 1.45 m clerestory gap (17.30..18.75 m) supported by 4 slender corner struts
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    box(twU + su * (twHW - 0.30) - 0.18, twU + su * (twHW - 0.30) + 0.18, 17.25, 18.80,
      twV + sv * (twHW - 0.30) - 0.18, twV + sv * (twHW - 0.30) + 0.18, C.alumTrim);
  }
  // Flat cantilevered tower cap roof (18.75..19.45 m, folding from NNW spine & cantilevering forward past SSE!)
  box(twU - twHW - 0.55, twU + twHW + 0.55, 18.75, 19.05, twV - twHW - 0.45, twV + twHW + 1.35, C.alumSoffit);
  box(twU - twHW - 0.60, twU + twHW + 0.60, 19.05, 19.45, twV - twHW - 0.48, twV + twHW + 1.40, C.alum);
  // Subtle roof seam grooves on top cap (student-union-tables.jpg)
  for (const sv of [-0.6, 1.4]) {
    box(twU - twHW - 0.55, twU + twHW + 0.55, 19.44, 19.49, twV + sv - 0.05, twV + sv + 0.05, C.alumTrim);
  }

  // =========================================================================
  // 5. SOUTH PLAZA TERRACE, TREE PLANTERS, STAIRS, RAMP & TEAL UMBRELLA TABLES
  //    Matched to student-union-tables.jpg, ground-paseo.jpg, pw_02.jpg, pw_08.jpg & 2020 LiDAR:
  //    - Lower Cafe Terrace: y = -0.15 m (LiDAR -0.16..-0.18 m), pinkish-tan paving, 11 teal umbrellas,
  //      south retaining curb + 3 square planters wrapping the existing LiDAR trees.
  //    - Large square planted bed SW of tower + connecting 5-step stairs + angled low concrete wall.
  //    - Upper South Atrium Terrace: y = +0.58 m (LiDAR +0.55..+0.67 m), pinkish-tan paving.
  //    - Wide 6-step main south entrance stairs with 3 handrails + accessible ramp along south of tower.
  // =========================================================================
  const cafeY = 0.04;
  const upperY = 0.68;
  const walkY = -0.06;

  // Lower Cafe Terrace raised pinkish-tan slab (u = -85..-27.5, south of curved planter curb to v = 31.8)
  const cafeNorth = sPtsPlanter.slice(2, 10); // u roughly -86..-30, v roughly 14..22
  prism([
    [-85.0, 14.5], ...cafeNorth, [-27.5, 22.0], [-27.5, 31.8], [-68.2, 31.8], [-68.2, 30.55], [-72.0, 30.55],
    [-72.6, 31.6], [-73.5, 31.3], [-78.85, 26.3], [-83.9, 24.0], [-85.0, 23.8], // makes room for the round plaza (chavez_plaza.js, which draws the wall)
  ], -1.10, cafeY, C.terrace);
  // Four steps from the walk beside the end of that wall
  for (let k = 0; k < 4; k++) box(-72.0, -68.2, -1.10, cafeY - (k + 1) * 0.114, 30.55 + k * 0.375, 30.93 + k * 0.375, C.steps);
  // Concrete retaining edge along south & west rim of Cafe Terrace (ground-paseo.jpg & student-union-tables.jpg)
  box(-68.2, -27.5, -1.10, cafeY + 0.16, 31.45, 32.05, C.plinth);
  box(-85.4, -84.8, -1.10, cafeY + 0.16, 14.5, 23.9, C.plinth);

  // 3 Square/rectangular tree planters along south edge of cafe terrace (wrapping existing LiDAR trees!)
  for (const [pu, pv, hw, hd] of [
    [-54.3, 28.1, 2.2, 2.4],
    [-46.5, 29.6, 2.0, 2.0],
    [-36.3, 27.1, 2.0, 2.0],
  ]) {
    box(pu - hw, pu + hw, cafeY - 0.02, cafeY + 0.16, pv - hd, pv + hd, C.plinth);
    box(pu - hw + 0.25, pu + hw - 0.25, cafeY + 0.02, cafeY + 0.19, pv - hd + 0.25, pv + hd - 0.25, C.soil);
  }

  // 11 Teal Umbrella Cafe Tables arranged in 3 staggered rows on the cafe terrace (student-union-tables.jpg & ground-paseo.jpg!)
  // All placed strictly clear of the 3 trees, curved walk, and street_props benches/lamps (u=-45..-33, v=29..32).
  const tables = [
    [-77.0, 19.5], [-70.5, 18.8], [-64.0, 18.6], [-57.5, 19.0],
    [-73.5, 24.0], [-67.0, 23.6], [-60.5, 23.8], [-51.5, 21.2],
    [-45.5, 21.8], [-39.5, 22.6], [-34.0, 23.2],
  ];
  for (const [tu, tv] of tables) {
    // Pole + dark round tabletop (6-sided cylinder) + teal 6-sided umbrella canopy + 2 compact chair pairs
    const pole = new THREE.CylinderGeometry(0.05, 0.05, 2.25, 6);
    pole.translate(tu, cafeY + 1.12, tv);
    push(pole, C.tableDark);
    const top = new THREE.CylinderGeometry(0.62, 0.62, 0.07, 6);
    top.translate(tu, cafeY + 0.76, tv);
    push(top, C.tableDark);
    const cone = new THREE.ConeGeometry(1.38, 0.44, 6);
    cone.translate(tu, cafeY + 2.30, tv);
    push(cone, C.umbrella);
    // 4 compact cafe chairs around table
    for (const [du, dv] of [[0.78, 0], [-0.78, 0], [0, 0.78], [0, -0.78]]) {
      box(tu + du - 0.20, tu + du + 0.20, cafeY, cafeY + 0.46, tv + dv - 0.20, tv + dv + 0.20, C.tableDark);
    }
  }

  // Large Square Planted Bed SW of Beacon Tower (u = -27.5..-19.2, v = 26.2..33.6 — student-union-tables.jpg & pw_09.jpg!)
  box(-27.5, -19.2, -1.10, cafeY + 0.55, 26.2, 33.6, C.plinth);
  box(-27.1, -19.6, cafeY + 0.15, cafeY + 0.45, 26.6, 33.2, C.soil);
  // Low lush shrub mass inside the large planter (matches student-union-tables.jpg & pw_09.jpg)
  for (const [su, sv, rad, sh] of [
    [-25.2, 28.4, 1.5, 0.85], [-21.6, 28.2, 1.6, 0.95], [-23.4, 31.2, 1.8, 0.90], [-25.6, 31.6, 1.2, 0.75],
  ]) {
    const sg = new THREE.DodecahedronGeometry(rad, 0);
    sg.scale(1.0, sh / rad, 1.0);
    sg.translate(su, cafeY + 0.45 + sh * 0.45, sv);
    push(sg, C.shrub);
  }

  // Connecting 5-step stairs rising east from Lower Cafe Terrace (-0.15 m) to Upper South Terrace (+0.58 m)
  // (student-union-tables.jpg: tucked immediately west/north of the large square tree planter!)
  for (let st = 0; st < 5; st++) {
    const su0 = -28.0 + st * 0.65, su1 = su0 + 0.68;
    const sy = cafeY + ((st + 1) / 5) * (upperY - cafeY);
    box(su0, su1, -0.9, sy, 20.6, 26.0, C.steps);
  }
  // Long low angled concrete wall north of the large tree planter (student-union-tables.jpg!)
  segBox(-31.8, 22.8, -17.6, 25.0, -0.9, upperY + 0.55, 0.42, 0.0, C.plinth, 0.0);

  // Upper South Atrium Terrace pinkish-tan paved deck (u = -24.8..+5.5, v = 19.2..31.4, y = +0.58 m)
  box(-24.8, 5.5, -1.0, upperY, 19.2, 31.4, C.terrace);
  // Concrete retaining rim around east edge of Upper South Terrace (meeting Kump Hall corner)
  box(5.15, 5.65, -1.0, upperY + 0.35, 28.8, 31.6, C.plinth);
  box(0.5, 5.65, -1.0, upperY + 0.35, 31.15, 31.65, C.plinth);

  // Wide Main South Entrance Stairs (u = -10.5..+0.5, v = 31.2..34.8, 6 broad steps + 3 handrails — pw_02 & student-union-tables!)
  for (let st = 0; st < 6; st++) {
    const sv0 = 31.2 + st * 0.60, sv1 = sv0 + 0.62;
    const sy = upperY - (st / 6) * (upperY - walkY);
    box(-10.5, 0.5, -1.0, sy, sv0, sv1, C.steps);
  }
  // Low concrete cheek walls flanking the main south stairs
  box(-11.1, -10.5, -1.0, upperY + 0.45, 31.0, 35.0, C.plinth);
  box(0.5, 1.1, -1.0, upperY + 0.45, 31.0, 35.0, C.plinth);
  // 3 slender brushed-aluminum handrails (left, center, right — exact match to pw_02.jpg & student-union-tables.jpg!)
  const mainSlope = Math.atan2(upperY - walkY, 3.6);
  for (const ru of [-10.35, -5.0, 0.35]) {
    const rg = new THREE.BoxGeometry(0.06, 0.06, 3.75);
    rg.rotateX(mainSlope);
    rg.translate(ru, (upperY + walkY) / 2 + 0.92, 33.0);
    push(rg, C.alumTrim);
    box(ru - 0.03, ru + 0.03, upperY, upperY + 0.92, 31.25, 31.31, C.alumTrim);
    box(ru - 0.03, ru + 0.03, walkY, walkY + 0.92, 34.70, 34.76, C.alumTrim);
  }

  // Accessible Concrete Ramp along the south face of the Beacon Tower (student-union-tables.jpg & pw_02.jpg!)
  // Rises gently from walkY (-0.22 m) at u = -11.1 westward to upperY (+0.58 m) at u = -19.2, then turns north onto terrace!
  for (let s = 0; s < 8; s++) {
    const uA = -11.1 - s * 1.02, uB = uA - 1.04;
    const sy = walkY + ((s + 0.5) / 8) * (upperY - walkY);
    box(uB, uA, -1.0, sy, 31.4, 33.8, C.steps);
  }
  // Low concrete retaining curb along the south edge of the accessible ramp
  box(-19.4, -10.9, -1.0, upperY + 0.38, 33.75, 34.25, C.plinth);
  box(-19.5, -19.0, -1.0, upperY + 0.38, 31.4, 34.25, C.plinth);

  // =========================================================================
  // 6. EAST EXPANSION WING with the entrance STUDENT UNION EAST and the glass wall of the theater below
  //    LiDAR in world heights: roof 10.45 m, canopy 4.5 m, terrace 0.75 m, floor in front of the theater -3.7 m, plaza 0.1 m.
  //    Photos of August 2024 give the frame of white panels with its open end, the glass corner, the screen and the steps.
  //    The courtyard itself, its bridge and its stairs are in theater_courtyard.js.
  // =========================================================================
  const eastFootprint = [
    [66.4, 6.5], [70.6, 6.0], [85.2, 10.3], [100.1, 13.7],
    [100.0, 19.3], [96.2, 20.9], [96.2, 28.4], [97.9, 28.3],
    [97.9, 33.1], [66.4, 33.1],
  ];
  // The plinth goes down to the floor of the courtyard
  prism(eastFootprint, -4.35, 0.15, C.plinth);
  prism([[67.2, 8.2], [70.8, 7.8], [85.0, 12.0], [98.5, 15.1], [98.5, 18.8], [95.2, 20.4], [95.2, 28.8], [96.8, 28.8], [96.8, 31.8], [67.2, 31.8]], 0.15, 9.55, C.scrimBack);

  // Roof: a white visor that reaches past the walls at the east end
  const visor = [[66.4, 6.5], [70.6, 6.0], [85.2, 10.3], [101.6, 14.04], [101.6, 20.0], [96.45, 20.0], [96.45, 28.2], [98.7, 28.2], [98.7, 33.7], [66.4, 33.7]];
  prism(visor, 9.42, 9.58, C.alumSoffit);
  prism(visor, 9.58, 10.26, C.white);
  const joint = (a, b, n, yb, yt, off) => { // upright joints on a face seen from outside: a at the left end
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L;
    for (let k = 1; k < n; k++) { const s = L * k / n, u = a[0] + du * s - dv * off, v = a[1] + dv * s + du * off; pushQuad(u - du * 0.015, yb, v - dv * 0.015, u + du * 0.015, yb, v + dv * 0.015, u + du * 0.015, yt, v + dv * 0.015, u - du * 0.015, yt, v - dv * 0.015, C.whiteLine); }
  };
  joint([101.6, 14.04], [85.2, 10.3], 8, 9.58, 10.26, 0.01); joint([85.2, 10.3], [70.6, 6.0], 7, 9.58, 10.26, 0.01);

  // Ground floor: glass wall behind the terrace, with two pairs of white doors; thin canopy over it
  addCurtainWall(98.75, 13.4, 85.2, 10.3, 0.15, 4.10, -1.05, 1.95, 1, C.glass);
  addCurtainWall(85.2, 10.3, 70.6, 6.0, 0.15, 4.10, -1.05, 1.95, 1, C.glass);
  const terY = W(0.75), wing = (u, off) => [u, 10.3 + (u - 85.2) * 0.2287 + off]; // the NNW face of the wing east of u 85.2, `off` behind it
  for (const [u0, u1] of [[92.0, 93.75], [89.2, 90.95]]) {
    const face = (a, b, yb, yt, off, col) => { const p = wing(a, off), q = wing(b, off); pushQuad(q[0], yb, q[1], p[0], yb, p[1], p[0], yt, p[1], q[0], yt, q[1], col); };
    face(u0, u1, terY, W(3.05), 0.87, C.doorFrame);
    for (const k of [0, 1]) face(u0 + 0.12 + k * 0.85, u0 + 0.78 + k * 0.85, terY + 0.15, W(2.9), 0.85, C.glassDark);
  }
  prism([[70.95, 4.88], [85.5, 9.17], [101.9, 12.92], [101.9, 20.0], [95.2, 20.0], [85, 12], [70.8, 8]], 4.03, 4.32, C.alum);

  // Perforated screen: plain sheets; theater_courtyard.js draws the holes
  const [scrB, scrT] = [4.42, 8.6];
  segBox(99.75, 13.97, 85.12, 10.63, scrB, scrT, 0.08, 0, C.scrimBase); segBox(85.12, 10.63, 71.3, 6.56, scrB, scrT, 0.08, 0, C.scrimBase);
  segBox(99.78, 18.6, 99.78, 14.0, scrB, scrT, 0.08, 0, C.scrimBase);
  for (const u of [99.3, 95.4, 91.1, 86.8]) box(u - 0.09, u + 0.09, scrT - 0.1, 9.44, wing(u, 0.42)[1], wing(u, 0.6)[1], C.alumTrim); // posts in the open strip above it
  for (const u of [82.4, 78, 73.6]) { const v = 10.63 + (u - 85.12) * 0.2945; box(u - 0.09, u + 0.09, scrT - 0.1, 9.44, v + 0.1, v + 0.28, C.alumTrim); }

  // White panel volume over the entrance: closed towards the SSE, open towards the walk behind a narrow strip
  box(94.0, 101.63, 4.0, 9.42, 19.72, 20.03, C.white); box(101.32, 101.63, 4.32, 9.42, 18.3, 19.72, C.white);
  box(99.86, 101.32, 4.32, 9.42, 18.6, 18.75, C.white);
  for (let k = 1; k < 6; k++) { const y = 4.03 + k * 1.04; rect(94.0, 101.6, y - 0.012, y + 0.012, 20.04, C.whiteLine); rectV(18.3, 20.0, y - 0.012, y + 0.012, 101.64, C.whiteLine, 1); }
  rect(97.79, 97.81, 4.03, 9.42, 20.042, C.whiteLine);
  box(70.7, 71.25, 4.03, 9.5, 5.95, 8.0, C.white); // the other end of the frame
  // Glass corner below: doors towards the walk
  addCurtainWall(98.62, 18.95, 98.62, 14.4, 0.15, 4.03, 0.0, 1.5, 1, C.glassDark, C.mullion);
  addCurtainWall(95.4, 18.95, 98.62, 18.95, 0.15, 4.03, 0.0, 1.07, 1, C.glassDark, C.mullion);
  rectV(15.2, 17.6, terY, W(3.1), 98.84, C.doorFrame, 1);
  for (let k = 0; k < 4; k++) for (const [yb, yt] of [[0.95, 1.7], [1.8, 2.95]]) rectV(15.27 + k * 0.585, 15.77 + k * 0.585, W(yb), W(yt), 98.85, C.glassDark, 1);
  addBlockText('STUDENT UNION EAST', { sCenter: -15.4, yCenter: 4.175, letterH: 0.24, maxW: 4.4, emitRect: (s0, s1, yb, yt) => rectV(-s1, -s0, yb, yt, 101.92, C.signCharcoal, 1) });

  // Light plaster wall beside it, a plaque, a concrete base with a wooden bench on it, and the south corner
  box(95.0, 96.4, -0.8, 9.5, 20.0, 28.2, C.plaster); box(95.9, 96.4, 9.5, 10.2, 20.0, 28.2, C.plaster);
  box(94.0, 96.4, -0.8, 4.03, 19.1, 20.0, C.plaster);
  for (const y of [3.4, 6.8]) rectV(20.0, 28.2, y, y + 0.03, 96.41, C.whiteLine, 1);
  for (const v of [22.7, 25.5]) rectV(v, v + 0.03, -0.6, 10.26, 96.412, C.whiteLine, 1);
  rectV(20.6, 21.2, W(1.9), W(2.6), 96.43, C.mullion, 1);
  box(96.4, 97.15, -0.6, W(0.45), 24.4, 28.2, C.entry); box(96.42, 97.2, W(0.45), W(0.53), 24.5, 28.1, '#a5774f');
  walks.box(96.4, 97.2, 24.4, 28.2, -1, W(0.53));
  box(95.5, 97.94, -0.8, 4.1, 28.2, 33.14, C.plaster);
  box(95.5, 98.7, 4.32, 9.42, 28.2, 33.7, C.white); box(95.5, 99.3, 4.08, 4.32, 28.0, 34.2, C.alum);
  for (let k = 1; k < 6; k++) { const y = 4.32 + k * 0.95; rectV(28.2, 33.7, y - 0.012, y + 0.012, 98.71, C.whiteLine, 1); }
  // SSE face
  addCurtainWall(67.4, 32.0, 95.6, 32.0, 0.15, 4.10, 0.0, 3.0, 1, C.glass);
  segBox(66.6, 33.1, 95.6, 33.1, 4.05, 4.60, 1.15, -0.5, C.alum, 0.1);
  addScrimSeg(67.4, 32.8, 95.5, 32.8, 4.60, 9.10, 0.2, 121, 5, 0.95);

  // The terrace of the entrance and its six long steps, which turn around both corners
  const foot = [[[98.9, 7.0], [103.25, 7.95]], [[103.25, 7.95], [100.05, 24.0]], [[100.05, 24.0], [96.3, 23.15]]]; // lower edges
  const inset = d => foot.map(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nu = -(b[1] - a[1]) / L, nv = (b[0] - a[0]) / L; return [[a[0] + nu * d, a[1] + nv * d], [b[0] + nu * d, b[1] + nv * d]]; });
  const cross = ([a, b], [c, d]) => { const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / (r[0] * q[1] - r[1] * q[0]); return [a[0] + r[0] * t, a[1] + r[1] * t]; };
  for (let k = 0; k < 6; k++) {
    const [n, e, q] = inset(k * 0.34), y = W(0.1 + (k + 1) * 0.65 / 6);
    const ring = [cross(n, [[98.9, 0], [98.9, 1]]), cross(n, e), cross(e, q), cross(q, [[96.3, 0], [96.3, 1]])];
    ring.push(...(k < 5 ? [[96.3, 12], [98.9, 12]] : [[96.3, 16], [92.6, 14], [92.6, 6.2], [96.5, 7.4], [98.9, 7.4]])); // the last one is the terrace
    prism(ring, -0.7, y, C.entry); walks.prism(ring, -1, y);
  }
  // Low wall between the steps and the way up from the plaza
  const low = [[98.93, 8.74], [98.5, 8.74], [97.75, 0.25], [98.15, 0.2], [98.93, 7.0]];
  prism(low, -0.7, W(1.02), C.entryWall); walks.prism(low, -1, W(1.02));
  // Handrails: two on the way down to the SSE, one towards the walk
  for (const [a, b] of [[[97.3, 21.4], [97.3, 23.9]], [[99.0, 21.6], [99.0, 24.4]], [[100.35, 14.1], [102.45, 14.5]], [[101.3, 9.6], [103.1, 10.0]]]) {
    const yT = W(1.65), yB = W(1.0);
    bar([a[0], terY - 0.1, a[1]], [a[0], yT, a[1]], 0.045, C.steel); bar([b[0], -0.2, b[1]], [b[0], yB, b[1]], 0.045, C.steel); bar([a[0], yT, a[1]], [b[0], yB, b[1]], 0.045, C.steel);
    for (let t = 0; t < 1; t += 0.25) { const p = (q, k) => q[k] + (b[k] - a[k]) * 0.25; const u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, u1 = p([u, v], 0), v1 = p([u, v], 1); walks.wall(Math.min(u, u1) - 0.03, Math.max(u, u1) + 0.03, Math.min(v, v1) - 0.03, Math.max(v, v1) + 0.03, -0.6, W(1.6)); }
  }

  // Lower floor: the glass wall of the theater under the terrace, and the wall of the old hall beside it
  const lowF = W(-3.7), lowT = W(-0.02);
  addCurtainWall(92.6, 11.99, 85.2, 10.3, lowF, lowT, 0.14, 1.85, 0, C.glass, C.mullion);
  addCurtainWall(85.2, 10.3, 70.6, 6.0, lowF, lowT, 0.14, 1.9, 0, C.glass, C.mullion);
  segBox(92.6, 11.99, 85.2, 10.3, lowT - 1.05, lowT - 0.97, 0.09, 0.26, C.mullion); segBox(85.2, 10.3, 70.6, 6.0, lowT - 1.05, lowT - 0.97, 0.09, 0.26, C.mullion);
  const glass = (s0, s1, yb, yt, off, col) => { const p = (s, o) => [70.6 + 0.9593 * s + 0.2825 * o, 6.0 + 0.2825 * s - 0.9593 * o], a = p(s1, off), b = p(s0, off); pushQuad(a[0], yb, a[1], b[0], yb, b[1], b[0], yt, b[1], a[0], yt, a[1], col); }; // s along the glass from u 70.6
  glass(14.9 - 9.2, 14.9 - 5.0, lowF, lowT - 1.0, 0.33, C.doorFrame);
  for (let k = 0; k < 4; k++) glass(5.8 + k * 1.03, 6.7 + k * 1.03, lowF + 0.12, lowT - 1.12, 0.345, k % 2 ? C.glassDark : C.glass);
  box(64.0, 67.72, -4.35, 0.18, -11.5, 7.0, C.kump);
  addCurtainWall(67.76, 5.4, 67.76, -8.2, lowF, W(-1.25), 0.0, 2.3, 0, C.glassDark, C.mullion);
  rectV(-2.6, 1.6, lowF + 0.1, W(-1.3), 67.93, C.spartanBlue, 1);

  // =========================================================================
  // MERGE ALL PARTS INTO ONE SINGLE MESH (1 draw call, flat-shaded vertex colors)
  // =========================================================================
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = ry;

  // Walkable surfaces for the raised South Terrace, connecting stairs, wide main south stairs, and accessible ramp
  mesh.userData.floorAt = (wx, wz) => {
    const dx = wx - cx, dz = wz - cz;
    const u = dx * cosR - dz * sinR;
    const v = dx * sinR + dz * cosR;
    // Upper South Atrium Terrace
    if (u >= -24.8 && u <= 5.5 && v >= 19.2 && v <= 31.4) return y0 + upperY;
    // Wide Main South Entrance Stairs (u in [-10.5, 0.5], v in [31.2, 34.8])
    if (u >= -10.5 && u <= 0.5 && v > 31.2 && v <= 34.8) {
      const t = (v - 31.2) / 3.6;
      return y0 + upperY * (1 - t) + walkY * t;
    }
    // Accessible Ramp south of Beacon Tower (u in [-19.2, -11.1], v in [31.4, 33.8])
    if (u >= -19.2 && u <= -11.1 && v >= 31.4 && v <= 33.8) {
      const t = (-11.1 - u) / 8.1;
      return y0 + walkY * (1 - t) + upperY * t;
    }
    // Terrace Connecting Stairs (u in [-28.0, -24.75], v in [20.6, 26.0])
    if (u >= -28.0 && u <= -24.75 && v >= 20.6 && v <= 26.0) {
      const t = (u + 28.0) / 3.25;
      return y0 + cafeY * (1 - t) + upperY * t;
    }
    // Lower Cafe Terrace (u in [-85.0, -27.5], v in [14.5, 31.8])
    if (u >= -72.0 && u <= -68.2 && v > 30.55 && v <= 32.05) return y0 + cafeY - 0.57 * (v - 30.55) / 1.5; // the four steps
    if (u < -72.0 && v > 24.2 + 0.455 * (u + 84) + 0.47 * Math.max(0, u + 79)) return -Infinity;            // the cut corner
    if (u >= -85.0 && u <= -27.5 && v >= 14.5 && v <= 31.8) return y0 + cafeY;
    return -Infinity;
  };

  // The entrances: steps, terraces, low walls and railings, and an outline that leaves the recess, the ground under the
  // overhang and the terrace up to the glass of the east wing open.
  walks.install(mesh);
  const uvOf = ([x, z]) => [(x - cx) * cosR - (z - cz) * sinR, (x - cx) * sinR + (z - cz) * cosR], xzOf = ([u, v]) => [cx + u * cosR + v * sinR, cz - u * sinR + v * cosR];
  const outline = [];
  for (const p of building.rings[0]) {
    const [u, v] = uvOf(p), near = (a, b) => Math.hypot(u - a, v - b) < 0.35;
    if (v > 33 && u > 26.2 && u < 44) { // from u 44 to 26.2: around the terrace of the main entrance, once
      if (!outline.open) outline.push(...[[44, 33.75], [44, 31.3], [42.95, 31.3], [42.95, 21.7], [34.85, 21.7], [34.85, 31.3], [33.15, 31.3], [33.15, 30.45], [26.2, 30.45], [26.2, 33.75]].map(xzOf));
      outline.open = true;
    } else if (near(70.6, 6)) outline.push(xzOf([70.3, 7]));
    else if (near(85.3, 10.4)) outline.push(xzOf([85, 11.3]));
    else if (near(100.1, 13.7)) outline.push(xzOf([98.8, 14.45]));
    else if (near(100, 19.4)) outline.push(xzOf([98.8, 19.2]), xzOf([96.4, 19.2]));
    else if (near(67.7, -0.5)) outline.push(...[[67.7, -8.05], [64.95, -8.05], [64.95, -1.85], [67.7, -1.85]].map(xzOf), p); // the bridge to the upper doors
    else if (!near(93.9, 19.5) && !near(93.9, 20.9)) outline.push(p);
  }
  mesh.userData.collide = [outline];

  return mesh;
}

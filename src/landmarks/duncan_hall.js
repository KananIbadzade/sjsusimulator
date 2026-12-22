// landmarks/duncan_hall.js: Carl D. Duncan Hall of Science (DH) — SJSU (OSM w25774763, completed 1967).
// Seen: street photos from S 5th St looking north (January 2020) and from E San Salvador St looking west (November 2014),
// a Wikimedia Commons photo from the north (2012), two undated archive photos, and an overhead campus drawing.
// Measured: outline, floor levels (4.06 m apart), roof levels, screens and the low east wing, from the April 2020 LiDAR.
// Inferred: roof partitions and skylights (drawing), court facades and walls above the low east wing (street side grid).
// North terrace planters, end wall doors, east dock and court beds: from an earlier version, not checked again.
// - Aligned to the exact 12-vertex U/C-shaped OSM outer ring (twin 84 m parallel wings connected by an east central
//   spine, with a 46 m deep west-opening courtyard).
// - Crisp off-white / pale limestone-cream mid-century precast concrete 3D eggcrate brise-soleil facade grid
//   (~0.88 m deep) spanning 5 uniform upper lab stories above a deeply recessed ground-floor colonnade/loggia
//   raised on a concrete terrace plinth with dark metal railings and wide central entrance steps.
// - 7 m bays with a half bay at each end; each bay has a narrow, two wide and a narrow window between thin fins.
// - Monolithic off-white concrete wing end walls with recessed central vertical stairwell window slots; east & west
//   spine walls with central vertical lobby window stacks and recessed ground-floor breezeway entries.
// - Roof at 28.8 with no rail: a dark louver screen on the north wing, a tall middle spine, and a glass wall, dark
//   screens, a curved greenhouse and a flat glass roof on the south wing.
import { addBlockText } from './garage_kit.js';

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
    concrete: '#f1f0ec',       // crisp bright white-ivory precast concrete grid, piers & end walls
    concreteBright: '#f7f6f2', // crisp parapet coping, fascia & sun-catching shelf edges
    concreteSoffit: '#cfd1d3', // shaded underside of deep brise-soleil eggcrate shelves
    concreteShade: '#c3c2bc',  // recessed Level 1 colonnade core wall
    colonnadeCeil: '#a6a39b',  // shaded loggia ceiling soffit behind colonnade piers
    plinth: '#deddd7',         // raised concrete terrace plinth & apron
    steps: '#cac8c0',          // broad entrance steps & risers
    planter: '#ebe9e2',        // crisp white concrete terrace planter curb
    foliage: '#4a773a',        // lush planter greenery along terrace
    foliageHi: '#5c8c46',      // sunlit upper planter shrub foliage
    glass: '#24313b',          // deep dark charcoal-slate recessed lab window glass
    glassAlt: '#2e3e4a',       // subtle lighter sky-reflection glass variation
    glassLobby: '#1e2b34',     // ground-floor glazed entrance doors & sidelights
    mullionDark: '#1c2227',    // dark anodized aluminum window transoms, mullions & railings
    charcoalCol: '#32373c',    // dark charcoal-slate recessed ground-floor colonnade column shafts
    bronzeSign: '#3a342e',     // dark bronze wall signage ("CARL D. DUNCAN HALL OF SCIENCE")
    soffitLight: '#e9e4d8',    // warm recessed colonnade ceiling fixtures (glows at night)
    shuttleBlue: '#2c529c',    // bright Spartan-blue San Salvador shuttle bus shelter frame
    shuttleGlass: '#5b8dc8',   // translucent blue-tinted shelter glazing
    globeWhite: '#f5f2e8',     // vintage multi-globe South plaza lamp spheres
    mulch: '#634333',          // dark reddish-brown plaza planter mulch
    lavender: '#7b6aa8',       // drought-tolerant West U-courtyard lavender blooms
    wood: '#9e6b43',           // wood-slat campus courtyard benches
    dockYellow: '#d6a429',     // east loading dock yellow safety curb
    dockRed: '#b43a32',        // east loading dock red safety curb
    dumpsterBlue: '#1f4e8c',   // east loading dock utility dumpster
    roofDeck: '#8c847a',       // weathered warm brown-grey rooftop membrane/gravel deck
    roofRail: '#cfd4d8',       // roof masts
    screenDark: '#30343a',     // dark louver screens on the roof
    roofGlass: '#4d6c86',      // blue-grey glass wall and flat glass roof
    mechWall: '#dcd8cf',       // rooftop concrete mechanical & meteorology penthouse
    mechLouver: '#687076',     // dark horizontal mechanical louvers on penthouse & HVAC units
    greenhouseFrame: '#dde2e6',// crisp aluminum ribs on South Wing rooftop biology greenhouse
    greenhouseGlass: '#7fa1b2',// translucent pale blue-silver rooftop greenhouse glazing
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));
  const colliders = []; // { u0, u1, v0, v1 } ground-level collision boxes in local (u, v)
  const addCollider = (u0, u1, v0, v1) => colliders.push({
    u0: Math.min(u0, u1), u1: Math.max(u0, u1),
    v0: Math.min(v0, v1), v1: Math.max(v0, v1),
  });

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

  // Outward-facing 2-tri vertical quad on edge a->b (10x fewer tris than BoxGeometry for flush window glass)
  function edgeQuad(a, b, s0, s1, yA, yB, out, col, glow = 0) {
    const [nx, nz, , tx, tz] = edgeInfo(a, b);
    const p0x = a[0] + tx * s0 + nx * out, p0z = a[1] + tz * s0 + nz * out;
    const p1x = a[0] + tx * s1 + nx * out, p1z = a[1] + tz * s1 + nz * out;
    const pos = new Float32Array([
      p0x, yA, p0z, p1x, yB, p1z, p1x, yA, p1z,
      p0x, yA, p0z, p0x, yB, p0z, p1x, yB, p1z,
    ]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    push(g, col, glow);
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
  // Outline above the low east wing: the spine ends at u = 17.8
  const up = ring.slice();
  for (const [i, j] of [[9, 8], [10, 11]]) up[i] = [ring[j][0] - 24.3 * ux, ring[j][1] - 24.3 * uz];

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
  const yGridTop = 26.15;        // top of the window grid (world 27.9)
  const yRoof = 27.05;           // roof slab, set back behind the grid (world 28.8)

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
  // 2. GROUND FLOOR (LEVEL 1): 5 DISJOINT CORES CARVING THE SOUTH <-> NORTH TUNNEL
  // =========================================================================
  // Leaves u in [-3.50, 3.50] (one bay, west of the glass doors) completely open through BOTH South Wing & North Wing!
  const l1Cores = [
    [-42.10, -3.50, 17.25, 33.12],  // SW Wing core
    [  3.50,  42.13, 17.25, 33.12],  // SE Wing core
    [  6.08,  33.74, -17.30, 17.30], // Central Spine core
    [-42.10, -3.50, -33.03, -15.82],// NW Wing core
    [  3.50,  42.13, -33.03, -15.82],// NE Wing core
  ];
  for (const [cu0, cu1, cv0, cv1] of l1Cores) {
    uvBox(cu0, cu1, cv0, cv1, yTerrace - 0.04, yL2Bot + 0.04, C.concreteShade);
    addCollider(cu0, cu1, cv0, cv1);
  }

  // Tunnel interior finishes (u in [-3.50, 3.50]): recessed side lobby doors & warm ceiling light strips
  for (const [tv0, tv1] of [[17.25, 33.12], [-33.03, -15.82]]) {
    const tMid = (tv0 + tv1) * 0.5;
    for (const wallU of [-3.50, 3.50]) {
      const side = wallU < 0 ? 1 : -1;
      uvBox(wallU, wallU + side * 0.08, tMid - 2.2, tMid + 2.2, yTerrace + 0.04, yTerrace + 2.85, C.glassLobby, 0.72);
      uvBox(wallU + side * 0.04, wallU + side * 0.12, tMid - 2.25, tMid + 2.25, yTerrace + 2.82, yTerrace + 2.95, C.mullionDark);
      uvBox(wallU + side * 0.04, wallU + side * 0.12, tMid - 0.05, tMid + 0.05, yTerrace + 0.04, yTerrace + 2.85, C.mullionDark);
    }
    for (const lv of [tv0 + 3.2, tMid, tv1 - 3.2]) {
      uvBox(-1.2, 1.2, lv - 1.3, lv + 1.3, yL2Bot - 0.10, yL2Bot - 0.01, C.soffitLight, 0.88);
    }
  }

  // Shaded colonnade ceiling soffit plate (deep underside of Level 2 overhang)
  const upperGridHull = offsetPoly(up, [
    0.88, 0.0, 0.88, 0.0, 0.88, 0.0, 0.88, 0.0, 0.88, 0.0, 0.88, 0.0,
  ]);
  // Darkened soffit layer under the cantilevered Level 2 slab + crisp white outer Level 2 fascia
  extrudePoly(offsetPoly(ring, 0.06), yL2Bot - 0.02, yL2Bot + 0.14, C.colonnadeCeil, false, true);
  extrudePoly(ring, yL2Bot, yL2Bot + slabH, C.concrete, true, false);
  // Low east wing between the two long wings (roof at world 10.9)
  uvBox(17.0, 35.68, -12.0, 13.45, yL2Bot + 0.1, 9.05, C.concrete);
  uvBox(17.0, 35.4, -11.8, 13.2, 9.05, 9.15, C.roofDeck);

  // =========================================================================
  // 3. UPPER BUILDING CORE (LEVELS 2–6: y = 5.73 .. 25.45 m) & PARAPET CROWN
  // =========================================================================
  // Upper recessed core: inset 0.88 m on the 4 long eggcrate window edges (0, 2, 4, 6) so the
  // dark windows sit deeply recessed behind the 3D concrete brise-soleil grid, while the 4 end walls
  // and central spine walls remain crisp, monolithic, flush off-white concrete!
  extrudePoly(upperGridHull, yL2Bot + slabH - 0.04, yTopWindowHead + 0.04, C.concrete, false, false);

  // Top band of the grid, then the roof slab set back behind it
  extrudePoly(up, yTopWindowHead, yGridTop, C.concrete, true, true);
  extrudePoly(upperGridHull, yGridTop - 0.02, yRoof - 0.08, C.concrete, false, false);
  extrudePoly(upperGridHull, yRoof - 0.08, yRoof, C.roofDeck, true, false);

  // =========================================================================
  // 4. ICONIC 3D PRECAST CONCRETE EGGCRATE FACADES + GROUND COLONNADES
  // =========================================================================
  // Columns stand 7 m apart. `first` is the distance from the edge start to the first column, `bays` the full bays after it.
  // Street side (January 2020): open passage in bay 5, glass doors in bay 4, wall with the name in bay 2, steps at bays 3 to 5.
  const facadeConfigs = [
    { idx: 6, first: 3.55, bays: 11, entryBays: [4, 5, 6], tunnelBay: 5, signBay: 7, planterBays: [8, 9], isOuter: true },
    { idx: 0, first: 3.55, bays: 11, entryBays: [3, 4, 5], tunnelBay: 5, signBay: 2, planterBays: [], isOuter: true },
    { idx: 2, first: 3.55, bays: 6, entryBays: [3, 4, 5], tunnelBay: 5, signBay: -1, planterBays: [], isOuter: false },
    { idx: 4, first: 0.65, bays: 6, entryBays: [0, 1, 2], tunnelBay: 0, signBay: -1, planterBays: [], isOuter: false },
    { idx: 8, first: 3.55, bays: 2, upperOnly: true },
    { idx: 10, first: 6.7, bays: 2, upperOnly: true },
  ];

  // Helper to emit a sloped black tubular handrail along edge a->b from outA to outB
  const edgeSlopedRail = (a, b, sPos, yTopA, yTopB, outA, outB) => {
    const [nx, nz, , tx, tz] = edgeInfo(a, b);
    const len = Math.hypot(outB - outA, yTopB - yTopA);
    const slope = Math.atan2(yTopA - yTopB, outB - outA);
    const om = (outA + outB) * 0.5, ym = (yTopA + yTopB) * 0.5;
    const px = a[0] + tx * sPos + nx * om, pz = a[1] + tz * sPos + nz * om;
    const bar = new THREE.BoxGeometry(0.055, 0.055, len + 0.06);
    bar.rotateX(slope);
    bar.rotateY(Math.atan2(nx, nz));
    bar.translate(px, ym, pz);
    push(bar, C.mullionDark);
    edgeBox(a, b, sPos - 0.025, sPos + 0.025, yTopA - 0.88, yTopA, outA - 0.02, outA + 0.04, C.mullionDark);
    edgeBox(a, b, sPos - 0.025, sPos + 0.025, Math.max(0, yTopB - 0.88), yTopB, outB - 0.04, outB + 0.02, C.mullionDark);
  };

  // Deterministic pseudo-random helper for realistic night window glow distribution
  const bayHash = (a, b, c) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };

  for (const cfg of facadeConfigs) {
    const a = up[cfg.idx], b = up[(cfg.idx + 1) % N];
    const [, , L] = edgeInfo(a, b);
    const bayW = 7.0;
    const pierW = 0.75;        // primary vertical structural column/pier width
    const finW = 0.25;         // thin fin width (3 per bay -> narrow, wide, wide, narrow)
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
    for (let k = -1; k <= cfg.bays + 1; k++) {
      const isStart = k === -1, isEnd = k === cfg.bays + 1;
      const s = isStart ? 0 : isEnd ? L : cfg.first + k * bayW;
      const s0 = isStart ? 0.0 : isEnd ? L - 0.3 : s - pierW * 0.5;
      const s1 = isEnd ? L : isStart ? 0.3 : s + pierW * 0.5;
      // Upper pier (Levels 2–6, full brise-soleil depth)
      edgeBox(a, b, s0, s1, yL2Bot + slabH - 0.02, yTopWindowHead + 0.02, -gridDepth, 0.02, C.concrete);
      if (cfg.upperOnly) continue;
      // Ground-floor square colonnade column (the end walls close the two ends)
      if (!isStart && !isEnd) {
        // Crisp white leading pier face backed by dark charcoal-slate structural column shaft (Images 8-10, 13-14)
        edgeBox(a, b, s - 0.34, s + 0.34, yTerrace - 0.02, yL2Bot + 0.02, -0.18, -0.02, C.concrete);
        edgeBox(a, b, s - 0.36, s + 0.36, yTerrace - 0.02, yL2Bot + 0.02, -0.95, -0.18, C.charcoalCol);
        const [nx, nz, , tx, tz] = edgeInfo(a, b);
        const colPx = a[0] + tx * s - nx * 0.48, colPz = a[1] + tz * s - nz * 0.48;
        const cu = colPx * ux + colPz * uz, cv = colPx * vx + colPz * vz;
        addCollider(cu - 0.42, cu + 0.42, cv - 0.42, cv + 0.42);
      } else {
        // Subtle corner pilaster framing outer end of colonnade
        edgeBox(a, b, s0, s1, yTerrace - 0.02, yL2Bot + 0.02, -0.82, 0.01, C.concrete);
      }
    }

    // C. Three thin fins in every bay, and a slim mullion in the middle of each wide window
    for (let n = -1; n <= cfg.bays; n++) {
      const k = n + cfg.first / bayW; // bay n starts at k * bayW
      const bs0 = Math.max(0, k * bayW), bs1 = Math.min(L, (k + 1) * bayW);
      const b0 = bs0 + pierW * 0.5, b1 = bs1 - pierW * 0.5;
      if (b1 - b0 < 0.5) continue;
      for (const d of [1.4, 3.5, 5.6]) {
        const sf = k * bayW + d;
        if (sf > bs0 + 0.5 && sf < bs1 - 0.5) edgeBox(a, b, sf - finW * 0.5, sf + finW * 0.5, yL2Bot + slabH, yTopWindowHead, -gridDepth, -0.03, C.concrete);
      }
      for (const d of [2.45, 4.55]) {
        const sc = k * bayW + d;
        if (sc > b0 && sc < b1) edgeQuad(a, b, sc - 0.035, sc + 0.035, yL2Bot + slabH, yTopWindowHead, -gridDepth + 0.08, C.mechLouver);
      }

      // D. Recessed dark architectural glass panes (5 upper floors per structural bay)
      //    Exterior windows use paintLit(geo, glassHex, 1) on active evening labs so Duncan Hall glows warmly at Night!
      for (let fl = 0; fl < 5; fl++) {
        const yWinA = yL2Bot + fl * floorH + slabH + 0.04;
        const yWinB = yL2Bot + (fl + 1) * floorH - 0.06;
        const hVal = bayHash(cfg.idx, k, fl);
        // Realistic evening lab occupancy: ~45% bright active labs (glow = 1), ~25% soft ambient (0.42), ~30% dark (0.06)
        const glow = hVal > 0.55 ? 1 : hVal > 0.30 ? 0.42 : 0.06;
        const gCol = (n + fl) % 3 === 0 ? C.glassAlt : C.glass;
        edgeQuad(a, b, b0 - 0.02, b1 + 0.02, yWinA, yWinB, -gridDepth + 0.04, gCol, glow);
      }

      if (cfg.upperOnly) continue;
      // E. Ground-floor colonnade details per bay (terraces, railings, entrance steps, doors, planters, signage)
      const isEntry = cfg.entryBays.includes(n);
      const isPlanter = cfg.planterBays.includes(n);
      const bayCenter = (bs0 + bs1) * 0.5;

      // Recessed colonnade ceiling light strip (glows warmly inside the shaded arcade at night!)
      edgeBox(a, b, bayCenter - 1.35, bayCenter + 1.35, yL2Bot - 0.10, yL2Bot - 0.01, -2.55, -2.15, C.soffitLight, 0.72);

      if (isPlanter) {
        // Raised white concrete planter bed + layered lush greenery & slim multi-trunk terrace palms (New Images 10 & 11)
        edgeBox(a, b, k * bayW + 0.25, (k + 1) * bayW - 0.25, yTerrace - 0.02, yTerrace + 0.82, -0.35, 0.42, C.planter);
        edgeBox(a, b, k * bayW + 0.45, (k + 1) * bayW - 0.45, yTerrace + 0.78, yTerrace + 1.55, -0.22, 0.28, C.foliage);
        edgeBox(a, b, k * bayW + 1.15, (k + 1) * bayW - 1.35, yTerrace + 1.45, yTerrace + 2.35, -0.10, 0.22, C.foliageHi);
        const [nx, nz, , tx, tz] = edgeInfo(a, b);
        const p0x = a[0] + tx * (k * bayW + 0.3) - nx * 0.05, p0z = a[1] + tz * (k * bayW + 0.3) - nz * 0.05;
        const p1x = a[0] + tx * ((k + 1) * bayW - 0.3) - nx * 0.05, p1z = a[1] + tz * ((k + 1) * bayW - 0.3) - nz * 0.05;
        addCollider(p0x * ux + p0z * uz, p1x * ux + p1z * uz, p0x * vx + p0z * vz - 0.45, p1x * vx + p1z * vz + 0.45);
        if (n === 9) {
          for (const [off, hTop] of [[-1.3, 4.3], [0.2, 4.9], [1.7, 3.9]]) {
            const txW = a[0] + tx * (bayCenter + off) + nx * 0.04;
            const tzW = a[1] + tz * (bayCenter + off) + nz * 0.04;
            const uT = txW * ux + tzW * uz, vT = txW * vx + tzW * vz;
            uvCyl(uT, vT, yTerrace + 1.40, yTerrace + hTop, 0.09, 0.14, C.roofDeck, 6);
            const cGeo = new THREE.ConeGeometry(1.15, 0.75, 7);
            cGeo.scale(1, -1, 1);
            cGeo.translate(txW, yTerrace + hTop + 0.15, tzW);
            push(cGeo, C.foliageHi);
            const cTop = new THREE.IcosahedronGeometry(0.75, 0);
            cTop.scale(1.1, 0.65, 1.1);
            cTop.translate(txW, yTerrace + hTop + 0.45, tzW);
            push(cTop, C.foliage);
          }
        }
      } else if (isEntry) {
        // 5 crisp concrete entrance steps descending from raised terrace to plaza/lawn + sleek angled tubular rails
        const stepCount = 5;
        for (let st = 0; st < stepCount; st++) {
          const yStTop = yTerrace * (1 - (st + 1) / (stepCount + 1));
          const out0 = 0.36 + st * 0.33;
          const out1 = out0 + 0.35;
          edgeBox(a, b, k * bayW + 0.36, (k + 1) * bayW - 0.36, -0.15, yStTop, out0, out1, st % 2 === 0 ? C.plinth : C.steps);
        }
        for (const hr of [k * bayW + 0.42, (k + 1) * bayW - 0.42]) {
          edgeSlopedRail(a, b, hr, yTerrace + 0.88, 0.88, 0.38, 1.98);
        }
        if (n !== cfg.tunnelBay && !(cfg.idx === 0 && n === 3)) {
          // Glazed main double-door lobby storefront on non-tunnel bays (tunnelBay stays 100% open!)
          const coreOut = cfg.isOuter ? -3.95 : -3.75;
          edgeBox(a, b, b0 + 0.25, b1 - 0.25, yTerrace + 0.06, yL2Bot - 0.24, coreOut, coreOut + 0.14, C.glassLobby, 1);
          edgeBox(a, b, b0 + 0.18, b1 - 0.18, yL2Bot - 0.30, yL2Bot - 0.10, coreOut + 0.02, coreOut + 0.22, C.mullionDark);
          edgeBox(a, b, b0 + 0.20, b1 - 0.20, yTerrace + 2.55, yTerrace + 2.70, coreOut + 0.06, coreOut + 0.20, C.mullionDark);
          for (const df of [0.22, 0.5, 0.78]) {
            const sd = b0 + (b1 - b0) * df;
            edgeBox(a, b, sd - 0.06, sd + 0.06, yTerrace + 0.04, yL2Bot - 0.22, coreOut + 0.06, coreOut + 0.20, C.mullionDark);
          }
        }
      } else {
        // Dark metal perimeter terrace guardrail between colonnade columns (with collider so player uses stairs)
        const r0 = bs0 + 0.36, r1 = cfg.idx === 6 && n === 10 ? 76.4 : bs1 - 0.36;
        // No railing where the NE wrap-around corner steps sit
        if (!(cfg.idx === 6 && n === 11)) {
          edgeBox(a, b, r0, r1, yTerrace + 0.92, yTerrace + 0.99, 0.22, 0.29, C.mullionDark);
          edgeBox(a, b, r0, r1, yTerrace + 0.14, yTerrace + 0.20, 0.22, 0.29, C.mullionDark);
          for (let p = 1; p <= 2; p++) {
            const sp = r0 + ((r1 - r0) * p) / 3;
            edgeBox(a, b, sp - 0.03, sp + 0.03, yTerrace, yTerrace + 0.95, 0.22, 0.28, C.mullionDark);
          }
          const [nx, nz, , tx, tz] = edgeInfo(a, b);
          const raX = a[0] + tx * r0 + nx * 0.25, raZ = a[1] + tz * r0 + nz * 0.25;
          const rbX = a[0] + tx * r1 + nx * 0.25, rbZ = a[1] + tz * r1 + nz * 0.25;
          const uA = raX * ux + raZ * uz, vA = raX * vx + raZ * vz;
          const uB = rbX * ux + rbZ * uz, vB = rbX * vx + rbZ * vz;
          addCollider(Math.min(uA, uB) - 0.1, Math.max(uA, uB) + 0.1, Math.min(vA, vB) - 0.15, Math.max(vA, vB) + 0.15);
        }
        // Recessed ground-floor classroom/lab strip windows on alternate non-entry bays (framed with mullions!)
        const coreOut = cfg.isOuter ? -3.95 : -3.75;
        if (n === cfg.signBay) {
          // Crisp dark-bronze 3D lettering ("CARL D. DUNCAN / HALL OF SCIENCE") facing outward left-to-right
          addBlockText('CARL D. DUNCAN', {
            sCenter: bayCenter, yCenter: yTerrace + 2.66, letterH: 0.26, maxW: 4.9,
            emitRect: (s0, s1, ya, yb) => edgeQuad(a, b, bayCenter - (s1 - bayCenter), bayCenter - (s0 - bayCenter), ya, yb, coreOut + 0.05, C.bronzeSign),
          });
          addBlockText('HALL OF SCIENCE', {
            sCenter: bayCenter, yCenter: yTerrace + 2.22, letterH: 0.26, maxW: 4.9,
            emitRect: (s0, s1, ya, yb) => edgeQuad(a, b, bayCenter - (s1 - bayCenter), bayCenter - (s0 - bayCenter), ya, yb, coreOut + 0.05, C.bronzeSign),
          });
        } else if (cfg.idx !== 0 && n % 2 === 1) {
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

    // Street side: dark pilasters on the pale wall behind the columns, and two dark recesses
    if (cfg.idx === 0) {
      for (const k of [0, 1, 2, 3, 6, 7, 8, 9, 10]) edgeBox(a, b, 4.6 + k * bayW, 5.3 + k * bayW, yTerrace, yL2Bot, -4.0, -3.88, C.charcoalCol);
      for (const [s0, s1] of [[9.4, 13.4], [46.2, 49.8]]) edgeBox(a, b, s0, s1, yTerrace, yL2Bot, -4.0, -3.84, C.mullionDark);
    }

    // Horizontal dark anodized aluminum transom bar across each floor's windows (1 box/floor/facade!)
    for (let fl = 0; fl < 5; fl++) {
      const yTransom = yL2Bot + fl * floorH + slabH + (floorH - slabH) * 0.55;
      edgeBox(a, b, 0.25, L - 0.25, yTransom - 0.04, yTransom + 0.04, -gridDepth + 0.03, -gridDepth + 0.10, C.mechLouver);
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
    const ua = up[eIdx], ub = up[eIdx + 1]; // the east wall stands further back above the low wing
    const [, , L] = edgeInfo(a, b);
    const mid = L * 0.5;
    const stackW = 4.0, top = eIdx === 3 ? 6 : 5, yTop = yL2Bot + top * floorH;

    // Ground-floor recessed breezeway glazing + flanking piers
    edgeBox(a, b, mid - 3.6, mid + 3.6, yTerrace + 0.05, yL2Bot - 0.20, -2.0, -1.86, C.glassLobby, 1.0);
    edgeBox(a, b, mid - 3.8, mid - 3.1, yTerrace - 0.02, yL2Bot + 0.02, -0.75, -0.02, C.concrete);
    edgeBox(a, b, mid + 3.1, mid + 3.8, yTerrace - 0.02, yL2Bot + 0.02, -0.75, -0.02, C.concrete);
    // Breezeway steps
    for (let st = 0; st < 3; st++) {
      edgeBox(a, b, mid - 3.4, mid + 3.4, -0.15, yTerrace * (1 - (st + 1) / 4), 0.25 + st * 0.34, 0.60 + st * 0.34, C.steps);
    }

    // Upper 5-story central vertical lobby window stack with projecting concrete fins & slabs
    edgeBox(ua, ub, mid - stackW * 0.5 - 0.35, mid - stackW * 0.5, yL2Bot + floorH, yTop + 0.10, 0.0, 0.42, C.concrete);
    edgeBox(ua, ub, mid + stackW * 0.5, mid + stackW * 0.5 + 0.35, yL2Bot + floorH, yTop + 0.10, 0.0, 0.42, C.concrete);
    for (let fl = 1; fl < top; fl++) {
      const yA = yL2Bot + fl * floorH + slabH;
      const yB = yL2Bot + (fl + 1) * floorH;
      edgeBox(ua, ub, mid - stackW * 0.5, mid + stackW * 0.5, yA, yB, 0.02, 0.08, C.glassAlt, 1.0);
      // Crisp horizontal concrete floor shelf across the lobby window stack
      edgeBox(ua, ub, mid - stackW * 0.5 - 0.35, mid + stackW * 0.5 + 0.35, yA - slabH, yA, 0.0, 0.40, C.concrete);
    }
    // 2 slim vertical mullions dividing the lobby glass into 3 tall panes
    for (const f of [-1 / 6, 1 / 6]) {
      const sm = mid + f * stackW;
      edgeBox(ua, ub, sm - 0.05, sm + 0.05, yL2Bot + floorH, yTop, 0.06, 0.16, C.mullionDark);
    }
  }

  // =========================================================================
  // 7. ROOF (levels from the LiDAR; local y = world y - 1.75)
  // =========================================================================
  // Thin wall along (u, v) points: panels, a light cap and thin mullions on both faces
  const screen = (pts, yA, yB, col, step) => pts.slice(1).forEach(([uB, vB], n) => {
    const [uA, vA] = pts[n], a = uvToXZ(uA, vA), b = uvToXZ(uB, vB), L = Math.hypot(uB - uA, vB - vA);
    edgeBox(a, b, 0, L, yA, yB - 0.12, -0.05, 0.05, col);
    edgeBox(a, b, -0.1, L + 0.1, yB - 0.12, yB, -0.1, 0.1, C.concreteBright);
    for (let i = 0, m = Math.max(1, Math.round(L / step)); i <= m; i++) {
      for (const [p, q] of [[a, b], [b, a]]) edgeQuad(p, q, (L * i) / m - 0.05, (L * i) / m + 0.05, yA, yB - 0.12, 0.07, C.greenhouseFrame);
    }
  });
  const block = (u0, u1, v0, v1, yB, col = C.mechWall) => { // pale block with a brown roof
    uvBox(u0, u1, v0, v1, yRoof - 0.1, yB - 0.1, col);
    uvBox(u0, u1, v0, v1, yB - 0.1, yB, C.roofDeck);
  };

  // A. North wing: dark screen around the middle strip, small white box at its east end
  uvBox(-35.4, 37.6, -28.9, -19.6, yRoof - 0.1, 27.25, C.roofDeck);
  screen([[37.6, -19.6], [-35.4, -19.6], [-35.4, -28.9], [37.6, -28.9], [37.6, -19.6]], yRoof, 30.15, C.screenDark, 3.5);
  uvBox(36.4, 39.4, -22.6, -18.6, yRoof - 0.1, 30.4, C.concreteBright);

  // B. Spine: a deck with a low wall around it, a higher south part, and an upper room with a window band
  block(4.08, 17.84, -19.9, 14.3, 31.25, C.concrete);
  block(4.08, 17.84, 14.3, 22.1, 32.25, C.concrete);
  screen([[4.2, 14.3], [4.2, -19.8], [17.72, -19.8], [17.72, 14.3]], 31.2, 32.45, C.concrete, 99);
  uvBox(6.3, 15.4, -11.8, 14.1, 31.2, 34.6, C.mechWall);
  screen([[15.5, 14.2], [6.2, 14.2], [6.2, -11.9]], 32.5, 34.5, C.roofGlass, 1.4);
  uvBox(4.8, 16.9, -12.1, 14.4, 34.55, 34.88, C.concreteBright);
  uvBox(4.9, 16.8, -12.0, 14.3, 34.88, 34.95, C.roofDeck);
  screen([[15.4, 14.1], [6.3, 14.1], [6.3, -11.8], [15.4, -11.8], [15.4, 14.1]], 34.95, 36.05, C.concreteBright, 99);
  uvCyl(9.0, -4.0, 34.9, 39.4, 0.07, 0.1, C.roofRail, 6);

  // C. South wing: raised decks between dark screens, with a glass wall along the street side and both ends
  block(-38.3, 39.5, 24.0, 27.5, 29.85);
  block(-38.3, -12.0, 17.0, 24.0, 29.85);
  block(-11.9, 4.0, 16.8, 23.9, 30.45);
  block(19.4, 39.5, 16.7, 23.9, 30.45);
  uvBox(37.0, 39.4, 20.5, 23.2, 30.4, 33.05, C.concreteBright);
  screen([[39.5, 27.55], [-38.4, 27.55], [-38.4, 16.95], [-12.0, 16.95], [-12.0, 24.0], [39.5, 24.0]], 29.85, 32.85, C.screenDark, 3.5);
  screen([[39.6, 27.6], [39.6, 34.4], [16.3, 34.4]], yRoof, 30.35, C.roofGlass, 1.05);
  screen([[16.3, 34.4], [0.7, 34.4]], yRoof, 30.35, C.greenhouseGlass, 1.05);
  screen([[0.7, 34.4], [-38.4, 34.4], [-38.4, 27.6]], yRoof, 30.35, C.roofGlass, 1.05);
  block(-36.5, -27.5, 28.8, 33.4, 29.7);
  for (let i = 0; i < 4; i++) uvBox(-35.6 + i * 2.1, -34.2 + i * 2.1, 30.3, 31.9, 29.7, 29.9, C.concreteBright);
  for (const pu of [-26.5, -14.6]) uvBox(pu - 0.15, pu + 0.15, 27.6, 34.3, yRoof - 0.1, 30.2, C.mechWall);
  // Curved greenhouse: glass strips along a rounded [v, y] section, with light ribs and closed ends
  const sec = [[27.9, 27.0], [27.9, 30.2], [29.3, 31.7], [30.4, 32.4], [31.4, 32.4], [32.6, 31.3], [34.1, 29.9], [34.1, 27.0]];
  const tris = (pts, col, glow = 0) => { // flat list of [u, v, y] corners
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([u, v, y]) => { const [x, z] = uvToXZ(u, v); return [x, y, z]; }), 3));
    push(g, col, glow);
  };
  const strip = (u0, u1, [vA, yA], [vB, yB], col, glow) => tris([[u0, vA, yA], [u0, vB, yB], [u1, vB, yB], [u0, vA, yA], [u1, vB, yB], [u1, vA, yA]], col, glow);
  for (let i = 0; i < sec.length - 1; i++) {
    const [p, q] = [sec[i], sec[i + 1]];
    strip(0.8, 16.2, p, q, C.greenhouseGlass, 0.45);
    if (i > 0 && i < 6) for (let k = 0; k <= 14; k++) strip(0.76 + k * 1.1, 0.84 + k * 1.1, [p[0], p[1] + 0.04], [q[0], q[1] + 0.04], C.greenhouseFrame);
    if (i > 0) tris([[0.8, ...sec[0]], [0.8, ...q], [0.8, ...p], [16.2, ...sec[0]], [16.2, ...p], [16.2, ...q]], C.greenhouseGlass, 0.45);
  }
  block(19.4, 39.4, 27.7, 31.0, 30.45);
  uvBox(19.4, 39.4, 31.0, 34.2, yRoof - 0.1, 30.3, C.roofGlass, 0.45);
  for (let i = 0; i <= 10; i++) uvBox(19.4 + i * 2, 19.48 + i * 2, 31.0, 34.2, 30.3, 30.34, C.greenhouseFrame);

  // =========================================================================
  // 7B. STREET-LEVEL PLAZA DETAILS (Images 8, 9, 11, 13, 14, 15)
  // =========================================================================
  // 1. South San Salvador St Entry Plaza: 4 raised planters, 4 vintage multi-globe lamp posts, & blue shuttle shelter
  for (const pu of [-6.1, 2.9, 11.9, 20.4]) {
    uvBox(pu - 2.4, pu + 2.4, 39.8, 42.6, -0.35, 0.56, C.plinth);
    uvBox(pu - 2.2, pu + 2.2, 40.0, 42.4, 0.56, 0.62, C.mulch);
    if (pu < 0 || pu > 15) uvBox(pu - 1.9, pu + 1.9, 40.3, 42.1, 0.60, 1.10, C.foliage);
  }
  for (const lu of [-6.1, 2.9, 11.9, 20.4]) {
    uvCyl(lu, 41.2, -0.20, 4.15, 0.08, 0.12, C.mullionDark, 6);
    const [lx, lz] = uvToXZ(lu, 41.2);
    for (const [ox, oy, oz] of [[0, 4.35, 0], [0.28, 4.12, 0], [-0.28, 4.12, 0], [0, 4.12, 0.28], [0, 4.12, -0.28]]) {
      const g = new THREE.IcosahedronGeometry(0.16, 0);
      g.translate(lx + ox, oy, lz + oz);
      push(g, C.globeWhite, 0.85);
    }
  }
  // Bright Spartan-blue curved-roof San Salvador St shuttle shelter adjacent to South stairs/tunnel (New Images 7 & 13)
  {
    const su0 = -14.9, su1 = -9.7, sv0 = 40.8, sv1 = 43.0;
    uvBox(su0, su1, sv0, sv1, -0.30, 0.14, C.plinth);
    uvBox(su0 + 0.15, su0 + 0.28, sv0 + 0.15, sv0 + 0.28, 0.14, 2.52, C.shuttleBlue);
    uvBox(su1 - 0.28, su1 - 0.15, sv0 + 0.15, sv0 + 0.28, 0.14, 2.52, C.shuttleBlue);
    uvBox(su0 + 0.15, su1 - 0.15, sv0 + 0.16, sv0 + 0.24, 0.35, 2.38, C.shuttleGlass);
    uvBox(su0 - 0.06, su1 + 0.06, sv0 - 0.08, sv1 + 0.08, 2.48, 2.60, C.shuttleBlue);
    uvBox(su0 + 0.8, su1 - 0.8, sv0 + 0.38, sv0 + 0.86, 0.14, 0.56, C.mullionDark);
    addCollider(su0, su1, sv0, sv1);
  }

  // 2. Monumental L-Shaped NE Corner Wrap-Around Steps & Modern Pole Lights (New Images 11 & 12)
  uvBox(34.6, 42.3, -37.5, -36.9, -0.25, yTerrace, C.plinth);
  for (let st = 0; st < 5; st++) {
    const ySt = yTerrace * (1 - (st + 1) / 6);
    const stepOut = 0.38 + st * 0.34;
    // North leg + East wrap corner
    uvBox(34.8, 42.1 + stepOut, -37.1 - stepOut, -36.95, -0.20, ySt, st % 2 === 0 ? C.plinth : C.steps);
    uvBox(42.05, 42.1 + stepOut, -37.1 - stepOut, -31.8, -0.20, ySt, st % 2 === 0 ? C.plinth : C.steps);
  }
  // Angled black tubular handrails on NE corner steps
  for (const hu of [35.1, 38.6, 41.8]) {
    const rLen = 1.85, rAng = Math.atan2(yTerrace, 1.75);
    const [rx, rz] = uvToXZ(hu, -38.15);
    const bar = new THREE.BoxGeometry(0.055, 0.055, rLen);
    bar.rotateX(-rAng);
    bar.rotateY(angU);
    bar.translate(rx, yTerrace * 0.5 + 0.88, rz);
    push(bar, C.mullionDark);
    uvBox(hu - 0.03, hu + 0.03, -37.35, -37.29, yTerrace, yTerrace + 0.88, C.mullionDark);
    uvBox(hu - 0.03, hu + 0.03, -39.05, -38.99, 0.0, 0.88, C.mullionDark);
  }
  for (const lu of [-20.0, -4.0, 12.0, 26.0]) {
    uvBox(lu - 0.07, lu + 0.07, -40.8, -40.66, -0.20, 4.10, C.mullionDark);
    uvBox(lu - 0.18, lu + 0.18, -40.85, -40.45, 4.10, 4.24, C.globeWhite, 0.82);
  }

  // 2B. East Wing Switchback ADA Ramp & Hedge Shrubs (New Image 9)
  {
    const adaLen = 8.0, adaRise = 0.36, adaAng = Math.atan2(adaRise, adaLen);
    // Upper terrace landing at East end wall doorway (v in [-21.5, -19.5], u in [42.1, 45.4])
    uvBox(42.1, 45.4, -21.5, -19.3, -0.25, yTerrace, C.plinth);
    // Mid-landing at north turnaround (v in [-31.5, -29.5], u in [42.1, 45.4])
    uvBox(42.1, 45.4, -31.5, -29.5, -0.25, 0.36, C.plinth);
    // Lower ramp leg (u in [43.8, 45.3], v: -21.5 -> -29.5, y: 0 -> 0.36)
    const [lx, lz] = uvToXZ(44.55, -25.5);
    const leg1 = new THREE.BoxGeometry(1.5, 0.24, adaLen);
    leg1.rotateX(adaAng);
    leg1.rotateY(angU);
    leg1.translate(lx, 0.18 - 0.12, lz);
    push(leg1, C.steps);
    // Upper ramp leg (u in [42.15, 43.75], v: -29.5 -> -21.5, y: 0.36 -> 0.72)
    const [ux2, uz2] = uvToXZ(42.95, -25.5);
    const leg2 = new THREE.BoxGeometry(1.55, 0.24, adaLen);
    leg2.rotateX(-adaAng);
    leg2.rotateY(angU);
    leg2.translate(ux2, 0.54 - 0.12, uz2);
    push(leg2, C.steps);
    // Dark metal picket guardrails along East ADA ramp & hedge strip
    uvBox(45.32, 45.38, -31.5, -19.3, 1.15, 1.22, C.mullionDark);
    for (let rv = -31.2; rv <= -19.5; rv += 0.9) uvBox(45.32, 45.38, rv - 0.025, rv + 0.025, 0.1, 1.18, C.mullionDark);
    uvBox(45.6, 46.5, -31.5, -20.5, -0.15, 0.65, C.foliage);
    addCollider(45.3, 46.5, -31.5, -21.5);
  }

  // 3. East Loading Dock Pocket (Image 11): concrete apron, raised platform, yellow/red safety curb, rollup door & blue dumpster
  uvBox(35.74, 44.50, -12.0, 13.5, -0.35, 0.04, C.plinth);
  uvBox(35.74, 38.90, -9.20, 9.20, -0.40, 0.82, C.plinth);
  uvBox(38.80, 38.98, -9.20, 0.00, 0.48, 0.85, C.dockYellow);
  uvBox(38.80, 38.98, 0.00, 9.20, 0.48, 0.85, C.dockRed);
  uvBox(35.70, 35.82, -4.20, -1.20, 0.82, 3.60, C.mullionDark);
  uvBox(39.40, 41.60, 1.80, 6.80, 0.04, 1.48, C.dumpsterBlue);
  uvBox(39.35, 41.65, 1.45, 1.56, 0.04, 1.75, C.mullionDark);
  addCollider(39.40, 41.60, 1.80, 6.80);

  // 4. West U-Courtyard Lavender Borders & Wood Campus Benches (Image 15)
  for (const side of [-1, 1]) {
    const vEdge = side * 9.2;
    uvBox(-39.0, -4.0, vEdge - 0.65, vEdge + 0.65, -0.25, 0.24, C.plinth);
    uvBox(-38.5, -4.5, vEdge - 0.45, vEdge + 0.45, 0.24, 0.62, C.foliage);
    uvBox(-37.8, -5.2, vEdge - 0.35, vEdge + 0.35, 0.56, 0.82, C.lavender);
    for (const bu of [-28.0, -14.0]) {
      const bv = side * 7.6;
      uvBox(bu - 0.95, bu + 0.95, bv - 0.32, bv + 0.32, 0.38, 0.48, C.wood);
      uvBox(bu - 0.95, bu + 0.95, bv + side * 0.24, bv + side * 0.32, 0.48, 0.86, C.wood);
      uvBox(bu - 0.82, bu - 0.72, bv - 0.30, bv + 0.30, -0.10, 0.40, C.mullionDark);
      uvBox(bu + 0.72, bu + 0.82, bv - 0.30, bv + 0.30, -0.10, 0.40, C.mullionDark);
    }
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

  // =========================================================================
  // 9. WALKABLE PHYSICS: RAISED COLONNADES, TUNNELS, COURTYARD, STAIRS & RAMPS
  // =========================================================================
  const inWorldBounds = (x, z) => x >= x0 - 12 && x <= x1 + 12 && z >= z0 - 12 && z <= z1 + 12;
  const inBuildingU = (u, v) => (
    (u >= -42.5 && u <= 42.5 && ((v >= 13.45 && v <= 37.45) || (v >= -37.35 && v <= -12.00))) ||
    (u >= 4.00 && u <= 42.5 && v >= -12.00 && v <= 13.45)
  );
  const floorAt = (x, z, curY) => {
    if (!inWorldBounds(x, z)) return -Infinity;
    const dx = x - cx, dz = z - cz;
    const u = dx * ux + dz * uz, v = dx * vx + dz * vz;
    if (u < -44 || u > 47 || v < -42 || v > 42) return -Infinity;
    const maxRel = curY === undefined ? yTerrace + 0.90 : (curY - y0) + 0.90;
    let best = -Infinity;
    if (yTerrace <= maxRel && inBuildingU(u, v)) best = yTerrace;
    // South outer central steps (u in [-3.5, +17.5], v: 37.1 -> 39.2)
    if (u >= -3.5 && u <= 17.5 && v >= 37.05 && v <= 39.20) {
      const yS = yTerrace * Math.max(0, Math.min(1, (39.20 - v) / 2.15));
      if (yS <= maxRel) best = Math.max(best, yS);
    }
    // North outer central steps (u in [-10.5, +10.5], v: -39.1 -> -37.0)
    if (u >= -10.5 && u <= 10.5 && v >= -39.15 && v <= -36.95) {
      const yS = yTerrace * Math.max(0, Math.min(1, (v + 39.15) / 2.20));
      if (yS <= maxRel) best = Math.max(best, yS);
    }
    // South courtyard tunnel & entry steps (u in [-17.5, +3.5], v: 11.4 -> 13.5)
    if (u >= -17.5 && u <= 3.5 && v >= 11.40 && v <= 13.55) {
      const yS = yTerrace * Math.max(0, Math.min(1, (v - 11.40) / 2.15));
      if (yS <= maxRel) best = Math.max(best, yS);
    }
    // North courtyard tunnel & entry steps (u in [-17.5, +3.5], v: -12.1 -> -9.9)
    if (u >= -17.5 && u <= 3.5 && v >= -12.15 && v <= -9.95) {
      const yS = yTerrace * Math.max(0, Math.min(1, (-9.95 - v) / 2.20));
      if (yS <= maxRel) best = Math.max(best, yS);
    }
    // NE wrap-around corner steps (u in [34.5, 44.0], v in [-39.2, -31.8])
    if (u >= 34.5 && u <= 44.0 && v >= -39.2 && v <= -31.8) {
      const dOut = Math.max(u - 42.15, -37.1 - v, 0);
      const yS = yTerrace * Math.max(0, Math.min(1, 1 - dOut / 2.10));
      if (yS <= maxRel) best = Math.max(best, yS);
    }
    // East Wing switchback ADA ramp (u in [42.1, 45.4], v in [-31.5, -19.3])
    if (u >= 42.1 && u <= 45.4 && v >= -31.5 && v <= -19.3) {
      let yR = -Infinity;
      if (v >= -21.5) yR = yTerrace;
      else if (v <= -29.5) yR = 0.36;
      else if (u >= 43.8) yR = Math.max(0, Math.min(0.36, ((-21.5 - v) / 8.0) * 0.36));
      else yR = 0.36 + Math.max(0, Math.min(0.36, ((v + 29.5) / 8.0) * 0.36));
      if (yR <= maxRel) best = Math.max(best, yR);
    }
    return best === -Infinity ? -Infinity : y0 + best;
  };

  const ceilAt = (x, z, curY) => {
    if (!inWorldBounds(x, z)) return Infinity;
    const dx = x - cx, dz = z - cz;
    const u = dx * ux + dz * uz, v = dx * vx + dz * vz;
    if ((curY ?? y0) - y0 < yL2Bot && inBuildingU(u, v)) return y0 + yL2Bot;
    return Infinity;
  };

  const roofed = (x, y, z) => {
    if (!inWorldBounds(x, z)) return false;
    const dx = x - cx, dz = z - cz;
    const u = dx * ux + dz * uz, v = dx * vx + dz * vz;
    const yRel = y - y0;
    return yRel >= yL2Bot - 0.10 && yRel <= yRoof && inBuildingU(u, v);
  };

  const resolveCollision = (pos, r) => {
    if (!inWorldBounds(pos.x, pos.z)) return;
    const yRel = pos.y - y0;
    if (yRel < -1.5 || yRel > yL2Bot - 0.2) return;
    const dx = pos.x - cx, dz = pos.z - cz;
    const u0 = dx * ux + dz * uz, v0 = dx * vx + dz * vz;
    const pt = { u: u0, v: v0 };
    for (const c of colliders) {
      const eu0 = c.u0 - r, eu1 = c.u1 + r, ev0 = c.v0 - r, ev1 = c.v1 + r;
      if (pt.u <= eu0 || pt.u >= eu1 || pt.v <= ev0 || pt.v >= ev1) continue;
      const du0 = pt.u - eu0, du1 = eu1 - pt.u, dv0 = pt.v - ev0, dv1 = ev1 - pt.v;
      const m = Math.min(du0, du1, dv0, dv1);
      if (m === du0) pt.u = eu0;
      else if (m === du1) pt.u = eu1;
      else if (m === dv0) pt.v = ev0;
      else pt.v = ev1;
    }
    if (pt.u !== u0 || pt.v !== v0) {
      pos.x = cx + pt.u * ux + pt.v * vx;
      pos.z = cz + pt.u * uz + pt.v * vz;
    }
  };

  mesh.userData.collide = [];
  mesh.userData.floorAt = floorAt;
  mesh.userData.ceilAt = ceilAt;
  mesh.userData.roofed = roofed;
  mesh.userData.resolveCollision = resolveCollision;
  return mesh;
}

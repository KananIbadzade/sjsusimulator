// landmarks/uchida_hall.js: Yoshihiro Uchida Hall (YUH, OSM w649334874) and the two Swenson Gate pylons on S 4th St.
//
// Sources (see the lm3 report): Wikimedia Commons DSC03872/3873/3874/3947/3950/3951 (2012 ground photos: tan-cream
// stucco over a tall red-brick base, a segmental barrel-vault gym hall with an arched end wall and five tall windows,
// round stair drums with conical tile caps, a stucco fin tower with red panels, the mid-century east wing with red
// ribbon windows), the SJSU newsroom photo of the 2014 renovated entrance (curved white canopy over a two-storey
// glass wall, terracotta panel wall, red vertical fins) and a Street View frame of the 4th St gate (two square
// pylons: brick plinth with a diamond tile, cream shaft with a small arched niche, dark hipped tile cap).
// Massing and heights follow USGS 3DEP 2020 LiDAR: small barrel hall crown ~10 m, large barrel hall crown ~15 m,
// flat wings ~9 m. Built in the campus-grid frame of the footprint (u = ENE along the walk, v = SSE along 4th St,
// origin at the NW corner of the footprint), merged into ONE vertex-coloured mesh (1 draw call).
export default function uchidaHall({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const ring = building.rings[0], y0 = building.base;

  // Campus-grid angle: length-weighted circular mean of the edge directions folded to 90 degrees.
  let sx = 0, sy = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    const t = 4 * Math.atan2(dz, dx); sx += Math.cos(t) * L; sy += Math.sin(t) * L;
  }
  const theta = Math.atan2(sy, sx) / 4, c = Math.cos(theta), s = Math.sin(theta);
  const rel = ([x, z], o) => [(x - o[0]) * c + (z - o[1]) * s, -(x - o[0]) * s + (z - o[1]) * c];
  let O = ring[0], best = Infinity;
  for (const p of ring) { const [u, v] = rel(p, ring[0]); if (u + v < best) { best = u + v; O = p; } }
  const toWorld = (u, v) => [O[0] + u * c - v * s, O[1] + u * s + v * c];
  const groundAt = (u, v) => { const [x, z] = toWorld(u, v); return heightAt(x, z) - y0; };

  const C = {
    stucco: '#e6dbc2',      // cream stucco (Street View 2026 / renovated)
    stuccoShade: '#d6c9ad', // pilasters, fins, reveals
    brick: '#9a4a36',       // red-brick base course
    brickDark: '#7d3a2b',   // brick coping / shaded brick
    tile: '#b85a48',        // pinkish terracotta barrel-vault roofs
    tileDark: '#91463a',    // roof edge / drum caps rim
    trim: '#f1ebdf',        // copings, parapet caps
    roof: '#bcb8b0',        // flat roof membrane
    solar: '#2d3b52',       // rooftop PV arrays
    glass: '#2f3e49',       // windows
    frame: '#b4473a',       // red window frames / mullions (DSC03947)
    panel: '#a85646',       // terracotta panel wall at the 2014 entrance
    band: '#c8b083',        // tan stone bands in the panel wall
    canopy: '#e9e7e1',      // white-silver curved entrance canopy
    mullion: '#c9ccce',     // light aluminium curtain-wall mullions
    fin: '#c0453a',         // red vertical fins of the stack
    dark: '#2a2521',        // recessed doors
    pBrick: '#a24d37',      // pylon brick plinth
    pStucco: '#ece3cf',     // pylon shaft
    pCap: '#5a4032',        // pylon dark-brown tile cap
    pTile: '#e0d6bf',       // pylon diamond tile
    pTileIn: '#3d6d5c',     // pylon diamond tile centre
    niche: '#4b5762',       // pylon arched window glass
    silver: '#d4d8dc',      // raised metallic Y. U. H. signage & pulls
    glassWarm: '#5c503f',   // warm-lit recessed vestibule lobby glass
    glassTint: '#3a4c56',   // tinted box-framed east alley window glass
    soffitLight: '#f5efe2', // recessed vestibule ceiling light
    shell: '#e6e8ea',       // NE courtyard curved silver-white concrete shell
    shellSeam: '#b8bdc2',   // curved shell panel seams, ribs & coping
    concrete: '#c6c3bc',    // planter curbs & alcove threshold
    blueDoor: '#29415c',    // north barrel wall dark slate-blue service door
    trunk: '#6e5745',       // dracaena / yucca palm stems
    yucca: '#3c6632',       // spiky yucca fronds (shaded / lower ring)
    yuccaLight: '#568242',  // spiky yucca fronds (upper starburst)
    shrubDark: '#36612a',   // lush deep-green plaza shrubs
    shrubYellow: '#9eb537', // chartreuse / yellow-green plaza shrubs
    benchWood: '#7a5136',   // courtyard park bench slats
  };

  const parts = [];
  const push = (g, col, glow = 0) => { parts.push(paint(g, col, glow)); };
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1), b0 = Math.min(yA, yB), b1 = Math.max(yA, yB), c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 1e-3 || b1 - b0 < 1e-3 || c1 - c0 < 1e-3) return;
    push(new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), col, glow);
  };
  // A thin panel proud of a wall face. face: 'N' (wall at v = p, facing -v), 'S' (+v), 'W' (wall at u = p, facing -u), 'E' (+u).
  const onFace = (face, p, a0, a1, yA, yB, proud, col, glow = 0) => {
    if (face === 'N') box(a0, a1, yA, yB, p - proud, p + 0.02, col, glow);
    else if (face === 'S') box(a0, a1, yA, yB, p - 0.02, p + proud, col, glow);
    else if (face === 'W') box(p - proud, p + 0.02, yA, yB, a0, a1, col, glow);
    else box(p - 0.02, p + proud, yA, yB, a0, a1, col, glow);
  };
  const cyl = (u, v, rTop, rBot, yA, yB, seg, col, rot = 0) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, yB - yA, seg, 1);
    if (rot) g.rotateY(rot);
    push(g.translate(u, (yA + yB) / 2, v), col);
  };

  // Flat-roofed mass: brick skirt (proud 6 cm, sunk below the pad), stucco walls, roof membrane, trim coping.
  function mass(u0, u1, v0, v1, eave, { brick = 2.4, coping = true } = {}) {
    box(u0, u1, -0.9, eave, v0, v1, C.stucco);
    if (brick) box(u0 - 0.06, u1 + 0.06, -0.9, brick, v0 - 0.06, v1 + 0.06, C.brick);
    if (coping) {
      box(u0 - 0.1, u1 + 0.1, eave, eave + 0.18, v0 - 0.1, v1 + 0.1, C.trim);
      box(u0 + 0.3, u1 - 0.3, eave + 0.18, eave + 0.2, v0 + 0.3, v1 - 0.3, C.roof);
    }
  }

  // Segmental arc across u (axis along v): returns [u, y] points from u0-over to u1+over.
  function arc(u0, u1, eave, rise, off = 0, over = 0, seg = 14) {
    const half = (u1 - u0) / 2, uc = (u0 + u1) / 2, R = (half * half + rise * rise) / (2 * rise), cy = eave + rise - R;
    const f = Math.asin(Math.min(1, (half + over) / R)), pts = [];
    for (let i = 0; i <= seg; i++) { const a = -f + (2 * f * i) / seg; pts.push([uc + (R + off) * Math.sin(a), cy + (R + off) * Math.cos(a)]); }
    return pts;
  }
  // Barrel-vault roof shell between v0 and v1 (0.3 m thick, 0.45 m eave overhang).
  function barrel(u0, u1, v0, v1, eave, rise, col) {
    const top = arc(u0, u1, eave, rise, 0.05, 0.45), bot = arc(u0, u1, eave, rise, -0.25, 0.45).reverse();
    const sh = new THREE.Shape(); sh.moveTo(top[0][0], top[0][1]);
    for (const [u, y] of top.slice(1)) sh.lineTo(u, y);
    for (const [u, y] of bot) sh.lineTo(u, y);
    push(new THREE.ExtrudeGeometry(sh, { depth: v1 - v0, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, v0), col);
  }
  // Arched stucco end wall (gable) of a barrel hall at v = p; the arch stands 0.3 m above the roof as a parapet.
  function archWall(u0, u1, p, eave, rise, dir) {
    const top = arc(u0, u1, eave, rise, 0.3, 0);
    const sh = new THREE.Shape(); sh.moveTo(u0, -0.9); sh.lineTo(u1, -0.9);
    for (let i = top.length - 1; i >= 0; i--) sh.lineTo(top[i][0], top[i][1]);
    const t = 0.4, g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 1 });
    push(g.translate(0, 0, dir < 0 ? p - 0.12 : p + 0.12 - t), C.stucco);
    // Trim cap following the arch.
    const capT = arc(u0, u1, eave, rise, 0.42, 0), capB = arc(u0, u1, eave, rise, 0.28, 0).reverse();
    const cs = new THREE.Shape(); cs.moveTo(capT[0][0], capT[0][1]);
    for (const [u, y] of capT.slice(1)) cs.lineTo(u, y);
    for (const [u, y] of capB) cs.lineTo(u, y);
    const cg = new THREE.ExtrudeGeometry(cs, { depth: t + 0.12, bevelEnabled: false, curveSegments: 1 });
    push(cg.translate(0, 0, dir < 0 ? p - 0.18 : p + 0.18 - t - 0.12), C.trim);
  }
  // Round stair drum with brick base, stucco shaft, tile eave ring and conical tile cap (DSC03872).
  function drum(u, v, r, h) {
    cyl(u, v, r, r, -0.9, h, 14, C.stucco);
    cyl(u, v, r + 0.06, r + 0.06, -0.9, 2.4, 14, C.brick);
    cyl(u, v, r + 0.16, r + 0.16, h, h + 0.22, 14, C.tileDark);
    cyl(u, v, 0, r + 0.4, h + 0.22, h + 1.9, 14, C.tile);
  }

  // ---------------------------------------------------------------- 1. North (small) barrel gym hall
  // Footprint u 0..21.7, v 0..24; LiDAR eave ~5.4 m, crown ~9.9 m; arched north end wall faces the walk (DSC03950).
  const NW = { u0: 0, u1: 21.7, v0: 0, v1: 24, eave: 5.4, rise: 4.5 };
  mass(NW.u0, NW.u1, NW.v0, NW.v1, NW.eave, { coping: false });
  barrel(NW.u0, NW.u1, NW.v0, NW.v1, NW.eave, NW.rise, C.tile);
  archWall(NW.u0, NW.u1, NW.v0, NW.eave, NW.rise, -1);
  box(NW.u0 - 0.06, NW.u1 + 0.06, -0.9, 2.4, NW.v0 - 0.18, NW.v0 + 0.2, C.brick);          // brick base on the end wall
  box(NW.u0 - 0.1, NW.u1 + 0.1, 2.4, 2.55, NW.v0 - 0.24, NW.v0 + 0.2, C.brickDark);         // brick coping course
  for (let i = -2; i <= 2; i++) {                                                        // five tall windows
    const uc = (NW.u0 + NW.u1) / 2 + i * 2.1;
    onFace('N', NW.v0 - 0.12, uc - 0.55, uc + 0.55, 2.75, 5.9, 0.06, C.frame);
    onFace('N', NW.v0 - 0.18, uc - 0.45, uc + 0.45, 2.85, 5.8, 0.04, C.glass, 0.5);
  }
  for (const v of [4.5, 9.5, 14.5, 19.5]) onFace('W', NW.u0, v - 0.6, v + 0.6, 3.0, 4.6, 0.06, C.glass, 0.5); // 4th St side
  for (const v of [5, 11]) onFace('E', NW.u1, v - 0.6, v + 0.6, 3.0, 4.4, 0.06, C.glass, 0.5);              // courtyard side
  // North barrel service doors (dark slate-blue, Photo #10) & red vertical accent stripes on the west end of the north arch.
  function blueServiceDoor(face, p, a0, a1) {
    const mid = (a0 + a1) / 2;
    onFace(face, p, a0 - 0.08, a1 + 0.08, -0.1, 2.52, 0.10, C.trim);
    onFace(face, p, a0, a1, -0.05, 2.44, 0.07, C.blueDoor);
    onFace(face, p, mid - 0.025, mid + 0.025, -0.05, 2.44, 0.085, C.dark);
    onFace(face, p, mid - 0.16, mid - 0.12, 0.96, 1.18, 0.10, C.silver);
    onFace(face, p, mid + 0.12, mid + 0.16, 0.96, 1.18, 0.10, C.silver);
  }
  blueServiceDoor('N', NW.v0 - 0.18, 14.8, 17.0);                                          // Paseo de San Antonio face
  blueServiceDoor('W', NW.u0 - 0.06, 1.6, 3.8);                                            // 4th St face near NW corner
  {
    const half = (NW.u1 - NW.u0) / 2, uc = (NW.u0 + NW.u1) / 2;
    const R = (half * half + NW.rise * NW.rise) / (2 * NW.rise), cy = NW.eave + NW.rise - R;
    for (const u0 of [0.85, 1.48, 2.11]) {
      const yTop = cy + Math.sqrt(Math.max(0, R * R - (u0 - uc) * (u0 - uc))) - 0.35;
      onFace('N', NW.v0 - 0.12, u0, u0 + 0.33, 2.55, yTop, 0.06, C.fin);
    }
  }

  // ---------------------------------------------------------------- 2. Large barrel gym hall along 4th St
  // Footprint u -7.4..27, v 24..67.5; LiDAR eave ~9.5 m, crown ~15 m.
  const BG = { u0: -7.4, u1: 27, v0: 24, v1: 67.5, eave: 9.5, rise: 5.5 };
  mass(BG.u0, BG.u1, BG.v0, BG.v1, BG.eave, { coping: false });
  barrel(BG.u0, BG.u1, BG.v0, BG.v1, BG.eave, BG.rise, C.tile);
  archWall(BG.u0, BG.u1, BG.v0, BG.eave, BG.rise, -1);
  archWall(BG.u0, BG.u1, BG.v1, BG.eave, BG.rise, 1);
  box(BG.u0 - 0.06, BG.u1, -0.9, 2.4, BG.v1 - 0.2, BG.v1 + 0.18, C.brick);
  // West facade: tall clerestory bays between stucco pilasters with red heads (DSC03873), brick base course.
  for (let k = 0; k < 9; k++) {
    const v = 27.5 + k * 4.6;
    if (k === 4) continue; // entrance bay
    onFace('W', BG.u0, v - 0.95, v + 0.95, 4.0, 8.4, 0.05, C.frame);
    onFace('W', BG.u0, v - 0.8, v + 0.8, 4.1, 8.0, 0.08, C.glass, 0.5);
    onFace('W', BG.u0, v - 0.95, v + 0.95, 8.4, 9.1, 0.07, C.panel);
  }
  for (let k = 0; k <= 9; k++) onFace('W', BG.u0, 25.2 + k * 4.6 - 0.35, 25.2 + k * 4.6 + 0.35, 2.4, 9.5, 0.3, C.stuccoShade);
  box(BG.u0 - 0.1, BG.u0 + 0.05, 2.4, 2.55, BG.v0, BG.v1, C.brickDark);
  // West entrance (DSC03951): recessed brick porch under a projecting block with a scalloped corbel frieze.
  const ev = 27.5 + 4 * 4.6;
  box(BG.u0 - 1.6, BG.u0, -0.9, 6.6, ev - 2.6, ev + 2.6, C.stucco);
  box(BG.u0 - 1.66, BG.u0, -0.9, 0.0, ev - 2.66, ev + 2.66, C.brick);
  box(BG.u0 - 1.7, BG.u0, 6.6, 6.8, ev - 2.7, ev + 2.7, C.trim);
  box(BG.u0 - 1.68, BG.u0 - 1.4, 0.0, 3.0, ev - 1.5, ev + 1.5, C.brick);                     // brick porch surround
  box(BG.u0 - 1.72, BG.u0 - 1.5, 0.0, 2.6, ev - 0.9, ev + 0.9, C.dark, 0.6);                 // doors
  for (let k = 0; k < 7; k++) {                                                          // corbels
    const g = new THREE.CylinderGeometry(0.3, 0.3, 0.55, 8, 1, false, 0, Math.PI);       // rounded corbel nose
    g.rotateZ(Math.PI / 2).rotateY(-Math.PI / 2);
    push(g.translate(BG.u0 - 1.6, 4.5, ev - 2.1 + k * 0.7), C.stuccoShade);
    box(BG.u0 - 1.9, BG.u0 - 1.6, 4.5, 6.6, ev - 2.1 + k * 0.7 - 0.27, ev - 2.1 + k * 0.7 + 0.27, C.stucco);
  }

  // ---------------------------------------------------------------- 3. Flat wings (2014 entrance block, mid-century east wing)
  // Entrance block u 21.7..36.1, v 17.4..63 (~9.6 m), east wing u 36.1..69.5, v 31.2..63 (~9 m), low south strip.
  mass(21.7, 36.1, 17.4, 63, 9.6);
  mass(36.1, 64.6, 31.2, 63, 9.0);
  mass(64.6, 69.5, 35.8, 63, 9.0);
  mass(27, 38.2, 63, 68.6, 5.4);
  mass(38.2, 69.4, 63, 70.8, 5.4);
  // East alley projecting entrance wing (u 69.4..72.0, v 62.3..69.4, smooth cream stucco, NO brick skirt, Photos #1 & #2):
  // Split cleanly around the 0.9 m deep recessed vestibule (v 63.0..66.2, y 0..3.15) with Y. U. H. signage & box window.
  {
    box(69.4, 71.1, -0.9, 5.4, 62.3, 69.4, C.stucco);                                      // core behind alcove
    box(71.1, 72.0, -0.9, 5.4, 62.3, 63.0, C.stucco);                                      // north jamb pier
    box(71.1, 72.0, -0.9, 5.4, 66.2, 69.4, C.stucco);                                      // south wall (box window)
    box(71.1, 72.0, 3.15, 5.4, 63.0, 66.2, C.stucco);                                      // fascia above alcove
    box(69.3, 72.1, 5.4, 5.58, 62.2, 69.5, C.trim);                                        // roof coping
    box(69.7, 71.7, 5.58, 5.60, 62.6, 69.1, C.roof);                                       // roof membrane
    box(71.1, 72.02, -0.3, 0.02, 63.0, 66.2, C.concrete);                                  // alcove threshold
    box(71.38, 71.76, 3.11, 3.15, 64.35, 64.85, C.soffitLight, 0.85);                      // recessed ceiling light
    // Storefront glazing, sidelights, transom & aluminum double doors inside the alcove (u = 71.1).
    box(71.09, 71.15, 0.04, 3.12, 63.05, 66.15, C.glassWarm, 0.70);                        // warm-lit lobby glazing
    box(71.12, 71.22, 0.02, 3.15, 63.01, 63.08, C.mullion);                                // north outer jamb
    box(71.12, 71.22, 0.02, 3.15, 66.12, 66.19, C.mullion);                                // south outer jamb
    box(71.12, 71.22, 3.07, 3.15, 63.01, 66.19, C.mullion);                                // head rail
    box(71.12, 71.22, 0.02, 0.06, 63.01, 66.19, C.mullion);                                // sill bar
    box(71.12, 71.22, 0.02, 3.15, 63.44, 63.52, C.mullion);                                // north sidelight mullion
    box(71.12, 71.22, 0.02, 3.15, 65.68, 65.76, C.mullion);                                // south sidelight mullion
    box(71.12, 71.22, 2.34, 2.42, 63.05, 66.15, C.mullion);                                // transom crossbar
    box(71.14, 71.20, 2.42, 2.66, 64.32, 64.88, C.stuccoShade);                            // interior transom plaque
    for (const [vA, vB] of [[63.54, 64.58], [64.62, 65.66]]) {                             // double aluminum door leaves
      box(71.14, 71.22, 0.05, 2.34, vA, vA + 0.11, C.mullion);
      box(71.14, 71.22, 0.05, 2.34, vB - 0.11, vB, C.mullion);
      box(71.14, 71.22, 2.22, 2.34, vA, vB, C.mullion);
      box(71.14, 71.22, 0.05, 0.28, vA, vB, C.mullion);                                    // kickplate bottom rail
      box(71.15, 71.23, 1.05, 1.13, vA, vB, C.mullion);                                    // mid push-bar
    }
    box(71.15, 71.21, 0.05, 2.34, 64.58, 64.62, C.dark);                                   // center door seam
    box(71.22, 71.28, 0.88, 1.26, 64.48, 64.53, C.silver);                                 // north door pull
    box(71.22, 71.28, 0.88, 1.26, 64.67, 64.72, C.silver);                                 // south door pull
    box(71.98, 72.04, 0.96, 1.12, 66.24, 66.34, C.dark);                                   // ADA push button
    // Raised silver-metallic block letters "Y. U. H." centered on the fascia (reading left-to-right = +v to -v).
    const yL = 3.55, uL0 = 71.99, uL1 = 72.07;
    box(uL0, uL1, yL, yL + 0.21, 65.265, 65.335, C.silver);                                // Y stem
    for (const dir of [1, -1]) {                                                           // Y diagonal arms
      const arm = new THREE.BoxGeometry(uL1 - uL0, 0.27, 0.065).rotateX(dir * 0.52);
      push(arm.translate((uL0 + uL1) / 2, yL + 0.305, 65.30 + dir * 0.068), C.silver);
    }
    box(uL0, uL1, yL, yL + 0.065, 64.99, 65.055, C.silver);                                // .
    box(uL0, uL1, yL + 0.06, yL + 0.42, 64.75, 64.815, C.silver);                          // U left
    box(uL0, uL1, yL + 0.06, yL + 0.42, 64.505, 64.57, C.silver);                          // U right
    box(uL0, uL1, yL, yL + 0.065, 64.505, 64.815, C.silver);                               // U bottom
    box(uL0, uL1, yL, yL + 0.065, 64.35, 64.415, C.silver);                                // .
    box(uL0, uL1, yL, yL + 0.42, 64.11, 64.175, C.silver);                                 // H left
    box(uL0, uL1, yL, yL + 0.42, 63.865, 63.93, C.silver);                                 // H right
    box(uL0, uL1, yL + 0.18, yL + 0.24, 63.93, 64.11, C.silver);                           // H crossbar
    box(uL0, uL1, yL, yL + 0.065, 63.71, 63.775, C.silver);                                // .
    // Projecting stucco box-framed 4-pane window (v 66.8..68.8, y 1.05..3.05, proud 0.28 m, Photo #2).
    box(71.98, 72.28, 2.93, 3.05, 66.80, 68.80, C.stucco);                                 // top hood
    box(71.98, 72.28, 1.05, 1.17, 66.80, 68.80, C.stucco);                                 // bottom sill
    box(71.98, 72.28, 1.17, 2.93, 66.80, 66.92, C.stucco);                                 // north jamb
    box(71.98, 72.28, 1.17, 2.93, 68.68, 68.80, C.stucco);                                 // south jamb
    box(72.20, 72.29, 1.14, 1.18, 66.92, 68.68, C.mullion);                                // sill drip edge
    box(72.00, 72.06, 1.17, 2.93, 66.92, 68.68, C.glassTint, 0.60);                        // tinted glass
    box(72.06, 72.14, 1.17, 2.93, 66.92, 66.97, C.mullion);                                // inner perimeter frame
    box(72.06, 72.14, 1.17, 2.93, 68.63, 68.68, C.mullion);
    box(72.06, 72.14, 2.88, 2.93, 66.92, 68.68, C.mullion);
    box(72.06, 72.14, 1.17, 1.22, 66.92, 68.68, C.mullion);
    box(72.06, 72.14, 1.17, 2.93, 67.77, 67.83, C.mullion);                                // vertical center mullion
    box(72.06, 72.14, 2.34, 2.40, 66.92, 68.68, C.mullion);                                // horizontal transom
    box(72.06, 72.12, 1.44, 1.48, 66.92, 68.68, C.mullion);                                // lower sash bar
  }
  // Narrow east-alley planting bed with 5 stylized multi-stem spiky dracaena/yucca palm shrubs (u 69.5..71.2, v 51.5..62.2, Photo #1).
  {
    box(69.52, 71.20, -0.35, 0.06, 51.5, 62.2, '#4a3c2e');                                 // mulch bed
    for (let i = 0; i < 10; i++) {                                                         // low grassy ground cover
      const vc = 52.0 + i * 1.05, h = 0.24 + (i % 3) * 0.06;
      box(69.58, 71.12, 0.04, h, vc - 0.50, vc + 0.50, i % 2 ? C.yucca : C.shrubDark);
    }
    const yuccaStem = (u0, v0, h, leanU, leanV, rCrown) => {
      const du = leanU, dv = leanV, len = Math.hypot(du, h, dv);
      const st = new THREE.CylinderGeometry(0.048, 0.075, len, 6, 1);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(du / len, h / len, dv / len));
      st.applyQuaternion(q).translate(u0 + du / 2, 0.05 + h / 2, v0 + dv / 2);
      push(st, C.trunk);
      const cu = u0 + du, cy = 0.05 + h, cv = v0 + dv;
      for (const [count, pitch, col, scale] of [[5, 0.62, C.yuccaLight, 0.92], [6, 1.32, C.yucca, 1.05]]) {
        for (let k = 0; k < count; k++) {
          const az = (k / count) * Math.PI * 2 + (pitch > 1 ? 0.3 : 0);
          const blLen = rCrown * scale;
          const dir = new THREE.Vector3(Math.sin(pitch) * Math.cos(az), Math.cos(pitch), Math.sin(pitch) * Math.sin(az));
          const bl = new THREE.CylinderGeometry(0.0, 0.09, blLen, 4, 1);
          const bq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          bl.applyQuaternion(bq).translate(cu + dir.x * blLen * 0.45, cy + dir.y * blLen * 0.45, cv + dir.z * blLen * 0.45);
          push(bl, col);
        }
      }
    };
    const shrubs = [
      [[70.15, 52.7, 1.85, 0.38, -0.15, 0.72], [70.35, 53.1, 2.40, 0.50, 0.14, 0.80]],
      [[70.10, 54.9, 1.65, 0.32, 0.12, 0.68], [70.30, 55.3, 2.55, 0.55, -0.16, 0.82], [70.05, 55.6, 1.35, 0.25, 0.20, 0.60]],
      [[70.20, 57.0, 2.15, 0.45, -0.10, 0.78], [70.38, 57.4, 2.75, 0.56, 0.18, 0.85]],
      [[70.12, 59.1, 1.75, 0.36, -0.14, 0.70], [70.32, 59.5, 2.45, 0.52, 0.12, 0.82], [70.05, 59.8, 1.40, 0.28, 0.22, 0.62]],
      [[70.18, 61.0, 2.00, 0.42, -0.18, 0.74], [70.36, 61.4, 2.65, 0.54, -0.05, 0.82]],
    ];
    for (const group of shrubs) for (const s of group) yuccaStem(...s);
  }
  // Ribbon windows with red mullions and a slim metal canopy (DSC03947) on the east wing's three faces.
  function ribbon(face, p, a0, a1, rows) {
    for (const [yA, yB] of rows) {
      onFace(face, p, a0, a1, yA, yB, 0.05, C.glass, 0.5);
      for (let a = a0; a <= a1 + 1e-3; a += 2.4) onFace(face, p, a - 0.07, a + 0.07, yA, yB, 0.09, C.frame);
      onFace(face, p, a0, a1, yB, yB + 0.12, 0.09, C.frame);
    }
  }
  ribbon('N', 31.2, 37.5, 63.4, [[2.9, 4.4], [6.0, 7.6]]);
  onFace('N', 31.2, 37.2, 63.6, 2.55, 2.68, 1.2, C.canopy);
  ribbon('E', 69.5, 37, 61.8, [[0.9, 3.2], [6.0, 7.6]]);
  onFace('E', 69.5, 36.8, 62, 3.45, 3.58, 1.1, C.canopy);
  ribbon('S', 70.8, 39.5, 68.5, [[0.9, 3.0]]);
  ribbon('S', 68.6, 29.5, 37.5, [[0.9, 3.0]]);
  // Rooftop PV arrays on the east wing (campus map shows panels on this roof).
  for (let k = 0; k < 4; k++) box(39 + k * 6.3, 44 + k * 6.3, 9.25, 9.45, 35, 59, C.solar);
  box(39, 63, 9.25, 9.45, 33.2, 34.2, C.roof);

  // ---------------------------------------------------------------- 4. Renovated 2014 entrance (SJSU newsroom photo)
  // Faces north into the courtyard at v = 17.4: two-storey glass wall, terracotta panel wall with tan bands, curved canopy.
  const EV = 17.4;
  // Glass runs to the ground (no brick base here): keep it proud of the 6 cm brick skirt.
  onFace('N', EV, 25.6, 34.6, -0.3, 8.7, 0.12, C.glass, 0.7);
  for (let u = 25.6; u <= 34.61; u += 1.5) onFace('N', EV, u - 0.06, u + 0.06, -0.3, 8.7, 0.2, C.mullion);
  for (const y of [2.7, 4.3, 6.0, 8.6]) onFace('N', EV, 25.6, 34.6, y - 0.06, y + 0.06, 0.2, C.mullion);
  onFace('N', EV, 26.8, 30.0, -0.3, 2.6, 0.16, C.dark, 0.8);                                 // entry doors
  onFace('N', EV, 21.7, 25.6, -0.9, 10.2, 0.25, C.panel);                                    // terracotta panel wall
  for (const y of [2.4, 5.6]) onFace('N', EV, 21.7, 25.6, y, y + 0.25, 0.29, C.band);
  box(21.7, 25.6, 10.2, 10.35, EV - 0.3, EV + 6, C.trim);
  {
    // Curved canopy: a segmented slab whose front edge sweeps up and out over the glass.
    const u0 = 23.4, u1 = 35.6, vF = EV - 2.8, vB = EV + 5;
    const g = new THREE.BoxGeometry(u1 - u0, 0.3, vB - vF, 10, 1, 8);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = pos.getZ(i) + (vF + vB) / 2, t = Math.max(0, (EV + 1 - v) / (EV + 1 - vF));
      pos.setY(i, pos.getY(i) + 9.85 + 0.55 * t * t);
    }
    g.translate((u0 + u1) / 2, 0, (vF + vB) / 2);
    push(g, C.canopy);
    box(u0 + 0.2, u1 - 0.2, 9.4, 9.75, EV - 0.25, EV + 0.2, C.mullion);                      // fascia over the glass
  }

  // ---------------------------------------------------------------- 4b. NE courtyard curved white architectural shell & west plaza planting (Photos #6 & #9)
  {
    const bench = (u0, u1, v0, v1, facing) => {
      // Compact park bench with dark iron legs and warm wooden slats.
      const alongU = facing === 'N' || facing === 'S';
      if (alongU) {
        for (const u of [u0 + 0.18, u1 - 0.18]) box(u - 0.04, u + 0.04, -0.1, 0.46, v0 + 0.06, v1 - 0.06, C.dark);
        box(u0, u1, 0.42, 0.48, v0, v1, C.benchWood);
        const vb = facing === 'N' ? v1 - 0.08 : v0 + 0.02;
        box(u0, u1, 0.48, 0.84, vb, vb + 0.07, C.benchWood);
      } else {
        for (const v of [v0 + 0.18, v1 - 0.18]) box(u0 + 0.06, u1 - 0.06, -0.1, 0.46, v - 0.04, v + 0.04, C.dark);
        box(u0, u1, 0.42, 0.48, v0, v1, C.benchWood);
        const ub = facing === 'E' ? u0 + 0.02 : u1 - 0.09;
        box(ub, ub + 0.07, 0.48, 0.84, v0, v1, C.benchWood);
      }
    };

    // Curved silver-white architectural concrete shell hugging the NE courtyard (u 36.1..56.0, v 24.8..31.25, h = 5.7 m).
    const arcPts = [
      [35.95, 25.40], [38.80, 25.10], [41.70, 24.92], [44.60, 24.85], [47.50, 24.92],
      [49.80, 25.15], [51.60, 25.72], [53.15, 26.62], [54.45, 27.85], [55.40, 29.45], [55.95, 31.28],
    ];
    const normals = arcPts.map((_, i) => {
      const a = arcPts[Math.max(0, i - 1)], b = arcPts[Math.min(arcPts.length - 1, i + 1)];
      const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1;
      // Curve goes +u (east) then +v (south), so outward (north / northeast) normal is (dv, -du).
      return [dv / L, -du / L];
    });
    const shellBand = (off, yA, yB, col) => {
      const sh = new THREE.Shape();
      const first = [arcPts[0][0], arcPts[0][1] + normals[0][1] * off];
      sh.moveTo(first[0], -first[1]);
      for (let i = 1; i < arcPts.length; i++) {
        const pu = arcPts[i][0] + (i === arcPts.length - 1 ? off : normals[i][0] * off);
        const pv = arcPts[i][1] + (i === arcPts.length - 1 ? 0 : normals[i][1] * off);
        sh.lineTo(pu, -pv);
      }
      sh.lineTo(arcPts[arcPts.length - 1][0] + off, -31.35);
      sh.lineTo(35.95, -31.35);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
      g.rotateX(-Math.PI / 2).translate(0, yA, 0);
      push(g, col);
    };
    shellBand(0.0, 1.15, 5.70, C.shell);                                                   // main silver-white shell
    shellBand(0.05, -0.9, 1.15, C.brick);                                                  // red-brick plinth base
    shellBand(0.08, 1.10, 1.18, C.brickDark);                                              // brick cap course
    shellBand(0.07, 5.70, 5.84, C.shellSeam);                                              // top coping rim
    shellBand(-0.22, 5.82, 5.86, C.roof);                                                  // roof membrane
    shellBand(0.025, 2.66, 2.72, C.shellSeam);                                             // horizontal panel seam 1
    shellBand(0.025, 4.22, 4.28, C.shellSeam);                                             // horizontal panel seam 2

    // Vertical panel seam lines along the curve + bold twin vertical ribs at the NE inflection (Photo #6).
    for (let i = 1; i < arcPts.length - 1; i++) {
      const [pu, pv] = arcPts[i], [nu, nv] = normals[i];
      const ang = Math.atan2(nu, nv);
      if (i === 5) {
        for (const shift of [-0.26, 0.26]) {
          const tu = -nv, tv = nu;
          const rib = new THREE.BoxGeometry(0.26, 6.32, 0.28).rotateY(ang);
          push(rib.translate(pu + nu * 0.12 + tu * shift, 2.66, pv + nv * 0.12 + tv * shift), C.shell);
        }
      } else {
        const seam = new THREE.BoxGeometry(0.05, 4.55, 0.05).rotateY(ang);
        push(seam.translate(pu + nu * 0.02, 3.43, pv + nv * 0.02), C.shellSeam);
      }
    }
    // Recessed dark NE entry doorway right beside the twin ribs (Photo #6).
    {
      const [pu, pv] = arcPts[6], [nu, nv] = normals[6];
      const ang = Math.atan2(nu, nv), tu = -nv, tv = nu;
      const door = new THREE.BoxGeometry(1.68, 2.50, 0.14).rotateY(ang);
      push(door.translate(pu + nu * 0.10, 1.25, pv + nv * 0.10), C.dark, 0.25);
      for (const sgn of [-1, 1]) {                                                         // projecting door jamb cheeks
        const jamb = new THREE.BoxGeometry(0.18, 2.62, 0.26).rotateY(ang);
        push(jamb.translate(pu + nu * 0.11 + tu * sgn * 0.92, 1.31, pv + nv * 0.11 + tv * sgn * 0.92), C.shellSeam);
      }
      const lintel = new THREE.BoxGeometry(2.10, 0.18, 0.40).rotateY(ang);
      push(lintel.translate(pu + nu * 0.18, 2.66, pv + nv * 0.18), C.shell);
    }
    // Low curved concrete planter wall & shrubs hugging the east flank of the shell past the doorway (Photo #6).
    for (let i = 7; i < arcPts.length - 1; i++) {
      const a = arcPts[i], b = arcPts[i + 1], na = normals[i], nb = normals[i + 1];
      const d = 1.65;
      const p1 = [a[0] + na[0] * d, a[1] + na[1] * d], p2 = [b[0] + nb[0] * d, b[1] + nb[1] * d];
      const segL = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const ang = Math.atan2(p2[0] - p1[0], p2[1] - p1[1]);
      const wall = new THREE.BoxGeometry(0.24, 0.80, segL + 0.08).rotateY(ang);
      push(wall.translate((p1[0] + p2[0]) / 2, 0.14, (p1[1] + p2[1]) / 2), C.concrete);
      const m1 = [(a[0] + p1[0]) / 2, (a[1] + p1[1]) / 2], m2 = [(b[0] + p2[0]) / 2, (b[1] + p2[1]) / 2];
      const bed = new THREE.BoxGeometry(1.30, 0.44, segL).rotateY(ang);
      push(bed.translate((m1[0] + m2[0]) / 2, 0.22, (m1[1] + m2[1]) / 2), i % 2 ? C.shrubDark : C.yucca);
    }
    // Small ornamental courtyard tree tucked inside the curved planter (Photo #6).
    cyl(55.2, 27.4, 0.07, 0.10, 0.2, 1.35, 6, C.trunk);
    push(new THREE.IcosahedronGeometry(0.95, 1).scale(1.15, 0.85, 1.15).translate(55.2, 1.95, 27.4), C.shrubDark);
    // Plaza bench resting against the shell's red-brick plinth (Photo #9).
    bench(40.2, 42.1, 24.05, 24.65, 'N');

    // Lush green/yellow shrub bed + conical evergreen + bench along the west side of the 2014 plaza (Photo #9).
    box(21.75, 25.95, -0.35, 0.22, 6.4, 16.9, C.concrete);                                 // raised planter curb
    box(21.90, 25.80, -0.20, 0.26, 6.55, 16.75, '#4a3c2e');                                // dark mulch interior
    for (const [u, v, rx, ry, rz, col] of [
      [22.8, 7.6, 1.05, 0.55, 1.05, C.shrubYellow],
      [24.4, 8.2, 1.10, 0.58, 1.05, C.shrubYellow],
      [22.9, 9.7, 1.15, 0.65, 1.15, C.yuccaLight],
      [24.6, 10.3, 1.15, 0.68, 1.15, C.shrubYellow],
      [22.9, 11.9, 1.10, 0.72, 1.10, C.shrubDark],
      [24.6, 12.6, 1.25, 1.05, 1.25, C.shrubDark],                                         // large rounded bush
      [24.5, 14.7, 1.05, 0.78, 1.10, C.yucca],
    ]) {
      push(new THREE.IcosahedronGeometry(1, 1).scale(rx, ry, rz).translate(u, 0.24 + ry * 0.65, v), col);
    }
    // Narrow conical evergreen framing the terracotta "UCHIDA" panel wall (Photo #9).
    cyl(23.3, 15.5, 0.14, 0.20, 0.15, 1.3, 6, C.trunk);
    cyl(23.3, 15.5, 0.35, 1.55, 1.0, 3.3, 8, C.shrubDark);
    cyl(23.3, 15.5, 0.22, 1.20, 2.7, 4.9, 8, C.yucca);
    cyl(23.3, 15.5, 0.0, 0.80, 4.4, 6.4, 8, C.shrubDark);
    // Plaza bench facing east right beside the shrub bed (Photo #9).
    bench(26.05, 26.65, 12.0, 13.8, 'E');
  }

  // ---------------------------------------------------------------- 5. Fin stack (red vertical fins above the roofline)
  // Behind the north hall's south-east corner (DSC03950, newsroom photo, Street View from 4th St).
  const FS = { u0: 16.2, u1: 21.6, v0: 19, v1: 24.6, h: 14.2 };
  box(FS.u0, FS.u1, 4.5, FS.h, FS.v0, FS.v1, C.stucco);
  box(FS.u0 - 0.1, FS.u1 + 0.1, FS.h, FS.h + 0.2, FS.v0 - 0.1, FS.v1 + 0.1, C.trim);
  for (let k = 0; k < 5; k++) {
    const u = FS.u0 + 0.55 + k * 1.08;
    box(u - 0.18, u + 0.18, 6.0, FS.h + 0.35, FS.v0 - 0.75, FS.v0 + 0.02, C.fin);          // fins facing the walk
    onFace('N', FS.v0, u + 0.18, u + 0.9, 6.4, FS.h - 0.5, 0.04, C.glass, 0.4);
  }
  for (let k = 0; k < 5; k++) {
    const v = FS.v0 + 0.6 + k * 1.1;
    box(FS.u0 - 0.75, FS.u0 + 0.02, 6.0, FS.h + 0.35, v - 0.18, v + 0.18, C.fin);          // fins facing 4th St
  }

  // ---------------------------------------------------------------- 6. Round stair drums (footprint arcs)
  drum(-4.85, 24.0, 2.55, 7.6);
  drum(-4.3, 68.1, 2.85, 7.6);
  drum(26.5, 67.6, 2.4, 7.6);
  for (const [u, v, f] of [[-7.45, 24, 'W'], [-7.2, 68.1, 'W'], [26.5, 70.0, 'S']])
    onFace(f, f === 'W' ? u + 0.05 : v - 0.05, (f === 'W' ? v : u) - 0.25, (f === 'W' ? v : u) + 0.25, 3.4, 5.6, 0.06, C.glass, 0.4);

  // ---------------------------------------------------------------- 7. South block (low gabled wing, tile roof)
  mass(0.4, 21.4, 67.5, 77.4, 6.0, { coping: false });
  {
    const sh = new THREE.Shape(); sh.moveTo(-0.15, 6.0); sh.lineTo(21.95, 6.0); sh.lineTo(10.9, 9.9); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 77.4 - 67.5 + 0.6, bevelEnabled: false, curveSegments: 1 });
    push(g.translate(0, 0, 67.2), C.tile);
    const w = new THREE.Shape(); w.moveTo(0.4, 6.0); w.lineTo(21.4, 6.0); w.lineTo(10.9, 9.7); w.closePath();
    push(new THREE.ExtrudeGeometry(w, { depth: 0.3, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, 77.4 - 0.32), C.stucco);
  }
  for (const u of [4, 8.5, 13, 17.5]) onFace('S', 77.4, u - 0.6, u + 0.6, 3.0, 4.6, 0.06, C.glass, 0.5);

  // ---------------------------------------------------------------- 7b. Terrace garden facing Tower Lawn
  // The amphitheater is an interior classroom (SJSU College of Health and Human Sciences, 11 Sep 2014).
  // What shows outside is the second-floor patio on its roof, looking west toward Tower Lawn.
  {
    const y = 7.15, uW = BG.u0;
    box(uW - 3.8, uW + 0.08, y - 0.28, y, 32, 60, C.trim);
    box(uW - 3.95, uW - 3.62, y, y + 0.85, 32, 60, C.stucco);
    box(uW - 3.8, uW + 0.02, y, y + 0.7, 31.85, 32.12, C.stucco);
    box(uW - 3.8, uW + 0.02, y, y + 0.7, 59.88, 60.15, C.stucco);
    for (const v of [36.5, 44.5, 52.5]) {
      box(uW - 3.15, uW - 1.15, y, y + 0.38, v - 1.25, v + 1.25, C.brick);
      box(uW - 2.95, uW - 1.35, y + 0.32, y + 0.78, v - 1.0, v + 1.0, '#3f6a34');
    }
  }

  // ---------------------------------------------------------------- 8. Swenson Gate pylons (4th St mouth of the walk)
  // Square pylons ~1.45 m, ~6.8 m tall, flanking the walk between WSQ (v < -10) and YUH (v > 0) at the sidewalk edge.
  function pylon(u, v) {
    const g = groundAt(u, v), w = 0.72, ws = 0.64, wc = 1.0;
    box(u - w, u + w, g - 0.5, g + 1.55, v - w, v + w, C.pBrick);                             // brick plinth
    box(u - w - 0.05, u + w + 0.05, g + 1.55, g + 1.72, v - w - 0.05, v + w + 0.05, C.trim);   // cap course
    for (const [f, p] of [['N', v - w], ['S', v + w], ['W', u - w], ['E', u + w]]) {         // diamond tiles
      const d = new THREE.BoxGeometry(0.42, 0.42, 0.04).rotateZ(Math.PI / 4), di = new THREE.BoxGeometry(0.18, 0.18, 0.05).rotateZ(Math.PI / 4);
      const place = (geo, off) => {
        if (f === 'N' || f === 'S') geo.translate(u, g + 0.85, p + (f === 'N' ? -off : off));
        else geo.rotateY(Math.PI / 2).translate(p + (f === 'W' ? -off : off), g + 0.85, v);
      };
      place(d, 0.02); push(d, C.pTile); place(di, 0.04); push(di, C.pTileIn);
    }
    box(u - ws, u + ws, g + 1.72, g + 5.75, v - ws, v + ws, C.pStucco);                       // shaft
    for (const [f, p] of [['N', v - ws], ['S', v + ws], ['W', u - ws], ['E', u + ws]]) {
      const a = f === 'N' || f === 'S' ? u : v;
      onFace(f, p, a - 0.06, a + 0.06, g + 3.1, g + 3.42, 0.04, C.dark);                       // small slot
      onFace(f, p, a - 0.27, a + 0.27, g + 4.45, g + 5.15, 0.03, C.trim);                      // niche surround
      onFace(f, p, a - 0.2, a + 0.2, g + 4.55, g + 5.15, 0.05, C.niche);                       // arched niche
      const r = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
      if (f === 'N' || f === 'S') r.translate(a, g + 5.15, p + (f === 'N' ? -0.02 : 0.02));
      else r.rotateY(Math.PI / 2).translate(p + (f === 'W' ? -0.02 : 0.02), g + 5.15, a);
      push(r, C.niche);
    }
    box(u - ws - 0.08, u + ws + 0.08, g + 5.75, g + 5.95, v - ws - 0.08, v + ws + 0.08, C.trim); // cornice
    box(u - ws - 0.02, u + ws + 0.02, g + 5.95, g + 6.15, v - ws - 0.02, v + ws + 0.02, C.pStucco);
    cyl(u, v, 0, wc * Math.SQRT2, g + 6.15, g + 6.95, 4, C.pCap, Math.PI / 4);                  // hipped tile cap
    cyl(u, v, 0.05, 0.05, g + 6.9, g + 7.1, 4, C.pCap);
  }
  pylon(-17.2, -8.7);
  pylon(-17.2, -1.5);

  // ---------------------------------------------------------------- merge (1 draw call)
  const geo = mergeGeometries(parts.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); if (n.attributes.normal) n.deleteAttribute('normal'); return n; }), false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(O[0], y0, O[1]);
  mesh.rotation.y = -theta;
  return mesh;
}

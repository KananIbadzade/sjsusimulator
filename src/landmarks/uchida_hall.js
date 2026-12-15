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
  mass(69.4, 72, 62.3, 69.4, 5.4);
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

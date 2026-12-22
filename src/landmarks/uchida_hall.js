// landmarks/uchida_hall.js: Yoshihiro Uchida Hall (YUH, OSM w649334874) and the two gate pylons on S 4th St.
//
// Seen: street photos from S 4th St, looking north-east to south-east, 1 December 2022 (west wall, south-west drum and porch,
// north hall, pylons); an SJSU magazine photo of the north entrance, December 2014; 2012 ground photos (south end wall, west
// wall, north-west drum, south side of the east wing); the campus map picture from above (roofs, terrace, solar panels).
// Measured (2020 LiDAR): all roof levels, the barrel curves, the end walls, the terrace, the place of the pylons.
// Inferred: number of west bays, louver colors, south-east door, north end wall of the north hall.
// From an earlier version, not checked again: east-alley entrance and planting, blue door on the north wall, curved corner
// and door of the terrace, planting and benches in the north court, windows on the east wing's north and east walls.
// Built in the campus-grid frame of the footprint (u = ENE along the walk, v = SSE along 4th St, origin at the NW corner of
// the footprint), merged into ONE vertex-coloured mesh (1 draw call).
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
    stucco: '#ece5d6',      // near-white cream stucco (street photo 2022)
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
    gap: '#8f8674',         // deep shade between the brackets
    louver: '#dcc59a',      // pale louvers over the buttresses
    metal: '#a9adaf',       // grey metal roofs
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

  const parts = [], arcPts = [];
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
  // Arched stucco end wall (gable) of a barrel hall at v = p; the arch stands 0.15 m above the roof as a parapet.
  function archWall(u0, u1, p, eave, rise, dir) {
    const top = arc(u0, u1, eave, rise, 0.15, 0);
    const sh = new THREE.Shape(); sh.moveTo(u0, -0.9); sh.lineTo(u1, -0.9);
    for (let i = top.length - 1; i >= 0; i--) sh.lineTo(top[i][0], top[i][1]);
    const t = 0.4, g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 1 });
    push(g.translate(0, 0, dir < 0 ? p - 0.12 : p + 0.12 - t), C.stucco);
    // Trim cap following the arch.
    const capT = arc(u0, u1, eave, rise, 0.27, 0), capB = arc(u0, u1, eave, rise, 0.13, 0).reverse();
    const cs = new THREE.Shape(); cs.moveTo(capT[0][0], capT[0][1]);
    for (const [u, y] of capT.slice(1)) cs.lineTo(u, y);
    for (const [u, y] of capB) cs.lineTo(u, y);
    const cg = new THREE.ExtrudeGeometry(cs, { depth: t + 0.12, bevelEnabled: false, curveSegments: 1 });
    push(cg.translate(0, 0, dir < 0 ? p - 0.18 : p + 0.18 - t - 0.12), C.trim);
  }
  // Grey metal strip along the crown of a barrel roof, w metres to each side (map picture).
  function crownStrip(u0, u1, v0, v1, eave, rise, w) {
    const over = w - (u1 - u0) / 2, pts = [...arc(u0, u1, eave, rise, 0.16, over, 6), ...arc(u0, u1, eave, rise, -0.1, over, 6).reverse()];
    push(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: v1 - v0, bevelEnabled: false }).translate(0, 0, v0), C.metal);
  }
  // Prism along u from a (v, y) outline.
  function prism(u0, u1, pts, col) {
    push(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: u1 - u0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(u1, 0, 0), col);
  }
  // Round stair drum with brick base, stucco shaft, tile eave ring and conical tile cap (DSC03872).
  function drum(u, v, r, h) {
    cyl(u, v, r, r, -0.9, h, 14, C.stucco);
    cyl(u, v, r + 0.06, r + 0.06, -0.9, 1.7, 14, C.brick);
    cyl(u, v, r + 0.16, r + 0.16, h, h + 0.22, 14, C.tileDark);
    cyl(u, v, 0, r + 0.4, h + 0.22, h + 1.75, 14, C.tile);
  }

  // ---------------------------------------------------------------- 1. Two small barrel halls, north and south of the large one
  // LiDAR fit: crown 10.2 m north and 10.1 m south. The south end wall is in the 2012 photo; the north end wall is like it.
  const NW = { u0: 0.3, u1: 22.3, v0: 0, v1: 26.6, eave: 5.0, rise: 4.65, brick: 1.5, dir: -1 };
  const SH = { u0: 0.7, u1: 22.1, v0: 65.6, v1: 77.7, eave: 5.3, rise: 4.2, brick: 2.4, dir: 1 };
  for (const h of [NW, SH]) {
    const p = h.dir < 0 ? h.v0 : h.v1, f = h.dir < 0 ? 'N' : 'S', w = h.dir < 0 ? p + 0.12 : p - 0.12;
    mass(h.u0, h.u1, h.v0, h.v1, h.eave - 0.2, { brick: h.brick, coping: false });
    barrel(h.u0, h.u1, h.v0, h.v1, h.eave, h.rise, C.tile);
    crownStrip(h.u0, h.u1, h.v0 + 0.3, h.v1 - 0.3, h.eave, h.rise, 3.4);
    archWall(h.u0, h.u1, p, h.eave, h.rise, h.dir);
    onFace(f, p, h.u0 - 0.06, h.u1 + 0.06, -0.9, h.brick, 0.18, C.brick);                  // brick base on the end wall
    onFace(f, p, h.u0 - 0.1, h.u1 + 0.1, h.brick, h.brick + 0.15, 0.24, C.brickDark);
    for (let i = -2; i <= 2; i++) {                                                        // five tall windows
      const uc = (h.u0 + h.u1) / 2 + i * 1.9;
      onFace(f, p, uc - 0.5, uc + 0.5, 2.6, 5.4, 0.18, C.frame);
      for (const y of [2.7, 4.05]) onFace(f, p, uc - 0.41, uc + 0.41, y, y + 1.25, 0.22, C.glass, 0.5);
    }
  }
  for (const v of [4.5, 9.5, 14.5, 19.5]) onFace('W', NW.u0, v - 0.8, v + 0.8, 1.65, 2.8, 0.06, C.glass, 0.5); // 4th St side
  for (const v of [5, 11]) onFace('E', NW.u1, v - 0.6, v + 0.6, 3.0, 4.4, 0.06, C.glass, 0.5);              // courtyard side
  // North barrel service doors (dark slate-blue, Photo #10) & red vertical accent stripes on the west end of the north arch.
  function blueServiceDoor(face, p, a0, a1) {
    const mid = (a0 + a1) / 2;
    onFace(face, p, a0 - 0.08, a1 + 0.08, -0.1, 2.52, 0.05, C.trim);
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
  // LiDAR fit: axis u 11.4, crown 15.2 m, end walls at v 26.5 and 65.7.
  const BG = { u0: -7.4, u1: 30.2, v0: 26.5, v1: 65.7, eave: 8.1, rise: 6.5, uc: 11.4 }, uB = BG.u0 + 0.7, ev0 = 60, ev1 = 65.3;
  box(BG.u0 + 3, BG.u1, -0.9, 7.8, BG.v0, BG.v1, C.stucco);
  box(uB, BG.u0 + 3.1, -0.9, 7.8, BG.v0, ev0, C.stucco);
  box(uB, BG.u0 + 3.1, 3.3, 7.8, ev0, BG.v1, C.stucco);
  box(uB, BG.u0 + 3.1, -0.9, 3.3, ev1, BG.v1, C.stucco);
  barrel(BG.u0, BG.u1, BG.v0, BG.v1, BG.eave, BG.rise, C.tile);
  crownStrip(BG.u0, BG.u1, BG.v0 + 0.3, BG.v1 - 0.3, BG.eave, BG.rise, 4.4);
  archWall(BG.u0, BG.u1, BG.v0, BG.eave, BG.rise, -1);
  archWall(BG.u0, BG.u1, BG.v1, BG.eave, BG.rise, 1);
  // West wall (street photo 2022, 2012 photo): the upper wall stands out on rounded brackets between sloped buttresses, with
  // brick and a wide window below and two small windows above in each bay. Bay spacing from the LiDAR points on the wall.
  box(BG.u0, uB + 0.05, 5.2, 8.0, BG.v0, BG.v1, C.stucco);
  for (let k = 0; k < 7; k++) {
    const vb = 59.1 - 5.2 * k, bay = vb - 2.6, sh = new THREE.Shape([[uB + 0.1, -0.9], [BG.u0 - 0.6, -0.9], [BG.u0 - 0.06, 5.7], [uB + 0.1, 5.7]].map(p => new THREE.Vector2(...p)));
    push(new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false }).translate(0, 0, vb - 0.9), C.stucco);
    onFace('W', BG.u0, vb - 0.4, vb + 0.4, 6.1, 7.5, 0.05, k % 2 ? C.fin : C.louver);         // louver over the buttress
    if (k < 6) {
      onFace('W', uB, bay - 1.7, bay + 1.7, -0.9, 1.4, 0.06, C.brick);
      onFace('W', uB, bay - 1.55, bay + 1.55, 1.5, 2.9, 0.05, C.mullion);
      for (let m = -1; m <= 1; m++) onFace('W', uB, bay + m - 0.44, bay + m + 0.44, 1.58, 2.82, 0.08, C.glass, 0.5);
    }
  }
  for (let k = 0; k < 7; k++) {                                                            // the last bay is the entrance bay
    const bay = k < 6 ? 56.5 - 5.2 * k : 62.4;
    for (const d of [-0.8, 0.8]) onFace('W', BG.u0, bay + d - 0.3, bay + d + 0.3, 6.1, 7.4, 0.04, C.glass, 0.5);
    onFace('W', uB, bay - 1.7, bay + 1.7, 4.15, 5.2, 0.02, C.gap);                          // shade behind the brackets
    for (let m = -2; m <= 2; m++) {
      const v = bay + m * 0.72;
      box(BG.u0 + 0.02, uB + 0.02, 4.5, 5.25, v - 0.18, v + 0.18, C.stucco);
      push(new THREE.CylinderGeometry(0.34, 0.34, 0.36, 8, 1).rotateX(Math.PI / 2).translate(BG.u0 + 0.36, 4.5, v), C.stucco);
    }
  }
  // Entrance at the south end: a brick porch set back beside the drum.
  box(BG.u0 + 2.9, BG.u0 + 2.94, -0.9, 3.3, ev0, ev1, C.brick);
  box(uB, BG.u0 + 2.94, -0.9, 3.3, ev0, ev0 + 0.06, C.brick);
  box(BG.u0 + 2.8, BG.u0 + 2.95, -0.3, 2.3, 61.4, 63.4, C.mullion);
  for (const v of [61.5, 62.45]) box(BG.u0 + 2.76, BG.u0 + 2.9, 0.2, 2.2, v, v + 0.85, C.dark, 0.6);
  // ---------------------------------------------------------------- 3. Flat wings (2014 entrance block, mid-century east wing)
  // Levels from the LiDAR: main roof 9.5 m, south strip 4.2 m with a 5.5 m parapet, low roof 5.2 m between the large hall and the wing.
  mass(36.1, 69.6, 36, 62.4, 8.72, { brick: 0 });
  mass(36.4, 41.4, 31.2, 36, 8.5, { brick: 0 });
  mass(41.4, 52.6, 31.2, 36, 5.05, { brick: 0 });
  mass(52.6, 64.7, 31.2, 36, 3.7, { brick: 0 });
  mass(29, 36.1, 50.3, 62.4, 4.4, { brick: 0 });
  mass(29, 38.3, 62.4, 68.6, 4.7, { brick: 0 });
  box(38.2, 69.65, -0.9, 3.6, 62.4, 69.98, C.stucco);
  box(38.2, 69.4, 3.6, 3.63, 62.4, 69.8, C.roof);
  box(38.2, 69.65, 3.5, 4.96, 69.74, 70, C.stucco);
  // East alley projecting entrance wing (u 69.4..72.0, v 62.3..69.4, smooth cream stucco, NO brick skirt, Photos #1 & #2):
  // Split cleanly around the 0.9 m deep recessed vestibule (v 63.0..66.2, y 0..3.15) with Y. U. H. signage & box window.
  {
    box(69.4, 71.1, -0.9, 4.95, 62.3, 69.4, C.stucco);                                      // core behind alcove
    box(71.1, 72.0, -0.9, 4.95, 62.3, 63.0, C.stucco);                                      // north jamb pier
    box(71.1, 72.0, -0.9, 4.95, 66.2, 69.4, C.stucco);                                      // south wall (box window)
    box(71.1, 72.0, 3.15, 4.95, 63.0, 66.2, C.stucco);                                      // fascia above alcove
    box(69.3, 72.1, 4.95, 5.13, 62.2, 69.5, C.trim);                                        // roof coping
    box(69.7, 71.7, 5.13, 5.15, 62.6, 69.1, C.roof);                                       // roof membrane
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
  ribbon('N', 36, 42.5, 69, [[5.7, 7.2]]);
  ribbon('N', 31.2, 53.2, 64.4, [[0.9, 2.6]]);
  onFace('N', 31.2, 52.8, 64.7, 2.8, 2.93, 1.2, C.canopy);
  ribbon('E', 69.6, 37, 61.8, [[0.9, 3.2], [6.0, 7.6]]);
  onFace('E', 69.6, 36.8, 62, 3.45, 3.58, 1.1, C.canopy);
  // South side (2012 photo): two window bands, a thin sun roof over the upper one (LiDAR 7.8 m), a canopy on rods over the lower one.
  ribbon('S', 62.4, 38, 68, [[5.2, 6.9]]);
  onFace('S', 62.4, 36.4, 69.4, 7.1, 7.27, 1.6, C.trim);
  ribbon('S', 70, 39.5, 68.3, [[0.9, 3.0]]);
  onFace('S', 70, 39, 68.8, 3.2, 3.3, 1.1, C.canopy);
  for (let u = 41; u < 68; u += 3.6) prism(u - 0.02, u + 0.02, [[69.98, 4.1], [71.0, 3.28], [71.0, 3.33], [69.98, 4.15]], C.mullion);
  // Small canopy and door between the south-east drum and the wing (map picture, LiDAR 4.3 m; the door is inferred from the path).
  onFace('S', 68.6, 30, 35.3, 3.6, 3.75, 1.6, C.metal);
  onFace('S', 68.6, 31.4, 33.4, -0.3, 2.3, 0.08, C.dark, 0.6);
  // Solar panels in groups, placed after the map picture.
  for (const [u0, u1, v0, v1] of [[36.9, 41, 38.2, 45], [41, 46.6, 38.2, 43], [46.6, 57.2, 38.2, 40.7], [58.2, 68.3, 38.3, 47], [47.6, 56.8, 45.5, 50.4], [46, 54, 53.1, 57.4], [37.6, 68.6, 57.8, 60]]) box(u0, u1, 9.0, 9.12, v0, v1, C.solar);
  box(38.8, 42.2, 8.9, 10.8, 51.4, 56.2, C.stucco);                                          // roof unit (LiDAR 11.4 m)
  // ---------------------------------------------------------------- 4. 2014 entrance under a curved metal roof (SJSU photo, December 2014)
  // Roof from the LiDAR: 10.6 m beside the large hall, down in a curve to 9.0 m in the east. Faces north into the court.
  const EV = 18.3, roofY = u => 10.0 - 1.65 * Math.pow(Math.max(0, u - 22) / 13, 1.7);
  const underRoof = (u0, u1, v0, v1, yB, off, col, glow = 0) => {                            // block with a top that follows the roof
    const sh = new THREE.Shape(); sh.moveTo(u1, typeof yB === 'number' ? yB : yB(u1)); sh.lineTo(u1, roofY(u1) + off);
    for (let k = 1; k <= 8; k++) { const u = u1 + (u0 - u1) * k / 8; sh.lineTo(u, roofY(u) + off); }
    if (typeof yB === 'number') sh.lineTo(u0, yB); else for (let k = 0; k < 8; k++) { const u = u0 + (u1 - u0) * k / 8; sh.lineTo(u, yB(u)); }
    push(new THREE.ExtrudeGeometry(sh, { depth: v1 - v0, bevelEnabled: false }).translate(0, 0, v0), col, glow);
  };
  underRoof(21.7, 36.1, EV, 50.3, -0.9, -0.3, C.stucco);
  underRoof(21.7, 36.6, EV - 1.3, 50.5, u => roofY(u) - 0.3, 0, C.metal);
  underRoof(25.6, 34.6, EV - 0.12, EV + 0.1, -0.3, -0.31, C.glass, 0.7);
  for (let u = 25.6; u <= 34.61; u += 1.5) onFace('N', EV, u - 0.06, u + 0.06, -0.3, roofY(u) - 0.35, 0.2, C.mullion);
  for (const y of [2.7, 4.3, 5.0, 7.2]) onFace('N', EV, 25.6, 34.6, y - 0.06, y + 0.06, 0.2, C.mullion);
  onFace('N', EV, 26.8, 30.0, -0.3, 2.6, 0.16, C.dark, 0.8);                                 // entry doors
  underRoof(21.7, 25.6, EV - 0.3, EV + 0.1, -0.9, -0.31, C.panel);                           // terracotta panel wall with the name
  for (const y of [2.4, 4.6]) onFace('N', EV, 21.7, 25.6, y, y + 0.12, 0.34, C.band);
  const GLYPH = { Y: '0412 2412 1210', O: '0004 0424 2420 2000', S: '2404 0402 0222 2220 2000', H: '0004 2024 0222', I: '1014', R: '0004 0424 2422 2202 1220', U: '0400 0020 2024', C: '2404 0400 0020', D: '0004 0414 1423 2321 2110 1000', A: '0014 1420 0222', L: '0400 0020' };
  for (const [text, y] of [['YOSHIHIRO UCHIDA', 6.5], ['HALL', 6.05]]) {                     // seen from the north: text runs toward -u
    const q = 0.072, step = 0.215;
    [...text].forEach((ch, n) => { for (const st of (GLYPH[ch] || '').split(' ').filter(Boolean)) {
      const [a, b, a2, b2] = [...st].map(Number), dx = (a2 - a) * q, dy = (b2 - b) * q, u = 23.65 + (text.length / 2 - n) * step - (a + a2) / 2 * q;
      push(new THREE.BoxGeometry(Math.hypot(dx, dy) + 0.03, 0.035, 0.05).rotateZ(Math.atan2(dy, -dx)).translate(u, y + (b + b2) / 2 * q, EV - 0.32), C.silver);
    } });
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

    // Terrace over the lecture hall: deck 4.8 m, east rim 6.0 m and extent from the LiDAR. The curved corner, ribs and door are from an earlier version.
    arcPts.push([35.95, 17.40], [38.80, 17.10], [41.70, 16.90], [44.60, 16.85], [46.80, 16.95],
      [48.40, 17.20], [49.80, 17.80], [50.90, 18.70], [51.70, 19.90], [52.30, 21.50], [52.60, 31.28]);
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
    shellBand(0.0, 1.15, 4.12, C.shell);                                                   // main silver-white shell
    shellBand(0.05, -0.9, 1.15, C.brick);                                                  // red-brick plinth base
    shellBand(0.08, 1.10, 1.18, C.brickDark);                                              // brick cap course
    shellBand(0.07, 4.12, 4.20, C.trim);                                                   // terrace deck
    box(45.2, 51.2, 4.1, 4.75, 20.5, 30.2, C.shell);                                       // raised lawn (map picture, LiDAR 5.4 m)
    box(45.5, 50.9, 4.7, 4.82, 20.8, 29.9, C.shrubDark);
    for (let i = 4; i < arcPts.length - 1; i++) {                                          // east rim
      const [p, q] = [arcPts[i], arcPts[i + 1]], g = new THREE.BoxGeometry(0.2, 1.3, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.06);
      push(g.rotateY(Math.atan2(q[0] - p[0], q[1] - p[1])).translate((p[0] + q[0]) / 2, 4.8, (p[1] + q[1]) / 2), C.shell);
    }
    shellBand(0.025, 2.66, 2.72, C.shellSeam);                                             // panel seam

    // Vertical panel seam lines along the curve + bold twin vertical ribs at the NE inflection (Photo #6).
    for (let i = 1; i < arcPts.length - 1; i++) {
      const [pu, pv] = arcPts[i], [nu, nv] = normals[i];
      const ang = Math.atan2(nu, nv);
      if (i === 5) {
        for (const shift of [-0.26, 0.26]) {
          const tu = -nv, tv = nu;
          const rib = new THREE.BoxGeometry(0.26, 6.0, 0.28).rotateY(ang);
          push(rib.translate(pu + nu * 0.12 + tu * shift, 2.5, pv + nv * 0.12 + tv * shift), C.shell);
        }
      } else {
        const seam = new THREE.BoxGeometry(0.05, 3.0, 0.05).rotateY(ang);
        push(seam.translate(pu + nu * 0.02, 2.6, pv + nv * 0.02), C.shellSeam);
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
    cyl(53.6, 27.4, 0.07, 0.10, 0.2, 1.35, 6, C.trunk);
    push(new THREE.IcosahedronGeometry(0.95, 1).scale(1.15, 0.85, 1.15).translate(53.6, 1.95, 27.4), C.shrubDark);
    // Plaza bench resting against the shell's red-brick plinth (Photo #9).
    bench(40.2, 42.1, 16.2, 16.8, 'N');

    // Lush green/yellow shrub bed + bench along the west side of the 2014 plaza (Photo #9).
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
    // Plaza bench facing east right beside the shrub bed (Photo #9).
    bench(26.05, 26.65, 12.0, 13.8, 'E');
  }

  // ---------------------------------------------------------------- 5. Red fins on both end walls of the large hall
  // Street photo and SJSU photo: red fins on light feet, tall windows between them, a second pair further west on the north wall.
  for (const [f, p, us] of [['N', BG.v0, [-3.4, -2.04, -0.68, 0.68, 2.04, 3.4]], ['N', BG.v0, [-9, -7.6]], ['S', BG.v1, [-3.4, -2.04, -0.68, 0.68, 2.04, 3.4]]]) {
    const y = us.length > 2 ? 10.0 : 7.6;
    us.forEach((d, k) => {
      const u = BG.uc + d;
      onFace(f, p, u - 0.18, u + 0.18, y, 15.0, 0.6, C.fin);
      onFace(f, p, u - 0.3, u + 0.3, y - 0.3, y, 0.7, C.trim);
      if (k < us.length - 1) onFace(f, p, u + 0.25, u + 1.11, y + 0.3, 13.2, 0.16, C.glass, 0.4);
    });
  }

  // ---------------------------------------------------------------- 6. Round stair drums (footprint arcs) and the tile roofs that join them
  drum(-4.85, 24.0, 2.55, 7.1);
  drum(-4.3, 68.1, 2.85, 7.1);
  drum(26.5, 67.6, 2.4, 6.9);
  for (const [u, v, r, a0] of [[-4.85, 24, 2.55, 2.4], [-4.3, 68.1, 2.85, 1.7], [26.5, 67.6, 2.4, 0.5]])
    for (let k = 0; k < 4; k++) {                                                          // slit windows round the drum
      const a = a0 + k * 0.5, g = new THREE.BoxGeometry(0.1, 1.2, 0.4).rotateY(-a);
      push(g.translate(u + (r + 0.01) * Math.cos(a), 3.6, v + (r + 0.01) * Math.sin(a)), C.glass, 0.4);
    }
  for (const [u0, u1, v0, v1, ya, yb] of [[-2.6, 0.4, 24.2, 26.9, 6.7, 7.9], [-6.6, 1, 65.5, 67.6, 8.4, 7.3], [21.8, 27.5, 65.5, 67.4, 8.4, 7.3]]) {
    prism(u0, u1, [[v0, -0.9], [v1, -0.9], [v1, yb], [v0, ya]], C.stucco);
    prism(u0 - 0.1, u1 + 0.1, [[v0, ya], [v1, yb], [v1, yb + 0.25], [v0, ya + 0.25]], C.tile);
  }
  onFace('N', 24.2, -2.3, 0.1, -0.9, 2.6, 0.06, C.brick);                                    // north-west door (2012 photo)
  onFace('N', 24.2, -1.9, -0.3, -0.1, 2.2, 0.1, C.dark, 0.5);
  // ---------------------------------------------------------------- 8. Swenson Gate pylons (4th St mouth of the walk)
  // Two square pylons at the back edge of the sidewalk. Place and height (cap edge 5.9 m) from the LiDAR, look from the 2022 street photo.
  function pylon(u, v) {
    const g = groundAt(u, v), w = 0.72, ws = 0.64, wc = 1.0;
    box(u - w, u + w, g - 0.5, g + 1.25, v - w, v + w, C.pBrick);                             // brick plinth
    box(u - w - 0.05, u + w + 0.05, g + 1.25, g + 1.42, v - w - 0.05, v + w + 0.05, C.trim);   // cap course
    for (const [f, p] of [['N', v - w], ['S', v + w], ['W', u - w], ['E', u + w]]) {         // diamond tiles
      const d = new THREE.BoxGeometry(0.42, 0.42, 0.04).rotateZ(Math.PI / 4), di = new THREE.BoxGeometry(0.18, 0.18, 0.05).rotateZ(Math.PI / 4);
      const place = (geo, off) => {
        if (f === 'N' || f === 'S') geo.translate(u, g + 0.65, p + (f === 'N' ? -off : off));
        else geo.rotateY(Math.PI / 2).translate(p + (f === 'W' ? -off : off), g + 0.65, v);
      };
      place(d, 0.02); push(d, C.pTile); place(di, 0.04); push(di, C.pTileIn);
    }
    box(u - ws, u + ws, g + 1.42, g + 5.35, v - ws, v + ws, C.pStucco);                       // shaft
    for (const [f, p] of [['N', v - ws], ['S', v + ws], ['W', u - ws], ['E', u + ws]]) {
      const a = f === 'N' || f === 'S' ? u : v;
      onFace(f, p, a - 0.06, a + 0.06, g + 2.9, g + 3.2, 0.04, C.dark);                       // small slot
      onFace(f, p, a - 0.27, a + 0.27, g + 4.05, g + 4.75, 0.03, C.trim);                      // niche surround
      onFace(f, p, a - 0.2, a + 0.2, g + 4.15, g + 4.75, 0.05, C.niche);                       // arched niche
      const r = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
      if (f === 'N' || f === 'S') r.translate(a, g + 4.75, p + (f === 'N' ? -0.02 : 0.02));
      else r.rotateY(Math.PI / 2).translate(p + (f === 'W' ? -0.02 : 0.02), g + 4.75, a);
      push(r, C.niche);
    }
    box(u - ws - 0.08, u + ws + 0.08, g + 5.35, g + 5.55, v - ws - 0.08, v + ws + 0.08, C.trim); // cornice
    box(u - ws - 0.02, u + ws + 0.02, g + 5.55, g + 5.75, v - ws - 0.02, v + ws + 0.02, C.pStucco);
    cyl(u, v, 0, wc * Math.SQRT2, g + 5.75, g + 6.4, 4, C.pCap, Math.PI / 4);                  // hipped tile cap
    cyl(u, v, 0.05, 0.05, g + 6.35, g + 6.5, 4, C.pCap);
  }
  const PYLONS = [[-12.2, -5.4], [-12.2, 0.7]];
  for (const [u, v] of PYLONS) pylon(u, v);

  // ---------------------------------------------------------------- merge (1 draw call)
  const geo = mergeGeometries(parts.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); if (n.attributes.normal) n.deleteAttribute('normal'); return n; }), false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(O[0], y0, O[1]);
  mesh.rotation.y = -theta;
  // The terrace stands outside the map outline, so it and the pylons get their own collision outlines.
  mesh.userData.collide = [ring, [...arcPts, [35.95, 31.28]].map(([u, v]) => toWorld(u, v)),
    [[-8, 27], [-7, 27], [-7, 60], [-8, 60]].map(([u, v]) => toWorld(u, v)),               // buttress feet
    ...PYLONS.map(([u, v]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toWorld(u + a * 0.75, v + b * 0.75)))];
  return mesh;
}

// landmarks/washington_square.js: Washington Square Hall (WSQ, formerly Natural Science Building, 1932, Ralph Wyckoff)
// OSM w25774768 — Spanish Colonial Revival L-shaped academic hall on S 4th St bordering Tower Lawn.
// Verified against local ground photos (Wikimedia Commons DSC03868 ground-arch.jpg, DSC03866 ground-from-street.jpg,
// Washington_Square_Hall_1_2016-08-30.jpg ground-signed-entry.jpg), campus overhead map (washington-square-hall.jpg),
// and USGS 3DEP 2020 LiDAR (CA_SantaClaraCounty_2020):
// - Mitered terracotta tile roof skirts (eave ~10.1 m -> crest 12.45 m) enclosing a flat roof well (~12.2 m) on the L-wings
// - Continuous N-S gabled roof on the north step-back wing meeting Science Building, and closed gable on the south pavilion
// - Red-brick water-table plinth topped by stone sill carrying sage-green multi-pane steel classroom windows directly above
// - S 4th St battered stucco frontispiece with fine polychrome mosaic archivolt, deep dark vestibule, wrought-iron carriage
//   lanterns, carved "NATURAL SCIENCES" frieze & scrolled corbels, pierced stonework Juliet balcony, paired arched 2nd-floor
//   windows in a red-brick arch with subtle curved tile accent, brick/concrete steps with stepped cheek walls & loop handrails,
//   and the freestanding red-brick "WASHINGTON SQUARE HALL" monument sign.
import { walkKit } from './walk_kit.js';
import { addBlockText } from './garage_kit.js';

export default function washingtonSquare({ THREE, building, palette, paint, mergeGeometries, material }) {
  const outer = building.rings[0];
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;

  // Derive exact campus-grid orientation from the longest inner-courtyard edge (v1 -> v2 in w25774768).
  let bestLen = 0, axisAng = -0.53309;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (dx > 20 && dz < -10 && L > bestLen) { bestLen = L; axisAng = Math.atan2(dz, dx); }
  }

  // Palette verified against WSQ ground & overhead photos and harmonized with SJSU look.js
  const C = {
    stucco: '#ece6da',        // bright warm California stucco
    stuccoRecess: '#dfd7c7',  // subtle belt / pilaster / shadow trim
    trim: '#f4efe6',          // cornice & coping highlight
    stone: '#dfd5c3',         // carved cast-stone balcony, corbels, sills, niche
    stoneDark: '#b8ac98',     // recessed stone carving & frieze background
    stoneShadow: '#4a4339',   // deep pierced shadow behind openwork balcony tracery
    brick: '#9d4f3b',         // weathered 1932 red-terracotta brick plinth, steps, sign
    brickDark: '#7d3c2b',     // shaded brick risers & mortar cap recess
    roof: palette.roofPitched || '#b85a3a', // Spanish terracotta tile roof skirts
    roofRidge: '#944328',     // terracotta ridge, hip & eave drip cap tiles
    roofWell: '#a46954',      // flat central roof membrane inside the L-wing tile skirts
    soffit: '#735b46',        // warm wood overhanging eaves soffit
    mullion: '#5a6d5a',       // sage-green steel classroom window frames & muntins
    glass: '#2f414c',         // deep architectural classroom glass
    vestibule: '#171d22',     // deep recessed arched entry interior
    doorGlass: '#263138',     // dark-tinted vestibule door glass inside deep shade
    barrelTile: '#334d50',    // rich muted polychrome tile soffit inside entry arch barrel
    wainscot: '#1d2a2b',      // dark glazed lower tile inside entry jambs
    tileTeal: '#4e7d81',      // muted polychrome Spanish tile teal
    tileCream: '#e2d9c6',     // muted polychrome Spanish tile cream
    tileGold: '#c49952',      // muted polychrome Spanish tile ochre
    lanternGlass: '#e6dbb8',  // warm carriage lantern glass panes (lit at night)
    iron: '#24282c',          // wrought-iron loop handrails, lanterns, door frames
    concrete: '#ccc5b8',      // lower concrete steps & stepped retaining cheek walls
    concreteTop: '#dcd6ca',   // lighter top face of concrete cheek walls & landings
    bronze: '#563e2b',        // dark bronze monument sign nameplate
    curtain: '#bfc3bb',       // white curtains behind the south windows
    letters: '#4a5566',       // blue-grey letters on the 4th Street wall
    metalRoof: '#a5584c',     // red metal roof over the basement windows
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));
  const autoGlow = col => (col === C.lanternGlass ? 0.85 : col === C.glass || col === C.doorGlass ? 0.45 : 0);
  const addGeo = (geo, col) => push(geo, col, autoGlow(col));

  // Safe axis-aligned box in local (u, y, v) space
  const box = (u0, u1, yb, yt, v0, v1, col) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yb, yt), b1 = Math.max(yb, yt);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    const w = a1 - a0, h = b1 - b0, d = c1 - c0;
    if (w <= 1e-4 || h <= 1e-4 || d <= 1e-4) return;
    addGeo(new THREE.BoxGeometry(w, h, d).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), col);
  };

  const quad = (a, b, c, d, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    addGeo(g, col);
  };
  const tri = (a, b, c, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    addGeo(g, col);
  };

  // Outward-facing single quad on an axis-aligned wall face
  function wallQuad(dir, coord, a0, a1, yb, yt, col) {
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
    if (dir === 'W') quad([coord, yb, lo], [coord, yb, hi], [coord, yt, hi], [coord, yt, lo], col);
    else if (dir === 'E') quad([coord, yb, hi], [coord, yb, lo], [coord, yt, lo], [coord, yt, hi], col);
    else if (dir === 'N') quad([hi, yb, coord], [lo, yb, coord], [lo, yt, coord], [hi, yt, coord], col);
    else quad([lo, yb, coord], [hi, yb, coord], [hi, yt, coord], [lo, yt, coord], col);
  }

  // Oriented beam between two 3D points (p0 -> p1)
  const beam = (p0, p1, w, h, col) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.04) return;
    const g = new THREE.BoxGeometry(w, h, len);
    const m = new THREE.Matrix4();
    const mid = new THREE.Vector3((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const up = Math.abs(dir.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, dir).normalize();
    const realUp = new THREE.Vector3().crossVectors(dir, right).normalize();
    m.makeBasis(right, realUp, dir);
    m.setPosition(mid);
    g.applyMatrix4(m);
    addGeo(g, col);
  };

  // Extruded arched wall panel facing -u/+u or -v/+v
  function archedPanelX(uStart, depth, vCenter, width, yBot, yTop, archR, archSpring, col) {
    const sh = new THREE.Shape();
    const hw = width / 2;
    sh.moveTo(-hw, yBot);
    if (archR > 0) {
      sh.lineTo(-archR, yBot);
      sh.lineTo(-archR, archSpring);
      const seg = 16;
      for (let i = 0; i <= seg; i++) {
        const a = Math.PI - (i / seg) * Math.PI;
        sh.lineTo(Math.cos(a) * archR, archSpring + Math.sin(a) * archR);
      }
      sh.lineTo(archR, yBot);
    }
    sh.lineTo(hw, yBot);
    sh.lineTo(hw, yTop);
    sh.lineTo(-hw, yTop);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
    g.rotateY(Math.PI / 2);
    g.translate(uStart, 0, vCenter);
    addGeo(g, col);
  }

  function archedPanelZ(vStart, depth, uCenter, width, yBot, yTop, archR, archSpring, col) {
    const sh = new THREE.Shape();
    const hw = width / 2;
    sh.moveTo(-hw, yBot);
    if (archR > 0) {
      sh.lineTo(-archR, yBot);
      sh.lineTo(-archR, archSpring);
      const seg = 12;
      for (let i = 0; i <= seg; i++) {
        const a = Math.PI - (i / seg) * Math.PI;
        sh.lineTo(Math.cos(a) * archR, archSpring + Math.sin(a) * archR);
      }
      sh.lineTo(archR, yBot);
    }
    sh.lineTo(hw, yBot);
    sh.lineTo(hw, yTop);
    sh.lineTo(-hw, yTop);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
    g.translate(uCenter, 0, vStart);
    addGeo(g, col);
  }

  // =========================================================================
  // 1. EXACT FOOTPRINT VOLUMES (w25774768 17-vertex local plan + 2020 LiDAR)
  // =========================================================================
  const Y_FOOT = -0.85;   // sunk below ground pad so nothing floats on slopes
  const walk = walkKit(), q = (building.h || 12.14) / 12.14;
  const Y_PLINTH = 1.58;  // red-brick water-table top (sills sit directly on its stone coping!)
  const Y_SILL1 = 1.72;   // top of stone water-table coping / bottom of 1st-floor windows
  const Y_BELT = 5.45;    // horizontal string course between 1st & 2nd stories
  const Y_EAVE = 10.10;   // main eaves wall top (LiDAR: eave ~9.8-10.2 m)
  const Y_CREST = 12.45;  // terracotta roof skirt crest (LiDAR: 12.35-12.55 m)
  const Y_DECK = 12.18;   // flat central roof membrane well inside L-wings (LiDAR: 12.15-12.35 m)

  const U_WEST = -30.35;
  const U_IN = -7.25;
  const U_EAST = 37.33;
  const V_NORTH_W = -27.80;
  const V_IN = -6.87;
  const V_SOUTH = 16.12;
  const VP_MAIN = 3.90;   // exact center of Grand S 4th St Entrance Portal

  function buildWingShell(u0, u1, v0, v1, eaveH, { skipWestBeltSouth = false, plain = false } = {}) {
    const pPad = 0.06;
    if (plain) { box(u0, u1, Y_FOOT, eaveH, v0, v1, C.stucco); box(u0 - 0.12, u1 + 0.12, eaveH - 0.28, eaveH, v0 - 0.12, v1 + 0.12, C.trim); return; }
    box(u0 - pPad, u1 + pPad, Y_FOOT, Y_PLINTH, v0 - pPad, v1 + pPad, C.brick);
    box(u0 - pPad - 0.03, u1 + pPad + 0.03, Y_PLINTH, Y_SILL1, v0 - pPad - 0.03, v1 + pPad + 0.03, C.stone);
    box(u0, u1, Y_SILL1, eaveH, v0, v1, C.stucco);
    const bPad = 0.07;
    if (skipWestBeltSouth) {
      // Main South/East wing: split west-face belt cleanly around the south blank wall ornamental niche
      box(u0 + 0.1, u1 + bPad, Y_BELT - 0.09, Y_BELT + 0.09, v0 - bPad, v1 + bPad, C.stuccoRecess);
      box(u0 + 0.1, u1 + bPad + 0.03, Y_BELT + 0.09, Y_BELT + 0.16, v0 - bPad - 0.03, v1 + bPad + 0.03, C.trim);
      // West-face belt north of portal & on south wall stopping cleanly at the niche corbel (v = 12.15 +/- 0.65)
      box(u0 - bPad, u0 + 0.12, Y_BELT - 0.09, Y_BELT + 0.09, v0 - bPad, VP_MAIN - 4.0, C.stuccoRecess);
      box(u0 - bPad - 0.03, u0 + 0.12, Y_BELT + 0.09, Y_BELT + 0.16, v0 - bPad - 0.03, VP_MAIN - 4.0, C.trim);
      box(u0 - bPad, u0 + 0.12, Y_BELT - 0.09, Y_BELT + 0.09, VP_MAIN + 4.0, 11.52, C.stuccoRecess);
      box(u0 - bPad - 0.03, u0 + 0.12, Y_BELT + 0.09, Y_BELT + 0.16, VP_MAIN + 4.0, 11.52, C.trim);
      box(u0 - bPad, u0 + 0.12, Y_BELT - 0.09, Y_BELT + 0.09, 12.78, v1 + bPad, C.stuccoRecess);
      box(u0 - bPad - 0.03, u0 + 0.12, Y_BELT + 0.09, Y_BELT + 0.16, 12.78, v1 + bPad + 0.03, C.trim);
    } else {
      box(u0 - bPad, u1 + bPad, Y_BELT - 0.09, Y_BELT + 0.09, v0 - bPad, v1 + bPad, C.stuccoRecess);
      box(u0 - bPad - 0.03, u1 + bPad + 0.03, Y_BELT + 0.09, Y_BELT + 0.16, v0 - bPad - 0.03, v1 + bPad + 0.03, C.trim);
    }
    const cPad = 0.12;
    box(u0 - cPad, u1 + cPad, eaveH - 0.28, eaveH, v0 - cPad, v1 + cPad, C.trim);
  }

  // (A) Main South/East Wing
  buildWingShell(U_WEST, U_EAST, V_IN, V_SOUTH, Y_EAVE, { skipWestBeltSouth: true });
  // (B) West Wing northward extension
  buildWingShell(U_WEST, U_IN, V_NORTH_W, V_IN, Y_EAVE);
  // (C) North Step-Back Wing (meets Science Building at v = -38.35, same eave height per LiDAR)
  const U_NW0 = -21.30, U_NW1 = -7.40, V_NORTH_TIP = -38.35, Y_EAVE_N = Y_EAVE;
  buildWingShell(U_NW0, U_NW1, V_NORTH_TIP, V_NORTH_W, Y_EAVE_N);
  // (D) South Projecting Auditorium Pavilion (v4..v11 stepped corner piers)
  const U_SP0 = -1.96, U_SP1 = 14.02, V_SP1 = 20.22, V_SP2 = 21.22, U_SP_C = (U_SP0 + U_SP1) / 2;
  buildWingShell(U_SP0, U_SP1, V_SOUTH, V_SP1, Y_EAVE);
  buildWingShell(-0.93, 13.04, V_SP1, V_SP2, Y_EAVE, { plain: true });

  // =========================================================================
  // 2. TERRACOTTA SKIRT ROOF + FLAT CENTRAL WELL (LiDAR + overhead map verified!)
  //    LiDAR shows ~6.75 m pitched terracotta tile skirts (9.85 -> 12.45 m)
  //    wrapping a flat central roof membrane deck at 12.18 m across the L-wings.
  // =========================================================================
  const OV = 0.65;
  const rU0 = U_WEST - OV;     // -31.00
  const rU1 = U_EAST + OV;     // +37.98
  const rV1 = V_SOUTH + OV;    // +16.77
  const rV0e = V_IN - OV;      // -7.52
  const rUin = U_IN + OV;      // -6.60
  const rV0w = V_NORTH_W - OV; // -28.45
  const ye = Y_EAVE - 0.20;    // 9.90 m overhang eave plane (LiDAR outer eave ~9.6-10.1 m)
  const SKIRT = 6.75;          // horizontal depth of terracotta tile skirt (matches LiDAR cross-sections!)

  // Underside wood soffits — west soffit cleanly split around the Frontispiece (v in [VP_MAIN-3.6, VP_MAIN+3.6])
  box(U_WEST, rU1, ye - 0.16, ye, rV0e, rV1, C.soffit);
  box(U_WEST, rUin, ye - 0.16, ye, rV0w, rV0e, C.soffit);
  box(rU0, U_WEST + 0.04, ye - 0.16, ye, rV0w, VP_MAIN - 3.55, C.soffit);
  box(rU0, U_WEST + 0.04, ye - 0.16, ye, VP_MAIN + 3.55, rV1, C.soffit);

  // Perimeter terracotta eave drip edge — cleanly split around West Frontispiece
  box(rU0 - 0.04, rU1 + 0.04, ye - 0.05, ye + 0.09, rV1 - 0.08, rV1 + 0.04, C.roofRidge);
  box(rU1 - 0.08, rU1 + 0.04, ye - 0.05, ye + 0.09, rV0e - 0.04, rV1 + 0.04, C.roofRidge);
  box(rUin - 0.04, rU1 + 0.04, ye - 0.05, ye + 0.09, rV0e - 0.04, rV0e + 0.08, C.roofRidge);
  box(rUin - 0.08, rUin + 0.04, ye - 0.05, ye + 0.09, rV0w - 0.04, rV0e + 0.04, C.roofRidge);
  box(rU0 - 0.04, rUin + 0.04, ye - 0.05, ye + 0.09, rV0w - 0.04, rV0w + 0.08, C.roofRidge);
  box(rU0 - 0.04, rU0 + 0.08, ye - 0.05, ye + 0.09, rV0w - 0.04, VP_MAIN - 3.55, C.roofRidge);
  box(rU0 - 0.04, rU0 + 0.08, ye - 0.05, ye + 0.09, VP_MAIN + 3.55, rV1 + 0.04, C.roofRidge);

  // Exposed Spanish Revival wood eave brackets along main facades
  for (let v = rV0w + 1.5; v <= rV1 - 1.5; v += 3.2) {
    if (Math.abs(v - VP_MAIN) < 4.1) continue;
    box(rU0 + 0.08, U_WEST + 0.02, ye - 0.32, ye - 0.15, v - 0.07, v + 0.07, C.soffit);
  }
  for (let u = rU0 + 2.0; u <= rU1 - 2.0; u += 3.6) {
    if (u > U_SP0 - 0.9 && u < U_SP1 + 0.9) continue;
    box(u - 0.07, u + 0.07, ye - 0.32, ye - 0.15, V_SOUTH - 0.02, rV1 - 0.08, C.soffit);
  }
  for (let u = rUin + 1.5; u <= rU1 - 1.5; u += 3.6) {
    if (Math.abs(u - 25.9) < 3.6) continue;
    box(u - 0.07, u + 0.07, ye - 0.32, ye - 0.15, rV0e + 0.08, V_IN + 0.02, C.soffit);
  }

  // 6 exact mitered trapezoidal tile skirts around the L-shaped roof + inner flat roof well
  const O = [
    [rU0, ye, rV1],   // 0: SW
    [rU1, ye, rV1],   // 1: SE
    [rU1, ye, rV0e],  // 2: NE (east wing)
    [rUin, ye, rV0e], // 3: Inner L valley
    [rUin, ye, rV0w], // 4: NE (west wing)
    [rU0, ye, rV0w],  // 5: NW
  ];
  const I = [
    [rU0 + SKIRT, Y_CREST, rV1 - SKIRT],   // 0: SW crest
    [rU1 - SKIRT, Y_CREST, rV1 - SKIRT],   // 1: SE crest
    [rU1 - SKIRT, Y_CREST, rV0e + SKIRT],  // 2: NE crest (east wing)
    [rUin - SKIRT, Y_CREST, rV0e + SKIRT], // 3: Inner L crest corner
    [rUin - SKIRT, Y_CREST, rV0w + SKIRT], // 4: NE crest (west wing)
    [rU0 + SKIRT, Y_CREST, rV0w + SKIRT],  // 5: NW crest
  ];
  for (let k = 0; k < 6; k++) {
    const kn = (k + 1) % 6;
    // Outer terracotta tile slope (CCW -> outward & upward normal)
    quad(O[k], O[kn], I[kn], I[k], C.roof);
    // Raised terracotta crest ridge tile along inner perimeter
    beam(I[k], I[kn], 0.34, 0.22, C.roofRidge);
    // Low inner flashing face dropping from crest to flat central roof well
    const d0 = [I[k][0], Y_DECK, I[k][2]], d1 = [I[kn][0], Y_DECK, I[kn][2]];
    quad(I[k], I[kn], d1, d0, C.roofRidge);
  }
  // Raised terracotta hip cap tiles on the 5 outer convex hips (index 3 is concave valley)
  for (const k of [0, 1, 2, 4, 5]) beam(O[k], I[k], 0.26, 0.20, C.roofRidge);

  // Flat central L-shaped roof membrane deck (two clean non-overlapping upward quads at Y_DECK)
  quad([I[0][0], Y_DECK, I[0][2]], [I[1][0], Y_DECK, I[1][2]], [I[2][0], Y_DECK, I[2][2]], [I[0][0], Y_DECK, I[3][2]], C.roofWell);
  quad([I[5][0], Y_DECK, I[3][2]], [I[3][0], Y_DECK, I[3][2]], [I[4][0], Y_DECK, I[4][2]], [I[5][0], Y_DECK, I[5][2]], C.roofWell);

  // North Step-Back Wing continuous gabled terracotta roof running N-S into Science Building (LiDAR: ridge ~12.5 m)
  {
    const nu0 = U_NW0 - 0.60, nu1 = U_NW1 + 0.60, nv0 = V_NORTH_TIP, nv1 = I[4][2] + 0.4;
    const nye = ye, nyr = Y_CREST + 0.05;
    const nuMid = (nu0 + nu1) / 2;
    box(nu0, nu1, nye - 0.16, nye, nv0, V_NORTH_W + 0.1, C.soffit);
    const fl = [nu0, nye, nv0], fr = [nu1, nye, nv0], bl = [nu0, nye, nv1], br = [nu1, nye, nv1];
    const r0 = [nuMid, nyr, nv0], r1 = [nuMid, nyr, nv1];
    // East slope (+u) & West slope (-u)
    quad(br, fr, r0, r1, C.roof);
    quad(fl, bl, r1, r0, C.roof);
    // Closed north gable end wall facing -v (abuts Science Building cleanly)
    tri([U_NW1, nye - 0.12, nv0], [U_NW0, nye - 0.12, nv0], [nuMid, nyr - 0.12, nv0], C.stucco);
    beam(r0, r1, 0.30, 0.22, C.roofRidge);
    beam(fl, r0, 0.24, 0.18, C.roofRidge);
    beam(fr, r0, 0.24, 0.18, C.roofRidge);
  }

  // South Projecting Auditorium Pavilion gabled terracotta roof (CLOSED soffit/gable — zero sky gap!)
  {
    const su0 = U_SP0 - 0.65, su1 = U_SP1 + 0.65, sv0 = I[0][2] - 0.2, sv1 = V_SP2 + 0.62;
    const sye = ye, syr = Y_CREST;
    const thk = 0.22; // solid roof slab thickness so underside & edges are completely closed!
    box(su0, su1, sye - 0.16, sye, V_SOUTH, V_SP1 + 0.55, C.soffit);
    box(-0.93 - 0.60, 13.04 + 0.60, sye - 0.16, sye, V_SP1, sv1, C.soffit);

    const fl = [su0, sye, sv1], fr = [su1, sye, sv1], bl = [su0, sye, sv0], br = [su1, sye, sv0];
    const rf = [U_SP_C, syr, sv1], rb = [U_SP_C, syr, sv0];
    // Upper terracotta roof slopes
    quad(fr, br, rb, rf, C.roof);
    quad(bl, fl, rf, rb, C.roof);
    // Underside dark-wood sloped gable soffit (facing down so looking up at the overhanging eaves is solid!)
    const flD = [su0, sye - thk, sv1], frD = [su1, sye - thk, sv1], blD = [su0, sye - thk, sv0], brD = [su1, sye - thk, sv0];
    const rfD = [U_SP_C, syr - thk, sv1], rbD = [U_SP_C, syr - thk, sv0];
    quad(rfD, rbD, brD, frD, C.soffit);
    quad(rbD, rfD, flD, blD, C.soffit);
    // Closed south gable end wall at V_SP2 spanning full width under the roof + side gable returns at V_SP1
    const gv = V_SP2;
    const yAtStepL = sye + (syr - sye) * ((-0.93 - su0) / (U_SP_C - su0));
    const yAtStepR = sye + (syr - sye) * ((su1 - 13.04) / (su1 - U_SP_C));
    // Full trapezoidal + triangular stucco gable extending cleanly into roof slab so ZERO gap exists anywhere!
    quad([-0.93, sye - 0.18, gv], [13.04, sye - 0.18, gv], [13.04, yAtStepR + 0.02, gv], [-0.93, yAtStepL + 0.02, gv], C.stucco);
    tri([-0.93, yAtStepL + 0.02, gv], [13.04, yAtStepR + 0.02, gv], [U_SP_C, syr, gv], C.stucco);
    // Close the two 1m stepped corner shoulder tops between V_SP1 and V_SP2
    tri([U_SP0, sye - 0.18, V_SP1], [-0.93, sye - 0.18, V_SP1], [-0.93, yAtStepL + 0.02, V_SP1], C.stucco);
    tri([13.04, sye - 0.18, V_SP1], [U_SP1, sye - 0.18, V_SP1], [13.04, yAtStepR + 0.02, V_SP1], C.stucco);
    // Solid front bargeboard fascia quads sealing the gable roof slab thickness at v = sv1
    quad(flD, rfD, rf, fl, C.soffit);
    quad(rfD, frD, fr, rf, C.soffit);
    // Terracotta ridge & rake trim beams (flush with gable slab)
    beam(rf, rb, 0.30, 0.22, C.roofRidge);
    beam([su0, sye + 0.02, sv1], [U_SP_C, syr + 0.02, sv1], 0.26, 0.22, C.roofRidge);
    beam([su1, sye + 0.02, sv1], [U_SP_C, syr + 0.02, sv1], 0.26, 0.22, C.roofRidge);
    // Subtle carved stone gable vent medallion (warm stone, matching overhead illustration)
    box(U_SP_C - 0.42, U_SP_C + 0.42, sye + 0.05, sye + 1.45, gv, gv + 0.07, C.stoneDark);
    for (const d of [-0.28, 0, 0.28]) box(U_SP_C + d - 0.06, U_SP_C + d + 0.06, sye + 0.15, sye + 1.35, gv, gv + 0.11, C.stone);
    for (const y of [0.3, 0.72, 1.14]) box(U_SP_C - 0.36, U_SP_C + 0.36, sye + y, sye + y + 0.09, gv, gv + 0.12, C.stone);
  }

  // =========================================================================
  // 3. CLASSROOM WINDOW BAYS (Sills sit directly on stone water-table coping!)
  // =========================================================================
  function addWindow(dir, coord, pos, yBot, yTop, w, { arched = false, sill = true } = {}) {
    const h = yTop - yBot;
    const sgn = (dir === 'E' || dir === 'S') ? 1 : -1;
    const isU = (dir === 'W' || dir === 'E');
    const placeBox = (along0, along1, yb, yt, d0, d1, col) => {
      const p0 = coord + sgn * d0, p1 = coord + sgn * d1;
      if (isU) box(p0, p1, yb, yt, along0, along1, col);
      else box(along0, along1, yb, yt, p0, p1, col);
    };
    if (sill) {
      placeBox(pos - w / 2 - 0.12, pos + w / 2 + 0.12, yBot - 0.12, yBot + 0.02, 0.0, 0.16, C.stone);
    }
    const rectTop = arched ? yTop - w * 0.34 : yTop;
    placeBox(pos - w / 2 - 0.05, pos + w / 2 + 0.05, yBot + 0.02, rectTop + 0.05, 0.0, 0.09, C.mullion);
    const gD = coord + sgn * 0.102;
    const mD = coord + sgn * 0.114;
    const fw = 0.075, mw = 0.05;
    wallQuad(dir, gD, pos - w / 2 + fw, pos + w / 2 - fw, yBot + 0.02 + fw, rectTop - fw, C.glass);
    if (arched) {
      // Semicircular arched glass & sage-green surround at top
      const r = w / 2;
      const seg = 10;
      for (let i = 0; i < seg; i++) {
        const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
        const p0 = pos + Math.cos(a0) * (r - fw), p1 = pos + Math.cos(a1) * (r - fw);
        const y0a = rectTop + Math.sin(a0) * (r - fw), y1a = rectTop + Math.sin(a1) * (r - fw);
        const q0 = pos + Math.cos(a0) * (r + 0.05), q1 = pos + Math.cos(a1) * (r + 0.05);
        const y0o = rectTop + Math.sin(a0) * (r + 0.05), y1o = rectTop + Math.sin(a1) * (r + 0.05);
        const mk = (d, along, yy) => (isU ? [d, yy, along] : [along, yy, d]);
        if (dir === 'S' || dir === 'W') {
          tri(mk(gD, pos, rectTop), mk(gD, p1, y1a), mk(gD, p0, y0a), C.glass);
          quad(mk(mD, p0, y0a), mk(mD, p1, y1a), mk(mD, q1, y1o), mk(mD, q0, y0o), C.mullion);
        } else {
          tri(mk(gD, pos, rectTop), mk(gD, p0, y0a), mk(gD, p1, y1a), C.glass);
          quad(mk(mD, p1, y1a), mk(mD, p0, y0a), mk(mD, q0, y0o), mk(mD, q1, y1o), C.mullion);
        }
      }
    }
    // Vertical mullions dividing into 3 tall steel-sash panes
    wallQuad(dir, mD, pos - w / 6 - mw / 2, pos - w / 6 + mw / 2, yBot + 0.02, rectTop, C.mullion);
    wallQuad(dir, mD, pos + w / 6 - mw / 2, pos + w / 6 + mw / 2, yBot + 0.02, rectTop, C.mullion);
    // Horizontal transom & muntin bars
    const ty1 = yBot + h * 0.66, ty2 = yBot + h * 0.34;
    wallQuad(dir, mD, pos - w / 2, pos + w / 2, ty1 - mw / 2, ty1 + mw / 2, C.mullion);
    wallQuad(dir, mD, pos - w / 2, pos + w / 2, ty2 - 0.022, ty2 + 0.022, C.mullion);
  }

  function addWindowRow(dir, coord, p0, p1, count, w = 2.30, eaveH = Y_EAVE) {
    const span = p1 - p0;
    for (let i = 0; i < count; i++) {
      const p = p0 + (i + 0.5) * span / count;
      // 1st-floor window rests directly on the stone water-table coping (verified in ground-signed-entry.jpg)
      addWindow(dir, coord, p, Y_SILL1, 4.68, w, { sill: false });
      addWindow(dir, coord, p, 6.18, Math.min(8.98, eaveH - 1.05), w);
    }
  }

  // (1) West Facade along S 4th St (north of Grand Portal — 7 tall classroom bays per ground-signed-entry.jpg)
  addWindowRow('W', U_WEST, -26.8, -1.2, 7, 2.20);
  // (2) North Step-Back Wing facades
  addWindowRow('W', U_NW0, -37.2, -28.8, 2, 2.20, Y_EAVE_N);
  addWindowRow('E', U_NW1, -37.2, -28.8, 2, 2.20, Y_EAVE_N);
  addWindowRow('N', V_NORTH_W, -29.2, -22.2, 2, 2.05);
  // (3) Inner L Courtyard facing Tower Lawn
  addWindowRow('E', U_IN, -26.6, -8.4, 5, 2.30);
  addWindowRow('N', V_IN, -5.6, 22.0, 7, 2.35);
  addWindowRow('N', V_IN, 29.6, 36.2, 2, 2.10);
  // (4) East Facade facing Spartan Memorial
  addWindowRow('E', U_EAST, -5.4, 2.0, 2, 2.25);
  addWindowRow('E', U_EAST, 7.2, 14.8, 2, 2.25);
  addWindow('E', U_EAST, 4.6, 2.4, 8.6, 2.40);
  // (5) South Facade flanking the South Pavilion
  addWindowRow('S', V_SOUTH, -28.5, -11.83, 4, 2.35);
  addWindowRow('S', V_SOUTH, -7.67, -3.5, 1, 2.35);
  { // the bay between them: a pair of small arched windows, and two blind brick arches below
    const uc = -9.75, VS = V_SOUTH;
    for (const d of [-0.6, 0.6]) {
      addWindow('S', VS, uc + d, 6.3, 8.9, 0.85, { arched: true });
      for (let k = 0; k < 8; k++) { const f = a => [uc + d + Math.cos(a) * 0.5, 3.75 + Math.sin(a) * 0.55, VS + 0.04], [p, r] = [f(Math.PI * k / 8), f(Math.PI * (k + 1) / 8)]; beam(p, r, 0.09, 0.24, k % 2 ? C.brick : C.brickDark); }
    }
    for (const d of [-1.1, 0, 1.1]) box(uc + d - 0.12, uc + d + 0.12, 3, 3.78, VS, VS + 0.08, C.brick);
  }
  { // west of the pavilion: a sloped red metal roof over the basement windows behind a low wall with a rail
    const u0 = -12.6, u1 = -2.6, v0 = V_SOUTH + 0.05, v1 = V_SOUTH + 1.95, y0r = 1.5, y1r = 0.42;
    quad([u0, y1r, v1], [u1, y1r, v1], [u1, y0r, v0], [u0, y0r, v0], C.metalRoof);
    for (const [a, sgn] of [[u0, 0], [u1, 1]]) { const p = [a, y0r, v0], r = [a, y1r, v1], f = [a, Y_FOOT, v0]; sgn ? tri(p, r, f, C.metalRoof) : tri(r, p, f, C.metalRoof); }
    for (let u = u0 + 0.5; u < u1; u += 0.5) beam([u, y0r + 0.02, v0], [u, y1r + 0.02, v1], 0.05, 0.05, C.metalRoof);
    box(u0, u1, Y_FOOT, 0.4, v1, v1 + 0.24, C.concrete);
    for (let i = 0; i <= 5; i++) { const u = u0 + 0.1 + (u1 - u0 - 0.2) * i / 5; box(u - 0.025, u + 0.025, 0.4, 1.25, v1 + 0.1, v1 + 0.15, C.iron); }
    for (const y of [0.85, 1.22]) box(u0 + 0.1, u1 - 0.1, y, y + 0.05, v1 + 0.1, v1 + 0.15, C.iron);
    walk.wall(u0, u1, v0, v1 + 0.24, Y_FOOT, 1.6);
  }
  for (const [text, y] of [['SAN JOSE STATE', 9.1], ['UNIVERSITY', 8.4]]) addBlockText(text, { sCenter: 13.3, yCenter: y, letterH: 0.5, maxW: 4.3, emitRect: (a, b, y0, y1) => box(U_WEST - 0.05, U_WEST, y0, y1, a, b, C.letters) });
  addWindowRow('S', V_SOUTH, 15.6, 35.8, 5, 2.35);

  // =========================================================================
  // 4. SIGNATURE GRAND WEST FRONTISPIECE PORTAL (S 4th St, u = -30.35, v = +3.9)
  //    Matched directly to ground-arch.jpg, ground-from-street.jpg, ground-signed-entry.jpg!
  // =========================================================================
  {
    const VP = VP_MAIN;
    const UF = U_WEST;     // -30.35 (main west wall face)
    const PROJ = 0.86;     // clears the 0.65 m west eave overhang & provides a true 0.80 m deep dark arched vestibule!
    const UP = UF - PROJ;  // -31.21 (outer frontispiece face)
    const ARCH_R = 1.66;
    const ARCH_Y = 3.00;

    // (4a) Lower red-brick water-table plinth flanking the arched portal
    box(UP - 0.06, UF + 0.05, Y_FOOT, Y_PLINTH, VP - 4.24, VP - ARCH_R - 0.04, C.brick);
    box(UP - 0.06, UF + 0.05, Y_FOOT, Y_PLINTH, VP + ARCH_R + 0.04, VP + 4.24, C.brick);
    box(UP - 0.09, UF + 0.05, Y_PLINTH, Y_SILL1, VP - 4.28, VP - ARCH_R, C.stone);
    box(UP - 0.09, UF + 0.05, Y_PLINTH, Y_SILL1, VP + ARCH_R, VP + 4.28, C.stone);

    // Lower frontispiece stucco wall with crisp semicircular arch cutout (y = 1.05..5.10)
    archedPanelX(UP, PROJ + 0.04, VP, 8.40, 1.05, 5.10, ARCH_R, ARCH_Y, C.stucco);

    // Tapered upper frontispiece (angled battered shoulders + Spanish Revival gable below main roof crest)
    {
      const sh = new THREE.Shape();
      sh.moveTo(-4.20, 5.10);
      sh.lineTo(4.20, 5.10);
      sh.lineTo(3.48, 6.85);
      sh.lineTo(3.48, 10.65);
      sh.lineTo(0.0, 11.75); // LiDAR crest ~11.2-11.7 m, clearly below 12.45 m main roof crest!
      sh.lineTo(-3.48, 10.65);
      sh.lineTo(-3.48, 6.85);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: PROJ + 1.4, bevelEnabled: false });
      g.rotateY(Math.PI / 2);
      g.translate(UP, 0, VP);
      addGeo(g, C.stucco);

      // Subtle recessed vertical plaster side-frame on battered north/south cheeks (ground-arch.jpg top-left)
      box(UP + 0.24, UF - 0.12, 7.05, 9.35, VP - 3.51, VP - 3.47, C.stuccoRecess);
      box(UP + 0.24, UF - 0.12, 7.05, 9.35, VP + 3.47, VP + 3.51, C.stuccoRecess);

      // Terracotta pitched gable roof hood projecting over crest (closed underside soffit & front bargeboards!)
      const hProj = UP - 0.22, hBack = UF + 3.8;
      const hoodL = [hProj, 10.60, VP - 3.68], hoodR = [hProj, 10.60, VP + 3.68], hoodP = [hProj, 11.82, VP];
      const backL = [hBack, 10.60, VP - 3.68], backR = [hBack, 10.60, VP + 3.68], backP = [hBack, 11.82, VP];
      quad(backL, hoodL, hoodP, backP, C.roof);
      quad(hoodR, backR, backP, hoodP, C.roof);
      const th = 0.18;
      const hLD = [hProj, 10.60 - th, VP - 3.68], hRD = [hProj, 10.60 - th, VP + 3.68], hPD = [hProj, 11.82 - th, VP];
      quad(hLD, [hBack, 10.60 - th, VP - 3.68], [hBack, 11.82 - th, VP], hPD, C.soffit);
      quad([hBack, 10.60 - th, VP + 3.68], hRD, hPD, [hBack, 11.82 - th, VP], C.soffit);
      quad(hLD, hPD, hoodP, hoodL, C.soffit);
      quad(hPD, hRD, hoodR, hoodP, C.soffit);
      beam(hoodL, hoodP, 0.28, 0.22, C.roofRidge);
      beam(hoodR, hoodP, 0.28, 0.22, C.roofRidge);
      beam(hoodP, backP, 0.28, 0.20, C.roofRidge);
    }

    // (4b) Deep recessed arched portal vestibule (proud of main west wall UF so stucco NEVER blocks it!)
    const uBack = UF - 0.03; // -30.38: 3 cm cleanly in front of main west wall UF = -30.35!
    const rBarrel = ARCH_R - 0.025; // 2.5 cm inset inside ExtrudeGeometry cutout -> ZERO coplanar z-fighting!
    // Dark recessed arched back wall inside vestibule
    box(uBack - 0.04, UF + 0.02, 1.00, ARCH_Y + ARCH_R + 0.04, VP - rBarrel - 0.04, VP + rBarrel + 0.04, C.vestibule);
    // Inner vestibule side jambs (dark glazed wainscot below + muted polychrome tile above + impost band)
    for (const sgn of [-1, 1]) {
      const vIn = VP + sgn * rBarrel;
      const vOut = VP + sgn * (ARCH_R + 0.03);
      box(UP + 0.01, uBack, 1.00, 1.95, vIn, vOut, C.wainscot);
      box(UP + 0.01, uBack, 1.95, ARCH_Y + 0.02, vIn, vOut, C.barrelTile);
      // Thin stone impost molding at springline inside jambs (seen in ground-arch.jpg)
      box(UP + 0.01, uBack - 0.03, ARCH_Y - 0.07, ARCH_Y + 0.02, vIn - sgn * 0.04, vIn + sgn * 0.02, C.stoneDark);
    }
    // Deep recessed dark bronze double entry doors & transom at u = uBack - 0.08
    const uDoor = uBack - 0.08;
    box(uDoor - 0.05, uBack, 1.04, 4.18, VP - 1.50, VP + 1.50, C.iron);
    wallQuad('W', uDoor - 0.06, VP - 1.30, VP - 0.07, 1.26, 3.14, C.doorGlass);
    wallQuad('W', uDoor - 0.06, VP + 0.07, VP + 1.30, 1.26, 3.14, C.doorGlass);
    wallQuad('W', uDoor - 0.06, VP - 1.30, VP + 1.30, 3.28, 3.98, C.doorGlass);

    // (4c) Fine polychrome Spanish mosaic tile archivolt surround & smooth dark mosaic inner barrel (ground-arch.jpg!)
    {
      const seg = 20, rIn = ARCH_R, rOut = ARCH_R + 0.15; // narrow refined 15 cm mosaic border
      const tileCols = [C.tileTeal, C.tileCream, C.tileGold, C.brick, C.tileCream];
      for (const sgn of [-1, 1]) {
        box(UP - 0.025, UP + 0.03, 1.05, ARCH_Y, VP + sgn * rBarrel, VP + sgn * rOut, C.tileTeal);
        box(UP - 0.032, UP - 0.005, 1.15, ARCH_Y - 0.05, VP + sgn * (rIn + 0.045), VP + sgn * (rIn + 0.105), C.tileGold);
      }
      for (let i = 0; i < seg; i++) {
        const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
        const v0i = VP + Math.cos(a0) * rIn, y0i = ARCH_Y + Math.sin(a0) * rIn;
        const v1i = VP + Math.cos(a1) * rIn, y1i = ARCH_Y + Math.sin(a1) * rIn;
        const v0o = VP + Math.cos(a0) * rOut, y0o = ARCH_Y + Math.sin(a0) * rOut;
        const v1o = VP + Math.cos(a1) * rOut, y1o = ARCH_Y + Math.sin(a1) * rOut;
        // Fine outward-facing mosaic voussoirs (-u)
        quad([UP - 0.028, y0i, v0i], [UP - 0.028, y1i, v1i], [UP - 0.028, y1o, v1o], [UP - 0.028, y0o, v0o], tileCols[i % tileCols.length]);
        // Inset dark polychrome tiled inner arch barrel soffit (radius rBarrel -> zero z-fighting with stucco!)
        const v0b = VP + Math.cos(a0) * rBarrel, y0b = ARCH_Y + Math.sin(a0) * rBarrel;
        const v1b = VP + Math.cos(a1) * rBarrel, y1b = ARCH_Y + Math.sin(a1) * rBarrel;
        quad([UP, y0b, v0b], [uBack, y0b, v0b], [uBack, y1b, v1b], [UP, y1b, v1b], C.barrelTile);
      }
    }

    // (4d) Twin wrought-iron carriage lanterns with VISIBLE warm glass panes & scroll wall brackets (ground-arch.jpg!)
    for (const sgn of [-1, 1]) {
      const vl = VP + sgn * 2.52;
      // Wall mounting plate & scrolled bracket arm
      box(UP - 0.06, UP + 0.02, 2.94, 3.22, vl - 0.08, vl + 0.08, C.iron);
      box(UP - 0.40, UP - 0.02, 3.04, 3.12, vl - 0.04, vl + 0.04, C.iron);
      box(UP - 0.42, UP - 0.34, 3.08, 3.26, vl - 0.04, vl + 0.04, C.iron);
      // Tapered glowing lantern glass core (clearly visible!)
      const glassCage = new THREE.CylinderGeometry(0.145, 0.10, 0.42, 4).rotateY(Math.PI / 4);
      addGeo(glassCage.translate(UP - 0.38, 3.48, vl), C.lanternGlass);
      // Slender black wrought-iron top/bottom collar rings & corner ribs around glass
      box(UP - 0.51, UP - 0.25, 3.24, 3.30, vl - 0.13, vl + 0.13, C.iron);
      box(UP - 0.54, UP - 0.22, 3.67, 3.74, vl - 0.16, vl + 0.16, C.iron);
      for (const du of [-0.11, 0.11]) for (const dv of [-0.11, 0.11]) {
        box(UP - 0.38 + du - 0.015, UP - 0.38 + du + 0.015, 3.28, 3.70, vl + dv - 0.015, vl + dv + 0.015, C.iron);
      }
      // Pointed wrought-iron roof cap & finial
      addGeo(new THREE.ConeGeometry(0.24, 0.22, 4).rotateY(Math.PI / 4).translate(UP - 0.38, 3.84, vl), C.iron);
      box(UP - 0.40, UP - 0.36, 3.92, 4.04, vl - 0.02, vl + 0.02, C.iron);
    }

    // (4e) Carved stone "NATURAL SCIENCES" lintel frieze, scrolled corbels & pierced stonework Juliet balcony (ground-arch.jpg!)
    box(UP - 0.14, UP + 0.04, 4.84, 5.44, VP - 1.56, VP + 1.56, C.stone);       // outer frieze frame
    box(UP - 0.16, UP - 0.11, 4.94, 5.34, VP - 1.44, VP + 1.44, C.stoneDark);   // recessed incised lettering field
    box(UP - 0.18, UP + 0.04, 4.80, 4.90, VP - 1.62, VP + 1.62, C.trim);        // bottom molded frieze ledge
    // Twin sculpted stepped/scrolled stone corbels flanking the frieze
    for (const sgn of [-1, 1]) {
      const vc = VP + sgn * 1.52;
      box(UP - 0.78, UP + 0.05, 5.26, 5.50, vc - 0.28, vc + 0.28, C.stone);
      box(UP - 0.62, UP + 0.05, 5.00, 5.26, vc - 0.25, vc + 0.25, C.stone);
      box(UP - 0.42, UP + 0.05, 4.76, 5.00, vc - 0.22, vc + 0.22, C.stoneDark);
    }
    // Juliet balcony floor slab, side relief panels & pierced diamond-lattice stone parapet
    const bU0 = UP - 0.82, bU1 = UP + 0.04;
    const bHW = 1.84;
    box(bU0 - 0.06, bU1, 5.48, 5.66, VP - bHW - 0.06, VP + bHW + 0.06, C.stone); // molded bottom slab
    box(bU0 - 0.04, bU1, 5.66, 5.74, VP - bHW - 0.04, VP + bHW + 0.04, C.trim);
    // Solid carved side return panels with recessed relief medallions
    for (const sgn of [-1, 1]) {
      const v0s = VP + sgn * (bHW - 0.16), v1s = VP + sgn * bHW;
      box(bU0, bU1, 5.74, 6.50, v0s, v1s, C.stone);
      box(bU0 + 0.14, bU1 - 0.14, 5.88, 6.38, VP + sgn * (bHW - 0.02), VP + sgn * (bHW + 0.03), C.stoneDark);
    }
    // Pierced front parapet: recessed dark interior shadow plane + top/bottom stone rails + diamond/lattice stonework!
    box(bU0 + 0.06, bU0 + 0.16, 5.74, 6.50, VP - bHW + 0.14, VP + bHW - 0.14, C.stoneShadow);
    box(bU0, bU0 + 0.16, 5.74, 5.86, VP - bHW, VP + bHW, C.stone); // bottom rail
    box(bU0, bU0 + 0.16, 6.38, 6.50, VP - bHW, VP + bHW, C.stone); // top rail
    box(bU0 - 0.06, bU1, 6.50, 6.62, VP - bHW - 0.06, VP + bHW + 0.06, C.trim); // top coping lip
    // Vertical stone corner/bay piers + diagonal Moorish diamond openwork lattice across the front parapet
    for (let i = -3; i <= 3; i++) {
      const vp = VP + i * 0.52;
      box(bU0 - 0.01, bU0 + 0.08, 5.84, 6.40, vp - 0.06, vp + 0.06, C.stone);
    }
    for (let i = -3; i < 3; i++) {
      const va = VP + i * 0.52, vb = VP + (i + 1) * 0.52;
      beam([bU0 + 0.02, 5.86, va], [bU0 + 0.02, 6.38, vb], 0.075, 0.075, C.stone);
      beam([bU0 + 0.02, 6.38, va], [bU0 + 0.02, 5.86, vb], 0.075, 0.075, C.stone);
    }

    // (4f) 2nd-Story Paired Arched Windows in a Red-Brick Arch + Subtle Curved Tile Accent (ground-arch.jpg!)
    {
      const seg = 16, cyA = 8.48, rIn = 1.34, rOut = 1.60, rTile = 1.86;
      // Subtle curved polychrome tile accent band hugging the red-brick arch (replaces blocky turquoise rectangle!)
      for (let i = 0; i < seg; i++) {
        const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
        const cTile = i % 3 === 0 ? C.tileTeal : i % 3 === 1 ? C.tileCream : C.tileGold;
        quad(
          [UP - 0.03, cyA + Math.sin(a0) * rOut, VP + Math.cos(a0) * rOut],
          [UP - 0.03, cyA + Math.sin(a1) * rOut, VP + Math.cos(a1) * rOut],
          [UP - 0.03, cyA + Math.sin(a1) * rTile, VP + Math.cos(a1) * rTile],
          [UP - 0.03, cyA + Math.sin(a0) * rTile, VP + Math.cos(a0) * rTile],
          cTile
        );
      }
      // Subtle recessed warm stucco lunette inside brick arch
      box(UP - 0.06, UP + 0.02, 6.62, cyA, VP - rIn, VP + rIn, C.stucco);
      for (let i = 0; i < seg; i++) {
        const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
        tri(
          [UP - 0.06, cyA, VP],
          [UP - 0.06, cyA + Math.sin(a1) * rIn, VP + Math.cos(a1) * rIn],
          [UP - 0.06, cyA + Math.sin(a0) * rIn, VP + Math.cos(a0) * rIn],
          C.stucco
        );
      }
      // Red-brick outer round arch & jambs (directly visible behind balcony in ground-arch.jpg!)
      for (const sgn of [-1, 1]) {
        box(UP - 0.10, UP + 0.02, 6.62, cyA, VP + sgn * rIn, VP + sgn * rOut, C.brick);
      }
      for (let i = 0; i < seg; i++) {
        const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
        quad(
          [UP - 0.10, cyA + Math.sin(a0) * rIn, VP + Math.cos(a0) * rIn],
          [UP - 0.10, cyA + Math.sin(a1) * rIn, VP + Math.cos(a1) * rIn],
          [UP - 0.10, cyA + Math.sin(a1) * rOut, VP + Math.cos(a1) * rOut],
          [UP - 0.10, cyA + Math.sin(a0) * rOut, VP + Math.cos(a0) * rOut],
          C.brick
        );
      }
      // Small subtle stone/teal crest medallion below gable peak
      const crest = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 10).rotateZ(Math.PI / 2);
      addGeo(crest.translate(UP - 0.04, 10.78, VP), C.tileTeal);
      const crestRing = new THREE.CylinderGeometry(0.42, 0.42, 0.05, 10).rotateZ(Math.PI / 2);
      addGeo(crestRing.translate(UP - 0.02, 10.78, VP), C.stone);
    }
    // Paired tall narrow arched windows behind the Juliet balcony (sage-green steel frames)
    for (const sgn of [-1, 1]) {
      const vw = VP + sgn * 0.58;
      box(UP - 0.10, UP - 0.04, 6.66, 8.95, vw - 0.44, vw + 0.44, C.glass);
      const cap = new THREE.CylinderGeometry(0.44, 0.44, 0.06, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
      addGeo(cap.translate(UP - 0.07, 8.95, vw), C.glass);
      box(UP - 0.13, UP - 0.05, 6.66, 8.95, vw - 0.47, vw - 0.40, C.mullion);
      box(UP - 0.13, UP - 0.05, 6.66, 8.95, vw + 0.40, vw + 0.47, C.mullion);
      wallQuad('W', UP - 0.12, vw - 0.42, vw + 0.42, 7.62, 7.69, C.mullion);
      wallQuad('W', UP - 0.12, vw - 0.42, vw + 0.42, 8.44, 8.51, C.mullion);
      wallQuad('W', UP - 0.12, vw - 0.028, vw + 0.028, 6.66, 9.35, C.mullion);
    }
    box(UP - 0.13, UP - 0.02, 6.62, 9.10, VP - 0.09, VP + 0.09, C.stone);

    // (4g) Grand Entry Steps: upper brick flight + landing + lower concrete flight + stepped concrete cheek walls + loop handrails
    //      Directly matched to ground-signed-entry.jpg & ground-from-street.jpg!
    box(UP - 0.85, uBack, Y_FOOT, 1.05, VP - 2.18, VP + 2.18, C.brick); // top landing inside/front of arch
    // Short pale concrete cheek blocks flanking top brick steps against brick plinth (ground-arch.jpg bottom-left)
    for (const sgn of [-1, 1]) {
      box(UP - 0.92, UP + 0.02, Y_FOOT, 1.08, VP + sgn * 2.16, VP + sgn * 2.52, C.concrete);
      box(UP - 0.94, UP + 0.02, 1.08, 1.13, VP + sgn * 2.15, VP + sgn * 2.54, C.concreteTop);
    }
    // 4 brick risers descending from y = 1.05 to middle landing y = 0.45
    for (let s = 0; s < 4; s++) {
      const su = UP - 0.85 - (s + 1) * 0.34;
      const sy = 1.05 - (s + 1) * 0.15;
      box(su, UP - 0.85, Y_FOOT, sy, VP - 2.18, VP + 2.18, s % 2 ? C.brick : C.brickDark);
    }
    // Middle landing (u = UP - 2.21 .. UP - 2.95, y = 0.45)
    box(UP - 2.95, UP - 2.21, Y_FOOT, 0.45, VP - 2.24, VP + 2.24, C.concrete);
    // 7 concrete risers descending from y = 0.45 down to the entry walk (y = -0.5)
    for (let s = 0; s < 7; s++) {
      const su = UP - 2.95 - (s + 1) * 0.36;
      const sy = 0.45 - (s + 1) * 0.12;
      box(su, UP - 2.95, Y_FOOT, sy, VP - 2.24, VP + 2.24, s % 2 ? C.concrete : C.concreteTop);
    }
    // Stepped low pale-concrete retaining cheek walls along lower flight & extending along entry walk (ground-signed-entry.jpg!)
    for (const sgn of [-1, 1]) {
      const v0c = VP + sgn * 2.22, v1c = VP + sgn * 2.54;
      // Upper cheek section along lower steps (height 0.56 m)
      box(UP - 4.45, UP - 2.15, Y_FOOT, 0.54, v0c, v1c, C.concrete);
      box(UP - 4.46, UP - 2.14, 0.54, 0.59, v0c, v1c, C.concreteTop);
      // Lower stepped cheek curb extending forward along the walk (height 0.30 m)
      box(UP - 5.90, UP - 4.45, Y_FOOT, 0.27, v0c, v1c, C.concrete);
      box(UP - 5.91, UP - 4.44, 0.27, 0.31, v0c, v1c, C.concreteTop);
    }
    // Three black wrought-iron double-bar pipe handrails with bottom return loops & mid stanchions (ground-signed-entry.jpg!)
    for (const vr of [VP - 1.92, VP, VP + 1.92]) {
      const rT = 0.045;
      // Top landing return bar & stanchion
      box(UP - 0.10, UP - 0.04, 1.05, 1.94, vr - 0.025, vr + 0.025, C.iron);
      box(UP - 0.88, UP - 0.82, 1.05, 1.94, vr - 0.025, vr + 0.025, C.iron);
      beam([UP - 0.07, 1.92, vr], [UP - 0.85, 1.92, vr], rT, rT, C.iron);
      // Mid landing stanchion & bottom return stanchions
      box(UP - 2.58, UP - 2.52, 0.44, 1.38, vr - 0.025, vr + 0.025, C.iron);
      box(UP - 4.38, UP - 4.32, -0.05, 0.88, vr - 0.025, vr + 0.025, C.iron);
      box(UP - 4.74, UP - 4.68, -0.05, 0.88, vr - 0.025, vr + 0.025, C.iron);
      // Upper sloped top rail + lower parallel safety rail
      beam([UP - 0.85, 1.92, vr], [UP - 2.55, 1.36, vr], rT, rT, C.iron);
      beam([UP - 2.55, 1.36, vr], [UP - 4.35, 0.86, vr], rT, rT, C.iron);
      beam([UP - 0.85, 1.50, vr], [UP - 2.55, 0.96, vr], 0.032, 0.032, C.iron);
      beam([UP - 2.55, 0.96, vr], [UP - 4.35, 0.48, vr], 0.032, 0.032, C.iron);
      // Bottom horizontal loop return at foot of concrete steps
      beam([UP - 4.35, 0.86, vr], [UP - 4.71, 0.86, vr], rT, rT, C.iron);
      beam([UP - 4.35, 0.48, vr], [UP - 4.71, 0.48, vr], 0.032, 0.032, C.iron);
    }

    // Walking: landing in the arch, brick flight, middle landing, concrete flight; brick flanks, cheeks and handrails block.
    // Heights are scaled like the geometry at the end.
    walk.box(UP - 0.85, UF + 0.1, VP - 2.18, VP + 2.18, Y_FOOT, 1.05 * q);
    walk.ramp(UP - 2.21, UP - 0.85, VP - 2.18, VP + 2.18, 0.30 * q, 0.90 * q, 'u', { rise: 0.15 * q });
    walk.box(UP - 2.95, UP - 2.21, VP - 2.24, VP + 2.24, Y_FOOT, 0.45 * q);
    walk.ramp(UP - 5.47, UP - 2.95, VP - 2.24, VP + 2.24, -0.51 * q, 0.33 * q, 'u', { rise: 0.12 * q });
    for (const sgn of [-1, 1]) {
      walk.wall(UP - 0.06, UF + 0.05, VP + sgn * ARCH_R, VP + sgn * 4.24, Y_FOOT, 5);
      walk.wall(UP - 0.94, UP, VP + sgn * 2.16, VP + sgn * 2.54, Y_FOOT, 1.13);
      walk.wall(UP - 5.91, UP - 2.14, VP + sgn * 2.22, VP + sgn * 2.54, Y_FOOT, 0.59);
    }
    for (const vr of [VP - 1.92, VP, VP + 1.92]) walk.wall(UP - 4.74, UP - 0.04, vr - 0.03, vr + 0.03, Y_FOOT, 1.94);

    // (4h) Freestanding Low Brick Monument Sign Wall ("WASHINGTON SQUARE HALL") & brick garden wall (ground-signed-entry.jpg!)
    //      All-brick cap (NO overhanging beige slab), dark bronze plaque with subtle light lettering highlight!
    box(UP - 3.65, UP - 3.05, Y_FOOT, 0.98, VP + 2.75, VP + 6.55, C.brick);
    box(UP - 3.67, UP - 3.03, 0.98, 1.07, VP + 2.73, VP + 6.57, C.brickDark); // soldier/rowlock brick cap
    box(UP - 3.69, UP - 3.63, 0.72, 0.92, VP + 3.05, VP + 6.25, C.bronze);    // dark bronze nameplate
    box(UP - 3.70, UP - 3.68, 0.80, 0.84, VP + 3.28, VP + 6.02, C.trim);      // crisp lettering line accent
    // Clean solid red-brick garden retaining wall behind the sign along the south wing (no floating shelf!)
    box(UP - 0.90, UF + 0.04, Y_FOOT, 1.54, VP + 4.24, VP + 12.15, C.brick);
    box(UP - 0.92, UF + 0.04, 1.54, 1.62, VP + 4.22, VP + 12.17, C.brickDark);

    // (4i) Slender Carved Stone Ornamental Niche & Corbel on the South Blank Wall (ground-arch.jpg far right!)
    const vNiche = 12.15;
    box(UF - 0.34, UF + 0.02, 5.26, 5.52, vNiche - 0.56, vNiche + 0.56, C.stone);     // sculpted corbel sill aligned to belt
    box(UF - 0.22, UF + 0.02, 4.98, 5.26, vNiche - 0.36, vNiche + 0.36, C.stoneDark); // tapered lower bracket
    box(UF - 0.20, UF + 0.02, 5.52, 7.82, vNiche - 0.44, vNiche + 0.44, C.stone);     // tall framed cartouche
    box(UF - 0.24, UF - 0.14, 5.72, 7.62, vNiche - 0.24, vNiche + 0.24, C.stoneDark); // recessed relief panel
    box(UF - 0.28, UF + 0.02, 7.82, 7.98, vNiche - 0.50, vNiche + 0.50, C.trim);      // carved top cornice cap
    // Subtle diamond stencil ornament centered below corbel
    const d1 = [UF - 0.04, 4.78, vNiche], d2 = [UF - 0.04, 4.02, vNiche + 0.68];
    const d3 = [UF - 0.04, 3.26, vNiche], d4 = [UF - 0.04, 4.02, vNiche - 0.68];
    quad(d1, d4, d3, d2, C.stuccoRecess);
  }

  // =========================================================================
  // 5. NORTH COURTYARD ARCHED ENTRANCE PORTAL (Tower Lawn side, v = -6.87, u = +25.9)
  // =========================================================================
  {
    const UN = 25.90, VN = V_IN, PROJ = 0.56;
    box(UN - 3.25, UN - 1.48, Y_FOOT, Y_PLINTH, VN - PROJ - 0.05, VN + 0.05, C.brick);
    box(UN + 1.48, UN + 3.25, Y_FOOT, Y_PLINTH, VN - PROJ - 0.05, VN + 0.05, C.brick);
    box(UN - 3.29, UN - 1.44, Y_PLINTH, Y_SILL1, VN - PROJ - 0.08, VN + 0.05, C.stone);
    box(UN + 1.44, UN + 3.29, Y_PLINTH, Y_SILL1, VN - PROJ - 0.08, VN + 0.05, C.stone);
    archedPanelZ(VN - PROJ, PROJ + 0.08, UN, 6.4, 0.55, 5.45, 1.46, 2.85, C.stucco);
    box(UN - 3.20, UN + 3.20, 5.45, Y_EAVE + 0.20, VN - PROJ, VN + 0.08, C.stucco);
    // Low Spanish pediment roof cap integrating cleanly into the north roof skirt
    const pTop = Y_EAVE + 0.20, pPeak = Y_EAVE + 1.05;
    quad([UN - 3.35, pTop, VN - PROJ - 0.14], [UN - 3.35, pTop, VN + 2.2], [UN, pPeak, VN + 2.2], [UN, pPeak, VN - PROJ - 0.14], C.roof);
    quad([UN + 3.35, pTop, VN + 2.2], [UN + 3.35, pTop, VN - PROJ - 0.14], [UN, pPeak, VN - PROJ - 0.14], [UN, pPeak, VN + 2.2], C.roof);
    beam([UN - 3.35, pTop, VN - PROJ - 0.14], [UN, pPeak, VN - PROJ - 0.14], 0.26, 0.18, C.roofRidge);
    beam([UN + 3.35, pTop, VN - PROJ - 0.14], [UN, pPeak, VN - PROJ - 0.14], 0.26, 0.18, C.roofRidge);
    tri([UN + 3.20, pTop - 0.04, VN - PROJ], [UN - 3.20, pTop - 0.04, VN - PROJ], [UN, pPeak - 0.06, VN - PROJ], C.stucco);
    // Deep dark recessed vestibule & double doors
    box(UN - 1.50, UN + 1.50, 0.50, 4.42, VN - 0.16, VN + 0.06, C.vestibule);
    box(UN - 1.24, UN + 1.24, 0.55, 3.62, VN - 0.20, VN - 0.12, C.iron);
    wallQuad('N', VN - 0.21, UN - 1.08, UN - 0.07, 0.78, 3.08, C.doorGlass);
    wallQuad('N', VN - 0.21, UN + 0.07, UN + 1.08, 0.78, 3.08, C.doorGlass);
    // Refined narrow muted mosaic tile arch border facing -v (north)
    const seg = 14, rIn = 1.46, rOut = 1.62;
    for (const sgn of [-1, 1]) {
      box(UN + sgn * rIn, UN + sgn * rOut, 0.58, 2.85, VN - PROJ - 0.03, VN - PROJ + 0.04, C.tileTeal);
    }
    for (let i = 0; i < seg; i++) {
      const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
      const u0i = UN + Math.cos(a0) * rIn, y0i = 2.85 + Math.sin(a0) * rIn;
      const u1i = UN + Math.cos(a1) * rIn, y1i = 2.85 + Math.sin(a1) * rIn;
      const u0o = UN + Math.cos(a0) * rOut, y0o = 2.85 + Math.sin(a0) * rOut;
      const u1o = UN + Math.cos(a1) * rOut, y1o = 2.85 + Math.sin(a1) * rOut;
      quad([u1i, y1i, VN - PROJ - 0.03], [u0i, y0i, VN - PROJ - 0.03], [u0o, y0o, VN - PROJ - 0.03], [u1o, y1o, VN - PROJ - 0.03], i % 2 ? C.tileTeal : C.tileGold);
    }
    // Brick & concrete steps meeting Tower Lawn courtyard walk
    box(UN - 1.80, UN + 1.80, Y_FOOT, 0.56, VN - PROJ - 1.10, VN + 0.02, C.brick);
    box(UN - 2.00, UN + 2.00, Y_FOOT, 0.26, VN - PROJ - 1.75, VN - PROJ - 1.10, C.concrete);
    addWindow('N', VN - PROJ, UN - 1.15, 6.18, 8.95, 1.65);
    addWindow('N', VN - PROJ, UN + 1.15, 6.18, 8.95, 1.65);
    for (const sgn of [-1, 1]) {
      box(UN + sgn * 2.10 - 0.10, UN + sgn * 2.10 + 0.10, 3.05, 3.52, VN - PROJ - 0.30, VN - PROJ, C.iron);
    }
  }

  // =========================================================================
  // 6. SOUTH PAVILION FACADE (v = +21.22), after a street level picture of 2024: plain stucco down to the ground, four sloped
  //    buttresses, three wide windows with curtains, and above them small arched windows, the middle three under brick arches.
  // =========================================================================
  {
    const US = U_SP_C, VS = V_SP2;
    const curtain = (dir, coord, pos, y0, y1, w) => wallQuad(dir, coord + 0.108, pos - w / 2 + 0.09, pos + w / 2 - 0.09, y0, y1, C.curtain);
    for (const du of [-4.45, 0, 4.45]) {
      addWindow('S', VS, US + du, 1.15, 4.7, du ? 2.5 : 3.1, { sill: false }); curtain('S', VS, US + du, 1.25, 4.1, du ? 2.5 : 3.1);
      box(US + du - 1.35, US + du + 1.35, 5.25, 5.75, VS, VS + 0.05, C.stuccoRecess);
    }
    for (const du of [-5, -3.9, -1.05, 0, 1.05, 3.9, 5]) {
      const w = 0.82, mid = Math.abs(du) < 2, top = mid ? 8.75 : 8.5;
      addWindow('S', VS, US + du, 6.45, top, w, { arched: true }); curtain('S', VS, US + du, 6.55, top - 0.75, w);
      if (mid) for (let k = 0; k < 7; k++) { // brick arch over the window
        const p = a => [Math.cos(a), Math.sin(a)], [c0, s0] = p(Math.PI * k / 7), [c1, s1] = p(Math.PI * (k + 1) / 7), y = top - w * 0.34, r0 = w / 2 + 0.06, r1 = w / 2 + 0.24, v = VS + 0.13;
        quad([US + du + c0 * r0, y + s0 * r0, v], [US + du + c0 * r1, y + s0 * r1, v], [US + du + c1 * r1, y + s1 * r1, v], [US + du + c1 * r0, y + s1 * r0, v], k % 2 ? C.brick : C.brickDark);
      }
    }
    for (const [u0, u1, out] of [[-7, -5.95, -0.75], [-2.75, -1.85, 0], [1.85, 2.75, 0], [5.95, 7, 0.75]]) { // wide at the foot, flat with the wall at 6 m
      const a = US + u0, b = US + u1, f0 = a + Math.min(out, 0), f1 = b + Math.max(out, 0), v0 = VS - 0.3, v = VS + 1.45, w = VS + 0.06, y = 6;
      quad([f0, Y_FOOT, v], [f1, Y_FOOT, v], [b, y, w], [a, y, w], C.stucco);
      quad([f0, Y_FOOT, v0], [f0, Y_FOOT, v], [a, y, w], [a, y, v0], C.stucco); quad([f1, Y_FOOT, v], [f1, Y_FOOT, v0], [b, y, v0], [b, y, w], C.stucco);
      walk.wall(Math.min(a, f0), Math.max(b, f1), VS, VS + 1.25, Y_FOOT, 4);
    }
    // Side walls of the South Pavilion
    addWindow('W', U_SP0, 18.2, Y_SILL1, 4.68, 2.05, { sill: false });
    addWindow('W', U_SP0, 18.2, 6.18, 8.95, 2.05);
    addWindow('E', U_SP1, 18.2, Y_SILL1, 4.68, 2.05, { sill: false });
    addWindow('E', U_SP1, 18.2, 6.18, 8.95, 2.05);
  }

  // =========================================================================
  // 7. ARCHITECTURAL CORNER PILASTERS
  // =========================================================================
  const pilaster = (u, v, h = Y_EAVE) => {
    box(u - 0.24, u + 0.24, Y_SILL1, h - 0.28, v - 0.24, v + 0.24, C.stuccoRecess);
  };
  for (const [pu, pv, ph] of [
    [U_WEST, V_SOUTH, Y_EAVE], [U_EAST, V_SOUTH, Y_EAVE], [U_EAST, V_IN, Y_EAVE],
    [U_WEST, V_NORTH_W, Y_EAVE], [U_IN, V_IN, Y_EAVE],
    [U_NW0, V_NORTH_TIP, Y_EAVE_N], [U_NW1, V_NORTH_TIP, Y_EAVE_N],
    [U_SP0, V_SP1, Y_EAVE], [U_SP1, V_SP1, Y_EAVE],
  ]) pilaster(pu, pv, ph);

  // Merge all parts into ONE non-indexed geometry sharing the single landmark material (1 draw call!)
  const geo = mergeGeometries(parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    ni.deleteAttribute('uv');
    ni.deleteAttribute('normal');
    return ni;
  }));
  geo.scale(1, (building.h || 12.14) / 12.14, 1); // authored directly to baked LiDAR h = 12.14 m
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -axisAng;
  walk.install(mesh);
  return mesh;
}

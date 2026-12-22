// landmarks/washington_square.js: Washington Square Hall (WSQ, formerly Natural Science Building, 1932, Ralph Wyckoff)
// OSM w25774768 — Spanish Colonial Revival L-shaped academic hall on S 4th St bordering Tower Lawn.
// Built from real ground-level reference photos (Wikimedia Commons DSC03866, DSC03868, 2016-08-30; SJSU Events photo):
// red-brick water-table plinth, cream stucco walls with horizontal belt course, sage-green multi-pane steel windows,
// low-pitched terracotta hipped/gabled roofs with overhanging eaves, and the signature S 4th St battered stucco
// frontispiece with polychrome tiled archway, carved stone Juliet balcony, paired arched windows, and brick monument sign.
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

  // Palette derived from real WSQ photos & harmonized with SJSU look.js
  const C = {
    stucco: '#ece5d8',       // bright warm California stucco
    stuccoRecess: '#dfd6c5', // subtle recess / belt / shadow trim
    trim: '#f4efe6',         // cornice & stone coping
    stone: '#dfd5c3',        // carved stone balcony, corbels, sills, niche
    stoneDark: '#b6aa97',    // recessed stone carving / openwork backing
    brick: '#a6533e',        // warm red-terracotta brick water-table plinth & arch
    brickDark: '#86402e',    // shaded brick steps & coping recess
    roof: palette.roofPitched || '#b85a3a', // Spanish terracotta tile roof
    roofRidge: '#944328',    // terracotta ridge & hip cap tiles
    soffit: '#7b624c',       // warm wood overhanging eaves soffit
    mullion: '#5a6e5b',      // sage-green steel classroom window frames
    glass: '#314450',        // deep architectural glass
    vestibule: '#1f262b',    // deep recessed arched entry interior
    lobbyGlass: '#4c5757',   // subtly lit interior vestibule door glass
    tileTeal: '#548c90',     // polychrome Spanish tile teal accent
    tileCream: '#e7decb',    // polychrome Spanish tile warm cream accent
    tileGold: '#cfa252',     // polychrome Spanish tile gold/ochre accent
    iron: '#2b2f33',         // wrought-iron railings, lanterns, door frames
    concrete: '#cfc8bc',     // lower concrete steps & cheek walls
    bronze: '#6b4e35',       // monument sign plaque
  };

  const parts = [];
  const push = (geo, col) => parts.push(paint(geo, col, col === C.glass || col === C.lobbyGlass ? 0.5 : 0));

  // Safe axis-aligned box in local (u, y, v) space (auto-orders min/max so signed offsets never drop faces)
  const box = (u0, u1, yb, yt, v0, v1, col) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yb, yt), b1 = Math.max(yb, yt);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    const w = a1 - a0, h = b1 - b0, d = c1 - c0;
    if (w <= 1e-4 || h <= 1e-4 || d <= 1e-4) return;
    push(new THREE.BoxGeometry(w, h, d).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), col);
  };

  const quad = (a, b, c, d, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    push(g, col);
  };
  const tri = (a, b, c, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    push(g, col);
  };

  // Outward-facing single quad on an axis-aligned wall face (saves 10 tris vs full box for thin glass/mullion bars)
  function wallQuad(dir, coord, a0, a1, yb, yt, col) {
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
    if (dir === 'W') quad([coord, yb, lo], [coord, yb, hi], [coord, yt, hi], [coord, yt, lo], col);
    else if (dir === 'E') quad([coord, yb, hi], [coord, yb, lo], [coord, yt, lo], [coord, yt, hi], col);
    else if (dir === 'N') quad([hi, yb, coord], [lo, yb, coord], [lo, yt, coord], [hi, yt, coord], col);
    else quad([lo, yb, coord], [hi, yb, coord], [hi, yt, coord], [lo, yt, coord], col);
  }

  // Ridge/hip cap beam between two 3D points (p0 -> p1)
  const ridgeBeam = (p0, p1, w, h, col) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return;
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
    push(g, col);
  };

  // Extruded arched wall panel facing -u/+u (uAxis=true) or -v/+v (uAxis=false)
  function archedPanelX(uStart, depth, vCenter, width, yBot, yTop, archR, archSpring, col) {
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
    g.rotateY(Math.PI / 2);
    g.translate(uStart, 0, vCenter);
    push(g, col);
  }

  function archedPanelZ(vStart, depth, uCenter, width, yBot, yTop, archR, archSpring, col) {
    const sh = new THREE.Shape();
    const hw = width / 2;
    sh.moveTo(-hw, yBot);
    if (archR > 0) {
      sh.lineTo(-archR, yBot);
      sh.lineTo(-archR, archSpring);
      const seg = 10;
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
    push(g, col);
  }

  // =========================================================================
  // 1. EXACT FOOTPRINT VOLUMES (derived from w25774768 17-vertex local plan)
  // =========================================================================
  const Y_FOOT = -0.8;    // sunk below ground pad so nothing floats on slopes
  const Y_PLINTH = 1.55;  // red-brick water-table top
  const Y_BELT = 5.50;    // horizontal string course between 1st & 2nd stories
  const Y_EAVE = 10.10;   // main eaves height (2 tall academic stories)
  const Y_RIDGE = 14.35;  // terracotta roof ridge (visible peeking above eaves from street!)

  const U_WEST = -30.35;
  const U_IN = -7.25;
  const U_EAST = 37.33;
  const V_NORTH_W = -27.80;
  const V_IN = -6.87;
  const V_SOUTH = 16.12;
  const VP_MAIN = 3.90;   // exact center of Grand S 4th St Entrance Portal (aligned to OSM steps)

  function buildWingShell(u0, u1, v0, v1, eaveH) {
    const pPad = 0.06;
    box(u0 - pPad, u1 + pPad, Y_FOOT, Y_PLINTH, v0 - pPad, v1 + pPad, C.brick);
    box(u0 - pPad - 0.03, u1 + pPad + 0.03, Y_PLINTH, Y_PLINTH + 0.14, v0 - pPad - 0.03, v1 + pPad + 0.03, C.stone);
    box(u0, u1, Y_PLINTH + 0.14, eaveH, v0, v1, C.stucco);
    const bPad = 0.08;
    box(u0 - bPad, u1 + bPad, Y_BELT - 0.11, Y_BELT + 0.11, v0 - bPad, v1 + bPad, C.stuccoRecess);
    box(u0 - bPad - 0.03, u1 + bPad + 0.03, Y_BELT + 0.11, Y_BELT + 0.19, v0 - bPad - 0.03, v1 + bPad + 0.03, C.trim);
    const cPad = 0.14;
    box(u0 - cPad, u1 + cPad, eaveH - 0.30, eaveH, v0 - cPad, v1 + cPad, C.trim);
  }

  // (A) Main South/East Wing
  buildWingShell(U_WEST, U_EAST, V_IN, V_SOUTH, Y_EAVE);
  // (B) West Wing northward extension
  buildWingShell(U_WEST, U_IN, V_NORTH_W, V_IN, Y_EAVE);
  // (C) North Step-Back Wing
  const U_NW0 = -21.30, U_NW1 = -7.40, V_NORTH_TIP = -38.35, Y_EAVE_N = 9.70;
  buildWingShell(U_NW0, U_NW1, V_NORTH_TIP, V_NORTH_W, Y_EAVE_N);
  // (D) South Projecting Auditorium / Entrance Pavilion (v4..v11)
  const U_SP0 = -1.96, U_SP1 = 14.02, V_SP1 = 20.22, V_SP2 = 21.22, U_SP_C = (U_SP0 + U_SP1) / 2;
  buildWingShell(U_SP0, U_SP1, V_SOUTH, V_SP1, Y_EAVE + 0.12);
  buildWingShell(-0.93, 13.04, V_SP1, V_SP2, Y_EAVE + 0.12);

  // =========================================================================
  // 2. TERRACOTTA HIPPED & GABLED ROOFS (Non-overlapping mitered L-roof!)
  // =========================================================================
  const OV = 0.72; // generous Spanish Revival eaves overhang (stops behind frontispiece UP = -31.35)
  const rU0 = U_WEST - OV;     // -31.07
  const rU1 = U_EAST + OV;     // +38.05
  const rV1 = V_SOUTH + OV;    // +16.84
  const rV0e = V_IN - OV;      // -7.59
  const rUin = U_IN + OV;      // -6.53
  const rV0w = V_NORTH_W - OV; // -28.52

  const vMid = (rV0e + rV1) / 2;
  const uMid = (rU0 + rUin) / 2;
  const W_HALF = (rV1 - rV0e) / 2;
  const uRidgeE = rU1 - W_HALF;
  const vRidgeN = rV0w + W_HALF;

  const ye = Y_EAVE - 0.06;
  const yr = Y_RIDGE;

  // Underside wood soffit
  box(rU0, rU1, ye - 0.18, ye, rV0e, rV1, C.soffit);
  box(rU0, rUin, ye - 0.18, ye, rV0w, rV0e, C.soffit);
  // Perimeter terracotta eave drip edge — cleanly split around the West Frontispiece so it NEVER cuts across it!
  box(rU0 - 0.04, rU1 + 0.04, ye - 0.05, ye + 0.09, rV1 - 0.08, rV1 + 0.04, C.roofRidge);
  box(rU1 - 0.08, rU1 + 0.04, ye - 0.05, ye + 0.09, rV0e - 0.04, rV1 + 0.04, C.roofRidge);
  box(rUin - 0.04, rU1 + 0.04, ye - 0.05, ye + 0.09, rV0e - 0.04, rV0e + 0.08, C.roofRidge);
  box(rUin - 0.08, rUin + 0.04, ye - 0.05, ye + 0.09, rV0w - 0.04, rV0e + 0.04, C.roofRidge);
  box(rU0 - 0.04, rUin + 0.04, ye - 0.05, ye + 0.09, rV0w - 0.04, rV0w + 0.08, C.roofRidge);
  // West drip edge split north & south of the grand frontispiece (v in [VP_MAIN-3.6, VP_MAIN+3.6])
  box(rU0 - 0.04, rU0 + 0.08, ye - 0.05, ye + 0.09, rV0w - 0.04, VP_MAIN - 3.55, C.roofRidge);
  box(rU0 - 0.04, rU0 + 0.08, ye - 0.05, ye + 0.09, VP_MAIN + 3.55, rV1 + 0.04, C.roofRidge);

  // Subtle exposed Spanish Revival wood eave brackets along main facades (lightweight rhythm!)
  for (let v = rV0w + 1.5; v <= rV1 - 1.5; v += 3.2) {
    if (Math.abs(v - VP_MAIN) < 4.2) continue;
    box(rU0 + 0.08, U_WEST + 0.02, ye - 0.34, ye - 0.16, v - 0.08, v + 0.08, C.soffit);
  }
  for (let u = rU0 + 2.0; u <= rU1 - 2.0; u += 3.6) {
    if (u > U_SP0 - 1.0 && u < U_SP1 + 1.0) continue;
    box(u - 0.08, u + 0.08, ye - 0.34, ye - 0.16, V_SOUTH - 0.02, rV1 - 0.08, C.soffit);
  }
  for (let u = rUin + 1.5; u <= rU1 - 1.5; u += 3.6) {
    if (Math.abs(u - 25.9) < 3.6) continue;
    box(u - 0.08, u + 0.08, ye - 0.34, ye - 0.16, rV0e + 0.08, V_IN + 0.02, C.soffit);
  }

  // 6 exact mitered slopes of the L-shaped hipped terracotta roof
  const pSW = [rU0, ye, rV1], pSE = [rU1, ye, rV1], pNEe = [rU1, ye, rV0e];
  const pVal = [rUin, ye, rV0e], pNEw = [rUin, ye, rV0w], pNW = [rU0, ye, rV0w];
  const pRE = [uRidgeE, yr, vMid], pRC = [uMid, yr, vMid], pRN = [uMid, yr, vRidgeN];

  quad(pSW, pSE, pRE, pRC, C.roof);     // South long slope (+v)
  tri(pSE, pNEe, pRE, C.roof);          // East hip (+u)
  quad(pNEe, pVal, pRC, pRE, C.roof);   // North slope of East Wing (-v)
  quad(pVal, pNEw, pRN, pRC, C.roof);   // East slope of West Wing (+u)
  tri(pNEw, pNW, pRN, C.roof);          // North hip of West Wing (-v)
  quad(pNW, pSW, pRC, pRN, C.roof);     // West long slope (-u)

  // Raised terracotta ridge & hip cap tiles
  ridgeBeam(pRC, pRE, 0.36, 0.26, C.roofRidge);
  ridgeBeam(pRC, pRN, 0.36, 0.26, C.roofRidge);
  ridgeBeam(pSW, pRC, 0.28, 0.22, C.roofRidge);
  ridgeBeam(pSE, pRE, 0.28, 0.22, C.roofRidge);
  ridgeBeam(pNEe, pRE, 0.28, 0.22, C.roofRidge);
  ridgeBeam(pNEw, pRN, 0.28, 0.22, C.roofRidge);
  ridgeBeam(pNW, pRN, 0.28, 0.22, C.roofRidge);

  // North Step-Back Wing hipped roof
  {
    const nu0 = U_NW0 - 0.65, nu1 = U_NW1 + 0.65, nv0 = V_NORTH_TIP - 0.65, nv1 = V_NORTH_W + 4.5;
    const nye = Y_EAVE_N - 0.06, nyr = Y_EAVE_N + 2.75;
    const nuMid = (nu0 + nu1) / 2, nwH = (nu1 - nu0) / 2;
    const nvApex = nv0 + nwH;
    box(nu0, nu1, nye - 0.15, nye, nv0, V_NORTH_W + 0.1, C.soffit);
    const a = [nu0, nye, nv0], b = [nu1, nye, nv0], c = [nu1, nye, nv1], d = [nu0, nye, nv1];
    const r0 = [nuMid, nyr, nvApex], r1 = [nuMid, nyr, nv1];
    tri(b, a, r0, C.roof);
    quad(c, b, r0, r1, C.roof);
    quad(a, d, r1, r0, C.roof);
    ridgeBeam(r0, r1, 0.28, 0.20, C.roofRidge);
    ridgeBeam(a, r0, 0.22, 0.16, C.roofRidge);
    ridgeBeam(b, r0, 0.22, 0.16, C.roofRidge);
  }

  // South Projecting Pavilion gabled terracotta roof
  {
    const su0 = U_SP0 - 0.72, su1 = U_SP1 + 0.72, sv0 = V_SOUTH - 6.0, sv1 = V_SP2 + 0.65;
    const sye = Y_EAVE + 0.06, syr = Y_RIDGE - 0.10;
    box(su0, su1, sye - 0.16, sye, V_SOUTH, sv1, C.soffit);
    const fl = [su0, sye, sv1], fr = [su1, sye, sv1], bl = [su0, sye, sv0], br = [su1, sye, sv0];
    const rf = [U_SP_C, syr, sv1], rb = [U_SP_C, syr, sv0];
    quad(fr, br, rb, rf, C.roof);
    quad(bl, fl, rf, rb, C.roof);
    const gv = V_SP2 + 0.02;
    tri([-0.93, sye - 0.1, gv], [13.04, sye - 0.1, gv], [U_SP_C, syr - 0.18, gv], C.stucco);
    ridgeBeam(rf, rb, 0.30, 0.22, C.roofRidge);
    ridgeBeam(fl, rf, 0.26, 0.22, C.roofRidge);
    ridgeBeam(fr, rf, 0.26, 0.22, C.roofRidge);
    const med = new THREE.CylinderGeometry(0.78, 0.78, 0.16, 12).rotateX(Math.PI / 2);
    push(med.translate(U_SP_C, sye + 1.65, gv + 0.05), C.stone);
    const medIn = new THREE.CylinderGeometry(0.54, 0.54, 0.18, 12).rotateX(Math.PI / 2);
    push(medIn.translate(U_SP_C, sye + 1.65, gv + 0.07), C.tileTeal);
  }

  // Historic rooftop terracotta vent stacks
  for (const [cu, cv] of [[-18.8, -11.5], [-18.8, 0.5], [14.0, 4.6]]) {
    box(cu - 0.68, cu + 0.68, Y_RIDGE - 1.2, Y_RIDGE + 0.95, cv - 0.68, cv + 0.68, C.stucco);
    box(cu - 0.80, cu + 0.80, Y_RIDGE + 0.90, Y_RIDGE + 1.14, cv - 0.80, cv + 0.80, C.roofRidge);
  }

  // =========================================================================
  // 3. CLASSROOM WINDOW BAYS (Lightweight 3D sill + frame + crisp mullion quads)
  //    Cuts window triangle count by ~55% while preserving crisp 3D depth!
  // =========================================================================
  function addWindow(dir, coord, pos, yBot, yTop, w) {
    const h = yTop - yBot;
    const sgn = (dir === 'E' || dir === 'S') ? 1 : -1;
    const isU = (dir === 'W' || dir === 'E');
    const placeBox = (along0, along1, yb, yt, d0, d1, col) => {
      const p0 = coord + sgn * d0, p1 = coord + sgn * d1;
      if (isU) box(p0, p1, yb, yt, along0, along1, col);
      else box(along0, along1, yb, yt, p0, p1, col);
    };
    // 3D cast-stone sill proud of wall + 3D outer window frame recess box
    placeBox(pos - w / 2 - 0.14, pos + w / 2 + 0.14, yBot - 0.14, yBot + 0.02, 0.0, 0.17, C.stone);
    placeBox(pos - w / 2 - 0.05, pos + w / 2 + 0.05, yBot + 0.02, yTop + 0.06, 0.0, 0.09, C.mullion);
    // Recessed glass face + crisp sage-green mullions as single outward-facing quads (zero hidden back faces!)
    const gD = coord + sgn * 0.102;
    const mD = coord + sgn * 0.114;
    const fw = 0.08, mw = 0.055;
    wallQuad(dir, gD, pos - w / 2 + fw, pos + w / 2 - fw, yBot + 0.02 + fw, yTop - fw, C.glass);
    // Vertical mullions dividing into 3 tall panes (matches wsq_dsc03866.jpg!)
    wallQuad(dir, mD, pos - w / 6 - mw / 2, pos - w / 6 + mw / 2, yBot + 0.02, yTop, C.mullion);
    wallQuad(dir, mD, pos + w / 6 - mw / 2, pos + w / 6 + mw / 2, yBot + 0.02, yTop, C.mullion);
    // Horizontal transom & muntin bars
    const ty = yBot + h * 0.62, ty2 = yBot + h * 0.30;
    wallQuad(dir, mD, pos - w / 2, pos + w / 2, ty - mw / 2, ty + mw / 2, C.mullion);
    wallQuad(dir, mD, pos - w / 2, pos + w / 2, ty2 - 0.022, ty2 + 0.022, C.mullion);
  }

  function addWindowRow(dir, coord, p0, p1, count, w = 2.45, eaveH = Y_EAVE) {
    const span = p1 - p0;
    for (let i = 0; i < count; i++) {
      const p = p0 + (i + 0.5) * span / count;
      addWindow(dir, coord, p, 1.85, 4.72, w);
      addWindow(dir, coord, p, 6.20, Math.min(9.00, eaveH - 1.0), w);
    }
  }

  // (1) West Facade along S 4th St (north of the Grand Portal)
  addWindowRow('W', U_WEST, -26.5, -1.5, 6, 2.55);
  // (2) North Step-Back Wing facades
  addWindowRow('W', U_NW0, -37.2, -28.8, 2, 2.25, Y_EAVE_N);
  addWindowRow('N', V_NORTH_TIP, -20.2, -8.5, 3, 2.30, Y_EAVE_N);
  addWindowRow('E', U_NW1, -37.2, -28.8, 2, 2.25, Y_EAVE_N);
  addWindowRow('N', V_NORTH_W, -29.2, -22.2, 2, 2.10);
  // (3) Inner L Courtyard facing Tower Lawn
  addWindowRow('E', U_IN, -26.6, -8.4, 5, 2.35);
  addWindowRow('N', V_IN, -5.6, 22.0, 7, 2.45);
  addWindowRow('N', V_IN, 29.6, 36.2, 2, 2.15);
  // (4) East Facade facing Spartan Memorial
  addWindowRow('E', U_EAST, -5.4, 2.0, 2, 2.35);
  addWindowRow('E', U_EAST, 7.2, 14.8, 2, 2.35);
  addWindow('E', U_EAST, 4.6, 2.4, 8.6, 2.6);
  // (5) South Facade flanking the South Pavilion
  addWindowRow('S', V_SOUTH, -28.5, -3.5, 6, 2.45);
  addWindowRow('S', V_SOUTH, 15.6, 35.8, 5, 2.45);

  // =========================================================================
  // 4. SIGNATURE GRAND WEST FRONTISPIECE PORTAL (S 4th St, u = -30.35, v = +3.9)
  //    Refined in v2 against wsq_dsc03866, wsq_dsc03868, wsq_2016_08_30, sjsu_localist!
  // =========================================================================
  {
    const VP = VP_MAIN;
    const UF = U_WEST;     // -30.35 (main west wall face)
    const PROJ = 1.00;     // proudly clears the main roof overhang (rU0 = -31.07) so nothing slices across it!
    const UP = UF - PROJ;  // -31.35 (outer frontispiece face)

    // (4a) Lower brick water-table plinth flanking the arched portal
    box(UP - 0.08, UF + 0.05, Y_FOOT, Y_PLINTH, VP - 4.38, VP - 1.80, C.brick);
    box(UP - 0.08, UF + 0.05, Y_FOOT, Y_PLINTH, VP + 1.80, VP + 4.38, C.brick);
    box(UP - 0.11, UF + 0.05, Y_PLINTH, Y_PLINTH + 0.14, VP - 4.42, VP - 1.76, C.stone);
    box(UP - 0.11, UF + 0.05, Y_PLINTH, Y_PLINTH + 0.14, VP + 1.76, VP + 4.42, C.stone);

    // Lower frontispiece stucco wall with crisp round-arched portal cutout (y from 1.0 to 5.65)
    archedPanelX(UP, PROJ + 0.08, VP, 8.6, 1.0, 5.65, 1.76, 3.05, C.stucco);

    // Tapered upper frontispiece (angled battered shoulders + full Spanish Revival gable rising cleanly above main eaves!)
    {
      const sh = new THREE.Shape();
      sh.moveTo(-4.30, 5.65);
      sh.lineTo(4.30, 5.65);
      sh.lineTo(3.52, 7.65);
      sh.lineTo(3.52, 10.95);
      sh.lineTo(0.0, 12.25); // taller crest matching sjsu_localist.jpg
      sh.lineTo(-3.52, 10.95);
      sh.lineTo(-3.52, 7.65);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: PROJ + 1.2, bevelEnabled: false });
      g.rotateY(Math.PI / 2);
      g.translate(UP, 0, VP);
      push(g, C.stucco);
      // Terracotta pitched gable roof hood projecting slightly forward over the crest
      const hoodL = [UP - 0.22, 10.90, VP - 3.72], hoodR = [UP - 0.22, 10.90, VP + 3.72], hoodP = [UP - 0.22, 12.30, VP];
      const backL = [UF + 1.5, 10.90, VP - 3.72], backR = [UF + 1.5, 10.90, VP + 3.72], backP = [UF + 1.5, 12.30, VP];
      quad(backL, hoodL, hoodP, backP, C.roof);
      quad(hoodR, backR, backP, hoodP, C.roof);
      ridgeBeam(hoodL, hoodP, 0.32, 0.24, C.roofRidge);
      ridgeBeam(hoodR, hoodP, 0.32, 0.24, C.roofRidge);
      ridgeBeam(hoodP, backP, 0.30, 0.22, C.roofRidge);
    }

    // (4b) Deep recessed portal vestibule (1.15m deep) & dark bronze/glass double entry doors
    box(UF - 0.05, UF + 0.16, 1.0, 4.92, VP - 1.85, VP + 1.85, C.vestibule);
    // Vestibule side walls & arched dark floor/ceiling
    box(UP + 0.05, UF, 1.0, 3.05, VP - 1.84, VP - 1.74, C.vestibule);
    box(UP + 0.05, UF, 1.0, 3.05, VP + 1.74, VP + 1.84, C.vestibule);
    // Double entry doors recessed deep inside the archway at u = UF - 0.12
    box(UF - 0.16, UF - 0.04, 1.05, 4.25, VP - 1.58, VP + 1.58, C.iron);
    wallQuad('W', UF - 0.18, VP - 1.38, VP - 0.08, 1.25, 3.22, C.lobbyGlass);
    wallQuad('W', UF - 0.18, VP + 0.08, VP + 1.38, 1.25, 3.22, C.lobbyGlass);
    wallQuad('W', UF - 0.18, VP - 1.38, VP + 1.38, 3.36, 4.08, C.lobbyGlass); // warm-lit transom

    // (4c) Refined polychrome Spanish mosaic tile archivolt surround (both jambs fixed!)
    {
      const seg = 14, rIn = 1.75, rOut = 2.00;
      const tileCols = [C.tileTeal, C.tileCream, C.tileGold, C.brick];
      for (const sgn of [-1, 1]) {
        box(UP - 0.05, UP + 0.10, 1.05, 3.05, VP + sgn * 1.75, VP + sgn * 2.00, C.tileTeal);
        box(UP - 0.07, UP - 0.01, 1.45, 2.70, VP + sgn * 1.82, VP + sgn * 1.93, C.tileGold);
      }
      for (let i = 0; i < seg; i++) {
        const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
        const v0i = VP + Math.cos(a0) * rIn, y0i = 3.05 + Math.sin(a0) * rIn;
        const v1i = VP + Math.cos(a1) * rIn, y1i = 3.05 + Math.sin(a1) * rIn;
        const v0o = VP + Math.cos(a0) * rOut, y0o = 3.05 + Math.sin(a0) * rOut;
        const v1o = VP + Math.cos(a1) * rOut, y1o = 3.05 + Math.sin(a1) * rOut;
        // Outward-facing mosaic voussoirs (-u)
        quad([UP - 0.05, y0i, v0i], [UP - 0.05, y1i, v1i], [UP - 0.05, y1o, v1o], [UP - 0.05, y0o, v0o], tileCols[i % 4]);
        // Deep polychrome tiled inner arch barrel soffit (facing inward toward arch center)
        quad([UP - 0.05, y0i, v0i], [UF, y0i, v0i], [UF, y1i, v1i], [UP - 0.05, y1i, v1i], i % 2 ? C.tileTeal : C.stoneDark);
      }
    }

    // (4d) Twin wrought-iron carriage lanterns flanking the arched portal
    for (const sgn of [-1, 1]) {
      const vl = VP + sgn * 2.65;
      box(UP - 0.42, UP + 0.02, 3.22, 3.34, vl - 0.06, vl + 0.06, C.iron);
      box(UP - 0.48, UP - 0.24, 3.30, 3.74, vl - 0.14, vl + 0.14, C.iron);
      box(UP - 0.45, UP - 0.27, 3.36, 3.68, vl - 0.11, vl + 0.11, C.tileGold);
      push(new THREE.ConeGeometry(0.24, 0.22, 4).rotateY(Math.PI / 4).translate(UP - 0.36, 3.85, vl), C.iron);
    }

    // (4e) Carved stone "NATURAL SCIENCES" lintel frieze & projecting Juliet balcony on twin corbels
    box(UP - 0.18, UP + 0.04, 5.05, 5.55, VP - 1.85, VP + 1.85, C.stoneDark);
    box(UP - 0.22, UP + 0.04, 5.00, 5.12, VP - 1.92, VP + 1.92, C.stone);
    for (const sgn of [-1, 1]) {
      const vc = VP + sgn * 1.62;
      box(UP - 0.72, UP + 0.05, 5.38, 5.66, vc - 0.34, vc + 0.34, C.stone);
      box(UP - 0.50, UP + 0.05, 5.05, 5.38, vc - 0.28, vc + 0.28, C.stone);
    }
    const bU0 = UP - 0.88, bU1 = UP + 0.05;
    box(bU0 - 0.06, bU1, 5.64, 5.84, VP - 2.02, VP + 2.02, C.stone);
    box(bU0, bU0 + 0.18, 5.84, 6.72, VP - 1.96, VP + 1.96, C.stone);
    box(bU0, bU1, 5.84, 6.72, VP - 1.96, VP - 1.78, C.stone);
    box(bU0, bU1, 5.84, 6.72, VP + 1.78, VP + 1.96, C.stone);
    box(bU0 - 0.06, bU1, 6.72, 6.86, VP - 2.02, VP + 2.02, C.trim);
    for (let i = -3; i <= 3; i++) {
      const vs = VP + i * 0.46;
      box(bU0 - 0.03, bU0 + 0.02, 6.02, 6.56, vs - 0.12, vs + 0.12, C.stoneDark);
    }

    // (4f) Paired tall arched 2nd-story windows inside full red-brick arch + Spanish tile spandrels!
    // Directly matched to sjsu_localist.jpg: polychrome teal/cream/gold tile wraps the upper spandrel corners around the brick arch!
    {
      const seg = 14, cyA = 8.65, rIn = 1.40, rOut = 1.74;
      // Decorative polychrome Spanish tile spandrel field crowning & flanking the upper brick arch (y = 9.05..11.15)
      box(UP - 0.05, UP + 0.02, 9.15, 11.05, VP - 2.65, VP + 2.65, C.tileTeal);
      // Cream & terracotta geometric tile border along the bottom of the spandrel frieze
      box(UP - 0.08, UP + 0.02, 9.02, 9.18, VP - 2.70, VP + 2.70, C.tileCream);
      box(UP - 0.09, UP + 0.02, 8.94, 9.04, VP - 2.70, VP + 2.70, C.brick);
      // Gold & cream mosaic diamond accents in the left & right upper spandrels
      for (const sgn of [-1, 1]) {
        box(UP - 0.08, UP - 0.02, 9.85, 10.65, VP + sgn * 1.95, VP + sgn * 2.45, C.tileGold);
        box(UP - 0.09, UP - 0.04, 10.05, 10.45, VP + sgn * 2.08, VP + sgn * 2.32, C.tileCream);
      }
      // Subtle crest medallion at the top of the gable above the brick arch
      box(UP - 0.08, UP - 0.02, 10.55, 11.45, VP - 0.65, VP + 0.65, C.tileGold);
      box(UP - 0.09, UP - 0.03, 10.75, 11.25, VP - 0.38, VP + 0.38, C.tileCream);

      // Recessed warm cream stucco lunette backing INSIDE the brick arch (CCW viewed from -u -> outward normal -u!)
      box(UP - 0.09, UP + 0.02, 6.86, cyA, VP - rIn, VP + rIn, C.stucco);
      for (let i = 0; i < seg; i++) {
        const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
        tri(
          [UP - 0.09, cyA, VP],
          [UP - 0.09, cyA + Math.sin(a1) * rIn, VP + Math.cos(a1) * rIn],
          [UP - 0.09, cyA + Math.sin(a0) * rIn, VP + Math.cos(a0) * rIn],
          C.stucco
        );
      }

      // Full red-brick outer round arch + BOTH left & right vertical brick jambs (fixed!)
      for (const sgn of [-1, 1]) {
        box(UP - 0.14, UP + 0.02, 6.86, cyA, VP + sgn * rIn, VP + sgn * rOut, C.brick);
      }
      for (let i = 0; i < seg; i++) {
        const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
        quad(
          [UP - 0.14, cyA + Math.sin(a0) * rIn, VP + Math.cos(a0) * rIn],
          [UP - 0.14, cyA + Math.sin(a1) * rIn, VP + Math.cos(a1) * rIn],
          [UP - 0.14, cyA + Math.sin(a1) * rOut, VP + Math.cos(a1) * rOut],
          [UP - 0.14, cyA + Math.sin(a0) * rOut, VP + Math.cos(a0) * rOut],
          C.brick
        );
      }
    }
    // Twin tall narrow arched windows behind the Juliet balcony (with sage-green frames & light mullions)
    for (const sgn of [-1, 1]) {
      const vw = VP + sgn * 0.62;
      box(UP - 0.12, UP - 0.05, 6.90, 9.20, vw - 0.44, vw + 0.44, C.glass);
      const cap = new THREE.CylinderGeometry(0.44, 0.44, 0.08, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
      push(cap.translate(UP - 0.09, 9.20, vw), C.glass);
      // Sage-green frame & mullion bars
      box(UP - 0.15, UP - 0.06, 6.90, 9.20, vw - 0.46, vw - 0.39, C.mullion);
      box(UP - 0.15, UP - 0.06, 6.90, 9.20, vw + 0.39, vw + 0.46, C.mullion);
      wallQuad('W', UP - 0.14, vw - 0.42, vw + 0.42, 7.90, 7.98, C.mullion);
      wallQuad('W', UP - 0.14, vw - 0.42, vw + 0.42, 8.70, 8.78, C.mullion);
      wallQuad('W', UP - 0.14, vw - 0.03, vw + 0.03, 6.90, 9.60, C.mullion);
    }
    box(UP - 0.16, UP - 0.02, 6.86, 9.30, VP - 0.10, VP + 0.10, C.stone);

    // (4g) Grand Entry Steps (brick upper flight + concrete lower flight + BOTH cheek walls + iron handrails)
    box(UP - 0.90, UF, Y_FOOT, 1.05, VP - 2.30, VP + 2.30, C.brick);
    for (let s = 0; s < 4; s++) {
      const su = UP - 0.90 - (s + 1) * 0.36;
      const sy = 1.05 - (s + 1) * 0.16;
      box(su, UP - 0.90, Y_FOOT, sy, VP - 2.30, VP + 2.30, s % 2 ? C.brick : C.brickDark);
    }
    for (let s = 0; s < 4; s++) {
      const su = UP - 2.34 - (s + 1) * 0.40;
      const sy = 0.44 - (s + 1) * 0.11;
      box(su, UP - 2.34, Y_FOOT, Math.max(0.05, sy), VP - 2.50, VP + 2.50, C.concrete);
    }
    for (const sgn of [-1, 1]) {
      box(UP - 4.25, UP - 0.85, Y_FOOT, 0.68, VP + sgn * 2.48, VP + sgn * 2.86, C.concrete);
      const vr = VP + sgn * 2.10;
      box(UP - 0.95, UP - 0.87, 1.00, 1.92, vr - 0.04, vr + 0.04, C.iron);
      box(UP - 3.95, UP - 3.87, 0.05, 1.02, vr - 0.04, vr + 0.04, C.iron);
      ridgeBeam([UP - 0.91, 1.90, vr], [UP - 3.91, 1.00, vr], 0.07, 0.07, C.iron);
    }
    box(UP - 0.95, UP - 0.87, 1.00, 1.92, VP - 0.04, VP + 0.04, C.iron);
    box(UP - 3.95, UP - 3.87, 0.05, 1.02, VP - 0.04, VP + 0.04, C.iron);
    ridgeBeam([UP - 0.91, 1.90, VP], [UP - 3.91, 1.00, VP], 0.07, 0.07, C.iron);

    // (4h) Low Brick Monument Sign Wall ("WASHINGTON SQUARE HALL") & low stepped brick planter (matches wsq_2016_08_30.jpg!)
    box(UP - 3.55, UP - 2.88, Y_FOOT, 1.08, VP + 3.70, VP + 7.80, C.brick);
    box(UP - 3.60, UP - 2.83, 1.08, 1.18, VP + 3.64, VP + 7.86, C.stone);
    box(UP - 3.59, UP - 3.53, 0.68, 0.94, VP + 4.05, VP + 7.45, C.bronze);
    // Modest stepped brick planter wall tucked behind the sign (aligned with plinth height!)
    box(UP - 1.35, UF, Y_FOOT, 1.25, VP + 4.35, VP + 9.80, C.brick);
    box(UP - 1.40, UF, 1.25, 1.36, VP + 4.30, VP + 9.85, C.stone);

    // (4i) Slender Carved Stone Ornamental Niche & Corbel on the South Auditorium blank stucco wall (sjsu_localist.jpg)
    const vNiche = 12.15;
    box(UF - 0.34, UF + 0.02, 5.05, 5.30, vNiche - 0.56, vNiche + 0.56, C.stone);     // sculpted corbel sill
    box(UF - 0.22, UF + 0.02, 4.78, 5.05, vNiche - 0.36, vNiche + 0.36, C.stoneDark); // tapered lower bracket
    box(UF - 0.20, UF + 0.02, 5.30, 7.65, vNiche - 0.46, vNiche + 0.46, C.stone);     // tall framed cartouche
    box(UF - 0.24, UF - 0.14, 5.52, 7.42, vNiche - 0.24, vNiche + 0.24, C.stoneDark); // recessed relief panel
    // Subtle diamond stencil ornament below corbel (matches sjsu_localist.jpg)
    const d1 = [UF - 0.05, 4.65, vNiche], d2 = [UF - 0.05, 3.85, vNiche + 0.72], d3 = [UF - 0.05, 3.05, vNiche], d4 = [UF - 0.05, 3.85, vNiche - 0.72];
    quad(d1, d4, d3, d2, C.stuccoRecess);
  }

  // =========================================================================
  // 5. NORTH COURTYARD ARCHED ENTRANCE PORTAL (Tower Lawn side, v = -6.87, u = +25.9)
  //    Upgraded in v2 to a true curved Spanish Revival round-arched portal!
  // =========================================================================
  {
    const UN = 25.90, VN = V_IN, PROJ = 0.60;
    // Lower brick plinth flanking the arch
    box(UN - 3.30, UN - 1.48, Y_FOOT, Y_PLINTH, VN - PROJ - 0.06, VN + 0.05, C.brick);
    box(UN + 1.48, UN + 3.30, Y_FOOT, Y_PLINTH, VN - PROJ - 0.06, VN + 0.05, C.brick);
    box(UN - 3.34, UN - 1.44, Y_PLINTH, Y_PLINTH + 0.14, VN - PROJ - 0.09, VN + 0.05, C.stone);
    box(UN + 1.44, UN + 3.34, Y_PLINTH, Y_PLINTH + 0.14, VN - PROJ - 0.09, VN + 0.05, C.stone);
    // True curved round-arched lower stucco wall (y = 0.6..5.5) + upper stucco facade (y = 5.5..Y_EAVE+0.35)
    archedPanelZ(VN - PROJ, PROJ + 0.08, UN, 6.5, 0.6, 5.55, 1.48, 2.85, C.stucco);
    box(UN - 3.25, UN + 3.25, 5.55, Y_EAVE + 0.35, VN - PROJ, VN + 0.08, C.stucco);
    // Terracotta pediment roof cap over the courtyard portal
    ridgeBeam([UN - 3.40, Y_EAVE + 0.35, VN - PROJ / 2], [UN, Y_EAVE + 1.18, VN - PROJ / 2], 0.78, 0.20, C.roofRidge);
    ridgeBeam([UN + 3.40, Y_EAVE + 0.35, VN - PROJ / 2], [UN, Y_EAVE + 1.18, VN - PROJ / 2], 0.78, 0.20, C.roofRidge);
    tri([UN + 3.25, Y_EAVE + 0.32, VN - PROJ], [UN - 3.25, Y_EAVE + 0.32, VN - PROJ], [UN, Y_EAVE + 1.10, VN - PROJ], C.stucco);
    // Recessed arched vestibule & double doors (set clearly proud of main wing plinth coping at VN - 0.09)
    box(UN - 1.52, UN + 1.52, 0.55, 4.45, VN - 0.22, VN + 0.04, C.vestibule);
    box(UN - 1.25, UN + 1.25, 0.60, 3.65, VN - 0.26, VN - 0.16, C.iron);
    wallQuad('N', VN - 0.28, UN - 1.10, UN - 0.08, 0.80, 3.10, C.lobbyGlass);
    wallQuad('N', VN - 0.28, UN + 0.08, UN + 1.10, 0.80, 3.10, C.lobbyGlass);
    // Curved polychrome tile arch trim facing -v (north)
    const seg = 10, rIn = 1.48, rOut = 1.72;
    for (const sgn of [-1, 1]) {
      box(UN + sgn * rIn, UN + sgn * rOut, 0.60, 2.85, VN - PROJ - 0.05, VN - PROJ + 0.06, C.tileTeal);
    }
    for (let i = 0; i < seg; i++) {
      const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
      const u0i = UN + Math.cos(a0) * rIn, y0i = 2.85 + Math.sin(a0) * rIn;
      const u1i = UN + Math.cos(a1) * rIn, y1i = 2.85 + Math.sin(a1) * rIn;
      const u0o = UN + Math.cos(a0) * rOut, y0o = 2.85 + Math.sin(a0) * rOut;
      const u1o = UN + Math.cos(a1) * rOut, y1o = 2.85 + Math.sin(a1) * rOut;
      // Normal facing -v (north): CCW viewed from -v goes u1 -> u0
      quad([u1i, y1i, VN - PROJ - 0.05], [u0i, y0i, VN - PROJ - 0.05], [u0o, y0o, VN - PROJ - 0.05], [u1o, y1o, VN - PROJ - 0.05], i % 2 ? C.tileTeal : C.brick);
    }
    // Brick & concrete steps leading down onto Tower Lawn walkway
    box(UN - 1.85, UN + 1.85, Y_FOOT, 0.58, VN - PROJ - 1.15, VN + 0.02, C.brick);
    box(UN - 2.05, UN + 2.05, Y_FOOT, 0.28, VN - PROJ - 1.85, VN - PROJ - 1.15, C.concrete);
    // Paired 2nd-story windows above the courtyard portal
    addWindow('N', VN - PROJ, UN - 1.15, 6.15, 8.95, 1.65);
    addWindow('N', VN - PROJ, UN + 1.15, 6.15, 8.95, 1.65);
    for (const sgn of [-1, 1]) {
      box(UN + sgn * 2.15 - 0.12, UN + sgn * 2.15 + 0.12, 3.05, 3.55, VN - PROJ - 0.34, VN - PROJ, C.iron);
    }
  }

  // =========================================================================
  // 6. SOUTH PROJECTING AUDITORIUM PAVILION FACADE (San Salvador side, v = +21.22)
  // =========================================================================
  {
    const US = U_SP_C;
    const VS = V_SP2;
    for (const du of [-3.6, 0, 3.6]) {
      const wu = US + du;
      addWindow('S', VS, wu, 6.05, 9.05, 2.20);
      box(wu - 1.24, wu + 1.24, 9.05, 9.32, VS - 0.02, VS + 0.12, C.brick);
      if (du === 0) {
        // Curved Spanish Revival arched portal facing south (+v)
        const pProj = 0.42;
        archedPanelZ(VS - 0.04, pProj + 0.04, wu, 4.2, 0.55, 5.45, 1.48, 2.85, C.stucco);
        box(wu - 1.52, wu + 1.52, 0.50, 4.42, VS + 0.02, VS + 0.16, C.vestibule);
        box(wu - 1.25, wu + 1.25, 0.55, 3.65, VS + 0.12, VS + 0.20, C.iron);
        wallQuad('S', VS + 0.21, wu - 1.10, wu - 0.08, 0.75, 3.15, C.lobbyGlass);
        wallQuad('S', VS + 0.21, wu + 0.08, wu + 1.10, 0.75, 3.15, C.lobbyGlass);
        const seg = 10, rIn = 1.48, rOut = 1.72;
        for (const sgn of [-1, 1]) {
          box(wu + sgn * rIn, wu + sgn * rOut, 0.55, 2.85, VS + pProj - 0.04, VS + pProj + 0.05, C.brick);
        }
        for (let i = 0; i < seg; i++) {
          const a0 = Math.PI - (i / seg) * Math.PI, a1 = Math.PI - ((i + 1) / seg) * Math.PI;
          const u0i = wu + Math.cos(a0) * rIn, y0i = 2.85 + Math.sin(a0) * rIn;
          const u1i = wu + Math.cos(a1) * rIn, y1i = 2.85 + Math.sin(a1) * rIn;
          const u0o = wu + Math.cos(a0) * rOut, y0o = 2.85 + Math.sin(a0) * rOut;
          const u1o = wu + Math.cos(a1) * rOut, y1o = 2.85 + Math.sin(a1) * rOut;
          quad([u0i, y0i, VS + pProj + 0.05], [u1i, y1i, VS + pProj + 0.05], [u1o, y1o, VS + pProj + 0.05], [u0o, y0o, VS + pProj + 0.05], i % 2 ? C.brick : C.tileTeal);
        }
        box(wu - 1.90, wu + 1.90, Y_FOOT, 0.52, VS, VS + 1.15, C.brick);
        box(wu - 2.10, wu + 2.10, Y_FOOT, 0.25, VS + 1.15, VS + 1.85, C.concrete);
      } else {
        addWindow('S', VS, wu, 1.85, 4.72, 2.20);
      }
    }
    addWindow('W', U_SP0, 18.2, 1.85, 4.72, 2.10);
    addWindow('W', U_SP0, 18.2, 6.20, 9.00, 2.10);
    addWindow('E', U_SP1, 18.2, 1.85, 4.72, 2.10);
    addWindow('E', U_SP1, 18.2, 6.20, 9.00, 2.10);
  }

  // =========================================================================
  // 7. ARCHITECTURAL CORNER PILASTERS
  // =========================================================================
  const pilaster = (u, v, h = Y_EAVE) => {
    box(u - 0.26, u + 0.26, Y_PLINTH + 0.14, h - 0.30, v - 0.26, v + 0.26, C.stuccoRecess);
  };
  for (const [pu, pv, ph] of [
    [U_WEST, V_SOUTH, Y_EAVE], [U_EAST, V_SOUTH, Y_EAVE], [U_EAST, V_IN, Y_EAVE],
    [U_WEST, V_NORTH_W, Y_EAVE], [U_IN, V_IN, Y_EAVE],
    [U_NW0, V_NORTH_TIP, Y_EAVE_N], [U_NW1, V_NORTH_TIP, Y_EAVE_N],
    [U_SP0, V_SP1, Y_EAVE + 0.12], [U_SP1, V_SP1, Y_EAVE + 0.12],
  ]) pilaster(pu, pv, ph);

  // Merge all parts into ONE non-indexed geometry sharing the single landmark material (1 draw call!)
  const geo = mergeGeometries(parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    ni.deleteAttribute('uv');
    ni.deleteAttribute('normal');
    return ni;
  }));
  geo.scale(1, (building.h || 12.4) / 12.4, 1); // drawn for h = 12.4: keeps the roof level when the pad moves
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -axisAng;
  return mesh;
}

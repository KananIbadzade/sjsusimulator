// landmarks/engineering.js: Charles W. Davidson College of Engineering (ENG, OSM r22601).
//
// Built from real ground-level photos of SJSU's Engineering complex (1988 southeast addition + 1963 north/west
// concrete & sun-shade wings around the central Engineering Courtyard) mapped directly onto the two-ring OSM
// footprint (outer ring + inner courtyard hole) in the building's native campus-grid frame (~ -30.5 deg).
// Merged into a single vertex-colored mesh sharing solidMaterial() (1 draw call, well under 20k triangles).

export default function engineeringBuilding({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;

  // Compute dominant campus-grid orientation from the longest outer edge (along E. San Fernando St).
  const outerW = building.rings[0];
  let bestL = 0, theta = -0.5321;
  for (let i = 0; i < outerW.length; i++) {
    const a = outerW[i], b = outerW[(i + 1) % outerW.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L > bestL) { bestL = L; theta = Math.atan2(dz, dx); }
  }
  const cosT = Math.cos(theta), sinT = Math.sin(theta);
  // Transform world (x, z) -> local building grid (u ENE, v SSE) and back.
  const toUV = ([wx, wz]) => {
    const dx = wx - cx, dz = wz - cz;
    return [dx * cosT + dz * sinT, -dx * sinT + dz * cosT];
  };
  const toWorld = (u, v) => [cx + u * cosT - v * sinT, cz + u * sinT + v * cosT];
  const groundY = (u, v) => {
    const [wx, wz] = toWorld(u, v);
    return heightAt(wx, wz) - y0;
  };

  // Palette derived directly from ground-level photos of SJSU Engineering + natural daylight look.js.
  const C = {
    tile: '#cfc6be',        // warm light-taupe ceramic grid tile (1988 rotunda, tower, south/east wings)
    tileDark: '#b8aea5',    // shaded reveal / score line / inner pier return tile
    tileCrown: '#e6e0da',   // lighter pale cream upper crown band on rotunda & tower
    white: '#f0eee8',       // crisp off-white colonnade columns, mullions, spandrels, attic parapet
    whiteShade: '#dbd8d0',  // soffits & shaded white trim
    conc: '#d5d0c7',        // warm light California architectural concrete (1963 north/west/east wings)
    concRib: '#c5bfb5',     // vertical concrete pilasters & coping trim
    louver: '#e5e1d8',      // light precast horizontal sun-shade louvers / eyebrows
    base: '#b6b1a8',        // raw concrete foundation plinth & planter walls
    glassTeal: '#467c80',   // blue-green tinted vision glass (1988 addition & rotunda windows)
    glassMint: '#71a59e',   // sunlit seafoam/mint-teal spandrel glass (south colonnade curtain wall)
    glassDeep: '#335b63',   // shaded colonnade / portico glass
    glassDark: '#34525e',   // recessed ribbon window glass (1963 wings & shadowed entries)
    glassBlock: '#8eb3b0',  // gridded glass-block window in rotunda front notch
    roof: '#a3a4a0',        // flat roof membrane
    mech: '#c6c2ba',        // rooftop mechanical penthouses
    vent: '#495158',        // mechanical louver grilles & exhaust vents
    shrubA: '#4c7e3b',      // natural planter & tree foliage
    shrubB: '#5e9246',      // sunlit foliage accent
    trunk: '#755d47',       // courtyard tree trunks
    spartanBlue: '#1f64a6', // outdoor campus tables/benches seen in SJSU Engineering photos
    wood: '#8b6848',        // courtyard bench slats
    metal: '#4e555c',       // dark door mullions & nameplate rail
  };

  const parts = [];
  const push = (geo, col) => parts.push(paint(geo, col, col === C.glassDeep || col === C.glassDark ? 0.38 : 0));

  // Helper: axis-aligned box in local (u, y, v) coordinates, given exact bounds [u0,u1], [yA,yB], [v0,v1].
  const box = (u0, u1, yA, yB, v0, v1, col) => {
    const w = u1 - u0, h = yB - yA, d = v1 - v0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    push(new THREE.BoxGeometry(w, h, d).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col);
  };

  // Helper: vertical cylinder centered at (u, v) from yA to yB.
  const cyl = (u, v, r, yA, yB, seg, col) => {
    const h = yB - yA;
    if (h <= 0.005) return;
    push(new THREE.CylinderGeometry(r, r, h, seg, 1).translate(u, (yA + yB) / 2, v), col);
  };

  // Helper: partial cylindrical shell (arc from a0 to a1 in radians; angle 0 = +v south, +PI/2 = +u east).
  function arcWall(cu, cv, rOut, rIn, yA, yB, a0, a1, seg, col) {
    const shape = new THREE.Shape();
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (a1 - a0) * (i / seg);
      const x = cu + Math.sin(a) * rOut, y = -(cv + Math.cos(a) * rOut);
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    if (rIn > 0.05) {
      for (let i = seg; i >= 0; i--) {
        const a = a0 + (a1 - a0) * (i / seg);
        shape.lineTo(cu + Math.sin(a) * rIn, -(cv + Math.cos(a) * rIn));
      }
    } else {
      shape.lineTo(cu, -cv);
    }
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col);
  }

  // Helper: extrude a 2D footprint in (u, v) with optional holes from yA to yB.
  function extrudeRings(ringsUV, yA, yB, col) {
    const shape = new THREE.Shape();
    ringsUV[0].forEach(([u, v], i) => { if (i === 0) shape.moveTo(u, -v); else shape.lineTo(u, -v); });
    shape.closePath();
    for (let k = 1; k < ringsUV.length; k++) {
      const hole = new THREE.Path();
      ringsUV[k].forEach(([u, v], i) => { if (i === 0) hole.moveTo(u, -v); else hole.lineTo(u, -v); });
      hole.closePath();
      shape.holes.push(hole);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col);
  }

  // ============================================================================
  // 1. EXACT TWO-RING FOUNDATION PLINTH (respects outer ring + courtyard hole)
  // ============================================================================
  const ringsUV = building.rings.map(r => r.map(toUV));
  const FOOT = -1.15; // deepest terrain corner is ~ -0.85 m below building.base
  extrudeRings(ringsUV, FOOT, 0.25, C.base);

  // ============================================================================
  // 2. MULTI-WING STRUCTURAL MASSING (cleanly partitioned around the courtyard)
  //    Heights calibrated against people & proportions in real SJSU photos:
  //    - 1963 North / West / North-East concrete wings: 13.4 m (+ 0.65 m parapet)
  //    - 1988 Modern South / South-East addition wings: 15.8 m
  //    - Iconic Southeast Cylindrical Rotunda: 17.8 m
  //    - Tall Entry / Stair Tower east of Rotunda: 20.4 m
  // ============================================================================
  const H_OLD = 13.4;
  const H_MOD = 15.8;
  const H_ROT = 17.8;
  const H_TOW = 20.4;

  // Flat roof slab with crisp raised parapet around a rectangular wing.
  function wingBlock(u0, u1, v0, v1, h, wallCol, capCol, openSides = '') {
    const par = 0.65, pt = 0.55;
    box(u0, u1, 0.25, h, v0, v1, wallCol);
    box(u0 + 0.1, u1 - 0.1, h, h + 0.08, v0 + 0.1, v1 - 0.1, C.roof);
    if (!openSides.includes('N')) box(u0, u1, h, h + par, v0, v0 + pt, capCol);
    if (!openSides.includes('S')) box(u0, u1, h, h + par, v1 - pt, v1, capCol);
    if (!openSides.includes('W')) box(u0, u0 + pt, h, h + par, v0 + (openSides.includes('N') ? 0 : pt), v1 - (openSides.includes('S') ? 0 : pt), capCol);
    if (!openSides.includes('E')) box(u1 - pt, u1, h, h + par, v0 + (openSides.includes('N') ? 0 : pt), v1 - (openSides.includes('S') ? 0 : pt), capCol);
  }

  // --- A. 1963 North Wing (along E. San Fernando St, v = -56.2 .. -26.8) ---
  wingBlock(-50.7, 53.0, -56.2, -40.7, H_OLD, C.conc, C.concRib, 'S');
  wingBlock(-50.7, 50.1, -40.7, -34.3, H_OLD, C.conc, C.concRib, 'NS');
  wingBlock(-50.7, 53.6, -34.3, -26.8, H_OLD, C.conc, C.concRib, 'NS');
  // North projecting stair / mechanical bay (vertices [2..5])
  wingBlock(28.3, 34.6, -59.3, -56.2, H_OLD + 1.1, C.concRib, C.louver, 'S');
  // Northwest corner stair/wing jog (vertices [0, 54..55])
  wingBlock(-54.2, -50.7, -50.3, -42.9, H_OLD, C.conc, C.concRib, 'E');

  // --- B. 1963 West Wing (along 7th St, west of courtyard, v = -26.8 .. +27.3) ---
  wingBlock(-52.6, -31.3, -26.8, 27.3, H_OLD, C.conc, C.concRib, 'NS');
  // West stair/entry projection (vertices [47..49])
  wingBlock(-54.6, -52.6, 19.7, 27.2, H_OLD, C.concRib, C.louver, 'E');
  // West connector past courtyard jog (v = 27.3 .. 29.7, u = -55.1 .. -44.5)
  wingBlock(-55.1, -44.5, 27.3, 29.7, H_OLD, C.conc, C.concRib, 'NS');

  // --- C. 1963 North-East Wing (east of courtyard, v = -26.8 .. +21.0) ---
  wingBlock(6.6, 53.8, -26.8, 21.0, H_OLD, C.conc, C.concRib, 'NS');

  // --- D. 1988 Modern East-South Transition & Core (v = +21.0 .. +48.5) ---
  wingBlock(22.5, 53.9, 21.0, 29.7, H_MOD - 0.5, C.tile, C.tileCrown, 'S');
  wingBlock(19.6, 53.9, 29.7, 48.5, H_MOD - 0.5, C.tile, C.tileCrown, 'W');
  wingBlock(19.6, 38.6, 48.5, 54.3, H_MOD - 0.5, C.tile, C.tileCrown, 'NSW');
  // Secondary stepped stairwell mass behind the tall tower (visible on far right of wiki_davidson_eng.jpg!)
  wingBlock(51.4, 53.9, 45.2, 49.4, H_TOW - 2.6, C.tileDark, C.tile, 'SW');

  // --- E. 1988 South Double-Height Colonnade & Curtain-Wall Wing (u = -20.2 .. +19.6, v = 29.7 .. 54.3) ---
  // Floors 1-2 recessed back to v = 51.2 behind the iconic white cylindrical colonnade!
  box(-20.2, 19.6, 0.25, 7.2, 29.7, 51.2, C.white);
  // Floors 3-4 + attic cantilever cleanly to v = 54.3 over the colonnade
  box(-20.2, 19.6, 7.2, H_MOD, 29.7, 54.3, C.white);
  // Shaded soffit under the cantilevered colonnade ceiling
  box(-15.0, 19.6, 7.05, 7.22, 51.2, 54.25, C.whiteShade);
  // Roof membrane & crisp continuous white parapets on South Modern Wing
  box(-20.1, 19.5, H_MOD, H_MOD + 0.08, 29.8, 54.2, C.roof);
  box(-20.2, 19.6, H_MOD, H_MOD + 0.55, 29.7, 30.25, C.white);
  box(-20.2, 19.6, H_MOD, H_MOD + 0.55, 53.75, 54.3, C.white);

  // --- F. 1988 Southwest Ceramic-Tile Wing (u = -55.1 .. -20.2, v = 29.7 .. 54.3 + projecting block to 64.1) ---
  wingBlock(-55.1, -20.2, 29.7, 54.3, H_MOD, C.tile, C.white, 'E');
  wingBlock(-55.8, -55.1, 31.4, 52.5, H_MOD, C.tile, C.tileCrown, 'E');
  wingBlock(-39.7, -20.2, 54.3, 64.1, H_MOD - 0.4, C.tile, C.tileCrown, 'N');

  // ============================================================================
  // 3. ICONIC SOUTHEAST CYLINDRICAL ROTUNDA (from all 5 real photos!)
  //    Center (u = 29.0, v = 54.3), radius = 9.15 m, height = 17.8 m
  // ============================================================================
  const rotU = 29.0, rotV = 54.3, rotR = 9.15;
  const PI = Math.PI;

  // Inner recessed curved ground + 2nd floor core behind the 4 piers
  arcWall(rotU, rotV, 7.35, 0, 0.25, 3.45, -PI / 2, PI / 2, 16, C.glassDeep);   // recessed ground-floor glass lobby
  arcWall(rotU, rotV, 8.20, 7.2, 3.40, 4.80, -PI / 2, PI / 2, 16, C.white);     // signature curved white spandrel band!
  arcWall(rotU, rotV, 7.65, 0, 4.80, 6.70, -PI / 2, PI / 2, 16, C.glassTeal);   // recessed 2nd-floor continuous ribbon glass
  arcWall(rotU, rotV, 9.05, 7.2, 6.70, 7.30, -PI / 2, PI / 2, 16, C.tileDark);  // portico soffit / lintel ring

  // Ground-floor glass entry mullions & horizontal transom bar inside the portico
  for (const ang of [-0.95, -0.58, -0.22, 0.22, 0.58, 0.95]) {
    const mu = rotU + Math.sin(ang) * 7.42, mv = rotV + Math.cos(ang) * 7.42;
    box(mu - 0.08, mu + 0.08, 0.25, 3.42, mv - 0.08, mv + 0.08, C.whiteShade);
  }
  arcWall(rotU, rotV, 7.46, 7.32, 2.35, 2.50, -1.15, 1.15, 12, C.whiteShade);

  // 4 heavy radial square tile-clad portico piers flush with the drum outer rim (exact photo silhouette!)
  for (const ang of [-1.22, -0.44, 0.44, 1.22]) {
    const pu = rotU + Math.sin(ang) * 8.55, pv = rotV + Math.cos(ang) * 8.55;
    const g = new THREE.BoxGeometry(1.18, 7.25, 1.32);
    g.rotateY(ang);
    g.translate(pu, 0.25 + 7.25 / 2, pv);
    push(g, C.tile);
  }

  // Main upper curved ceramic-tile drum (y = 7.25 .. 11.20 full arc, then split around central front notch!)
  arcWall(rotU, rotV, rotR, 0, 7.25, 11.25, -PI / 2, PI / 2, 18, C.tile);
  // Subtle horizontal ceramic-tile score bands (echoing the architectural grid courses in photos)
  for (const by of [7.30, 8.60, 11.15]) {
    arcWall(rotU, rotV, rotR + 0.035, rotR - 0.02, by, by + 0.09, -PI / 2, PI / 2, 18, C.tileDark);
  }
  const notchA = 0.20;
  for (const by of [13.30, 15.30]) {
    arcWall(rotU, rotV, rotR + 0.035, rotR - 0.02, by, by + 0.09, -PI / 2, -notchA - 0.11, 7, C.tileDark);
    arcWall(rotU, rotV, rotR + 0.035, rotR - 0.02, by, by + 0.09, notchA + 0.11, PI / 2, 7, C.tileDark);
  }

  // Upper drum (y = 11.25 .. 17.8 m) with the signature central vertical notch & cream vertical frame!
  // Solid inner core capping the cylinder cleanly up to roof level (prevents any top gap!)
  arcWall(rotU, rotV, 7.90, 0, 11.20, H_ROT - 0.45, -PI / 2, PI / 2, 16, C.tileCrown);
  // Left & right outer curved drum walls flanking the central notch
  arcWall(rotU, rotV, rotR, 7.80, 11.25, 15.35, -PI / 2, -notchA, 8, C.tile);
  arcWall(rotU, rotV, rotR, 7.80, 11.25, 15.35, notchA, PI / 2, 8, C.tile);
  // Lighter pale-cream upper crown band (y = 15.35 .. 17.8 m, unmistakable in all 5 photos!)
  arcWall(rotU, rotV, rotR + 0.03, 7.80, 15.35, H_ROT, -PI / 2, -notchA, 8, C.tileCrown);
  arcWall(rotU, rotV, rotR + 0.03, 7.80, 15.35, H_ROT, notchA, PI / 2, 8, C.tileCrown);
  // Cream vertical side pilasters framing the central notch (clearly visible in wiki_sjsu_engineering.jpg!)
  arcWall(rotU, rotV, rotR + 0.04, 7.85, 11.25, H_ROT, -notchA - 0.11, -notchA, 2, C.tileCrown);
  arcWall(rotU, rotV, rotR + 0.04, 7.85, 11.25, H_ROT, notchA, notchA + 0.11, 2, C.tileCrown);
  // Recessed gridded square glass-block window inside the central notch
  box(rotU - 1.45, rotU + 1.45, 11.75, 14.35, rotV + 7.80, rotV + 8.05, C.glassBlock);
  for (const gx of [-0.5, 0.0, 0.5]) box(rotU + gx - 0.05, rotU + gx + 0.05, 11.75, 14.35, rotV + 8.04, rotV + 8.12, C.white);
  for (const gy of [12.6, 13.5]) box(rotU - 1.45, rotU + 1.45, gy - 0.05, gy + 0.05, rotV + 8.04, rotV + 8.12, C.white);
  // Recessed shadow lintel inside the top of the notch
  box(rotU - 1.85, rotU + 1.85, 14.35, 15.35, rotV + 7.85, rotV + 8.20, C.tileDark);
  // Clean flat roof membrane inside the rotunda crown parapet
  arcWall(rotU, rotV, rotR - 0.45, 0, H_ROT - 0.48, H_ROT - 0.34, -PI / 2, PI / 2, 16, C.roof);

  // Level 3: 7 crisp punched square teal windows wrapping the curved drum (flush reveal + recessed pane!)
  for (let i = 0; i < 7; i++) {
    const ang = -1.26 + i * (2.52 / 6);
    const wu = rotU + Math.sin(ang) * (rotR - 0.02);
    const wv = rotV + Math.cos(ang) * (rotR - 0.02);
    const frame = new THREE.BoxGeometry(1.94, 2.02, 0.14);
    frame.rotateY(ang);
    frame.translate(wu, 9.75, wv);
    push(frame, C.tileDark);
    const pane = new THREE.BoxGeometry(1.68, 1.78, 0.18);
    pane.rotateY(ang);
    pane.translate(wu, 9.75, wv);
    push(pane, C.glassTeal);
  }

  // Slight western wing fin visible behind left edge of rotunda in wiki_davidson_eng.jpg
  box(19.3, 20.1, 7.2, 16.8, 53.8, 56.0, C.tileCrown);

  // ============================================================================
  // 4. FULL-HEIGHT GLASS LINK SLOT & TALL RECTANGULAR ENTRY/STAIR TOWER
  //    Directly from wiki_davidson_eng.jpg, wiki_sjsu_engineering.jpg & sjsu_engineering_building.png
  // ============================================================================
  box(38.5, 42.0, 0.25, 15.4, 49.8, 50.45, C.glassTeal);
  box(38.5, 42.0, 15.4, 16.2, 49.6, 50.55, C.tile);
  for (let y = 1.8; y <= 14.6; y += 1.4) {
    box(38.55, 41.95, y, y + 0.11, 50.43, 50.55, C.white);
  }
  box(40.18, 40.32, 0.25, 15.4, 50.43, 50.55, C.white);

  // Tall Rectangular Entry / Stair Tower Block (u = 41.9 .. 51.9, v = 48.5 .. 54.2, H = 20.4 m!)
  box(41.9, 51.9, 0.25, H_TOW - 2.6, 48.5, 54.2, C.tile);
  box(41.9, 51.9, H_TOW - 2.6, H_TOW, 48.5, 54.2, C.tileCrown);
  box(42.3, 51.5, H_TOW - 0.16, H_TOW + 0.04, 48.9, 53.8, C.roof);
  // Subtle horizontal tile courses wrapping both south (+v) and east (+u) faces
  for (const ty of [4.2, 8.4, 12.6, 16.8]) {
    box(41.86, 51.94, ty, ty + 0.08, 54.18, 54.25, C.tileDark);
    box(51.88, 51.95, ty, ty + 0.08, 48.48, 54.24, C.tileDark);
  }
  // Signature vertical stack of 3 square blue-green windows near the west edge of the tower front!
  for (const wy of [4.8, 9.0, 13.2]) {
    box(42.95, 44.85, wy, wy + 1.92, 54.14, 54.26, C.tileDark);
    box(43.10, 44.70, wy + 0.14, wy + 1.78, 54.18, 54.30, C.glassTeal);
  }
  // Architectural nameplate lines ("CHARLES W. DAVIDSON / COLLEGE OF ENGINEERING")
  box(43.0, 47.4, 2.74, 2.88, 54.20, 54.28, C.metal);
  box(43.0, 48.0, 2.42, 2.56, 54.20, 54.28, C.metal);

  // Low concrete planter box with green shrubs in front of the tower (seen in wiki_davidson_eng.jpg & sjsu_engineering_building.png!)
  const plGround = Math.min(groundY(43, 56.5), groundY(51, 56.5));
  box(41.6, 52.2, plGround - 0.35, plGround + 0.96, 55.2, 57.6, C.base);
  box(42.0, 51.8, plGround + 0.86, plGround + 1.05, 55.5, 57.3, '#5c5044');
  for (let i = 0; i < 6; i++) {
    const su = 42.8 + i * 1.65;
    const sr = 0.65 + (i % 2) * 0.18;
    push(new THREE.DodecahedronGeometry(sr, 0).scale(1.15, 0.72, 1.0).translate(su, plGround + 1.32, 56.4 + (i % 2 ? 0.15 : -0.15)), i % 2 ? C.shrubB : C.shrubA);
  }

  // ============================================================================
  // 5. SOUTH DOUBLE-HEIGHT WHITE COLONNADE & MINT-TEAL CURTAIN WALL
  //    Directly from sjsu_map_eng.jpg & sjsu_eng_tour.jpg!
  //    Upper 3rd/4th floor curtain wall spans FULL WIDTH u = -20.0 .. +19.6 (even over the curved vestibule!)
  // ============================================================================
  // 8 slender white cylindrical columns standing proud along v = 53.75 (0 .. 7.15 m)
  for (let i = 0; i < 8; i++) {
    const cu = -13.0 + i * (30.8 / 7);
    cyl(cu, 53.75, 0.34, FOOT + 0.4, 7.15, 10, C.white);
    cyl(cu, 53.75, 0.39, 0.0, 0.26, 10, C.base);
  }

  // Recessed ground-floor storefront glass (y = 0.25 .. 3.35) + crisp white framing at v = 51.2
  box(-15.0, 19.6, 0.30, 3.35, 51.15, 51.28, C.glassDeep);
  for (let u = -14.8; u <= 19.65; u += 2.15) {
    box(u - 0.07, u + 0.07, 0.25, 3.35, 51.22, 51.34, C.white);
  }
  box(-15.0, 19.6, 0.95, 1.07, 51.22, 51.34, C.white);
  box(-15.0, 19.6, 2.55, 2.67, 51.22, 51.34, C.white);

  // Recessed 2nd-floor crisp white spandrel panel band with subtle vertical panel seams (y = 3.35 .. 4.78)
  box(-15.0, 19.6, 3.35, 4.78, 51.18, 51.40, C.white);
  for (let u = -13.0; u <= 18.0; u += 4.4) {
    box(u - 0.03, u + 0.03, 3.35, 4.78, 51.38, 51.44, C.whiteShade);
  }
  // Recessed 2nd-floor continuous teal ribbon window (y = 4.78 .. 6.62)
  box(-15.0, 19.6, 4.78, 6.62, 51.15, 51.28, C.glassTeal);
  for (let u = -14.8; u <= 19.65; u += 2.15) {
    box(u - 0.06, u + 0.06, 4.78, 6.62, 51.22, 51.32, C.whiteShade);
  }

  // Crisp white architrave beam above columns (y = 6.62 .. 7.45, flush at v = 54.3)
  box(-20.2, 19.6, 6.62, 7.45, 54.05, 54.38, C.white);

  // 3rd & 4th Floor Signature Mint-Teal Gridded Curtain Wall (FULL WIDTH u = -20.1 .. +19.6, y = 7.45 .. 14.05!)
  const cwTiers = [
    [7.45, 8.95, C.glassMint],
    [8.95, 10.65, C.glassTeal],
    [10.65, 12.20, C.glassMint],
    [12.20, 14.05, C.glassTeal],
  ];
  for (const [ya, yb, col] of cwTiers) {
    box(-20.1, 19.6, ya, yb, 54.22, 54.34, col);
  }
  // Crisp white orthogonal curtain-wall mullion grid (18 bays across 39.7 m + 5 horizontal transoms)
  for (let i = 0; i <= 18; i++) {
    const mu = -20.1 + i * (39.7 / 18);
    box(mu - 0.08, mu + 0.08, 7.42, 14.08, 54.32, 54.45, C.white);
  }
  for (const my of [7.45, 8.95, 10.65, 12.20, 14.05]) {
    box(-20.15, 19.65, my - 0.075, my + 0.075, 54.32, 54.45, C.white);
  }
  // Tall crisp off-white attic parapet fascia above the curtain wall (y = 14.05 .. 15.8)
  box(-20.2, 19.65, 14.05, H_MOD, 54.25, 54.40, C.white);

  // ============================================================================
  // 6. CURVED HALF-CYLINDER GLASS CORNER VESTIBULE (left foreground of sjsu_map_eng.jpg!)
  //    Smooth 2-story half-cylinder protruding along +v right beside the warm-taupe tile wing (u = -20.2)
  // ============================================================================
  const vestU = -17.6, vestV = 58.6, vestR = 2.65;
  // Clean back neck connecting half-cylinder to the south wing wall (recessed inside the curve diameter!)
  box(vestU - vestR, vestU + vestR, 0.25, 4.75, 54.3, vestV, C.glassTeal);
  box(vestU - vestR - 0.04, vestU + vestR + 0.04, 4.75, 7.55, 54.3, vestV, C.white);
  // Curved front half-cylinder glass lobby (y = 0.25 .. 4.75)
  arcWall(vestU, vestV, vestR, 0, 0.25, 4.75, -PI / 2, PI / 2, 12, C.glassTeal);
  // Crisp white sill, horizontal transom, and vertical mullions wrapping the curved glass
  arcWall(vestU, vestV, vestR + 0.06, vestR - 0.05, 0.25, 0.45, -PI / 2, PI / 2, 12, C.white);
  arcWall(vestU, vestV, vestR + 0.06, vestR - 0.05, 2.55, 2.70, -PI / 2, PI / 2, 12, C.white);
  for (let i = 0; i <= 6; i++) {
    const a = -PI / 2 + i * (PI / 6);
    const mu = vestU + Math.sin(a) * (vestR + 0.04), mv = vestV + Math.cos(a) * (vestR + 0.04);
    box(mu - 0.065, mu + 0.065, 0.25, 4.75, mv - 0.065, mv + 0.065, C.white);
  }
  // Smooth crisp white curved upper drum parapet (y = 4.75 .. 7.55)
  arcWall(vestU, vestV, vestR + 0.07, 0, 4.75, 7.55, -PI / 2, PI / 2, 12, C.white);

  // ============================================================================
  // 7. EAST MODERN WING FACADE (right side of sjsu_engineering_building.png!)
  //    u = 53.9, v = 29.7 .. 48.5, height = 15.3 m
  // ============================================================================
  box(53.85, 54.05, 0.30, 3.60, 30.8, 47.4, C.glassDeep);
  for (const pv of [30.2, 36.2, 42.2, 48.0]) {
    box(53.85, 54.55, 0.25, 14.9, pv - 0.65, pv + 0.65, C.tile);
  }
  box(53.85, 54.15, 3.8, 13.5, 30.8, 47.4, C.glassTeal);
  for (let v = 32.0; v <= 46.5; v += 2.0) {
    box(54.12, 54.24, 3.8, 13.5, v - 0.06, v + 0.06, C.white);
  }
  for (const y of [3.8, 5.4, 7.0, 8.6, 10.2, 11.8, 13.5]) {
    box(54.12, 54.24, y - 0.06, y + 0.06, 30.8, 47.4, C.white);
  }
  box(53.85, 54.55, 13.5, H_MOD - 0.5, 29.7, 48.5, C.tileCrown);

  // ============================================================================
  // 8. REUSABLE ARCHITECTURAL FACADE HELPERS (ribbon windows, horizontal sun-shade
  //    louvers/fins, vertical structural pilasters, mullions, and entry portals)
  // ============================================================================
  function addConcreteFacade(axis, pos, dir, a0, a1, floors, glassCol, pilasterStep, hasLouvers = true) {
    const out = (d) => pos + dir * d;
    const span = a1 - a0;
    if (span < 4) return;
    const m0 = a0 + 1.2, m1 = a1 - 1.2;

    const count = Math.max(2, Math.round((m1 - m0) / pilasterStep));
    const step = (m1 - m0) / count;

    for (const [ya, yb] of floors) {
      if (axis === 'v') {
        const va = Math.min(out(0.02), out(0.14)), vb = Math.max(out(0.02), out(0.14));
        box(m0, m1, ya, yb, va, vb, glassCol);
        const sa = Math.min(out(0.02), out(0.20)), sb = Math.max(out(0.02), out(0.20));
        box(m0, m1, ya - 0.14, ya + 0.02, sa, sb, C.concRib);
        // Subtle mid-bay window mullion divider for architectural scale
        const ma = Math.min(out(0.12), out(0.19)), mb = Math.max(out(0.12), out(0.19));
        for (let i = 0; i < count; i++) {
          const mid = m0 + (i + 0.5) * step;
          box(mid - 0.05, mid + 0.05, ya, yb, ma, mb, C.whiteShade);
        }
        if (hasLouvers) {
          const la = Math.min(out(0.02), out(0.64)), lb = Math.max(out(0.02), out(0.64));
          box(m0 - 0.2, m1 + 0.2, yb, yb + 0.19, la, lb, C.louver);
        }
      } else {
        const ua = Math.min(out(0.02), out(0.14)), ub = Math.max(out(0.02), out(0.14));
        box(ua, ub, ya, yb, m0, m1, glassCol);
        const sa = Math.min(out(0.02), out(0.20)), sb = Math.max(out(0.02), out(0.20));
        box(sa, sb, ya - 0.14, ya + 0.02, m0, m1, C.concRib);
        const ma = Math.min(out(0.12), out(0.19)), mb = Math.max(out(0.12), out(0.19));
        for (let i = 0; i < count; i++) {
          const mid = m0 + (i + 0.5) * step;
          box(ma, mb, ya, yb, mid - 0.05, mid + 0.05, C.whiteShade);
        }
        if (hasLouvers) {
          const la = Math.min(out(0.02), out(0.64)), lb = Math.max(out(0.02), out(0.64));
          box(la, lb, yb, yb + 0.19, m0 - 0.2, m1 + 0.2, C.louver);
        }
      }
    }

    // Vertical structural concrete pilasters dividing the facade into crisp bays
    const yTop = floors[floors.length - 1][1] + 0.45;
    for (let i = 0; i <= count; i++) {
      const p = m0 + i * step;
      if (axis === 'v') {
        const pa = Math.min(out(0.02), out(0.34)), pb = Math.max(out(0.02), out(0.34));
        box(p - 0.22, p + 0.22, 0.25, yTop, pa, pb, C.concRib);
      } else {
        const pa = Math.min(out(0.02), out(0.34)), pb = Math.max(out(0.02), out(0.34));
        box(pa, pb, 0.25, yTop, p - 0.22, p + 0.22, C.concRib);
      }
    }
  }

  function addEntryPortal(axis, pos, dir, center, width, height) {
    const out = (d) => pos + dir * d;
    const a0 = center - width / 2, a1 = center + width / 2;
    if (axis === 'v') {
      const ga = Math.min(out(0.02), out(0.18)), gb = Math.max(out(0.02), out(0.18));
      const ca = Math.min(out(0.02), out(2.05)), cb = Math.max(out(0.02), out(2.05));
      const pa = Math.min(out(1.30), out(1.82)), pb = Math.max(out(1.30), out(1.82));
      box(a0 + 0.5, a1 - 0.5, 0.25, height - 0.35, ga, gb, C.glassDeep);
      box(a0 - 0.4, a1 + 0.4, height - 0.35, height + 0.28, ca, cb, C.white);
      box(a0 - 0.1, a0 + 0.45, 0.25, height - 0.35, pa, pb, C.concRib);
      box(a1 - 0.45, a1 + 0.1, 0.25, height - 0.35, pa, pb, C.concRib);
      box(center - 0.08, center + 0.08, 0.25, height - 0.35, ga, gb + 0.05, C.white);
    } else {
      const ga = Math.min(out(0.02), out(0.18)), gb = Math.max(out(0.02), out(0.18));
      const ca = Math.min(out(0.02), out(2.05)), cb = Math.max(out(0.02), out(2.05));
      const pa = Math.min(out(1.30), out(1.82)), pb = Math.max(out(1.30), out(1.82));
      box(ga, gb, 0.25, height - 0.35, a0 + 0.5, a1 - 0.5, C.glassDeep);
      box(ca, cb, height - 0.35, height + 0.28, a0 - 0.4, a1 + 0.4, C.white);
      box(pa, pb, 0.25, height - 0.35, a0 - 0.1, a0 + 0.45, C.concRib);
      box(pa, pb, 0.25, height - 0.35, a1 - 0.45, a1 + 0.1, C.concRib);
      box(ga, gb + 0.05, 0.25, height - 0.35, center - 0.08, center + 0.08, C.white);
    }
  }

  const oldFloors = [[1.3, 3.1], [4.9, 6.7], [8.5, 10.3], [11.5, 12.6]];
  const modFloors = [[1.2, 3.3], [4.8, 6.8], [8.5, 10.6], [12.1, 13.9]];

  // --- North Facade (along E. San Fernando St, v = -56.2, facing -v) ---
  addConcreteFacade('v', -56.2, -1, -50.2, 27.6, oldFloors, C.glassDark, 6.2, true);
  addConcreteFacade('v', -56.2, -1, 35.2, 52.4, oldFloors, C.glassDark, 5.8, true);
  addEntryPortal('v', -56.2, -1, -11.0, 9.5, 4.1);
  // North stair bay vertical glazing slot
  box(30.4, 32.5, 1.5, 13.0, -59.42, -59.28, C.glassTeal);
  for (const y of [3.8, 6.8, 9.8]) box(30.3, 32.6, y, y + 0.14, -59.46, -59.30, C.white);

  // NW corner stairwell vertical glazing slots & horizontal reveal bands (eliminates blank concrete faces!)
  box(-54.34, -54.18, 1.4, 12.4, -47.6, -45.5, C.glassTeal);
  for (const y of [3.4, 6.8, 10.2]) {
    box(-54.38, -54.20, y, y + 0.14, -47.7, -45.4, C.white);
    box(-54.28, -50.65, y, y + 0.10, -50.36, -50.28, C.concRib);
    box(-50.78, -50.68, y, y + 0.10, -56.25, -50.25, C.concRib);
  }
  box(-50.84, -50.68, 1.4, 12.4, -54.2, -52.2, C.glassTeal);
  for (const y of [3.4, 6.8, 10.2]) box(-50.88, -50.70, y, y + 0.14, -54.3, -52.1, C.white);

  // --- West Facade (along 7th St Paseo, u = -52.6 / -55.8, facing -u) ---
  addConcreteFacade('u', -52.6, -1, -42.2, 19.2, oldFloors, C.glassDark, 5.8, true);
  addEntryPortal('u', -52.6, -1, -11.5, 8.8, 4.0);
  // West stair projection vertical glazing slot (u = -54.6, v = 19.7 .. 27.2)
  box(-54.74, -54.58, 1.5, 12.2, 22.3, 24.5, C.glassTeal);
  for (const y of [3.8, 6.8, 9.8]) box(-54.78, -54.60, y, y + 0.14, 22.2, 24.6, C.white);

  // Southwest modern wing west & south faces
  addConcreteFacade('u', -55.8, -1, 31.8, 52.0, modFloors, C.glassTeal, 5.2, true);
  addConcreteFacade('v', 64.1, 1, -39.2, -20.8, modFloors, C.glassTeal, 4.8, false);
  addConcreteFacade('v', 54.3, 1, -54.5, -40.2, modFloors, C.glassTeal, 4.8, false);
  for (const y of [3.6, 7.2, 11.0, 14.3]) {
    box(-39.78, -20.15, y, y + 0.30, 64.08, 64.22, C.white);
    box(-55.15, -39.70, y, y + 0.30, 54.28, 54.42, C.white);
  }
  addEntryPortal('v', 54.3, 1, -47.4, 7.2, 4.0);

  // --- East Facade (north/mid 1963 wing along 8th/9th St / Industrial Studies, u = 53.8, facing +u) ---
  addConcreteFacade('u', 53.0, 1, -55.6, -41.2, oldFloors, C.glassDark, 5.0, true);
  addConcreteFacade('u', 53.8, 1, -33.8, 20.5, oldFloors, C.glassDark, 6.0, true);
  addEntryPortal('u', 53.8, 1, -6.5, 7.6, 3.9);

  // ============================================================================
  // 9. INNER ENGINEERING COURTYARD FACADES & ARCHITECTURAL COURTYARD DETAILS
  //    Ring 1 hole: completely open to the sky!
  // ============================================================================
  const courtFloors = [[1.4, 3.1], [4.9, 6.7], [8.5, 10.3]];
  addConcreteFacade('v', -26.8, 1, -30.6, 6.0, courtFloors, C.glassDark, 6.0, true);
  addEntryPortal('v', -26.8, 1, -12.0, 8.2, 3.8);

  addConcreteFacade('u', -31.3, 1, -26.2, 26.6, courtFloors, C.glassDark, 6.4, true);
  addEntryPortal('u', -31.3, 1, 0.0, 7.8, 3.8);

  addConcreteFacade('u', 6.6, -1, -26.2, 20.4, courtFloors, C.glassDark, 6.2, true);
  addConcreteFacade('v', 21.0, 1, 7.2, 21.8, courtFloors, C.glassDark, 5.2, true);

  // South courtyard facade (back of 1988 modern addition, v = +29.7, facing -v north into courtyard!)
  // Clean continuous level white parapet capping the gridded mint-teal curtain wall + covered ground walkway!
  box(-44.0, 22.0, 13.9, H_MOD + 0.55, 29.55, 29.74, C.white); // level top fascia all across south courtyard wall!
  box(-43.6, 21.6, 4.2, 13.9, 29.52, 29.68, C.glassTeal);
  box(-43.6, 21.6, 7.4, 8.8, 29.51, 29.69, C.glassMint);       // alternating sunlit mint-teal spandrel band
  box(-43.6, 21.6, 10.6, 12.0, 29.51, 29.69, C.glassMint);
  for (let u = -42.0; u <= 21.0; u += 4.2) {
    box(u - 0.14, u + 0.14, 4.2, 13.95, 29.42, 29.70, C.white); // crisp upper curtain-wall mullions
  }
  for (const y of [4.2, 7.4, 10.6, 13.9]) {
    box(-43.8, 21.8, y - 0.12, y + 0.12, 29.40, 29.72, C.white);
  }
  // Covered ground-level walkway overhang (1.8 m deep) & slender white columns along south courtyard wall
  box(-43.8, 21.8, 3.85, 4.25, 27.9, 29.72, C.white);
  box(-43.6, 21.6, 0.25, 3.85, 29.56, 29.68, C.glassDeep);
  for (let u = -40.0; u <= 20.0; u += 6.0) {
    cyl(u, 28.25, 0.22, FOOT + 0.5, 3.9, 8, C.white);
  }

  // Courtyard architectural concrete planters, lush stylized greenery, shade trees & Spartan-blue picnic tables!
  const courtyardPlanters = [
    [-22.0, -14.0, -14.0, -9.0],
    [-22.0, 6.0, -14.0, 11.0],
    [-8.0, -14.0, 0.0, -9.0],
    [-8.0, 6.0, 0.0, 11.0],
  ];
  for (let pi = 0; pi < courtyardPlanters.length; pi++) {
    const [pu0, pv0, pu1, pv1] = courtyardPlanters[pi];
    const gy = groundY((pu0 + pu1) / 2, (pv0 + pv1) / 2);
    box(pu0, pu1, gy - 0.4, gy + 0.52, pv0, pv1, C.base);
    box(pu0 + 0.25, pu1 - 0.25, gy + 0.45, gy + 0.56, pv0 + 0.25, pv1 - 0.25, '#594e43');
    // Multi-cluster stylized low-poly greenery
    push(new THREE.DodecahedronGeometry(0.95, 0).scale(1.3, 0.72, 1.0).translate(pu0 + 2.0, gy + 0.96, (pv0 + pv1) / 2), C.shrubA);
    push(new THREE.DodecahedronGeometry(0.85, 0).scale(1.2, 0.78, 1.0).translate(pu1 - 2.0, gy + 0.94, (pv0 + pv1) / 2), C.shrubB);
    // Two compact stylized courtyard shade trees in opposite planters
    if (pi === 1 || pi === 2) {
      const tu = (pu0 + pu1) / 2, tv = (pv0 + pv1) / 2;
      cyl(tu, tv, 0.18, gy + 0.5, gy + 3.2, 7, C.trunk);
      push(new THREE.DodecahedronGeometry(1.75, 0).scale(1.15, 0.85, 1.15).translate(tu, gy + 4.2, tv), C.shrubA);
      push(new THREE.DodecahedronGeometry(1.25, 0).scale(1.1, 0.85, 1.1).translate(tu + 0.7, gy + 4.9, tv - 0.4), C.shrubB);
    }
    // Student bench along each planter
    box(pu0 + 1.4, pu1 - 1.4, gy + 0.42, gy + 0.50, pv1 + 0.05, pv1 + 0.55, C.wood);
    box(pu0 + 1.8, pu0 + 2.0, gy - 0.2, gy + 0.42, pv1 + 0.15, pv1 + 0.45, C.metal);
    box(pu1 - 2.0, pu1 - 1.8, gy - 0.2, gy + 0.42, pv1 + 0.15, pv1 + 0.45, C.metal);
  }
  // Spartan-blue campus outdoor tables in the central courtyard plaza (echoing SJSU Engineering's blue seating!)
  for (const [tu, tv] of [[-11.0, -2.0], [-11.0, 2.5], [-4.5, -2.0], [-4.5, 2.5]]) {
    const gy = groundY(tu, tv);
    cyl(tu, tv, 0.72, gy + 0.72, gy + 0.79, 8, C.white);
    cyl(tu, tv, 0.10, gy - 0.1, gy + 0.72, 6, C.spartanBlue);
    box(tu - 1.05, tu - 0.65, gy + 0.42, gy + 0.48, tv - 0.35, tv + 0.35, C.spartanBlue);
    box(tu + 0.65, tu + 1.05, gy + 0.42, gy + 0.48, tv - 0.35, tv + 0.35, C.spartanBlue);
  }

  // ============================================================================
  // 10. ROOFTOP MECHANICAL PENTHOUSES & LAB SKYLIGHTS
  // ============================================================================
  function mechHouse(u0, u1, v0, v1, roofY, h) {
    box(u0, u1, roofY, roofY + h, v0, v1, C.mech);
    box(u0 - 0.12, u1 + 0.12, roofY + h, roofY + h + 0.22, v0 - 0.12, v1 + 0.12, C.louver);
    const m = Math.min(1.2, (u1 - u0) * 0.15);
    box(u0 + m, u1 - m, roofY + h * 0.28, roofY + h * 0.78, v0 - 0.06, v0 + 0.04, C.vent);
    box(u0 + m, u1 - m, roofY + h * 0.28, roofY + h * 0.78, v1 - 0.04, v1 + 0.06, C.vent);
  }

  // South wing penthouse with circular exhaust louver drum (seen on upper left of wiki_sjsu_engineering.jpg!)
  mechHouse(-4.0, 14.0, 34.5, 44.5, H_MOD, 3.0);
  push(new THREE.CylinderGeometry(1.05, 1.05, 0.25, 12).rotateX(PI / 2).translate(11.2, H_MOD + 1.65, 44.55), C.vent);
  push(new THREE.CylinderGeometry(1.16, 1.16, 0.14, 12).rotateX(PI / 2).translate(11.2, H_MOD + 1.65, 44.50), C.louver);

  mechHouse(-26.0, 8.0, -47.5, -35.5, H_OLD, 2.8);
  mechHouse(19.0, 42.0, -14.0, 8.0, H_OLD, 2.6);
  mechHouse(-46.5, -36.5, -14.0, 10.0, H_OLD, 2.4);
  mechHouse(-44.0, -28.0, 36.5, 47.0, H_MOD, 2.5);

  for (const su of [-42.0, -34.0, 18.0, 34.0]) {
    box(su - 2.6, su + 2.6, H_OLD, H_OLD + 0.9, -44.0, -38.5, C.concRib);
    box(su - 2.3, su + 2.3, H_OLD + 0.88, H_OLD + 1.05, -43.7, -38.8, C.glassMint);
  }

  // ============================================================================
  // 11. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL)
  // ============================================================================
  const cleaned = parts.map(g => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    return ng;
  });
  const geo = mergeGeometries(cleaned, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  return mesh;
}

// landmarks/engineering.js: Charles W. Davidson College of Engineering (ENG, OSM r22601).
//
// Built from real ground-level photos of SJSU's Engineering complex (1988 southeast addition + 1963 north/west/east
// concrete wings around the central Engineering Courtyard) mapped onto the two-ring OSM footprint (outer ring +
// inner courtyard hole) in the building's native campus-grid frame (~ -30.5 deg).
// Merged into a single vertex-colored mesh sharing solidMaterial() (1 draw call, well under 20k triangles).
//
// Sources:
// - ENG/ground-curved-front.jpg (Wikimedia Commons, 2023-01-29) & ENG/ground-entry.jpg (Commons, 2004-07-05):
//   south rotunda, glass link, stair tower + Davidson lettering, planter, south colonnade, low SW glass pavilion.
// - ENG/engineering.jpg (campus overhead) & OSM w762193696 / w731967624: open paved service court, covered north
//   service drive from E. San Fernando St (clearance 3.9 m inferred), stepped south clerestory + sloped skylights,
//   rotunda hipped skylight, low 1-story SW projection, 1-story east courtyard wing, and NE roof skylight ridge.
// - 2020 USGS 3DEP LiDAR (world y): 1963 wings 12.8 m (rim 13.4), north penthouse 16.6, NE east skylight 17.8,
//   NE low courtyard wing 5.0, south modern parapet 19.4, south clerestory & rotunda rim 23.1, rotunda skylight 24.8,
//   stair tower 25.0, SW low projection & curved vestibule 4.6 deck / 5.4 rim.
import { addBlockText } from './garage_kit.js';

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

  // Palette derived from ground-level photos of SJSU Engineering + natural daylight look.js.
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
    courtRed: '#8b4a52',    // muted burgundy-red ground bays on 1-story east courtyard wing (engineering.jpg)
    glassTeal: '#467c80',   // blue-green tinted vision glass (1988 addition & rotunda windows)
    glassMint: '#71a59e',   // sunlit seafoam/mint-teal spandrel glass (south colonnade curtain wall)
    glassDeep: '#335b63',   // shaded colonnade / portico glass
    glassDark: '#34525e',   // recessed ribbon window glass (1963 wings & shadowed entries)
    glassBlock: '#8eb3b0',  // gridded glass-block window in rotunda front notch
    skylight: '#4a7599',    // sloped roof skylights (engineering.jpg)
    roof: '#a3a4a0',        // flat roof membrane
    mech: '#c6c2ba',        // rooftop mechanical penthouses
    vent: '#495158',        // mechanical louver grilles & exhaust vents
    shrubA: '#4c7e3b',      // natural planter foliage
    shrubB: '#5e9246',      // sunlit foliage accent
    metal: '#4e555c',       // dark door mullions, lamp arm & nameplate lettering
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

  function plinth(ring, yA, yB, col) {
    const shape = new THREE.Shape();
    ring.forEach(([u, v], i) => { if (i === 0) shape.moveTo(u, -v); else shape.lineTo(u, -v); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col);
  }

  // Helper: sloped glass skylight prism extruded along u (slope along v) or along v (slope along u).
  function slopedSkylightV(u0, u1, vHigh, vLow, yBase, yTop, ribs) {
    const shape = new THREE.Shape();
    shape.moveTo(vHigh, yBase);
    shape.lineTo(vLow, yBase);
    shape.lineTo(vHigh, yTop);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: u1 - u0, bevelEnabled: false });
    // ExtrudeGeometry builds in (X=v, Y=y, Z=0..u1-u0); rotateY(-PI/2) maps X->Z(v), Z->-X(-u), wait:
    // rotateY(-PI/2): (x,y,z) -> (-z, y, x). Let's build explicit prism directly for clarity & exact normals.
    g.dispose();
    const pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const p00 = [u0, yBase, vHigh], p10 = [u1, yBase, vHigh];
    const p01 = [u0, yBase, vLow], p11 = [u1, yBase, vLow];
    const t0 = [u0, yTop, vHigh], t1 = [u1, yTop, vHigh];
    // Sloped face facing +v (south) when vLow > vHigh: outward normal points (+y, +v)
    if (vLow > vHigh) {
      quad(t0, p01, p11, t1);
      tri(p00, p01, t0);
      tri(p10, t1, p11);
      quad(p00, t0, t1, p10);
    } else {
      quad(t1, p11, p01, t0);
      tri(p00, t0, p01);
      tri(p10, p11, t1);
      quad(p10, t1, t0, p00);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.computeVertexNormals();
    push(sg, C.skylight);
    // Crisp white glazing ribs down the slope
    const dy = yTop - yBase, dv = vLow - vHigh, len = Math.hypot(dv, dy);
    const pitch = Math.atan2(dy, dv);
    const n = Math.max(2, ribs);
    for (let i = 0; i <= n; i++) {
      const ru = u0 + (u1 - u0) * (i / n);
      const rg = new THREE.BoxGeometry(0.11, 0.10, len);
      rg.rotateX(pitch);
      rg.translate(ru, (yBase + yTop) / 2 + 0.04, (vHigh + vLow) / 2);
      push(rg, C.white);
    }
  }

  function slopedSkylightU(uHigh, uLow, v0, v1, yBase, yTop, ribs) {
    const pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const p00 = [uHigh, yBase, v0], p01 = [uHigh, yBase, v1];
    const p10 = [uLow, yBase, v0], p11 = [uLow, yBase, v1];
    const t0 = [uHigh, yTop, v0], t1 = [uHigh, yTop, v1];
    // Facing -u (west) when uLow < uHigh: outward normal points (-u, +y)
    if (uLow < uHigh) {
      quad(t0, p10, p11, t1);
      tri(p00, p10, t0);
      tri(p01, t1, p11);
      quad(p00, t0, t1, p01);
    } else {
      quad(t1, p11, p10, t0);
      tri(p00, t0, p10);
      tri(p01, p11, t1);
      quad(p01, t1, t0, p00);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.computeVertexNormals();
    push(sg, C.skylight);
    const dy = yTop - yBase, du = uHigh - uLow, len = Math.hypot(du, dy);
    const roll = Math.atan2(dy, du);
    const n = Math.max(2, ribs);
    for (let i = 0; i <= n; i++) {
      const rv = v0 + (v1 - v0) * (i / n);
      const rg = new THREE.BoxGeometry(len, 0.10, 0.11);
      rg.rotateZ(roll);
      rg.translate((uHigh + uLow) / 2, (yBase + yTop) / 2 + 0.04, rv);
      push(rg, C.white);
    }
  }

  // Helper: hipped/pyramidal skylight (for rotunda roof, matching engineering.jpg & LiDAR 24.8 m).
  function hippedSkylight(u0, u1, v0, v1, yBase, yTop, ridgeLen) {
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    const ru0 = cu - ridgeLen / 2, ru1 = cu + ridgeLen / 2;
    const pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const a = [u0, yBase, v0], b = [u1, yBase, v0], c = [u1, yBase, v1], d = [u0, yBase, v1];
    const r0 = [ru0, yTop, cv], r1 = [ru1, yTop, cv];
    quad(a, r0, r1, b); // north slope
    quad(c, r1, r0, d); // south slope
    tri(d, r0, a);      // west hip
    tri(b, r1, c);      // east hip
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    push(g, C.skylight);
    // White curb frame, ridge cap, and glazing ribs
    box(u0 - 0.12, u1 + 0.12, yBase - 0.15, yBase + 0.16, v0 - 0.12, v0 + 0.12, C.white);
    box(u0 - 0.12, u1 + 0.12, yBase - 0.15, yBase + 0.16, v1 - 0.12, v1 + 0.12, C.white);
    box(u0 - 0.12, u0 + 0.12, yBase - 0.15, yBase + 0.16, v0, v1, C.white);
    box(u1 - 0.12, u1 + 0.12, yBase - 0.15, yBase + 0.16, v0, v1, C.white);
    box(ru0 - 0.08, ru1 + 0.08, yTop - 0.04, yTop + 0.10, cv - 0.08, cv + 0.08, C.white);
    const dy = yTop - yBase, dv = (v1 - v0) / 2, len = Math.hypot(dv, dy), pitch = Math.atan2(dy, dv);
    for (let i = 0; i <= 2; i++) {
      const ru = ru0 + (ru1 - ru0) * (i / 2);
      const rn = new THREE.BoxGeometry(0.10, 0.09, len);
      rn.rotateX(-pitch);
      rn.translate(ru, (yBase + yTop) / 2 + 0.03, (v0 + cv) / 2);
      push(rn, C.white);
      const rs = new THREE.BoxGeometry(0.10, 0.09, len);
      rs.rotateX(pitch);
      rs.translate(ru, (yBase + yTop) / 2 + 0.03, (v1 + cv) / 2);
      push(rs, C.white);
    }
  }

  // ============================================================================
  // 1. TWO-RING FOUNDATION PLINTH WITH OPEN NORTH SERVICE DRIVE PASSAGE
  // ============================================================================
  // Join the north edges of the two rings around the service drive (OSM w731967624).
  // The same open outline cuts both the plinth and 2D collision, leaving the road at terrain level.
  const [outer, court] = building.rings.map(r => r.map(toUV));
  const left = -9.25, right = -4.75, clearance = 3.9;
  const outline = [...outer.slice(0, 2), [left, -56.2], [left, -26.8], ...court.slice(1),
    court[0], [right, -26.8], [right, -56.2], ...outer.slice(2)];
  const FOOT = -1.15; // deepest terrain corner is ~ -0.45 m below building.base
  plinth(outline, FOOT, 0.25, C.base);

  // ============================================================================
  // 2. MULTI-WING STRUCTURAL MASSING (fitted to 2020 USGS 3DEP LiDAR elevations)
  // ============================================================================
  const H_OLD = 12.8 - y0;      // 1963 concrete wings: deck ~12.8 m world y, parapet ~13.4 m
  const H_MOD = 15.8;           // baseline design height for 1988 wings (scaled to 19.4 m world y via fitRoof)
  const H_ROT = 17.8;           // baseline design height for rotunda (scaled to 23.1 m world y via fitRoof)
  const H_TOW = 20.4;           // baseline design height for stair tower (scaled to 25.0 m world y via fitRoof)
  const H_LOW_SW = 4.6 - y0;    // 1-story SW projection & curved vestibule: LiDAR deck 4.6 m, rim ~5.3 m
  const H_LOW_NE = 4.8 - y0;    // 1-story NE courtyard bay: LiDAR deck ~4.8 m, rim ~5.4 m

  // Flat roof slab with crisp raised parapet around a rectangular wing.
  function wingBlock(u0, u1, v0, v1, h, wallCol, capCol, openSides = '', par = 0.60) {
    const pt = 0.55;
    if (v1 <= -26.8 && u0 < left && u1 > right) {
      box(u0, left, 0.25, h, v0, v1, wallCol);
      box(right, u1, 0.25, h, v0, v1, wallCol);
      box(left, right, clearance, h, v0, v1, wallCol);
    } else box(u0, u1, 0.25, h, v0, v1, wallCol);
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
  // Shaded soffit & portal lintels inside the open north service drive passage
  box(left, right, clearance - 0.14, clearance + 0.02, -56.2, -26.8, C.whiteShade);
  box(left - 0.25, right + 0.25, clearance - 0.16, clearance + 0.20, -56.34, -56.18, C.concRib);
  box(left - 0.25, right + 0.25, clearance - 0.16, clearance + 0.20, -26.82, -26.66, C.concRib);
  // North projecting stair / mechanical bay (vertices [2..5], LiDAR ~15.8 m)
  wingBlock(28.3, 34.6, -59.3, -56.2, 15.2 - y0, C.concRib, C.louver, 'S');
  // Northwest corner stair/wing jog (vertices [0, 54..55])
  wingBlock(-54.2, -50.7, -50.3, -42.9, H_OLD, C.conc, C.concRib, 'E');

  // --- B. 1963 West Wing (along 7th St, west of courtyard, v = -26.8 .. +27.3) ---
  wingBlock(-52.6, -31.3, -26.8, 27.3, H_OLD, C.conc, C.concRib, 'NS');
  // West stair/entry projection (vertices [47..49])
  wingBlock(-54.6, -52.6, 19.7, 27.2, H_OLD, C.concRib, C.louver, 'E');
  // West connector past courtyard jog (v = 27.3 .. 29.7, u = -55.1 .. -44.5)
  wingBlock(-55.1, -44.5, 27.3, 29.7, H_OLD, C.conc, C.concRib, 'NS');

  // --- C. 1963 North-East Wing (east of courtyard, v = -26.8 .. +21.0) ---
  // North inner wing (3 stories, u = 6.6..20.5, v = -26.8..-6.5)
  wingBlock(6.6, 20.5, -26.8, -6.5, H_OLD, C.conc, C.concRib, 'NE');
  // South inner courtyard bay steps down to 1 story (LiDAR 4-6 m & engineering.jpg, u = 6.6..20.5, v = -6.5..21.0)
  wingBlock(6.6, 20.5, -6.5, 21.0, H_LOW_NE, C.conc, C.white, 'NE', 0.55);
  // Main 3-story east wing behind the low courtyard bay (u = 20.5..53.8, v = -26.8..21.0)
  wingBlock(20.5, 53.8, -26.8, 21.0, H_OLD + 0.4, C.conc, C.concRib, 'NS');

  // Fit each linked set of 1988 facade parts to its measured LiDAR roof, keeping the base on the plinth.
  let start = parts.length;
  function fitRoof(h, level) {
    const ratio = (level - y0 - 0.25) / (h - 0.25);
    for (let i = start; i < parts.length; i++) parts[i].translate(0, -0.25, 0).scale(1, ratio, 1).translate(0, 0.25, 0);
    start = parts.length;
  }

  // --- D. 1988 Modern East-South Transition & Core (v = +21.0 .. +50.4) ---
  // Stop at v = 50.4 on the east side so no square corner protrudes in front of the recessed glass link slot!
  wingBlock(22.5, 53.9, 21.0, 29.7, H_MOD - 0.5, C.tile, C.tileCrown, 'S');
  wingBlock(19.6, 53.9, 29.7, 48.5, H_MOD - 0.5, C.tile, C.tileCrown, 'W');
  wingBlock(19.6, 38.15, 48.5, 50.4, H_MOD - 0.5, C.tile, C.tileCrown, 'NSW');

  // --- E. 1988 South Double-Height Colonnade & Curtain-Wall Wing (u = -20.2 .. +19.6, v = 29.7 .. 54.3) ---
  // Floors 1-2 recessed back to v = 51.2 behind the white cylindrical colonnade
  box(-20.2, 19.6, 0.25, 7.2, 29.7, 51.2, C.white);
  // Floors 3-4 + attic cantilever cleanly to v = 54.3 over the colonnade
  box(-20.2, 19.6, 7.2, H_MOD, 29.7, 54.3, C.white);
  // Shaded soffit under the cantilevered colonnade ceiling
  box(-15.0, 19.6, 7.05, 7.22, 51.2, 54.25, C.whiteShade);
  // Roof membrane & crisp continuous white parapets on South Modern Wing
  box(-20.1, 19.5, H_MOD, H_MOD + 0.08, 29.8, 54.2, C.roof);
  box(-20.2, 19.6, H_MOD, H_MOD + 0.55, 29.7, 30.25, C.white);
  box(-20.2, 19.6, H_MOD, H_MOD + 0.55, 53.75, 54.3, C.white);

  // --- F. 1988 Southwest Ceramic-Tile Wing (u = -55.1 .. -20.2, v = 29.7 .. 54.3) ---
  wingBlock(-55.1, -20.2, 29.7, 54.3, H_MOD, C.tile, C.white, 'E');
  wingBlock(-55.8, -55.1, 31.4, 52.5, H_MOD, C.tile, C.tileCrown, 'E');
  fitRoof(H_MOD + 0.55, 19.4);

  // --- F2. Low 1-Story Southwest Pavilion & Curved Corner Vestibule (LiDAR deck 4.6 m, rim 5.4 m) ---
  // Verified by engineering.jpg, ground-curved-front.jpg (far left behind pine), and 2020 LiDAR.
  wingBlock(-39.7, -20.2, 54.3, 64.1, H_LOW_SW, C.white, C.white, 'N', 0.72);
  // Ground-floor gridded glass windows wrapping the 1-story SW pavilion
  box(-39.2, -20.6, 0.30, 3.65, 64.08, 64.22, C.glassTeal);
  for (let u = -39.0; u <= -20.8; u += 2.25) box(u - 0.06, u + 0.06, 0.28, 3.68, 64.16, 64.26, C.white);
  box(-39.2, -20.6, 2.35, 2.48, 64.16, 64.26, C.white);
  box(-39.82, -39.68, 0.30, 3.65, 55.2, 63.4, C.glassTeal);
  for (let v = 55.4; v <= 63.2; v += 2.0) box(-39.86, -39.74, 0.28, 3.68, v - 0.06, v + 0.06, C.white);
  box(-39.86, -39.74, 2.35, 2.48, 55.2, 63.4, C.white);
  // East return glass on the 1-story SW pavilion beside the curved vestibule
  box(-20.24, -20.14, 0.30, 3.65, 59.0, 63.6, C.glassTeal);
  for (const v of [59.1, 61.3, 63.5]) box(-20.22, -20.10, 0.28, 3.68, v - 0.06, v + 0.06, C.white);
  box(-20.22, -20.10, 2.35, 2.48, 59.0, 63.6, C.white);
  // Curved half-cylinder glass corner vestibule seamlessly matching the 1-story pavilion height!
  const vestU = -17.6, vestV = 58.6, vestR = 2.65, vestTop = H_LOW_SW + 0.72, vestGlass = 3.65;
  box(vestU - vestR, vestU + vestR, 0.25, vestGlass, 54.3, vestV, C.glassTeal);
  box(vestU - vestR - 0.04, vestU + vestR + 0.04, vestGlass, vestTop, 54.3, vestV, C.white);
  // White mullions & transom on the straight east face of the vestibule neck
  box(vestU + vestR - 0.02, vestU + vestR + 0.08, 0.25, 0.44, 54.3, vestV, C.white);
  box(vestU + vestR - 0.02, vestU + vestR + 0.08, 2.35, 2.48, 54.3, vestV, C.white);
  for (const v of [54.45, 56.5, 58.55]) box(vestU + vestR - 0.02, vestU + vestR + 0.08, 0.25, vestGlass, v - 0.06, v + 0.06, C.white);
  box(vestU - vestR + 0.15, vestU + vestR - 0.15, H_LOW_SW, H_LOW_SW + 0.08, 54.4, vestV, C.roof);
  arcWall(vestU, vestV, vestR, 0, 0.25, vestGlass, -Math.PI / 2, Math.PI / 2, 12, C.glassTeal);
  arcWall(vestU, vestV, vestR + 0.06, vestR - 0.05, 0.25, 0.44, -Math.PI / 2, Math.PI / 2, 12, C.white);
  arcWall(vestU, vestV, vestR + 0.06, vestR - 0.05, 2.35, 2.48, -Math.PI / 2, Math.PI / 2, 12, C.white);
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI / 2 + i * (Math.PI / 6);
    const mu = vestU + Math.sin(a) * (vestR + 0.04), mv = vestV + Math.cos(a) * (vestR + 0.04);
    box(mu - 0.06, mu + 0.06, 0.25, vestGlass, mv - 0.06, mv + 0.06, C.white);
  }
  arcWall(vestU, vestV, vestR + 0.06, vestR - 0.35, vestGlass, vestTop, -Math.PI / 2, Math.PI / 2, 12, C.white);
  arcWall(vestU, vestV, vestR - 0.30, 0, vestGlass, H_LOW_SW + 0.08, -Math.PI / 2, Math.PI / 2, 12, C.roof);
  start = parts.length;

  // ============================================================================
  // 3. SOUTHEAST CYLINDRICAL ROTUNDA (ground-curved-front.jpg, ground-entry.jpg, LiDAR 23.1 m)
  //    Center (u = 29.0, v = 54.3), radius = 9.15 m
  // ============================================================================
  const rotU = 29.0, rotV = 54.3, rotR = 9.15;
  const PI = Math.PI;

  // Inner recessed curved ground + 2nd floor core behind the 4 piers
  arcWall(rotU, rotV, 7.35, 0, 0.25, 3.45, -PI / 2, PI / 2, 16, C.glassDeep);   // recessed ground-floor glass lobby
  arcWall(rotU, rotV, 8.15, 7.2, 3.40, 4.78, -PI / 2, PI / 2, 16, C.white);     // signature curved white spandrel band
  arcWall(rotU, rotV, 8.19, 8.10, 3.38, 3.46, -PI / 2, PI / 2, 16, C.metal);    // crisp dark bottom trim
  arcWall(rotU, rotV, 8.19, 8.10, 4.74, 4.82, -PI / 2, PI / 2, 16, C.metal);    // crisp dark top trim
  // Vertical panel joints on the white spandrel (3 panels per bay, matching both ground photos)
  for (const ang of [-0.96, -0.70, -0.15, 0.15, 0.70, 0.96]) {
    const ju = rotU + Math.sin(ang) * 8.17, jv = rotV + Math.cos(ang) * 8.17;
    const jg = new THREE.BoxGeometry(0.04, 1.38, 0.05);
    jg.rotateY(ang);
    jg.translate(ju, 4.09, jv);
    push(jg, C.metal);
  }
  arcWall(rotU, rotV, 7.65, 0, 4.80, 6.70, -PI / 2, PI / 2, 16, C.glassTeal);   // recessed 2nd-floor ribbon glass
  arcWall(rotU, rotV, 9.05, 7.2, 6.70, 7.30, -PI / 2, PI / 2, 16, C.tileDark);  // portico soffit / lintel ring

  // Paired doors under the transom and narrow dark mullions in the 2nd-floor ribbon.
  for (const ang of [-0.96, -0.70, -0.15, 0.15, 0.70, 0.96]) {
    const u = rotU + Math.sin(ang) * 7.66, v = rotV + Math.cos(ang) * 7.66;
    box(u - 0.045, u + 0.045, 4.8, 6.7, v - 0.045, v + 0.045, C.metal);
  }
  for (const du of [-0.83, 0, 0.83]) box(rotU + du - 0.045, rotU + du + 0.045, 0.25, 2.38, 61.62, 61.76, C.whiteShade);
  box(27.4, 30.6, 1.02, 1.10, 61.62, 61.78, C.whiteShade);
  for (const ang of [-0.95, -0.58, -0.22, 0.22, 0.58, 0.95]) {
    const mu = rotU + Math.sin(ang) * 7.42, mv = rotV + Math.cos(ang) * 7.42;
    box(mu - 0.08, mu + 0.08, 0.25, 3.42, mv - 0.08, mv + 0.08, C.whiteShade);
  }
  arcWall(rotU, rotV, 7.46, 7.32, 2.35, 2.50, -1.15, 1.15, 12, C.whiteShade);

  // 4 radial square tile-clad portico piers flush with the drum outer rim
  for (const ang of [-1.22, -0.44, 0.44, 1.22]) {
    const pu = rotU + Math.sin(ang) * 8.55, pv = rotV + Math.cos(ang) * 8.55;
    const g = new THREE.BoxGeometry(1.06, 7.25, 1.28);
    g.rotateY(ang);
    g.translate(pu, 0.25 + 7.25 / 2, pv);
    push(g, C.tile);
  }
  // Horizontal dark-metal entry light arm mounted on the +0.44 pier (visible in both 2004 & 2023 photos)
  {
    const a = 0.44;
    const lu = rotU + Math.sin(a) * 8.65 - Math.cos(a) * 0.82;
    const lv = rotV + Math.cos(a) * 8.65 + Math.sin(a) * 0.82;
    const arm = new THREE.BoxGeometry(0.95, 0.14, 0.16);
    arm.rotateY(a);
    arm.translate(lu, 2.95, lv);
    push(arm, C.metal);
  }

  // Main upper curved ceramic-tile drum (y = 7.25 .. 11.25 full arc, then split around central front notch)
  arcWall(rotU, rotV, rotR, 0, 7.25, 11.25, -PI / 2, PI / 2, 20, C.tile);
  // Crisp horizontal ceramic-tile expansion joint bands
  for (const by of [7.30, 8.55, 11.15]) {
    arcWall(rotU, rotV, rotR + 0.035, rotR - 0.02, by, by + 0.08, -PI / 2, PI / 2, 20, C.tileDark);
  }
  const notchA = 0.21;
  for (const by of [13.30, 15.30]) {
    arcWall(rotU, rotV, rotR + 0.035, rotR - 0.02, by, by + 0.08, -PI / 2, -notchA - 0.11, 8, C.tileDark);
    arcWall(rotU, rotV, rotR + 0.035, rotR - 0.02, by, by + 0.08, notchA + 0.11, PI / 2, 8, C.tileDark);
  }

  // Upper drum (y = 11.25 .. H_ROT) with central vertical notch & pale-cream frame (ground-entry.jpg)
  arcWall(rotU, rotV, 7.85, 0, 11.20, H_ROT - 0.45, -PI / 2, PI / 2, 16, C.tileCrown);
  arcWall(rotU, rotV, rotR, 7.80, 11.25, 15.35, -PI / 2, -notchA, 9, C.tile);
  arcWall(rotU, rotV, rotR, 7.80, 11.25, 15.35, notchA, PI / 2, 9, C.tile);
  // Lighter pale-cream upper crown band (y = 15.35 .. H_ROT)
  arcWall(rotU, rotV, rotR + 0.03, 7.80, 15.35, H_ROT, -PI / 2, -notchA, 9, C.tileCrown);
  arcWall(rotU, rotV, rotR + 0.03, 7.80, 15.35, H_ROT, notchA, PI / 2, 9, C.tileCrown);
  // Pale vertical side pilasters framing the central notch (ground-entry.jpg)
  arcWall(rotU, rotV, rotR + 0.035, 7.85, 11.25, H_ROT, -notchA - 0.11, -notchA, 2, C.tileCrown);
  arcWall(rotU, rotV, rotR + 0.035, 7.85, 11.25, H_ROT, notchA, notchA + 0.11, 2, C.tileCrown);
  // Recessed 2x2-divided glass-block window inside the central notch (ground-entry.jpg)
  box(rotU - 1.55, rotU + 1.55, 11.80, 14.35, rotV + 7.78, rotV + 8.02, C.glassBlock);
  box(rotU - 0.10, rotU + 0.10, 11.80, 14.35, rotV + 8.00, rotV + 8.10, C.white); // bold center vertical mullion
  box(rotU - 1.55, rotU + 1.55, 13.00, 13.16, rotV + 8.00, rotV + 8.10, C.white); // bold center horizontal transom
  for (const gx of [-0.78, 0.78]) box(rotU + gx - 0.03, rotU + gx + 0.03, 11.80, 14.35, rotV + 8.01, rotV + 8.07, C.whiteShade);
  for (const gy of [12.42, 13.72]) box(rotU - 1.55, rotU + 1.55, gy - 0.03, gy + 0.03, rotV + 8.01, rotV + 8.07, C.whiteShade);
  // Recessed shadow lintel inside the top of the notch
  box(rotU - 1.90, rotU + 1.90, 14.35, 15.35, rotV + 7.82, rotV + 8.20, C.tileDark);
  // Clean flat roof membrane inside the rotunda crown parapet
  arcWall(rotU, rotV, rotR - 0.45, 0, H_ROT - 0.48, H_ROT - 0.34, -PI / 2, PI / 2, 16, C.roof);

  // 8 punched square teal windows symmetrically aligned with the 4 portico bays (2 under the central notch!)
  for (const ang of [-1.365, -0.975, -0.585, -0.195, 0.195, 0.585, 0.975, 1.365]) {
    const wu = rotU + Math.sin(ang) * (rotR - 0.02);
    const wv = rotV + Math.cos(ang) * (rotR - 0.02);
    const frame = new THREE.BoxGeometry(1.98, 2.02, 0.14);
    frame.rotateY(ang);
    frame.translate(wu, 9.75, wv);
    push(frame, C.tileDark);
    const pane = new THREE.BoxGeometry(1.72, 1.78, 0.18);
    pane.rotateY(ang);
    pane.translate(wu, 9.75, wv);
    push(pane, C.glassTeal);
  }

  // Rotunda rectangular rear continuation back to v = 30.1 (matches engineering.jpg & LiDAR 23.1 m).
  // Extends down to y = 0.25 along v = 50.4..54.3 so no wall overhangs above the recessed glass link,
  // with an open parapet rim showing the grey roof membrane cleanly around the hipped skylight.
  box(19.85, 38.15, 0.25, H_ROT - 2.45, 30.1, rotV, C.tile);
  box(19.85, 38.15, H_ROT - 2.45, H_ROT - 0.45, 30.1, rotV, C.tileCrown);
  // Crisp pale-cream roof parapet rim around N, W, E edges of the rotunda rear block (open on S to drum)
  box(19.85, 38.15, H_ROT - 0.45, H_ROT, 30.1, 30.65, C.tileCrown);
  box(19.85, 20.40, H_ROT - 0.45, H_ROT, 30.65, rotV, C.tileCrown);
  box(37.60, 38.15, H_ROT - 0.45, H_ROT, 30.65, rotV, C.tileCrown);
  box(20.35, 37.65, H_ROT - 0.48, H_ROT - 0.34, 30.6, rotV + 0.2, C.roof);
  fitRoof(H_ROT, 23.1);

  // Hipped/pyramidal blue-glass skylight on top of the rotunda roof (engineering.jpg & LiDAR peak 24.8 m)
  hippedSkylight(25.2, 32.8, 44.5, 52.5, 22.65 - y0, 24.8 - y0, 3.0);
  start = parts.length;

  // ============================================================================
  // 4. FULL-HEIGHT GLASS LINK SLOT & TALL RECTANGULAR ENTRY/STAIR TOWER (LiDAR 25.0 m)
  //    Verified by ground-curved-front.jpg & ground-entry.jpg
  // ============================================================================
  box(38.15, 42.0, 0.25, 15.4, 49.8, 50.45, C.glassTeal);
  box(38.15, 42.0, 15.4, 16.4, 49.6, 50.55, C.tile);
  for (let y = 1.8; y <= 14.6; y += 1.4) {
    box(38.20, 41.95, y, y + 0.11, 50.43, 50.55, C.white);
  }
  box(39.42, 39.54, 0.25, 15.4, 50.43, 50.55, C.white);
  box(40.68, 40.80, 0.25, 15.4, 50.43, 50.55, C.white);

  // Tall Rectangular Entry / Stair Tower Block (u = 41.9 .. 51.9, v = 48.5 .. 54.2, LiDAR 25.0 m)
  box(41.9, 51.9, 0.25, H_TOW - 2.6, 48.5, 54.2, C.tile);
  box(41.9, 51.9, H_TOW - 2.6, H_TOW, 48.5, 54.2, C.tileCrown);
  box(42.3, 51.5, H_TOW - 0.16, H_TOW + 0.04, 48.9, 53.8, C.roof);
  // Secondary stepped stairwell mass behind the tall tower (visible on far right of ground-curved-front.jpg)
  wingBlock(51.4, 53.9, 45.2, 49.4, H_TOW - 1.5, C.tileDark, C.tile, 'SW');
  // Subtle horizontal tile courses wrapping both south (+v) and east (+u) faces
  for (const ty of [4.2, 8.4, 12.6, 16.8]) {
    box(41.86, 51.94, ty, ty + 0.08, 54.18, 54.25, C.tileDark);
    box(51.88, 51.95, ty, ty + 0.08, 48.48, 54.24, C.tileDark);
  }
  // Signature vertical stack of 3 square blue-green windows near the west edge of the tower front
  for (const wy of [4.8, 9.0, 13.2]) {
    box(42.95, 44.85, wy, wy + 1.92, 54.14, 54.26, C.tileDark);
    box(43.10, 44.70, wy + 0.14, wy + 1.78, 54.18, 54.30, C.glassTeal);
  }
  fitRoof(H_TOW, 25.0);

  // Architectural lettering on the tower face (ground-curved-front.jpg)
  for (const [text, width, y] of [['CHARLES W DAVIDSON', 4.1, 3.65], ['COLLEGE OF ENGINEERING', 4.95, 3.25]]) {
    addBlockText(text, {
      sCenter: 43.0 + width / 2, yCenter: y, letterH: 0.30, maxW: width,
      emitRect: (a, b, lo, hi) => push(new THREE.PlaneGeometry(b - a, hi - lo).translate((a + b) / 2, (lo + hi) / 2, 54.26), C.metal),
    });
  }
  // Pale paving apron connecting the rotunda entrance & glass link slot to the campus walk (edges inferred)
  box(18.5, 42.0, FOOT, 0.10, 54.2, 67.4, palette.paving);
  box(37.5, 42.2, FOOT, 0.10, 50.2, 54.4, palette.paving);

  // Low concrete planter box with green shrubs in front of the tower (ground-curved-front.jpg)
  const plGround = Math.min(groundY(43, 56.5), groundY(51, 56.5));
  box(41.6, 52.2, plGround - 0.35, plGround + 0.96, 55.2, 57.6, C.base);
  box(42.0, 51.8, plGround + 0.86, plGround + 1.05, 55.5, 57.3, '#5c5044');
  for (let i = 0; i < 6; i++) {
    const su = 42.8 + i * 1.65;
    const sr = 0.65 + (i % 2) * 0.18;
    push(new THREE.DodecahedronGeometry(sr, 0).scale(1.15, 0.72, 1.0).translate(su, plGround + 1.32, 56.4 + (i % 2 ? 0.15 : -0.15)), i % 2 ? C.shrubB : C.shrubA);
  }

  // ============================================================================
  // 5. SOUTH DOUBLE-HEIGHT WHITE COLONNADE & MINT-TEAL CURTAIN WALL (scaled to 19.4 m)
  // ============================================================================
  start = parts.length;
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

  // Recessed 2nd-floor crisp white spandrel panel band + continuous teal ribbon window
  box(-15.0, 19.6, 3.35, 4.78, 51.18, 51.40, C.white);
  for (let u = -13.0; u <= 18.0; u += 4.4) {
    box(u - 0.03, u + 0.03, 3.35, 4.78, 51.38, 51.44, C.whiteShade);
  }
  box(-15.0, 19.6, 4.78, 6.62, 51.15, 51.28, C.glassTeal);
  for (let u = -14.8; u <= 19.65; u += 2.15) {
    box(u - 0.06, u + 0.06, 4.78, 6.62, 51.22, 51.32, C.whiteShade);
  }

  // Crisp white architrave beam above columns (y = 6.62 .. 7.45, flush at v = 54.3)
  box(-20.2, 19.6, 6.62, 7.45, 54.05, 54.38, C.white);

  // 3rd & 4th Floor Signature Mint-Teal Gridded Curtain Wall (FULL WIDTH u = -20.1 .. +19.6, y = 7.45 .. 14.05)
  const cwTiers = [
    [7.45, 8.95, C.glassMint],
    [8.95, 10.65, C.glassTeal],
    [10.65, 12.20, C.glassMint],
    [12.20, 14.05, C.glassTeal],
  ];
  for (const [ya, yb, col] of cwTiers) {
    box(-20.1, 19.6, ya, yb, 54.22, 54.34, col);
  }
  for (let i = 0; i <= 18; i++) {
    const mu = -20.1 + i * (39.7 / 18);
    box(mu - 0.08, mu + 0.08, 7.42, 14.08, 54.32, 54.45, C.white);
  }
  for (const my of [7.45, 8.95, 10.65, 12.20, 14.05]) {
    box(-20.15, 19.65, my - 0.075, my + 0.075, 54.32, 54.45, C.white);
  }
  // Tall crisp off-white attic parapet fascia above the curtain wall (y = 14.05 .. H_MOD)
  box(-20.2, 19.65, 14.05, H_MOD, 54.25, 54.40, C.white);

  // ============================================================================
  // 6. EAST MODERN WING FACADE (u = 53.9, v = 29.7 .. 48.5)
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
  fitRoof(H_MOD + 0.55, 19.4);

  // ============================================================================
  // 7. REUSABLE ARCHITECTURAL FACADE HELPERS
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

  const oldFloors = [[1.3, 3.1], [4.9, 6.7], [8.5, 10.3], [11.3, 12.3]];
  const modFloors = [[1.2, 3.3], [4.8, 6.8], [8.5, 10.6], [12.1, 13.9]];

  // --- North Facade (along E. San Fernando St, v = -56.2, facing -v) ---
  function driveFacade(v, dir, a, b, floors) {
    addConcreteFacade('v', v, dir, a, left, floors, C.glassDark, 6);
    addConcreteFacade('v', v, dir, right, b, floors, C.glassDark, 6);
    const out = (d) => v + dir * d;
    const va = Math.min(out(0.02), out(0.14)), vb = Math.max(out(0.02), out(0.14));
    const sa = Math.min(out(0.02), out(0.20)), sb = Math.max(out(0.02), out(0.20));
    const la = Math.min(out(0.02), out(0.64)), lb = Math.max(out(0.02), out(0.64));
    for (const [lo, hi] of floors.slice(1)) {
      box(left, right, lo, hi, va, vb, C.glassDark);
      box(left, right, lo - 0.14, lo + 0.02, sa, sb, C.concRib);
      box(left - 0.2, right + 0.2, hi, hi + 0.19, la, lb, C.louver);
    }
  }
  driveFacade(-56.2, -1, -50.2, 27.6, oldFloors);
  addConcreteFacade('v', -56.2, -1, 35.2, 52.4, oldFloors, C.glassDark, 5.8, true);
  // North stair bay vertical glazing slot
  box(30.4, 32.5, 1.5, 13.5, -59.42, -59.28, C.glassTeal);
  for (const y of [3.8, 6.8, 9.8]) box(30.3, 32.6, y, y + 0.14, -59.46, -59.30, C.white);

  // NW corner stairwell vertical glazing slots & horizontal reveal bands
  box(-54.34, -54.18, 1.4, 12.2, -47.6, -45.5, C.glassTeal);
  for (const y of [3.4, 6.8, 10.2]) {
    box(-54.38, -54.20, y, y + 0.14, -47.7, -45.4, C.white);
    box(-54.28, -50.65, y, y + 0.10, -50.36, -50.28, C.concRib);
    box(-50.78, -50.68, y, y + 0.10, -56.25, -50.25, C.concRib);
  }
  box(-50.84, -50.68, 1.4, 12.2, -54.2, -52.2, C.glassTeal);
  for (const y of [3.4, 6.8, 10.2]) box(-50.88, -50.70, y, y + 0.14, -54.3, -52.1, C.white);

  // --- West Facade (along 7th St Paseo, u = -52.6 / -55.8, facing -u) ---
  addConcreteFacade('u', -52.6, -1, -42.2, 19.2, oldFloors, C.glassDark, 5.8, true);
  addEntryPortal('u', -52.6, -1, -11.5, 8.8, 4.0);
  // West stair projection vertical glazing slot (u = -54.6, v = 19.7 .. 27.2)
  box(-54.74, -54.58, 1.5, 12.0, 22.3, 24.5, C.glassTeal);
  for (const y of [3.8, 6.8, 9.8]) box(-54.78, -54.60, y, y + 0.14, 22.2, 24.6, C.white);

  // Southwest modern wing west & south faces (scaled to 19.4 m)
  start = parts.length;
  addConcreteFacade('u', -55.8, -1, 31.8, 52.0, modFloors, C.glassTeal, 5.2, true);
  addConcreteFacade('v', 54.3, 1, -39.2, -20.8, modFloors.slice(1), C.glassTeal, 4.8, false);
  addConcreteFacade('v', 54.3, 1, -54.5, -40.2, modFloors, C.glassTeal, 4.8, false);
  for (const y of [3.6, 7.2, 11.0, 14.3]) {
    if (y > 4) box(-39.78, -20.15, y, y + 0.30, 54.28, 54.42, C.white);
    box(-55.15, -39.70, y, y + 0.30, 54.28, 54.42, C.white);
  }
  addEntryPortal('v', 54.3, 1, -47.4, 7.2, 4.0);
  fitRoof(H_MOD + 0.55, 19.4);

  // --- East Facade (north/mid 1963 wing along 8th/9th St / Industrial Studies, u = 53.8, facing +u) ---
  addConcreteFacade('u', 53.0, 1, -55.6, -41.2, oldFloors, C.glassDark, 5.0, true);
  addConcreteFacade('u', 53.8, 1, -33.8, 20.5, oldFloors, C.glassDark, 6.0, true);
  addEntryPortal('u', 53.8, 1, -6.5, 7.6, 3.9);

  // ============================================================================
  // 8. INNER ENGINEERING COURTYARD FACADES (Ring 1 hole: open paved service court)
  // ============================================================================
  const courtFloors = [[1.4, 3.1], [4.9, 6.7], [8.5, 10.3]];
  driveFacade(-26.8, 1, -30.6, 6.0, courtFloors);

  addConcreteFacade('u', -31.3, 1, -26.2, 26.6, courtFloors, C.glassDark, 6.4, true);
  addEntryPortal('u', -31.3, 1, 0.0, 7.8, 3.8);

  // East courtyard facade: 3-story north block (v = -26.8..-6.5) + 1-story low bay (v = -6.5..21.0)
  addConcreteFacade('u', 6.6, -1, -26.2, -7.2, courtFloors, C.glassDark, 6.2, true);
  // 1-story low east courtyard bay: white piers & lintel with burgundy-red ground bays/doors (engineering.jpg)
  box(6.48, 6.62, 0.25, H_LOW_NE - 0.55, -5.8, 20.2, C.courtRed);
  box(6.38, 6.64, H_LOW_NE - 0.55, H_LOW_NE + 0.05, -6.5, 21.0, C.white);
  box(6.42, 6.50, 2.85, 2.98, -5.8, 20.2, C.whiteShade);
  for (let v = -5.5; v <= 20.5; v += 5.2) {
    box(6.34, 6.66, 0.25, H_LOW_NE, v - 0.24, v + 0.24, C.white);
  }
  box(7.2, 20.2, 0.25, H_LOW_NE - 0.55, 20.98, 21.12, C.courtRed);
  box(6.6, 20.5, H_LOW_NE - 0.55, H_LOW_NE + 0.05, 20.98, 21.22, C.white);
  // Upper 2nd/3rd-story east wall stepping back behind the 1-story low wing (u = 20.5, facing -u)
  addConcreteFacade('u', 20.5, -1, -6.0, 20.4, courtFloors.slice(1), C.glassDark, 6.2, true);

  // South courtyard facade (back of 1988 modern addition, v = +29.7, facing -v north into courtyard)
  start = parts.length;
  box(-44.0, 22.0, 13.9, H_MOD + 0.55, 29.55, 29.74, C.white);
  box(-43.6, 21.6, 4.2, 13.9, 29.52, 29.68, C.glassTeal);
  box(-43.6, 21.6, 7.4, 8.8, 29.51, 29.69, C.glassMint);
  box(-43.6, 21.6, 10.6, 12.0, 29.51, 29.69, C.glassMint);
  for (let u = -42.0; u <= 21.0; u += 4.2) {
    box(u - 0.14, u + 0.14, 4.2, 13.95, 29.42, 29.70, C.white);
  }
  for (const y of [4.2, 7.4, 10.6, 13.9]) {
    box(-43.8, 21.8, y - 0.12, y + 0.12, 29.40, 29.72, C.white);
  }
  // Covered ground-level walkway overhang & slender white columns along south courtyard wall
  box(-43.8, 21.8, 3.85, 4.25, 27.9, 29.72, C.white);
  box(-43.6, 21.6, 0.25, 3.85, 29.56, 29.68, C.glassDeep);
  for (let u = -40.0; u <= 20.0; u += 6.0) {
    cyl(u, 28.25, 0.22, FOOT + 0.5, 3.9, 8, C.white);
  }
  fitRoof(H_MOD + 0.55, 19.4);

  // ============================================================================
  // 9. ROOFTOP CLERESTORIES, PENTHOUSES & SKYLIGHTS (engineering.jpg + 2020 LiDAR)
  // ============================================================================
  function mechHouse(u0, u1, v0, v1, roofY, h) {
    box(u0, u1, roofY, roofY + h, v0, v1, C.mech);
    box(u0 - 0.12, u1 + 0.12, roofY + h, roofY + h + 0.22, v0 - 0.12, v1 + 0.12, C.louver);
    const m = Math.min(1.2, (u1 - u0) * 0.15);
    box(u0 + m, u1 - m, roofY + h * 0.28, roofY + h * 0.78, v0 - 0.06, v0 + 0.04, C.vent);
    box(u0 + m, u1 - m, roofY + h * 0.28, roofY + h * 0.78, v1 - 0.04, v1 + 0.06, C.vent);
  }

  // --- South Modern Wing Stepped Clerestory + Sloped Blue Skylights (LiDAR 23.0 m & engineering.jpg) ---
  const yModDeck = 19.0 - y0;
  const yClerTop = 23.0 - y0;
  // Continuous north spine + three south projections matching engineering.jpg & 2m LiDAR grid
  box(-51.5, 19.85, yModDeck, yClerTop, 30.1, 40.5, C.tileCrown);
  box(-51.0, 19.4, yClerTop - 0.12, yClerTop + 0.04, 30.5, 40.1, C.roof);
  // West, center, and east south-facing clerestory projections
  for (const [pu0, pu1] of [[-51.5, -39.5], [-21.5, -12.0], [6.8, 14.0]]) {
    box(pu0, pu1, yModDeck, yClerTop, 40.5, 47.6, C.tileCrown);
    box(pu0 + 0.4, pu1 - 0.4, yClerTop - 0.12, yClerTop + 0.04, 40.3, 47.2, C.roof);
  }
  // Circular exhaust louver drum on the east south-facing projection (seen top-left of ground-entry.jpg)
  push(new THREE.CylinderGeometry(1.15, 1.15, 0.25, 12).rotateX(PI / 2).translate(10.6, yModDeck + 2.15, 47.65), C.vent);
  push(new THREE.CylinderGeometry(1.26, 1.26, 0.14, 12).rotateX(PI / 2).translate(10.6, yModDeck + 2.15, 47.60), C.louver);
  // Sloped blue-glass skylight bays nestled between the projections (engineering.jpg)
  slopedSkylightV(-39.5, -21.5, 40.5, 47.0, yModDeck + 0.2, yClerTop - 0.35, 8);
  slopedSkylightV(-12.0, 6.8, 40.5, 47.0, yModDeck + 0.2, yClerTop - 0.35, 8);
  slopedSkylightV(14.0, 19.85, 40.5, 46.8, yModDeck + 0.2, yClerTop - 0.35, 3);

  // --- 1963 North Wing Penthouse (west half only, matching engineering.jpg & LiDAR 16.6 m) ---
  mechHouse(-43.0, -8.0, -45.5, -33.5, H_OLD, (16.5 - y0) - H_OLD);

  // --- 1963 NE Wing Long Skylight Penthouse Ridge + Courtyard-Side Raised Skylight Block ---
  // Long penthouse along u = 40.5..48.5, v = -27..18 (LiDAR 17-18 m) with west-facing sloped blue skylight strip
  const yNeDeck = H_OLD + 0.4;
  const yNeRidge = 17.4 - y0;
  box(42.0, 48.5, yNeDeck, yNeRidge, -27.0, 17.5, C.conc);
  box(42.4, 48.1, yNeRidge - 0.10, yNeRidge + 0.05, -26.6, 17.1, C.roof);
  slopedSkylightU(42.0, 38.2, -26.5, 12.0, yNeDeck + 0.1, yNeRidge - 0.15, 14);
  // Raised rooftop block with rectangular skylight behind the rotunda (u = 23..37, v = 8..21, LiDAR 16.5-17.5 m)
  const yNeBlock = 16.8 - y0;
  box(23.5, 37.5, yNeDeck, yNeBlock, 8.0, 21.0, C.conc);
  box(24.0, 37.0, yNeBlock - 0.10, yNeBlock + 0.05, 8.5, 20.5, C.roof);
  hippedSkylight(26.5, 33.5, 11.5, 18.5, yNeBlock, yNeBlock + 1.15, 2.0);

  // ============================================================================
  // 10. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL)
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
  mesh.userData.collide = [outline.map(([u, v]) => toWorld(u, v))];
  mesh.userData.ceilAt = (x, z) => {
    const [u, v] = toUV([x, z]);
    return u > left && u < right && v > -56.2 && v < -26.8 ? y0 + clearance : Infinity;
  };
  mesh.userData.roofed = (x, y, z) => y > y0 + clearance && y <= y0 + H_OLD && mesh.userData.ceilAt(x, z) < Infinity;
  return mesh;
}

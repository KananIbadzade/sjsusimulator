// landmarks/central_classroom.js: Two SJSU landmarks on Paseo de Cesar Chavez & Paseo de San Antonio:
//
// 1. default export centralClassroom (OSM w25774674, Central Classroom Building / CCB, 1920s Spanish Colonial Revival):
//    - Aligned exactly to the 88.8 m East Paseo de Cesar Chavez edge [-72.0,-82.7] -> [-26.5,-6.4] for zero drift
//      across all 17 footprint vertices.
//    - Warm cream-ivory stucco walls (#ece6d7), darker cream base plinth (#dbd4c4), red-brown clay barrel-tile
//      hipped & gabled roofs (#b05a3e / #9c4d34), multi-pane wood-sash windows (#364958 glass, glow = 0.50,
//      off-white mullions #f3efe6).
//    - Main 2-story central & east bar along Paseo de Cesar Chavez with central 2-story recessed arched main
//      entrance portal, wrought-iron Juliet balcony, double glass entry doors, concrete steps, stepped lawn
//      retaining terrace & seat walls, dark-wood campus benches, and concrete trash bins.
//    - Tower, chimney and west gable matched to CCB/ground-from-lawn.jpg, ground-flower-bed.jpg,
//      ground-tower-end.jpg and ground-wing.jpg (Commons, data-images/reference-sources.csv).
//    - Roof levels & ridge cupola from cached USGS 3DEP Santa Clara 2020 returns in the local frame below.
//      LiDAR hit at (-2.19, -32.92) and all four lawn/tower photos place the chimney behind the tower's north face.
//    - Lower south recessed roof, fenced garden, shade sail, and railed side-door ramp from
//      CCB/central-classroom-building.jpg and details/accessibility/central-classroom-ramp.jpg.
//      Ramp rise, rails, and courtyard paving edges inferred; visual only outside the OSM collision footprint.
//    - Budget: 1 draw call, <= 16,000 triangles, 0 NaNs.
//
// 2. named export paseoSanAntonioPlaza:
//    - Standalone plaza centered around (-38.7, 14.3) along Paseo de San Antonio between CCB and SWC,
//      aligned to campus grid (-0.5437 rad), stretching ~26 m ENE toward 7th St Paseo.
//    - Raised tiled light-concrete seating terrace with stone-slab joint grid & stepped concrete seat walls,
//      2 warm-tan gravel planter beds with 5 silvery-green olive trees & ornamental grasses, 4 dark metal cafe
//      picnic tables with crisp white octagonal shade umbrellas (with underside ribs), 4 wood/metal campus
//      benches, 2 square tan concrete trash receptacles, and 3 sleek dark pedestrian pole lights (glow = 0.85).
//    - Tight userData.collide boxes around planter curbs, cafe tables, and trash bins only.
//    - Budget: 1 draw call, <= 4,500 triangles, 0 NaNs.

// Shared helper: convert all parts to non-indexed, strip UV/normals, merge, compute flat/clean normals.
import { walkKit } from './walk_kit.js';

function finalizeMergedMesh(THREE, parts, mergeGeometries, material, x, y, z, rotY) {
  const clean = parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    if (ni.attributes.normal) ni.deleteAttribute('normal');
    return ni;
  });
  const geo = mergeGeometries(clean, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  return mesh;
}

// =============================================================================
// 1. CENTRAL CLASSROOM BUILDING (CCB — OSM w25774674)
// =============================================================================
export default function centralClassroom({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const outer = building.rings[0];
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const y0 = Number.isFinite(building.base) ? building.base : (heightAt ? heightAt(cx, cz) : 0);

  // Derive local (u, v) axes directly from the long 88.8 m SE/East Paseo de Cesar Chavez edge
  // [-72.0,-82.7] -> [-26.5,-6.4] so every wing aligns with zero drift.
  let bestLen = 0;
  let eVx = 0.5122;
  let eVz = 0.8589;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i];
    const b = outer[(i + 1) % outer.length];
    let dx = b[0] - a[0];
    let dz = b[1] - a[1];
    const L = Math.hypot(dx, dz);
    if (L > bestLen) {
      bestLen = L;
      if (dz < 0) { dx = -dx; dz = -dz; } // orient +v toward SSE along Paseo de Cesar Chavez
      eVx = dx / L;
      eVz = dz / L;
    }
  }
  // With mesh.rotation.y = rotY = atan2(eVx, eVz):
  //   cosR = eVz, sinR = eVx
  //   world_x = cx + u * cosR + v * sinR   => local +u = (eVz, -eVx) = ENE (toward 7th St Paseo)
  //   world_z = cz - u * sinR + v * cosR   => local +v = (eVx,  eVz) = SSE (along 7th St Paseo)
  const rotY = Math.atan2(eVx, eVz);
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);
  const toUV = (wx, wz) => {
    const rx = wx - cx;
    const rz = wz - cz;
    return [rx * cosR - rz * sinR, rx * sinR + rz * cosR];
  };

  // Extract exact wing boundaries directly from the projected 17-vertex footprint
  const uvPts = outer.map(([wx, wz]) => toUV(wx, wz));
  let uMax = -Infinity, uMin = Infinity, vMin = Infinity, vMax = -Infinity;
  for (const [u, v] of uvPts) {
    if (u > uMax) uMax = u;
    if (u < uMin) uMin = u;
    if (v < vMin) vMin = v;
    if (v > vMax) vMax = v;
  }

  // Exact local coordinates verified against the 17-vertex OSM footprint of w25774674:
  const U_EAST     = uMax;      // +14.41 (Paseo de Cesar Chavez facade)
  const U_BAR_W    = -4.32;     // west wall of main 2-story bar
  const U_SW_PORCH = -8.25;     // west line of south colonnaded porch/arcade
  const U_MID_W    = -17.15;    // west wall of 1-story middle-south wing
  const U_NW_JOG   = -7.70;     // west face of bell tower jog
  const U_NW_W     = uMin;      // -17.99 (west gable wall of NW chapel/lecture wing)

  const V_NORTH    = vMin;      // -41.56 (north wall of main bar & NW wing)
  const V_NW_S     = -32.45;    // south wall of NW gable wing / north face of tower
  const V_TWR_S    = -27.05;    // south face of square bell tower (matches OSM vertex v=-27.08)
  const V_MID_N    = 9.40;      // north wall of 1-story middle-south wing
  const V_MID_S    = 20.25;     // south wall of 1-story middle-south wing
  const V_SW_N     = 23.42;     // north end of colonnaded west porch
  const V_SW_S     = 43.16;     // south end of colonnaded west porch
  const V_SOUTH    = vMax;      // +47.48 (south end wall of main bar)

  const U_BAR_MID  = (U_BAR_W + U_EAST) / 2;   // +5.04
  const V_PORTAL   = 3.00;                     // central 2-story arched Paseo entrance
  const walk = walkKit();
  const Y_FOOT     = -0.60;
  const Y_PLINTH   = 0.92;
  const Y_EAVE     = 8.45;
  const Y_RIDGE    = 11.95;
  const Y_SOUTH    = 5.82;
  const V_BREAK    = V_MID_S;

  // Classic 1920s California Spanish Colonial Revival palette
  const C = {
    stucco:      '#ece6d7', // warm cream-ivory stucco walls
    stuccoLite:  '#f2ede1', // bright stucco chimney & arch highlight
    stuccoShade: '#e1dac9', // subtle stucco pilasters, belt courses & recessed reveals
    plinth:      '#dbd4c4', // subtly darker cream base plinth
    plinthCap:   '#e6dfd1', // moulded plinth water-table cap
    roof:        '#b05a3e', // red-brown clay barrel-tile roofs
    roofShade:   '#9c4d34', // deeper clay tile & barrel-tile rib shading
    roofRidge:   '#8c422b', // terracotta roof ridge, hip caps & eave fascia trim
    roofDeck:    '#a86750', // muted terracotta-brown flat inner roof deck on lower south wing
    brick:       '#a65139', // terracotta brick arched window frames & portal voussoirs
    brickDark:   '#873f2c', // shaded brick trim / medallions
    tileAccent:  '#607d87', // muted blue-grey Spanish ceramic tile panels & belfry trim
    tileLight:   '#c7d0cc', // pale patterned ceramic tile inlay on arched windows & oculus
    sailCloth:   '#d8dce0', // light grey triangular courtyard shade sail
    soffit:      '#725742', // warm dark-wood overhanging eave soffit
    glass:       '#364958', // multi-pane classroom & portal glass (glow = 0.50 at night)
    glassDeep:   '#24333f', // recessed vestibule / belfry shadow glass
    mullion:     '#f3efe6', // crisp off-white wood-sash mullions & window frames
    sill:        '#e4ddd0', // cream cast-stone window sills & corbels
    recess:      '#22272c', // deep recessed arched vestibule & belfry shadow interior
    iron:        '#272b30', // wrought-iron Juliet balconies, belfry rails, lanterns, finial
    doorWood:    '#5c4230', // warm dark-stained entry doors
    bellBronze:  '#665441', // cast bronze bell silhouette inside belfry
    concrete:    '#d3cdc0', // entry steps, cheek walls, lawn retaining terrace & mow-curb
    concCap:     '#e1dcd0', // concrete seat-wall coping & step treads
    lawn:        '#5d9345', // green campus lawn strip & play courtyard grass
    lawnBright:  '#699f4f', // sunlit inner play-courtyard turf
    hedge:       '#3d6c2f', // trimmed green boxwood perimeter hedge
    hedgeTop:    '#4d7e3d', // sunlit top surface of trimmed boxwood hedge
    fenceSilver: '#bcc4ca', // silver chain-link fence posts, rails & diamond mesh
    fenceDark:   '#98a2aa', // shaded chain-link mesh return
    benchWood:   '#68452f', // dark-wood campus benches along Paseo lawn edge
    benchMetal:  '#262b30', // black-metal bench frames
    binBody:     '#cfc5b4', // square tan concrete campus trash bin
    binTrim:     '#dfd7c8', // concrete trash bin collar
    binLid:      '#282d32', // dark recessed bin hood
    lanternGlow: '#ffe2a6', // warm night entrance & tower lantern glow
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    parts.push(paint(geo, col, glow));
  };

  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yA, yB), b1 = Math.max(yA, yB);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 1e-4 || b1 - b0 < 1e-4 || c1 - c0 < 1e-4) return;
    push(
      new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2),
      col,
      glow
    );
  };

  const quad = (a, b, c, d, col, glow = 0) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    push(g, col, glow);
  };

  const tri = (a, b, c, col, glow = 0) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    push(g, col, glow);
  };

  // Auto-oriented planar quad facing UP (faceUp=true) or DOWN (faceUp=false) for roofs & soffits
  const slopeQuad = (a, b, c, d, col, faceUp = true) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const ny = uz * vx - ux * vz;
    if ((faceUp && ny >= 0) || (!faceUp && ny <= 0)) quad(a, b, c, d, col);
    else quad(a, d, c, b, col);
  };

  const slopeTri = (a, b, c, col, faceUp = true) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const ny = uz * vx - ux * vz;
    if ((faceUp && ny >= 0) || (!faceUp && ny <= 0)) tri(a, b, c, col);
    else tri(a, c, b, col);
  };

  // Outward-facing single quad on an axis-aligned wall face (saves 10 tris vs full BoxGeometry)
  const wallQuad = (dir, coord, a0, a1, yA, yB, col, glow = 0) => {
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
    const yb = Math.min(yA, yB), yt = Math.max(yA, yB);
    if (hi - lo < 1e-4 || yt - yb < 1e-4) return;
    if (dir === 'W') quad([coord, yb, lo], [coord, yb, hi], [coord, yt, hi], [coord, yt, lo], col, glow);
    else if (dir === 'E') quad([coord, yb, hi], [coord, yb, lo], [coord, yt, lo], [coord, yt, hi], col, glow);
    else if (dir === 'N') quad([hi, yb, coord], [lo, yb, coord], [lo, yt, coord], [hi, yt, coord], col, glow);
    else quad([lo, yb, coord], [hi, yb, coord], [hi, yt, coord], [lo, yt, coord], col, glow);
  };

  // Oriented beam between two 3D points (terracotta ridge caps, hip tiles, gable bargeboards)
  const ridgeBeam = (p0, p1, w, h, col) => {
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
    push(g, col);
  };

  // Extruded panel with semicircular arch cutout along X (wall normal +/-u) or Z (wall normal +/-v)
  function archedPanelX(uStart, depth, vCenter, width, yBot, yTop, archR, archSpring, col) {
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

  // Semicircular arch trim ring on a wall face (terracotta voussoir surround)
  function archRing(dir, coord, centerAlong, springY, rIn, rOut, segs, col) {
    const sgn = (dir === 'E' || dir === 'S') ? 1 : -1;
    const c = coord + sgn * 0.045;
    for (let i = 0; i < segs; i++) {
      const a0 = Math.PI * (i / segs);
      const a1 = Math.PI * ((i + 1) / segs);
      const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
      const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
      const p0i = centerAlong + ca0 * rIn, y0i = springY + sa0 * rIn;
      const p1i = centerAlong + ca1 * rIn, y1i = springY + sa1 * rIn;
      const p0o = centerAlong + ca0 * rOut, y0o = springY + sa0 * rOut;
      const p1o = centerAlong + ca1 * rOut, y1o = springY + sa1 * rOut;
      if (dir === 'W') quad([c, y0i, p0i], [c, y0o, p0o], [c, y1o, p1o], [c, y1i, p1i], col);
      else if (dir === 'E') quad([c, y1i, p1i], [c, y0i, p0i], [c, y0o, p0o], [c, y1o, p1o], col);
      else if (dir === 'N') quad([p0i, y0i, c], [p1i, y1i, c], [p1o, y1o, c], [p0o, y0o, c], col);
      else quad([p1i, y1i, c], [p0i, y0i, c], [p0o, y0o, c], [p1o, y1o, c], col);
    }
  }

  // Semicircular arched glass fanlight fill on a wall face
  function archFan(dir, coord, centerAlong, springY, rad, segs, col, glow = 0.5) {
    for (let i = 0; i < segs; i++) {
      const a0 = Math.PI * (i / segs);
      const a1 = Math.PI * ((i + 1) / segs);
      const p0 = centerAlong + Math.cos(a0) * rad, y0a = springY + Math.sin(a0) * rad;
      const p1 = centerAlong + Math.cos(a1) * rad, y1a = springY + Math.sin(a1) * rad;
      if (dir === 'W') tri([coord, springY, centerAlong], [coord, y0a, p0], [coord, y1a, p1], col, glow);
      else if (dir === 'E') tri([coord, springY, centerAlong], [coord, y1a, p1], [coord, y0a, p0], col, glow);
      else if (dir === 'S') tri([centerAlong, springY, coord], [p0, y0a, coord], [p1, y1a, coord], col, glow);
      else tri([centerAlong, springY, coord], [p1, y1a, coord], [p0, y0a, coord], col, glow);
    }
  }

  // Crisp multi-pane Spanish Revival wood-sash window (single, paired, or tripled)
  // Uses outward wallQuads for glass/mullions + proud cast-stone sill to stay crisp and lean on triangles.
  function addWindowGroup(dir, wallCoord, centerAlong, yBot, yTop, panes = 2, paneW = 1.02, gap = 0.20) {
    const sgn = (dir === 'E' || dir === 'S') ? 1 : -1;
    const totalW = panes * paneW + (panes - 1) * gap;
    const a0 = centerAlong - totalW / 2;
    const a1 = centerAlong + totalW / 2;

    // Projecting cream cast-stone sill beneath the window group
    if (dir === 'E' || dir === 'W') {
      box(wallCoord, wallCoord + sgn * 0.11, yBot - 0.13, yBot + 0.02, a0 - 0.10, a1 + 0.10, C.sill);
    } else {
      box(a0 - 0.10, a1 + 0.10, yBot - 0.13, yBot + 0.02, wallCoord, wallCoord + sgn * 0.11, C.sill);
    }

    const gCoord = wallCoord + sgn * 0.025;
    const mCoord = wallCoord + sgn * 0.048;
    const fT = 0.07; // outer wood-sash frame thickness
    const mT = 0.036; // inner muntin thickness
    const h = yTop - yBot;

    for (let p = 0; p < panes; p++) {
      const p0 = a0 + p * (paneW + gap);
      const p1 = p0 + paneW;
      const pm = (p0 + p1) / 2;
      // Glass pane (glow = 0.50 at night)
      wallQuad(dir, gCoord, p0 + fT * 0.5, p1 - fT * 0.5, yBot + fT * 0.5, yTop - fT * 0.5, C.glass, 0.50);
      // Crisp off-white wood-sash outer frame (4 strips)
      wallQuad(dir, mCoord, p0, p1, yBot, yBot + fT, C.mullion);
      wallQuad(dir, mCoord, p0, p1, yTop - fT, yTop, C.mullion);
      wallQuad(dir, mCoord, p0, p0 + fT, yBot + fT, yTop - fT, C.mullion);
      wallQuad(dir, mCoord, p1 - fT, p1, yBot + fT, yTop - fT, C.mullion);
      // Central vertical mullion & 2 horizontal transoms (classic 6-over-6 / multi-pane rhythm)
      wallQuad(dir, mCoord, pm - mT / 2, pm + mT / 2, yBot + fT, yTop - fT, C.mullion);
      wallQuad(dir, mCoord, p0 + fT, p1 - fT, yBot + h * 0.36 - mT / 2, yBot + h * 0.36 + mT / 2, C.mullion);
      wallQuad(dir, mCoord, p0 + fT, p1 - fT, yBot + h * 0.68 - mT / 2, yBot + h * 0.68 + mT / 2, C.mullion);
    }
  }

  // Hipped clay-tile roof over rectangular plan [u0..u1, v0..v1] with ridge along V (ridgeAlongV=true) or U
  function hippedRoof(u0, u1, v0, v1, yEave, yRidge, ov, ridgeAlongV = true, addRibs = true) {
    const ua = u0 - ov, ub = u1 + ov;
    const va = v0 - ov, vb = v1 + ov;
    const um = (ua + ub) / 2, vm = (va + vb) / 2;
    const hw = (ub - ua) / 2, hl = (vb - va) / 2;
    const yOuter = yEave - 0.24;

    // Underside dark-wood eave soffit framing the overhang
    slopeQuad([ua, yOuter, va], [ub, yOuter, va], [ub, yOuter, vb], [ua, yOuter, vb], C.soffit, false);
    // Terracotta eave fascia lip around all 4 overhang edges
    box(ua - 0.03, ub + 0.03, yOuter - 0.03, yOuter + 0.13, va - 0.04, va + 0.06, C.roofRidge);
    box(ua - 0.03, ub + 0.03, yOuter - 0.03, yOuter + 0.13, vb - 0.06, vb + 0.04, C.roofRidge);
    box(ua - 0.04, ua + 0.06, yOuter - 0.03, yOuter + 0.13, va, vb, C.roofRidge);
    box(ub - 0.06, ub + 0.04, yOuter - 0.03, yOuter + 0.13, va, vb, C.roofRidge);

    const cNW = [ua, yOuter, va], cNE = [ub, yOuter, va];
    const cSE = [ub, yOuter, vb], cSW = [ua, yOuter, vb];

    if (ridgeAlongV) {
      const rHalf = Math.max(0.2, hl - hw * 0.92);
      const rN = [um, yRidge, vm - rHalf];
      const rS = [um, yRidge, vm + rHalf];
      slopeQuad(cNE, cSE, rS, rN, C.roof, true);        // east slope
      slopeQuad(cSW, cNW, rN, rS, C.roof, true);        // west slope
      slopeTri(cNW, cNE, rN, C.roofShade, true);        // north hip
      slopeTri(cSE, cSW, rS, C.roofShade, true);        // south hip
      // Terracotta ridge & hip cap beams
      ridgeBeam(rN, rS, 0.28, 0.22, C.roofRidge);
      ridgeBeam(cNW, rN, 0.22, 0.18, C.roofRidge);
      ridgeBeam(cNE, rN, 0.22, 0.18, C.roofRidge);
      ridgeBeam(cSW, rS, 0.22, 0.18, C.roofRidge);
      ridgeBeam(cSE, rS, 0.22, 0.18, C.roofRidge);

      // Subtle repeating clay barrel-tile slope ribs (clean visual texture, low tri count)
      if (addRibs) {
        const step = 3.2;
        for (let v = rN[2] + 1.4; v < rS[2] - 1.0; v += step) {
          ridgeBeam([ub - 0.05, yOuter + 0.04, v], [um + 0.12, yRidge - 0.02, v], 0.08, 0.07, C.roofShade);
          ridgeBeam([ua + 0.05, yOuter + 0.04, v], [um - 0.12, yRidge - 0.02, v], 0.08, 0.07, C.roofShade);
        }
      }
    } else {
      const rHalf = Math.max(0.2, hw - hl * 0.92);
      const rW = [um - rHalf, yRidge, vm];
      const rE = [um + rHalf, yRidge, vm];
      slopeQuad(cNW, cNE, rE, rW, C.roof, true);        // north slope
      slopeQuad(cSE, cSW, rW, rE, C.roof, true);        // south slope
      slopeTri(cSW, cNW, rW, C.roofShade, true);        // west hip
      slopeTri(cNE, cSE, rE, C.roofShade, true);        // east hip
      ridgeBeam(rW, rE, 0.26, 0.20, C.roofRidge);
      ridgeBeam(cNW, rW, 0.20, 0.16, C.roofRidge);
      ridgeBeam(cSW, rW, 0.20, 0.16, C.roofRidge);
      ridgeBeam(cNE, rE, 0.20, 0.16, C.roofRidge);
      ridgeBeam(cSE, rE, 0.20, 0.16, C.roofRidge);
    }
  }

  // Dark-wood & black-metal campus bench helper
  function addCampusBench(bu, bv, facingDir = 'E') {
    const len = 1.85;
    const isEW = facingDir === 'E' || facingDir === 'W';
    const sgn = (facingDir === 'E' || facingDir === 'S') ? 1 : -1;
    // 3 metal leg frames along the bench length
    for (const d of [-0.74, 0, 0.74]) {
      if (isEW) {
        box(bu - 0.28, bu + 0.28, 0.0, 0.44, bv + d - 0.03, bv + d + 0.03, C.benchMetal);
        box(bu - sgn * 0.26 - 0.03, bu - sgn * 0.26 + 0.03, 0.44, 0.86, bv + d - 0.03, bv + d + 0.03, C.benchMetal);
      } else {
        box(bu + d - 0.03, bu + d + 0.03, 0.0, 0.44, bv - 0.28, bv + 0.28, C.benchMetal);
        box(bu + d - 0.03, bu + d + 0.03, 0.44, 0.86, bv - sgn * 0.26 - 0.03, bv - sgn * 0.26 + 0.03, C.benchMetal);
      }
    }
    // 2 dark-wood seat slats + 2 backrest slats
    for (const off of [-0.14, 0.10]) {
      if (isEW) box(bu + off - 0.09, bu + off + 0.09, 0.43, 0.48, bv - len / 2, bv + len / 2, C.benchWood);
      else box(bu - len / 2, bu + len / 2, 0.43, 0.48, bv + off - 0.09, bv + off + 0.09, C.benchWood);
    }
    for (const yh of [0.60, 0.78]) {
      if (isEW) box(bu - sgn * 0.24 - 0.04, bu - sgn * 0.24 + 0.04, yh - 0.06, yh + 0.06, bv - len / 2, bv + len / 2, C.benchWood);
      else box(bu - len / 2, bu + len / 2, yh - 0.06, yh + 0.06, bv - sgn * 0.24 - 0.04, bv - sgn * 0.24 + 0.04, C.benchWood);
    }
  }

  // Square tan concrete campus trash receptacle
  function addTrashBin(tu, tv) {
    box(tu - 0.26, tu + 0.26, -0.05, 0.12, tv - 0.26, tv + 0.26, C.plinth);
    box(tu - 0.32, tu + 0.32, 0.12, 0.82, tv - 0.32, tv + 0.32, C.binBody);
    box(tu - 0.35, tu + 0.35, 0.82, 0.90, tv - 0.35, tv + 0.35, C.binTrim);
    box(tu - 0.24, tu + 0.24, 0.90, 0.96, tv - 0.24, tv + 0.24, C.binLid);
  }

  // ===========================================================================
  // 1. MAIN 2-STORY CENTRAL & EAST BAR (u = -4.32 .. +14.41, v = -41.56 .. +47.48)
  // ===========================================================================
  // Sunk base plinth + water-table cap
  box(U_BAR_W - 0.08, U_EAST + 0.08, Y_FOOT, Y_PLINTH, V_NORTH - 0.08, V_SOUTH + 0.08, C.plinth);
  box(U_BAR_W - 0.11, U_EAST + 0.11, Y_PLINTH, Y_PLINTH + 0.12, V_NORTH - 0.11, V_SOUTH + 0.11, C.plinthCap);
  // Main 2-story cream stucco body (split around recessed central Paseo portal; drops to 1-story south of V_BREAK)
  box(U_BAR_W, U_EAST, Y_PLINTH + 0.12, Y_EAVE, V_NORTH, V_PORTAL - 2.45, C.stucco);
  box(U_BAR_W, U_EAST, Y_PLINTH + 0.12, Y_EAVE, V_PORTAL + 2.45, V_BREAK, C.stucco);
  box(U_BAR_W, U_EAST, Y_PLINTH + 0.12, Y_SOUTH, V_BREAK, V_SOUTH, C.stucco);
  // Rear/inner wall behind the central 2-story recessed portal so the archway reads with real depth
  box(U_BAR_W, U_EAST - 0.85, Y_PLINTH + 0.12, Y_EAVE, V_PORTAL - 2.45, V_PORTAL + 2.45, C.stucco);

  // Upper eave frieze band along main 2-story bar; east Paseo belt & pilasters kept on east face only
  // (west lawn photos show clean smooth cream stucco without pilasters or mid-floor belt)
  box(U_EAST - 0.04, U_EAST + 0.06, 4.72, 4.94, V_NORTH - 0.06, V_PORTAL - 2.85, C.stuccoShade);
  box(U_EAST - 0.04, U_EAST + 0.06, 4.72, 4.94, V_PORTAL + 2.85, V_BREAK + 0.06, C.stuccoShade);
  box(U_BAR_W - 0.07, U_EAST + 0.07, Y_EAVE - 0.28, Y_EAVE, V_NORTH - 0.07, V_BREAK + 0.07, C.stuccoShade);
  box(U_BAR_W - 0.06, U_EAST + 0.06, Y_SOUTH - 0.24, Y_SOUTH, V_BREAK, V_SOUTH + 0.06, C.stuccoShade);

  for (const pv of [V_NORTH + 0.2, -22.5, -3.4, 9.4, V_BREAK - 0.2]) {
    box(U_EAST - 0.12, U_EAST + 0.10, Y_PLINTH + 0.12, Y_EAVE - 0.28, pv - 0.32, pv + 0.32, C.stuccoShade);
  }

  // Main hipped clay-tile roof ends over the cross wing at V_BREAK (LiDAR eave 8.45, ridge 11.95)
  hippedRoof(U_BAR_W, U_EAST, V_NORTH, V_BREAK, Y_EAVE, Y_RIDGE, 0.56, true, true);

  // Small cream stucco rooftop vent cupola on main ridge (v ~ -12, LiDAR 13.06 m, seen in ground-flower-bed & overhead)
  {
    const cU0 = U_BAR_MID - 0.78, cU1 = U_BAR_MID + 0.78;
    const cV0 = -13.3, cV1 = -10.7;
    const cYe = 12.68, cYp = 13.06;
    box(cU0, cU1, 11.35, cYe, cV0, cV1, C.stucco);
    box(cU0 - 0.06, cU1 + 0.06, cYe - 0.10, cYe, cV0 - 0.06, cV1 + 0.06, C.stuccoShade);
    for (const lv of [-12.65, -12.00, -11.35]) {
      wallQuad('W', cU0 - 0.02, lv - 0.14, lv + 0.14, 12.05, 12.48, C.recess);
      wallQuad('E', cU1 + 0.02, lv - 0.14, lv + 0.14, 12.05, 12.48, C.recess);
    }
    hippedRoof(cU0, cU1, cV0, cV1, cYe + 0.14, cYp, 0.14, true, false);
  }

  // Lower 1-story south wing roof (v = V_BREAK .. V_SOUTH): terracotta mansard skirts at 7.95 m
  // surrounding a recessed flat center roof deck at 6.04 m (LiDAR + central-classroom-ramp.jpg)
  {
    const a = U_BAR_W - 0.42, b = U_EAST + 0.42, end = V_SOUTH + 0.42;
    const e = 5.64, top = 7.95, i = 0.95, j = 9.3, k = 42.2;
    const nw = [i, top, V_BREAK], ne = [j, top, V_BREAK], sw = [i, top, k], se = [j, top, k];
    slopeQuad([a, e, V_BREAK], nw, sw, [a, e, end], C.roof, true);
    slopeQuad([b, e, V_BREAK], ne, se, [b, e, end], C.roof, true);
    slopeQuad([a, e, end], sw, se, [b, e, end], C.roofShade, true);
    slopeQuad([a, e, V_BREAK], [b, e, V_BREAK], [b, e, end], [a, e, end], C.soffit, false);
    // Recessed flat center roof deck & inner mansard parapet walls
    box(i, j, Y_SOUTH - 0.10, 6.04, V_BREAK, k, C.roofDeck);
    wallQuad('E', i, V_BREAK, k, 6.04, top, C.roofShade);
    wallQuad('W', j, V_BREAK, k, 6.04, top, C.roofShade);
    wallQuad('N', k, i, j, 6.04, top, C.roofShade);
    // Crisp terracotta ridge, hip caps & eave fascia lips
    ridgeBeam(nw, sw, 0.22, 0.18, C.roofRidge);
    ridgeBeam(ne, se, 0.22, 0.18, C.roofRidge);
    ridgeBeam(sw, se, 0.22, 0.18, C.roofRidge);
    ridgeBeam(sw, [a, e, end], 0.18, 0.15, C.roofRidge);
    ridgeBeam(se, [b, e, end], 0.18, 0.15, C.roofRidge);
    box(a - 0.03, b + 0.03, e - 0.03, e + 0.12, end - 0.06, end + 0.04, C.roofRidge);
    box(a - 0.04, a + 0.06, e - 0.03, e + 0.12, V_BREAK, end, C.roofRidge);
    box(b - 0.06, b + 0.04, e - 0.03, e + 0.12, V_BREAK, end, C.roofRidge);
  }

  // ---------------------------------------------------------------------------
  // CENTRAL 2-STORY RECESSED ARCHED MAIN ENTRANCE PORTAL (East Paseo facade)
  // ---------------------------------------------------------------------------
  {
    const pProj = 0.34;
    const pFace = U_EAST + pProj;
    const archR = 2.25;
    const springY = 6.20;

    // Projecting cream stucco entrance frontispiece with grand 2-story arched opening
    archedPanelX(U_EAST - 0.85, 0.85 + pProj, V_PORTAL, 5.70, 0.35, Y_EAVE + 0.65, archR, springY, C.stucco);
    // Flanking projecting stucco piers & ornamental stepped Spanish parapet crown
    box(U_EAST - 0.05, pFace + 0.06, Y_EAVE + 0.65, Y_EAVE + 0.90, V_PORTAL - 2.95, V_PORTAL + 2.95, C.stuccoShade);
    box(U_EAST - 0.08, pFace + 0.12, Y_EAVE + 0.90, Y_EAVE + 1.08, V_PORTAL - 3.05, V_PORTAL + 3.05, C.roofRidge);
    // Small gabled clay-tile rooflet crowning the central entrance pavilion
    slopeTri([pFace + 0.08, Y_EAVE + 1.06, V_PORTAL - 3.05], [pFace + 0.08, Y_EAVE + 1.06, V_PORTAL + 3.05], [U_EAST - 1.2, Y_RIDGE - 0.15, V_PORTAL], C.roof, true);

    // Terracotta brick jambs & semicircular voussoir arch surround proud of the portal face
    for (const sgn of [-1, 1]) {
      box(pFace - 0.04, pFace + 0.06, 0.36, springY, V_PORTAL + sgn * archR - 0.14, V_PORTAL + sgn * archR + 0.14, C.brick);
    }
    archRing('E', pFace, V_PORTAL, springY, archR - 0.04, archR + 0.24, 12, C.brick);

    // Deep shaded vestibule backing inside the 2-story recessed arch
    const vBack = U_EAST - 0.82;
    box(vBack - 0.08, vBack + 0.04, 0.32, springY + archR + 0.10, V_PORTAL - archR - 0.06, V_PORTAL + archR + 0.06, C.recess);

    // Ground-floor double glass entrance doors + sidelights + arched transom
    const dFace = vBack + 0.10;
    box(vBack, dFace + 0.06, 0.36, 3.35, V_PORTAL - 1.85, V_PORTAL + 1.85, C.doorWood);
    wallQuad('E', dFace + 0.07, V_PORTAL - 0.95, V_PORTAL - 0.06, 0.72, 2.78, C.glass, 0.55);
    wallQuad('E', dFace + 0.07, V_PORTAL + 0.06, V_PORTAL + 0.95, 0.72, 2.78, C.glass, 0.55);
    wallQuad('E', dFace + 0.07, V_PORTAL - 1.72, V_PORTAL - 1.12, 0.72, 2.78, C.glass, 0.50);
    wallQuad('E', dFace + 0.07, V_PORTAL + 1.12, V_PORTAL + 1.72, 0.72, 2.78, C.glass, 0.50);
    // Crisp door transom bar & mullion
    wallQuad('E', dFace + 0.09, V_PORTAL - 1.80, V_PORTAL + 1.80, 2.86, 2.96, C.mullion);
    wallQuad('E', dFace + 0.08, V_PORTAL - 1.72, V_PORTAL + 1.72, 2.98, 3.32, C.glass, 0.50);

    // Floor 2 tall arched window inside the upper portal niche
    wallQuad('E', dFace + 0.07, V_PORTAL - 1.65, V_PORTAL + 1.65, 4.78, springY, C.glass, 0.50);
    archFan('E', dFace + 0.07, V_PORTAL, springY, 1.65, 10, C.glass, 0.50);
    // Vertical & horizontal wood mullions across the floor 2 portal window
    for (const mv of [-0.82, 0, 0.82]) {
      wallQuad('E', dFace + 0.09, V_PORTAL + mv - 0.04, V_PORTAL + mv + 0.04, 4.78, springY + 1.15, C.mullion);
    }
    wallQuad('E', dFace + 0.09, V_PORTAL - 1.68, V_PORTAL + 1.68, springY - 0.04, springY + 0.06, C.mullion);

    // Wrought-iron Juliet balcony at floor 2 (stone floor slab, corbels, top/bottom rails & vertical balusters)
    const bU0 = vBack + 0.04;
    const bU1 = pFace + 0.42;
    box(bU0, bU1, 4.50, 4.72, V_PORTAL - 2.15, V_PORTAL + 2.15, C.sill);
    for (const cv of [-1.75, -0.60, 0.60, 1.75]) {
      box(pFace - 0.04, bU1 - 0.06, 4.18, 4.50, V_PORTAL + cv - 0.12, V_PORTAL + cv + 0.12, C.stuccoShade);
    }
    // Wrought-iron balcony rails (front + sides)
    box(bU1 - 0.06, bU1, 5.56, 5.63, V_PORTAL - 2.12, V_PORTAL + 2.12, C.iron);
    box(bU1 - 0.06, bU1, 4.74, 4.80, V_PORTAL - 2.12, V_PORTAL + 2.12, C.iron);
    for (const sgn of [-1, 1]) {
      box(pFace, bU1, 5.56, 5.63, V_PORTAL + sgn * 2.10 - 0.03, V_PORTAL + sgn * 2.10 + 0.03, C.iron);
      box(pFace, bU1, 4.74, 4.80, V_PORTAL + sgn * 2.10 - 0.03, V_PORTAL + sgn * 2.10 + 0.03, C.iron);
    }
    // Wrought-iron vertical pickets across the Juliet balcony
    for (let i = -8; i <= 8; i++) {
      const bv = V_PORTAL + i * 0.25;
      box(bU1 - 0.05, bU1 - 0.01, 4.72, 5.60, bv - 0.018, bv + 0.018, C.iron);
    }

    // Flanking wrought-iron entry lantern sconces (glow = 0.85 at night)
    for (const sgn of [-1, 1]) {
      const lv = V_PORTAL + sgn * 2.66;
      box(pFace, pFace + 0.24, 2.75, 2.83, lv - 0.05, lv + 0.05, C.iron);
      box(pFace + 0.12, pFace + 0.30, 2.83, 3.22, lv - 0.10, lv + 0.10, C.lanternGlow, 0.85);
      box(pFace + 0.10, pFace + 0.32, 3.22, 3.30, lv - 0.12, lv + 0.12, C.iron);
    }

    // Flanking concrete entry steps & cheek walls descending to Paseo de Cesar Chavez
    for (const [o, w, y] of [[0.95, 2.85, 0.36], [1.55, 3.05, 0.24], [2.15, 3.20, 0.12]]) walk.box(U_EAST - 0.1, pFace + o, V_PORTAL - w, V_PORTAL + w, Y_FOOT, y);
    for (const sgn of [-1, 1]) walk.wall(pFace, pFace + 2.28, V_PORTAL + sgn * 2.90, V_PORTAL + sgn * 3.37, Y_FOOT, 0.7);
    box(U_EAST - 0.85, pFace + 0.95, Y_FOOT, 0.36, V_PORTAL - 2.85, V_PORTAL + 2.85, C.concCap);
    box(pFace + 0.95, pFace + 1.55, Y_FOOT, 0.24, V_PORTAL - 3.05, V_PORTAL + 3.05, C.concrete);
    box(pFace + 1.55, pFace + 2.15, Y_FOOT, 0.12, V_PORTAL - 3.20, V_PORTAL + 3.20, C.concrete);
    for (const sgn of [-1, 1]) {
      const cv = V_PORTAL + sgn * 3.12;
      box(pFace, pFace + 2.25, Y_FOOT, 0.62, cv - 0.22, cv + 0.22, C.concrete);
      box(pFace - 0.02, pFace + 2.28, 0.62, 0.70, cv - 0.25, cv + 0.25, C.concCap);
    }
  }

  // ---------------------------------------------------------------------------
  // RHYTHMIC 2-STORY PAIRED & TRIPLED WINDOWS (East Paseo, West Courtyard, N & S Ends)
  // ---------------------------------------------------------------------------
  // East Paseo facade (north and south of central portal): 2 stories north of V_BREAK, 1 story south
  const eastBays = [
    [-37.5, 2], [-31.8, 3], [-25.8, 2], [-19.4, 3], [-13.2, 2], [-7.2, 3],
    [12.8, 3], [19.0, 2], [25.2, 3], [31.5, 2], [37.4, 3], [43.0, 2],
  ];
  for (const [bv, panes] of eastBays) {
    addWindowGroup('E', U_EAST, bv, 1.80, 4.25, panes, 1.00, 0.18);
    if (bv < V_BREAK) addWindowGroup('E', U_EAST, bv, 5.25, 7.62, panes, 1.00, 0.18);
  }

  // West Courtyard Lawn facade (between tower at -27.05 and middle-south wing at +9.40)
  // Rhythm matched to ground-tower-end.jpg, ground-wing.jpg, and ground-from-lawn.jpg:
  // Upper floor: paired window, small single high window, then paired classroom windows
  addWindowGroup('W', U_BAR_W, -23.4, 5.45, 7.55, 2, 0.88, 0.14);
  addWindowGroup('W', U_BAR_W, -19.2, 6.00, 7.55, 1, 0.90, 0.00);
  for (const bv of [-14.2, -7.8, -1.6, 4.6]) {
    addWindowGroup('W', U_BAR_W, bv, 5.45, 7.55, 2, 0.96, 0.16);
  }
  // Ground floor: triple tall windows, diamond-lattice vent grille, then paired classroom windows
  addWindowGroup('W', U_BAR_W, -23.2, 1.75, 4.15, 3, 0.78, 0.42);
  // Decorative diamond-lattice stucco vent grille at v = -18.5 (visible in all three west lawn photos)
  {
    const gv = -18.5;
    wallQuad('W', U_BAR_W - 0.025, gv - 0.42, gv + 0.42, 2.05, 3.85, C.recess);
    for (let r = 0; r < 5; r++) {
      const y0g = 2.15 + r * 0.34;
      ridgeBeam([U_BAR_W - 0.04, y0g, gv - 0.40], [U_BAR_W - 0.04, y0g + 0.34, gv + 0.40], 0.04, 0.05, C.stucco);
      ridgeBeam([U_BAR_W - 0.04, y0g + 0.34, gv - 0.40], [U_BAR_W - 0.04, y0g, gv + 0.40], 0.04, 0.05, C.stucco);
    }
  }
  for (const bv of [-14.2, -7.8, -1.6, 4.6]) {
    addWindowGroup('W', U_BAR_W, bv, 1.75, 4.15, 2, 0.96, 0.34);
  }
  // West 2nd-story windows above the 1-story middle-south wing (v = 9.40 .. 20.25)
  for (const [bv, panes] of [[12.6, 2], [17.4, 2]]) {
    addWindowGroup('W', U_BAR_W, bv, 5.75, 7.62, panes, 0.98, 0.18);
  }
  // North end of main bar (east of NW wing, u = -4.32 .. +14.41)
  for (const [bu, panes] of [[1.0, 3], [6.8, 2], [11.4, 2]]) {
    addWindowGroup('N', V_NORTH, bu, 1.80, 4.25, panes, 0.98, 0.18);
    addWindowGroup('N', V_NORTH, bu, 5.25, 7.62, panes, 0.98, 0.18);
  }
  // South end of lower 1-story wing facing Paseo de San Antonio (central double door + windows, central-classroom-ramp.jpg)
  addWindowGroup('S', V_SOUTH, 0.4, 1.65, 3.85, 2, 0.90, 0.16);
  addWindowGroup('S', V_SOUTH, 9.6, 1.65, 3.85, 2, 0.90, 0.16);
  addWindowGroup('S', V_SOUTH, 12.6, 1.65, 3.85, 1, 0.85, 0.00);
  wallQuad('S', V_SOUTH + 0.03, 3.95, 6.15, 0.20, 3.10, C.mullion);
  wallQuad('S', V_SOUTH + 0.05, 4.10, 4.98, 0.45, 2.85, C.glass, 0.50);
  wallQuad('S', V_SOUTH + 0.05, 5.12, 6.00, 0.45, 2.85, C.glass, 0.50);
  {
    const sMed = new THREE.CylinderGeometry(0.32, 0.32, 0.10, 12);
    sMed.rotateX(Math.PI / 2);
    sMed.translate(5.05, 4.55, V_SOUTH + 0.04);
    push(sMed, C.brickDark);
  }

  // ---------------------------------------------------------------------------
  // EAST PASEO STEPPED CONCRETE LAWN RETAINING TERRACE, SEAT WALLS, BENCHES & BINS
  // ---------------------------------------------------------------------------
  const addLawnTerrace = (va, vb) => {
    // Raised green lawn bed framed by stepped architectural concrete seat wall along Paseo edge
    box(U_EAST + 0.08, U_EAST + 3.65, Y_FOOT, 0.28, va, vb, C.lawn);
    // Outer low concrete retaining / seat wall (h = 0.48 m) + beveled coping
    box(U_EAST + 3.55, U_EAST + 4.05, Y_FOOT, 0.44, va, vb, C.concrete);
    box(U_EAST + 3.52, U_EAST + 4.08, 0.44, 0.52, va - 0.03, vb + 0.03, C.concCap);
    // Low outer curb toe-step
    box(U_EAST + 4.05, U_EAST + 4.32, Y_FOOT, 0.16, va, vb, C.concrete);
    // End retaining returns back to the stucco wall
    box(U_EAST + 0.08, U_EAST + 4.05, Y_FOOT, 0.44, va - 0.30, va, C.concrete);
    box(U_EAST + 0.08, U_EAST + 4.05, Y_FOOT, 0.44, vb, vb + 0.30, C.concrete);
    box(U_EAST + 0.08, U_EAST + 4.08, 0.44, 0.52, va - 0.32, va + 0.02, C.concCap);
    box(U_EAST + 0.08, U_EAST + 4.08, 0.44, 0.52, vb - 0.02, vb + 0.32, C.concCap);
    // Trimmed low foundation hedge hugging the stucco plinth
    box(U_EAST + 0.14, U_EAST + 0.92, 0.24, 0.88, va + 0.45, vb - 0.45, C.hedge);
    box(U_EAST + 0.18, U_EAST + 0.88, 0.88, 0.94, va + 0.50, vb - 0.50, C.hedgeTop);
  };
  addLawnTerrace(-39.5, -1.2);
  addLawnTerrace(7.2, 45.2);

  // Dark-wood campus benches & concrete trash bins along the Paseo lawn edge
  addCampusBench(U_EAST + 4.65, -26.5, 'E');
  addCampusBench(U_EAST + 4.65, -8.5, 'E');
  addCampusBench(U_EAST + 4.65, 14.5, 'E');
  addCampusBench(U_EAST + 4.65, 32.5, 'E');
  addTrashBin(U_EAST + 4.55, -2.0);
  addTrashBin(U_EAST + 4.55, 8.0);

  // ===========================================================================
  // 2. ICONIC SQUARE SPANISH BELL TOWER & SLENDER WHITE CHIMNEY (NW Junction)
  // ===========================================================================
  {
    const twU0 = U_NW_JOG;       // -7.70
    const twU1 = -2.05;          // 5.65 m E-W (matches LiDAR roof edges)
    const twV0 = V_NW_S;         // -32.45
    const twV1 = V_TWR_S;        // -27.05 (5.40 m N-S, matches OSM vertex v=-27.08)
    const twUM = (twU0 + twU1) / 2;
    const twVM = (twV0 + twV1) / 2;
    const Y_BELFRY_BOT = 11.15;
    const Y_BELFRY_TOP = 14.05;
    const Y_TWR_EAVE   = 14.65;
    const Y_TWR_PEAK   = 15.75;

    // Lower smooth cream stucco tower shaft (photos show clean stucco without pilasters or mid-belt)
    box(twU0 - 0.08, twU1 + 0.08, Y_FOOT, 0.95, twV0 - 0.08, twV1 + 0.08, C.plinth);
    box(twU0 - 0.10, twU1 + 0.10, 0.95, 1.06, twV0 - 0.10, twV1 + 0.10, C.plinthCap);
    // Split lower west edge around the recessed ground-floor arched doorway on the WEST (-u) face
    box(twU0 + 0.55, twU1, 1.06, 3.70, twV0, twV1, C.stucco);
    box(twU0, twU0 + 0.55, 1.06, 3.70, twV0, twVM - 1.35, C.stucco);
    box(twU0, twU0 + 0.55, 1.06, 3.70, twVM + 1.35, twV1, C.stucco);
    box(twU0, twU1, 3.70, Y_BELFRY_BOT, twV0, twV1, C.stucco);

    // Deep dark recessed belfry chamber core + cast bronze bell silhouette inside
    box(twU0 + 0.58, twU1 - 0.58, Y_BELFRY_BOT, Y_BELFRY_TOP + 0.15, twV0 + 0.58, twV1 - 0.58, C.recess);
    const bell = new THREE.CylinderGeometry(0.26, 0.52, 0.88, 10);
    bell.translate(twUM, Y_BELFRY_BOT + 1.45, twVM);
    push(bell, C.bellBronze);

    // Belfry level: 4 walls with paired semicircular arched openings and slender central mullion
    const wallT = 0.60;
    const bayW = 1.98;
    const archR = 0.68;
    const archSpring = 13.30;
    const belfryOffsets = [-0.99, 0.99];

    // Corner piers of belfry level
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const pu0 = su < 0 ? twU0 : twU1 - 0.86;
      const pv0 = sv < 0 ? twV0 : twV1 - 0.74;
      box(pu0, pu0 + 0.86, Y_BELFRY_BOT, Y_TWR_EAVE, pv0, pv0 + 0.74, C.stucco);
    }
    // Paired arched spandrel panels on all 4 faces (no red brick arch rings; subtle blue-grey tile trim above)
    for (const off of belfryOffsets) {
      archedPanelX(twU0, wallT, twVM + off, bayW, Y_BELFRY_BOT, Y_TWR_EAVE, archR, archSpring, C.stucco);
      archedPanelX(twU1 - wallT, wallT, twVM + off, bayW, Y_BELFRY_BOT, Y_TWR_EAVE, archR, archSpring, C.stucco);
      archedPanelZ(twV0, wallT, twUM + off, bayW, Y_BELFRY_BOT, Y_TWR_EAVE, archR, archSpring, C.stucco);
      archedPanelZ(twV1 - wallT, wallT, twUM + off, bayW, Y_BELFRY_BOT, Y_TWR_EAVE, archR, archSpring, C.stucco);
    }
    // Subtle decorative tile spandrel trim band above the paired belfry arches on visible faces
    wallQuad('W', twU0 - 0.025, twVM - 1.85, twVM + 1.85, archSpring + archR - 0.04, archSpring + archR + 0.16, C.tileAccent);
    wallQuad('S', twV1 + 0.025, twUM - 1.85, twUM + 1.85, archSpring + archR - 0.04, archSpring + archR + 0.16, C.tileAccent);
    wallQuad('N', twV0 - 0.025, twUM - 1.85, twUM + 1.85, archSpring + archR - 0.04, archSpring + archR + 0.16, C.tileAccent);

    // Protruding wrought-iron Juliet balcony ONLY on the WEST (-u) face (per ground-from-lawn, tower-end, wing, overhead)
    {
      const by0 = Y_BELFRY_BOT - 0.04, by1 = Y_BELFRY_BOT + 0.88;
      const span = 1.98;
      const out = twU0 - 0.46;
      box(twU0, out, by0 - 0.12, by0, twVM - span, twVM + span, C.sill);
      // Corbel brackets supporting the west Juliet balcony
      for (const cv of [-1.60, 1.60]) {
        box(twU0, out + 0.08, by0 - 0.42, by0 - 0.12, twVM + cv - 0.12, twVM + cv + 0.12, C.stuccoShade);
      }
      box(out, out + 0.04, by1 - 0.05, by1, twVM - span, twVM + span, C.iron);
      box(out, out + 0.04, by0, by0 + 0.05, twVM - span, twVM + span, C.iron);
      for (const sgn of [-1, 1]) {
        box(out, twU0, by1 - 0.05, by1, twVM + sgn * span - 0.025, twVM + sgn * span + 0.025, C.iron);
        box(out, twU0, by0, by0 + 0.05, twVM + sgn * span - 0.025, twVM + sgn * span + 0.025, C.iron);
      }
      for (let k = -6; k <= 6; k++) {
        const pv = twVM + k * 0.31;
        box(out, out + 0.035, by0, by1, pv - 0.018, pv + 0.018, C.iron);
      }
    }
    // Flush iron railings inside the N, S, E belfry openings (no protruding balcony on those faces)
    box(twUM - 1.85, twUM + 1.85, Y_BELFRY_BOT + 0.68, Y_BELFRY_BOT + 0.73, twV1 - 0.24, twV1 - 0.20, C.iron);
    box(twUM - 1.85, twUM + 1.85, Y_BELFRY_BOT + 0.68, Y_BELFRY_BOT + 0.73, twV0 + 0.20, twV0 + 0.24, C.iron);
    box(twU1 - 0.24, twU1 - 0.20, Y_BELFRY_BOT + 0.68, Y_BELFRY_BOT + 0.73, twVM - 1.85, twVM + 1.85, C.iron);

    // Small decorative dark square tile plaque centered below the west Juliet balcony (all 4 ground photos)
    wallQuad('W', twU0 - 0.025, twVM - 0.36, twVM + 0.36, 9.40, 10.12, C.tileAccent);
    wallQuad('W', twU0 - 0.035, twVM - 0.22, twVM + 0.22, 9.54, 9.98, C.tileLight);

    // Upper tower cornice and shallow red-tile pyramidal roof (LiDAR eave 14.65, peak 15.75; no cross finial)
    box(twU0 - 0.16, twU1 + 0.16, Y_TWR_EAVE - 0.24, Y_TWR_EAVE, twV0 - 0.16, twV1 + 0.16, C.stuccoShade);
    const tOv = 0.26;
    const tUa = twU0 - tOv, tUb = twU1 + tOv, tVa = twV0 - tOv, tVb = twV1 + tOv;
    const tYe = Y_TWR_EAVE - 0.14;
    const tApex = [twUM, Y_TWR_PEAK, twVM];
    slopeQuad([tUa, tYe, tVa], [tUb, tYe, tVa], [tUb, tYe, tVb], [tUa, tYe, tVb], C.soffit, false);
    slopeTri([tUa, tYe, tVa], [tUb, tYe, tVa], tApex, C.roof, true);
    slopeTri([tUb, tYe, tVa], [tUb, tYe, tVb], tApex, C.roofShade, true);
    slopeTri([tUb, tYe, tVb], [tUa, tYe, tVb], tApex, C.roof, true);
    slopeTri([tUa, tYe, tVb], [tUa, tYe, tVa], tApex, C.roofShade, true);
    for (const cPt of [[tUa, tYe, tVa], [tUb, tYe, tVa], [tUb, tYe, tVb], [tUa, tYe, tVb]]) {
      ridgeBeam(cPt, tApex, 0.18, 0.15, C.roofRidge);
    }

    // Recessed semicircular arched ground-floor doorway on the WEST (-u) face of the tower
    // (ground-tower-end.jpg, ground-wing.jpg, central-classroom-building.jpg)
    {
      const dArchR = 1.05, dSpring = 2.35;
      archedPanelX(twU0, 0.56, twVM, 2.74, 0.12, 3.72, dArchR, dSpring, C.stucco);
      // Recessed door frame & double glazed doors + semicircular glazed transom fanlight
      const dCoord = twU0 + 0.50;
      wallQuad('W', dCoord, twVM - dArchR, twVM + dArchR, 0.12, dSpring, C.mullion);
      wallQuad('W', dCoord - 0.03, twVM - 0.88, twVM - 0.08, 0.30, 2.22, C.glassDeep, 0.45);
      wallQuad('W', dCoord - 0.03, twVM + 0.08, twVM + 0.88, 0.30, 2.22, C.glassDeep, 0.45);
      wallQuad('W', dCoord - 0.04, twVM - 0.90, twVM + 0.90, 1.18, 1.28, C.mullion);
      archFan('W', dCoord, twVM, dSpring, dArchR, 10, C.glassDeep, 0.45);
      wallQuad('W', dCoord - 0.04, twVM - dArchR, twVM + dArchR, dSpring - 0.04, dSpring + 0.05, C.mullion);
      // Concrete entry threshold pad
      box(twU0 - 0.65, twU0 + 0.55, Y_FOOT, 0.14, twVM - 1.35, twVM + 1.35, C.concrete);
    }
    // 2nd-floor paired windows on tower WEST face (centered) and SOUTH face (centered on exposed stretch)
    addWindowGroup('W', twU0, twVM, 5.85, 7.25, 2, 0.66, 0.12);
    const southExposedMid = (twU0 + U_BAR_W) / 2; // -6.01
    addWindowGroup('S', twV1, southExposedMid, 5.85, 7.25, 2, 0.60, 0.10);

    // TALL SLENDER WHITE CHIMNEY STACK behind the tower's NORTH-EAST corner (LiDAR u=-2.19, v=-32.92;
    // visible rising above tower roof in ground-from-lawn, ground-flower-bed, ground-tower-end, ground-wing)
    const chU0 = -2.95, chU1 = -1.70;
    const chV0 = -33.68, chV1 = -32.45;
    const chUM = (chU0 + chU1) / 2;
    const chVM = (chV0 + chV1) / 2;
    const Y_CHIM_CAP = 18.00;
    const Y_CHIM_TOP = 19.00;

    box(chU0, chU1, Y_EAVE, Y_CHIM_CAP, chV0, chV1, C.stuccoLite);
    box(chU0 - 0.08, chU1 + 0.08, Y_CHIM_CAP - 0.12, Y_CHIM_CAP + 0.04, chV0 - 0.08, chV1 + 0.08, C.stuccoShade);
    // Chimney crown with dark rectangular flue vent slots & low clay-tile cap
    box(chU0 + 0.22, chU1 - 0.22, Y_CHIM_CAP, Y_CHIM_CAP + 0.66, chV0 + 0.22, chV1 - 0.22, C.recess);
    for (const cu of [chU0, chU1 - 0.26]) for (const cv of [chV0, chV1 - 0.26]) {
      box(cu, cu + 0.26, Y_CHIM_CAP, Y_CHIM_CAP + 0.70, cv, cv + 0.26, C.stuccoLite);
    }
    box(chU0 - 0.04, chU1 + 0.04, Y_CHIM_CAP + 0.58, Y_CHIM_CAP + 0.74, chV0 - 0.04, chV1 + 0.04, C.stuccoLite);
    const cApex = [chUM, Y_CHIM_TOP, chVM];
    const cY = Y_CHIM_CAP + 0.72;
    const cUa = chU0 - 0.12, cUb = chU1 + 0.12, cVa = chV0 - 0.12, cVb = chV1 + 0.12;
    slopeTri([cUa, cY, cVa], [cUb, cY, cVa], cApex, C.roof, true);
    slopeTri([cUb, cY, cVa], [cUb, cY, cVb], cApex, C.roofShade, true);
    slopeTri([cUb, cY, cVb], [cUa, cY, cVb], cApex, C.roof, true);
    slopeTri([cUa, cY, cVb], [cUa, cY, cVa], cApex, C.roofShade, true);
  }

  // ===========================================================================
  // 3. GABLED NW CHAPEL / LECTURE WING (u = -17.99 .. -4.32, v = -41.56 .. -32.45)
  // ===========================================================================
  {
    const nwVM = (V_NORTH + V_NW_S) / 2; // -37.00
    const Y_NW_EAVE = 5.85;
    const Y_NW_RIDGE = 7.72;

    // Cream stucco wing walls + base plinth (no horizontal band across west gable face — continuous cream stucco)
    box(U_NW_W - 0.08, U_BAR_W + 0.10, Y_FOOT, Y_PLINTH, V_NORTH - 0.08, V_NW_S + 0.08, C.plinth);
    box(U_NW_W - 0.11, U_BAR_W + 0.10, Y_PLINTH, Y_PLINTH + 0.12, V_NORTH - 0.11, V_NW_S + 0.11, C.plinthCap);
    box(U_NW_W, U_BAR_W + 0.25, Y_PLINTH + 0.12, Y_NW_EAVE, V_NORTH, V_NW_S, C.stucco);
    // Subtle eave cornice along north & south flank walls only (kept inset from west gable face)
    box(U_NW_W + 0.04, U_BAR_W, Y_NW_EAVE - 0.24, Y_NW_EAVE, V_NORTH - 0.06, V_NORTH + 0.04, C.stuccoShade);
    box(U_NW_W + 0.04, U_BAR_W, Y_NW_EAVE - 0.24, Y_NW_EAVE, V_NW_S - 0.04, V_NW_S + 0.06, C.stuccoShade);

    // Continuous triangular west gable wall (facing Smith & Carlos circular terracotta plaza at u = U_NW_W)
    tri([U_NW_W, Y_NW_EAVE, V_NORTH], [U_NW_W, Y_NW_EAVE, V_NW_S], [U_NW_W, Y_NW_RIDGE, nwVM], C.stucco);
    tri([U_NW_W + 0.25, Y_NW_EAVE, V_NW_S], [U_NW_W + 0.25, Y_NW_EAVE, V_NORTH], [U_NW_W + 0.25, Y_NW_RIDGE - 0.06, nwVM], C.stuccoShade);

    // Red-tile gable roof with tight terracotta west rake trim (ground-from-lawn.jpg & ground-flower-bed.jpg)
    const ovU = 0.16, ovV = 0.34;
    const rUa = U_NW_W - ovU, rUb = U_BAR_MID;
    const rVa = V_NORTH - ovV, rVb = V_NW_S + ovV;
    const yOut = Y_NW_EAVE - 0.14;
    const rPeakW = [rUa, Y_NW_RIDGE, nwVM];
    const rPeakE = [rUb, Y_NW_RIDGE, nwVM];
    slopeQuad([rUa, yOut, rVa], [rUb, yOut, rVa], rPeakE, rPeakW, C.roof, true);       // north slope
    slopeQuad([rUb, yOut, rVb], [rUa, yOut, rVb], rPeakW, rPeakE, C.roof, true);       // south slope
    // Side-eave soffit strips only (do not bridge across the west gable face!)
    slopeQuad([U_NW_W, yOut, rVa], [rUb, yOut, rVa], [rUb, yOut, V_NORTH], [U_NW_W, yOut, V_NORTH], C.soffit, false);
    slopeQuad([U_NW_W, yOut, V_NW_S], [rUb, yOut, V_NW_S], [rUb, yOut, rVb], [U_NW_W, yOut, rVb], C.soffit, false);
    // Terracotta ridge beam, eave fascia, and tight west gable rake coping
    ridgeBeam(rPeakW, rPeakE, 0.24, 0.20, C.roofRidge);
    ridgeBeam([rUa, yOut, rVa], rPeakW, 0.18, 0.20, C.roofRidge);
    ridgeBeam([rUa, yOut, rVb], rPeakW, 0.18, 0.20, C.roofRidge);
    box(rUa, U_BAR_W, yOut - 0.03, yOut + 0.12, rVa - 0.04, rVa + 0.06, C.roofRidge);
    box(rUa, U_BAR_W, yOut - 0.03, yOut + 0.12, rVb - 0.06, rVb + 0.04, C.roofRidge);
    for (let u = U_NW_W + 1.4; u < U_BAR_W - 0.4; u += 2.6) {
      ridgeBeam([u, yOut + 0.04, rVa + 0.06], [u, Y_NW_RIDGE - 0.14, nwVM - 0.12], 0.07, 0.06, C.roofShade);
      ridgeBeam([u, yOut + 0.04, rVb - 0.06], [u, Y_NW_RIDGE - 0.14, nwVM + 0.12], 0.07, 0.06, C.roofShade);
    }

    // 3 TALL ARCHED WINDOWS FRAMED IN TERRACOTTA BRICK + DECORATIVE TILE BASE PANELS (west gable end)
    const archCenters = [nwVM - 1.56, nwVM, nwVM + 1.56];
    for (let idx = 0; idx < archCenters.length; idx++) {
      const av = archCenters[idx];
      const aw = 1.06, aR = aw / 2, aBot = 0.96, aTileTop = 1.88, aSpring = 4.18;
      // Terracotta brick jambs + semicircular arched voussoir surround
      for (const sgn of [-1, 1]) {
        box(U_NW_W - 0.055, U_NW_W + 0.02, aBot, aSpring, av + sgn * (aR + 0.08) - 0.09, av + sgn * (aR + 0.08) + 0.09, C.brick);
      }
      archRing('W', U_NW_W, av, aSpring, aR - 0.02, aR + 0.18, 10, C.brick);
      // Decorative Spanish tile spandrel panel in lower section (ground-from-lawn.jpg & ground-flower-bed.jpg)
      wallQuad('W', U_NW_W - 0.025, av - aR, av + aR, aBot, aTileTop, C.tileAccent);
      wallQuad('W', U_NW_W - 0.036, av - aR + 0.10, av + aR - 0.10, aBot + 0.10, aTileTop - 0.10, C.tileLight);
      // Glazed arched window above the tile panel with crisp off-white sash & mullions
      wallQuad('W', U_NW_W - 0.025, av - aR, av + aR, aTileTop, aSpring, C.glass, 0.50);
      archFan('W', U_NW_W - 0.025, av, aSpring, aR, 10, C.glass, 0.50);
      wallQuad('W', U_NW_W - 0.048, av - aR, av + aR, aTileTop - 0.03, aTileTop + 0.04, C.mullion);
      wallQuad('W', U_NW_W - 0.048, av - 0.028, av + 0.028, aTileTop, aSpring + aR - 0.04, C.mullion);
      for (const ym of [2.46, 3.04, 3.62, aSpring]) {
        wallQuad('W', U_NW_W - 0.048, av - aR, av + aR, ym - 0.028, ym + 0.028, C.mullion);
      }
      // Small square blue-grey tile accent medallions flanking the outer springings
      if (idx === 0) wallQuad('W', U_NW_W - 0.035, av - aR - 0.44, av - aR - 0.18, aSpring - 0.14, aSpring + 0.12, C.tileAccent);
      if (idx === 2) wallQuad('W', U_NW_W - 0.035, av + aR + 0.18, av + aR + 0.44, aSpring - 0.14, aSpring + 0.12, C.tileAccent);
    }

    // SMALL ROUND MEDALLION OCULUS centered above the triple arched windows
    {
      const ocY = 6.26;
      const ocR = 0.30;
      const ring = new THREE.CylinderGeometry(ocR + 0.14, ocR + 0.14, 0.10, 14);
      ring.rotateZ(Math.PI / 2);
      ring.translate(U_NW_W - 0.03, ocY, nwVM);
      push(ring, C.brick);
      const disc = new THREE.CylinderGeometry(ocR, ocR, 0.12, 14);
      disc.rotateZ(Math.PI / 2);
      disc.translate(U_NW_W - 0.045, ocY, nwVM);
      push(disc, C.tileLight);
      const core = new THREE.CylinderGeometry(ocR * 0.55, ocR * 0.55, 0.14, 12);
      core.rotateZ(Math.PI / 2);
      core.translate(U_NW_W - 0.055, ocY, nwVM);
      push(core, C.tileAccent);
    }

    // Single 1-story row of narrow vertical windows on north wall (ground-flower-bed.jpg) & south wall (overhead)
    addWindowGroup('N', V_NORTH, -15.2, 1.75, 4.15, 2, 0.68, 0.44);
    addWindowGroup('N', V_NORTH, -10.5, 1.75, 4.15, 3, 0.68, 0.44);
    addWindowGroup('S', V_NW_S, -14.8, 1.75, 4.15, 2, 0.72, 0.24);

    // NEAT TRIMMED GREEN BOXWOOD PERIMETER HEDGE hugging the west gable front (ground-from-lawn.jpg)
    box(U_NW_W - 1.05, U_NW_W - 0.18, Y_FOOT + 0.35, 0.88, V_NORTH - 0.65, V_NW_S + 0.65, C.hedge);
    box(U_NW_W - 1.00, U_NW_W - 0.23, 0.88, 0.94, V_NORTH - 0.60, V_NW_S + 0.60, C.hedgeTop);
  }

  // ===========================================================================
  // 4. SOUTH 1-STORY WING, COLONNADED WEST PORCH/ARCADE & FENCED PLAY COURTYARD
  // ===========================================================================
  // 4A. Middle-south 1-story gabled-tile-roof wing (u = -17.15 .. -4.32, v = +9.40 .. +20.25)
  {
    const Y_W1_EAVE = 4.12;
    const Y_W1_RIDGE = 5.58;
    const w1VM = (V_MID_N + V_MID_S) / 2;
    box(U_MID_W - 0.08, U_BAR_W + 0.10, Y_FOOT, 0.78, V_MID_N - 0.08, V_MID_S + 0.08, C.plinth);
    box(U_MID_W - 0.11, U_BAR_W + 0.10, 0.78, 0.88, V_MID_N - 0.11, V_MID_S + 0.11, C.plinthCap);
    box(U_MID_W, U_BAR_W + 0.15, 0.88, Y_W1_EAVE, V_MID_N, V_MID_S, C.stucco);
    box(U_MID_W + 0.04, U_BAR_W, Y_W1_EAVE - 0.22, Y_W1_EAVE, V_MID_N - 0.06, V_MID_N + 0.04, C.stuccoShade);
    box(U_MID_W + 0.04, U_BAR_W, Y_W1_EAVE - 0.22, Y_W1_EAVE, V_MID_S - 0.04, V_MID_S + 0.06, C.stuccoShade);

    // Gabled clay-tile roof running E-W into the main bar (matches central-classroom-ramp.jpg)
    tri([U_MID_W, Y_W1_EAVE, V_MID_N], [U_MID_W, Y_W1_EAVE, V_MID_S], [U_MID_W, Y_W1_RIDGE, w1VM], C.stucco);
    tri([U_MID_W + 0.25, Y_W1_EAVE, V_MID_S], [U_MID_W + 0.25, Y_W1_EAVE, V_MID_N], [U_MID_W + 0.25, Y_W1_RIDGE - 0.05, w1VM], C.stuccoShade);
    const wUa = U_MID_W - 0.22, wUb = U_BAR_W + 0.35;
    const wVa = V_MID_N - 0.42, wVb = V_MID_S + 0.42;
    const wYe = Y_W1_EAVE - 0.16;
    const wPkW = [wUa, Y_W1_RIDGE, w1VM], wPkE = [wUb, Y_W1_RIDGE, w1VM];
    slopeQuad([wUa, wYe, wVa], [wUb, wYe, wVa], wPkE, wPkW, C.roofShade, true);
    slopeQuad([wUb, wYe, wVb], [wUa, wYe, wVb], wPkW, wPkE, C.roof, true);
    slopeQuad([U_MID_W, wYe, wVa], [wUb, wYe, wVa], [wUb, wYe, V_MID_N], [U_MID_W, wYe, V_MID_N], C.soffit, false);
    slopeQuad([U_MID_W, wYe, V_MID_S], [wUb, wYe, V_MID_S], [wUb, wYe, wVb], [U_MID_W, wYe, wVb], C.soffit, false);
    ridgeBeam(wPkW, wPkE, 0.22, 0.18, C.roofRidge);
    ridgeBeam([wUa, wYe, wVa], wPkW, 0.16, 0.18, C.roofRidge);
    ridgeBeam([wUa, wYe, wVb], wPkW, 0.16, 0.18, C.roofRidge);
    box(wUa, U_BAR_W, wYe - 0.03, wYe + 0.12, wVa - 0.04, wVa + 0.06, C.roofRidge);
    box(wUa, U_BAR_W, wYe - 0.03, wYe + 0.12, wVb - 0.06, wVb + 0.04, C.roofRidge);

    // Multi-pane windows along west, north & south walls + courtyard side doorway at east end of south wall
    addWindowGroup('W', U_MID_W, w1VM, 1.50, 3.45, 3, 0.96, 0.18);
    addWindowGroup('N', V_MID_N, -13.2, 1.50, 3.45, 2, 0.96, 0.18);
    addWindowGroup('N', V_MID_N, -8.2, 1.50, 3.45, 2, 0.96, 0.18);
    addWindowGroup('S', V_MID_S, -14.2, 1.50, 3.45, 3, 0.78, 0.12);
    addWindowGroup('S', V_MID_S, -9.8, 1.50, 3.45, 3, 0.78, 0.12);
    // Courtyard door at east end of the middle-south wing (visible in central-classroom-ramp.jpg)
    wallQuad('S', V_MID_S + 0.03, -7.25, -6.15, 0.18, 2.55, C.mullion);
    wallQuad('S', V_MID_S + 0.05, -7.12, -6.28, 0.45, 2.40, C.glass, 0.50);
  }

  // 4B. Colonnaded Shaded Red-Tile West Porch / Arcade (u = -8.25 .. -4.32, v = +23.42 .. +43.16)
  {
    const Y_P_EAVE = 3.61;
    const Y_P_TOP  = 4.53;
    const pOv = 0.40;
    const pYe = Y_P_EAVE - 0.16; // 3.45 m outer roof eave height

    // Raised concrete porch floor deck (y = 0.48 m, matching LiDAR ~0.4 m above pad & clearing terrain)
    box(U_SW_PORCH - 0.12, U_BAR_W + 0.08, Y_FOOT, 0.44, V_SW_N - 0.12, V_SW_S + 0.12, C.concrete);
    box(U_SW_PORCH - 0.14, U_BAR_W + 0.08, 0.44, 0.48, V_SW_N - 0.14, V_SW_S + 0.14, C.concCap);

    walk.box(U_SW_PORCH - 0.14, U_BAR_W + 0.08, V_SW_N - 0.14, V_SW_S + 0.14, Y_FOOT, 0.48);

    // 7 square stucco arcade piers along west edge (u = -8.25) with shallow arches kept strictly BELOW roof soffit
    const nBays = 6;
    const baySpan = (V_SW_S - V_SW_N) / nBays;
    const archTop = pYe - 0.06; // 3.39 m — stays strictly underneath roof soffit so zero faces poke through tiles!
    for (let i = 0; i <= nBays; i++) {
      const pv = V_SW_N + i * baySpan;
      box(U_SW_PORCH, U_SW_PORCH + 0.44, 0.48, 0.76, pv - 0.24, pv + 0.24, C.plinth);
      walk.wall(U_SW_PORCH, U_SW_PORCH + 0.44, pv - 0.24, pv + 0.24, Y_FOOT, archTop);
      box(U_SW_PORCH + 0.03, U_SW_PORCH + 0.41, 0.76, 2.26, pv - 0.20, pv + 0.20, C.stucco);
      box(U_SW_PORCH - 0.02, U_SW_PORCH + 0.46, 2.26, 2.38, pv - 0.26, pv + 0.26, C.sill);
      box(U_SW_PORCH + 0.03, U_SW_PORCH + 0.41, 2.38, archTop, pv - 0.20, pv + 0.20, C.stucco);
      if (i < nBays) {
        const midV = pv + baySpan / 2;
        const spanW = baySpan - 0.38;
        // Semicircular arch springing cleanly from the pier capital level (y = 2.38, crown at 3.32 < archTop 3.39)
        archedPanelX(U_SW_PORCH + 0.04, 0.36, midV, spanW, 2.38, archTop, 0.94, 2.38, C.stucco);
      }
    }
    // End return beams capping north and south ends of the porch arcade (also strictly under roof soffit)
    box(U_SW_PORCH + 0.04, U_BAR_W, 2.86, archTop, V_SW_N - 0.02, V_SW_N + 0.38, C.stucco);
    box(U_SW_PORCH + 0.04, U_BAR_W, 2.86, archTop, V_SW_S - 0.38, V_SW_S + 0.02, C.stucco);

    walk.wall(U_SW_PORCH, U_BAR_W, V_SW_N - 0.2, V_SW_S + 0.2, archTop, 4.4); // the roof above it
    // Sloped clay-tile hipped porch roof leaning cleanly against main bar's west wall
    const pUa = U_SW_PORCH - pOv, pUb = U_BAR_W + 0.05;
    const pVa = V_SW_N - pOv, pVb = V_SW_S + pOv;
    const hN = [pUb, Y_P_TOP, V_SW_N + 1.5];
    const hS = [pUb, Y_P_TOP, V_SW_S - 1.5];
    slopeQuad([pUa, pYe, pVb], [pUa, pYe, pVa], hN, hS, C.roof, true);                // west porch slope
    slopeTri([pUa, pYe, pVa], [pUb, pYe, pVa], hN, C.roofShade, true);                // north porch hip
    slopeTri([pUb, pYe, pVb], [pUa, pYe, pVb], hS, C.roofShade, true);                // south porch hip
    slopeQuad([pUa, pYe, pVa], [pUb, pYe, pVa], [pUb, pYe, pVb], [pUa, pYe, pVb], C.soffit, false);
    ridgeBeam([pUa, pYe, pVa], hN, 0.16, 0.14, C.roofRidge);
    ridgeBeam([pUa, pYe, pVb], hS, 0.16, 0.14, C.roofRidge);
    box(pUa - 0.03, pUa + 0.06, pYe - 0.02, pYe + 0.12, pVa, pVb, C.roofRidge);

    // Side door at the first bay facing the accessible ramp (central-classroom-ramp.jpg; door finish inferred)
    addWindowGroup('W', U_BAR_W, 33.3, 1.35, 3.25, 2, 0.96, 0.18);
    addWindowGroup('W', U_BAR_W, 39.2, 1.35, 3.25, 2, 0.96, 0.18);
    box(U_BAR_W - 0.14, U_BAR_W, 0.48, 2.75, 24.05, 25.95, C.doorWood);
    wallQuad('W', U_BAR_W - 0.16, 24.20, 24.92, 0.95, 2.52, C.glass, 0.50);
    wallQuad('W', U_BAR_W - 0.16, 25.08, 25.80, 0.95, 2.52, C.glass, 0.50);
  }

  // 4C. Silver Chain-Link Fenced Courtyard, Concrete Patio, Railed Side-Door Ramp & Shade Sail
  // (central-classroom-ramp.jpg & details/README.md; ramp rise/rails inferred, visual only outside OSM collision)
  {
    const fU0 = U_MID_W + 0.10;   // -17.05
    const fU1 = U_SW_PORCH - 0.10; // -8.35
    const fV0 = V_MID_S + 0.10;   // +20.35
    const fV1 = 42.60;            // encloses down to the south end of the porch
    const fH  = 1.62;

    // Low concrete mow-curb along the west & south fence runs (sunk below ground, rising cleanly above local terrain)
    box(fU0 - 0.14, fU0 + 0.08, Y_FOOT + 0.30, 0.16, fV0, fV1 + 0.14, C.concrete);
    box(fU0 - 0.14, U_BAR_W - 0.08, Y_FOOT + 0.30, 0.16, fV1 - 0.08, fV1 + 0.14, C.concrete);

    // Helper for a silver chain-link fence run (posts + top/bottom rails + crisp diamond lattice bars)
    const addChainLinkRun = (uA, vA, uB, vB, hasGate = false) => {
      const len = Math.hypot(uB - uA, vB - vA);
      const isAlongV = Math.abs(vB - vA) > Math.abs(uB - uA);
      if (isAlongV) {
        const u = (uA + uB) / 2;
        box(u - 0.025, u + 0.025, fH - 0.04, fH, Math.min(vA, vB), Math.max(vA, vB), C.fenceSilver);
        box(u - 0.020, u + 0.020, 0.18, 0.21, Math.min(vA, vB), Math.max(vA, vB), C.fenceSilver);
      } else {
        const v = (vA + vB) / 2;
        box(Math.min(uA, uB), Math.max(uA, uB), fH - 0.04, fH, v - 0.025, v + 0.025, C.fenceSilver);
        box(Math.min(uA, uB), Math.max(uA, uB), 0.18, 0.21, v - 0.020, v + 0.020, C.fenceSilver);
      }
      const nSegs = Math.max(2, Math.round(len / 2.6));
      for (let i = 0; i <= nSegs; i++) {
        const t = i / nSegs;
        const pu = uA + (uB - uA) * t;
        const pv = vA + (vB - vA) * t;
        const pr = (i === 0 || i === nSegs || (hasGate && (i === 3 || i === 4))) ? 0.036 : 0.026;
        box(pu - pr, pu + pr, 0.12, fH + 0.05, pv - pr, pv + pr, C.fenceSilver);
        if (i < nSegs) {
          const nu = uA + (uB - uA) * ((i + 1) / nSegs);
          const nv = vA + (vB - vA) * ((i + 1) / nSegs);
          const mu = (pu + nu) / 2, mv = (pv + nv) / 2;
          ridgeBeam([pu, 0.20, pv], [nu, fH - 0.04, nv], 0.016, 0.016, C.fenceSilver);
          ridgeBeam([nu, 0.20, nv], [pu, fH - 0.04, pv], 0.016, 0.016, C.fenceDark);
          ridgeBeam([pu, 0.90, pv], [mu, fH - 0.04, mv], 0.014, 0.014, C.fenceSilver);
          ridgeBeam([mu, 0.20, mv], [nu, 0.90, nv], 0.014, 0.014, C.fenceSilver);
          ridgeBeam([nu, 0.90, nv], [mu, fH - 0.04, mv], 0.014, 0.014, C.fenceDark);
          ridgeBeam([mu, 0.20, mv], [pu, 0.90, pv], 0.014, 0.014, C.fenceDark);
        }
      }
    };

    // West perimeter fence run & south perimeter fence run (reaching to the south wing corner with gate)
    addChainLinkRun(fU0, fV0, fU0, fV1, false);
    addChainLinkRun(fU0, fV1, U_BAR_W - 0.10, fV1, true);

    // Paved courtyard concrete patio, approach walk, planted border, and railed accessible ramp to the first porch bay
    const low = 0.22, high = 0.48, rStart = 22.0, rEnd = 24.45, landEnd = 26.55;
    const rU0 = -10.35, rU1 = fU1; // ~2.0 m wide railed ramp tucked alongside the west porch
    // Rectangular concrete courtyard patio in the NW garden corner (central-classroom-ramp.jpg)
    box(fU0 + 0.15, rU0, Y_FOOT, low, 22.4, 29.2, C.concrete);
    // Connecting walk from patio & middle-south wing door to ramp foot
    box(rU0, U_BAR_W - 0.10, Y_FOOT, low, V_MID_S, rStart, C.concrete);
    // Low planted shrub bed hugging the south wall of the middle-south wing
    box(-14.4, -10.5, Y_FOOT, 0.56, V_MID_S + 0.08, 22.25, C.hedge);
    box(-14.35, -10.55, 0.56, 0.62, V_MID_S + 0.13, 22.20, C.hedgeTop);
    // Walking: patio, connecting walk, ramp and landing, with the rails beside them
    walk.box(fU0 + 0.15, rU0, 22.4, 29.2, Y_FOOT, low);
    walk.box(rU0, U_BAR_W, V_MID_S, rStart, Y_FOOT, low);
    walk.ramp(rU0, rU1, rStart, rEnd, low, high, 'v');
    walk.box(rU0, U_SW_PORCH - 0.1, rEnd, landEnd, Y_FOOT, high);
    walk.wall(rU0 + 0.03, rU0 + 0.09, rStart, landEnd, Y_FOOT, high + 0.94);
    walk.wall(rU1 - 0.09, rU1 - 0.03, rStart, rEnd, Y_FOOT, high + 0.94);
    walk.wall(rU0, rU1, landEnd - 0.09, landEnd - 0.03, Y_FOOT, high + 0.94);
    // Raised upper ramp landing flush with the porch deck (y = 0.44)
    box(rU0, U_SW_PORCH - 0.12, Y_FOOT, high, rEnd, landEnd, C.concCap);
    // Sloped concrete ramp surface + solid base under ramp
    slopeQuad([rU0, low, rStart], [rU1, low, rStart], [rU1, high, rEnd], [rU0, high, rEnd], C.concCap, true);
    box(rU0, rU1, Y_FOOT, low, rStart, rEnd, C.concrete);
    // Outward-facing triangular concrete ramp cheeks (west face normal -u, east face normal +u)
    tri([rU0, low, rStart], [rU0, low, rEnd], [rU0, high, rEnd], C.concrete);
    tri([rU1, low, rEnd], [rU1, low, rStart], [rU1, high, rEnd], C.concrete);
    // Concrete side curbs + double dark-metal handrails along both sides of the ramp & outer landing edge
    for (const u of [rU0 + 0.06, rU1 - 0.06]) {
      ridgeBeam([u, low + 0.05, rStart], [u, high + 0.05, rEnd], 0.10, 0.12, C.concrete);
      ridgeBeam([u, low + 0.92, rStart], [u, high + 0.92, rEnd], 0.045, 0.045, C.iron);
      ridgeBeam([u, low + 0.48, rStart], [u, high + 0.48, rEnd], 0.036, 0.036, C.iron);
      for (const [v, y] of [[rStart, low], [(rStart + rEnd) / 2, (low + high) / 2], [rEnd, high]]) {
        box(u - 0.025, u + 0.025, y, y + 0.94, v - 0.025, v + 0.025, C.iron);
      }
    }
    // Guardrail continuing along the outer west & south edges of the upper ramp landing
    box(rU0 + 0.04, rU0 + 0.085, high + 0.89, high + 0.94, rEnd, landEnd - 0.04, C.iron);
    box(rU0 + 0.04, rU0 + 0.085, high + 0.46, high + 0.50, rEnd, landEnd - 0.04, C.iron);
    box(rU0 + 0.04, rU1 - 0.04, high + 0.89, high + 0.94, landEnd - 0.085, landEnd - 0.04, C.iron);
    box(rU0 + 0.04, rU1 - 0.04, high + 0.46, high + 0.50, landEnd - 0.085, landEnd - 0.04, C.iron);
    for (const [pu, pv] of [[rU0 + 0.06, landEnd - 0.06], [rU1 - 0.06, landEnd - 0.06]]) {
      box(pu - 0.025, pu + 0.025, high, high + 0.94, pv - 0.025, pv + 0.025, C.iron);
    }

    // Triangular light-grey shade sail on 3 slender steel posts just west of the fence (central-classroom-ramp.jpg)
    {
      const pA = [-17.45, 3.15, 21.10];
      const pB = [-20.40, 2.85, 24.30];
      const pC = [-17.65, 3.00, 26.85];
      for (const [pu, py, pv] of [pA, pB, pC]) {
        box(pu - 0.045, pu + 0.045, Y_FOOT + 0.30, py + 0.08, pv - 0.045, pv + 0.045, C.iron);
      }
      slopeTri(pA, pB, pC, C.sailCloth, true);
      slopeTri(pA, pB, pC, C.concrete, false);
    }
  }

  const mesh = finalizeMergedMesh(THREE, parts, mergeGeometries, material, cx, y0, cz, rotY);
  walk.install(mesh);
  mesh.userData.collide = [outer.filter((_, i) => i !== 2 && i !== 3)]; // without the two porch corners: the arcade is open
  return mesh;
}

// =============================================================================
// 2. PASEO DE SAN ANTONIO PLAZA (between CCB & Student Wellness Center)
// =============================================================================
export function paseoSanAntonioPlaza({ THREE, heightAt, palette, paint, mergeGeometries, material }) {
  const CX = -38.7;
  const CZ = 14.3;
  const GRID_THETA = -0.5437; // SJSU campus grid angle (+u = ENE toward 7th St Paseo, +v = SSE toward SWC)
  const rotY = -GRID_THETA;   // +0.5437 rad
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  const y0 = heightAt ? heightAt(CX, CZ) : 0;
  const toXZ = (u, v) => [CX + u * cosR + v * sinR, CZ - u * sinR + v * cosR];
  const gy = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toXZ(u, v);
    const h = heightAt(wx, wz);
    return Number.isFinite(h) ? h - y0 : 0;
  };

  // Palette matched to SJSU Paseo de San Antonio Street View photos & look.js daylight tones
  const C = {
    terrace:     '#dcd7cc', // raised tiled light-concrete seating terrace
    terraceSkirt:'#cbc5b8', // subtle beveled edge skirt
    joint:       '#c5bfb2', // subtle stone-slab joint grid
    seatWall:    '#cec9be', // low stepped architectural concrete seat walls & curbs
    seatCap:     '#dfd9ce', // smooth light-concrete seat wall coping top
    gravel:      '#c4b296', // warm-tan gravel/mulch planter beds
    gravelAlt:   '#b5a285', // subtle warm gravel texture variation
    oliveTrunk:  '#7a6e60', // twisting grey-brown olive tree trunks
    oliveBark:   '#685d51', // deeper trunk/limb shade
    oliveA:      '#697e55', // airy olive-green canopy base
    oliveB:      '#7b9064', // sunlit silvery-green olive canopy
    oliveC:      '#8fa37a', // bright silvery olive leaf highlight
    grassGold:   '#8e8c52', // low warm-olive ornamental grasses
    grassGreen:  '#587a42', // deep green ornamental grass tufts
    tableMetal:  '#384048', // dark slate metal cafe picnic tables & umbrella poles
    tableDark:   '#2b3138', // recessed table frame & umbrella base
    umbrella:    '#f2f0ea', // crisp white octagonal cafe shade umbrellas
    umbrellaRib: '#d6d3cb', // subtle underside ribs & valance trim
    benchWood:   '#9b5c36', // warm-wood campus park benches
    benchWoodAlt:'#8c512f', // subtle slat variation
    benchMetal:  '#262b30', // black-metal bench frames
    binBody:     '#cfc5b4', // square tan concrete trash receptacles
    binTrim:     '#dfd7c8', // concrete bevel collar
    binBase:     '#ada394', // recessed concrete toe-kick
    binLid:      '#272c31', // dark recessed trash opening
    poleDark:    '#292e34', // sleek dark pedestrian plaza pole lights
    poleHead:    '#343b42', // modern luminaire housing
    poleGlow:    '#ffe2a6', // warm glowing light diffuser (glow = 0.85 at night)
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    parts.push(paint(geo, col, glow));
  };

  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yA, yB), b1 = Math.max(yA, yB);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 0.003 || b1 - b0 < 0.003 || c1 - c0 < 0.003) return;
    push(
      new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2),
      col,
      glow
    );
  };

  const UP = new THREE.Vector3(0, 1, 0);
  const limb = (uA, yA, vA, uB, yB, vB, rBot, rTop, segs, col) => {
    const a = new THREE.Vector3(uA, yA, vA);
    const b = new THREE.Vector3(uB, yB, vB);
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 0.02) return;
    const g = new THREE.CylinderGeometry(rTop, rBot, len, segs, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
    g.translate((uA + uB) / 2, (yA + yB) / 2, (vA + vB) / 2);
    push(g, col);
  };

  // ===========================================================================
  // 1. RAISED TILED LIGHT-CONCRETE SEATING TERRACE + STEPPED SEAT WALLS
  //    Stretches ~26 m ENE (u = -6.2 .. +19.2) x 11.8 m (v = -4.2 .. +7.6),
  //    clear of CCB (v = -11.4) and SWC (v = +11.7).
  // ===========================================================================
  const T_U0 = -6.2, T_U1 = 19.2;
  const T_V0 = -4.2, T_V1 = 7.6;
  const yTer = 0.08;

  // Beveled outer skirt + main light-concrete seating terrace slab
  box(T_U0 - 0.18, T_U1 + 0.18, -0.35, yTer - 0.022, T_V0 - 0.18, T_V1 + 0.18, C.terraceSkirt);
  box(T_U0, T_U1, -0.35, yTer, T_V0, T_V1, C.terrace);

  // Subtle stone-slab joint grid across the terrace surface (proud by 6 mm)
  for (let u = T_U0 + 2.54; u < T_U1 - 0.5; u += 2.54) {
    box(u - 0.016, u + 0.016, yTer, yTer + 0.007, T_V0 + 0.10, T_V1 - 0.10, C.joint);
  }
  for (let v = T_V0 + 2.36; v < T_V1 - 0.5; v += 2.36) {
    box(T_U0 + 0.10, T_U1 - 0.10, yTer, yTer + 0.007, v - 0.016, v + 0.016, C.joint);
  }

  // Stepped architectural concrete seat walls / curbs (h = 0.48 m) framing Paseo edges
  const addSeatWall = (u0, u1, v0, v1, stepLeft = false, stepRight = false) => {
    const gM = gy((u0 + u1) / 2, (v0 + v1) / 2);
    const yBase = gM - 0.30;
    const yTop = gM + 0.48;
    const innerU0 = stepLeft ? u0 + 0.85 : u0;
    const innerU1 = stepRight ? u1 - 0.85 : u1;
    box(innerU0, innerU1, yBase, yTop - 0.07, v0, v1, C.seatWall);
    box(innerU0 - 0.03, innerU1 + 0.03, yTop - 0.07, yTop, v0 - 0.03, v1 + 0.03, C.seatCap);
    // Stepped lower architectural return blocks (h = 0.28 m)
    if (stepLeft) {
      box(u0, innerU0, yBase, gM + 0.24, v0, v1, C.seatWall);
      box(u0 - 0.02, innerU0 + 0.02, gM + 0.24, gM + 0.30, v0 - 0.02, v1 + 0.02, C.seatCap);
    }
    if (stepRight) {
      box(innerU1, u1, yBase, gM + 0.24, v0, v1, C.seatWall);
      box(innerU1 - 0.02, u1 + 0.02, gM + 0.24, gM + 0.30, v0 - 0.02, v1 + 0.02, C.seatCap);
    }
  };
  // South Paseo edge seat walls (wide 4.0 m open passage in middle toward SWC)
  addSeatWall(-5.8, 4.8, 7.04, 7.56, true, true);
  addSeatWall(8.8, 18.8, 7.04, 7.56, true, true);
  // North Paseo edge low stepped accent walls (leaving wide 13.2 m open Paseo entrance!)
  addSeatWall(-5.8, -0.4, -4.16, -3.66, false, true);
  addSeatWall(12.8, 18.8, -4.16, -3.66, true, false);

  // ===========================================================================
  // 2. TWO RECTANGULAR WARM-TAN GRAVEL PLANTER BEDS + 5 OLIVE TREES + GRASSES
  // ===========================================================================
  const planters = [
    { u0: -4.8, u1: 3.6, v0: 2.8, v1: 6.0 },
    { u0: 10.2, u1: 17.8, v0: 2.8, v1: 6.0 },
  ];
  for (const pl of planters) {
    const gP = gy((pl.u0 + pl.u1) / 2, (pl.v0 + pl.v1) / 2);
    const yCurb = gP + 0.34;
    const t = 0.24;
    // Crisp concrete planter perimeter curbs (4 walls + beveled coping)
    box(pl.u0, pl.u1, gP - 0.25, yCurb - 0.05, pl.v0, pl.v0 + t, C.seatWall);
    box(pl.u0, pl.u1, gP - 0.25, yCurb - 0.05, pl.v1 - t, pl.v1, C.seatWall);
    box(pl.u0, pl.u0 + t, gP - 0.25, yCurb - 0.05, pl.v0 + t, pl.v1 - t, C.seatWall);
    box(pl.u1 - t, pl.u1, gP - 0.25, yCurb - 0.05, pl.v0 + t, pl.v1 - t, C.seatWall);
    box(pl.u0 - 0.02, pl.u1 + 0.02, yCurb - 0.05, yCurb, pl.v0 - 0.02, pl.v0 + t + 0.02, C.seatCap);
    box(pl.u0 - 0.02, pl.u1 + 0.02, yCurb - 0.05, yCurb, pl.v1 - t - 0.02, pl.v1 + 0.02, C.seatCap);
    box(pl.u0 - 0.02, pl.u0 + t + 0.02, yCurb - 0.05, yCurb, pl.v0 + t, pl.v1 - t, C.seatCap);
    box(pl.u1 - t - 0.02, pl.u1 + 0.02, yCurb - 0.05, yCurb, pl.v0 + t, pl.v1 - t, C.seatCap);
    // Warm-tan gravel / mulch fill inside the planter bed
    box(pl.u0 + t, pl.u1 - t, gP - 0.05, gP + 0.25, pl.v0 + t, pl.v1 - t, C.gravel);
    box(pl.u0 + t + 0.45, pl.u1 - t - 0.45, gP + 0.24, gP + 0.265, pl.v0 + t + 0.35, pl.v1 - t - 0.35, C.gravelAlt);

    // Low ornamental grass clumps (#8e8c52 & #587a42) scattered naturally along the gravel bed
    const nTufts = Math.round((pl.u1 - pl.u0) * 1.15);
    for (let i = 0; i < nTufts; i++) {
      const f = (i + 0.5) / nTufts;
      const tu = pl.u0 + 0.55 + f * (pl.u1 - pl.u0 - 1.10);
      const tv = pl.v0 + 0.72 + ((i * 37) % 10) / 10 * (pl.v1 - pl.v0 - 1.44);
      const col = i % 2 === 0 ? C.grassGreen : C.grassGold;
      const gClump = new THREE.ConeGeometry(0.32 + (i % 3) * 0.05, 0.46 + (i % 2) * 0.12, 5, 1, true);
      gClump.rotateY(i * 1.1);
      gClump.translate(tu, gP + 0.44, tv);
      push(gClump, col);
    }
  }

  // Silvery-green olive tree builder (twisting multi-forked trunk + airy layered silvery-green crown)
  function addOliveTree(tu, tv, hTotal, seed) {
    const gBase = gy(tu, tv) + 0.22;
    const twist = (seed % 2 === 0 ? 1 : -1) * 0.22;
    const midY = gBase + hTotal * 0.36;
    const forkU = tu + twist;
    const forkV = tv + Math.sin(seed * 1.7) * 0.16;

    // Lower twisting gnarled grey-brown trunk
    limb(tu, gBase - 0.08, tv, tu + twist * 0.45, gBase + hTotal * 0.20, tv - twist * 0.25, 0.16, 0.13, 6, C.oliveTrunk);
    limb(tu + twist * 0.45, gBase + hTotal * 0.18, tv - twist * 0.25, forkU, midY, forkV, 0.13, 0.10, 6, C.oliveBark);

    // 3 spreading olive boughs radiating up into the airy canopy
    const boughs = [
      [Math.cos(seed * 1.1) * 0.85, hTotal * 0.68, Math.sin(seed * 1.1) * 0.80],
      [Math.cos(seed * 1.1 + 2.1) * 0.92, hTotal * 0.64, Math.sin(seed * 1.1 + 2.1) * 0.82],
      [Math.cos(seed * 1.1 + 4.2) * 0.78, hTotal * 0.72, Math.sin(seed * 1.1 + 4.2) * 0.76],
    ];
    for (let i = 0; i < boughs.length; i++) {
      const [du, dy, dv] = boughs[i];
      limb(forkU, midY - 0.05, forkV, tu + du, gBase + dy, tv + dv, 0.085, 0.045, 5, i === 1 ? C.oliveBark : C.oliveTrunk);
    }

    // Airy layered olive-green & silvery foliage puffs (compact poly count, organic olive silhouette)
    const puffs = [
      [0.00,  hTotal * 0.80,  0.00, 1.32, 0.82, 1.24, C.oliveB, 1],
      [boughs[0][0] * 1.05, hTotal * 0.72, boughs[0][2] * 1.05, 1.08, 0.72, 1.04, C.oliveA, 0],
      [boughs[1][0] * 1.05, hTotal * 0.68, boughs[1][2] * 1.05, 1.12, 0.74, 1.02, C.oliveB, 0],
      [boughs[2][0] * 1.05, hTotal * 0.76, boughs[2][2] * 1.05, 1.02, 0.70, 0.98, C.oliveC, 0],
      [-boughs[0][0] * 0.65, hTotal * 0.88, -boughs[1][2] * 0.55, 0.92, 0.62, 0.88, C.oliveC, 0],
    ];
    for (let i = 0; i < puffs.length; i++) {
      const [du, dy, dv, sx, sy, sz, col, det] = puffs[i];
      const puff = new THREE.IcosahedronGeometry(1.0, det);
      puff.scale(sx, sy, sz);
      puff.rotateY(seed * 0.8 + i * 1.3);
      puff.translate(tu + du, gBase + dy, tv + dv);
      push(puff, col);
    }
  }

  // 5 silvery-green olive trees (h = 4.2 .. 5.2 m) across the two planter beds
  const oliveTrees = [
    [-3.0, 4.4, 4.65, 1],
    [-0.6, 4.3, 5.15, 2],
    [ 1.9, 4.5, 4.35, 3],
    [12.2, 4.4, 4.95, 4],
    [15.8, 4.4, 4.45, 5],
  ];
  for (const [tu, tv, th, seed] of oliveTrees) addOliveTree(tu, tv, th, seed);

  // ===========================================================================
  // 3. 4 OUTDOOR METAL CAFE PICNIC TABLES + 4 CRISP WHITE OCTAGONAL SHADE UMBRELLAS
  // ===========================================================================
  const tableCenters = [
    [-2.2, -0.8],
    [ 3.2, -0.8],
    [ 9.2, -0.8],
    [14.8, -0.8],
  ];

  function addCafeTableAndUmbrella(tu, tv) {
    const yG = Math.max(yTer, gy(tu, tv) + 0.08);

    // Dark slate metal cafe picnic table (1.50 x 1.50 m total footprint)
    // Square tabletop (0.98 x 0.98 m at y = 0.74 m)
    box(tu - 0.49, tu + 0.49, yG + 0.70, yG + 0.75, tv - 0.49, tv + 0.49, C.tableMetal);
    box(tu - 0.45, tu + 0.45, yG + 0.67, yG + 0.70, tv - 0.45, tv + 0.45, C.tableDark);
    // Central pedestal & X-base support frame
    box(tu - 0.14, tu + 0.14, yG, yG + 0.06, tv - 0.14, tv + 0.14, C.tableDark);
    for (const sgn of [-1, 1]) {
      // Cross arms supporting the 4 perimeter bench seats
      box(tu - 0.68, tu + 0.68, yG + 0.34, yG + 0.39, tv + sgn * 0.22 - 0.025, tv + sgn * 0.22 + 0.025, C.tableDark);
      box(tu + sgn * 0.22 - 0.025, tu + sgn * 0.22 + 0.025, yG + 0.34, yG + 0.39, tv - 0.68, tv + 0.68, C.tableDark);
      // 4 angled corner legs down to terrace
      limb(tu + sgn * 0.36, yG + 0.68, tv + sgn * 0.36, tu + sgn * 0.60, yG, tv + sgn * 0.60, 0.026, 0.026, 4, C.tableDark);
      limb(tu + sgn * 0.36, yG + 0.68, tv - sgn * 0.36, tu + sgn * 0.60, yG, tv - sgn * 0.60, 0.026, 0.026, 4, C.tableDark);
      // Attached metal cafe seats on all 4 sides (reaching ±0.75 m -> 1.50 x 1.50 m)
      box(tu - 0.42, tu + 0.42, yG + 0.42, yG + 0.465, tv + sgn * 0.61 - 0.14, tv + sgn * 0.61 + 0.14, C.tableMetal);
      box(tu + sgn * 0.61 - 0.14, tu + sgn * 0.61 + 0.14, yG + 0.42, yG + 0.465, tv - 0.42, tv + 0.42, C.tableMetal);
    }

    // Crisp white octagonal cafe shade umbrella (r = 1.35 m, h = 2.55 m)
    const uR = 1.35;
    const yEave = yG + 2.08;
    const yPeak = yG + 2.53;
    const pole = new THREE.CylinderGeometry(0.030, 0.034, 2.55, 6, 1, true);
    pole.translate(tu, yG + 1.275, tv);
    push(pole, C.tableMetal);

    // Octagonal pitched white canvas canopy (8 radial segments, open underside so ribs are cleanly visible)
    const canopy = new THREE.ConeGeometry(uR, yPeak - yEave, 8, 1, false);
    canopy.rotateY(Math.PI / 8);
    canopy.translate(tu, (yEave + yPeak) / 2, tv);
    push(canopy, C.umbrella);

    // Subtle crisp vertical valance lip around the octagonal eave
    const val = new THREE.CylinderGeometry(uR, uR * 1.01, 0.08, 8, 1, true);
    val.rotateY(Math.PI / 8);
    val.translate(tu, yEave - 0.035, tv);
    push(val, C.umbrellaRib);

    // Center finial cap & underside runner hub collar
    const fin = new THREE.CylinderGeometry(0.02, 0.06, 0.08, 6);
    fin.translate(tu, yPeak + 0.03, tv);
    push(fin, C.umbrellaRib);
    const hub = new THREE.CylinderGeometry(0.065, 0.065, 0.07, 6);
    hub.translate(tu, yEave - 0.14, tv);
    push(hub, C.umbrellaRib);

    // 8 subtle underside structural ribs radiating from the runner hub to each octagonal canopy corner
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const rx = tu + Math.cos(a) * (uR * 0.94);
      const rz = tv + Math.sin(a) * (uR * 0.94);
      limb(tu, yEave - 0.14, tv, rx, yEave + 0.02, rz, 0.014, 0.012, 4, C.umbrellaRib);
    }
  }

  for (const [tu, tv] of tableCenters) addCafeTableAndUmbrella(tu, tv);

  // ===========================================================================
  // 4. 4 WARM-WOOD & BLACK-METAL CAMPUS PARK BENCHES
  // ===========================================================================
  function addParkBench(bu, bv, faceSouth = true) {
    const yG = Math.max(yTer, gy(bu, bv) + 0.08);
    const len = 1.85;
    const sgn = faceSouth ? 1 : -1;
    // 3 black-metal end & center leg frames
    for (const du of [-0.74, 0, 0.74]) {
      box(bu + du - 0.028, bu + du + 0.028, yG, yG + 0.43, bv - 0.27, bv + 0.27, C.benchMetal);
      box(bu + du - 0.028, bu + du + 0.028, yG + 0.43, yG + 0.85, bv - sgn * 0.24 - 0.028, bv - sgn * 0.24 + 0.028, C.benchMetal);
    }
    // Warm-wood seat & backrest slats
    box(bu - len / 2, bu + len / 2, yG + 0.43, yG + 0.48, bv - 0.22, bv - 0.02, C.benchWood);
    box(bu - len / 2, bu + len / 2, yG + 0.43, yG + 0.48, bv + 0.02, bv + 0.22, C.benchWoodAlt);
    box(bu - len / 2, bu + len / 2, yG + 0.56, yG + 0.67, bv - sgn * 0.22 - 0.03, bv - sgn * 0.22 + 0.03, C.benchWood);
    box(bu - len / 2, bu + len / 2, yG + 0.72, yG + 0.83, bv - sgn * 0.22 - 0.03, bv - sgn * 0.22 + 0.03, C.benchWoodAlt);
  }

  addParkBench(-3.2, -3.15, true);
  addParkBench(15.8, -3.15, true);
  addParkBench( 5.6,  5.30, false);
  addParkBench( 8.0,  5.30, false);

  // ===========================================================================
  // 5. 2 SQUARE TAN CONCRETE TRASH RECEPTACLES
  // ===========================================================================
  const binCenters = [
    [-5.2, -2.1],
    [18.0, -2.1],
  ];
  for (const [bu, bv] of binCenters) {
    const yG = Math.max(yTer, gy(bu, bv) + 0.08);
    box(bu - 0.26, bu + 0.26, yG, yG + 0.10, bv - 0.26, bv + 0.26, C.binBase);
    box(bu - 0.32, bu + 0.32, yG + 0.10, yG + 0.82, bv - 0.32, bv + 0.32, C.binBody);
    box(bu - 0.35, bu + 0.35, yG + 0.82, yG + 0.90, bv - 0.35, bv + 0.35, C.binTrim);
    box(bu - 0.24, bu + 0.24, yG + 0.90, yG + 0.96, bv - 0.24, bv + 0.24, C.binLid);
  }

  // ===========================================================================
  // 6. 3 SLEEK DARK PEDESTRIAN PLAZA POLE LIGHTS (glow = 0.85 at night)
  // ===========================================================================
  const poleCenters = [
    [-4.2, 1.7],
    [ 6.8, 1.7],
    [17.6, 1.7],
  ];
  for (const [pu, pv] of poleCenters) {
    const yG = Math.max(yTer, gy(pu, pv) + 0.08);
    // Tapered architectural base sleeve + sleek vertical shaft (h = 4.35 m)
    const base = new THREE.CylinderGeometry(0.085, 0.11, 0.45, 8);
    base.translate(pu, yG + 0.225, pv);
    push(base, C.poleDark);
    const shaft = new THREE.CylinderGeometry(0.045, 0.062, 3.95, 6);
    shaft.translate(pu, yG + 2.38, pv);
    push(shaft, C.poleDark);
    // Sleek cantilevered modern luminaire arm + housing + glowing warm lens (glow = 0.85)
    box(pu - 0.05, pu + 0.05, yG + 4.24, yG + 4.34, pv - 0.52, pv + 0.08, C.poleHead);
    box(pu - 0.14, pu + 0.14, yG + 4.26, yG + 4.36, pv - 0.68, pv - 0.22, C.poleHead);
    box(pu - 0.11, pu + 0.11, yG + 4.20, yG + 4.27, pv - 0.64, pv - 0.26, C.poleGlow, 0.85);
  }

  // ===========================================================================
  // 7. MERGE INTO ONE NON-INDEXED MESH + TIGHT OBSTACLE COLLISION POLYGONS
  // ===========================================================================
  const mesh = finalizeMergedMesh(THREE, parts, mergeGeometries, material, CX, y0, CZ, rotY);

  const rectCollide = (u0, u1, v0, v1) => [
    toXZ(u0, v0),
    toXZ(u1, v0),
    toXZ(u1, v1),
    toXZ(u0, v1),
  ];

  const collide = [];
  // Tight boxes around the 2 olive planter curbs
  for (const pl of planters) {
    collide.push(rectCollide(pl.u0 - 0.04, pl.u1 + 0.04, pl.v0 - 0.04, pl.v1 + 0.04));
  }
  // Tight boxes around the 4 cafe picnic tables
  for (const [tu, tv] of tableCenters) {
    collide.push(rectCollide(tu - 0.78, tu + 0.78, tv - 0.78, tv + 0.78));
  }
  // Tight boxes around the 2 concrete trash bins
  for (const [bu, bv] of binCenters) {
    collide.push(rectCollide(bu - 0.36, bu + 0.36, bv - 0.36, bv + 0.36));
  }
  mesh.userData.collide = collide;

  return mesh;
}

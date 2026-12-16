// landmarks/it_building.js: SJSU Information Technology / University Technology Services Building
// (OSM w25775903) and its attached SW horizontal-louvered mechanical enclosure (OSM w791962171).
//
// Modeled directly from ground-level Street View photographs of SJSU's IT Building:
// - Exact 6-vertex OSM footprint (h = 8.7 m) aligned to the SE facade grid frame (+u = ENE, +v = SSE),
//   standing cleanly on building.base (sunk -0.55 m below grade) and merged into ONE non-indexed
//   vertex-colored mesh (1 draw call, <= 12,000 triangles, 0 NaNs).
// - Two-story massing: horizontally scored cool-grey CMU concrete block lower floor (y = -0.55..4.10 m)
//   topped by smooth off-white stucco upper floor (y = 4.10..8.70 m) with subtle vertical pilaster ribs
//   and a flat grey membrane roof inset behind a crisp parapet and metal coping.
// - Paired narrow vertical upper windows (dark blue-grey glass, silver aluminum frames, night glow = 0.55)
//   around the SW/W, NW/N, E, and SE facades, exterior steel roof-access ladder on the west upper wall,
//   and dark mechanical louver vents.
// - East / SE main entrance facing Clark Hall & Spartan Rose Garden: iconic curved royal-blue awning
//   (#1458c4), recessed white-framed double glass doors (glow = 0.65), raised concrete accessible landing
//   and sloped ramp with crisp black tubular steel handrails, and low shrub/flower border.
// - Reddish-brown slatted privacy chain-link mechanical yard fences (#8d4637 slats, silver posts) around
//   SE and west utility pipe recesses.
// - Attached SW off-white horizontal-louvered mechanical screen enclosure covering OSM w791962171
//   (h = 3.2 m) with tucked rooftop/ground HVAC equipment and ductwork.
// - Row of 5 small standard rose trees / topiary shrubs in a brown mulch strip along the west/SW CMU wall.

const SW_ENCLOSURE_RING = [
  [-193.5, -61.2],
  [-195.1, -63.6],
  [-188.2, -67.8],
  [-186.7, -65.3],
];

const DEFAULT_IT_RING = [
  [-197.3, -65.3],
  [-206.8, -80.8],
  [-193.7, -88.6],
  [-195.0, -93.1],
  [-179.3, -97.3],
  [-169.9, -81.8],
];

export default function itBuilding({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const y0 = building.base;
  const H = building.h || 8.7;

  // Normalize outer footprint ring to array of [x, z] pairs
  const rawRing = building.rings?.[0];
  const outerW = rawRing
    ? (typeof rawRing[0] === 'number'
      ? Array.from({ length: rawRing.length / 2 }, (_, i) => [rawRing[i * 2], rawRing[i * 2 + 1]])
      : rawRing.map(p => [p[0], p[1]]))
    : DEFAULT_IT_RING;

  // Local frame anchored at midpoint of SE facade (p0=[-197.3,-65.3] -> p5=[-169.9,-81.8]):
  //   +u = ENE along SE facade, +v = SSE outward toward Spartan Rose Garden & w791962171.
  const seA = outerW[0] || DEFAULT_IT_RING[0];
  const seB = outerW[outerW.length - 1] || DEFAULT_IT_RING[5];
  const ox = (seA[0] + seB[0]) / 2;
  const oz = (seA[1] + seB[1]) / 2;
  const T = Math.atan2(seB[1] - seA[1], seB[0] - seA[0]); // ~ -0.54203 rad
  const rotY = -T;
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  // With mesh.rotation.y = rotY:
  //   world_x = ox + u * cosR + v * sinR
  //   world_z = oz - u * sinR + v * cosR
  const toUV = ([wx, wz]) => {
    const dx = wx - ox;
    const dz = wz - oz;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };
  const toXZ = (u, v) => [ox + u * cosR + v * sinR, oz - u * sinR + v * cosR];

  // Local ground elevation relative to building.base so site features never float on terrain slope
  const gy = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toXZ(u, v);
    const h = heightAt(wx, wz);
    return Number.isFinite(h) ? h - y0 : 0;
  };

  // Ensure polygon winding is CCW in (u, v) where outward normal of edge a->b is (+dv/L, -du/L)
  function signedArea2D(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a * 0.5;
  }

  let ringUV = outerW.map(toUV);
  if (signedArea2D(ringUV) < 0) ringUV = [...ringUV].reverse();
  let encUV = SW_ENCLOSURE_RING.map(toUV);
  if (signedArea2D(encUV) < 0) encUV = [...encUV].reverse();

  // Calibrated daylight palette from ground-level photos of SJSU IT Building
  const C = {
    cmu: '#c2c6ca',          // lower floor horizontally scored cool-grey CMU concrete block
    cmuMortar: '#aeb3b8',    // horizontal mortar courses on lower floor CMU
    belt: '#cfd3d6',         // mid-floor transition band between CMU and upper stucco
    stucco: '#e7e9e8',       // upper floor clean smooth off-white stucco
    pilaster: '#dcdfde',     // subtle vertical upper stucco pilaster ribs
    parapetCap: '#d4d7d6',   // crisp flat parapet coping
    roof: '#b0b2ae',         // flat grey membrane roof inset behind parapet
    glass: '#334555',        // paired narrow vertical upper windows (dark blue-grey glass)
    doorGlass: '#304352',    // recessed SE entrance double glass doors
    alum: '#b8bec4',         // silver-grey aluminum window frames & mullions
    doorFrame: '#e3e6e7',    // crisp white-framed entrance surround & stiles
    awningBlue: '#1458c4',   // iconic curved royal-blue entrance awning
    awningSide: '#114cad',   // shaded awning end cheeks
    awningTrim: '#0e4194',   // front valance stripe on awning
    concrete: '#d4d0c7',     // accessible concrete entry landing, ramp & stairs
    concreteDark: '#bdb8ae', // concrete curb sides & base footings
    railBlack: '#24292e',    // crisp black tubular steel handrails & ladder anchors
    ladderSteel: '#6f777f',  // exterior steel roof-access ladder
    louverFrame: '#4a5258',  // mechanical louver outer frames
    louverSlat: '#2f353b',   // dark recessed louver vent blades
    fenceSlat: '#8d4637',    // reddish-brown vertical privacy slats on chain-link yard fence
    fenceSlatAlt: '#7c3c2f', // subtle alternating slat depth variation
    fencePost: '#9aa2aa',    // galvanized silver metal fence posts & rails
    pipeGrey: '#7a828a',     // utility conduits & pipes behind fence
    pipeDark: '#505860',     // valves, junction boxes & chiller details
    screenPanel: '#dfe2e4',  // SW white horizontal-louvered mechanical screen enclosure
    screenSlat: '#c4c8cc',   // horizontal shadow slats on SW mechanical screen
    screenPost: '#cfd4d8',   // structural vertical frame posts & top rail on SW screen
    hvacBody: '#a8afb5',     // rooftop & enclosure HVAC casing
    hvacDark: '#4d555c',     // HVAC fan grille & intake vents
    mulch: '#5c4636',        // rich dark brown mulch beds
    bark: '#6b5341',         // slender rose tree trunks
    leaf: '#3e6d30',         // standard rose tree & border shrub foliage
    leafLight: '#4f803d',    // sunlit upper foliage highlights
    roseRed: '#c83442',      // crimson rose blooms
    rosePink: '#e37591',     // pink rose blooms
    roseCream: '#f2e2c4',    // cream rose blooms
    flowerGold: '#e8c24a',   // entrance border gold flower accent
    downlight: '#ffe4a8',    // warm entrance awning soffit downlight
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const ng = geo.index ? geo.toNonIndexed() : geo;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    parts.push(paint(ng, col, glow));
  };

  // Axis-aligned box in local (u, y, v)
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yA, yB), b1 = Math.max(yA, yB);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 0.004 || b1 - b0 < 0.004 || c1 - c0 < 0.004) return;
    push(
      new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2),
      col,
      glow
    );
  };

  // Vertical cylinder at (u, v) from yA to yB
  const cyl = (u, v, yA, yB, rTop, rBot, segs, col, glow = 0) => {
    const h = yB - yA;
    if (h < 0.004) return;
    push(new THREE.CylinderGeometry(rTop, rBot, h, segs).translate(u, (yA + yB) / 2, v), col, glow);
  };

  // Tube connecting 3D point A to B (for sloped handrails & conduits)
  const UP = new THREE.Vector3(0, 1, 0);
  function tube(ax, ay, az, bx, by, bz, r, segs, col, glow = 0) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const g = new THREE.CylinderGeometry(r, r, len, segs);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(dx, dy, dz).normalize()));
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    push(g, col, glow);
  }

  // Vertical prism extruded from a 2D (u, v) polygon from yA to yB
  function prismUV(pts, yA, yB, col, glow = 0) {
    const h = yB - yA;
    if (h < 0.004) return;
    const shape = new THREE.Shape();
    pts.forEach(([u, v], i) => { if (i === 0) shape.moveTo(u, -v); else shape.lineTo(u, -v); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col, glow);
  }

  // Outward 2D normal for CCW polygon edge a->b in (u, v)
  const edgeOut = (a, b) => {
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1;
    return [dv / L, -du / L];
  };

  // Miter-inset a CCW 2D polygon inward by d metres (negative d offsets outward)
  function offsetPoly(pts, d) {
    const n = pts.length;
    return pts.map((p, i) => {
      const n1 = edgeOut(pts[(i - 1 + n) % n], p);
      const n2 = edgeOut(p, pts[(i + 1) % n]);
      let mx = n1[0] + n2[0], mv = n1[1] + n2[1];
      const ml = Math.hypot(mx, mv) || 1;
      mx /= ml; mv /= ml;
      const k = d / Math.max(0.45, mx * n1[0] + mv * n1[1]);
      return [p[0] - mx * k, p[1] - mv * k];
    });
  }

  // Hollow polygon ring wall (parapet or coping) between outer and inner polygons from yA to yB
  function ringWall(outer, inner, yA, yB, col, glow = 0) {
    const pos = [];
    const quad = (p0, p1, p2, p3) => {
      pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    };
    const n = outer.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const oa = outer[i], ob = outer[j];
      const ia = inner[i], ib = inner[j];
      // Outer vertical face (outward normal = edgeOut)
      quad([ob[0], yA, ob[1]], [oa[0], yA, oa[1]], [oa[0], yB, oa[1]], [ob[0], yB, ob[1]]);
      // Inner vertical face (inward normal = -edgeOut)
      quad([ia[0], yA, ia[1]], [ib[0], yA, ib[1]], [ib[0], yB, ib[1]], [ia[0], yB, ia[1]]);
      // Top cap face (+y normal)
      quad([oa[0], yB, oa[1]], [ia[0], yB, ia[1]], [ib[0], yB, ib[1]], [ob[0], yB, ob[1]]);
      // Bottom face (-y normal)
      quad([oa[0], yA, oa[1]], [ob[0], yA, ob[1]], [ib[0], yA, ib[1]], [ia[0], yA, ia[1]]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  // Oriented box mounted in an arbitrary polygon edge frame (a -> b):
  //   s0..s1: distance along edge from a toward b
  //   d0..d1: offset outward along edge normal (0 = flush on wall, >0 = proud outside)
  function edgeBox(a, b, s0, s1, yA, yB, d0, d1, col, glow = 0) {
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
    if (L < 0.01) return;
    const len = s1 - s0, h = yB - yA, thk = d1 - d0;
    if (len < 0.004 || h < 0.004 || thk < 0.004) return;
    const tu = du / L, tv = dv / L;
    const nu = tv, nv = -tu; // outward normal for CCW ring
    const sm = (s0 + s1) / 2;
    const dm = (d0 + d1) / 2;
    const cx = a[0] + tu * sm + nu * dm;
    const cz = a[1] + tv * sm + nv * dm;
    // Box local +x = tangent (tu, tv), local +z = outward normal (nu, nv)
    // rotateY(angle) maps (+1,0,0) -> (cos a, 0, -sin a), so angle = atan2(-tv, tu)
    const ang = Math.atan2(-tv, tu);
    const g = new THREE.BoxGeometry(len, h, thk);
    g.rotateY(ang);
    g.translate(cx, (yA + yB) / 2, cz);
    push(g, col, glow);
  }

  // ============================================================================
  // 1. MAIN 2-STORY BUILDING MASSING (EXACT 6-VERTEX OSM FOOTPRINT)
  // ============================================================================
  const Y_FOOT = -0.55;
  const Y_MID  = 4.10;         // lower CMU floor top / upper stucco floor base
  const Y_ROOF = H - 0.50;     // recessed flat grey membrane roof (8.20 m)
  const Y_PAR  = H;            // crisp parapet top (8.70 m)

  // Lower floor: cool-grey CMU concrete block (y = -0.55..4.10 m)
  prismUV(ringUV, Y_FOOT, Y_MID, C.cmu);

  // Mid-floor belt course separating scored concrete block from smooth upper stucco
  const beltOuter = offsetPoly(ringUV, -0.04);
  const beltInner = offsetPoly(ringUV, 0.08);
  ringWall(beltOuter, beltInner, Y_MID - 0.07, Y_MID + 0.05, C.belt);

  // Upper floor: clean smooth off-white stucco (y = 4.10..Y_ROOF)
  prismUV(ringUV, Y_MID, Y_ROOF, C.stucco);

  // Recessed flat grey membrane roof + crisp perimeter parapet wall + metal coping
  const roofInner = offsetPoly(ringUV, 0.36);
  prismUV(roofInner, Y_ROOF - 0.04, Y_ROOF + 0.05, C.roof);
  ringWall(ringUV, roofInner, Y_ROOF, Y_PAR, C.stucco);
  ringWall(offsetPoly(ringUV, -0.03), offsetPoly(ringUV, 0.39), Y_PAR, Y_PAR + 0.09, C.parapetCap);

  // Subtle low rooftop HVAC units & exhaust stacks tucked cleanly on flat roof membrane
  box(-9.5, -4.5, Y_ROOF + 0.04, Y_ROOF + 1.15, -12.5, -8.5, C.hvacBody);
  box(-9.54, -4.46, Y_ROOF + 1.15, Y_ROOF + 1.22, -12.54, -8.46, C.parapetCap);
  box(-8.9, -5.1, Y_ROOF + 0.25, Y_ROOF + 0.96, -8.52, -8.45, C.hvacDark);
  box(4.5, 9.2, Y_ROOF + 0.04, Y_ROOF + 1.05, -13.5, -10.2, C.hvacBody);
  box(4.46, 9.24, Y_ROOF + 1.05, Y_ROOF + 1.12, -13.54, -10.16, C.parapetCap);
  box(5.1, 8.6, Y_ROOF + 0.24, Y_ROOF + 0.88, -10.22, -10.15, C.hvacDark);
  cyl(-1.0, -14.8, Y_ROOF + 0.04, Y_ROOF + 0.72, 0.28, 0.28, 8, C.hvacBody);
  cyl(-1.0, -14.8, Y_ROOF + 0.72, Y_ROOF + 0.82, 0.36, 0.38, 8, C.hvacDark);

  // ============================================================================
  // 2. FACADE ARTICULATION: HORIZONTAL CMU MORTAR COURSES, VERTICAL UPPER PILASTERS,
  //    PAIRED NARROW VERTICAL UPPER WINDOWS, MECHANICAL LOUVERS & WEST ROOF LADDER
  // ============================================================================
  // Helper: paired narrow vertical upper window mounted on edge a->b centered at distance sMid
  function pairedUpperWindow(a, b, sMid, yBot = 5.05, yTop = 7.55, glow = 0.55) {
    const paneW = 0.62;
    const pierW = 0.24;
    const halfSpan = paneW + pierW * 0.5; // total pair width = 1.48 m
    const s0 = sMid - halfSpan;
    const s1 = sMid + halfSpan;
    // Outer silver-grey aluminum perimeter frame (proud by 4.5 cm)
    edgeBox(a, b, s0, s1, yBot, yBot + 0.07, 0.0, 0.065, C.alum);
    edgeBox(a, b, s0, s1, yTop - 0.06, yTop, 0.0, 0.055, C.alum);
    edgeBox(a, b, s0, s0 + 0.055, yBot, yTop, 0.0, 0.055, C.alum);
    edgeBox(a, b, s1 - 0.055, s1, yBot, yTop, 0.0, 0.055, C.alum);
    // Center vertical pier dividing the paired narrow vertical windows
    edgeBox(a, b, sMid - pierW * 0.5, sMid + pierW * 0.5, yBot + 0.05, yTop - 0.05, 0.0, 0.055, C.alum);
    // Two narrow vertical dark blue-grey glass panes (night-lit glow = 0.55)
    edgeBox(a, b, s0 + 0.055, sMid - pierW * 0.5, yBot + 0.07, yTop - 0.06, 0.008, 0.032, C.glass, glow);
    edgeBox(a, b, sMid + pierW * 0.5, s1 - 0.055, yBot + 0.07, yTop - 0.06, 0.008, 0.032, C.glass, glow);
    // Crisp horizontal transom mullion across both narrow panes
    const yTr = yBot + (yTop - yBot) * 0.66;
    edgeBox(a, b, s0 + 0.04, s1 - 0.04, yTr - 0.028, yTr + 0.028, 0.02, 0.05, C.alum);
  }

  // Helper: dark slatted mechanical louver vent mounted on edge a->b
  function louverVent(a, b, sMid, w, yBot, yTop) {
    const s0 = sMid - w / 2, s1 = sMid + w / 2;
    edgeBox(a, b, s0, s1, yBot, yTop, 0.0, 0.05, C.louverFrame);
    edgeBox(a, b, s0 + 0.06, s1 - 0.06, yBot + 0.06, yTop - 0.06, 0.03, 0.062, C.louverSlat);
    const nBlades = Math.max(3, Math.floor((yTop - yBot - 0.14) / 0.16));
    for (let i = 1; i < nBlades; i++) {
      const ly = yBot + 0.07 + ((yTop - yBot - 0.14) * i) / nBlades;
      edgeBox(a, b, s0 + 0.05, s1 - 0.05, ly - 0.018, ly + 0.018, 0.055, 0.078, C.louverFrame);
    }
  }

  // Identify edges of the 6-vertex ring by their outward normal / midpoint in local (u, v):
  //   In CCW order:
  //   - SE entrance facade: v ≈ 0, outward normal ≈ (0, +1), going from p0 (-16, 0) to p5 (+16, 0) (L ≈ 32.0 m)
  //   - East facade (facing Clark Hall): u ≈ +16, outward normal ≈ (+1, 0), L ≈ 18.1 m
  //   - NE diagonal facade: outward normal ≈ (+0.27, -0.96), L ≈ 16.2 m
  //   - North jog facade: outward normal ≈ (-0.96, -0.26), L ≈ 4.7 m
  //   - NW facade: v ≈ -18.1, outward normal ≈ (0, -1), L ≈ 15.2 m
  //   - West / SW facade (facing Hugh Gillis / Library): u ≈ -16, outward normal ≈ (-1, 0), L ≈ 18.2 m
  const ENTRANCE_U = 9.2; // SE entrance center along u (+v facade, facing Clark Hall / Rose Garden)

  for (let i = 0; i < ringUV.length; i++) {
    const a = ringUV[i];
    const b = ringUV[(i + 1) % ringUV.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.5) continue;
    const [nu, nv] = edgeOut(a, b);
    const isSE = nv > 0.85 && L > 25;
    const isWest = nu < -0.85 && L > 12;
    const isNW = nv < -0.85 && L > 10;
    const isNE = nv < -0.7 && nu > 0.15 && L > 10;
    const isEast = nu > 0.85 && L > 12;

    // 2a. Lower floor horizontally scored CMU concrete block mortar courses (y = 0.35..3.85 m)
    const tu = (b[0] - a[0]) / L;
    for (let my = 0.45; my <= 3.75; my += 0.55) {
      if (isSE) {
        // Leave clean gap around the SE recessed entrance doorway (u = ENTRANCE_U ± 1.95)
        const sDoorMid = (ENTRANCE_U - a[0]) * tu;
        const sA = Math.max(0.12, sDoorMid - 1.95);
        const sB = Math.min(L - 0.12, sDoorMid + 1.95);
        if (sA > 0.25) edgeBox(a, b, 0.12, sA, my, my + 0.042, 0.0, 0.016, C.cmuMortar);
        if (L - sB > 0.25) edgeBox(a, b, sB, L - 0.12, my, my + 0.042, 0.0, 0.016, C.cmuMortar);
      } else {
        edgeBox(a, b, 0.12, L - 0.12, my, my + 0.042, 0.0, 0.016, C.cmuMortar);
      }
    }

    // 2b. Upper floor subtle vertical pilaster ribs (y = 4.15..8.68 m)
    const nPil = Math.max(1, Math.round(L / 4.2));
    for (let k = 1; k < nPil; k++) {
      const sp = (L * k) / nPil;
      edgeBox(a, b, sp - 0.11, sp + 0.11, Y_MID + 0.05, Y_PAR - 0.02, 0.0, 0.045, C.pilaster);
    }

    // 2c. Paired narrow vertical upper windows + mechanical louver vents per facade
    if (isWest) {
      // West/SW facade facing Hugh Gillis & Library (s=0 is SW corner, s=18.2 is NW corner)
      const nWin = 4;
      for (let k = 0; k < nWin; k++) {
        const sw = 2.6 + k * 3.75;
        if (sw < L - 2.4) pairedUpperWindow(a, b, sw, 5.05, 7.55, 0.55);
      }
      // Small dark mechanical louver vents on lower west wall
      louverVent(a, b, 13.8, 1.35, 1.55, 2.85);
      louverVent(a, b, 2.2, 1.15, 2.15, 3.15);

      // Exterior steel roof-access ladder on the west upper wall (near NW end s ≈ 16.5 m)
      const sLad = L - 1.65;
      const railSpan = 0.22;
      edgeBox(a, b, sLad - railSpan - 0.025, sLad - railSpan + 0.025, 3.35, Y_PAR + 0.65, 0.16, 0.21, C.ladderSteel);
      edgeBox(a, b, sLad + railSpan - 0.025, sLad + railSpan + 0.025, 3.35, Y_PAR + 0.65, 0.16, 0.21, C.ladderSteel);
      // Standoff wall brackets
      for (const by of [3.55, 5.35, 7.15, 8.60]) {
        edgeBox(a, b, sLad - railSpan - 0.02, sLad - railSpan + 0.02, by - 0.025, by + 0.025, 0.0, 0.18, C.railBlack);
        edgeBox(a, b, sLad + railSpan - 0.02, sLad + railSpan + 0.02, by - 0.025, by + 0.025, 0.0, 0.18, C.railBlack);
      }
      // Ladder rungs every 0.34 m
      for (let ry = 3.55; ry <= Y_PAR + 0.35; ry += 0.34) {
        edgeBox(a, b, sLad - railSpan, sLad + railSpan, ry - 0.015, ry + 0.015, 0.17, 0.20, C.ladderSteel);
      }
      // Safety cage hoops around upper portion of ladder (y = 5.6..8.9 m)
      for (const cy of [5.85, 7.25, 8.65]) {
        edgeBox(a, b, sLad - 0.36, sLad + 0.36, cy - 0.02, cy + 0.02, 0.62, 0.66, C.ladderSteel);
        edgeBox(a, b, sLad - 0.36, sLad - 0.32, cy - 0.02, cy + 0.02, 0.18, 0.65, C.ladderSteel);
        edgeBox(a, b, sLad + 0.32, sLad + 0.36, cy - 0.02, cy + 0.02, 0.18, 0.65, C.ladderSteel);
      }
      edgeBox(a, b, sLad - 0.02, sLad + 0.02, 5.85, 8.65, 0.63, 0.66, C.ladderSteel);
    } else if (isNW) {
      // NW facade facing Hugh Gillis / Paseo corridor
      for (const sw of [2.8, 7.2, 11.6]) {
        if (sw < L - 1.4) pairedUpperWindow(a, b, sw, 5.05, 7.55, 0.55);
      }
      louverVent(a, b, 5.0, 1.50, 1.65, 2.95);
    } else if (isNE) {
      // NE angled facade
      for (const sw of [3.2, 7.8, 12.4]) {
        if (sw < L - 1.4) pairedUpperWindow(a, b, sw, 5.05, 7.55, 0.55);
      }
      louverVent(a, b, 10.0, 1.35, 1.85, 3.05);
    } else if (isEast) {
      // East facade facing Clark Hall
      for (const sw of [3.1, 7.4, 11.7, 15.2]) {
        if (sw < L - 1.4) pairedUpperWindow(a, b, sw, 5.05, 7.55, 0.55);
      }
      louverVent(a, b, 5.2, 1.40, 1.75, 2.95);
    } else if (isSE) {
      // SE entrance facade facing Clark Hall & Spartan Rose Garden
      for (let k = 0; k < 6; k++) {
        const sw = 3.2 + k * 5.05;
        if (sw < L - 2.0) pairedUpperWindow(a, b, sw, 5.05, 7.55, 0.55);
      }
      // Subtle lower louver vent west of the entrance behind the SE utility yard (u ~ -3.3 -> s ~ 19.3)
      louverVent(a, b, 19.3, 1.45, 1.75, 2.95);
    }
  }

  // ============================================================================
  // 3. EAST / SE MAIN ENTRANCE FACING CLARK HALL (Edge 5, v = 0, centered at u = +9.2)
  //    Curved royal-blue awning (#1458c4), recessed white-framed double glass doors,
  //    raised concrete landing + sloped ADA ramp with black tubular steel handrails,
  //    and low flower/shrub border at the base.
  // ============================================================================
  {
    const eu = ENTRANCE_U; // +9.2 m along SE facade (v = 0, outward is +v)
    const gEnt = gy(eu, 1.2);
    const yLand = gEnt + 0.44; // raised concrete accessible entry landing top

    // --- 3a. Recessed white-framed double glass entrance doors (y = yLand..3.05 m) ---
    const d0 = eu - 1.55, d1 = eu + 1.55;
    const yDoorTop = 2.68, yTransomTop = 3.08;
    // Crisp white outer portal casing framing the recessed glass vestibule
    box(d0 - 0.14, d0 + 0.04, yLand - 0.02, yTransomTop + 0.08, -0.02, 0.16, C.doorFrame);
    box(d1 - 0.04, d1 + 0.14, yLand - 0.02, yTransomTop + 0.08, -0.02, 0.16, C.doorFrame);
    box(d0 - 0.14, d1 + 0.14, yTransomTop - 0.02, yTransomTop + 0.10, -0.02, 0.16, C.doorFrame);
    // Double glass entrance doors + flanking sidelites & transom (warm night glow = 0.65)
    box(d0 + 0.04, d1 - 0.04, yLand + 0.22, yDoorTop - 0.04, 0.01, 0.06, C.doorGlass, 0.65);
    box(d0 + 0.04, d1 - 0.04, yDoorTop + 0.06, yTransomTop - 0.02, 0.01, 0.06, C.doorGlass, 0.58);
    // White aluminum stiles, transom bar, kickplate & push bars
    box(d0 + 0.04, d1 - 0.04, yLand, yLand + 0.24, 0.02, 0.10, C.doorFrame);          // bottom kickplate
    box(d0 + 0.04, d1 - 0.04, yDoorTop - 0.05, yDoorTop + 0.07, 0.02, 0.11, C.doorFrame); // transom bar
    for (const su of [eu - 0.92, eu - 0.04, eu + 0.04, eu + 0.92]) {
      box(su - 0.035, su + 0.035, yLand, yTransomTop, 0.03, 0.11, C.doorFrame);
    }
    // Silver horizontal push bars across both door leaves
    box(eu - 0.80, eu - 0.14, yLand + 0.98, yLand + 1.05, 0.09, 0.15, C.alum);
    box(eu + 0.14, eu + 0.80, yLand + 0.98, yLand + 1.05, 0.09, 0.15, C.alum);
    // Warm overhead soffit downlight tucked beneath awning above doorway
    box(eu - 0.34, eu + 0.34, 2.94, 3.00, 0.45, 0.85, C.downlight, 0.90);

    // --- 3b. Iconic curved royal-blue entrance awning (#1458c4) ---
    // ~4.4 m wide (u = eu - 2.20..eu + 2.20) x 1.80 m deep (v = 0..1.80) x 1.45 m arched height (y = 2.70..4.15)
    const awHalfW = 2.20;
    const awDepth = 1.80;
    const yAwBot = 2.70;
    const yAwTop = 4.15;
    const awH = yAwTop - yAwBot; // 1.45 m
    const awSegs = 10;

    // Build smooth quarter-arch curved canopy profile in (v, y) extruded along u
    const awShape = new THREE.Shape();
    // Shape coords (-v, y) so rotateY(+PI/2) maps (-v, y, z) -> (z, y, +v)
    awShape.moveTo(0, yAwBot);
    awShape.lineTo(-awDepth, yAwBot);
    for (let k = 0; k <= awSegs; k++) {
      const ang = (k / awSegs) * (Math.PI / 2);
      const pv = Math.cos(ang) * awDepth;
      const py = yAwBot + 0.22 + Math.sin(ang) * (awH - 0.22);
      awShape.lineTo(-pv, py);
    }
    awShape.lineTo(0, yAwTop);
    awShape.closePath();

    const awGeo = new THREE.ExtrudeGeometry(awShape, { depth: awHalfW * 2, bevelEnabled: false, curveSegments: 1 });
    awGeo.rotateY(Math.PI / 2);
    awGeo.translate(eu - awHalfW, 0, 0);
    push(awGeo, C.awningBlue);

    // Crisp darker-blue front valance hem strip along bottom front edge of awning
    box(eu - awHalfW - 0.015, eu + awHalfW + 0.015, yAwBot - 0.03, yAwBot + 0.24, awDepth - 0.02, awDepth + 0.025, C.awningTrim);
    // Subtle end-cheek outline plates to accentuate the quarter-arch silhouette
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0, yAwBot);
    cheekShape.lineTo(-awDepth, yAwBot);
    for (let k = 0; k <= awSegs; k++) {
      const ang = (k / awSegs) * (Math.PI / 2);
      cheekShape.lineTo(-Math.cos(ang) * awDepth, yAwBot + 0.22 + Math.sin(ang) * (awH - 0.22));
    }
    cheekShape.closePath();
    for (const sideU of [eu - awHalfW - 0.02, eu + awHalfW]) {
      const cg = new THREE.ExtrudeGeometry(cheekShape, { depth: 0.025, bevelEnabled: false, curveSegments: 1 });
      cg.rotateY(Math.PI / 2);
      cg.translate(sideU, 0, 0);
      push(cg, C.awningSide);
    }
    // Two dark tubular steel diagonal support struts tucked under awning ends
    for (const su of [eu - awHalfW + 0.22, eu + awHalfW - 0.22]) {
      tube(su, yAwBot - 0.45, 0.06, su, yAwBot + 0.06, awDepth * 0.72, 0.025, 6, C.railBlack);
    }

    // --- 3c. Raised concrete accessible entry landing + sloped ramp + 2 east steps ---
    const uLand0 = eu - 2.60; // +6.60
    const uLand1 = eu + 2.75; // +11.95
    const vLand  = 2.25;
    box(uLand0, uLand1, gEnt - 0.50, yLand, 0.0, vLand, C.concrete);
    box(uLand0 - 0.04, uLand1 + 0.04, gEnt - 0.50, yLand - 0.04, vLand, vLand + 0.08, C.concreteDark);

    // 2 crisp concrete steps on east side of landing (u = 11.95..12.65)
    box(uLand1, uLand1 + 0.36, gEnt - 0.45, gEnt + 0.29, 0.15, vLand - 0.15, C.concrete);
    box(uLand1 + 0.36, uLand1 + 0.72, gEnt - 0.45, gEnt + 0.14, 0.15, vLand - 0.15, C.concrete);

    // Gently sloped ADA ramp descending westward along the SE wall (u = +0.60..+6.60, v = 0.0..1.55)
    const uRamp0 = 0.60;
    const uRamp1 = uLand0; // +6.60
    const vRamp  = 1.55;
    const gRamp0 = gy(uRamp0, 0.8);
    const yRampBot = gRamp0 + 0.03;
    const rampShape = new THREE.Shape();
    rampShape.moveTo(uRamp0, gRamp0 - 0.45);
    rampShape.lineTo(uRamp1, gEnt - 0.45);
    rampShape.lineTo(uRamp1, yLand);
    rampShape.lineTo(uRamp0, yRampBot);
    rampShape.closePath();
    const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: vRamp, bevelEnabled: false, curveSegments: 1 });
    push(rampGeo, C.concrete);
    // Low concrete ramp curb rail along outer edge
    const curbShape = new THREE.Shape();
    curbShape.moveTo(uRamp0, yRampBot - 0.02);
    curbShape.lineTo(uRamp1, yLand - 0.02);
    curbShape.lineTo(uRamp1, yLand + 0.08);
    curbShape.lineTo(uRamp0, yRampBot + 0.08);
    curbShape.closePath();
    const curbGeo = new THREE.ExtrudeGeometry(curbShape, { depth: 0.12, bevelEnabled: false, curveSegments: 1 });
    curbGeo.translate(0, 0, vRamp - 0.12);
    push(curbGeo, C.concreteDark);

    // --- 3d. Crisp black tubular steel handrails (#24292e) along ramp & landing ---
    const rH = 0.90;  // top handrail height above slab
    const rM = 0.48;  // mid guard rail height
    const vRailR = vRamp - 0.08;
    const vRailL = vLand - 0.08;

    // Sloped ramp top & mid rails + vertical posts
    tube(uRamp0 + 0.08, yRampBot + rH, vRailR, uRamp1 + 0.02, yLand + rH, vRailR, 0.024, 6, C.railBlack);
    tube(uRamp0 + 0.08, yRampBot + rM, vRailR, uRamp1 + 0.02, yLand + rM, vRailR, 0.018, 6, C.railBlack);
    // Inner wall-side ramp handrail
    tube(uRamp0 + 0.12, yRampBot + rH, 0.14, uRamp1, yLand + rH, 0.14, 0.022, 6, C.railBlack);
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      const pu = uRamp0 + 0.08 + (uRamp1 - uRamp0 - 0.08) * t;
      const py = yRampBot + (yLand - yRampBot) * t;
      cyl(pu, vRailR, py, py + rH + 0.02, 0.022, 0.024, 6, C.railBlack);
    }
    // Return rail turning from ramp edge out to landing front corner
    tube(uLand0 + 0.02, yLand + rH, vRailR, uLand0 + 0.02, yLand + rH, vRailL, 0.024, 6, C.railBlack);
    tube(uLand0 + 0.02, yLand + rM, vRailR, uLand0 + 0.02, yLand + rM, vRailL, 0.018, 6, C.railBlack);
    // Front landing railing (stopping cleanly before the east step opening)
    const uRailEnd = uLand1 - 0.12;
    tube(uLand0 + 0.02, yLand + rH, vRailL, uRailEnd, yLand + rH, vRailL, 0.024, 6, C.railBlack);
    tube(uLand0 + 0.02, yLand + rM, vRailL, uRailEnd, yLand + rM, vRailL, 0.018, 6, C.railBlack);
    for (const pu of [uLand0 + 0.02, eu - 1.1, eu + 0.5, uRailEnd]) {
      cyl(pu, vRailL, yLand, yLand + rH + 0.02, 0.022, 0.024, 6, C.railBlack);
    }
    // East step handrail
    tube(uLand1, yLand + rH, vRailL, uLand1 + 0.72, gEnt + rH + 0.04, vRailL, 0.022, 6, C.railBlack);
    cyl(uLand1 + 0.72, vRailL, gEnt, gEnt + rH + 0.05, 0.022, 0.024, 6, C.railBlack);

    // --- 3e. Low flower / shrub border at the base of the landing & ramp ---
    const gBed = gy(5.5, 2.35);
    box(0.85, uLand0 - 0.05, gBed - 0.25, gBed + 0.05, vRamp + 0.02, 2.48, C.mulch);
    box(uLand0 - 0.05, uLand1 + 0.15, gBed - 0.25, gBed + 0.05, vLand + 0.05, 3.05, C.mulch);
    const borderPlants = [
      [1.6, 2.02, 0.36, C.rosePink],
      [2.8, 2.02, 0.40, C.flowerGold],
      [4.1, 2.02, 0.38, C.roseRed],
      [5.4, 2.02, 0.42, C.roseCream],
      [7.4, 2.66, 0.38, C.rosePink],
      [8.8, 2.68, 0.42, C.flowerGold],
      [10.2, 2.66, 0.36, C.roseRed],
      [11.4, 2.66, 0.38, C.roseCream],
    ];
    borderPlants.forEach(([pu, pv, r, bloomCol], idx) => {
      const g = gy(pu, pv);
      const bush = new THREE.IcosahedronGeometry(r, 0).scale(1.18, 0.78, 1.05);
      bush.rotateY(idx * 1.4);
      bush.translate(pu, g + r * 0.55, pv);
      push(bush, idx % 2 === 0 ? C.leaf : C.leafLight);
      for (let b = 0; b < 3; b++) {
        const ang = idx * 1.1 + b * 2.1;
        const fl = new THREE.IcosahedronGeometry(0.11, 0);
        fl.translate(pu + Math.cos(ang) * r * 0.55, g + r * 0.92, pv + Math.sin(ang) * r * 0.45);
        push(fl, bloomCol);
      }
    });
  }

  // ============================================================================
  // 4. REDDISH-BROWN SLATTED CHAIN-LINK MECHANICAL YARD FENCES (#8d4637)
  //    Enclosing utility pipes along the SE and west utility recesses.
  // ============================================================================
  function buildSlattedFenceRun(u0, v0, u1, v1, hFence = 2.15) {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv);
    if (L < 0.25) return;
    const ang = Math.atan2(-dv, du);
    const gm = gy((u0 + u1) / 2, (v0 + v1) / 2);

    // Main reddish-brown slatted privacy fabric panel
    const panel = new THREE.BoxGeometry(L, hFence - 0.14, 0.045);
    panel.rotateY(ang);
    panel.translate((u0 + u1) / 2, gm + 0.08 + (hFence - 0.14) / 2, (v0 + v1) / 2);
    push(panel, C.fenceSlat);

    // Subtle vertical privacy slat relief strips along the panel
    const nSlats = Math.max(2, Math.floor(L / 0.34));
    for (let k = 1; k < nSlats; k++) {
      const t = k / nSlats;
      const sx = u0 + du * t, sz = v0 + dv * t;
      const rib = new THREE.BoxGeometry(0.06, hFence - 0.18, 0.064);
      rib.rotateY(ang);
      rib.translate(sx, gm + 0.08 + (hFence - 0.14) / 2, sz);
      push(rib, C.fenceSlatAlt);
    }

    // Galvanized silver metal top & bottom horizontal rails
    for (const ry of [gm + 0.12, gm + hFence - 0.04]) {
      tube(u0, ry, v0, u1, ry, v1, 0.028, 6, C.fencePost);
    }

    // Galvanized silver corner & intermediate vertical posts
    const nPosts = Math.max(1, Math.round(L / 2.6));
    for (let k = 0; k <= nPosts; k++) {
      const t = k / nPosts;
      const px = u0 + du * t, pz = v0 + dv * t;
      const gp = gy(px, pz);
      cyl(px, pz, gp - 0.20, gp + hFence + 0.06, 0.042, 0.045, 7, C.fencePost);
    }
  }

  // 4a. SE utility yard fence tucked cleanly between SW enclosure (u ≈ -6.9) and entrance ramp (u ≈ +0.5)
  {
    const fU0 = -6.20, fU1 = -0.35, fV = 2.05;
    const gY = gy(-3.3, 1.0);
    box(fU0, fU1, gY - 0.30, gY + 0.06, 0.0, fV, C.concreteDark);
    buildSlattedFenceRun(fU0, 0.05, fU0, fV, 2.15);
    buildSlattedFenceRun(fU0, fV, fU1, fV, 2.15);
    buildSlattedFenceRun(fU1, fV, fU1, 0.05, 2.15);
    // Enclosed utility pipes, electrical cabinet & manifold behind the SE slatted fence
    box(-5.4, -3.9, gY + 0.06, gY + 1.65, 0.15, 0.95, C.pipeGrey);
    box(-5.3, -4.0, gY + 0.30, gY + 1.45, 0.94, 0.99, C.pipeDark);
    for (const pu of [-2.9, -2.35, -1.65, -1.10]) {
      cyl(pu, 0.55, gY + 0.06, gY + 2.45, 0.085, 0.085, 7, C.pipeGrey);
      tube(pu, gY + 2.35, 0.55, pu, gY + 2.35, 0.0, 0.08, 6, C.pipeGrey);
    }
    tube(-3.1, gY + 1.15, 0.95, -0.95, gY + 1.15, 0.95, 0.065, 6, C.pipeDark);
  }

  // 4b. East-side utility recess fence along East wall (u = 16.0..17.65, v = -5.4..-0.7)
  {
    const eU0 = 15.98, eU1 = 17.65, eV0 = -5.30, eV1 = -0.80;
    const gE = gy(16.8, -3.0);
    box(eU0, eU1, gE - 0.30, gE + 0.06, eV0, eV1, C.concreteDark);
    buildSlattedFenceRun(eU0, eV0, eU1, eV0, 2.10);
    buildSlattedFenceRun(eU1, eV0, eU1, eV1, 2.10);
    buildSlattedFenceRun(eU1, eV1, eU0, eV1, 2.10);
    // Utility risers & transformer box inside East fence
    box(eU0 + 0.12, eU1 - 0.35, gE + 0.06, gE + 1.55, -4.6, -3.2, C.pipeGrey);
    for (const pv of [-2.5, -1.95, -1.45]) {
      cyl(eU0 + 0.55, pv, gE + 0.06, gE + 2.35, 0.075, 0.075, 7, C.pipeGrey);
      tube(eU0 + 0.55, gE + 2.25, pv, eU0, gE + 2.25, pv, 0.07, 6, C.pipeGrey);
    }
  }

  // 4c. West utility recess fence near NW corner (u = -17.75..-16.12, v = -17.6..-12.4)
  {
    const wU0 = -17.75, wU1 = -16.12, wV0 = -17.60, wV1 = -12.40;
    const gW = gy(-16.9, -15.0);
    box(wU0, wU1, gW - 0.30, gW + 0.06, wV0, wV1, C.concreteDark);
    buildSlattedFenceRun(wU1, wV0, wU0, wV0, 2.15);
    buildSlattedFenceRun(wU0, wV0, wU0, wV1, 2.15);
    buildSlattedFenceRun(wU0, wV1, wU1, wV1, 2.15);
    // Vertical utility pipes & backflow manifold inside west yard
    box(wU0 + 0.30, wU1 - 0.12, gW + 0.06, gW + 1.65, -16.9, -15.4, C.pipeGrey);
    for (const pv of [-14.7, -14.0, -13.2]) {
      cyl(wU1 - 0.55, pv, gW + 0.06, gW + 2.40, 0.08, 0.08, 7, C.pipeGrey);
      tube(wU1 - 0.55, gW + 2.30, pv, wU1, gW + 2.30, pv, 0.075, 6, C.pipeGrey);
    }
  }

  // ============================================================================
  // 5. ATTACHED SW WHITE HORIZONTAL-LOUVERED MECHANICAL SCREEN ENCLOSURE (w791962171)
  //    Exact polygon [-193.5,-61.2]..[-186.7,-65.3], h = 3.2 m, off-white louvers + HVAC
  // ============================================================================
  {
    // Compute local ground elevation under enclosure center
    let ecu = 0, ecv = 0;
    for (const [u, v] of encUV) { ecu += u; ecv += v; }
    ecu /= encUV.length; ecv /= encUV.length;
    const gEnc = gy(ecu, ecv);
    const H_ENC = 3.20;

    // Concrete equipment pad sunk -0.45 m below grade
    prismUV(offsetPoly(encUV, -0.08), gEnc - 0.45, gEnc + 0.14, C.concreteDark);

    // Off-white horizontal-louvered perimeter screen walls (4 sides of encUV)
    const encInner = offsetPoly(encUV, 0.14);
    ringWall(encUV, encInner, gEnc + 0.14, gEnc + H_ENC - 0.10, C.screenPanel);
    // Crisp top coping rail
    ringWall(offsetPoly(encUV, -0.04), offsetPoly(encUV, 0.18), gEnc + H_ENC - 0.10, gEnc + H_ENC + 0.02, C.screenPost);

    // Horizontal shadow louver slats & vertical structural divider posts on all 4 faces
    for (let i = 0; i < encUV.length; i++) {
      const a = encUV[i], b = encUV[(i + 1) % encUV.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Corner & mid structural posts
      const nBays = L > 5 ? 3 : 1;
      for (let k = 0; k <= nBays; k++) {
        const sp = (L * k) / nBays;
        edgeBox(a, b, Math.max(0, sp - 0.08), Math.min(L, sp + 0.08), gEnc + 0.14, gEnc + H_ENC, 0.0, 0.048, C.screenPost);
      }
      // Crisp horizontal shadow slats every 0.25 m vertically
      for (let ly = gEnc + 0.34; ly <= gEnc + H_ENC - 0.24; ly += 0.25) {
        edgeBox(a, b, 0.08, L - 0.08, ly, ly + 0.075, 0.0, 0.036, C.screenSlat);
      }
    }

    // HVAC chiller unit & galvanized ductwork tucked inside behind the screen
    box(ecu - 3.1, ecu - 0.3, gEnc + 0.14, gEnc + 2.45, ecv - 0.95, ecv + 0.85, C.hvacBody);
    box(ecu - 3.0, ecu - 0.4, gEnc + 2.45, gEnc + 2.75, ecv - 0.85, ecv + 0.75, C.hvacDark);
    cyl(ecu - 2.2, ecv - 0.05, gEnc + 2.75, gEnc + 2.95, 0.48, 0.52, 10, C.pipeDark);
    cyl(ecu - 1.0, ecv - 0.05, gEnc + 2.75, gEnc + 2.95, 0.48, 0.52, 10, C.pipeDark);
    box(ecu + 0.4, ecu + 2.8, gEnc + 0.14, gEnc + 2.15, ecv - 0.85, ecv + 0.75, C.hvacBody);
    box(ecu + 0.55, ecu + 2.65, gEnc + 1.55, gEnc + 2.05, ecv - 0.88, ecv - 0.82, C.hvacDark);
    // Insulated steel duct bridge running from enclosure back into IT building's south CMU wall
    box(ecu - 0.65, ecu + 0.35, gEnc + 1.45, gEnc + 2.25, 0.0, ecv - 0.90, C.screenPost);
    cyl(ecu - 0.15, 1.30, gEnc - 0.20, gEnc + 1.50, 0.07, 0.07, 6, C.fencePost);
  }

  // ============================================================================
  // 6. ROW OF 5 SMALL STANDARD ROSE TREES / TOPIARY SHRUBS ALONG WEST/SW CMU WALL
  //    In a brown mulch strip along Edge 0 ([-197.3,-65.3] -> [-206.8,-80.8])
  // ============================================================================
  {
    const bedU0 = -17.55, bedU1 = -16.05;
    const bedV0 = -11.80, bedV1 = -0.60;
    const gStrip = gy(-16.8, -6.2);
    // Continuous dark brown mulch strip with low concrete edging along the west CMU wall
    box(bedU0, bedU1, gStrip - 0.28, gStrip + 0.06, bedV0, bedV1, C.mulch);
    box(bedU0 - 0.10, bedU0, gStrip - 0.28, gStrip + 0.10, bedV0 - 0.06, bedV1 + 0.06, C.concreteDark);

    const bloomPalette = [C.roseRed, C.rosePink, C.roseCream, C.roseRed, C.rosePink];
    for (let i = 0; i < 5; i++) {
      const tv = -10.5 + i * 2.15;
      const tu = -16.82;
      const g = gy(tu, tv);
      const bloomCol = bloomPalette[i % bloomPalette.length];

      // Slender single wooden trunk + support collar rising cleanly from mulch
      cyl(tu, tv, g - 0.12, g + 0.95, 0.042, 0.058, 6, C.bark);
      // Neat rounded topiary green rose crown (layered icosahedrons)
      const crown = new THREE.IcosahedronGeometry(0.54, 1).scale(1.06, 0.92, 1.06);
      crown.rotateY(i * 1.3);
      crown.translate(tu, g + 1.34, tv);
      push(crown, C.leaf);
      const crownTop = new THREE.IcosahedronGeometry(0.38, 0).scale(1.05, 0.85, 1.05);
      crownTop.rotateY(i * 2.1 + 0.5);
      crownTop.translate(tu + 0.04, g + 1.62, tv - 0.04);
      push(crownTop, C.leafLight);

      // 6 clustered vibrant rose blooms dotting the topiary crown
      for (let b = 0; b < 6; b++) {
        const ang = i * 0.9 + (b / 6) * Math.PI * 2;
        const elev = (b % 2 === 0) ? 0.26 : 0.04;
        const rad = (b % 2 === 0) ? 0.36 : 0.48;
        const fl = new THREE.IcosahedronGeometry(0.11, 0);
        fl.translate(tu + Math.cos(ang) * rad, g + 1.38 + elev, tv + Math.sin(ang) * rad);
        push(fl, bloomCol);
      }
    }
  }

  // ============================================================================
  // 7. MERGE INTO ONE SINGLE NON-INDEXED MESH (1 DRAW CALL) + COLLISION RINGS
  // ============================================================================
  const clean = parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    if (ni.attributes.normal) ni.deleteAttribute('normal');
    return ni;
  });
  const geo = mergeGeometries(clean, false);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;
  mesh.userData.collide = [
    outerW.map(([x, z]) => [x, z]),
    SW_ENCLOSURE_RING.map(([x, z]) => [x, z]),
  ];
  return mesh;
}

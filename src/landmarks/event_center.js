// landmarks/event_center.js: Provident Credit Union Event Center (PCUEC) — OSM w25774723.
// Seen:
// - Local references: event-center-plaza.jpg, event-center-roof.jpg, ground-arena-entrance.jpg
//   (Wikimedia Commons: Event_Center_(San_José_State_University)_-_DSC03932.JPG, Daderot, CC0, 2012-02-02).
// - Public Wikimedia Commons photos inspected:
//   * File:SJSU_Event_Center.jpg (fountain plaza looking ENE at NW rotunda, medallion tower, Sport Club,
//     south ARENA ENTRANCE grand stair, beacon pylon, pierced cheek frame, X-truss, and roof towers)
//   * File:Las_esculturas_logo_de_SJSU_-_panoramio.jpg (right edge shows NW rotunda & diagonal north stair rail)
// - Street level pictures of August 2024 along Paseo de San Carlos: the box office corner, the terrace wall with its lights
//   and railings, the stepped overhang of the south wing with the columns and red panels under it.
// Measured:
// - South wing: roof edge at v=+31.8 (the terrace wall stands at +33.3), and open ground under it from v=+31.8 inwards.
// - Footprint from OSM w25774723 (27-vertex outer ring) and inner arena outline w973338163.
// - Elevations from cached April 2020 USGS 3DEP LiDAR (CA_SantaClaraCounty_2020, relative to west plaza ground):
//   * NW terrace & curved rotunda deck: 4.54 m (parapet ~5.7 m); North stair in OSM notch u=-73..-62.5, v=-16.6..-8.0
//   * Upper North stair: u=-39.5..-33.8, v=-29.2..-17.4 climbing 4.54 m -> 6.66 m
//   * South grand stair in OSM notch u=-73..-59.5, v=+16.8..+25.6 climbing 0 -> 6.66 m in one continuous flight
//   * Upper concourse, wide South terrace & SW Box Office roof deck: 6.66 m (parapets ~7.8 m)
//   * North & South ARENA ENTRANCE portal bridge beams: u=-73.3..-71.5, top ~4.68 m; beacon pylons ~8.5 m + lantern
//   * Central raised spine: u=-41.4..-34.2, v=-16.8..+16.3, roof 9.05 m (parapet 9.40 m)
//   * Medallion tower: u=-48.0..-41.4, v=-4.2..+2.4, top 10.1 m (coping 10.35 m)
//   * Sport Club shed roof: u=-48.0..-41.4, v=+2.4..+16.3, sloping 5.0 m -> 7.85 m
//   * West trapezoidal concourse canopy roof: u=-28.3..-15.0, flat roof 11.65 m
//   * Main arena flat roof: 18.95 m; bright terracotta South wing & dark terracotta North wing sloping 18.85 m -> 9.45 m
//   * Four corner rooftop mechanical towers: NW/SW u=-7.0..-0.6, NE/SE u=57.5..63.9, v=-23.9..-16.8 & +15.0..+22.4, top 24.0 m
//   * East backstage annex: stepped 12.5 m / 9.3 m / 6.6 m with NE & SE curved service drums
// Inferred:
// - The back wall under the overhang (v=+27.4) and the heights of its steps, from the pictures (0.5 m).
// - East X-truss mirrors the verified West X-truss; east loading doors & north lower service wall simplified.
// Walkability:
// - Both plaza stairs (North stair -> NW terrace/rotunda -> Upper North stair, and South grand stair) and the full
//   connected upper concourse landing + South terrace + SW Box Office deck are walkable with guardrails and solid drum walls.
import { addBlockText, pushOutAABB } from './garage_kit.js';
import { buildInside, voids, LOBBY, BAYS, OPEN_BAYS } from './event_center_inside.js';

// The map has a second outline inside this building. Nothing is drawn for it, and it blocks nobody: the walls are here and in
// event_center_inside.js.
export function arenaOutline({ THREE }) {
  const none = new THREE.Group();
  none.userData.open = true;
  none.userData.collide = [];
  return none;
}

export default function buildEventCenter({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const outer = building.rings[0];
  const [x0, z0, x1, z1] = building.box;
  const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2, y0 = building.base;

  // Derive local campus-grid frame directly from the footprint's longest edge (south Paseo edge, ~140.3 m).
  // Orient +U toward ENE (arena long axis) and +V toward SSE (toward Paseo de San Carlos / SRAC).
  let bestLen = 0, udx = 1, udz = 0;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L > bestLen) { bestLen = L; udx = dx / L; udz = dz / L; }
  }
  if (udx < 0) { udx = -udx; udz = -udz; }
  const rotY = -Math.atan2(udz, udx); // Three.js rotateY sends +X -> (udx, 0, udz), +Z -> (-udz, 0, udx)
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  const toUV = ([wx, wz]) => {
    const rx = wx - ox, rz = wz - oz;
    return [rx * cosR - rz * sinR, rx * sinR + rz * cosR];
  };
  const toWorld = (u, v) => [ox + u * cosR + v * sinR, oz - u * sinR + v * cosR];
  const fpUV = outer.map(toUV);

  // Seat both plaza stairs accurately on the actual terrain grade (relative to building.base y0).
  const sampleRel = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toWorld(u, v);
    const h = heightAt(wx, wz);
    return Number.isFinite(h) ? h - y0 : 0;
  };
  const yBaseN = sampleRel(-73.6, -12.2);
  const yBaseS = sampleRel(-73.6, 21.2);
  const yPlazaRef = (yBaseN + yBaseS) * 0.5;
  const yL = h => yPlazaRef + h; // LiDAR height above west plaza reference

  const yNDeck = yL(4.54); // NW terrace & curved rotunda deck
  const yUDeck = yL(6.66); // Main upper concourse, South terrace & Box Office roof deck
  const yFloorSink = Math.min(-0.8, yPlazaRef - 0.8);

  // Palette matched to real daylight photos (ground-arena-entrance.jpg, SJSU_Event_Center.jpg, event-center-roof.jpg)
  const C = {
    concrete: '#dcd0b8',       // warm sandy-beige precast concrete walls, pylons, beams & truss
    concreteLight: '#e9dfc9',  // sun-catching parapet copings, bevels & mullion frames
    concreteDark: '#b2a690',   // recessed soffits, reveals & shaded concrete trims
    trussBack: '#6c665c',      // deep shaded travertine concrete core behind giant X-truss (pops in daylight)
    terracotta: '#aa5d44',     // terracotta lower walls, curved rotunda drum & grand stairs
    brick: '#8a4a3c',          // pavers of the upper level before the arena doors
    terracottaDark: '#8c4833', // darker stair risers, plinths & shadowed brickwork
    plaster: '#ad4f2d',        // smooth red paint along Paseo de San Carlos
    stairTread: '#bc6d54',     // sunlit warm rose-terracotta grand stair treads
    tileRoof: '#d0764a',       // bright Spanish terracotta barrel-tile South wing & Sport Club roof
    tileRidge: '#b55e36',      // subtle terracotta tile rib seams
    tileNorth: '#764d3e',      // weathered dark terracotta-brown North wing roof
    deckPale: '#dbd8d0',       // light grey-cream concrete upper concourse & terrace paving
    deckDark: '#9e9c95',       // cool medium-grey flat roof membranes & central spine deck
    capDark: '#474a4d',        // dark metal parapet coping & roof vent caps
    signBlue: '#3b95d9',       // signature sky-blue ARENA ENTRANCE / SPORT CLUB signage lettering
    spartanBlue: '#0055a2',    // SJSU Spartan Blue marquee accent
    marquee: '#d9963a',        // orange field of the sign boards
    spartanGold: '#e5a823',    // Spartan Gold marquee accent
    medRed: '#9d4a35',         // geometric medallion terracotta border, ring & outer diamond
    medCream: '#ece4d4',       // geometric medallion cream disk & inner diamond
    medGreen: '#315444',       // geometric medallion deep teal-green center diamond
    glass: '#344c5d',          // tinted arena concourse, Sport Club & box-office glazing
    glassBlue: '#4b657a',      // recessed blue-grey upper arena concourse entry panels
    mullion: '#ebe6db',        // crisp white-cream Sport Club storefront mullions & tower frames
    metalDark: '#3b4249',      // charcoal louvers, marquee frame, doors & rail posts
    metalLight: '#a6adb4',     // brushed-steel stair handrails & lantern pyramid struts
    awning: '#8a8278',         // sloped box-office canopy awning
    awningStripe: '#777066',   // subtle ribbed awning stripes
    roofMembrane: '#b2b0a9',   // flat cool-grey arena & canopy roof membrane
    beacon: '#fff2cc',         // warm beacon lantern globe atop entrance pylons
  };

  const parts = [];
  const push = (g, col, glow = 0) => parts.push(paint(g, col, glow));

  // Axis-aligned box in local (u, v, y) using exact min/max bounds. The rooms inside (event_center_inside.js) are cut out of it: what
  // is left of a box stands around the hole, so the walls of a room are the inner faces of the building.
  const holes = voids(6.66).map(([a, b, c, d, y0, y1]) => [a, b, c, d, yL(y0), yL(y1)]);
  const span = (u0, u1, v0, v1, yb, yt, col, glow = 0) => {
    const du = u1 - u0, dv = v1 - v0, dy = yt - yb;
    if (du <= 0.001 || dv <= 0.001 || dy <= 0.001) return;
    const e = 0.001, h = holes.find(([a, b, c, d, y0, y1]) => u0 < b - e && u1 > a + e && v0 < d - e && v1 > c + e && yb < y1 - e && yt > y0 + e);
    if (h) {
      const [a, b, c, d, y0, y1] = h, um = Math.max(u0, a), uM = Math.min(u1, b), vm = Math.max(v0, c), vM = Math.min(v1, d);
      span(u0, um, v0, v1, yb, yt, col, glow); span(uM, u1, v0, v1, yb, yt, col, glow);
      span(um, uM, v0, vm, yb, yt, col, glow); span(um, uM, vM, v1, yb, yt, col, glow);
      span(um, uM, vm, vM, yb, y0, col, glow); span(um, uM, vm, vM, y1, yt, col, glow);
      return;
    }
    push(new THREE.BoxGeometry(du, dy, dv).translate((u0 + u1) / 2, (yb + yt) / 2, (v0 + v1) / 2), col, glow);
  };

  // Extrude a 2D polygon in (u, v) vertically from yb to yt.
  function prismUV(pts, yb, yt, col, glow = 0) {
    if (yt - yb <= 0.001 || pts.length < 3) return;
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yt - yb, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yb, 0);
    push(g, col, glow);
  }

  // Extrude a 2D profile in (v, y) along u from u0 to u1.
  function profileU(vyPts, u0, u1, col, glow = 0) {
    if (u1 - u0 <= 0.001) return;
    const s = new THREE.Shape();
    s.moveTo(-vyPts[0][0], vyPts[0][1]);
    for (let i = 1; i < vyPts.length; i++) s.lineTo(-vyPts[i][0], vyPts[i][1]);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: u1 - u0, bevelEnabled: false, curveSegments: 1 });
    g.rotateY(Math.PI / 2);
    g.translate(u0, 0, 0);
    push(g, col, glow);
  }

  // Extrude a 2D profile in (u, y) along v from v0 to v1.
  function profileV(uyPts, v0, v1, col, glow = 0) {
    if (v1 - v0 <= 0.001) return;
    const s = new THREE.Shape();
    s.moveTo(uyPts[0][0], uyPts[0][1]);
    for (let i = 1; i < uyPts.length; i++) s.lineTo(uyPts[i][0], uyPts[i][1]);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: v1 - v0, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, v0);
    push(g, col, glow);
  }

  // Diagonal structural bar in the (v, y) plane at u = uMid, depth du along U.
  function barVY(uMid, du, vA, yA, vB, yB, thick, col, glow = 0) {
    const dv = vB - vA, dy = yB - yA, L = Math.hypot(dv, dy);
    if (L < 0.05) return;
    const g = new THREE.BoxGeometry(du, L, thick);
    g.rotateX(Math.atan2(dv, dy));
    g.translate(uMid, (yA + yB) / 2, (vA + vB) / 2);
    push(g, col, glow);
  }

  // Diagonal bar in the (u, y) plane at v = vMid, width dv along V.
  function barUY(vMid, dv, uA, yA, uB, yB, thick, col, glow = 0) {
    const du = uB - uA, dy = yB - yA, L = Math.hypot(du, dy);
    if (L < 0.05) return;
    const g = new THREE.BoxGeometry(L, thick, dv);
    g.rotateZ(Math.atan2(dy, du));
    g.translate((uA + uB) / 2, (yA + yB) / 2, vMid);
    push(g, col, glow);
  }

  // Raised 3D block text on a West-facing (-U) vertical wall at u = uFace.
  // Looking toward +U, left-to-right runs in +V (from smaller v to larger v).
  function westText(text, uFace, vCenter, yCenter, letterH, maxW, col) {
    addBlockText(text, {
      sCenter: vCenter,
      yCenter,
      letterH,
      maxW,
      emitRect(s0, s1, yb, yt) {
        span(uFace - 0.06, uFace + 0.01, s0, s1, yb, yt, col);
      },
    });
  }

  // Monumental staircase climbing in +U from (uStart, yStart) to (uEnd, yEnd).
  function grandStairs(uStart, uEnd, v0, v1, yStart, yEnd, steps, railCount = 3, treadA = C.terracotta, treadB = C.stairTread) {
    const du = (uEnd - uStart) / steps;
    const dy = (yEnd - yStart) / steps;
    profileV([
      [uStart, yFloorSink],
      [uEnd, yFloorSink],
      [uEnd, yEnd - 0.08],
      [uStart, yStart],
    ], v0, v1, C.terracottaDark);
    for (let i = 0; i < steps; i++) {
      const su0 = uStart + i * du;
      const su1 = Math.min(su0 + du + 0.03, uEnd + 0.03);
      const sy1 = yStart + (i + 1) * dy;
      const sy0 = Math.max(yStart - 0.12, sy1 - dy - 0.22);
      span(su0, su1, v0, v1, sy0, sy1, i % 2 === 0 ? treadA : treadB);
    }
    for (let r = 0; r < railCount; r++) {
      const rv = v0 + ((r + 1) / (railCount + 1)) * (v1 - v0);
      barUY(rv, 0.06, uStart + 0.18, yStart + 0.98, uEnd - 0.18, yEnd + 0.98, 0.06, C.metalLight);
      for (const frac of [0.04, 0.35, 0.67, 0.96]) {
        const pu = uStart + frac * (uEnd - uStart);
        const py = yStart + frac * (yEnd - yStart);
        span(pu - 0.03, pu + 0.03, rv - 0.03, rv + 0.03, py - 0.05, py + 0.98, C.metalDark);
      }
    }
  }

  // Tall square concrete beacon pylon tower with horizontal reveal & open steel pyramid lantern cap
  // (matches ground-arena-entrance.jpg & SJSU_Event_Center.jpg).
  function beaconPylon(cu, cv, width, topY) {
    const hw = width / 2;
    const u0 = cu - hw, u1 = cu + hw, v0 = cv - hw, v1 = cv + hw;
    span(u0, u1, v0, v1, yFloorSink, yL(0.45), C.terracottaDark);
    span(u0, u1, v0, v1, yL(0.45), topY, C.concrete);
    // Crisp horizontal reveal lines matching photos
    for (const ry of [yL(4.65), yL(7.20)]) {
      span(u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, ry - 0.05, ry + 0.05, C.concreteDark);
    }
    span(u0 - 0.10, u1 + 0.10, v0 - 0.10, v1 + 0.10, topY, topY + 0.20, C.concreteLight);
    span(u0 + 0.10, u1 - 0.10, v0 + 0.10, v1 - 0.10, topY + 0.20, topY + 0.32, C.concreteDark);
    const apexY = topY + 1.15;
    const baseY = topY + 0.28;
    const corners = [
      [cu - hw * 0.78, cv - hw * 0.78],
      [cu + hw * 0.78, cv - hw * 0.78],
      [cu + hw * 0.78, cv + hw * 0.78],
      [cu - hw * 0.78, cv + hw * 0.78],
    ];
    for (const [cx, cz] of corners) {
      const dx = cu - cx, dy = apexY - baseY, dz = cv - cz, L = Math.hypot(dx, dy, dz);
      const strut = new THREE.BoxGeometry(0.08, L, 0.08);
      const q = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx / L, dy / L, dz / L),
      );
      strut.applyQuaternion(q);
      strut.translate((cx + cu) / 2, (baseY + apexY) / 2, (cz + cv) / 2);
      push(strut, C.metalLight);
    }
    span(cu - 0.24, cu + 0.24, cv - 0.24, cv + 0.24, apexY - 0.08, apexY + 0.04, C.metalDark);
    const orb = new THREE.OctahedronGeometry(0.20, 1);
    orb.translate(cu, apexY + 0.18, cv);
    push(orb, C.beacon, 1.0);
  }

  // =========================================================================
  // 0. SUBMERGED FOUNDATION PLINTH (exact OSM w25774723 footprint)
  // =========================================================================
  prismUV(fpUV, yFloorSink, yPlazaRef + 0.04, C.terracottaDark);

  // =========================================================================
  // 1. NORTHWEST FLAT TERRACE, CURVED ROTUNDA, NORTH STAIR & UPPER NORTH STAIR
  //    (NW deck at y = 4.54 m; North stair in OSM notch u=-73..-62.5, v=-16.6..-8.0;
  //     Upper North stair at u=-39.5..-33.8, v=-29.2..-17.4 climbing 4.54 m -> 6.66 m)
  // =========================================================================
  // NW flat elevated terrace (u in [-73.3, -39.5], v in [-30.2, -16.8], top at yNDeck = 4.54 m)
  span(-73.3, -39.5, -30.2, -16.8, yFloorSink, yL(2.65), C.terracotta);
  span(-73.3, -39.5, -30.2, -16.8, yL(2.65), yNDeck - 0.04, C.concrete);
  span(-73.0, -39.5, -29.6, -16.8, yNDeck - 0.04, yNDeck, C.deckPale);

  // NW Terrace perimeter parapets (to y = 5.68 m, matching LiDAR ~5.7 m & event-center-plaza.jpg)
  // West edge parapet (u = -73.3..-72.7, v = -30.2..-16.8)
  span(-73.3, -72.7, -30.2, -16.8, yNDeck, yL(5.62), C.concrete);
  span(-73.36, -72.64, -30.26, -16.74, yL(5.62), yL(5.78), C.concreteLight);
  // North edge parapet (v = -30.2..-29.5, u = -73.3..-39.5) with 3 small dark planter/vent boxes
  span(-73.3, -39.5, -30.2, -29.5, yNDeck, yL(5.55), C.concrete);
  span(-73.36, -39.5, -30.26, -29.44, yL(5.55), yL(5.72), C.capDark);
  for (const bu of [-64.5, -56.5, -48.5]) {
    span(bu - 0.85, bu + 0.85, -29.5, -28.3, yNDeck, yL(5.40), C.concrete);
    span(bu - 0.72, bu + 0.72, -29.38, -28.42, yL(5.38), yL(5.52), C.capDark);
  }
  // South parapet of NW terrace between North stair & West wall of NW terrace (v = -17.3..-16.7, u = -72.7..-63.2)
  span(-72.7, -63.2, -17.3, -16.7, yNDeck, yL(5.62), C.concrete);
  span(-72.75, -63.15, -17.36, -16.64, yL(5.62), yL(5.78), C.capDark);
  // South parapet between curved rotunda & central spine (v = -17.3..-16.7, u = -53.4..-41.4)
  span(-53.4, -41.4, -17.3, -16.7, yNDeck, yL(5.62), C.concrete);
  span(-53.45, -41.35, -17.36, -16.64, yL(5.62), yL(5.78), C.capDark);

  // Curved quarter-circle NW rotunda terrace (exact OSM arc fpUV[20..25], top at yNDeck = 4.54 m)
  const rotundaPts = [fpUV[25], fpUV[24], fpUV[23], fpUV[22], fpUV[21], fpUV[20]];
  prismUV(rotundaPts, yFloorSink, yL(2.65), C.terracotta);
  prismUV(rotundaPts, yL(2.65), yNDeck - 0.04, C.concrete);
  prismUV(rotundaPts, yNDeck - 0.04, yNDeck, C.deckPale);
  // Curved concrete parapet wall along the outer arc v20..v24 (leaving v25->v24 open to the North stair landing!)
  for (let i = 1; i < rotundaPts.length - 1; i++) {
    const a = rotundaPts[i], b = rotundaPts[i + 1];
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
    if (L < 0.2) continue;
    const ang = -Math.atan2(dv, du);
    const wall = new THREE.BoxGeometry(L + 0.14, 1.08, 0.65);
    wall.rotateY(ang);
    wall.translate((a[0] + b[0]) / 2, yNDeck + 0.54, (a[1] + b[1]) / 2);
    push(wall, C.concrete);
    const cap = new THREE.BoxGeometry(L + 0.20, 0.16, 0.76);
    cap.rotateY(ang);
    cap.translate((a[0] + b[0]) / 2, yNDeck + 1.14, (a[1] + b[1]) / 2);
    push(cap, C.concreteLight);
  }

  // NORTH GRAND STAIRCASE (exact OSM notch: u in [-73.0, -62.5], v in [-16.6, -8.0], yBaseN -> yNDeck)
  grandStairs(-73.0, -62.5, -16.6, -8.0, yBaseN, yNDeck, 18, 3);
  // North stair south cheek wall with diagonal ramp cutout (seen in event-center-plaza.jpg & Las_esculturas.jpg)
  profileV([
    [-72.4, yFloorSink],
    [-62.5, yFloorSink],
    [-62.5, yNDeck + 1.08],
    [-72.4, yL(1.15)],
  ], -8.0, -7.35, C.concrete);
  barUY(-7.68, 0.74, -72.4, yL(1.18), -62.5, yNDeck + 1.12, 0.16, C.concreteLight);
  // Subtle diagonal dark handrail visible inside south cheek cutout (Las_esculturas.jpg)
  barUY(-7.68, 0.08, -71.2, yL(1.95), -63.0, yNDeck + 0.75, 0.08, C.terracotta);

  // North "ARENA ENTRANCE" Portal Bridge Beam (u in [-73.3, -71.5], v in [-17.0, -7.2], y = 3.30..4.66 m)
  span(-73.3, -71.5, -17.0, -7.2, yL(3.30), yL(4.60), C.concrete);
  span(-73.36, -71.44, -17.06, -7.14, yL(4.60), yL(4.74), C.concreteLight);
  span(-73.26, -71.54, -16.6, -8.0, yL(3.22), yL(3.31), C.concreteDark);
  // Crisp sky-blue 3D "ARENA ENTRANCE" lettering on west face (matches ground-arena-entrance.jpg!)
  westText('ARENA ENTRANCE', -73.31, -12.3, yL(3.96), 0.70, 8.2, C.signBlue);

  // Tall North Beacon Pylon on south side of North staircase (matches ground-arena-entrance.jpg & LiDAR 8.5 m)
  beaconPylon(-72.4, -7.3, 2.05, yL(8.50));

  // UPPER NORTH STAIRCASE (u in [-39.5, -33.8], v in [-29.2, -17.4], climbing yNDeck 4.54 m -> yUDeck 6.66 m)
  grandStairs(-39.5, -33.8, -29.2, -17.4, yNDeck, yUDeck, 10, 3, C.deckPale, '#cecbc3');
  // Stepped north cheek & parapet along Upper North Stair (LiDAR ~7.7-7.8 m at v=-30, u=-40..-33)
  span(-40.2, -33.2, -30.2, -29.2, yFloorSink, yL(2.65), C.terracotta);
  span(-40.2, -33.2, -30.2, -29.2, yL(2.65), yL(7.72), C.concrete);
  span(-40.26, -33.14, -30.26, -29.14, yL(7.72), yL(7.88), C.capDark);

  // =========================================================================
  // 2. CENTRAL RAISED SPINE, MEDALLION TOWER & SPORT CLUB PAVILION
  //    (Spine: u=-41.4..-34.2, v=-16.8..+16.3, roof 9.05 m;
  //     Medallion Tower: u=-48.0..-41.4, v=-4.2..+2.4, top 10.1 m;
  //     Sport Club: u=-48.0..-41.4, v=+2.4..+16.3, tile roof 5.0 -> 7.85 m)
  // =========================================================================
  // Central Raised Spine (runs parallel to arena front; separates west plaza from upper concourse)
  span(-41.4, -34.2, -16.8, 16.3, yFloorSink, yL(2.65), C.terracotta);
  span(-41.4, -34.2, -16.8, 16.3, yL(2.65), yL(9.05), C.concrete);
  span(-41.4, -34.2, -16.8, 16.3, yL(9.05), yL(9.12), C.deckDark);
  // Crisp perimeter parapet around spine flat roof (matches event-center-plaza.jpg)
  span(-41.48, -34.12, -16.88, -16.35, yL(9.05), yL(9.42), C.concreteLight);
  span(-41.48, -34.12, 15.85, 16.38, yL(9.05), yL(9.42), C.concreteLight);
  span(-41.48, -40.95, -16.88, 16.38, yL(9.05), yL(9.42), C.concreteLight);
  span(-34.65, -34.12, -16.88, 16.38, yL(9.05), yL(9.42), C.concreteLight);
  // Dark circular porthole vent on south end wall of central spine (seen in event-center-plaza.jpg)
  {
    const vent = new THREE.CylinderGeometry(0.65, 0.65, 0.14, 12);
    vent.rotateX(Math.PI / 2);
    vent.translate(-37.8, yL(7.85), 16.34);
    push(vent, C.metalDark);
  }

  // Diagonal recessed ground-level entry wing between NW rotunda & Medallion Tower (OSM v17->v18->v19)
  const entryWingUV = [
    [-41.38, -16.83],
    [-41.39, -10.55],
    [-47.98, -4.00],
    [-41.38, -4.00],
  ];
  prismUV(entryWingUV, yFloorSink, yL(3.30), C.terracotta);
  prismUV(entryWingUV, yL(3.30), yL(5.20), C.concrete);
  prismUV(entryWingUV, yL(5.20), yL(5.38), C.concreteLight);
  // Horizontal concrete fascia reveal & ground-level entry doors along the recessed north-center forecourt
  span(-41.48, -41.34, -16.4, -10.8, yL(0.10), yL(2.85), C.glass, 0.9);
  for (const mv of [-15.2, -13.6, -12.0]) {
    span(-41.52, -41.38, mv - 0.06, mv + 0.06, yL(0.10), yL(2.85), C.mullion);
  }
  span(-41.54, -41.36, -16.6, -10.6, yL(2.85), yL(3.15), C.mullion);
  // Recessed glass doors along diagonal v18 -> v17 entry bay (seen behind skateboarder in SJSU_Event_Center.jpg)
  {
    const du = -47.98 - (-41.39), dv = -4.00 - (-10.55), L = Math.hypot(du, dv);
    const ang = -Math.atan2(dv, du);
    const door = new THREE.BoxGeometry(L * 0.72, 2.75, 0.14);
    door.rotateY(ang);
    door.translate((-41.39 - 47.98) / 2, yL(1.50), (-10.55 - 4.00) / 2);
    push(door, C.glass, 0.9);
  }
  // Horizontal concrete banding across central spine west face (visible in SJSU_Event_Center.jpg)
  for (const ry of [yL(5.25), yL(7.35)]) {
    span(-41.46, -41.36, -16.8, -4.0, ry - 0.06, ry + 0.06, C.concreteDark);
  }

  // Protruding Square Medallion Mechanical / Entry Tower (u in [-48.0, -41.4], v in [-4.2, +2.4], top 10.1 m)
  span(-48.0, -41.4, -4.2, 2.4, yFloorSink, yL(1.10), C.terracottaDark);
  span(-48.0, -41.4, -4.2, 2.4, yL(1.10), yL(10.05), C.concrete);
  span(-48.10, -41.32, -4.30, 2.50, yL(10.05), yL(10.32), C.concreteLight);
  span(-47.8, -41.6, -4.0, 2.2, yL(10.06), yL(10.16), C.deckDark);
  for (const ry of [yL(3.85), yL(6.95)]) {
    span(-48.04, -41.36, -4.24, 2.44, ry - 0.06, ry + 0.06, C.concreteDark);
  }
  // Recessed dark horizontal louver bank on South (+V) face of Medallion Tower (matches SJSU_Event_Center.jpg)
  span(-47.2, -42.2, 2.34, 2.45, yL(5.6), yL(9.3), C.metalDark);
  for (let ly = yL(5.95); ly <= yL(9.05); ly += 0.42) {
    span(-47.24, -42.16, 2.40, 2.50, ly - 0.05, ly + 0.05, C.concreteLight);
  }
  // Ground-level recessed glass entry doors below medallion tower
  span(-48.06, -47.99, -3.4, LOBBY.door[0], yL(0.10), yL(2.95), C.glass, 0.9); // the middle one stands open
  span(-48.06, -47.99, LOBBY.door[1], 1.6, yL(0.10), yL(2.95), C.glass, 0.9);
  span(-48.10, -47.94, -3.5, 1.7, yL(2.95), yL(3.16), C.mullion);
  for (const mv of [-1.75, -0.10]) {
    span(-48.10, -47.94, mv - 0.06, mv + 0.06, yL(0.10), yL(2.95), C.mullion);
  }

  // ICONIC CIRCULAR GEOMETRIC TILE MEDALLION on West face of Medallion Tower (u = -48.02, v = -0.9, y = 7.4 m)
  {
    const mu = -48.02, mv = -0.9, my = yL(7.40);
    const hs = 2.38;
    // Thin square terracotta outer border frame enclosing beige spandrel corners
    span(mu - 0.07, mu + 0.02, mv - hs, mv + hs, my + hs - 0.22, my + hs, C.medRed);
    span(mu - 0.07, mu + 0.02, mv - hs, mv + hs, my - hs, my - hs + 0.22, C.medRed);
    span(mu - 0.07, mu + 0.02, mv - hs, mv - hs + 0.22, my - hs, my + hs, C.medRed);
    span(mu - 0.07, mu + 0.02, mv + hs - 0.22, mv + hs, my - hs, my + hs, C.medRed);
    span(mu - 0.04, mu + 0.02, mv - hs + 0.20, mv + hs - 0.20, my - hs + 0.20, my + hs - 0.20, C.concreteLight);
    // Circular terracotta outer ring
    const ring = new THREE.CylinderGeometry(2.12, 2.12, 0.08, 16);
    ring.rotateZ(Math.PI / 2);
    ring.translate(mu - 0.09, my, mv);
    push(ring, C.medRed);
    // Circular cream inner disk
    const disk = new THREE.CylinderGeometry(1.66, 1.66, 0.08, 16);
    disk.rotateZ(Math.PI / 2);
    disk.translate(mu - 0.13, my, mv);
    push(disk, C.medCream);
    // Rotated 45° terracotta outer diamond
    const d1 = new THREE.BoxGeometry(0.08, 2.18, 2.18);
    d1.rotateX(Math.PI / 4);
    d1.translate(mu - 0.17, my, mv);
    push(d1, C.medRed);
    // Rotated 45° cream middle diamond
    const d2 = new THREE.BoxGeometry(0.08, 1.52, 1.52);
    d2.rotateX(Math.PI / 4);
    d2.translate(mu - 0.21, my, mv);
    push(d2, C.medCream);
    // Rotated 45° deep teal-green center diamond
    const d3 = new THREE.BoxGeometry(0.08, 0.84, 0.84);
    d3.rotateX(Math.PI / 4);
    d3.translate(mu - 0.25, my, mv);
    push(d3, C.medGreen);
  }

  // Lower 1-story "SPORT CLUB" Pavilion (u in [-48.0, -41.4], v in [+2.4, +16.3])
  span(-48.0, -41.4, 2.4, 16.3, yFloorSink, yL(3.95), C.terracotta);
  span(-48.10, -41.4, 2.38, 16.35, yL(3.95), yL(5.05), C.concrete);
  // Crisp sky-blue 3D "SPORT CLUB" lettering on fascia (matches ground-arena-entrance.jpg & SJSU_Event_Center.jpg!)
  westText('SPORT CLUB', -48.11, 8.6, yL(4.52), 0.56, 8.0, C.signBlue);
  // White-mullioned storefront glazing bays along Sport Club west facade
  for (let i = 0; i < 4; i++) {
    const bv0 = 3.1 + i * 3.18, bv1 = bv0 + 2.60;
    span(-48.06, -47.92, bv0, bv1, yL(0.65), yL(3.55), C.glass, 0.9);
    span(-48.10, -47.96, bv0 - 0.06, bv1 + 0.06, yL(3.46), yL(3.60), C.mullion);
    span(-48.10, -47.96, bv0 - 0.06, bv1 + 0.06, yL(0.56), yL(0.70), C.mullion);
    span(-48.10, -47.96, bv0, bv1, yL(2.28), yL(2.38), C.mullion);
    for (let k = 0; k <= 3; k++) {
      const mv = bv0 + (k / 3) * (bv1 - bv0);
      span(-48.10, -47.96, mv - 0.045, mv + 0.045, yL(0.65), yL(3.55), C.mullion);
    }
  }
  // Sloped Spanish terracotta clay-tile shed roof over Sport Club wing (rising cleanly into Central Spine)
  profileV([
    [-48.35, yL(4.98)],
    [-41.35, yL(4.98)],
    [-41.35, yL(7.85)],
    [-48.35, yL(5.20)],
  ], 2.38, 16.38, C.tileRoof);
  for (let rv = 3.1; rv <= 15.8; rv += 1.65) {
    barUY(rv, 0.18, -48.32, yL(5.24), -41.40, yL(7.88), 0.12, C.tileRidge);
  }

  // Cylindrical concrete bollard planters in front of the curved rotunda & north-center forecourt
  // (matches SJSU_Event_Center.jpg & ground-arena-entrance.jpg)
  for (const [bu, bv] of [[-54.5, -6.2], [-51.0, -3.5], [-49.8, 3.8], [-49.8, 8.4]]) {
    const by = sampleRel(bu, bv);
    const bol = new THREE.CylinderGeometry(0.76, 0.78, 1.05, 10);
    bol.translate(bu, by + 0.48, bv);
    push(bol, C.concrete);
    const rim = new THREE.CylinderGeometry(0.80, 0.80, 0.10, 10);
    rim.translate(bu, by + 1.02, bv);
    push(rim, C.concreteLight);
  }

  // =========================================================================
  // 3. SOUTH GRAND STAIRCASE, BEACON PYLON, SW BOX OFFICE & WIDE SOUTH TERRACE
  //    (South stair in OSM notch u=-73.0..-59.5, v=+16.8..+25.6, yBaseS -> yUDeck 6.66 m;
  //     Wide South Terrace & Box Office roof deck at yUDeck 6.66 m)
  // =========================================================================
  // Monumental single-flight South grand staircase (matches SJSU_Event_Center.jpg & LiDAR u=-73..-59.5)
  grandStairs(-73.0, -59.5, 16.8, 25.6, yBaseS, yUDeck, 24, 3);

  // South "ARENA ENTRANCE" Portal Bridge Beam (u in [-73.3, -71.5], v in [+16.2, +26.1], y = 3.30..4.68 m)
  span(-73.3, -71.5, 16.2, 26.1, yL(3.30), yL(4.62), C.concrete);
  span(-73.36, -71.44, 16.14, 26.16, yL(4.62), yL(4.76), C.concreteLight);
  span(-73.26, -71.54, 16.8, 25.6, yL(3.22), yL(3.31), C.concreteDark);
  // Crisp sky-blue 3D "ARENA ENTRANCE" lettering on west face (matches SJSU_Event_Center.jpg!)
  westText('ARENA ENTRANCE', -73.31, 21.2, yL(3.97), 0.70, 8.2, C.signBlue);

  // Tall South Beacon Pylon on north side of South staircase (matches SJSU_Event_Center.jpg)
  beaconPylon(-72.4, 16.4, 2.05, yL(8.50));

  // Pierced open concrete frame beam running from South Beacon Pylon to South Terrace along v = +16.2..+16.8
  // (clearly visible in SJSU_Event_Center.jpg & event-center-plaza.jpg!)
  profileV([
    [-71.5, yFloorSink],
    [-59.5, yFloorSink],
    [-59.5, yUDeck + 0.15],
    [-71.5, yL(1.20)],
  ], 16.2, 16.8, C.concrete);
  // Top horizontal frame lintel at yL(7.80) + 3 vertical piers framing 2 open rectangular portals
  span(-71.5, -59.5, 16.16, 16.84, yL(7.25), yL(7.82), C.concrete);
  span(-71.55, -59.45, 16.12, 16.88, yL(7.82), yL(7.96), C.concreteLight);
  for (const pu of [-68.0, -64.0, -60.2]) {
    span(pu - 0.45, pu + 0.45, 16.2, 16.8, yL(2.8), yL(7.25), C.concrete);
  }

  const RED = 2.8; // top of the red paint along the Paseo
  // SW Box Office Pavilion (u in [-73.3, -59.5], v in [+25.6, +33.3]) with walkable upper deck roof at yUDeck!
  span(-73.3, -59.5, 25.6, 33.3, yFloorSink, yL(RED), C.plaster);
  span(-73.3, -59.5, 25.6, 33.3, yL(RED), yUDeck - 0.04, C.concrete);
  span(-72.8, -59.5, 26.1, 32.6, yUDeck - 0.04, yUDeck, C.deckPale);
  // Parapet along west & north (stair) edges of Box Office upper deck (pierced openings on stair side per SJSU_Event_Center.jpg)
  span(-73.3, -72.7, 25.6, 33.3, yUDeck, yL(7.78), C.concrete);
  span(-73.36, -72.64, 25.54, 33.36, yL(7.78), yL(7.94), C.capDark);
  span(-72.8, -59.5, 25.6, 26.2, yUDeck, yL(7.05), C.concrete);
  span(-72.8, -59.5, 25.6, 26.2, yL(7.55), yL(7.82), C.concrete);
  span(-72.8, -59.5, 25.56, 26.24, yL(7.82), yL(7.94), C.concreteLight);
  for (const pu of [-70.0, -66.0, -62.0]) {
    span(pu - 0.50, pu + 0.50, 25.6, 26.2, yL(7.05), yL(7.55), C.concrete);
  }
  // Recessed glowing box-office ticket windows on West (-U) face + counter sill + white-striped canopy awning
  span(-73.36, -73.22, 26.9, 32.1, yL(1.35), yL(3.35), C.glass, 0.95);
  span(-73.54, -73.26, 26.8, 32.2, yL(1.18), yL(1.36), C.metalDark);
  for (let tv = 26.9; tv <= 32.11; tv += 1.3) {
    span(-73.38, -73.24, tv - 0.06, tv + 0.06, yL(1.35), yL(3.35), C.metalDark);
  }
  profileV([
    [-75.1, yL(3.45)],
    [-73.28, yL(3.45)],
    [-73.28, yL(4.30)],
    [-75.1, yL(3.65)],
  ], 26.4, 32.6, C.awning);
  for (let av = 26.9; av <= 32.1; av += 0.85) {
    barUY(av, 0.12, -75.05, yL(3.68), -73.30, yL(4.31), 0.06, C.awningStripe);
  }
  // Sign boards that meet at the corner: a blue field over a wide orange one, plain
  span(-73.62, -73.24, 29.4, 33.62, yL(4.2), yL(7.0), C.spartanBlue);
  span(-73.3, -68.9, 33.24, 33.62, yL(4.2), yL(7.0), C.spartanBlue);
  span(-73.66, -73.6, 29.6, 33.42, yL(4.35), yL(5.85), C.marquee, 0.5);
  span(-73.42, -69.1, 33.6, 33.66, yL(4.35), yL(5.85), C.marquee, 0.5);
  for (const y of [6.2, 6.6]) { // two pale lines in place of the words
    span(-73.66, -73.6, 30.2, y > 6.5 ? 32.8 : 32, yL(y), yL(y + 0.2), C.mullion);
    span(-72.8, y > 6.5 ? -69.8 : -70.6, 33.6, 33.66, yL(y), yL(y + 0.2), C.mullion);
  }

  // WIDE SOUTH TERRACE + MAIN UPPER CONCOURSE PROMENADE (all at yUDeck = 6.66 m!)
  // Wide South Terrace solid base (u in [-59.5, -15.0], v in [+16.2, +33.3])
  span(-59.5, -15.0, 16.2, 33.3, yFloorSink, yL(RED), C.plaster);
  span(-59.5, -15.0, 16.2, 33.3, yL(RED), yUDeck - 0.04, C.concrete);
  span(-59.5, -15.2, 16.3, 32.6, yUDeck - 0.04, yUDeck, C.deckPale);

  // Continuous Upper Concourse Corridor behind Central Spine & in front of Arena (u in [-34.2, -27.5], v in [-30.2, +16.4])
  span(-34.2, -27.5, -30.2, 16.4, yFloorSink, yL(2.65), C.terracotta);
  span(-34.2, -27.5, -30.2, 16.4, yL(2.65), yUDeck - 0.04, C.concrete);
  span(-34.2, -27.8, -29.5, 16.4, yUDeck - 0.04, yUDeck, C.brick); // red pavers before the doors
  // North concourse outer parapet along v = -30.2..-29.5 (u = -33.2..-15.0)
  span(-33.2, -15.0, -30.2, -29.5, yUDeck, yL(7.72), C.concrete);
  span(-33.2, -15.0, -30.26, -29.44, yL(7.72), yL(7.88), C.concreteLight);
  // Triangular North concourse apron outside NW chamfer (u=-28.3..-15.1, v=-30.2..-17.2)
  const northApronUV = [[-28.3, -30.2], [-15.1, -30.2], [-28.3, -17.2]];
  prismUV(northApronUV, yFloorSink, yL(2.65), C.terracotta);
  prismUV(northApronUV, yL(2.65), yUDeck - 0.04, C.concrete);
  prismUV(northApronUV, yUDeck - 0.04, yUDeck, C.deckPale);

  // South Paseo parapet: a pier with a dark cap every 6.8 m, and a steel railing in the opening between two piers
  span(-73.3, -15.0, 32.55, 33.3, yUDeck, yL(6.92), C.concrete);
  span(-73.3, -64.8, 32.55, 33.3, yL(6.92), yL(7.8), C.concrete);
  for (let pu = -66.5; pu <= -18.0; pu += 6.8) {
    if (pu > -66) span(pu - 1.3, pu + 1.3, 32.55, 33.3, yL(6.92), yL(7.8), C.concrete);
    span(pu - 0.65, pu + 0.65, 32.25, 33.32, yUDeck, yL(7.92), C.concrete);
    span(pu - 0.56, pu + 0.56, 32.32, 33.24, yL(7.92), yL(8.04), C.capDark);
    const end = Math.min(pu + 5.5, -15.0);
    for (const y of [6.98, 7.68]) span(pu + 1.3, end, 32.98, 33.04, yL(y), yL(y + 0.06), C.metalLight);
    for (let q = pu + 1.55; q < end; q += 0.3) span(q - 0.02, q + 0.02, 33.0, 33.03, yL(6.92), yL(7.7), C.metalLight);
    // a dark lamp under each pier, and a joint in the wall
    if (pu > -66) {
      span(pu - 0.14, pu + 0.14, 33.42, 33.72, yL(5.5), yL(6.5), C.metalDark);
      span(pu - 0.07, pu + 0.07, 33.28, 33.44, yL(5.9), yL(6.1), C.metalDark);
    }
    span(pu + 3.37, pu + 3.43, 33.28, 33.31, yFloorSink, yL(6.92), C.concreteDark);
  }
  // North edge parapet of South Terrace facing Sport Club (u in [-59.5, -41.4], v in [+16.2, +16.8])
  span(-59.5, -41.4, 16.2, 16.8, yUDeck, yL(7.68), C.concrete);
  span(-59.5, -41.4, 16.16, 16.84, yL(7.68), yL(7.82), C.concreteLight);
  for (const pu of [-53.0, -47.0]) {
    span(pu - 0.55, pu + 0.55, 16.12, 16.86, yUDeck, yL(7.90), C.concrete);
    span(pu - 0.46, pu + 0.46, 16.18, 16.80, yL(7.90), yL(8.02), C.capDark);
  }

  // Row of 6 concrete seating cubes down the middle of the wide South Terrace (seen in event-center-plaza.jpg!)
  const southCubesU = [-52.0, -45.0, -38.0, -31.0, -24.0, -17.5];
  for (const cu of southCubesU) {
    span(cu - 0.72, cu + 0.72, 25.4, 26.85, yUDeck, yUDeck + 0.58, C.concreteDark);
    span(cu - 0.76, cu + 0.76, 25.36, 26.89, yUDeck + 0.58, yUDeck + 0.68, C.concreteLight);
  }

  // SE dark concrete stair/utility notch where South Terrace meets South Terracotta Wing (event-center-plaza.jpg)
  span(-15.8, -11.5, 28.0, 32.6, yUDeck - 0.02, yUDeck + 0.16, C.capDark);
  span(-15.5, -10.5, 27.4, 33.3, yFloorSink, yL(RED), C.plaster);
  span(-15.5, -10.5, 32.5, 33.3, yL(RED), yL(7.80), C.concrete);
  span(-15.5, -10.5, 27.4, 32.5, yL(RED), yUDeck - 0.04, C.concrete);

  // =========================================================================
  // 4. WEST TRAPEZOIDAL CONCOURSE CANOPY ROOF & ARENA ENTRY BAYS (u = -28.3..-15.0)
  //    (Clean cool-grey flat roof at y = 11.65 m; recessed blue-grey arena entry portals
  //     framed by angled concrete buttress piers — matches event-center-plaza.jpg & event-center-roof.jpg!)
  // =========================================================================
  // Chamfered lower arena podium core tucked slightly inside canopy overhang (u = -26.8..-15.0)
  const arenaCoreWestUV = [
    [-26.8, -16.8],
    [-15.1, -28.5],
    [-15.0, 24.4],
    [-26.8, 13.8],
  ];
  // Its lower part is solid, with the two passages to the arena floor in it. On the upper level it is a foyer.
  span(-26.8, -15.0, -16.8, 13.8, yFloorSink, yL(2.65), C.terracotta);
  span(-26.8, -15.0, -16.8, 13.8, yL(2.65), yUDeck - 0.36, C.concrete);
  for (const [a, b, t] of [[0, 1, -16.8], [2, 3, 13.8]]) {
    const p = arenaCoreWestUV[a], q = arenaCoreWestUV[b], ring = [p, q, a ? [-26.8, t] : [-15.1, t]];
    if (a) ring.splice(0, 3, [-15.0, t], q, p); // counter-clockwise like the other corner
    prismUV(ring, yFloorSink, yL(2.65), C.terracotta);
    prismUV(ring, yL(2.65), yUDeck - 0.36, C.concrete);
    const [m, n] = a ? [q, p] : [p, q], L = Math.hypot(n[0] - m[0], n[1] - m[1]), wall = new THREE.BoxGeometry(L, yL(11.35) - yUDeck, 0.3);
    wall.rotateY(-Math.atan2(n[1] - m[1], n[0] - m[0])).translate((m[0] + n[0]) / 2, (yUDeck + yL(11.35)) / 2, (m[1] + n[1]) / 2);
    push(wall, C.concrete);
  }
  span(-27.9, -26.6, -16.8, 13.8, yUDeck - 0.36, yUDeck, C.deckPale);

  // West front: a white double door with dark panes in each bay, three slanted blades over it, and concrete up to the canopy
  span(-26.92, -26.6, -16.8, 13.8, yL(10.6), yL(11.35), C.concrete);
  for (let k = 0; k <= BAYS.length; k++) span(-26.92, -26.6, k ? BAYS[k - 1] + 1.3 : -16.8, k < BAYS.length ? BAYS[k] - 1.3 : 13.8, yUDeck, yL(10.6), C.concrete);
  BAYS.forEach((v, k) => {
    const top = yUDeck + 2.45, open = OPEN_BAYS.includes(k);
    span(-26.92, -26.6, v - 1.3, v + 1.3, yL(10.2), yL(10.6), C.concrete);
    for (let i = 0; i < 3; i++) profileV([[-27.45, top + 0.3 + i * 0.55], [-26.65, top + 0.52 + i * 0.55], [-26.65, top + 0.6 + i * 0.55], [-27.45, top + 0.4 + i * 0.55]], v - 1.3, v + 1.3, C.concreteLight);
    span(-26.8, -26.7, v - 1.3, v + 1.3, top + 0.06, yL(10.2), open ? C.concreteDark : C.metalDark);
    span(-26.94, -26.6, v - 1.3, v + 1.3, top - 0.04, top + 0.06, C.mullion);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // each leaf: a frame and three panes
      const leaf = (a, b, y0, y1, col, out, glow) => (open ? span(-27.95 + 1.15 * (1 - b), -27.95 + 1.15 * (1 - a), v + s * 1.24 - 0.03 - out, v + s * 1.24 + 0.03 + out, y0, y1, col, glow) : span(-26.84 - out, -26.76 + out, v + Math.min(s * a, s * b) * 1.25, v + Math.max(s * a, s * b) * 1.25, y0, y1, col, glow));
      if (i === 3) leaf(0.02, 0.98, yUDeck + 0.03, top - 0.05, C.mullion, 0, 0); else leaf(0.16, 0.86, yUDeck + 0.18 + i * 0.75, yUDeck + 0.8 + i * 0.75, C.metalDark, 0.012, 0.6);
    }
  });
  // Rhythmic angled concrete buttress piers supporting the overhanging trapezoidal canopy edge
  for (let pv = -16.2; pv <= 13.4; pv += 3.7) {
    profileV([
      [-28.25, yL(11.35)],
      [-26.75, yL(11.35)],
      [-26.75, yUDeck],
      [-27.55, yUDeck],
    ], pv - 0.34, pv + 0.34, C.concreteLight);
  }
  // Angled piers & recessed blue-grey glass along the SW 45° chamfer facing South Terrace (event-center-plaza.jpg!)
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4;
    const pu = -28.0 + t * (-15.8 - (-28.0));
    const pv = 14.0 + t * (25.6 - 14.0);
    const pier = new THREE.BoxGeometry(0.62, yL(11.35) - yUDeck, 1.35);
    pier.rotateY(-Math.PI / 4);
    pier.translate(pu + 0.45, (yUDeck + yL(11.35)) / 2, pv - 0.45);
    push(pier, C.concreteLight);
    if (i < 3) {
      const pu2 = -28.0 + ((i + 1.0) / 4) * (-15.8 - (-28.0));
      const pv2 = 14.0 + ((i + 1.0) / 4) * (25.6 - 14.0);
      const gl = new THREE.BoxGeometry(3.2, yL(10.75) - yUDeck, 0.16);
      gl.rotateY(-Math.PI / 4);
      gl.translate(pu2 + 0.95, (yUDeck + yL(10.75)) / 2, pv2 - 0.95);
      push(gl, C.glassBlue, 0.8);
    }
  }

  // Smooth cool-grey trapezoidal West Concourse Canopy Roof (y = 11.35..11.82 m, matching LiDAR 11.65 m)
  const canopyRoofUV = [
    [-28.45, -17.35],
    [-15.05, -30.45],
    [-14.60, -30.45],
    [-14.60, 26.25],
    [-15.65, 26.25],
    [-28.45, 14.35],
  ];
  prismUV(canopyRoofUV, yL(11.20), yL(11.65), C.concrete);
  prismUV(canopyRoofUV, yL(11.65), yL(11.82), C.concreteLight);
  const canopyDeckUV = [
    [-27.85, -17.05],
    [-15.15, -29.65],
    [-15.15, 25.45],
    [-27.85, 14.05],
  ];
  prismUV(canopyDeckUV, yL(11.68), yL(11.84), C.roofMembrane);

  // =========================================================================
  // 5. MAIN ARENA BODY, SLOPED TERRACOTTA SOUTH & NORTH WINGS, AND EAST ANNEX
  //    (South wing slopes continuously 18.85 m -> 9.45 m; North wing 18.85 m -> 9.50 m,
  //     matching event-center-roof.jpg & USGS LiDAR to within 0.2 m!)
  // =========================================================================
  // Main arena solid rectangular core beneath flat roof (recessed behind West & East X-truss backing)
  span(-14.75, 63.85, -23.5, 21.8, yFloorSink, yL(18.85), C.concrete);

  const EDGE = 31.8, BACK = 27.4; // outer face of the overhang, and the wall under it
  // --- Bright Terracotta Sloped SOUTH Wing (Paseo de San Carlos, u in [-10.5, +67.1], v in [+21.8, +31.8]) ---
  // The seats inside reach out over the ground: a tall concrete edge, and four steps under it down to the wall behind.
  span(-10.5, 67.1, 21.8, BACK, yFloorSink, yL(2.9), C.concrete);
  span(-10.5, 67.1, 21.8, BACK, yL(2.9), yL(9.45), C.concrete);
  [[BACK, 28.5, 3.1], [28.5, 29.6, 3.55], [29.6, 30.7, 4], [30.7, EDGE, 4.4]].forEach(([a, b, y], i) => {
    span(-10.5, 67.1, a, b, yL(y), yL(9.4), C.concrete);
    span(-10.45, 67.05, b - 0.02, b + 0.01, yL(y), yL(y + 0.12), i < 3 ? C.concreteDark : C.concreteLight);
  });
  for (let su = -6.0; su <= 66; su += 8.5) { // columns, and red panels between them
    span(su - 0.45, su + 0.45, BACK, 29.4, yFloorSink, yL(3.6), C.concrete);
    if (su < 62) span(su + 0.75, su + 7.75, BACK, BACK + 0.06, yL(0.35), yL(2.75), C.plaster);
    span(su - 0.03, su + 0.03, EDGE, EDGE + 0.02, yL(4.4), yL(10.3), C.concreteDark);
  }
  for (const [a, b] of [[-10.5, -10], [66.6, 67.1]]) profileU([ // the gables under the sloped roof; between them it is open
    [21.8, yL(9.40)],
    [EDGE, yL(9.40)],
    [EDGE, yL(10.60)],
    [21.8, yL(18.75)],
  ], a, b, C.concrete);
  span(-10, 66.6, 31.4, EDGE, yL(9.4), yL(10.6), C.concrete);
  // Bright Spanish terracotta sloped roof from the arena roof (18.85 m) to its edge (10.7 m)
  profileU([
    [21.65, yL(18.88)],
    [32.0, yL(10.70)],
    [32.0, yL(10.40)],
    [21.65, yL(18.58)],
  ], -10.54, 67.2, C.tileRoof);
  // Angled SW sloped roof transition connecting west X-truss (u = -15.0, v = 21.8..28.0) cleanly to South wing (-10.5, 33.3)
  profileU([
    [21.65, yL(18.88)],
    [28.25, yL(13.65)],
    [28.25, yL(13.35)],
    [21.65, yL(18.58)],
  ], -15.0, -10.5, C.tileRoof);
  profileU([
    [21.8, yL(11.55)],
    [28.2, yL(11.55)],
    [28.2, yL(13.55)],
    [21.8, yL(18.80)],
  ], -15.05, -10.45, C.concrete);
  // Subtle terracotta standing seam ribs every 8 m along South roof
  for (let ru = -8.0; ru <= 64.0; ru += 8.0) {
    barVY(ru, 0.22, 21.8, yL(18.82), 31.95, yL(10.72), 0.14, C.tileRidge);
  }
  span(-10.6, 67.2, EDGE, EDGE + 0.12, yL(10.05), yL(10.42), C.concreteLight);
  addBlockText('EVENT CENTER', { sCenter: -29.75, yCenter: yL(7.6), letterH: 0.42, maxW: 3.6, emitRect: (a, b, y0b, y1b) => span(67.08, 67.16, -b, -a, y0b, y1b, C.metalDark) });

  // --- Dark Weathered-Terracotta Sloped NORTH Wing (u in [-11.0, +67.1], v in [-36.6, -23.5]) ---
  span(-11.0, 67.1, -36.6, -23.5, yFloorSink, yL(2.40), C.terracottaDark);
  span(-11.0, 67.1, -36.6, -23.5, yL(2.40), yL(9.50), C.concrete);
  for (const [a, b] of [[-11, -10.5], [66.6, 67.1]]) profileU([
    [-36.6, yL(9.45)],
    [-23.5, yL(9.45)],
    [-23.5, yL(18.80)],
  ], a, b, C.concrete);
  // Dark weathered terracotta sloped North roof sweeping from arena roof (18.85 m) down to eave (9.50 m)!
  profileU([
    [-36.85, yL(9.52)],
    [-23.35, yL(18.88)],
    [-23.35, yL(18.58)],
    [-36.85, yL(9.22)],
  ], -11.0, 67.2, C.tileNorth);
  for (let ru = -8.0; ru <= 64.0; ru += 8.0) {
    barVY(ru, 0.22, -36.75, yL(9.54), -23.5, yL(18.82), 0.14, C.terracottaDark);
  }
  span(-11.05, 67.25, -36.92, -36.58, yL(9.00), yL(9.52), C.concreteLight);
  // North sloped roof bevel cap connecting to west X-truss chamfer (u = -15.0..-11.0)
  profileU([
    [-29.6, yL(11.65)],
    [-23.35, yL(18.88)],
    [-23.35, yL(18.58)],
    [-29.6, yL(11.35)],
  ], -15.0, -11.0, C.tileNorth);

  // --- East Backstage Annex & Twin Semi-Circular Stair/Service Drums (matches event-center-roof.jpg & LiDAR!) ---
  const eastAnnexUV = [
    fpUV[3], fpUV[4], fpUV[5], fpUV[6], fpUV[7], fpUV[8], fpUV[9], fpUV[10],
    [67.1, BACK], [64.5, BACK], [64.5, -36.6],
  ];
  prismUV(eastAnnexUV, yFloorSink, yL(2.40), C.terracottaDark);
  // Mid-height east backstage deck (u = 64.5..71.2, v = -23.5..+22.0, LiDAR = 12.5 m)
  span(64.5, 71.2, -23.5, 22.0, yFloorSink, yL(12.50), C.concrete);
  span(64.7, 71.0, -23.2, 21.7, yL(12.50), yL(12.64), C.roofMembrane);
  span(70.7, 71.3, -23.5, 22.0, yL(12.50), yL(12.95), C.concreteLight);
  // Lower outer east service bay (u = 71.0..77.9, v = -7.8..+22.5, LiDAR = 6.6 - 9.3 m)
  span(71.0, 74.2, -7.8, 22.5, yFloorSink, yL(9.30), C.concrete);
  span(71.2, 74.0, -7.5, 22.2, yL(9.30), yL(9.44), C.roofMembrane);
  span(74.0, 77.9, -7.8, 22.5, yFloorSink, yL(6.65), C.concrete);
  span(74.2, 77.7, -7.5, 22.2, yL(6.65), yL(6.78), C.roofMembrane);
  // East loading dock bay doors
  span(77.78, 77.98, -4.0, 14.0, yL(0.10), yL(4.40), C.metalDark);
  for (let lv = -3.0; lv <= 13.0; lv += 4.0) {
    span(77.82, 78.02, lv - 0.12, lv + 0.12, yL(0.10), yL(4.40), C.concreteDark);
  }
  // Twin curved semi-circular stair/service drums at NE & SE corners (clearly visible in event-center-roof.jpg!)
  for (const [du, dv, dh] of [[70.8, -24.0, yL(9.2)], [71.8, 23.2, yL(7.2)]]) {
    const drum = new THREE.CylinderGeometry(4.4, 4.4, dh - yFloorSink, 14);
    drum.translate(du, (yFloorSink + dh) / 2, dv);
    push(drum, C.concrete);
    const rim = new THREE.CylinderGeometry(4.52, 4.52, 0.24, 14);
    rim.translate(du, dh + 0.10, dv);
    push(rim, C.concreteLight);
    const cap = new THREE.CylinderGeometry(4.15, 4.15, 0.10, 14);
    cap.translate(du, dh + 0.04, dv);
    push(cap, C.roofMembrane);
  }

  // =========================================================================
  // 6. ICONIC EXPOSED PRECAST CONCRETE X-TRUSS (West & East faces, y = 11.55..19.05 m)
  //    Aligned flush with the sloped North & South terracotta roof shoulders!
  // =========================================================================
  const uTrussW = -15.35;
  const uTrussE = 64.45;
  const vN = -29.6, vNT = -22.2; // North base & top chamfer aligned with North roof slope
  const vS = 28.0, vST = 20.6;   // South base & top chamfer aligned with South roof slope
  const yBot = yL(11.55), yTop = yL(19.00);

  // Recessed shadowed concrete core sitting cleanly behind BOTH X-trusses (in front of arena concrete core)
  for (const [uFace, dir] of [[uTrussW + 0.44, -1], [uTrussE - 0.44, 1]]) {
    profileU([
      [vN + 0.5, yBot],
      [vS - 0.5, yBot],
      [vST, yTop],
      [vNT, yTop],
    ], uFace - (dir < 0 ? 0.22 : 0), uFace + (dir > 0 ? 0.22 : 0), C.trussBack);
    // Subtle recessed clerestory glow strip behind X-truss (warmly backlights truss at Night)
    profileU([
      [vN + 2.6, yBot + 1.1],
      [vS - 2.6, yBot + 1.1],
      [vST - 0.8, yBot + 4.2],
      [vNT + 0.8, yBot + 4.2],
    ], uFace - (dir < 0 ? 0.26 : -0.02), uFace + (dir > 0 ? 0.26 : -0.02), C.trussBack, 0.45);
  }

  function buildConcreteXTruss(uMid) {
    const du = 0.96;
    // Bottom & top horizontal concrete chords
    span(uMid - du / 2, uMid + du / 2, vN, vS, yBot, yBot + 0.95, C.concrete);
    span(uMid - du / 2 - 0.04, uMid + du / 2 + 0.04, vN - 0.05, vS + 0.05, yBot + 0.90, yBot + 1.06, C.concreteLight);
    span(uMid - du / 2, uMid + du / 2, vNT - 0.25, vST + 0.25, yTop - 0.95, yTop + 0.14, C.concrete);
    span(uMid - du / 2 - 0.04, uMid + du / 2 + 0.04, vNT - 0.30, vST + 0.30, yTop + 0.10, yTop + 0.28, C.concreteLight);
    // 45° chamfered end chords matching North & South terracotta roof pitch
    barVY(uMid, du + 0.06, vN + 0.2, yBot + 0.3, vNT, yTop - 0.12, 1.05, C.concrete);
    barVY(uMid, du + 0.06, vS - 0.2, yBot + 0.3, vST, yTop - 0.12, 1.05, C.concrete);
    // End-triangle internal vertical & diagonal bracing struts
    const vMidN = (vN + vNT) / 2, yMid = (yBot + yTop) / 2;
    span(uMid - du * 0.44, uMid + du * 0.44, vMidN - 0.26, vMidN + 0.26, yBot + 0.85, yMid + 0.2, C.concrete);
    barVY(uMid, du * 0.84, vMidN, yBot + 0.9, vNT, yTop - 0.8, 0.52, C.concrete);
    const vMidS = (vS + vST) / 2;
    span(uMid - du * 0.44, uMid + du * 0.44, vMidS - 0.26, vMidS + 0.26, yBot + 0.85, yMid + 0.2, C.concrete);
    barVY(uMid, du * 0.84, vMidS, yBot + 0.9, vST, yTop - 0.8, 0.52, C.concrete);
    // 8 bold X-truss bays across the flat top span (matches SJSU_Event_Center.jpg & ground-arena-entrance.jpg!)
    const bays = 8;
    const bayW = (vST - vNT) / bays;
    for (let i = 0; i <= bays; i++) {
      const bv = vNT + i * bayW;
      span(uMid - du * 0.44, uMid + du * 0.44, bv - 0.26, bv + 0.26, yBot + 0.88, yTop - 0.85, C.concrete);
      if (i < bays) {
        const bvNext = bv + bayW;
        barVY(uMid, du * 0.84, bv + 0.16, yBot + 0.88, bvNext - 0.16, yTop - 0.85, 0.54, C.concrete);
        barVY(uMid, du * 0.84, bv + 0.16, yTop - 0.85, bvNext - 0.16, yBot + 0.88, 0.54, C.concrete);
      }
    }
  }
  buildConcreteXTruss(uTrussW);
  buildConcreteXTruss(uTrussE);

  // =========================================================================
  // 7. CLEAN FLAT ARENA ROOF MEMBRANE & 4 EXACT-LIDAR CORNER ROOFTOP TOWERS
  //    (Matches event-center-roof.jpg: clean grey membrane, crisp perimeter parapets,
  //     and 4 corner towers at H=24.0 m with 2x2 white-mullioned louver grids!)
  // =========================================================================
  span(uTrussW + 0.45, uTrussE - 0.45, -23.5, 21.8, yL(18.85), yL(18.98), C.roofMembrane);
  // Crisp pale-beige perimeter roof parapet ridges along north, south & east edges
  span(uTrussW - 0.2, uTrussE + 0.2, -23.6, -22.8, yL(18.88), yL(19.35), C.concreteLight);
  span(uTrussW - 0.2, uTrussE + 0.2, 21.1, 21.9, yL(18.88), yL(19.35), C.concreteLight);
  span(uTrussE - 0.5, uTrussE + 0.3, -23.5, 21.8, yL(18.88), yL(19.35), C.concreteLight);

  // Four corner rooftop mechanical/stair penthouse towers (exact USGS LiDAR bounds & height 24.0 m!)
  const penthouses = [
    [-7.0, -0.6, -23.9, -16.8, -1], // NW tower (faces North/West)
    [-7.2, -0.6, 15.0, 22.3, 1],    // SW tower (faces South/West)
    [57.5, 63.9, -24.4, -16.8, -1], // NE tower (faces North/East)
    [57.5, 63.1, 15.1, 22.4, 1],    // SE tower (faces South/East)
  ];
  for (const [pu0, pu1, pv0, pv1, vSide] of penthouses) {
    const pBot = yL(18.80), pTop = yL(23.98);
    span(pu0, pu1, pv0, pv1, pBot, pTop, C.concrete);
    span(pu0 - 0.10, pu1 + 0.10, pv0 - 0.10, pv1 + 0.10, pTop, pTop + 0.22, C.concreteLight);
    span(pu0 + 0.28, pu1 - 0.28, pv0 + 0.28, pv1 - 0.28, pTop + 0.06, pTop + 0.25, C.deckDark);
    // Crisp 2×2 white-framed dark louver window grid on South (+V) face (matches event-center-roof.jpg!)
    const sFace = pv1;
    const uMid = (pu0 + pu1) / 2, yMid = (pBot + 1.0 + pTop - 0.55) / 2;
    span(pu0 + 0.85, pu1 - 0.85, sFace - 0.02, sFace + 0.06, pBot + 0.95, pTop - 0.55, C.metalDark);
    span(uMid - 0.16, uMid + 0.16, sFace, sFace + 0.09, pBot + 0.90, pTop - 0.50, C.mullion);
    span(pu0 + 0.80, pu1 - 0.80, sFace, sFace + 0.09, yMid - 0.14, yMid + 0.14, C.mullion);
    span(pu0 + 0.78, pu1 - 0.78, sFace, sFace + 0.09, pTop - 0.62, pTop - 0.48, C.mullion);
    span(pu0 + 0.78, pu1 - 0.78, sFace, sFace + 0.09, pBot + 0.88, pBot + 1.02, C.mullion);
    span(pu0 + 0.78, pu0 + 0.92, sFace, sFace + 0.09, pBot + 0.88, pTop - 0.48, C.mullion);
    span(pu1 - 0.92, pu1 - 0.78, sFace, sFace + 0.09, pBot + 0.88, pTop - 0.48, C.mullion);
    // Subtle vertical recessed concrete vent ribs on West/East outer face (matches ground-arena-entrance.jpg & SJSU_Event_Center.jpg)
    const uFace = pu0 < 10 ? pu0 - 0.04 : pu1 - 0.02;
    for (let lv = pv0 + 1.9; lv <= pv1 - 1.9; lv += 1.6) {
      span(uFace, uFace + 0.06, lv - 0.22, lv + 0.22, pBot + 1.8, pTop - 0.85, C.concreteDark);
    }
    // Mirror 2×2 louver grid on North (-V) face for north-side towers
    if (vSide < 0) {
      const nFace = pv0;
      span(pu0 + 0.85, pu1 - 0.85, nFace - 0.06, nFace + 0.02, pBot + 0.95, pTop - 0.55, C.metalDark);
      span(uMid - 0.16, uMid + 0.16, nFace - 0.09, nFace, pBot + 0.90, pTop - 0.50, C.mullion);
      span(pu0 + 0.80, pu1 - 0.80, nFace - 0.09, nFace, yMid - 0.14, yMid + 0.14, C.mullion);
    }
  }

  // Merge all geometry parts into a single non-indexed BufferGeometry (1 draw call)
  const geo = mergeGeometries(parts.map(g => {
    const nonIdx = g.index ? g.toNonIndexed() : g;
    if (nonIdx.attributes.uv) nonIdx.deleteAttribute('uv');
    if (nonIdx.attributes.normal) nonIdx.deleteAttribute('normal');
    return nonIdx;
  }));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;

  // =========================================================================
  // 8. SELF-CONTAINED WALKABLE PHYSICS: BOTH PLAZA STAIRS, NW TERRACE/ROTUNDA,
  //    UPPER NORTH STAIR, MAIN UPPER CONCOURSE & WIDE SOUTH TERRACE
  // =========================================================================
  const inWorldBounds = (x, z) => x >= x0 - 10 && x <= x1 + 10 && z >= z0 - 10 && z <= z1 + 10;
  const rotCu = -63.4, rotCv = -16.8, rotR = 9.75;
  const inRotunda = (u, v) => u >= rotCu - 0.15 && v >= rotCv - 0.15 && Math.hypot(u - rotCu, v - rotCv) <= rotR;

  const floorAt = (x, z, curY) => {
    if (!inWorldBounds(x, z)) return -Infinity;
    const [u, v] = toUV([x, z]);
    if (u < -74.5 || u > -13.0 || v < -31.0 || v > 34.0) return -Infinity;
    const maxRel = curY === undefined ? yUDeck + 1.0 : (curY - y0) + 0.90;
    let best = -Infinity;

    // 1. North Grand Stair (u: -73.0 -> -62.5, v: -16.6..-8.0, yBaseN -> yNDeck)
    if (u >= -73.4 && u <= -62.2 && v >= -16.7 && v <= -7.9) {
      const t = Math.max(0, Math.min(1, (u - (-73.0)) / (-62.5 - (-73.0))));
      const yS = yBaseN + t * (yNDeck - yBaseN);
      if (yS <= maxRel) best = Math.max(best, yS);
    }

    // 2. NW Flat Terrace & Curved Rotunda Deck (yNDeck = 4.54 m)
    if (yNDeck <= maxRel) {
      if ((u >= -73.2 && u <= -39.3 && v >= -30.1 && v <= -16.6) || (inRotunda(u, v) && (u > -62.5 || v < -16.6))) { // the stair reaches the deck at u = -62.5
        best = Math.max(best, yNDeck);
      }
    }

    // 3. Upper North Stair (u: -39.5 -> -33.8, v: -29.3..-17.0, yNDeck -> yUDeck)
    if (u >= -39.7 && u <= -33.6 && v >= -29.4 && v <= -16.9) {
      const t = Math.max(0, Math.min(1, (u - (-39.5)) / (-33.8 - (-39.5))));
      const yS = yNDeck + t * (yUDeck - yNDeck);
      if (yS <= maxRel) best = Math.max(best, yS);
    }

    // 4. South Grand Stair (u: -73.0 -> -59.5, v: +16.7..+25.7, yBaseS -> yUDeck)
    if (u >= -73.4 && u <= -59.2 && v >= 16.6 && v <= 25.8) {
      const t = Math.max(0, Math.min(1, (u - (-73.0)) / (-59.5 - (-73.0))));
      const yS = yBaseS + t * (yUDeck - yBaseS);
      if (yS <= maxRel) best = Math.max(best, yS);
    }

    // 5. Main Upper Concourse, Wide South Terrace, SW Box Office Roof & North Chamfer Apron (yUDeck = 6.66 m)
    if (yUDeck <= maxRel) {
      const onBoxRoof = u >= -73.2 && u <= -59.3 && v >= 25.7 && v <= 33.0;
      const onSouthTerrace = u >= -59.6 && u <= -15.0 && v >= 16.2 && v <= 33.0;
      const onConcourse = u >= -34.3 && u <= -27.2 && v >= -30.0 && v <= 16.6;
      const onNorthApron = u >= -28.4 && u <= -15.0 && v >= -30.0 && v <= -16.8 && (u + v) <= -44.6;
      if (onBoxRoof || onSouthTerrace || onConcourse || onNorthApron) {
        best = Math.max(best, yUDeck);
      }
    }

    return best === -Infinity ? -Infinity : y0 + best;
  };

  const underEdge = (u, v) => u > -10.5 && u < 67.1 && v > BACK && v < EDGE, soffit = v => yL(v < 28.5 ? 3.1 : v < 29.6 ? 3.55 : v < 30.7 ? 4 : 4.4);
  const ceilAt = (x, z, curY) => {
    if (!inWorldBounds(x, z)) return Infinity;
    const [u, v] = toUV([x, z]);
    const yRel = (curY ?? y0) - y0;
    // Under North & South ARENA ENTRANCE portal bridge beams (soffit at yL(3.30), ~2.5-3.3 m headroom)
    if (u >= -73.35 && u <= -71.45 && yRel < yL(3.30)) {
      if ((v >= -17.0 && v <= -7.2) || (v >= 16.2 && v <= 26.1)) return y0 + yL(3.30);
    }
    // Under West trapezoidal canopy overhang along arena doors (soffit at yL(11.15))
    if (u >= -28.4 && u <= -26.5 && v >= -17.2 && v <= 14.2 && yRel < yL(11.15)) {
      return y0 + yL(11.15);
    }
    if (underEdge(u, v) && yRel < soffit(v)) return y0 + soffit(v);
    return Infinity;
  };

  const roofed = (x, y, z) => {
    if (!inWorldBounds(x, z)) return false;
    const [u, v] = toUV([x, z]);
    const yRel = y - y0;
    // Portal bridge beams (keep camera clear of beams)
    if (u >= -73.4 && u <= -71.4 && yRel >= yL(3.25) && yRel <= yL(4.85)) {
      if ((v >= -17.0 && v <= -7.2) || (v >= 16.2 && v <= 26.2)) return true;
    }
    // Main arena mass, central spine, medallion tower, Sport Club & SW Box Office body. West of u = -15.2 its corners are cut
    // off: over the upper deck behind the slanted walls, and north of the concourse, where the Music Building stands.
    const cutOff = u < -15.2 && (v < -30.3 || (yRel > yUDeck && (u + v < -43.6 || u - v < -40.3)));
    if (!cutOff && u >= -27.0 && u <= 78.0 && v >= -37.0 && v <= (u < -10.5 ? 33.5 : EDGE) && !(underEdge(u, v) && yRel < soffit(v)) && yRel >= yFloorSink && yRel <= yL(24.2)) return true;
    if (u >= -41.5 && u <= -34.1 && v >= -16.9 && v <= 16.4 && yRel >= yFloorSink && yRel <= yL(9.5)) return true;
    if (u >= -48.1 && u <= -41.3 && v >= -4.3 && v <= 16.4 && yRel >= yFloorSink && yRel <= yL(10.4)) return true;
    const southStair = u < -59.5 && v > 16.8 && v < 25.6; // open to the sky between its two walls
    if (!southStair && u >= -73.4 && u <= -15.0 && v >= 16.2 && v <= 33.4 && yRel >= yFloorSink && yRel < yUDeck - 0.1) return true;
    if (u >= -73.4 && u <= -39.4 && v >= -30.3 && v <= -16.7 && yRel >= yFloorSink && yRel < yNDeck - 0.1) return true;
    return false;
  };

  const columns = [];
  for (let su = -6.0; su <= 66; su += 8.5) columns.push([su - 0.45, su + 0.45, BACK, 29.4]);
  // Solid full-height architectural AABBs
  const solidAlways = [
    [-27.0, 67.2, -16.8, 13.8],   // Main arena drum west-to-east core
    [-15.2, 67.2, -36.8, BACK],   // Main arena full N-S span (wings + drum); the ground under the south edge is open
    ...columns,
    [64.5, 78.0, -24.5, 24.5],    // East backstage annex
    [-41.4, -34.2, -16.8, 16.3],  // Central raised spine
    [-48.0, -41.4, -4.2, 2.4],    // Medallion tower
    [-48.0, -41.4, 2.4, 16.3],    // Sport Club pavilion
    [-73.5, -71.3, -8.35, -6.25], // North beacon pylon
    [-73.5, -71.3, 15.35, 17.45], // South beacon pylon
  ];

  // Ground-level solid bodies (open to walk on top once player climbs above deck)
  const solidBelowNDeck = [
    [-73.3, -39.5, -30.2, -16.65], // NW flat terrace under-body
    [-39.5, -27.0, -30.2, -16.8],  // Upper north stair & north concourse under-body
  ];
  const solidBelowUDeck = [
    [-73.3, -59.5, 25.65, 33.3],   // SW Box Office ground body
    [-59.5, -15.0, 16.25, 33.3],   // Wide South terrace ground body
    [-34.2, -27.0, -16.8, 16.3],   // Upper concourse corridor under-body
    [-15.5, -10.5, 27.0, 33.3],    // SE corner notch under-body
  ];

  // Stair cheek walls (keep player cleanly inside both stair flights)
  const northStairCheeks = [
    [-73.3, -62.5, -17.3, -16.65],
    [-73.3, -62.5, -8.0, -7.3],
  ];
  const southStairCheeks = [
    [-73.3, -59.5, 16.15, 16.8],
    [-73.3, -59.5, 25.6, 26.25],
  ];

  // Upper deck parapet guardrails (prevent falling off 4.5 m / 6.7 m ledges)
  const nwDeckRails = [
    [-73.4, -72.7, -30.2, -16.65], // West parapet
    [-73.4, -39.5, -30.2, -29.45], // North parapet
    [-53.4, -41.4, -17.35, -16.65],// South parapet (rotunda to spine)
  ];
  const upperDeckRails = [
    [-73.4, -14.8, 32.5, 33.4],    // South Paseo parapet
    [-73.4, -72.65, 25.6, 33.4],   // West Box Office parapet
    [-59.5, -41.4, 16.15, 16.8],   // North parapet facing Sport Club
    [-40.2, -15.0, -30.2, -29.45], // North concourse parapet
    [-15.6, -11.5, 28.0, 32.6],    // SE corner recess
  ];

  const resolveCollision = (pos, r) => {
    if (!inWorldBounds(pos.x, pos.z)) return;
    const yRel = pos.y - y0;
    if (yRel < -2.0 || yRel > yL(24.5)) return;
    const [u0, v0] = toUV([pos.x, pos.z]);
    const pt = { u: u0, v: v0 };

    // 1. Always-solid architectural volumes
    for (const [a, b, c, d] of solidAlways) pushOutAABB(pt, r, a, b, c, d);

    // 2. Arena NW & SW 45° chamfer walls (solid drum faces behind concourse)
    // NW chamfer: from (-26.8, -16.8) to (-15.1, -28.5): inside satisfies u + v > -43.6
    if (pt.u >= -27.2 - r && pt.u <= -14.8 + r && pt.v >= -28.8 - r && pt.v <= -16.6 + r) {
      const s = (pt.u + pt.v - (-43.6)) * Math.SQRT1_2;
      if (s > -r) {
        const pushD = s + r;
        pt.u -= pushD * Math.SQRT1_2;
        pt.v -= pushD * Math.SQRT1_2;
      }
    }
    // SW chamfer: from (-26.8, +13.8) to (-15.0, +25.0): inside satisfies (u - v) > -40.3
    if (pt.u >= -27.2 - r && pt.u <= -14.8 + r && pt.v >= 13.6 - r && pt.v <= 25.4 + r) {
      const s = (pt.u - pt.v - (-40.3)) * Math.SQRT1_2;
      if (s > -r) {
        const pushD = s + r;
        pt.u -= pushD * Math.SQRT1_2;
        pt.v += pushD * Math.SQRT1_2;
      }
    }

    // 3. Recessed diagonal entry wing between NW rotunda & Medallion Tower (ground level)
    if (yRel < yL(5.4) && pt.u >= -48.2 - r && pt.u <= -41.2 + r && pt.v >= -10.8 - r && pt.v <= -3.8 + r) {
      // Diagonal line v18(-41.39,-10.55) -> v17(-47.98,-4.00): building side has u + v > -51.94
      const s = (pt.u + pt.v - (-51.94)) * Math.SQRT1_2;
      if (s > -r) {
        const pushD = s + r;
        pt.u -= pushD * Math.SQRT1_2;
        pt.v -= pushD * Math.SQRT1_2;
      }
    }

    // 4. Ground-level solid bodies below elevated decks (keep stair top transitions completely clear!)
    const onNorthStairTop = pt.u >= -73.5 && pt.u <= -61.8 && pt.v >= -16.7 && pt.v <= -7.9;
    const onSouthStairTop = pt.u >= -73.5 && pt.u <= -58.8 && pt.v >= 16.6 && pt.v <= 25.8;
    if (yRel < yNDeck - 1.15) {
      for (const [a, b, c, d] of solidBelowNDeck) pushOutAABB(pt, r, a, b, c, d);
      // Curved NW rotunda solid ground drum (never fires while climbing the North stair)
      if (!onNorthStairTop && pt.u >= rotCu - r && pt.v >= rotCv - r) {
        const du = pt.u - rotCu, dv = pt.v - rotCv, dist = Math.hypot(du, dv);
        if (dist < rotR + r && dist > 0.01) {
          pt.u = rotCu + (du / dist) * (rotR + r);
          pt.v = rotCv + (dv / dist) * (rotR + r);
        }
      }
    }
    if (yRel < yUDeck - 1.15) {
      for (const [a, b, c, d] of solidBelowUDeck) {
        if (onSouthStairTop && a === -59.5 && c === 16.25) continue;
        pushOutAABB(pt, r, a, b, c, d);
      }
    }

    // 5. Stair cheek walls
    if (yRel < yNDeck + 1.4) {
      for (const [a, b, c, d] of northStairCheeks) pushOutAABB(pt, r, a, b, c, d);
    }
    if (yRel < yUDeck + 1.4) {
      for (const [a, b, c, d] of southStairCheeks) pushOutAABB(pt, r, a, b, c, d);
    }

    // 6. Upper terrace & rotunda parapet guardrails
    if (yRel >= yNDeck - 0.65 && yRel < yNDeck + 1.6) {
      for (const [a, b, c, d] of nwDeckRails) pushOutAABB(pt, r, a, b, c, d);
      // Keep player inside the curved NW rotunda parapet wall
      if (pt.u > rotCu && pt.v > rotCv) {
        const du = pt.u - rotCu, dv = pt.v - rotCv, dist = Math.hypot(du, dv);
        const maxR = rotR - 0.70 - r;
        if (dist > maxR && dist < rotR + 1.2) {
          pt.u = rotCu + (du / dist) * maxR;
          pt.v = rotCv + (dv / dist) * maxR;
        }
      }
    }
    if (yRel >= yUDeck - 0.65 && yRel < yUDeck + 1.6) {
      for (const [a, b, c, d] of upperDeckRails) pushOutAABB(pt, r, a, b, c, d);
      // South terrace seating cubes
      for (const cu of southCubesU) pushOutAABB(pt, r, cu - 0.72, cu + 0.72, 25.4, 26.85);
    }

    if (pt.u !== u0 || pt.v !== v0) {
      const [wx, wz] = toWorld(pt.u, pt.v);
      pos.x = wx;
      pos.z = wz;
    }
  };

  // =========================================================================
  // 9. THE ROOMS INSIDE. In them other walls and floors count than outside.
  // =========================================================================
  // The floor inside lies just over the highest ground under the building, so that no lawn shows.
  let ground = 0;
  for (let u = -48; u <= 66; u += 3) for (let v = -36; v <= 31; v += 3) ground = Math.max(ground, sampleRel(u, v) - yPlazaRef + 0.08);
  const rooms = buildInside({ THREE, paint, material, mergeGeometries }, { toUV, toWorld, Y: h => y0 + yL(h), up: 6.66, floor: ground }), kit = { userData: {} };
  rooms.install(kit);
  mesh.updateMatrix();
  mesh.matrix.clone().invert().decompose(rooms.inside.position, rooms.inside.quaternion, rooms.inside.scale); // they are built in world metres
  mesh.add(rooms.inside);
  const [ha, hb, hc, hd] = LOBBY.hall, inBay = v => OPEN_BAYS.some(k => Math.abs(v - BAYS[k]) < 1.3);
  // Is somebody at (u, v) with feet at y (over the base) in a room, or in an open door?
  function within(u, v, y) {
    if (y < yL(LOBBY.high) - 0.6 && ((u > -49.2 && u < ha + 0.1 && v > (u < -47.7 ? LOBBY.door[0] : -3.4) && v < (u < -47.7 ? LOBBY.door[1] : 1.6)) || (u >= ha && u <= hb && v > hc && v < hd) || (u > hb - 0.1 && u < -14 && LOBBY.ways.some(([a, b]) => v > a && v < b)))) return true;
    if (y > yUDeck - 1 && y < yL(11.2) && ((u > -28.3 && u <= -26.5 && inBay(v)) || (u > -26.7 && u <= -14 && u + v > -43.4 && u - v > -40.1 && v < 25 && v > -29))) return true;
    if (y < yL(-1) || y > yL(18)) return false;
    return (u > -14.3 && u < 63.3 && v > -23.7 && v < 22) || (u > -10.6 && u < 66.7 && v > -36.2 && v < (y > yL(4.2) ? 31.5 : 27.1));
  }
  const local = (x, z) => (inWorldBounds(x, z) ? toUV([x, z]) : null);
  mesh.userData.indoors = ({ x, y, z }) => { const p = local(x, z); return !!p && p[0] > (y - y0 < 4 ? -40 : -21) && within(p[0], p[1], Math.max(0, y - y0 - 0.6)); }; // for the light: well inside the doors
  mesh.userData.sits = rooms.sits;
  mesh.userData.collide = [];
  mesh.userData.floorAt = (x, z, y) => Math.max(floorAt(x, z, y), kit.userData.floorAt(x, z, y));
  mesh.userData.ceilAt = (x, z, y) => {
    const p = local(x, z), room = p && within(p[0], p[1], (y ?? y0) - y0);
    return room ? kit.userData.ceilAt(x, z, y) : ceilAt(x, z, y);
  };
  mesh.userData.roofed = (x, y, z) => {
    const p = local(x, z);
    if (!p || !within(p[0], p[1], y - y0)) return roofed(x, y, z);
    return (p[0] > -14.3 && y > rooms.roofAt(p[1]) - 0.4) || kit.userData.roofed(x, y, z);
  };
  mesh.userData.resolveCollision = (pos, r) => {
    const p = local(pos.x, pos.z);
    if (!p || !within(p[0], p[1], pos.y - y0)) return resolveCollision(pos, r);
    kit.userData.resolveCollision(pos, r);
  };
  return mesh;
}

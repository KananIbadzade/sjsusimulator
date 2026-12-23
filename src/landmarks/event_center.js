// landmarks/event_center.js: Provident Credit Union Event Center (PCUEC) — OSM w25774723.
// Built from real ground-level & aerial photos (Wikimedia Commons SJSU_Event_Center.jpg,
// Event_Center_(San_José_State_University)_-_DSC03932.JPG, Las_esculturas_logo_de_SJSU_-_panoramio.jpg,
// SJSU Student Union homepageEC.png, and USGS NAIP aerial reference):
// - Iconic 45°-chamfered trapezoidal upper arena drum with wide 8-bay exposed precast concrete X-truss
//   (warm shaded concrete recess by day, subtly backlit clerestory at night)
// - Four corner rooftop concrete mechanical/stair penthouse towers + 2×5 rooftop vent curbs
// - Long sweeping sloped terracotta-tile South (Paseo de San Carlos) & weathered-terracotta North wings
// - Twin monumental terracotta-red grand entrance staircases on 7th Street Plaza with sunlit lower flights
//   passing under beige "ARENA ENTRANCE" portal bridge beams and flanked by sleek tall square beacon pylons
//   topped with open steel pyramid lanterns
// - Quarter-circle curved terracotta/beige rotunda terrace wall on the NW forecourt
// - Protruding central concrete mechanical tower with the signature circular geometric tile medallion
//   (thin terracotta frame, beige spandrels, circular terracotta ring, cream & teal-green diamonds) + louvers
// - Recessed 1-story "SPORT CLUB" pavilion with white-mullioned storefront glazing & terracotta tile shed roof
// - SW Box Office pavilion with recessed ticket windows, sloped striped awning, digital marquee, and
//   elevated south concourse promenade with pierced concrete parapet openings.
import { walkKit } from './walk_kit.js';

export default function buildEventCenter({ THREE, building, paint, mergeGeometries, material }) {
  const outer = building.rings[0];
  const [x0, z0, x1, z1] = building.box;
  const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2, y0 = building.base;

  // Derive local campus-grid frame directly from the footprint's longest edge (south Paseo edge, ~140.3 m).
  // Orient +U toward ENE (along arena long axis) and +V toward SSE (toward Paseo de San Carlos / SRAC).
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
  const fpUV = outer.map(toUV);

  // Palette sampled from real daylight SJSU Event Center photos.
  const C = {
    concrete: '#d8cab0',       // signature warm sandy-beige precast concrete
    concreteLight: '#e6dbc5',  // sun-catching parapet copings, bevels, truss highlights
    concreteDark: '#aba08b',   // recessed shaded travertine concrete behind X-truss & soffits
    trussBack: '#978d7b',      // deep shaded concrete recess behind giant X-truss (matches daytime photos)
    terracotta: '#a85b42',     // rich terracotta lower walls, curved base & grand stairs
    terracottaDark: '#8c4732', // darker stair risers, plinths & recessed aprons
    tileRoof: '#b96039',       // bright Spanish clay barrel-tile roofs (Sport Club & South wing)
    tileRidge: '#a34f2c',      // terracotta tile rib accents
    tileNorth: '#7e5544',      // weathered darker terracotta-brown north wing roof
    paving: '#b9745c',         // rose-terracotta elevated concourse plaza paving
    signBlue: '#3b95d9',       // signature sky-blue ARENA ENTRANCE / SPORT CLUB signage accent
    spartanBlue: '#0055a2',    // SJSU Spartan Blue marquee & accent panels
    spartanGold: '#e5a823',    // subtle Spartan Gold marquee accent
    medRed: '#9d4a35',         // geometric medallion terracotta ring & outer diamond
    medCream: '#ece4d4',       // geometric medallion cream disk & inner diamond
    medGreen: '#315444',       // geometric medallion deep teal-green center diamond
    glass: '#344c5d',          // deep tinted arena concourse, Sport Club & box-office glass
    glassClerestory: '#2d3f4d',// recessed upper arena clerestory glass
    mullion: '#ebe6db',        // crisp white-cream Sport Club storefront mullions
    metalDark: '#3b4249',      // charcoal louvers, marquee frame, handrails & doors
    metalLight: '#9fa6ad',     // brushed-steel stair handrails & lantern pyramid struts
    awning: '#d6cbb8',         // sloped cream-tan box-office canopy awning
    awningStripe: '#b6a892',   // subtle ribbed awning shadow stripes
    roofMembrane: '#c4c2bc',   // light cool-grey flat arena roof membrane
    beacon: '#fff2cc',         // warm beacon lantern globe atop entrance pylons
  };

  const parts = [];
  const push = (g, col, glow = 0) => parts.push(paint(g, col, glow));
  const walk = walkKit(); // every block below the roofs that a player can touch or stand on

  // Axis-aligned box in local (u, v, y) using exact min/max bounds.
  let stepping = false; // true while a flight is drawn: it is one slope for the player, not many blocks
  const span = (u0, u1, v0, v1, yb, yt, col, glow = 0) => {
    const du = u1 - u0, dv = v1 - v0, dy = yt - yb;
    if (du <= 0.001 || dv <= 0.001 || dy <= 0.001) return;
    if (!stepping && Math.min(du, dv) > 0.3 && yb < 11) walk.box(u0, u1, v0, v1, yb, yt);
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
    walk.prism(pts, yb, yt);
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

  // Monumental terracotta grand staircase climbing in +U from (uStart, yStart) to (uEnd, yEnd).
  function grandStairs(uStart, uEnd, v0, v1, yStart, yEnd, steps, railCount = 3) {
    const du = (uEnd - uStart) / steps;
    const dy = (yEnd - yStart) / steps;
    walk.ramp(uStart, uEnd, v0, v1, yStart, yEnd, 'u', { rise: dy });
    stepping = true;
    profileV([
      [uStart, Math.min(-0.6, yStart - 0.6)],
      [uEnd, Math.min(-0.6, yStart - 0.6)],
      [uEnd, yEnd - 0.12],
      [uStart, yStart],
    ], v0, v1, C.terracottaDark);
    for (let i = 0; i < steps; i++) {
      const su0 = uStart + i * du;
      const su1 = su0 + du + 0.04;
      const sy1 = yStart + (i + 1) * dy;
      const sy0 = Math.max(yStart - 0.1, sy1 - dy - 0.25);
      span(su0, Math.min(su1, uEnd + 0.04), v0, v1, sy0, sy1, i % 2 === 0 ? C.terracotta : C.paving);
    }
    for (let r = 0; r < railCount; r++) {
      const rv = v0 + ((r + 1) / (railCount + 1)) * (v1 - v0);
      walk.wall(uStart + 0.2, uEnd - 0.2, rv - 0.04, rv + 0.04, yStart, yEnd + 1.05);
      barUY(rv, 0.08, uStart + 0.2, yStart + 1.05, uEnd - 0.2, yEnd + 1.05, 0.08, C.metalLight);
      for (const frac of [0.05, 0.35, 0.65, 0.95]) {
        const pu = uStart + frac * (uEnd - uStart);
        const py = yStart + frac * (yEnd - yStart);
        span(pu - 0.04, pu + 0.04, rv - 0.04, rv + 0.04, py - 0.05, py + 1.05, C.metalDark);
      }
    }
    stepping = false;
  }

  // Straight railing along v on the open edge of the upper deck (y = 7.64), like the ones on the stairs.
  function deckRail(u, v0, v1) {
    for (const y of [8.16, 8.66]) span(u - 0.04, u + 0.04, v0, v1, y, y + 0.08, C.metalLight);
    const n = Math.ceil((v1 - v0) / 3);
    for (let k = 0; k <= n; k++) { const v = v0 + 0.04 + (v1 - v0 - 0.08) * k / n; span(u - 0.04, u + 0.04, v - 0.04, v + 0.04, 7.6, 8.7, C.metalDark); }
    walk.wall(u - 0.04, u + 0.04, v0, v1, 7.6, 8.74);
  }

  // Sleek tall square concrete beacon pylon tower with horizontal reveals & open steel pyramid lantern cap.
  function beaconPylon(cu, cv, width, topY) {
    const hw = width / 2;
    const u0 = cu - hw, u1 = cu + hw, v0 = cv - hw, v1 = cv + hw;
    span(u0, u1, v0, v1, -0.8, 0.5, C.terracottaDark);
    span(u0, u1, v0, v1, 0.5, topY, C.concrete);
    for (const ry of [3.4, 6.6, topY - 0.35]) {
      span(u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, ry - 0.07, ry + 0.07, C.concreteDark);
    }
    span(u0 - 0.13, u1 + 0.13, v0 - 0.13, v1 + 0.13, topY, topY + 0.26, C.concreteLight);
    span(u0 + 0.14, u1 - 0.14, v0 + 0.14, v1 - 0.14, topY + 0.26, topY + 0.38, C.concreteDark);
    const apexY = topY + 1.42;
    const baseY = topY + 0.35;
    const corners = [
      [cu - hw * 0.78, cv - hw * 0.78],
      [cu + hw * 0.78, cv - hw * 0.78],
      [cu + hw * 0.78, cv + hw * 0.78],
      [cu - hw * 0.78, cv + hw * 0.78],
    ];
    for (const [cx, cz] of corners) {
      const dx = cu - cx, dy = apexY - baseY, dz = cv - cz, L = Math.hypot(dx, dy, dz);
      const strut = new THREE.BoxGeometry(0.10, L, 0.10);
      const q = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx / L, dy / L, dz / L),
      );
      strut.applyQuaternion(q);
      strut.translate((cx + cu) / 2, (baseY + apexY) / 2, (cz + cv) / 2);
      push(strut, C.metalLight);
    }
    span(cu - 0.30, cu + 0.30, cv - 0.30, cv + 0.30, apexY - 0.10, apexY + 0.04, C.metalDark);
    const orb = new THREE.OctahedronGeometry(0.26, 1);
    orb.translate(cu, apexY + 0.22, cv);
    push(orb, C.beacon, 1.0);
  }

  // =========================================================================
  // 0. SUBMERGED FOUNDATION PLINTH (exact w25774723 footprint, -0.8 m to 0.05 m)
  // =========================================================================
  prismUV(fpUV, -0.8, 0.05, C.terracottaDark);

  // =========================================================================
  // 1. NORTHWEST GRAND STAIRCASE, CURVED ROTUNDA & UPPER CONCOURSE DECK
  //    (u in [-73.3, -24.0], v in [-30.2, -16.8], plus rotunda v20..v25)
  // =========================================================================
  // Lower North grand staircase facing 7th St Plaza: sunlit steps start forward of the portal bridge
  grandStairs(-73.1, -56.5, -29.1, -17.9, 0.05, 5.2, 16, 3);

  span(-74.1, -73.1, -29.1, -17.9, -0.8, -0.2, C.paving); // lowest step: the plaza lies half a metre below the plinth here

  // North outer cheek & stepped retaining wall (v in [-30.2, -29.1])
  span(-73.3, -56.5, -30.2, -29.1, -0.8, 3.6, C.terracotta);
  span(-73.3, -56.5, -30.2, -29.1, 3.6, 6.1, C.concrete);
  span(-73.35, -56.45, -30.26, -29.04, 6.1, 6.32, C.concreteLight);

  // South cheek wall of North stair (v in [-17.9, -16.8])
  // It runs on along the rotunda up to the terrace, so that no slot stays open beside the steps.
  span(-73.3, -56.5, -17.9, -16.8, -0.8, 3.5, C.terracotta);
  span(-73.3, -56.5, -17.9, -16.8, 3.5, 5.9, C.concrete);
  span(-73.35, -56.45, -17.96, -16.74, 5.9, 6.1, C.concreteLight);

  // Iconic North "ARENA ENTRANCE" portal bridge beam set slightly back so 6 sunlit steps show below
  // and upper steps climb clearly behind/above it (matches wiki_dsc03932.jpg)
  // Its underside leaves 1.9 m over the highest step below it.
  span(-69.2, -66.8, -30.3, -16.7, 4.30, 6.05, C.concrete);
  span(-69.28, -66.72, -30.36, -16.64, 6.05, 6.24, C.concreteLight);
  span(-69.15, -66.85, -29.1, -17.9, 4.20, 4.31, C.concreteDark);
  span(-69.26, -69.20, -28.0, -19.2, 4.55, 5.15, C.signBlue);
  span(-69.25, -69.20, -28.2, -19.0, 4.42, 4.50, C.concreteDark);

  // Sleek tall North Beacon Pylon Tower on the south side of the North staircase
  beaconPylon(-68.0, -16.9, 2.35, 10.1);

  // Quarter-circle curved rotunda terrace wall (exact OSM arc v20..v25)
  const rotundaPts = [fpUV[25], fpUV[24], fpUV[23], fpUV[22], fpUV[21], fpUV[20]];
  prismUV(rotundaPts, -0.8, 3.1, C.terracotta);
  prismUV(rotundaPts, 3.1, 4.95, C.concrete);
  for (let i = 0; i < rotundaPts.length - 1; i++) {
    const a = rotundaPts[i], b = rotundaPts[i + 1];
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
    if (L < 0.2) continue;
    const ang = -Math.atan2(dv, du);
    const wall = new THREE.BoxGeometry(L + 0.16, 1.05, 0.72);
    wall.rotateY(ang);
    wall.translate((a[0] + b[0]) / 2, 5.45, (a[1] + b[1]) / 2);
    push(wall, C.concrete);
    const cap = new THREE.BoxGeometry(L + 0.22, 0.16, 0.84);
    cap.rotateY(ang);
    cap.translate((a[0] + b[0]) / 2, 6.02, (a[1] + b[1]) / 2);
    push(cap, C.concreteLight);
  }
  prismUV(rotundaPts, 4.92, 5.04, C.paving);

  // Mid-level North elevated terrace & second stair flight up to main concourse (y = 5.0 -> 7.6)
  span(-56.6, -42.5, -30.2, -16.8, -0.8, 3.2, C.terracotta);
  span(-56.6, -42.5, -30.2, -16.8, 3.2, 5.0, C.concrete);
  span(-56.5, -42.5, -29.2, -17.0, 4.98, 5.12, C.paving);
  span(-56.6, -42.5, -30.2, -29.2, 5.0, 6.3, C.concrete);
  span(-56.65, -42.45, -30.26, -29.14, 6.3, 6.5, C.concreteLight);
  grandStairs(-42.5, -32.0, -29.1, -17.5, 5.0, 7.6, 9, 3);
  span(-42.5, -24.5, -30.2, -29.1, -0.8, 3.2, C.terracotta);
  span(-42.5, -24.5, -30.2, -29.1, 3.2, 8.7, C.concrete);
  span(-42.55, -24.5, -30.26, -29.04, 8.7, 8.92, C.concreteLight);
  span(-32.0, -23.8, -29.2, -16.8, -0.8, 7.5, C.concrete);
  span(-32.0, -24.0, -29.1, -16.8, 7.5, 7.64, C.paving);
  span(-42.5, -32.0, -17.5, -16.8, -0.8, 8.7, C.concrete); // south side wall, like the north one: no open slot beside the steps
  span(-42.55, -32.0, -17.54, -16.76, 8.7, 8.92, C.concreteLight);

  // =========================================================================
  // 2. CENTRAL "SPORT CLUB" PAVILION & ICONIC GEOMETRIC TILE MEDALLION TOWER
  //    (u in [-48.0, -24.0], v in [-16.8, +16.3])
  // =========================================================================
  // Connecting lower concrete wing & entry canopy behind rotunda (u in [-53.3, -41.3], v in [-16.8, -10.5])
  span(-53.3, -41.3, -16.8, -10.5, -0.8, 3.2, C.terracotta);
  span(-53.3, -41.3, -16.8, -10.5, 3.2, 6.0, C.concrete);
  span(-53.35, -41.25, -16.85, -10.45, 6.0, 6.22, C.concreteLight);
  // Wide cantilevered concrete entry canopy fascia linking rotunda to medallion tower (seen in wiki_sjsu_ec.jpg)
  span(-48.8, -41.2, -15.2, -10.8, 3.3, 5.8, C.concrete);
  span(-48.85, -41.2, -15.25, -10.8, 5.8, 6.02, C.concreteLight);

  // Protruding Square Medallion Mechanical / Entry Tower (u in [-48.0, -40.2], v in [-11.4, -2.4])
  span(-48.0, -40.2, -11.4, -2.4, -0.8, 1.2, C.terracottaDark);
  span(-48.0, -40.2, -11.4, -2.4, 1.2, 10.6, C.concrete);
  span(-48.12, -40.08, -11.52, -2.28, 10.6, 10.88, C.concreteLight);
  for (const ry of [3.8, 7.2]) {
    span(-48.04, -40.16, -11.44, -2.36, ry - 0.08, ry + 0.08, C.concreteDark);
  }
  // Recessed dark horizontal louver bank on South (+V) side of medallion tower
  span(-46.8, -41.6, -2.42, -2.30, 4.6, 8.8, C.metalDark);
  for (let ly = 4.9; ly <= 8.5; ly += 0.45) {
    span(-46.85, -41.55, -2.36, -2.24, ly - 0.06, ly + 0.06, C.concreteLight);
  }
  // Ground-level recessed Sport Club glass entry doors beside medallion tower
  span(-48.06, -47.92, -10.4, -4.0, 0.1, 3.1, C.glass, 1.0);
  span(-48.10, -47.94, -10.5, -3.9, 3.1, 3.35, C.mullion);
  for (const mv of [-8.8, -7.2, -5.6]) {
    span(-48.10, -47.94, mv - 0.08, mv + 0.08, 0.1, 3.1, C.mullion);
  }

  // ICONIC CIRCULAR GEOMETRIC TILE MEDALLION (refined to match wiki_sjsu_ec.jpg:
  // thin terracotta outer border + beige concrete spandrel corners + circular terracotta ring + cream & green diamonds)
  {
    const mu = -48.02, mv = -6.9, my = 7.3;
    const hs = 2.52;
    // Thin square terracotta border frame (4 perimeter strips enclosing beige spandrels)
    span(mu - 0.07, mu + 0.02, mv - hs, mv + hs, my + hs - 0.24, my + hs, C.medRed);
    span(mu - 0.07, mu + 0.02, mv - hs, mv + hs, my - hs, my - hs + 0.24, C.medRed);
    span(mu - 0.07, mu + 0.02, mv - hs, mv - hs + 0.24, my - hs, my + hs, C.medRed);
    span(mu - 0.07, mu + 0.02, mv + hs - 0.24, mv + hs, my - hs, my + hs, C.medRed);
    // Warm cream-beige inner backing square
    span(mu - 0.04, mu + 0.02, mv - hs + 0.22, mv + hs - 0.22, my - hs + 0.22, my + hs - 0.22, C.concreteLight);
    // Circular terracotta outer ring (16-sided disc facing -U)
    const ring = new THREE.CylinderGeometry(2.26, 2.26, 0.08, 16);
    ring.rotateZ(Math.PI / 2);
    ring.translate(mu - 0.09, my, mv);
    push(ring, C.medRed);
    // Circular cream inner disk
    const disk = new THREE.CylinderGeometry(1.78, 1.78, 0.08, 16);
    disk.rotateZ(Math.PI / 2);
    disk.translate(mu - 0.13, my, mv);
    push(disk, C.medCream);
    // Rotated 45° terracotta outer diamond
    const d1 = new THREE.BoxGeometry(0.08, 2.34, 2.34);
    d1.rotateX(Math.PI / 4);
    d1.translate(mu - 0.17, my, mv);
    push(d1, C.medRed);
    // Rotated 45° cream middle diamond
    const d2 = new THREE.BoxGeometry(0.08, 1.64, 1.64);
    d2.rotateX(Math.PI / 4);
    d2.translate(mu - 0.21, my, mv);
    push(d2, C.medCream);
    // Rotated 45° deep teal-green center diamond
    const d3 = new THREE.BoxGeometry(0.08, 0.90, 0.90);
    d3.rotateX(Math.PI / 4);
    d3.translate(mu - 0.25, my, mv);
    push(d3, C.medGreen);
  }

  // Lower 1-story "SPORT CLUB" Pavilion (u in [-48.0, -35.5], v in [-2.4, +16.3])
  span(-48.0, -35.5, -2.4, 16.3, -0.8, 4.05, C.terracotta);
  span(-48.12, -35.5, -2.45, 16.35, 4.05, 5.25, C.concrete);
  span(-48.18, -48.12, 1.0, 12.2, 4.35, 4.92, C.signBlue);
  for (let i = 0; i < 5; i++) {
    const bv0 = -1.2 + i * 3.35, bv1 = bv0 + 2.75;
    span(-48.06, -47.92, bv0, bv1, 0.65, 3.65, C.glass, 1.0);
    span(-48.10, -47.96, bv0 - 0.07, bv1 + 0.07, 3.55, 3.70, C.mullion);
    span(-48.10, -47.96, bv0 - 0.07, bv1 + 0.07, 0.55, 0.70, C.mullion);
    span(-48.10, -47.96, bv0, bv1, 2.35, 2.46, C.mullion);
    for (let k = 0; k <= 3; k++) {
      const mv = bv0 + (k / 3) * (bv1 - bv0);
      span(-48.10, -47.96, mv - 0.05, mv + 0.05, 0.65, 3.65, C.mullion);
    }
  }
  // Sloped Spanish terracotta clay-tile shed roof over Sport Club wing
  profileV([
    [-48.4, 5.15],
    [-35.5, 5.15],
    [-35.5, 7.65],
    [-48.4, 5.38],
  ], -2.5, 16.4, C.tileRoof);
  walk.ramp(-48.4, -35.5, -2.5, 16.4, 5.38, 7.65);
  for (let rv = -1.6; rv <= 15.6; rv += 1.9) {
    barUY(rv, 0.22, -48.35, 5.42, -35.55, 7.68, 0.14, C.tileRidge);
  }

  // Elevated West Concourse Terrace behind Sport Club (u in [-36.0, -24.0])
  span(-36.0, -24.0, -16.8, 16.3, -0.8, 7.5, C.concrete);
  span(-36.0, -24.0, -16.8, 16.3, 7.5, 7.64, C.paving);
  // Railings where the upper deck ends in the air: over the Sport Club roof and beside the chamfered arena corners.
  deckRail(-35.9, -16.76, 16.2);
  deckRail(-24.1, -29.0, -21.4);
  deckRail(-24.1, 18.1, 25.8);
  walk.wall(-41.3, -36.0, -16.8, -2.4, -0.8, 8.7);                                     // closed shaft behind the medallion tower
  walk.prism([[-24, 18.2], [-15.7, 26], [-24, 26]], -0.8, 7.5);                         // closed shaft behind the box-office stairs

  // Cylindrical concrete bollard planters along the forecourt edge
  for (const [bu, bv] of [[-52.0, -11.5], [-49.5, -5.5], [-49.2, 2.5], [-49.2, 10.5]]) {
    const bol = new THREE.CylinderGeometry(0.74, 0.77, 1.05, 10);
    bol.translate(bu, 0.45, bv);
    push(bol, C.concrete);
    const rim = new THREE.CylinderGeometry(0.78, 0.78, 0.12, 10);
    rim.translate(bu, 1.02, bv);
    push(rim, C.concreteLight);
  }

  // =========================================================================
  // 3. SOUTH GRAND STAIRCASE, BEACON PYLON, BOX OFFICE & SOUTH PROMENADE
  //    (u in [-73.3, -24.0], v in [+16.3, +33.3])
  // =========================================================================
  // Lower South grand terracotta staircase: sunlit lower steps pass beneath portal bridge beam
  grandStairs(-60.1, -45.0, 16.7, 25.4, 0.05, 5.0, 15, 3);
  span(-45.0, -41.5, 16.4, 25.8, -0.8, 5.0, C.concrete);
  span(-45.0, -41.5, 16.7, 25.4, 4.98, 5.12, C.paving);
  grandStairs(-41.5, -31.5, 16.7, 25.4, 5.0, 7.6, 9, 3);
  span(-31.5, -23.8, 16.3, 26.0, -0.8, 7.5, C.concrete);
  span(-31.5, -24.0, 16.3, 25.8, 7.5, 7.64, C.paving);

  // Cheek walls flanking the South grand staircase
  span(-60.2, -31.5, 16.2, 16.8, -0.8, 3.5, C.terracotta);
  span(-60.2, -31.5, 16.2, 16.8, 3.5, 5.9, C.concrete);
  span(-60.2, -31.5, 25.3, 26.0, -0.8, 3.5, C.terracotta);
  span(-60.2, -31.5, 25.3, 26.0, 3.5, 6.3, C.concrete);

  // Iconic South "ARENA ENTRANCE" portal bridge beam (set back 2.2 m from bottom step so sunlit treads show below)
  span(-58.2, -55.8, 16.1, 26.2, 3.70, 6.05, C.concrete);
  span(-58.28, -55.72, 16.04, 26.26, 6.05, 6.24, C.concreteLight);
  span(-58.15, -55.85, 16.8, 25.4, 3.60, 3.71, C.concreteDark);
  span(-58.26, -58.20, 17.5, 24.8, 4.55, 5.15, C.signBlue);
  span(-58.25, -58.20, 17.3, 25.0, 4.42, 4.50, C.concreteDark);

  // Sleek tall South Beacon Pylon Tower on the north cheek of the South staircase
  beaconPylon(-57.0, 16.5, 2.35, 10.2);

  // SW Box Office / Ticket Booth Pavilion (u in [-73.3, -60.2], v in [+25.9, +33.3])
  span(-73.3, -60.2, 25.9, 33.3, -0.8, 1.2, C.terracotta);
  span(-73.3, -60.2, 25.9, 33.3, 1.2, 5.8, C.concrete);
  span(-73.38, -60.12, 25.82, 33.38, 5.8, 6.06, C.concreteLight);
  span(-73.2, -60.3, 26.0, 33.2, 5.75, 5.88, C.roofMembrane);
  // Recessed glowing box-office ticket windows on West (-U) face + counter sill
  span(-73.36, -73.22, 27.0, 32.2, 1.25, 3.35, C.glass, 1.0);
  span(-73.55, -73.26, 26.9, 32.3, 1.08, 1.26, C.metalDark);
  for (let tv = 27.0; tv <= 32.21; tv += 1.3) {
    span(-73.38, -73.24, tv - 0.06, tv + 0.06, 1.25, 3.35, C.metalDark);
  }
  // Sloped cream-tan corrugated canopy awning projecting west over ticket windows
  profileV([
    [-75.1, 3.45],
    [-73.28, 3.45],
    [-73.28, 4.35],
    [-75.1, 3.65],
  ], 26.5, 32.7, C.awning);
  for (let av = 27.0; av <= 32.2; av += 0.85) {
    barUY(av, 0.14, -75.05, 3.68, -73.30, 4.36, 0.07, C.awningStripe);
  }
  // Digital Marquee Sign Board on NW upper corner of Box Office facing 7th St Plaza
  span(-73.44, -73.24, 26.1, 29.8, 4.55, 5.65, C.metalDark);
  span(-73.48, -73.42, 26.25, 29.65, 4.70, 5.50, C.spartanBlue, 0.8);
  span(-73.50, -73.47, 26.4, 29.5, 5.28, 5.42, C.spartanGold, 0.8);

  // South Elevated Concourse Promenade along Paseo de San Carlos (u in [-60.2, -10.5], v in [+25.9, +33.3])
  span(-60.2, -10.5, 25.9, 33.3, -0.8, 3.2, C.terracotta);
  span(-60.2, -10.5, 25.9, 33.3, 3.2, 5.8, C.concrete);
  span(-60.1, -10.6, 26.1, 32.5, 5.75, 5.90, C.paving);
  // Pierced upper concrete parapet along South promenade edge (v = 32.5..33.3, y = 5.8..8.0)
  span(-60.2, -10.5, 32.5, 33.3, 5.8, 6.35, C.concrete);
  span(-60.2, -10.5, 32.5, 33.3, 7.55, 8.05, C.concrete);
  span(-60.26, -10.44, 32.44, 33.36, 8.05, 8.26, C.concreteLight);
  for (let pu = -60.2; pu <= -10.5; pu += 5.5) {
    span(pu, Math.min(pu + 1.35, -10.5), 32.5, 33.3, 6.35, 7.55, C.concrete);
  }
  // Inner parapet along the South staircase side (v = 25.9..26.5) with matching piers
  span(-60.2, -26.0, 25.9, 26.5, 5.8, 6.55, C.concrete);
  span(-60.2, -26.0, 25.9, 26.5, 7.55, 7.95, C.concrete);
  for (let pu = -60.2; pu <= -26.0; pu += 5.5) {
    span(pu, Math.min(pu + 1.2, -26.0), 25.9, 26.5, 6.55, 7.55, C.concrete);
  }
  // Ground-level Paseo facade pilasters & recessed exit bays along SW promenade (v = +33.3)
  for (let su = -56.0; su <= -16.0; su += 8.0) {
    span(su - 0.45, su + 0.45, 33.24, 33.44, -0.8, 8.05, C.concreteLight);
    span(su + 1.4, su + 6.4, 33.22, 33.36, 0.2, 3.0, C.glass, 0.65);
    span(su + 1.3, su + 6.5, 33.24, 33.40, 3.0, 3.22, C.concreteDark);
  }

  // =========================================================================
  // 4. MAIN SUNKEN-BOWL ARENA PODIUM, CHAMFERED CONCOURSE & SIDE WINGS
  //    (u in [-28.3, +77.9], v in [-37.0, +33.3], y in [-0.8, 11.4])
  // =========================================================================
  // Chamfered main arena lower concourse drum (matches w973338163 chamfered corners cleanly)
  const arenaPodiumUV = [
    [-28.3, -17.2],
    [-15.1, -30.2],
    [67.1, -30.2],
    [67.1, 26.0],
    [-15.7, 26.0],
    [-28.3, 14.2],
  ];
  prismUV(arenaPodiumUV, -0.8, 2.6, C.terracotta);
  prismUV(arenaPodiumUV, 2.6, 11.1, C.concrete);

  // Chamfered West concourse cornice overhang & parapet following the exact 45° podium geometry!
  const podiumCorniceUV = [
    [-28.7, -17.4],
    [-15.1, -30.6],
    [-14.5, -30.6],
    [-14.5, 26.4],
    [-15.7, 26.4],
    [-28.7, 14.4],
  ];
  prismUV(podiumCorniceUV, 10.65, 11.38, C.concrete);
  prismUV(podiumCorniceUV, 11.38, 11.62, C.concreteLight);
  // Recessed light-grey concourse roof deck inside chamfered West apron
  const westDeckUV = [
    [-28.0, -16.9],
    [-15.3, -29.4],
    [-15.3, 25.2],
    [-28.0, 13.9],
  ];
  prismUV(westDeckUV, 11.20, 11.32, C.roofMembrane);
  // 5 dark rooftop light/vent curbs on the West concourse apron (seen clearly in naip_aerial.jpg)
  for (let kv = -14.0; kv <= 14.0; kv += 7.0) {
    span(-23.2, -21.2, kv - 0.9, kv + 0.9, 11.32, 11.95, C.concreteDark);
    span(-23.0, -21.4, kv - 0.75, kv + 0.75, 11.95, 12.08, C.metalDark);
  }

  // Glowing Upper West Arena Concourse Glass Lobby Portals (y = 7.6..10.45, v in [-16.0, +13.5])
  for (let i = 0; i < 6; i++) {
    const lv0 = -15.5 + i * 4.95, lv1 = lv0 + 3.85;
    span(-28.42, -28.26, lv0, lv1, 7.65, 10.35, C.glass, 1.0);
    span(-28.46, -28.30, lv0 - 0.08, lv1 + 0.08, 9.55, 9.68, C.metalDark);
    span(-28.46, -28.30, lv0 - 0.08, lv1 + 0.08, 10.32, 10.46, C.metalDark);
    for (const f of [0, 0.5, 1]) {
      const mv = lv0 + f * (lv1 - lv0);
      span(-28.46, -28.30, mv - 0.06, mv + 0.06, 7.65, 10.35, C.metalDark);
    }
  }
  // Subtle SJSU / Provident Credit Union Event Center fascia accent band above main concourse portals
  span(-28.76, -28.68, -12.5, 10.5, 10.90, 11.24, C.spartanBlue);

  // --- South Paseo de San Carlos Wing (u in [-10.5, +67.1], v in [+24.0, +33.3]) ---
  span(-10.5, 67.1, 24.0, 33.3, -0.8, 2.8, C.terracotta);
  span(-10.5, 67.1, 24.0, 33.3, 2.8, 7.35, C.concrete);
  // Crisp concrete gable end-wall closing West end of South terracotta wing cleanly into promenade
  profileU([
    [24.0, 7.25],
    [33.4, 7.25],
    [33.4, 8.05],
    [24.0, 11.55],
  ], -10.85, -10.35, C.concrete);
  for (let su = -8.0; su <= 64.0; su += 8.0) {
    span(su - 0.55, su + 0.55, 33.22, 33.52, -0.8, 7.45, C.concreteLight);
    if (su < 60.0) {
      span(su + 0.9, su + 7.1, 33.24, 33.38, 3.6, 6.25, C.glass, 0.85);
      span(su + 0.8, su + 7.2, 33.24, 33.48, 6.25, 6.50, C.concreteLight);
      span(su + 0.8, su + 7.2, 33.24, 33.44, 3.45, 3.62, C.concreteDark);
      span(su + 3.94, su + 4.06, 33.26, 33.40, 3.6, 6.25, C.metalDark);
      if (Math.round((su + 8) / 8) % 2 === 0) {
        span(su + 2.2, su + 5.8, 33.24, 33.38, 0.05, 2.55, C.glass, 0.75);
        span(su + 2.1, su + 5.9, 33.24, 33.42, 2.55, 2.75, C.metalDark);
      }
    }
  }
  // Long sweeping bright-terracotta clay-tile sloped roof along South Paseo flank
  profileU([
    [23.8, 7.25],
    [33.55, 7.25],
    [33.55, 7.52],
    [23.8, 11.55],
  ], -10.5, 67.2, C.tileRoof);
  for (let ru = -8.0; ru <= 64.0; ru += 8.0) {
    barVY(ru, 0.24, 23.9, 11.58, 33.45, 7.56, 0.16, C.tileRidge);
  }
  span(-10.65, 67.25, 33.35, 33.62, 7.05, 7.52, C.concreteLight);

  // --- North Service-Side Wing (u in [-10.8, +67.1], v in [-37.0, -27.5]) ---
  span(-10.8, 67.1, -37.0, -27.5, -0.8, 2.8, C.terracottaDark);
  span(-10.8, 67.1, -37.0, -27.5, 2.8, 7.35, C.concrete);
  profileU([
    [-37.1, 7.25],
    [-27.4, 7.25],
    [-27.4, 11.55],
    [-37.1, 7.52],
  ], -11.0, -10.5, C.concrete);
  for (let nu = -8.0; nu <= 64.0; nu += 8.0) {
    span(nu - 0.55, nu + 0.55, -37.22, -36.92, -0.8, 7.45, C.concreteLight);
    if (nu < 60.0) {
      span(nu + 1.0, nu + 7.0, -37.08, -36.94, 4.1, 6.1, C.glassClerestory, 0.45);
      span(nu + 0.9, nu + 7.1, -37.16, -36.94, 6.1, 6.36, C.concreteDark);
    }
  }
  profileU([
    [-37.2, 7.25],
    [-27.4, 7.25],
    [-27.4, 11.55],
    [-37.2, 7.52],
  ], -10.8, 67.2, C.tileNorth);
  for (let ru = -8.0; ru <= 64.0; ru += 8.0) {
    barVY(ru, 0.24, -37.1, 7.56, -27.5, 11.58, 0.16, C.terracottaDark);
  }
  span(-10.85, 67.25, -37.28, -37.0, 7.05, 7.52, C.concreteLight);

  // --- East Backstage & Loading Service Annex (exact OSM vertices v03..v11, u in [+67.1, +77.9]) ---
  const eastAnnexUV = [
    fpUV[3], fpUV[4], fpUV[5], fpUV[6], fpUV[7], fpUV[8], fpUV[9], fpUV[10], fpUV[11],
    [66.8, 33.3], [66.8, -37.0],
  ];
  prismUV(eastAnnexUV, -0.8, 2.4, C.terracottaDark);
  prismUV(eastAnnexUV, 2.4, 10.6, C.concrete);
  prismUV(eastAnnexUV, 10.6, 10.85, C.roofMembrane);
  span(77.4, 78.0, -7.8, 22.6, 10.6, 11.3, C.concreteLight);
  span(77.78, 77.98, -4.0, 14.0, 0.1, 4.4, C.metalDark);
  for (let lv = -3.0; lv <= 13.0; lv += 4.0) {
    span(77.82, 78.02, lv - 0.12, lv + 0.12, 0.1, 4.4, C.concreteDark);
  }
  span(77.80, 77.98, -2.0, 16.0, 6.2, 9.2, C.metalDark);
  for (let ly = 6.5; ly <= 8.9; ly += 0.55) {
    span(77.84, 78.04, -2.1, 16.1, ly - 0.06, ly + 0.06, C.concreteLight);
  }

  // =========================================================================
  // 5. UPPER CHAMFERED ARENA DRUM & ICONIC EXPOSED PRECAST CONCRETE X-TRUSS
  //    Widened to match sjsu_homepageEC.png breadth (v in [-27.8, +24.2], 8 bold ~4.6 m X-bays)
  // =========================================================================
  const uTrussW = -15.6;
  const uTrussE = 63.8;
  const vN = -27.8, vNT = -20.2; // North base & top chamfer edge (wider, matches photo silhouette)
  const vS = 24.2, vST = 16.6;   // South base & top chamfer edge
  const yBot = 11.3, yTop = 18.8;

  // Recessed shadowed travertine concrete core sitting behind the 3D concrete X-trusses
  // Warm shaded concrete color matches daytime photos (wiki_sjsu_ec.jpg / homepageEC.png)
  profileU([
    [vN + 0.45, yBot],
    [vS - 0.45, yBot],
    [vST + 0.1, yTop],
    [vNT - 0.1, yTop],
  ], uTrussW + 0.58, uTrussE - 0.58, C.trussBack);

  // Subtle recessed clerestory glow strip along lower half behind BOTH X-trusses (reads as shadow by day,
  // warmly backlights the dramatic concrete X-truss at Night)
  for (const [uFace, dir] of [[uTrussW + 0.52, -1], [uTrussE - 0.52, 1]]) {
    profileU([
      [vN + 2.2, yBot + 1.0],
      [vS - 2.2, yBot + 1.0],
      [vST - 0.8, yBot + 4.3],
      [vNT + 0.8, yBot + 4.3],
    ], uFace - (dir < 0 ? 0.06 : 0), uFace + (dir > 0 ? 0.06 : 0), C.trussBack, 0.55);
  }

  // Build the iconic 3D exposed precast concrete X-truss on BOTH West (7th St Plaza) & East faces!
  function buildConcreteXTruss(uMid) {
    const du = 1.02; // bold 1.0 m deep precast concrete truss casting crisp two-tone relief
    // Thick bottom horizontal concrete chord
    span(uMid - du / 2, uMid + du / 2, vN, vS, yBot, yBot + 1.05, C.concrete);
    span(uMid - du / 2 - 0.04, uMid + du / 2 + 0.04, vN - 0.05, vS + 0.05, yBot + 0.98, yBot + 1.15, C.concreteLight);
    // Thick top horizontal concrete chord
    span(uMid - du / 2, uMid + du / 2, vNT - 0.25, vST + 0.25, yTop - 0.98, yTop + 0.15, C.concrete);
    span(uMid - du / 2 - 0.04, uMid + du / 2 + 0.04, vNT - 0.30, vST + 0.30, yTop + 0.10, yTop + 0.30, C.concreteLight);

    // 45° chamfered end chords (North and South shoulders)
    barVY(uMid, du + 0.08, vN + 0.2, yBot + 0.3, vNT, yTop - 0.15, 1.12, C.concrete);
    barVY(uMid, du + 0.08, vS - 0.2, yBot + 0.3, vST, yTop - 0.15, 1.12, C.concrete);

    // End-triangle internal vertical & diagonal bracing struts
    const vMidN = (vN + vNT) / 2;
    const yMidN = (yBot + yTop) / 2;
    span(uMid - du * 0.44, uMid + du * 0.44, vMidN - 0.28, vMidN + 0.28, yBot + 0.9, yMidN + 0.25, C.concrete);
    barVY(uMid, du * 0.86, vMidN, yBot + 1.0, vNT, yTop - 0.8, 0.56, C.concrete);

    const vMidS = (vS + vST) / 2;
    const yMidS = (yBot + yTop) / 2;
    span(uMid - du * 0.44, uMid + du * 0.44, vMidS - 0.28, vMidS + 0.28, yBot + 0.9, yMidS + 0.25, C.concrete);
    barVY(uMid, du * 0.86, vMidS, yBot + 1.0, vST, yTop - 0.8, 0.56, C.concrete);

    // 8 bold square-proportioned X-truss bays across vNT..vST (v in [-20.2, +16.6], 4.60 m wide × 5.7 m tall)
    const bays = 8;
    const bayW = (vST - vNT) / bays;
    for (let i = 0; i <= bays; i++) {
      const bv = vNT + i * bayW;
      span(uMid - du * 0.44, uMid + du * 0.44, bv - 0.28, bv + 0.28, yBot + 0.95, yTop - 0.88, C.concrete);
      if (i < bays) {
        const bvNext = bv + bayW;
        barVY(uMid, du * 0.84, bv + 0.16, yBot + 0.95, bvNext - 0.16, yTop - 0.88, 0.58, C.concrete);
        barVY(uMid, du * 0.84, bv + 0.16, yTop - 0.88, bvNext - 0.16, yBot + 0.95, 0.58, C.concrete);
      }
    }
  }
  buildConcreteXTruss(uTrussW);
  buildConcreteXTruss(uTrussE);

  // North & South 45°-chamfered upper concrete roof cheeks + rhythmic structural bents/ribs
  profileU([
    [vN, yBot],
    [vN + 0.58, yBot],
    [vNT + 0.58, yTop],
    [vNT, yTop],
  ], uTrussW + 0.4, uTrussE - 0.4, C.concrete);
  profileU([
    [vS - 0.58, yBot],
    [vS, yBot],
    [vST, yTop],
    [vST - 0.58, yTop],
  ], uTrussW + 0.4, uTrussE - 0.4, C.concrete);

  for (let ru = -8.0; ru <= 56.0; ru += 8.0) {
    barVY(ru, 0.72, vN - 0.05, yBot + 0.1, vNT - 0.05, yTop + 0.1, 0.55, C.concreteLight);
    barVY(ru, 0.72, vS + 0.05, yBot + 0.1, vST + 0.05, yTop + 0.1, 0.55, C.concreteLight);
    span(ru - 0.25, ru + 0.25, vNT + 0.2, vST - 0.2, yTop + 0.02, yTop + 0.16, C.concrete);
  }
  // Recessed continuous upper arena clerestory vent strips along both sloped eaves
  span(uTrussW + 1.2, uTrussE - 1.2, vN - 0.04, vN + 0.20, yBot + 0.35, yBot + 1.05, C.glassClerestory, 0.4);
  span(uTrussW + 1.2, uTrussE - 1.2, vS - 0.20, vS + 0.04, yBot + 0.35, yBot + 1.05, C.glassClerestory, 0.4);

  // =========================================================================
  // 6. FLAT ARENA ROOF MEMBRANE, 4 CORNER PENTHOUSE TOWERS & VENT CURBS
  // =========================================================================
  span(uTrussW + 0.45, uTrussE - 0.45, vNT, vST, yTop - 0.12, yTop + 0.04, C.roofMembrane);
  span(uTrussW - 0.3, uTrussE + 0.3, vNT - 0.25, vNT + 0.45, yTop, yTop + 0.55, C.concrete);
  span(uTrussW - 0.3, uTrussE + 0.3, vST - 0.45, vST + 0.25, yTop, yTop + 0.55, C.concrete);

  // Four corner rooftop concrete mechanical / stair penthouse towers
  const penthouses = [
    [-13.8, -7.0, -19.2, -13.4], // NW tower (left roof tower in sjsu_homepageEC.png)
    [-13.8, -7.0, 9.8, 15.6],    // SW tower (right roof tower in sjsu_homepageEC.png)
    [55.0, 61.8, -19.2, -13.4],  // NE tower
    [55.0, 61.8, 9.8, 15.6],     // SE tower
  ];
  for (const [pu0, pu1, pv0, pv1] of penthouses) {
    const pTop = yTop + 3.6;
    span(pu0, pu1, pv0, pv1, yTop - 0.1, pTop, C.concrete);
    span(pu0 - 0.12, pu1 + 0.12, pv0 - 0.12, pv1 + 0.12, pTop, pTop + 0.24, C.concreteLight);
    span(pu0 + 0.3, pu1 - 0.3, pv0 + 0.3, pv1 - 0.3, pTop + 0.08, pTop + 0.28, C.roofMembrane);
    const uLouv = pu0 < 0 ? pu0 - 0.05 : pu1 - 0.04;
    span(uLouv, uLouv + 0.09, pv0 + 1.1, pv1 - 1.1, yTop + 1.0, pTop - 0.5, C.metalDark);
    for (let lv = pv0 + 1.7; lv < pv1 - 1.2; lv += 0.9) {
      span(uLouv - 0.02, uLouv + 0.11, lv - 0.08, lv + 0.08, yTop + 1.0, pTop - 0.5, C.concreteLight);
    }
  }

  // 2×5 grid of 10 rooftop exhaust/skylight curbs across center membrane (matching naip_aerial.jpg)
  for (let row = 0; row < 2; row++) {
    const cv = row === 0 ? -7.2 : 4.2;
    for (let col = 0; col < 5; col++) {
      const cu = -2.0 + col * 13.0;
      span(cu - 1.1, cu + 1.1, cv - 1.0, cv + 1.0, yTop + 0.02, yTop + 0.85, C.concreteDark);
      span(cu - 1.2, cu + 1.2, cv - 1.1, cv + 1.1, yTop + 0.85, yTop + 1.02, C.concreteLight);
    }
  }

  walk.box(uTrussW, uTrussE, vN, vS, yBot, yTop); // the arena drum

  // Merge all geometry parts into a single non-indexed BufferGeometry (1 draw call)
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;
  walk.install(mesh);
  mesh.userData.collide = []; // the blocks above stop the player, not the outline on the map
  return mesh;
}

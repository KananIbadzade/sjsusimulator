// landmarks/cefcu_stadium.js: CEFCU Stadium (w503822366) & Spartan Athletics Center (w1077880724).
// Researched from real photos (Wikimedia CEFCU aerial + Forell/Elsesser 2023 SAC gallery + SJSU FDO):
// - Shared stadium frame aligned to the exact OSM pitch center (1143.95, 1711.62) & orientation (30.8 deg).
// - cefcuStadium (w503822366): terrain-draped FieldTurf with alternating 5-yd stripes, white lines & hashes,
//   Spartan Blue endzones with gold bars, midfield shield, yellow NCAA goalposts, blue sideline wall, curved
//   West grandstand bowl with Spartan Blue VIP center sections & exterior concourse arcade piers, iconic West
//   Press Box & luxury suites with continuous segmented gold roof and glowing night windows, two-tier South
//   grandstand + secondary video board, seamless SW/NW curved corner bowls, North bleachers + giant 2020
//   CEFCU Stadium video scoreboard, and 4 West floodlight towers.
// - spartanAthletics (w1077880724): 2023 HOK/Webcor 2-story East facility matching the exact 26-pt curved
//   footprint — Spartan Blue field wall, prominent sloped green grass berm, raised concrete Spartan Patios
//   with umbrellas & patio lights, fine striated grey precast ground floor, projecting central Spartan Gold
//   midfield club box with blue header & glowing lounge glass, flanking 2nd-floor glass wings with balconies
//   & gold-soffit slatted cantilevered eaves, sculpted Spartan Gold East entrance portal, and 4 East light towers.

// Exact stadium coordinate frame derived from data/sjsu.json CEFCU football pitch corners.
// +U = West -> East across field; +V = North -> South along field.
const PCX = 1143.95;
const PCZ = 1711.62;
const UX = 0.8589;
const UZ = -0.5121;
const VX = 0.5121;
const VZ = 0.8589;
const ROT_Y = -Math.atan2(UZ, UX); // maps local +X -> +U, local +Z -> +V

function toUV(wx, wz) {
  const rx = wx - PCX;
  const rz = wz - PCZ;
  return [rx * UX + rz * UZ, rx * VX + rz * VZ];
}

function makeBuilders(THREE, heightAt, y0, paint) {
  const parts = [];
  const gY = (u, v) => heightAt(PCX + u * UX + v * VX, PCZ + u * UZ + v * VZ) - y0;

  const push = (g, col, glow = 0) => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    if (!ng.attributes.normal) ng.computeVertexNormals();
    parts.push(paint(ng, col, glow));
  };

  // Axis-aligned box in local stadium (u, y, v) coordinates.
  const span = (u0, u1, v0, v1, yb, yt, col, glow = 0) => {
    const du = u1 - u0, dv = v1 - v0, dy = yt - yb;
    if (du <= 0.002 || dv <= 0.002 || dy <= 0.002) return;
    push(new THREE.BoxGeometry(du, dy, dv).translate((u0 + u1) * 0.5, (yb + yt) * 0.5, (v0 + v1) * 0.5), col, glow);
  };

  // Oriented box centered at (cu, cy, cv) rotated around Y by rot (rad).
  const obb = (w, h, d, cu, cy, cv, rot, col, glow = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rot) g.rotateY(rot);
    g.translate(cu, cy, cv);
    push(g, col, glow);
  };

  // Vertical extruded polygon in (u, v) from yb to yt.
  const prismUV = (pts, yb, yt, col, glow = 0) => {
    if (pts.length < 3 || yt - yb <= 0.002) return;
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yt - yb, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yb, 0);
    push(g, col, glow);
  };

  // Quad ribbon / patch from 4 3D points (CCW when viewed from front).
  const addQuad = (p0, p1, p2, p3, col, glow = 0) => {
    const pos = new Float32Array([
      p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
      p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2],
    ]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.computeVertexNormals();
    push(g, col, glow);
  };

  // Terrain-draped subdivided grid patch in (u0..u1, v0..v1) lifted cleanly above ground.
  const drapedRect = (u0, u1, v0, v1, nu, nv, lift, col, glow = 0) => {
    const pos = [];
    for (let j = 0; j < nv; j++) {
      const va = v0 + (j / nv) * (v1 - v0);
      const vb = v0 + ((j + 1) / nv) * (v1 - v0);
      for (let i = 0; i < nu; i++) {
        const ua = u0 + (i / nu) * (u1 - u0);
        const ub = u0 + ((i + 1) / nu) * (u1 - u0);
        const y00 = gY(ua, va) + lift;
        const y01 = gY(ua, vb) + lift;
        const y11 = gY(ub, vb) + lift;
        const y10 = gY(ub, va) + lift;
        pos.push(
          ua, y00, va, ua, y01, vb, ub, y11, vb,
          ua, y00, va, ub, y11, vb, ub, y10, va,
        );
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    push(g, col, glow);
  };

  // Draped convex polygon fan (for clean midfield diamond/shield emblem).
  const drapedPoly = (pts, lift, col, glow = 0) => {
    const cu = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cv = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const cy = gY(cu, cv) + lift;
    const pos = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      pos.push(cu, cy, cv, b[0], gY(b[0], b[1]) + lift, b[1], a[0], gY(a[0], a[1]) + lift, a[1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    push(g, col, glow);
  };

  // Stadium floodlight tower at (u, v) facing inward (+U if faceEast, -U if West-facing).
  const addLightTower = (u, v, baseY, topY, faceEast, C) => {
    const h = topY - baseY;
    push(new THREE.CylinderGeometry(0.28, 0.52, h, 8).translate(u, baseY + h * 0.5, v), C.steelMast);
    push(new THREE.CylinderGeometry(0.85, 0.95, 2.6, 8).translate(u, baseY + 0.5, v), C.concreteDark);
    const dir = faceEast ? 1 : -1;
    // Steel crossbar rack frame
    span(u - 0.35, u + 0.35, v - 4.1, v + 4.1, topY - 2.7, topY - 2.3, C.steelDark);
    span(u - 0.35, u + 0.35, v - 4.1, v + 4.1, topY - 0.4, topY, C.steelDark);
    for (const dv of [-3.8, 0, 3.8]) {
      span(u - 0.25, u + 0.25, v + dv - 0.16, v + dv + 0.16, topY - 2.9, topY + 0.15, C.steelDark);
    }
    span(u + (dir > 0 ? -0.46 : 0.06), u + (dir > 0 ? -0.06 : 0.46), v - 3.9, v + 3.9, topY - 2.6, topY - 0.1, C.steelDark);
    // Glowing LED floodlight bank (2 rows x 4 pods, glow = 1.0 at night)
    const fx = u + dir * 0.24;
    for (let row = 0; row < 2; row++) {
      const ly = topY - 2.1 + row * 1.18;
      for (let k = -1.5; k <= 1.5; k += 1) {
        const lv = v + k * 1.9;
        span(fx - 0.15, fx + 0.15, lv - 0.74, lv + 0.74, ly - 0.44, ly + 0.44, C.floodGlow, 1.0);
      }
    }
  };

  return { parts, gY, push, span, obb, prismUV, addQuad, drapedRect, drapedPoly, addLightTower };
}

const COLORS = {
  spartanBlue: '#0055a2',
  spartanBlueDark: '#003c75',
  spartanBlueSeat: '#1760ad',
  spartanBlueRiser: '#0c3f75',
  spartanGold: '#ebb014',
  spartanGoldBright: '#f5c018',
  pressRoofGold: '#d1a247',
  pressRoofRib: '#8c692a',
  turfA: '#4e8a3c',
  turfB: '#5a9945',
  turfApron: '#437434',
  trackApron: '#8f959b',
  lineWhite: '#f3f5f0',
  goalYellow: '#f5c71a',
  concrete: '#d4cfc5',
  concreteMid: '#beb9af',
  concreteDark: '#9a978f',
  bleacherSilver: '#c7ccd1',
  bleacherRiser: '#7d858d',
  aisleDark: '#5e666e',
  tunnelDark: '#262d35',
  pressGlass: '#354f64',
  sacPanelA: '#cfd4da',
  sacPanelB: '#bcc2ca',
  sacPanelC: '#dde1e6',
  sacRoof: '#9ba2aa',
  sacCoping: '#e4e7eb',
  sacGlass: '#3c596c',
  sacGlassWarm: '#47687c',
  mullion: '#37414b',
  railSilver: '#d8dde2',
  bermGrass: '#548e3a',
  bermMulch: '#8c7252',
  patioDeck: '#d6d2c9',
  woodSeat: '#8f6b47',
  umbrellaWhite: '#f1f2ee',
  steelMast: '#9ba3ab',
  steelDark: '#3c454f',
  boardFrame: '#28303a',
  boardScreen: '#155ea8',
  floodGlow: '#fff7de',
  warmSconce: '#ffe4a8',
};

// ============================================================================
// EXPORT 1: CEFCU STADIUM BOWL, WEST PRESS BOX, SCOREBOARDS & FOOTBALL FIELD
// Replaces OSM w503822366 (West/South/North grandstand bowl)
// ============================================================================
export default function cefcuStadium({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const y0 = building.base;
  const B = makeBuilders(THREE, heightAt, y0, paint);
  const { parts, gY, push, span, obb, addQuad, drapedRect, drapedPoly, addLightTower } = B;
  const C = COLORS;

  // --------------------------------------------------------------------------
  // 1. TERRAIN-DRAPED FOOTBALL FIELD (zero terrain poke-through!)
  // Subdivided to ~4.8 m cells matching terrain lattice, lifted 0.26..0.33 m
  // --------------------------------------------------------------------------
  drapedRect(-33.5, 32.8, -61.5, 61.5, 12, 18, 0.16, C.trackApron);
  drapedRect(-27.2, 27.2, -57.2, 57.2, 10, 16, 0.20, C.turfApron);

  // White boundary border (sidelines & end lines)
  drapedRect(-25.8, -24.38, -56.0, 56.0, 1, 20, 0.295, C.lineWhite);
  drapedRect(24.38, 25.8, -56.0, 56.0, 1, 20, 0.295, C.lineWhite);
  drapedRect(-25.8, 25.8, -56.0, -54.86, 10, 1, 0.295, C.lineWhite);
  drapedRect(-25.8, 25.8, 54.86, 56.0, 10, 1, 0.295, C.lineWhite);

  // 20 alternating 5-yard FieldTurf stripes (-45.72 .. +45.72)
  const yd5 = 4.572;
  for (let s = 0; s < 20; s++) {
    const va = -45.72 + s * yd5;
    const vb = va + yd5;
    drapedRect(-24.38, 24.38, va, vb, 10, 1, 0.28, s % 2 === 0 ? C.turfA : C.turfB);
  }

  // Spartan Blue North & South End Zones
  drapedRect(-24.38, 24.38, -54.86, -45.72, 10, 2, 0.285, C.spartanBlue);
  drapedRect(-24.38, 24.38, 45.72, 54.86, 10, 2, 0.285, C.spartanBlue);

  // Stylized Spartan Gold end-zone accent lettering bars
  for (const ezV of [-50.29, 50.29]) {
    for (let k = -4; k <= 4; k++) {
      const cu = k * 3.8;
      drapedRect(cu - 1.15, cu + 1.15, ezV - 1.9, ezV + 1.9, 1, 1, 0.305, C.spartanGold);
    }
    drapedRect(-22.5, 22.5, ezV - 3.3, ezV - 2.95, 10, 1, 0.30, C.spartanGold);
    drapedRect(-22.5, 22.5, ezV + 2.95, ezV + 3.3, 10, 1, 0.30, C.spartanGold);
  }

  // White 5-yard lines (21 lines from -45.72 to +45.72)
  for (let s = 0; s <= 20; s++) {
    const lv = -45.72 + s * yd5;
    const hw = s === 0 || s === 10 || s === 20 ? 0.22 : 0.13;
    drapedRect(-24.38, 24.38, lv - hw, lv + hw, 10, 1, 0.31, C.lineWhite);
  }

  // NCAA hash marks & yard-number tick bars
  for (let s = 1; s < 20; s++) {
    const lv = -45.72 + s * yd5;
    for (const hu of [-6.1, 6.1]) {
      drapedRect(hu - 0.45, hu + 0.45, lv - 0.9, lv + 0.9, 1, 1, 0.31, C.lineWhite);
    }
    if (s % 2 === 0 && s !== 10) {
      for (const nu of [-16.2, 16.2]) {
        drapedRect(nu - 0.85, nu + 0.85, lv - 0.45, lv + 0.45, 1, 1, 0.31, C.lineWhite);
      }
    }
  }

  // Crisp octagonal Spartan Blue & Gold midfield crest emblem at (0, 0)
  const makeOct = (ru, rv) => [
    [ru, 0], [ru * 0.72, rv * 0.72], [0, rv], [-ru * 0.72, rv * 0.72],
    [-ru, 0], [-ru * 0.72, -rv * 0.72], [0, -rv], [ru * 0.72, -rv * 0.72],
  ];
  drapedPoly(makeOct(7.4, 5.4), 0.32, C.lineWhite);
  drapedPoly(makeOct(6.7, 4.8), 0.33, C.spartanBlue);
  drapedPoly(makeOct(4.8, 3.3), 0.34, C.spartanGold);
  drapedPoly(makeOct(2.5, 1.7), 0.35, C.spartanBlue);

  // Yellow NCAA Goalposts at North (v = -54.86) and South (v = +54.86) end lines
  for (const sgn of [-1, 1]) {
    const gv = sgn * 54.86;
    const gy = gY(0, gv) + 0.25;
    push(new THREE.CylinderGeometry(0.24, 0.26, 2.2, 8).translate(0, gy + 1.1, gv + sgn * 1.45), C.spartanBlue);
    push(new THREE.CylinderGeometry(0.11, 0.12, 3.1, 6).translate(0, gy + 1.55, gv + sgn * 1.45), C.goalYellow);
    span(-0.11, 0.11, Math.min(gv, gv + sgn * 1.45), Math.max(gv, gv + sgn * 1.45), gy + 2.95, gy + 3.17, C.goalYellow);
    span(-2.85, 2.85, gv - 0.11, gv + 0.11, gy + 2.95, gy + 3.17, C.goalYellow);
    for (const ux of [-2.82, 2.82]) {
      push(new THREE.CylinderGeometry(0.085, 0.095, 8.8, 6).translate(ux, gy + 7.45, gv), C.goalYellow);
    }
  }

  // West, North, and South Spartan Blue field perimeter walls + West team benches
  for (let j = 0; j < 10; j++) {
    const va = -57 + j * 11.4, vb = va + 11.4;
    const gy = Math.min(gY(-33.0, va), gY(-33.0, vb));
    span(-33.6, -32.8, va, vb, gy - 0.6, gy + 1.65, C.spartanBlue);
    span(-33.65, -32.72, va, vb, gy + 1.65, gy + 1.88, C.spartanGold);
  }
  for (let i = 0; i < 6; i++) {
    const ua = -28 + i * 9.6, ub = ua + 9.6;
    const gyN = Math.min(gY(ua, -61.2), gY(ub, -61.2));
    span(ua, ub, -62.0, -61.2, gyN - 0.6, gyN + 1.65, C.spartanBlue);
    span(ua, ub, -62.05, -61.15, gyN + 1.65, gyN + 1.88, C.spartanGold);
    const gyS = Math.min(gY(ua, 61.2), gY(ub, 61.2));
    span(ua, ub, 61.2, 62.0, gyS - 0.6, gyS + 1.65, C.spartanBlue);
    span(ua, ub, 61.15, 62.05, gyS + 1.65, gyS + 1.88, C.spartanGold);
  }
  for (const bv of [-24, -12, 12, 24]) {
    const gy = gY(-29.2, bv) + 0.22;
    span(-29.6, -28.8, bv - 3.8, bv + 3.8, gy + 0.45, gy + 0.58, C.lineWhite);
    for (const lv of [-3.2, 0, 3.2]) {
      span(-29.5, -28.9, bv + lv - 0.08, bv + lv + 0.08, gy, gy + 0.46, C.aisleDark);
    }
  }

  // --------------------------------------------------------------------------
  // 2. WEST MAIN GRANDSTAND BOWL (curved concrete + blue VIP center + exterior arcade)
  // Matches exact curved OSM w503822366 West arc: u = -33.6 .. -81.1, v = -57 .. +57
  // --------------------------------------------------------------------------
  const westOuterU = (v) => {
    const t = Math.max(-1, Math.min(1, v / 58.0));
    return -81.0 + 5.6 * t * t;
  };
  const westInnerU = -33.6;

  const wSegs = 10;
  const wTiers = 18;
  const wBaseY = -0.35;
  const wTopY = 15.8;

  for (let s = 0; s < wSegs; s++) {
    const va = -57.0 + (s / wSegs) * 114.0;
    const vb = -57.0 + ((s + 1) / wSegs) * 114.0;
    const vMid = (va + vb) * 0.5;
    const isBlueCenter = Math.abs(vMid) < 23.0;
    const treadCol = isBlueCenter ? C.spartanBlueSeat : C.bleacherSilver;
    const riserCol = isBlueCenter ? C.spartanBlueRiser : C.bleacherRiser;

    const uOutA = westOuterU(va);
    const uOutB = westOuterU(vb);

    for (let t = 0; t < wTiers; t++) {
      const f0 = t / wTiers;
      const f1 = (t + 1) / wTiers;
      const isWalk = t === 8;
      const y0t = wBaseY + f0 * (wTopY - wBaseY);
      const y1t = isWalk ? y0t + 0.35 : wBaseY + f1 * (wTopY - wBaseY);

      const uA0 = westInnerU + f0 * (uOutA - westInnerU);
      const uA1 = westInnerU + f1 * (uOutA - westInnerU);
      const uB0 = westInnerU + f0 * (uOutB - westInnerU);
      const uB1 = westInnerU + f1 * (uOutB - westInnerU);

      // Vertical riser facing East (+U)
      addQuad(
        [uA0, y0t, va], [uA0, y1t, va], [uB0, y1t, vb], [uB0, y0t, vb],
        isWalk ? C.concreteDark : riserCol,
      );
      // Horizontal bench/walkway tread facing Up (+Y)
      addQuad(
        [uA1, y1t, va], [uB1, y1t, vb], [uB0, y1t, vb], [uA0, y1t, va],
        isWalk ? C.aisleDark : treadCol,
      );
    }

    // Enclosed curved outer West facade wall facing S 7th Street (sunk -1.5 m)
    const backTopY = wTopY + 1.2;
    addQuad(
      [uOutA, -1.5, va], [uOutB, -1.5, vb], [uOutB, backTopY, vb], [uOutA, backTopY, va],
      C.concrete,
    );
    // Mid-level horizontal concrete concourse stringcourse proud on West exterior
    addQuad(
      [uOutA - 0.3, 6.2, va], [uOutB - 0.3, 6.2, vb], [uOutB - 0.3, 7.2, vb], [uOutA - 0.3, 7.2, va],
      C.concreteDark,
    );
    // Framed lower concourse arcade opening on West exterior (with warm recessed entry glow at night!)
    addQuad(
      [uOutA - 0.08, 0.2, va + 1.5], [uOutB - 0.08, 0.2, vb - 1.5],
      [uOutB - 0.08, 5.2, vb - 1.5], [uOutA - 0.08, 5.2, va + 1.5],
      C.tunnelDark,
    );
    // Subtle arched concrete spandrel header above each exterior arcade bay
    addQuad(
      [uOutA - 0.14, 4.9, va + 1.2], [uOutB - 0.14, 4.9, vb - 1.2],
      [uOutB - 0.14, 6.2, vb - 1.2], [uOutA - 0.14, 6.2, va + 1.2],
      C.concreteMid,
    );
    // Upper concourse exterior recessed window / louver band (subtle night glow!)
    addQuad(
      [uOutA - 0.1, 8.2, va + 1.6], [uOutB - 0.1, 8.2, vb - 1.6],
      [uOutB - 0.1, 11.4, vb - 1.6], [uOutA - 0.1, 11.4, va + 1.6],
      C.pressGlass, 0.32,
    );
    // Upper rear concourse parapet cap
    addQuad(
      [uOutA - 0.4, backTopY, va], [uOutB - 0.4, backTopY, vb],
      [uOutB + 0.6, backTopY, vb], [uOutA + 0.6, backTopY, va],
      C.concreteMid,
    );
    // Inner low retaining wall below first tier down into sunken terrain
    addQuad(
      [westInnerU, -2.2, va], [westInnerU, wBaseY, va], [westInnerU, wBaseY, vb], [westInnerU, -2.2, vb],
      C.concreteDark,
    );
  }

  // Radial concrete stair aisles & exterior projecting concourse columns along West grandstand
  for (let s = 0; s <= wSegs; s++) {
    const v = -57.0 + (s / wSegs) * 114.0;
    const uOut = westOuterU(v);
    span(uOut - 1.0, uOut + 0.5, v - 0.65, v + 0.65, -1.5, wTopY + 1.3, C.concreteMid);
    if (s > 0 && s < wSegs) {
      const len = Math.hypot(uOut - westInnerU, wTopY - wBaseY);
      const pitch = Math.atan2(wTopY - wBaseY, westInnerU - uOut);
      const g = new THREE.BoxGeometry(len, 0.28, 1.35);
      g.rotateZ(-pitch);
      g.translate((westInnerU + uOut) * 0.5, (wBaseY + wTopY) * 0.5 + 0.22, v);
      push(g, C.aisleDark);
    }
  }

  // Dark concourse vomitory portals at mid-bowl along West grandstand (with warm night light inside!)
  for (const vv of [-39, -22, 0, 22, 39]) {
    const uMid = westInnerU + (8 / wTiers) * (westOuterU(vv) - westInnerU);
    const yMid = wBaseY + (8 / wTiers) * (wTopY - wBaseY);
    span(uMid - 1.2, uMid + 0.2, vv - 2.0, vv + 2.0, yMid + 0.2, yMid + 2.8, C.tunnelDark);
    span(uMid - 0.2, uMid + 0.25, vv - 1.4, vv + 1.4, yMid + 2.35, yMid + 2.65, C.warmSconce, 0.72);
    span(uMid - 1.3, uMid + 0.35, vv - 2.3, vv + 2.3, yMid + 2.75, yMid + 3.12, C.spartanBlue);
  }

  // West grandstand North & South end cheek walls (cleanly enclosed)
  for (const sgn of [-1, 1]) {
    const ev = sgn * 57.0;
    const uOut = westOuterU(ev);
    const shape = new THREE.Shape();
    shape.moveTo(westInnerU, -1.8);
    shape.lineTo(uOut, -1.8);
    shape.lineTo(uOut, wTopY + 1.2);
    shape.lineTo(westInnerU, wBaseY);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, sgn > 0 ? ev - 0.9 : ev);
    push(g, C.concrete);
  }

  // --------------------------------------------------------------------------
  // 3. ICONIC WEST PRESS BOX, LUXURY SUITES & SMOOTH SEGMENTED GOLD ROOF
  // Matches cefcu-aerial.jpg bottom: continuous curved roof bays with zero sawtooth notches!
  // --------------------------------------------------------------------------
  const pbSegs = 7;
  const pbV0 = -47.5;
  const pbV1 = 47.5;
  const pbFloorY = 16.4;
  const pbRoofY = 23.0;

  for (let i = 0; i < pbSegs; i++) {
    const va = pbV0 + (i / pbSegs) * (pbV1 - pbV0);
    const vb = pbV0 + ((i + 1) / pbSegs) * (pbV1 - pbV0);
    const vMid = (va + vb) * 0.5;
    const uBackA = westOuterU(va), uBackB = westOuterU(vb);
    const uBack = (uBackA + uBackB) * 0.5;
    const uFrontA = uBackA + 14.0, uFrontB = uBackB + 14.0;
    const uFront = (uFrontA + uFrontB) * 0.5;
    const bayLen = vb - va;
    const rot = Math.atan2(uBackB - uBackA, bayLen);
    const cu = (uBack + uFront) * 0.5;

    // Lower structural support deck & enclosed Press Box core
    obb(13.2, 1.4, bayLen + 0.15, cu, pbFloorY + 0.7, vMid, rot, C.concreteMid);
    obb(10.8, 4.9, bayLen + 0.12, cu - 1.1, pbFloorY + 3.85, vMid, rot, C.concrete);

    // Panoramic 2-tier Press Box & Luxury Suite glass facing East onto the field (GLOWS WARMLY AT NIGHT!)
    obb(0.35, 1.9, bayLen - 0.55, uFront - 2.35, pbFloorY + 2.55, vMid, rot, C.pressGlass, 0.88);
    obb(0.35, 2.0, bayLen - 0.55, uFront - 2.15, pbFloorY + 4.95, vMid, rot, C.pressGlass, 0.95);
    obb(0.55, 0.45, bayLen + 0.12, uFront - 2.1, pbFloorY + 3.72, vMid, rot, C.concrete);
    for (let m = -1; m <= 1; m++) {
      obb(0.42, 4.7, 0.22, uFront - 2.12, pbFloorY + 3.8, vMid + m * (bayLen * 0.28), rot, C.mullion);
    }

    // Iconic Spartan Blue front fascia & Spartan Gold accent stripe (overlapping cleanly at bay seams)
    obb(1.2, 1.45, bayLen + 0.22, uFront - 0.4, pbRoofY - 0.65, vMid, rot, C.spartanBlue);
    obb(1.3, 0.26, bayLen + 0.22, uFront - 0.35, pbRoofY - 1.42, vMid, rot, C.spartanGold);

    // Continuous curved segmented warm gold-ochre cantilevered roof (exact quads from va -> vb, zero notches!)
    const rTopF = pbRoofY + 0.62;
    const rTopB = pbRoofY - 0.22;
    const rBotF = rTopF - 0.48;
    const rBotB = rTopB - 0.48;
    // Top roof surface (+Y)
    addQuad(
      [uBackA - 0.8, rTopB, va], [uBackB - 0.8, rTopB, vb],
      [uFrontB + 0.4, rTopF, vb], [uFrontA + 0.4, rTopF, va],
      C.pressRoofGold,
    );
    // Roof front eave lip (+U)
    addQuad(
      [uFrontA + 0.4, rBotF, va], [uFrontA + 0.4, rTopF, va],
      [uFrontB + 0.4, rTopF, vb], [uFrontB + 0.4, rBotF, vb],
      C.spartanGold,
    );
    // Roof rear lip (-U)
    addQuad(
      [uBackB - 0.8, rBotB, vb], [uBackB - 0.8, rTopB, vb],
      [uBackA - 0.8, rTopB, va], [uBackA - 0.8, rBotB, va],
      C.pressRoofRib,
    );
    // Roof underside soffit (-Y)
    addQuad(
      [uFrontA + 0.4, rBotF, va], [uFrontB + 0.4, rBotF, vb],
      [uBackB - 0.8, rBotB, vb], [uBackA - 0.8, rBotB, va],
      C.concreteDark,
    );

    // Crisp structural bay divider rib sitting cleanly along exact curve chord
    const ribG = new THREE.BoxGeometry(15.2, 0.26, 0.32);
    ribG.rotateZ(0.056);
    ribG.translate((uBackA + uFrontA) * 0.5 - 0.2, (rTopB + rTopF) * 0.5 + 0.08, va);
    push(ribG, C.pressRoofRib);
    if (i === pbSegs - 1) {
      const ribEnd = new THREE.BoxGeometry(15.2, 0.26, 0.32);
      ribEnd.rotateZ(0.056);
      ribEnd.translate((uBackB + uFrontB) * 0.5 - 0.2, (rTopB + rTopF) * 0.5 + 0.08, vb);
      push(ribEnd, C.pressRoofRib);
    }

    // Exposed exterior structural piers & diagonal steel struts along 7th St rear edge
    for (const pv of [va + 1.5, vb - 1.5]) {
      const pu = westOuterU(pv);
      span(pu - 0.9, pu + 0.3, pv - 0.45, pv + 0.45, wTopY, pbRoofY - 0.2, C.concreteDark);
      const brace = new THREE.BoxGeometry(0.45, 7.8, 0.45);
      brace.rotateZ(-0.42);
      brace.translate(pu + 1.6, pbFloorY - 2.2, pv);
      push(brace, C.steelDark);
    }
  }

  // --------------------------------------------------------------------------
  // 4. SOUTH END ZONE TWO-TIER GRANDSTAND + SEAMLESS SW/NW CURVED CORNERS
  // --------------------------------------------------------------------------
  const buildLinearStands = (u0, u1, vFront, vBack, yStart, yEnd, tiers, aisleCount, faceNorth, colTread) => {
    const dir = faceNorth ? -1 : 1;
    const depth = vBack - vFront;
    for (let t = 0; t < tiers; t++) {
      const f0 = t / tiers, f1 = (t + 1) / tiers;
      const va = vFront + f0 * depth;
      const vb = vFront + f1 * depth;
      const yt = yStart + f1 * (yEnd - yStart);
      const yb = yStart + f0 * (yEnd - yStart);
      // Alternating subtle silver/mid bench contrast so tiers read crisply even from rear aerial!
      const rowCol = t % 2 === 0 ? colTread : '#b9c0c7';
      if (faceNorth) {
        addQuad([u1, yb, va], [u1, yt, va], [u0, yt, va], [u0, yb, va], C.bleacherRiser);
        addQuad([u0, yt, va], [u0, yt, vb], [u1, yt, vb], [u1, yt, va], rowCol);
      } else {
        addQuad([u0, yb, va], [u0, yt, va], [u1, yt, va], [u1, yb, va], C.bleacherRiser);
        addQuad([u1, yt, va], [u1, yt, vb], [u0, yt, vb], [u0, yt, va], rowCol);
      }
    }
    const vMin = Math.min(vFront, vBack), vMax = Math.max(vFront, vBack);
    span(u0, u1, vFront - (dir < 0 ? 0.5 : 0), vFront + (dir > 0 ? 0.5 : 0), -2.0, yStart + 0.05, C.concreteDark);
    span(u0, u1, vBack - 0.6, vBack + 0.6, -1.5, yEnd + 1.0, C.concrete);
    // Triangular side cheek walls enclosing both ends cleanly
    for (const eu of [u0, u1 - 0.8]) {
      const s = new THREE.Shape();
      s.moveTo(-vFront, -1.5);
      s.lineTo(-vBack, -1.5);
      s.lineTo(-vBack, yEnd + 1.0);
      s.lineTo(-vFront, yStart + 0.05);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false, curveSegments: 1 });
      g.rotateY(Math.PI / 2);
      g.translate(eu, 0, 0);
      push(g, C.concreteMid);
    }
    // Vertical stair aisles cutting up the tiers
    for (let a = 1; a < aisleCount; a++) {
      const au = u0 + (a / aisleCount) * (u1 - u0);
      const len = Math.hypot(Math.abs(depth), yEnd - yStart);
      const pitch = Math.atan2(yEnd - yStart, Math.abs(depth));
      const g = new THREE.BoxGeometry(1.25, 0.25, len);
      g.rotateX(faceNorth ? -pitch : pitch);
      g.translate(au, (yStart + yEnd) * 0.5 + 0.16, (vFront + vBack) * 0.5);
      push(g, C.aisleDark);
    }
  };

  // South Lower Tier (v = +62.0 .. +75.2)
  buildLinearStands(-26.8, 27.6, 62.0, 75.2, 0.1, 6.2, 10, 5, true, C.bleacherSilver);
  // South Mid-Level Concourse Walkway (v = +75.2 .. +78.4)
  span(-26.8, 28.2, 75.0, 78.6, -1.5, 6.35, C.aisleDark);
  span(-26.8, 28.2, 75.0, 75.4, 6.35, 7.35, C.spartanBlue);
  // South Upper Tier (v = +78.4 .. +90.0)
  buildLinearStands(-26.8, 28.4, 78.4, 90.0, 6.5, 12.6, 9, 5, true, C.bleacherSilver);
  for (let pu = -26; pu <= 28; pu += 9.0) {
    span(pu - 0.45, pu + 0.45, 89.6, 90.8, -1.5, 13.7, C.concreteMid);
  }

  // Secondary South End Zone Daktronics Video Scoreboard
  span(-7.5, -6.2, 88.4, 90.2, 12.6, 15.8, C.concreteMid);
  span(6.2, 7.5, 88.4, 90.2, 12.6, 15.8, C.concreteMid);
  span(-10.5, 10.5, 88.2, 90.0, 15.2, 20.6, C.boardFrame);
  span(-9.8, 9.8, 87.95, 88.25, 15.7, 20.0, C.boardScreen, 0.78);
  span(-7.8, 7.8, 87.9, 88.18, 17.2, 18.6, C.spartanGold, 0.84);
  span(-10.7, 10.7, 88.1, 90.1, 20.5, 21.4, C.spartanBlue);

  // Seamless SW & NW Curved Corner Bowls (joining flush to West v = +-57 & Endzones u = -26.8!)
  const buildCornerBowl = (uC, vC, rIn, rOut, ang0, ang1, segs, tiers, yStart, yEnd) => {
    for (let s = 0; s < segs; s++) {
      const a0 = ang0 + (s / segs) * (ang1 - ang0);
      const a1 = ang0 + ((s + 1) / segs) * (ang1 - ang0);
      const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
      const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
      for (let t = 0; t < tiers; t++) {
        const f0 = t / tiers, f1 = (t + 1) / tiers;
        const r0 = rIn + f0 * (rOut - rIn);
        const r1 = rIn + f1 * (rOut - rIn);
        const yb = yStart + f0 * (yEnd - yStart);
        const yt = yStart + f1 * (yEnd - yStart);
        const p00 = [uC + ca0 * r0, yb, vC + sa0 * r0];
        const p01 = [uC + ca0 * r0, yt, vC + sa0 * r0];
        const p11 = [uC + ca1 * r0, yt, vC + sa1 * r0];
        const p10 = [uC + ca1 * r0, yb, vC + sa1 * r0];
        const q01 = [uC + ca0 * r1, yt, vC + sa0 * r1];
        const q11 = [uC + ca1 * r1, yt, vC + sa1 * r1];
        const rowCol = t % 2 === 0 ? C.bleacherSilver : '#b9c0c7';
        addQuad(p10, p11, p01, p00, C.bleacherRiser);
        addQuad(p01, p11, q11, q01, rowCol);
      }
      const b0 = [uC + ca0 * rOut, -1.5, vC + sa0 * rOut];
      const b1 = [uC + ca1 * rOut, -1.5, vC + sa1 * rOut];
      const t1 = [uC + ca1 * rOut, yEnd + 0.9, vC + sa1 * rOut];
      const t0 = [uC + ca0 * rOut, yEnd + 0.9, vC + sa0 * rOut];
      addQuad(b0, b1, t1, t0, C.concrete);
      // Front low concrete curb down into terrain
      const f0 = [uC + ca0 * rIn, -2.0, vC + sa0 * rIn];
      const f1 = [uC + ca1 * rIn, -2.0, vC + sa1 * rIn];
      const ft1 = [uC + ca1 * rIn, yStart, vC + sa1 * rIn];
      const ft0 = [uC + ca0 * rIn, yStart, vC + sa0 * rIn];
      addQuad(f1, ft1, ft0, f0, C.spartanBlue);
    }
  };
  // SW corner: sweeps cleanly from South endzone (ang = PI/2, u = -26.8) to West bowl (ang = PI, v = +57)
  buildCornerBowl(-25.8, 55.8, 7.6, 25.0, Math.PI * 0.48, Math.PI * 1.02, 6, 10, 0.1, 6.4);
  // NW corner: sweeps cleanly from West bowl (ang = PI, v = -57) to North bleachers (ang = 1.5*PI, u = -25.2)
  buildCornerBowl(-25.2, -55.8, 8.2, 23.8, Math.PI * 0.98, Math.PI * 1.52, 6, 8, 0.1, 5.2);

  // --------------------------------------------------------------------------
  // 5. NORTH END ZONE BLEACHERS + GIANT 2020 "CEFCU STADIUM" VIDEO SCOREBOARD
  // Matches sac-forell-01.jpg!
  // --------------------------------------------------------------------------
  buildLinearStands(-25.2, 18.2, -62.4, -71.2, 0.1, 5.2, 8, 4, false, C.bleacherSilver);

  const sbU = -1.5;
  const sbV = -73.8;
  // Two stout off-white/grey architectural support pylons
  for (const pu of [sbU - 9.2, sbU + 9.2]) {
    span(pu - 1.4, pu + 1.4, sbV - 1.35, sbV + 1.35, -1.5, 9.2, C.concrete);
    span(pu - 1.48, pu + 1.48, sbV - 1.42, sbV + 1.42, 4.8, 6.0, C.spartanBlue);
  }
  // Crisp horizontal white lower fascia beam tying pylons under screen (sac-forell-01.jpg!)
  span(sbU - 14.6, sbU + 14.6, sbV - 1.2, sbV + 1.25, 8.2, 9.0, C.sacCoping);
  // Main dark steel video board cabinet (29.2 m wide!)
  span(sbU - 14.6, sbU + 14.6, sbV - 1.4, sbV + 1.2, 8.9, 18.3, C.boardFrame);
  span(sbU - 14.3, sbU + 14.3, sbV - 1.55, sbV - 1.35, 9.1, 18.0, C.concreteMid);
  // Vibrant glowing LED video screen facing South (+V) onto the field
  span(sbU - 13.8, sbU + 13.8, sbV + 1.15, sbV + 1.38, 9.3, 17.7, C.boardScreen, 0.84);
  // Stylized gold-and-white graphics matching sac-forell-01.jpg ("SPARTANS" bold banner)
  span(sbU - 13.4, sbU - 10.6, sbV + 1.35, sbV + 1.46, 9.6, 17.4, C.spartanGold, 0.88);
  span(sbU + 10.6, sbU + 13.4, sbV + 1.35, sbV + 1.46, 9.6, 17.4, C.spartanGold, 0.88);
  span(sbU - 9.6, sbU + 9.6, sbV + 1.36, sbV + 1.48, 12.2, 14.9, C.lineWhite, 0.90);
  span(sbU - 2.3, sbU + 2.3, sbV + 1.40, sbV + 1.52, 11.4, 15.7, C.spartanGoldBright, 0.94);
  // Iconic symmetric stepped "CEFCU STADIUM" top crown block + flanking badge wings
  span(sbU - 7.8, sbU + 7.8, sbV - 1.1, sbV + 1.15, 18.3, 22.1, C.spartanBlue);
  span(sbU - 6.8, sbU + 6.8, sbV + 1.12, sbV + 1.32, 19.4, 21.1, C.lineWhite, 0.78);
  for (const sgn of [-1, 1]) {
    const x0 = Math.min(sbU + sgn * 8.0, sbU + sgn * 10.6);
    const x1 = Math.max(sbU + sgn * 8.0, sbU + sgn * 10.6);
    span(x0, x1, sbV - 0.9, sbV + 1.05, 18.3, 21.1, C.sacCoping);
    span(x0 + 0.35, x1 - 0.35, sbV + 1.02, sbV + 1.18, 18.8, 20.5, C.spartanGold, 0.72);
  }
  span(sbU - 8.1, sbU + 8.1, sbV - 1.2, sbV + 1.25, 22.05, 22.45, C.sacCoping);

  // --------------------------------------------------------------------------
  // 6. FOUR WEST-SIDE FLOODLIGHT TOWERS (glow brightly at Night!)
  // --------------------------------------------------------------------------
  for (const tv of [-46, -16, 16, 46]) {
    const tu = westOuterU(tv) - 1.2;
    addLightTower(tu, tv, -1.2, 38.5, true, C);
  }

  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(PCX, y0, PCZ);
  mesh.rotation.y = ROT_Y;
  return mesh;
}

// ============================================================================
// EXPORT 2: SPARTAN ATHLETICS CENTER (East Side, Opened Aug 2023)
// Replaces OSM w1077880724 (exact 26-pt curved East footprint)
// ============================================================================
export function spartanAthletics({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const y0 = building.base;
  const B = makeBuilders(THREE, heightAt, y0, paint);
  const { parts, gY, push, span, prismUV, addQuad, addLightTower } = B;
  const C = COLORS;

  const fpUV = building.rings[0].map(([wx, wz]) => toUV(wx, wz));

  const patioY = 2.05;  // raised Spartan Patios concourse level so sloped grass berm reads clearly!
  const fl2Y = 6.75;    // 2nd floor club & terrace deck level
  const roofY = 10.95;  // main wing roof deck level
  const paraY = 11.65;  // main wing parapet top

  // --------------------------------------------------------------------------
  // 1. SPARTAN BLUE SIDELINE WALL, PROMINENT SLOPED GREEN BERM & SPARTAN PATIOS
  // Matches sac-forell-primary.jpg, sac-forell-02.jpg, sac-forell-06.jpg
  // --------------------------------------------------------------------------
  const wallU = 32.8;
  const bermSegs = 12;
  const bv0 = -55.0, bv1 = 55.0;

  for (let i = 0; i < bermSegs; i++) {
    const va = bv0 + (i / bermSegs) * (bv1 - bv0);
    const vb = bv0 + ((i + 1) / bermSegs) * (bv1 - bv0);
    const gA = gY(wallU, va), gB = gY(wallU, vb);
    // Crisp lower Spartan Blue sideline wall so the lush green grass berm rises boldly above it!
    const wTopA = gA + 1.48, wTopB = gB + 1.48;

    addQuad(
      [wallU, gB - 0.6, vb], [wallU, wTopB, vb], [wallU, wTopA, va], [wallU, gA - 0.6, va],
      C.spartanBlue,
    );
    addQuad(
      [wallU - 0.05, gB + 0.72, vb - 0.35], [wallU - 0.05, wTopB - 0.18, vb - 0.35],
      [wallU - 0.05, wTopA - 0.18, va + 0.35], [wallU - 0.05, gA + 0.72, va + 0.35],
      C.spartanBlueDark,
    );
    // Gold & white sideline banner accent ribbon along lower face (echoes sac-forell-primary.jpg!)
    addQuad(
      [wallU - 0.06, gB + 0.12, vb - 0.2], [wallU - 0.06, gB + 0.56, vb - 0.2],
      [wallU - 0.06, gA + 0.56, va + 0.2], [wallU - 0.06, gA + 0.12, va + 0.2],
      i % 2 === 0 ? C.spartanGold : C.spartanBlueDark,
    );
    addQuad(
      [wallU, wTopA, va], [wallU, wTopB, vb], [wallU + 0.65, wTopB, vb], [wallU + 0.65, wTopA, va],
      C.spartanBlue,
    );
    span(wallU + 0.05, wallU + 0.20, va, vb, Math.min(wTopA, wTopB) + 0.42, Math.min(wTopA, wTopB) + 0.54, C.spartanBlue);

    // Prominent lush sloped green grass berm rising from behind blue wall up to patio mulch strip
    const bermTopY = patioY - 0.28;
    addQuad(
      [wallU + 0.6, wTopA - 0.15, va], [wallU + 0.6, wTopB - 0.15, vb],
      [40.4, bermTopY, vb], [40.4, bermTopY, va],
      C.bermGrass,
    );
    addQuad(
      [40.4, bermTopY, va], [40.4, bermTopY, vb],
      [41.5, patioY - 0.04, vb], [41.5, patioY - 0.04, va],
      C.bermMulch,
    );
  }
  for (let pv = -54; pv <= 54; pv += 3.0) {
    const gy = gY(wallU, pv);
    span(wallU - 0.04, wallU + 0.30, pv - 0.10, pv + 0.10, gy + 0.8, gy + 2.04, C.spartanBlue);
  }
  for (const bv of [-24, -12, 12, 24]) {
    const gy = gY(30.4, bv) + 0.22;
    span(30.0, 30.8, bv - 3.8, bv + 3.8, gy + 0.45, gy + 0.58, C.lineWhite);
  }

  // Raised concrete Spartan Patios concourse deck
  span(41.4, 47.8, -55.4, 54.6, -1.2, patioY, C.patioDeck);
  span(41.2, 41.7, -55.4, 54.6, patioY - 0.32, patioY + 0.14, C.concrete);

  // Spartan Patio outdoor lounge clusters, umbrellas & warm night patio sconces
  const patioSpots = [-44, -36, -28, -20, -9, -1, 7, 22, 30, 38, 46];
  for (let i = 0; i < patioSpots.length; i++) {
    const pv = patioSpots[i];
    span(43.0, 44.3, pv - 1.1, pv + 1.1, patioY, patioY + 0.52, C.woodSeat);
    span(43.2, 44.1, pv - 0.6, pv + 0.6, patioY + 0.52, patioY + 0.68, C.mullion);
    push(new THREE.CylinderGeometry(0.05, 0.06, 2.5, 6).translate(44.6, patioY + 1.25, pv), C.railSilver);
    if (i % 2 === 0) {
      push(new THREE.ConeGeometry(1.45, 0.52, 8).translate(44.6, patioY + 2.55, pv), i % 4 === 0 ? C.spartanBlue : C.umbrellaWhite);
    } else {
      push(new THREE.ConeGeometry(0.30, 1.45, 6).translate(44.6, patioY + 1.95, pv), C.umbrellaWhite);
    }
    // Warm architectural wall sconce on ground-floor facade behind each patio bay (glows softly at night!)
    span(46.58, 46.72, pv - 0.14, pv + 0.14, patioY + 2.65, patioY + 3.05, C.warmSconce, 0.78);
  }

  // --------------------------------------------------------------------------
  // 2. EXACT 26-POINT FOOTPRINT PLINTH & CURVED BUILDING SHELL
  // --------------------------------------------------------------------------
  prismUV(fpUV, -1.2, patioY, C.concreteDark);
  prismUV(fpUV, patioY, fl2Y, C.sacPanelA);

  const upperCoreUV = fpUV.map(([u, v]) => [u < 50.2 ? 49.75 : u, v]);
  prismUV(upperCoreUV, fl2Y, roofY, C.sacPanelA);
  prismUV(upperCoreUV, roofY, roofY + 0.35, C.sacRoof);

  // Curved East/North/South parapet coping & 2nd-floor architectural reveal band
  for (let i = 0; i < fpUV.length; i++) {
    const [u0, v0] = fpUV[i], [u1, v1] = fpUV[(i + 1) % fpUV.length];
    if (u0 < 50.2 && u1 < 50.2) continue;
    const dx = u1 - u0, dz = v1 - v0, L = Math.hypot(dx, dz);
    if (L < 0.3) continue;
    const ang = -Math.atan2(dz, dx);
    const cu = (u0 + u1) * 0.5, cv = (v0 + v1) * 0.5;
    const g = new THREE.BoxGeometry(L + 0.2, 0.85, 0.55);
    g.rotateY(ang);
    g.translate(cu, roofY + 0.45, cv);
    push(g, C.sacCoping);
    const b = new THREE.BoxGeometry(L + 0.15, 0.22, 0.18);
    b.rotateY(ang);
    b.translate(cu, fl2Y, cv);
    push(b, C.sacPanelB);
  }

  // --------------------------------------------------------------------------
  // 3. GROUND-FLOOR FINE STRIATED GREY PANELS & SUBTLE OPENINGS (sac-forell-primary.jpg)
  // --------------------------------------------------------------------------
  const stripes = [C.sacPanelA, C.sacPanelB, C.sacPanelC, C.sacPanelA, C.sacPanelB, C.sacPanelC];
  const panelSpans = [
    [-54.8, -15.9, 46.85],
    [-11.8, 12.6, 46.85],
    [15.8, 54.4, 46.85],
  ];
  for (const [vs, ve, wallX] of panelSpans) {
    const nPanels = Math.max(6, Math.round((ve - vs) / 1.85));
    const pw = (ve - vs) / nPanels;
    for (let k = 0; k < nPanels; k++) {
      const va = vs + k * pw, vb = va + pw - 0.04;
      span(wallX - 0.12, wallX + 0.18, va, vb, patioY, fl2Y, stripes[k % stripes.length]);
    }
  }
  span(49.15, 49.8, -16.0, -11.7, patioY, paraY, C.sacPanelB);
  span(49.15, 49.8, 12.5, 16.0, patioY, paraY, C.sacPanelB);

  // Subtle silver-grey double service doors at center + slim vertical slit windows on wings (matches photo!)
  span(46.65, 46.80, 0.5, 2.7, patioY + 0.05, patioY + 2.65, C.sacCoping);
  span(46.62, 46.72, 1.56, 1.64, patioY + 0.05, patioY + 2.65, C.mullion);
  for (const dv of [-42, -31, -21, 24, 34, 44]) {
    span(46.64, 46.80, dv - 0.45, dv + 0.45, patioY + 0.15, patioY + 2.55, C.mullion);
    span(46.60, 46.72, dv - 0.35, dv + 0.35, patioY + 0.25, patioY + 2.45, C.sacGlass, 0.48);
  }

  // --------------------------------------------------------------------------
  // 4. ICONIC CENTRAL MIDFIELD SPARTAN GOLD PORTAL BOX & CLUB OVERLOOK
  // Directly matches sac-forell-primary.jpg & sac-forell-06.jpg centerpiece!
  // --------------------------------------------------------------------------
  const cV0 = -12.4, cV1 = 13.0;
  const goldFront = 44.8;
  const goldBack = 49.8;
  const goldBot = 6.45;
  const goldTop = 12.45;

  span(goldFront, goldBack, cV0, cV1, goldBot, goldBot + 0.80, C.spartanGold);
  span(goldFront, goldBack, cV0, cV1, goldTop - 0.92, goldTop, C.spartanGold);
  span(goldFront, goldBack, cV0, cV0 + 1.15, goldBot, goldTop, C.spartanGold);
  span(goldFront, goldBack, cV1 - 1.15, cV1, goldBot, goldTop, C.spartanGold);
  span(goldFront + 0.2, 54.0, cV0 + 0.2, cV1 - 0.2, goldTop - 0.2, goldTop + 0.08, C.sacRoof);

  // Deep Spartan Blue signage frieze ("SAN JOSÉ STATE SPARTANS") glowing crisply at night!
  span(goldFront + 0.45, goldFront + 1.4, cV0 + 1.15, cV1 - 1.15, goldTop - 2.05, goldTop - 0.92, C.spartanBlueDark);
  span(goldFront + 0.36, goldFront + 0.50, -5.8, 0.6, goldTop - 1.66, goldTop - 1.24, C.lineWhite, 0.86);
  span(goldFront + 0.36, goldFront + 0.50, 1.1, 6.2, goldTop - 1.66, goldTop - 1.24, C.spartanGoldBright, 0.90);

  // Recessed panoramic 2nd-floor Spartan Club glass lounge (GLOWS WARMLY AT NIGHT!)
  const clubGlassU = 47.75;
  span(clubGlassU, clubGlassU + 0.3, cV0 + 1.2, cV1 - 1.2, goldBot + 0.80, goldTop - 1.98, C.sacGlassWarm, 0.96);
  for (let mv = cV0 + 1.5; mv <= cV1 - 1.5; mv += 2.2) {
    span(clubGlassU - 0.1, clubGlassU + 0.15, mv - 0.08, mv + 0.08, goldBot + 0.80, goldTop - 1.98, C.mullion);
  }
  span(clubGlassU - 0.1, clubGlassU + 0.15, cV0 + 1.2, cV1 - 1.2, goldTop - 2.65, goldTop - 2.52, C.mullion);

  // Central club balcony deck, bar counter & dark metal railing
  span(goldFront + 0.35, clubGlassU, cV0 + 1.15, cV1 - 1.15, goldBot + 0.78, goldBot + 0.92, C.patioDeck);
  span(goldFront + 0.42, goldFront + 0.58, cV0 + 1.15, cV1 - 1.15, goldBot + 1.80, goldBot + 1.92, C.mullion);
  for (let rv = cV0 + 1.8; rv <= cV1 - 1.8; rv += 1.6) {
    span(goldFront + 0.44, goldFront + 0.54, rv - 0.05, rv + 0.05, goldBot + 0.90, goldBot + 1.84, C.mullion);
  }

  // --------------------------------------------------------------------------
  // 5. FLANKING NORTH & SOUTH 2ND-FLOOR GLASS WINGS, BALCONIES & GOLD-SOFFIT EAVES
  // --------------------------------------------------------------------------
  const wingSpans = [
    [-54.6, -15.8],
    [15.8, 54.4],
  ];
  for (const [va, vb] of wingSpans) {
    span(46.75, 49.8, va, vb, fl2Y - 0.08, fl2Y + 0.14, C.patioDeck);
    span(46.85, 47.45, va + 0.4, vb - 0.4, fl2Y + 1.05, fl2Y + 1.16, C.lineWhite);
    span(46.78, 46.90, va + 0.2, vb - 0.2, fl2Y + 1.12, fl2Y + 1.22, C.railSilver);
    span(46.79, 46.87, va + 0.2, vb - 0.2, fl2Y + 0.65, fl2Y + 0.72, C.railSilver);
    for (let rv = va + 0.6; rv <= vb - 0.5; rv += 2.6) {
      span(46.78, 46.90, rv - 0.05, rv + 0.05, fl2Y + 0.14, fl2Y + 1.18, C.railSilver);
    }

    // Recessed continuous 2nd-floor glass curtain wall (GLOWS WARMLY AT NIGHT!)
    span(49.35, 49.72, va + 0.3, vb - 0.3, fl2Y + 0.14, roofY - 0.32, C.sacGlassWarm, 0.90);
    const nBays = Math.round((vb - va) / 2.75);
    for (let m = 0; m <= nBays; m++) {
      const mv = va + 0.3 + (m / nBays) * (vb - va - 0.6);
      span(49.24, 49.48, mv - 0.07, mv + 0.07, fl2Y + 0.14, roofY - 0.32, C.mullion);
    }
    const outerV = va < 0 ? va : vb - 0.55;
    span(46.75, 49.8, outerV, outerV + 0.55, fl2Y, paraY, C.sacPanelA);

    // Cantilevered Roof Overhang with Light-Grey Fascia & Bright Spartan Gold Slatted Soffit!
    span(44.85, 50.2, va - 0.25, vb + 0.25, roofY + 0.05, roofY + 0.55, C.sacCoping);
    span(44.80, 49.6, va - 0.20, vb + 0.20, roofY - 0.18, roofY + 0.08, C.spartanGold);
    for (let sv = va + 1.0; sv <= vb - 1.0; sv += 2.8) {
      span(45.0, 49.2, sv - 0.12, sv + 0.12, roofY - 0.44, roofY - 0.16, C.spartanGoldBright);
    }
  }

  // --------------------------------------------------------------------------
  // 6. CURVED EAST FACADE WINDOWS & ICONIC SPARTAN GOLD EAST ENTRANCE PORTAL
  // --------------------------------------------------------------------------
  for (let i = 3; i <= 12; i++) {
    const [u0, v0] = fpUV[i], [u1, v1] = fpUV[i + 1];
    const dx = u1 - u0, dz = v1 - v0, L = Math.hypot(dx, dz);
    if (L < 3.5) continue;
    const ang = -Math.atan2(dz, dx);
    const nx = dz / L, nz = -dx / L;
    const sign = nx > 0 ? 1 : -1;
    const onx = nx * sign, onz = nz * sign;
    const cu = (u0 + u1) * 0.5 + onx * 0.14;
    const cv = (v0 + v1) * 0.5 + onz * 0.14;
    const winW = Math.min(L - 1.6, 8.2);
    const wg = new THREE.BoxGeometry(winW, 2.75, 0.22);
    wg.rotateY(ang);
    wg.translate(cu, fl2Y + 1.9, cv);
    push(wg, C.sacGlass, 0.72);
    const hg = new THREE.BoxGeometry(winW + 0.35, 0.16, 0.65);
    hg.rotateY(ang);
    hg.translate(cu + onx * 0.22, fl2Y + 3.35, cv + onz * 0.22);
    push(hg, C.mullion);
  }

  // Iconic Projecting Spartan Gold East Main Entrance Portal (sac-forell-03.jpg!)
  const entU = 80.05;
  span(entU - 0.4, entU + 2.6, -6.5, 7.5, -1.0, patioY, C.patioDeck);
  span(entU - 0.3, entU + 2.4, -6.4, 7.4, patioY + 3.35, patioY + 4.85, C.spartanGoldBright);
  span(entU - 0.3, entU + 2.4, -6.4, -3.2, patioY, patioY + 3.4, C.spartanGoldBright);
  span(entU - 0.3, entU + 2.4, 2.0, 7.4, patioY, patioY + 3.4, C.spartanGoldBright);
  span(entU + 0.6, entU + 1.0, -3.2, 2.0, patioY, patioY + 3.35, C.sacGlassWarm, 0.88);
  for (const mv of [-3.15, -1.6, -0.6, 0.4, 1.95]) {
    span(entU + 0.55, entU + 1.12, mv - 0.08, mv + 0.08, patioY, patioY + 3.35, C.railSilver);
  }
  span(entU + 0.55, entU + 1.12, -3.2, 2.0, patioY + 3.22, patioY + 3.38, C.railSilver);
  span(entU + 2.38, entU + 2.48, 3.6, 5.8, patioY + 1.35, patioY + 2.35, C.lineWhite);

  // Low-profile rooftop mechanical screen inset cleanly on SAC flat roof
  span(56.0, 69.5, -24.0, 24.0, roofY + 0.3, roofY + 2.1, C.sacPanelB);
  span(56.5, 69.0, -23.5, 23.5, roofY + 1.98, roofY + 2.18, C.aisleDark);

  // --------------------------------------------------------------------------
  // 7. FOUR EAST-SIDE FLOODLIGHT TOWERS (rising cleanly behind SAC roof!)
  // --------------------------------------------------------------------------
  const eastTowers = [
    [66.5, -45.0],
    [77.5, -16.0],
    [77.5, 16.0],
    [66.5, 45.0],
  ];
  for (const [tu, tv] of eastTowers) {
    addLightTower(tu, tv, -1.0, 38.5, false, C);
  }

  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(PCX, y0, PCZ);
  mesh.rotation.y = ROT_Y;
  return mesh;
}

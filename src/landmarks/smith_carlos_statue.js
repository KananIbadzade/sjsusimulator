// landmarks/smith_carlos_statue.js: San José State University — "Victory Salute"
// Tommie Smith & John Carlos 1968 Olympic Statue Plaza by Rigo 23 (2005),
// paired with the circular terracotta brick seating plaza to the north (-120.7, -52.5)
// and the smooth walkable grassy knoll behind the statue (-113.5, -21.5).
//
// Location: Tower Lawn, GPS 37.335500 N, -121.882556 W -> local metres (-120.0, -33.2),
// between Tower Hall, Robert D. Clark Hall, Central Classroom Building, and Dwight Bentel Hall.
//
// Statue local coordinates, before STATUE_ROT: the numbers of the podium are on the front (+z), place 2 at -x is empty, place 1 is in
// the middle, place 3 at +x. The two men stand sideways and look to -x.
//
// Single merged BufferGeometry with shared emissive-capable solidMaterial (1 draw call, <= 15k tris).

import { loft, stroke } from '../avatar_shapes.js';
import { buildAthlete } from './smith_carlos_figures.js';

export default function smithCarlosStatue({ THREE, heightAt, palette, paint, mergeGeometries, material }) {
  const CX = -120.0;
  const CZ = -33.2;
  const y0 = heightAt(CX, CZ);
  const STATUE_ROT = -1.75; // the numbers look west, the two men north to the round brick plaza: read from the buildings behind them in photos

  // Palette matched to SJSU ground-level reference photos of Rigo 23's sculpture & Tower Lawn
  const PLAZA_CONC    = '#dcd7cc'; // flush circular light-concrete plaza pad
  const PLAZA_MEDAL   = '#e5e1d7'; // slightly lighter inner circular stone medallion
  const PLAZA_JOINT   = '#c2bcb0'; // subtle radial expansion joint lines
  const PLAZA_DARK    = '#8e8679';
  const BRICK_TERRA   = '#b5553e'; // curved terracotta-red brick seat walls & planters
  const BRICK_CAP     = '#c9694f'; // overhanging terracotta brick seat/planter cap
  const PLANTER_SOIL  = '#5a493b'; // dark planter soil bed
  const LAVENDER_A    = '#7b6aa6'; // purple lavender spikes
  const LAVENDER_B    = '#8d7ab8'; // sunlit lavender highlight
  const GRASS_TUFT_A  = '#5c7a48'; // silver-green ornamental grass & lavender foliage
  const GRASS_TUFT_B  = '#768e62'; // silver-green ornamental grass highlight
  const BIN_BODY      = '#cfc5b4'; // square tan concrete campus trash receptacles
  const BIN_TRIM      = '#dfd7c8'; // concrete bevel trim collar
  const BIN_BASE      = '#ada394'; // recessed concrete toe-kick
  const BIN_LID       = '#272c31'; // dark recessed trash lid
  const PODIUM_CONC   = '#b9b9b4'; // rough gray concrete of the podium
  const PODIUM_SIDE   = '#aeaca5'; // the slab under it
  const PODIUM_NUM    = '#1e2126'; // crisp black numerals 1, 2, 3
  const TILE_WHITE    = '#f2efe7'; // Peter Norman white ceramic tile plaque & race bibs
  const RING_BLUE     = '#1a64b8';
  const RING_YELLOW   = '#e0ad26';
  const RING_BLACK    = '#1c1e22';
  const RING_GREEN    = '#268a4a';
  const RING_RED      = '#c8322c';

  const STRIPE_WHT    = '#eeebe2';
  const SHOE_BODY     = '#353942';
  const PLAQUE_BRONZE = '#735d46';
  const UPLIGHT_WARM  = '#ffe0a3';

  const statueParts = [];
  const parts = [];
  let targetParts = statueParts;
  const push = (geo, col, glow = 0) => {
    targetParts.push(paint(geo, col, glow));
  };

  // Axis-aligned box spanning [x0, x1] x [yBot, yTop] x [z0, z1]
  const box = (x0, x1, yBot, yTop, z0, z1, col, glow = 0) => {
    const dx = x1 - x0, dy = yTop - yBot, dz = z1 - z0;
    if (dx <= 0 || dy <= 0 || dz <= 0) return;
    push(new THREE.BoxGeometry(dx, dy, dz).translate((x0 + x1) / 2, (yBot + yTop) / 2, (z0 + z1) / 2), col, glow);
  };

  // Tapered rectangular frustum (CCW outward winding in right-handed X/Y/Z)
  function frustum(x0, x1, z0, z1, tx0, tx1, tz0, tz1, yBot, yTop, col, glow = 0) {
    const p = [
      [x0, yBot, z0], [x1, yBot, z0], [x1, yBot, z1], [x0, yBot, z1],     // 0..3 bottom
      [tx0, yTop, tz0], [tx1, yTop, tz0], [tx1, yTop, tz1], [tx0, yTop, tz1], // 4..7 top
    ];
    const quads = [
      [3, 2, 6, 7], // +z front
      [1, 0, 4, 5], // -z back
      [0, 3, 7, 4], // -x left
      [2, 1, 5, 6], // +x right
      [4, 7, 6, 5], // +y top
      [0, 1, 2, 3], // -y bottom
    ];
    const pos = [];
    for (const [a, b, c, d] of quads) {
      pos.push(...p[a], ...p[b], ...p[c], ...p[a], ...p[c], ...p[d]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  // Oriented box centered at (x, y, z)
  function obox(x, y, z, w, h, d, rx, ry, rz, col, glow = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    push(g, col, glow);
  }

  // Horizontal ring / arc band on XZ plane centered at (ox, oz) (from a0 to a1 radians, 0 = +x, PI/2 = +z)
  function arcWall(rIn, rOut, yBot, yTop, a0, a1, segs, col, glow = 0, ox = 0, oz = 0) {
    const pos = [];
    const quad = (p0, p1, p2, p3) => {
      pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    };
    for (let i = 0; i < segs; i++) {
      const t0 = a0 + (a1 - a0) * (i / segs);
      const t1 = a0 + (a1 - a0) * ((i + 1) / segs);
      const c0 = Math.cos(t0), s0 = Math.sin(t0);
      const c1 = Math.cos(t1), s1 = Math.sin(t1);
      const ib0 = [ox + rIn * c0, yBot, oz + rIn * s0], ib1 = [ox + rIn * c1, yBot, oz + rIn * s1];
      const it0 = [ox + rIn * c0, yTop, oz + rIn * s0], it1 = [ox + rIn * c1, yTop, oz + rIn * s1];
      const ob0 = [ox + rOut * c0, yBot, oz + rOut * s0], ob1 = [ox + rOut * c1, yBot, oz + rOut * s1];
      const ot0 = [ox + rOut * c0, yTop, oz + rOut * s0], ot1 = [ox + rOut * c1, yTop, oz + rOut * s1];
      quad(ob1, ob0, ot0, ot1);
      quad(ib0, ib1, it1, it0);
      quad(ot0, it0, it1, ot1);
      if (i === 0) quad(ob0, ib0, it0, ot0);
      if (i === segs - 1) quad(ib1, ob1, ot1, it1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  // =========================================================================
  // 1. THE PODIUM: three rough blocks of gray concrete that get wider to the top, on a thin slab. The numbers and the five rings
  //    are on the front (+z); the two men stand sideways and look over the empty place 2 (-x), as in the photos.
  // =========================================================================
  const HALF = 3.85, FRONT = 1.32, BACK = -1.22;
  box(-HALF, HALF, -0.50, 0.15, BACK, FRONT, PODIUM_SIDE);
  const TOP = { 1: 1.52, 2: 0.96, 3: 0.96 };
  const FACE = { 1: [1.05, 1.18], 2: [0.90, 0.99], 3: [0.90, 0.99] }; // z of the front at the slab and at the top
  frustum(-1.32, 1.32, -0.95, FACE[1][0], -1.47, 1.47, -1.05, FACE[1][1], 0.15, TOP[1], PODIUM_CONC);
  frustum(-3.42, -1.2, -0.85, FACE[2][0], -3.55, -1.2, -0.93, FACE[2][1], 0.15, TOP[2], PODIUM_CONC);
  frustum(1.2, 3.42, -0.85, FACE[3][0], 1.2, 3.55, -0.93, FACE[3][1], 0.15, TOP[3], PODIUM_CONC);

  // Numbers and letters as thin lines, w and h large, on the front of a surface given as rows (avatar_shapes.js), centred at (x, y)
  const arc = (cx, cy, rx, ry, a0, a1, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const LINES = {
    0: [arc(0, 0, 0.34, 0.5, 90, 450, 14)], 1: [[[0, 0.5], [0, -0.5]]], 2: [[...arc(0, 0.2, 0.34, 0.3, 165, -30), [-0.36, -0.5], [0.38, -0.5]]],
    3: [[...arc(0, 0.25, 0.32, 0.25, 150, -80), ...arc(0, -0.23, 0.36, 0.27, 80, -150)]], 5: [[[0.3, 0.5], [-0.24, 0.5], [-0.3, 0.06], ...arc(0, -0.18, 0.35, 0.32, 130, -145)]],
    7: [[[-0.34, 0.5], [0.34, 0.5], [-0.08, -0.5]]], 9: [[...arc(0, 0.2, 0.32, 0.3, 0, 360, 12), [0.3, -0.12], [0.02, -0.5]]],
    U: [[[-0.32, 0.5], ...arc(0, -0.15, 0.32, 0.35, 180, 360, 6), [0.32, 0.5]]], S: [[...arc(0, 0.25, 0.3, 0.25, 30, 270, 7), ...arc(0, -0.25, 0.32, 0.25, 90, -150, 7)]], A: [[[-0.36, -0.5], [0, 0.5], [0.36, -0.5]], [[-0.22, -0.16], [0.22, -0.16]]],
  };
  const glyph = (rows, text, x, y, w, h, thick, col, off) => [...text].flatMap((c, i) => LINES[c].map(line => [stroke(rows, line.map(([u, v]) => [x - (i - (text.length - 1) / 2 + u) * w, y + v * h, thick]), off), col]));
  const onFace = (n, x, draw) => { // the face of block n as one flat row; it is drawn toward -z, like the athletes, and turned round
    const rows = [[0.15, 99, FACE[n][0]], [TOP[n], 99, FACE[n][1]]];
    for (const [g, col] of draw(rows)) { g.rotateY(Math.PI).translate(x, 0, 0); g.userData.smooth = true; push(g, col); }
  };
  onFace(1, 0, rows => glyph(rows, '1', 0, 1.18, 0.4, 0.38, 0.027, PODIUM_NUM, 0.012));
  onFace(2, -2.5, rows => glyph(rows, '2', 0, 0.52, 0.26, 0.38, 0.027, PODIUM_NUM, 0.012));
  onFace(3, 2.5, rows => glyph(rows, '3', 0, 0.52, 0.26, 0.38, 0.027, PODIUM_NUM, 0.012));
  onFace(1, 0, rows => [[-0.38, 0.72, RING_BLUE], [0, 0.72, RING_BLACK], [0.38, 0.72, RING_RED], [-0.19, 0.55, RING_YELLOW], [0.19, 0.55, RING_GREEN]]
    .map(([x, y, col], i) => [stroke(rows, arc(-x, y, 0.165, 0.165, 0, 360, 20).map(p => [...p, 0.016]), 0.012 + i * 0.002), col]));

  // The empty place 2 is for visitors: a pale plaque lies on it
  box(-2.85, -1.75, TOP[2], TOP[2] + 0.012, -0.35, 0.35, TILE_WHITE);
  for (let row = 0; row < 4; row++) box(-2.7 + (row % 2) * 0.08, -1.9 - (row % 2) * 0.08, TOP[2] + 0.010, TOP[2] + 0.016, -0.24 + row * 0.15, -0.205 + row * 0.15, PLAZA_DARK);

  // One dark shoe with a pale line stands beside each man
  function shoe(x, y, z, turn) {
    const parts = [[loft([[0, 0.085, 0.25, 0.21, 2.6], [0.035, 0.09, 0.26, 0.215, 2.6]], 14, { top: 'flat' }), STRIPE_WHT], [loft([[0.035, 0.084, 0.245, 0.205, 2.5], [0.09, 0.082, 0.22, 0.2, 2.4], [0.13, 0.07, 0.10, 0.19, 2.2], [0.17, 0.062, 0.02, 0.18, 2.2]], 14, { top: 'flat' }), SHOE_BODY], [loft([[0.168, 0.044, 0.0, 0.155, 2.2], [0.174, 0.044, 0.0, 0.155, 2.2]], 10, { top: 'flat' }), PODIUM_NUM]];
    for (const s of [-1, 1]) parts.push([new THREE.BoxGeometry(0.012, 0.03, 0.2).toNonIndexed().rotateX(0.35).translate(s * 0.083, 0.085, -0.02), STRIPE_WHT]);
    for (const [g, col] of parts) { g.rotateY(turn).translate(x, y, z); g.userData.smooth = true; push(g, col); }
  }
  shoe(0.72, TOP[1], 0.5, Math.PI / 2 - 0.35);
  shoe(2.72, TOP[3], 0.52, Math.PI / 2 + 0.12);

  // =========================================================================
  // 2. TOMMIE SMITH on place 1 and JOHN CARLOS on place 3 (smith_carlos_figures.js), 6.6 m from the lawn to the higher fist
  // =========================================================================
  for (const [who, x, place] of [['smith', -0.55, 1], ['carlos', 1.98, 3]]) for (const g of buildAthlete(who, { paint, glyph })) statueParts.push(g.rotateY(Math.PI / 2).translate(x, TOP[place], 0));

  // =========================================================================
  // 3. A round plaque on a low concrete foot stands on the lawn before place 2, where the two men look
  // =========================================================================
  const PLAQUE = [-6.4, 0.9];
  push(new THREE.CylinderGeometry(0.50, 0.55, 0.62, 18).translate(PLAQUE[0], -0.13, PLAQUE[1]), PODIUM_CONC);
  push(new THREE.CylinderGeometry(0.44, 0.46, 0.05, 20).translate(PLAQUE[0], 0.20, PLAQUE[1]), PLAQUE_BRONZE);

  for (const g of statueParts) {
    g.rotateY(STATUE_ROT);
    parts.push(g);
  }
  targetParts = parts;

  // =========================================================================
  // 7. REAL CIRCULAR TERRACOTTA BRICK SEATING PLAZA AT (-120.7, -52.5)
  //    Flush concrete circle, lighter inner medallion, 6 radial expansion joints,
  //    2 symmetrical curved terracotta brick seat walls / planters with lavender
  //    & silver-green ornamental grass, and 2 square tan concrete trash bins.
  // =========================================================================
  const PLAZA_WX = -120.7;
  const PLAZA_WZ = -52.5;
  const PX = PLAZA_WX - CX; // -0.7 m local
  const PZ_LOC = PLAZA_WZ - CZ; // -19.3 m local
  const PY = heightAt(PLAZA_WX, PLAZA_WZ) - y0;

  // Flush circular light-concrete plaza pad (r = 6.2 m, sunk -0.45 m to +0.08 m above local ground)
  push(
    new THREE.CylinderGeometry(6.20, 6.32, 0.53, 32, 1).translate(PX, PY - 0.185, PZ_LOC),
    PLAZA_CONC
  );

  // Slightly lighter inner circular stone medallion (r = 2.65 m) + subtle stone trim border
  push(
    new THREE.CylinderGeometry(2.65, 2.65, 0.022, 28, 1).translate(PX, PY + 0.083, PZ_LOC),
    PLAZA_MEDAL
  );
  arcWall(2.65, 2.80, PY + 0.078, PY + 0.091, 0, Math.PI * 2, 28, PLAZA_JOINT, 0, PX, PZ_LOC);

  // 6 subtle radial expansion joint lines across the concrete surround
  for (let k = 0; k < 6; k++) {
    const ang = k * (Math.PI / 3) + 0.20;
    const rMid = 4.46;
    obox(
      PX + Math.cos(ang) * rMid, PY + 0.084, PZ_LOC + Math.sin(ang) * rMid,
      3.32, 0.008, 0.032, 0, -ang, 0, PLAZA_JOINT
    );
  }

  // Two symmetrical curved terracotta-red brick seat walls / planters framing east & west arcs
  // (wide open walkways north toward Clark Hall and south toward the statue lawn)
  const plazaArcs = [
    [-0.55, 0.95],                      // ENE / East curved seat wall & planter
    [Math.PI - 0.95, Math.PI + 0.55],   // WSW / West curved seat wall & planter
  ];
  for (let arcIdx = 0; arcIdx < plazaArcs.length; arcIdx++) {
    const [a0, a1] = plazaArcs[arcIdx];
    const segs = 14;
    const endAng = 0.032; // brick end-wall angular thickness (~18 cm at r = 5.6 m)

    // Stepped curved terracotta brick seat wall (r = 4.25..5.15 m) + overhanging brick cap at y = 0.48 m
    arcWall(4.25, 5.15, PY - 0.45, PY + 0.41, a0, a1, segs, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(4.20, 5.18, PY + 0.41, PY + 0.48, a0 - 0.008, a1 + 0.008, segs, BRICK_CAP, 0, PX, PZ_LOC);
    // Subtle warm night under-lip grazing light tucked beneath the seat overhang
    arcWall(4.22, 4.26, PY + 0.375, PY + 0.405, a0 + 0.04, a1 - 0.04, segs, UPLIGHT_WARM, 0.58, PX, PZ_LOC);

    // Taller outer planter curb walls (r = 5.15..6.05 m, y = 0.62 m) with inner backing lip & closed end caps
    arcWall(5.15, 5.30, PY + 0.48, PY + 0.56, a0 + endAng, a1 - endAng, segs, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(5.13, 5.32, PY + 0.56, PY + 0.62, a0 + endAng - 0.005, a1 - endAng + 0.005, segs, BRICK_CAP, 0, PX, PZ_LOC);
    arcWall(5.90, 6.05, PY - 0.45, PY + 0.56, a0, a1, segs, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(5.88, 6.08, PY + 0.56, PY + 0.62, a0 - 0.008, a1 + 0.008, segs, BRICK_CAP, 0, PX, PZ_LOC);
    // Closed radial end walls of the planter bed
    arcWall(5.15, 5.90, PY - 0.45, PY + 0.56, a0, a0 + endAng, 1, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(5.13, 5.90, PY + 0.56, PY + 0.62, a0 - 0.008, a0 + endAng + 0.004, 1, BRICK_CAP, 0, PX, PZ_LOC);
    arcWall(5.15, 5.90, PY - 0.45, PY + 0.56, a1 - endAng, a1, 1, BRICK_TERRA, 0, PX, PZ_LOC);
    arcWall(5.13, 5.90, PY + 0.56, PY + 0.62, a1 - endAng - 0.004, a1 + 0.008, 1, BRICK_CAP, 0, PX, PZ_LOC);

    // Dark soil bed inside the curved planter curb
    arcWall(5.29, 5.91, PY + 0.40, PY + 0.55, a0 + endAng, a1 - endAng, segs, PLANTER_SOIL, 0, PX, PZ_LOC);

    // Lush purple lavender & silver-green ornamental grass tufts along the planter arc
    const plantCount = 11;
    const ySoil = PY + 0.54;
    for (let i = 0; i < plantCount; i++) {
      const frac = (i + 0.5) / plantCount;
      const a = a0 + endAng + 0.04 + frac * (a1 - a0 - 2 * endAng - 0.08);
      const rOff = ((i % 3) - 1) * 0.09;
      const rPlant = 5.60 + rOff;
      const lx = PX + Math.cos(a) * rPlant;
      const lz = PZ_LOC + Math.sin(a) * rPlant;
      const seed = arcIdx * 31 + i * 7;

      if (i % 2 === 0) {
        // Purple lavender bush: silver-green foliage cushion + 4 blooming purple flower spikes
        const bush = new THREE.IcosahedronGeometry(0.27, 0);
        bush.scale(1.12, 0.72, 1.12);
        bush.rotateY(seed * 0.61);
        bush.translate(lx, ySoil + 0.14, lz);
        push(bush, i % 4 === 0 ? GRASS_TUFT_A : GRASS_TUFT_B);

        for (let s = 0; s < 4; s++) {
          const sa = seed + s * 1.57;
          const sr = 0.09 + (s % 2) * 0.05;
          const spike = new THREE.ConeGeometry(0.058, 0.34, 4);
          spike.rotateZ((s % 2 === 0 ? 1 : -1) * 0.18);
          spike.rotateY(sa);
          spike.translate(lx + Math.cos(sa) * sr, ySoil + 0.36 + (s % 2) * 0.05, lz + Math.sin(sa) * sr);
          push(spike, s % 2 === 0 ? LAVENDER_A : LAVENDER_B);
        }
      } else {
        // Silver-green ornamental grass tuft: compact crown + 4 fanned slender grass blades
        const crown = new THREE.IcosahedronGeometry(0.21, 0);
        crown.scale(1.05, 0.65, 1.05);
        crown.translate(lx, ySoil + 0.10, lz);
        push(crown, GRASS_TUFT_A);

        for (let b = 0; b < 4; b++) {
          const ba = seed * 0.4 + b * (Math.PI / 2) + 0.35;
          const blade = new THREE.BoxGeometry(0.055, 0.48 + (b % 2) * 0.10, 0.024);
          blade.translate(0, 0.24, 0);
          blade.rotateX(0.42);
          blade.rotateY(ba);
          blade.translate(lx, ySoil + 0.06, lz);
          push(blade, b % 2 === 0 ? GRASS_TUFT_B : GRASS_TUFT_A);
        }
      }
    }
  }

  // Two square tan concrete campus trash receptacles (0.68 x 0.68 x 0.94 m)
  // positioned symmetrically right at the two north/front tips of the curved terracotta planters
  for (const binAngle of [-0.68, Math.PI + 0.68]) {
    const rBin = 5.25;
    const bx = PX + Math.cos(binAngle) * rBin;
    const bz = PZ_LOC + Math.sin(binAngle) * rBin;
    const rotY = -binAngle;
    const yDeck = PY + 0.08;

    obox(bx, yDeck + 0.035, bz, 0.60, 0.07, 0.60, 0, rotY, 0, BIN_BASE);    // recessed concrete toe-kick
    obox(bx, yDeck + 0.460, bz, 0.68, 0.78, 0.68, 0, rotY, 0, BIN_BODY);    // main tan concrete body
    obox(bx, yDeck + 0.878, bz, 0.70, 0.055, 0.70, 0, rotY, 0, BIN_TRIM);   // beveled concrete collar
    obox(bx, yDeck + 0.923, bz, 0.64, 0.035, 0.64, 0, rotY, 0, BIN_BODY);   // top rim (total h = 0.94 m)
    obox(bx, yDeck + 0.935, bz, 0.42, 0.028, 0.42, 0, rotY, 0, BIN_LID);    // dark recessed lid
  }

  // =========================================================================
  // 8. SMOOTH WALKABLE GRASSY KNOLL / LITTLE HILL BEHIND THE STATUE (-113.5, -21.5)
  //    Elliptical cos^2 dome (rx = 14.5 m, rz = 10.5 m, rot = -0.52 rad, peak +1.65 m)
  //    strictly clear of the statue podium (r > 4.2 m from (-120.0, -33.2)),
  //    feathered -0.08 m into the terrain at the perimeter with exact floorAt() match.
  // =========================================================================
  const KNOLL_WX = -113.5;
  const KNOLL_WZ = -21.5;
  const KNOLL_RX = 14.5;
  const KNOLL_RZ = 10.5;
  const KNOLL_ROT = -0.52;
  const KNOLL_PEAK = 1.65;
  const K_COS = Math.cos(KNOLL_ROT);
  const K_SIN = Math.sin(KNOLL_ROT);

  function hillSurfaceDelta(wx, wz) {
    const dx = wx - KNOLL_WX;
    const dz = wz - KNOLL_WZ;
    const u = dx * K_COS + dz * K_SIN;
    const v = -dx * K_SIN + dz * K_COS;
    const r2 = (u * u) / (KNOLL_RX * KNOLL_RX) + (v * v) / (KNOLL_RZ * KNOLL_RZ);
    if (r2 >= 1) return -0.08;
    const rNorm = Math.sqrt(r2);

    // Keep hill strictly clear of the statue podium (r > 4.2 m from (-120.0, -33.2))
    const sd = Math.hypot(wx - CX, wz - CZ);
    let statueClear = 1;
    if (sd <= 4.2) {
      statueClear = 0;
    } else if (sd < 6.8) {
      const t = (sd - 4.2) / 2.6;
      statueClear = t * t * (3 - 2 * t);
    }

    const c = Math.cos(Math.PI * 0.5 * rNorm);
    const rimSink = 0.08 * Math.pow(rNorm, 10);
    return KNOLL_PEAK * c * c * statueClear - rimSink - 0.08 * (1 - statueClear);
  }

  function hillDelta(wx, wz) {
    const d = hillSurfaceDelta(wx, wz);
    return d > 0 ? d : 0;
  }

  {
    const angSegs = 24;
    const rings = [0.14, 0.28, 0.42, 0.56, 0.70, 0.82, 0.90, 0.96, 1.0];
    const colBase = new THREE.Color('#5c9043');
    const colMid = new THREE.Color(palette?.grass || '#639948');
    const colCrest = new THREE.Color('#6ca14e');
    const tmpCol = new THREE.Color();

    const kPos = [];
    const kCol = [];
    const kGlow = [];
    const kIdx = [];

    const addVert = (u, v) => {
      const wx = KNOLL_WX + u * K_COS - v * K_SIN;
      const wz = KNOLL_WZ + u * K_SIN + v * K_COS;
      const delta = hillSurfaceDelta(wx, wz);
      const wy = heightAt(wx, wz) - y0 + delta;
      kPos.push(wx - CX, wy, wz - CZ);

      const hNorm = Math.max(0, Math.min(1, delta / KNOLL_PEAK));
      if (hNorm <= 0.5) tmpCol.lerpColors(colBase, colMid, hNorm * 2);
      else tmpCol.lerpColors(colMid, colCrest, (hNorm - 0.5) * 2);
      kCol.push(tmpCol.r, tmpCol.g, tmpCol.b);
      kGlow.push(0);
    };

    // Vertex 0: crest center
    addVert(0, 0);
    for (let r = 0; r < rings.length; r++) {
      const rn = rings[r];
      for (let i = 0; i < angSegs; i++) {
        const a = (i / angSegs) * Math.PI * 2;
        addVert(rn * KNOLL_RX * Math.cos(a), rn * KNOLL_RZ * Math.sin(a));
      }
    }

    // Center fan (upward +y CCW winding)
    for (let i = 0; i < angSegs; i++) {
      const iNext = (i + 1) % angSegs;
      kIdx.push(0, 1 + iNext, 1 + i);
    }
    // Concentric rings
    for (let r = 0; r < rings.length - 1; r++) {
      const row0 = 1 + r * angSegs;
      const row1 = 1 + (r + 1) * angSegs;
      for (let i = 0; i < angSegs; i++) {
        const iNext = (i + 1) % angSegs;
        const p00 = row0 + i, p01 = row0 + iNext;
        const p10 = row1 + i, p11 = row1 + iNext;
        kIdx.push(p00, p11, p10, p00, p01, p11);
      }
    }

    const knollGeo = new THREE.BufferGeometry();
    knollGeo.setAttribute('position', new THREE.Float32BufferAttribute(kPos, 3));
    knollGeo.setAttribute('color', new THREE.Float32BufferAttribute(kCol, 3));
    knollGeo.setAttribute('aGlow', new THREE.Float32BufferAttribute(kGlow, 1));
    knollGeo.setIndex(kIdx);
    knollGeo.computeVertexNormals(); // silky-smooth interpolated lawn normals across the dome
    knollGeo.userData.smooth = true;
    parts.push(knollGeo);
  }

  // Merge all parts into ONE non-indexed BufferGeometry (1 draw call)
  const clean = parts.map(g => {
    const smooth = g.userData?.smooth;
    if (smooth && !g.attributes.normal) g.computeVertexNormals();
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    if (!smooth) {
      if (ni.attributes.normal) ni.deleteAttribute('normal');
      ni.computeVertexNormals();
    }
    return ni;
  });
  const geo = mergeGeometries(clean, false);

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(CX, y0, CZ);

  // Walkable surface height over the grassy knoll (-Infinity outside so terrain takes over)
  mesh.userData.floorAt = (x, z) => {
    const d = hillDelta(x, z);
    return d > 0 ? heightAt(x, z) + d : -Infinity;
  };

  // Tight world-space collision polygons:
  // 1) the slab of the podium and the foot of the plaque
  // 2-3) Two curved terracotta brick planter arcs at (-120.7, -52.5) as clean 6-point curved hulls
  const cosS = Math.cos(STATUE_ROT);
  const sinS = Math.sin(STATUE_ROT);
  const statueToWorld = (lx, lz) => [
    CX + lx * cosS + lz * sinS,
    CZ - lx * sinS + lz * cosS,
  ];
  const arcHull6 = (a0, a1, rIn, rOut) => {
    const aMid = (a0 + a1) * 0.5;
    return [
      [PLAZA_WX + Math.cos(a0) * rOut, PLAZA_WZ + Math.sin(a0) * rOut],
      [PLAZA_WX + Math.cos(aMid) * rOut, PLAZA_WZ + Math.sin(aMid) * rOut],
      [PLAZA_WX + Math.cos(a1) * rOut, PLAZA_WZ + Math.sin(a1) * rOut],
      [PLAZA_WX + Math.cos(a1) * rIn, PLAZA_WZ + Math.sin(a1) * rIn],
      [PLAZA_WX + Math.cos(aMid) * rIn, PLAZA_WZ + Math.sin(aMid) * rIn],
      [PLAZA_WX + Math.cos(a0) * rIn, PLAZA_WZ + Math.sin(a0) * rIn],
    ];
  };
  const block = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => statueToWorld(...p));
  mesh.userData.collide = [
    block(-HALF, HALF, BACK, FRONT),
    block(PLAQUE[0] - 0.5, PLAQUE[0] + 0.5, PLAQUE[1] - 0.5, PLAQUE[1] + 0.5),
    arcHull6(-0.55, 0.95, 4.25, 6.12),
    arcHull6(Math.PI - 0.95, Math.PI + 0.55, 4.25, 6.12),
  ];

  return mesh;
}

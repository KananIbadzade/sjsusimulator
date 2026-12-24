// landmarks/art_building.js: Art Building (ART, OSM w25774609), a U of flat-roofed wings around a court open to the
// north. The court is a notch outside the footprint ring, so it stays open and walkable.
// One local reference, data-images/main-campus/ART/art-building.jpg (overhead from the south). It
// decided the roof levels, the wall colours, the sunshades on the west, south and north-east court walls, the small
// windows, the maroon ground-floor strip, the navy block, the rooftop solar groups, the shelter and the grey hopper.
// Three ground photos of August 2024 show the court walls: brick red below, salmon above, large windows in white frames.
// Eight street level pictures of August 2024 show the outside: the east wall (orange storeys on a red ground floor, the door
// beside the navy block) and the navy ends of both wings with their doors. Positions along the walls are solved from them (0.3 m).
// Inferred: the glass under the west sunshades, the storey heights, the recess depths, and the red service door behind the
// shrub at the small steps in the east wall, where the pictures show steps and rails only.
// Roof levels are measured from USGS LiDAR: building.h is the main roof, and the red tower stands about 3 m above it.

import { addBlockText } from './garage_kit.js';

export default function artBuilding({ THREE, building, palette, paint, mergeGeometries, material }) {
  const R = building.rings[0], y0 = building.base, M = building.h;

  // Local frame at the south-west corner: +u along the south face (east-north-east), +v out of it (south-south-east).
  // Ring order: P0 SW, P1 NW, P2 court NW, P3 court SW, P4 court SE, P5 NE wing NW, P6 NE, P7-P9 navy block (SE, SW, NW).
  const [ox, oz] = R[0], theta = Math.atan2(R[9][1] - oz, R[9][0] - ox), cT = Math.cos(theta), sT = Math.sin(theta);
  const P = R.map(([x, z]) => [(x - ox) * cT + (z - oz) * sT, -(x - ox) * sT + (z - oz) * cT]);
  const mid = (i, j, k) => (P[i][k] + P[j][k]) / 2; // the ring is square to within 0.1 degree: snap it to straight lines
  const W = mid(0, 1, 0), CW = mid(2, 3, 0), CE = mid(4, 5, 0), E = mid(6, 7, 0), NW = mid(8, 9, 0); // u lines
  const S = mid(0, 9, 1), CS = mid(3, 4, 1), N1 = mid(1, 2, 1), N2 = mid(5, 6, 1), NS = mid(7, 8, 1); // v lines
  const TL = W + 11, TE = W + 14.2, STEP = CS - 10.8; // tower's lower and upper east sides; north edge of the high roof

  // Parapet tops, 0.35 m above the measured roofs: tower 15.4 m, main 12.35 m, north-east wing 8.3 m, navy block 5.5 m.
  const T = M + 3.05, L = M * 0.68, K = M * 0.46, FOOT = -0.6, PAR = 0.35, PW = 0.3;

  // Colours: SJSU palette first; the tints are read from art-building.jpg.
  const C = {
    cream: palette.wall, trim: palette.trim, glass: palette.glass, roof: palette.roof, floor: palette.paving,
    red: '#ad5643',      // south-west tower
    coat: '#b34534', coatDark: '#8e3526', // red plaster: west wall, ground floor and low wing of the east wall, door frames
    orange: '#cf8a45', orangeDark: '#b87633', // upper storeys of the east wall
    panel: '#23406f', seam: '#7d4a48', sign: '#e9e6dd', steel: '#c9cbc8', dark: '#2a2f36', // navy ends, letters, doors
    maroon: '#8c4f5c',   // ground-floor strip on the south face
    shade: '#c09a8c',    // dusty pink top of the sunshades
    navy: '#2f4a72', navyDark: '#263c5e', // roof stair house
    blue: '#3f66a0',     // small windows and blue glazing
    salmon: '#cf957d', court: '#dbae98', courtRed: '#ab4634', courtBrick: '#983b2d', pipe: '#a45a42', pane: '#7f97a3', // court walls (ground photos)
    solar: '#272c4a', frame: '#a9adb8', grey: '#8f9296',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const box = (u0, u1, v0, v1, ya, yb, col, glow) =>
    push(new THREE.BoxGeometry(u1 - u0, yb - ya, v1 - v0).translate((u0 + u1) / 2, (ya + yb) / 2, (v0 + v1) / 2), col, glow);
  const flat = (u0, u1, v0, v1, y, col, down = false) =>
    push(new THREE.PlaneGeometry(u1 - u0, v1 - v0).rotateX(down ? Math.PI / 2 : -Math.PI / 2).translate((u0 + u1) / 2, y, (v0 + v1) / 2), col);

  // Walls are named by the side they face. `line` is the wall's u (E, W) or v (S, N); a0..a1 runs along it.
  const SIDE = { S: [0, 1, true], E: [Math.PI / 2, 1, false], N: [Math.PI, -1, true], W: [-Math.PI / 2, -1, false] };
  const face = (side, line, a0, a1, ya, yb, col, glow) => {
    const [rot, , alongU] = SIDE[side], m = (a0 + a1) / 2;
    push(new THREE.PlaneGeometry(a1 - a0, yb - ya).rotateY(rot).translate(alongU ? m : line, (ya + yb) / 2, alongU ? line : m), col, glow);
  };
  // Box on a wall, from o0 to o1 metres outward of it.
  const on = (side, line, a0, a1, ya, yb, o0, o1, col, glow) => {
    const [, sg, alongU] = SIDE[side], p = line + sg * o0, q = line + sg * o1, lo = Math.min(p, q), hi = Math.max(p, q);
    if (alongU) box(a0, a1, lo, hi, ya, yb, col, glow); else box(lo, hi, a0, a1, ya, yb, col, glow);
  };
  // Recessed panel: back wall d metres behind the wall line, with its reveals, floor and soffit.
  const recess = (side, line, a0, a1, ya, yb, d, col, reveal) => {
    const [, sg, alongU] = SIDE[side], back = line - sg * d, lo = Math.min(line, back), hi = Math.max(line, back);
    face(side, back, a0, a1, ya, yb, col);
    face(alongU ? 'E' : 'S', a0, lo, hi, ya, yb, reveal);
    face(alongU ? 'W' : 'N', a1, lo, hi, ya, yb, reveal);
    const r = alongU ? [a0, a1, lo, hi] : [lo, hi, a0, a1];
    flat(...r, ya, C.floor);
    flat(...r, yb, reveal, true);
  };
  // Window strip whose head is at yb: a pale frame, one pane per bay of about 6 m, thin mullions at the third points.
  const strip = (side, line, a0, a1, yb, h = M * 0.14) => {
    on(side, line, a0, a1, yb - h, yb, -0.05, 0.05, C.trim);
    const n = Math.max(1, Math.round((a1 - a0) / 6)), bay = (a1 - a0) / n;
    for (let k = 0; k < n; k++) {
      const s = a0 + k * bay + 0.2, w = bay - 0.4;
      on(side, line, s, s + w, yb - h + 0.12, yb - 0.12, 0, 0.09, C.glass, 0.85);
      for (const f of [1 / 3, 2 / 3]) on(side, line, s + w * f - 0.05, s + w * f + 0.05, yb - h + 0.12, yb - 0.12, 0.05, 0.13, C.trim);
    }
  };
  // Horizontal sunshade: white slab with a tinted top, a window strip under it.
  const sunshade = (side, line, a0, a1, y, top = C.shade) => {
    on(side, line, a0, a1, y, y + 0.24, -0.05, 0.85, C.trim);
    on(side, line, a0, a1, y + 0.24, y + 0.29, -0.05, 0.85, top);
    strip(side, line, a0 + 0.3, a1 - 0.3, y - 0.06);
  };
  const smallWindow = (side, line, a, y) => {
    on(side, line, a - 0.5, a + 0.5, y - 0.75, y + 0.75, -0.05, 0.05, C.trim);
    on(side, line, a - 0.38, a + 0.38, y - 0.63, y + 0.63, 0, 0.09, C.blue, 0.85);
  };
  // Large window of the court walls: a white frame and a grid of panes.
  const gridWindow = (side, line, a0, a1, ya, yb, cols, rows) => {
    const at = line + SIDE[side][1] * 0.08, bar = line + SIDE[side][1] * 0.1;
    on(side, line, a0, a1, ya, yb, -0.05, 0.06, C.trim);
    face(side, at, a0 + 0.1, a1 - 0.1, ya + 0.1, yb - 0.1, C.pane, 0.6);
    for (let k = 1; k < cols; k++) { const a = a0 + (a1 - a0) * k / cols; face(side, bar, a - 0.045, a + 0.045, ya + 0.1, yb - 0.1, C.trim); }
    for (let k = 1; k < rows; k++) { const y = ya + (yb - ya) * k / rows; face(side, bar + SIDE[side][1] * 0.01, a0 + 0.1, a1 - 0.1, y - 0.035, y + 0.035, C.trim); }
  };
  // Double door of steel and glass with a light above it, on the back wall of a recess.
  const doors = (side, line, a0, a1, ya, yb) => {
    const m = (a0 + a1) / 2, sill = yb - 0.62;
    on(side, line, a0, a1, ya, yb, 0, 0.07, C.steel);
    for (const [p, q] of [[a0 + 0.1, m - 0.04], [m + 0.04, a1 - 0.1]]) {
      on(side, line, p + 0.08, q - 0.08, ya + 0.22, ya + 0.98, 0.05, 0.09, C.glass, 0.5);
      on(side, line, p + 0.08, q - 0.08, ya + 1.12, sill - 0.12, 0.05, 0.09, C.glass, 0.85);
      on(side, line, q - 0.02, q + 0.02, ya + 0.02, sill, 0.05, 0.085, C.grey);
    }
    on(side, line, a0 + 0.12, a1 - 0.12, sill + 0.06, yb - 0.1, 0.05, 0.09, C.glass, 0.85);
    for (const s of [-1, 1]) on(side, line, m + s * 0.14 - 0.02, m + s * 0.14 + 0.02, ya + 0.85, ya + 1.25, 0.09, 0.14, C.dark);
  };
  // Thin seams between the panels of a navy wall. Seams across stand a little further out than seams up.
  const seams = (side, line, ups, a0, a1, across, ya, yb, skip = () => false) => {
    for (const a of ups) if (!skip(a)) on(side, line, a - 0.025, a + 0.025, ya, yb, 0, 0.02, C.seam);
    for (const y of across) on(side, line, a0, a1, y - 0.025, y + 0.025, 0, 0.03, C.seam);
  };
  // Letters on a wall: `right` is the way they run along the wall, +1 or -1.
  const words = (side, line, mid, y, h, right) => addBlockText('ART & DESIGN', { sCenter: 0, yCenter: y, letterH: h, emitRect: (s0, s1, y0, y1) => {
    const p = mid + right * s0, q = mid + right * s1;
    on(side, line, Math.min(p, q), Math.max(p, q), y0, y1, 0.03, 0.07, C.sign);
  } });
  // North end of a wing: navy panels in a red frame, with a red door recess. `door` is the edge of the door nearest to u0.
  const DOOR = 2.5, LINTEL = 2.75, DEEP = 1.2;
  const navyEnd = (line, u0, u1, top, door, sign) => {
    const d1 = door + DOOR, y1 = top - PAR;
    face('N', line, u0, door, FOOT, y1, C.panel); face('N', line, d1, u1, FOOT, y1, C.panel); face('N', line, door, d1, LINTEL, y1, C.panel);
    face('N', line, door, d1, FOOT, 0.02, C.floor);
    recess('N', line, door, d1, 0.02, LINTEL, DEEP, C.coat, C.coat);
    for (const [a, b] of [[door - 0.16, door], [d1, d1 + 0.16]]) on('N', line, a, b, FOOT, LINTEL + 0.16, 0, 0.1, C.coat);
    on('N', line, door, d1, LINTEL, LINTEL + 0.16, 0, 0.1, C.coat);
    doors('N', line + DEEP, door + 0.35, d1 - 0.35, 0.04, 2.6);
    on('N', line + DEEP, door + 0.7, d1 - 0.7, 2.64, 2.7, 0, 0.12, C.trim, 0.6);
    for (const [a, b] of [[u0, u0 + 0.34], [u1 - 0.34, u1]]) on('N', line, a, b, FOOT, top, 0, 0.42, C.coat);
    on('N', line, u0 + 0.34, u1 - 0.34, top - 0.16, top, 0, 0.42, C.coat);
    const n = 7, ups = Array.from({ length: n - 1 }, (_, k) => u0 + (u1 - u0) * (k + 1) / n), across = [LINTEL + 0.19];
    for (let y = LINTEL + 2.95; y < y1 - 0.8; y += 2.75) across.push(y);
    seams('N', line, ups, u0 + 0.34, u1 - 0.34, across, 0, top - 0.16, a => a > door - 0.2 && a < d1 + 0.2);
    for (const a of ups) if (a > door - 0.2 && a < d1 + 0.2) on('N', line, a - 0.025, a + 0.025, LINTEL + 0.22, top - 0.16, 0, 0.02, C.seam);
    words('N', line, sign, 2.35, 0.27, -1);
  };
  const HEAD = [0.89 * M, 0.56 * M, 0.23 * M]; // window heads / sunshades of the three storeys

  // 1. West wing. West face: brick with three sunshades that run on across the tower (overhead).
  face('W', W, N1, CS, FOOT, M - PAR, C.coat);
  for (const y of HEAD) sunshade('W', W, N1 + 0.6, S - 0.5, y);
  navyEnd(N1, W, CW, M, W + 7.3, W + 5.7);
  // Court side: a row of tall windows on the ground floor between red bands; above it only the two bays by the corner have any.
  face('E', CW, N1, CS, 0.75, M - PAR, C.court);
  face('E', CW, N1, CS, FOOT, 0.75, C.courtRed);
  on('E', CW, N1, CS, 3.6, 3.74, -0.05, 0.06, C.courtRed);
  for (let k = 0; k < 8; k++) {
    const b = (CS - N1) / 8, a = N1 + b * k;
    gridWindow('E', CW, a + 0.55, a + b - 0.55, 0.95, 3.5, 5, 5);
    if (k > 5) for (const [ya, yb] of [[4.9, 6.9], [8.5, 11.3]]) gridWindow('E', CW, a + 0.55, a + b - 0.55, ya, yb, 4, 3);
    else on('E', CW, a + b - 0.03, a + b + 0.03, 3.74, M - PAR, -0.05, 0.03, '#c99a85');
  }
  on('E', CW, N1, N1 + (CS - N1) * 0.75, 7.6, 7.66, -0.05, 0.03, '#c99a85');

  // 2. South-west tower: the highest roof. Its upper storey reaches 3.2 m further east, over the main roof.
  const NOTCH = [TL - 2.2, 0.25 * M]; // glazed recess at the foot of the tower's south wall (overhead)
  face('W', W, CS, S, FOOT, T - PAR, C.red);
  face('S', S, W, NOTCH[0], FOOT, T - PAR, C.red);
  face('S', S, NOTCH[0], TL, FOOT, 0.1, C.floor);
  recess('S', S, NOTCH[0], TL, 0.1, NOTCH[1], 1.6, C.red, C.red);
  on('S', S - 1.6, NOTCH[0] + 0.15, TL - 0.15, 0.12, NOTCH[1] - 0.1, 0, 0.06, C.trim);
  for (let k = 0; k < 2; k++) on('S', S - 1.6, NOTCH[0] + 0.25 + k * 0.88, NOTCH[0] + 1.07 + k * 0.88, 0.22, NOTCH[1] - 0.2, 0.03, 0.1, C.blue, 0.85);
  face('S', S, NOTCH[0], TL, NOTCH[1], T - PAR, C.red);
  face('S', S, TL, TE, M, T - PAR, C.red);
  face('N', CS, W, TE, M - PAR, T - PAR, C.red);
  face('E', TE, CS, S, M - PAR, T - PAR, C.red);

  // 3. South bar. South face: two sunshades, four small windows, and a maroon ground-floor strip that drops to the
  //    ground at its east end (overhead).
  const B0 = W + 22.4, B1 = E - 23.2, YA = 0.12 * M, YB = 0.22 * M;
  face('S', S, TL, B0, FOOT, M - PAR, C.cream);
  face('S', S, B0, B1, FOOT, YA, C.cream);
  face('S', S, B1, NW, FOOT, 0.1, C.floor);
  recess('S', S, B0, B1, YA, YB, 0.4, C.maroon, C.maroon);
  recess('S', S, B1, NW, 0.1, YB, 0.4, C.maroon, C.maroon);
  face('S', S, B0, NW, YB, M - PAR, C.cream);
  face('S', S, NW, E, K - PAR, M - PAR, C.cream);
  for (const y of HEAD.slice(0, 2)) sunshade('S', S, B0, E - 19.6, y);
  for (const a of [TL + 2, E - 13.5]) for (const f of [0.34, 0.68]) smallWindow('S', S, a, f * M);
  face('N', CS, CW, CE, 3.35, M - PAR, C.salmon); // the court wall
  face('N', CS, CW, CE, FOOT, 3.35, C.courtRed);
  for (let k = 0; k < 9; k++) {
    const b = (CE - CW) / 9, a = CW + b * k;
    for (const [ya, yb, rows] of [[1, 3, 3], [4.9, 6.9, 3], [8.5, 11.3, 4]]) gridWindow('N', CS, a + 0.45, a + b - 0.45, ya, yb, 5, rows);
    if (k === 1 || k === 5) on('N', CS, a - 0.09, a + 0.09, FOOT, M - PAR, -0.05, 0.16, C.pipe);
  }

  // 4. North-east wing, one storey lower; the main roof runs 10.8 m into it. Its court face has a recessed brick storey,
  //    two pale sunshades, small windows at the north end and a blue second-storey strip at the inner corner (overhead).
  const Y1 = 0.25 * M;
  face('W', CE, N2, STEP, Y1, L - PAR, C.courtRed);
  face('W', CE, STEP, CS, Y1, M - PAR, C.courtRed);
  face('W', CE, N2, CS, FOOT, 0.1, C.floor);
  face('W', CE, N2, N2 + 0.4, 0.1, Y1, C.courtBrick);
  recess('W', CE, N2 + 0.4, CS, 0.1, Y1, 0.4, C.courtBrick, C.courtBrick);
  for (let k = 0; k < 5; k++) {
    const b = (STEP - N2 - 3) / 5, a = N2 + 3 + b * k;
    gridWindow('W', CE + 0.4, a + 0.35, a + b - 0.35, 0.95, 2.75, 5, 3);
    gridWindow('W', CE, a + 0.35, a + b - 0.35, 4.75, 6.7, 5, 3);
  }
  for (const y of [Y1 + 0.02, 6.95]) for (let k = 0; k < 4; k++) on('W', CE, N2 + 2.6, STEP - 0.3, y + k * 0.13, y + k * 0.13 + 0.05, 0.05 - (k ? 0 : 0.1), 0.95 - k * 0.2, C.frame); // sunshades of metal slats
  smallWindow('W', CE, N2 + 1.5, 0.46 * M);
  on('W', CE, CS - 4.6, CS - 0.3, 0.34 * M, 0.52 * M, -0.05, 0.05, C.trim);
  for (let k = 0; k < 4; k++) on('W', CE, CS - 4.5 + k * 1.05, CS - 3.55 + k * 1.05, 0.35 * M, 0.51 * M, 0, 0.09, C.blue, 0.85);
  navyEnd(N2, CE, E, L, E - 10.1, E - 5.9);
  on('N', N2, E - 12.25, E - 11.6, 3.15, 4.95, 0, 0.08, C.coat); // the narrow window beside the door
  on('N', N2, E - 12.16, E - 11.69, 3.25, 4.85, 0.05, 0.1, C.pane, 0.85);
  face('N', STEP, CE, E, L - PAR, M - PAR, C.orange);

  // East wall. North of STEP it is red, with four large windows and a pair of narrow ones over each other; south of it two
  // orange storeys stand 0.18 m out over a red ground floor, with the entrance and a navy field for the name beside it.
  const OUT = 0.18, FLOOR2 = 3.7, IN0 = S - 6, IN1 = S - 3.4;
  face('E', E, N2, STEP, FOOT, L - PAR, C.coat);
  for (let k = 0; k < 4; k++) gridWindow('E', E, STEP - 4.6 - k * 5.1, STEP - 0.35 - k * 5.1, 1.2, 3.6, 4, 4);
  for (const [ya, yb] of [[1, 3.15], [5.2, 7.2]]) gridWindow('E', E, N2 + 2.9, N2 + 3.95, ya, yb, 1, 2);
  face('E', E, STEP, IN0, FOOT, FLOOR2, C.coat);
  face('E', E, IN0, IN1, FOOT, 0.02, C.floor);
  recess('E', E, IN0, IN1, 0.02, 3.25, 0.5, C.coat, C.coat);
  face('E', E, IN0, IN1, 3.25, FLOOR2, C.coat);
  face('E', E, IN1, S, FOOT, FLOOR2, C.dark);
  doors('E', E - 0.5, IN0 + 0.45, IN1 - 0.2, 0.04, 3);
  on('E', E - 0.5, IN0 + 0.7, IN1 - 0.6, 3.08, 3.14, 0, 0.12, C.trim, 0.6);
  for (const a of [IN0 - 0.14, IN1]) on('E', E, a, a + 0.14, FOOT, FLOOR2, 0, 0.1, C.coat);
  on('E', E, IN0 - 0.52, IN0 - 0.27, 1.3, 1.6, 0, 0.03, C.blue);
  words('E', E, (IN1 + 0.14 + S) / 2, 2.4, 0.27, -1);
  on('E', E, STEP, S, FLOOR2, M, 0, OUT, C.orange);
  on('E', E, STEP, S, FLOOR2, FLOOR2 + 0.14, OUT, OUT + 0.08, C.orangeDark);
  on('E', E, STEP, S, M - 0.2, M, OUT, OUT + 0.08, C.orangeDark);
  for (let k = 0; k < 5; k++) { // five bays of windows in both storeys
    const a = STEP + 0.9 + k * 4.88;
    gridWindow('E', E + OUT, a, a + 4, 5.2, 7.35, 4, 3);
    gridWindow('E', E + OUT, a, a + 4, 8.7, 11.2, 4, 4);
  }
  on('E', E, N2 + 5, STEP + 4, 0.98, 1.05, 0, 0.07, C.coatDark); // a pipe under the windows
  const SV = STEP + 5.1; // the service door
  on('E', E, SV - 0.55, SV + 0.55, 0.2, 2.35, 0, 0.04, C.coatDark);
  on('E', E, SV - 0.47, SV + 0.47, 0.22, 2.27, 0.02, 0.06, C.coat);
  on('E', E, SV + 0.3, SV + 0.42, 1.18, 1.24, 0.06, 0.12, C.steel);
  on('E', E, STEP + 9.8, STEP + 10.3, 0.75, 1.3, 0, 0.04, C.trim);

  // 5. Navy south-east block: half the main height, with thin seams, a small window and black pipes in the corner.
  for (const [side, line, a0, a1] of [['W', NW, S, NS], ['S', NS, NW, E], ['E', E, S, NS]]) {
    face(side, line, a0, a1, FOOT, K - PAR, C.panel);
    seams(side, line, [1, 2, 3].map(k => a0 + (a1 - a0) * k / 4), a0, a1, [1.75, 3.5], FOOT, K - PAR);
  }
  gridWindow('E', E, S + 0.55, S + 1.45, 1.55, 2.95, 1, 2);
  for (const a of [S + 0.08, S + 0.24]) on('E', E, a, a + 0.1, FOOT, K, 0.02, 0.12, C.dark);

  // 6. Flat roofs, and parapets in the colour of the wall below them. Runs along v stop where a run along u passes.
  const par = (u0, u1, v0, v1, top, col) => box(u0, u1, v0, v1, top - PAR, top, col);
  const yM = M - PAR, yL = L - PAR;
  flat(W, CW, N1, CS, yM, C.roof);
  flat(TE, E, CS, S, yM, C.roof);
  flat(CE, E, STEP, CS, yM, C.roof);
  par(W, CW, N1, N1 + PW, M, C.coat);
  par(W, W + PW, N1 + PW, CS, M, C.coat);
  par(CW - PW, CW, N1 + PW, CS, M, C.court);
  par(CW - PW, CE + PW, CS, CS + PW, M, C.salmon);
  par(CE, CE + PW, STEP + PW, CS, M, C.courtRed);
  par(CE, E, STEP, STEP + PW, M, C.orange);
  par(E - PW, E, STEP + PW, S - PW, M, C.orange);
  par(TE, E, S - PW, S, M, C.cream);
  box(TL, TE, S - PW, S, yM, M, C.cream); // the cream wall's top runs on to the tower
  const rim = (u0, u1, v0, v1, top, col) => { // roof and parapet around a rectangle
    flat(u0, u1, v0, v1, top - PAR, C.roof);
    par(u0, u1, v0, v0 + PW, top, col); par(u0, u1, v1 - PW, v1, top, col);
    par(u0, u0 + PW, v0 + PW, v1 - PW, top, col); par(u1 - PW, u1, v0 + PW, v1 - PW, top, col);
  };
  rim(W, TE, CS, S, T, C.red);
  rim(CE, E, N2, STEP, L, C.coat);
  rim(NW, E, S, NS, K, C.panel);

  // 7. Rooftop solar groups: one string per row from north to south, one digit per panel (overhead).
  const panels = (u, v, du, dv, rows) => rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '0') return;
    const a = W + u + i * du, b = S + v + j * dv, y = yM + 0.5;
    box(a, a + du, b, b + dv, y, y + 0.08, C.frame);
    flat(a + 0.05, a + du - 0.05, b + 0.05, b + dv - 0.05, y + 0.12, C.solar);
    if (rows[j + 1]?.[i] !== '1') box(a + 0.1, a + 0.2, b + dv - 0.2, b + dv - 0.1, yM, y, C.grey); // posts on the south edge
  }));
  panels(2.0, -40.0, 1.94, 1.6, ['11000', '11111', '11111', '11111', '11100', '11111', '11111', '11011', '11111', '11111']);
  panels(18.8, -9.8, 2.2, 1.62, ['1110', '1111', '1111', '0111']);
  panels(33.1, -11.3, 2.03, 1.55, ['111111', '111111', '111000', '111000', '111000', '111000']);
  panels(46.2, -11.3, 1.98, 1.55, Array(6).fill('111111'));

  // 8. Roof stair house with its outside steps, and a pale roof vent (overhead).
  const u1 = W + 62, v1 = S - 7.4, hs = 0.26 * M, yS = yM + hs;
  box(u1, u1 + 4, v1, v1 + 4, yM - 0.05, yS, C.navy);
  box(u1 + 0.3, u1 + 3.7, v1 + 0.3, v1 + 3.7, yS - 0.05, yS + 0.04, C.roof);
  on('W', u1, v1 + 0.5, v1 + 1.5, yM + 0.62, yS - 0.15, -0.05, 0.05, C.trim);
  on('S', v1 + 4, u1 + 1.6, u1 + 2.5, yM + 1.1, yM + 2, -0.05, 0.05, C.trim);
  on('S', v1 + 4, u1 + 1.7, u1 + 2.4, yM + 1.2, yM + 1.9, 0, 0.09, C.glass, 0.85);
  box(u1 - 1.4, u1 - 0.06, v1 + 0.3, v1 + 1.7, yM - 0.05, yM + 0.6, C.trim);
  for (let k = 0; k < 3; k++) box(u1 - 1.4, u1 - 0.06, v1 + 1.7 + k * 0.5, v1 + 2.2 + k * 0.5, yM - 0.05, yM + 0.45 - k * 0.15, C.trim);
  box(W + 71.2, W + 73.4, S - 25, S - 22.8, yM - 0.05, yM + 1, C.trim);
  box(W + 71.4, W + 73.2, S - 24.8, S - 23, yM + 0.9, yM + 1.04, C.roof);

  // 9. Outside the footprint, with no collision: shelter on the south wall, grey hopper unit by the west wall (overhead).
  const sh = W + 18.5;
  box(sh - 0.1, sh + 3.8, S + 0.02, S + 1.9, 2.35, 2.5, C.grey);
  for (const a of [sh, sh + 1.8, sh + 3.6]) box(a, a + 0.1, S + 1.7, S + 1.8, FOOT, 2.35, C.grey);
  for (const a of [sh + 0.15, sh + 1.95]) box(a, a + 1.6, S + 1.73, S + 1.77, 0.3, 2.1, C.trim);
  const hu = W - 2.3, hv = S - 3.2;
  box(hu - 0.95, hu + 0.95, hv - 0.95, hv + 0.95, 0.3 * M, 0.56 * M, C.grey);
  for (const a of [hu - 0.8, hu + 0.6]) for (const b of [hv - 0.8, hv + 0.6]) box(a, a + 0.2, b, b + 0.2, FOOT, 0.3 * M, C.grey);
  for (const b of [hv - 1.7, hv - 2.8]) push(new THREE.CylinderGeometry(0.5, 0.5, 0.4 * M - FOOT, 12).translate(hu, (0.4 * M + FOOT) / 2, b), C.grey);

  const geo = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = -theta;
  // The door recesses are open to the player: the outline follows them.
  const world = (u, v) => [ox + u * cT - v * sT, oz + u * sT + v * cT];
  const notch = (v, a) => [[a, v], [a, v + DEEP], [a + DOOR, v + DEEP], [a + DOOR, v]].map(p => world(...p));
  mesh.userData.collide = [[...R.slice(0, 2), ...notch(N1, W + 7.3), ...R.slice(2, 6), ...notch(N2, E - 10.1), ...R.slice(6)]];
  return mesh;
}

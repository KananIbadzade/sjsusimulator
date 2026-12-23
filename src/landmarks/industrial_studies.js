// landmarks/industrial_studies.js: Industrial Studies (IS, OSM w25774737), a two-storey shop building of about 1960 on
// E San Fernando and 9th Street: a long east bar with three arms to the west around two open service yards.
// Plan: the footprint. Levels: medians of the 2020 LiDAR (roof 8.47, parapet rim 9.4, middle arm 5.07 with rim 5.3,
// raised block 9.3, roof box 10.35, window sills 1.7 and 5.2, sunshade ledges 7.44 / 3.75 in the yards, 6.63 / 2.97 south).
// Seen at ground level (Mapillary 360 captures: 9th Street mall and south walk 2022, San Fernando Street 2026; archive
// photo calisphere.org/item/81460de04cfe942bfad48f54f9f6ba0c): north and east window grid over a red base, south window
// strips under ledges between white posts, main entrance, framed brick end panel with its sign, fenced bike pad.
// Seen in the overhead only (data-images/main-campus/IS): west ends, yard walls, doors, dark red canopy, roof box.
// Inferred: window strips under the yard ledges (as on the south face), windows on the yard side of the south arm (LiDAR
// sills), the doors under the west canopies, and the plain walls at the north-east step.

import { walkKit } from './walk_kit.js';

export default function industrialStudies({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  // Campus frame: +u east-north-east, +v south-south-east. Heights below are world levels for a pad at 0.07.
  const K = Math.hypot(0.8585, 0.5128), cT = 0.8585 / K, sT = 0.5128 / K, lift = building.base - 0.07;
  const groundAt = (u, v) => heightAt(u * cT + v * sT, v * cT - u * sT) - lift;

  const FOOT = -0.9, RIM = 9.4, WALL = RIM - 0.3, DECK = 8.47, MRIM = 5.3, MDECK = 5.07;
  const W = 133.26, N = -257.6, E = 197.89, S = -149.58, BAR = 169.9;         // outer faces; west face of the bar
  const NS = -229.66, MN = -211.55, MS = -188.93, SN = -169.21;                   // yard faces of the three arms
  const E1 = 194.77, V1 = -245.94, E2 = 198.65, V2 = -242.09;                   // north-east step
  const E3 = 195.06, V3 = -156.57, P0 = 188.29, PS = -148.1;                  // south-east block with the sign panel
  const R0 = 164.7, RN = -205.3, RS = -193.2;                                 // raised block over the middle arm
  const HIGH = [[W, N], [E1, N], [E1, V1], [E2, V1], [E2, V2], [E, V2], [E, V3], [E3, V3], [E3, PS], [P0, PS], [P0, S], [W, S],
    [W, SN], [BAR, SN], [BAR, RS], [R0, RS], [R0, RN], [BAR, RN], [BAR, NS], [W, NS]];
  const MID = [[W, MN], [BAR, MN], [BAR, MS], [W, MS]];
  const ROWS = [[1.7, 3.75], [5.2, 7.35]], SOUTH = [[1.5, 2.77], [5.2, 6.43]]; // window sills and heads

  const C = {
    wall: '#dccbbd',            // pinkish beige paint, street sides and west ends
    base: '#b4655c',            // red painted base
    brick: '#ac6a56', white: '#ece6db', trim: palette.trim, glass: palette.glass, blue: '#4f6d9c',
    ledge: '#bdb5aa',           // weathered tops of the ledges
    canopy: '#6d3340',          // dark red canopy in the north yard
    door: '#e4e3e1', panel: '#a3a6a5', roof: palette.roof, box: '#d9d9da', paving: palette.paving, dark: '#33363a',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const box = (u0, u1, v0, v1, ya, yb, col, glow) =>
    push(new THREE.BoxGeometry(u1 - u0, yb - ya, v1 - v0).translate((u0 + u1) / 2, (ya + yb) / 2, (v0 + v1) / 2), col, glow);
  // Box on a wall that faces `side`: a0..a1 along it, o0..o1 outward from its line.
  const on = (side, line, a0, a1, ya, yb, o0, o1, col, glow) => {
    const sg = side === 'E' || side === 'S' ? 1 : -1, p = line + sg * o0, q = line + sg * o1, lo = Math.min(p, q), hi = Math.max(p, q);
    if (side === 'N' || side === 'S') box(a0, a1, lo, hi, ya, yb, col, glow); else box(lo, hi, a0, a1, ya, yb, col, glow);
  };
  // Flat front-facing panel on a wall, o metres outward of its line.
  const TURN = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
  const plate = (side, line, a0, a1, ya, yb, o, col, glow) => {
    const p = line + (side === 'E' || side === 'S' ? o : -o), m = (a0 + a1) / 2, alongU = side === 'N' || side === 'S';
    push(new THREE.PlaneGeometry(a1 - a0, yb - ya).rotateY(TURN[side]).translate(alongU ? m : p, (ya + yb) / 2, alongU ? p : m), col, glow);
  };
  // Wall, 0.3 m thick. Its ends stop just short of the corner so that two walls never share a face.
  const wall = (side, line, a0, a1, ya, yb, col) => on(side, line, a0 + 0.012, a1 - 0.012, ya, yb, -0.3, 0, col);

  // Street wall with windows: n equal bays, each a four-light window between piers 1.22 m wide (photos).
  const window4 = (side, line, a0, a1, [ya, yb]) => {
    plate(side, line, a0, a1, ya, yb, -0.2, C.glass, 0.85);
    plate(side, line, a0, a1, ya, ya + 0.53, -0.17, C.panel);
    for (const [p, q] of [[ya, ya + 0.09], [ya + 0.5, ya + 0.56], [yb - 0.5, yb - 0.44], [yb - 0.08, yb]]) plate(side, line, a0, a1, p, q, -0.12, C.trim);
    for (let k = 0; k <= 4; k++) { const a = a0 + 0.05 + (a1 - a0 - 0.1) * k / 4; on(side, line, a - 0.05, a + 0.05, ya, yb, -0.2, -0.08, C.trim); }
  };
  const grid = (side, line, a0, a1, n, base, col) => {
    const w = (a1 - a0) / n;
    wall(side, line, a0, a1, FOOT, 1.6, base);
    wall(side, line, a0, a1, 1.6, ROWS[0][0], col);
    wall(side, line, a0, a1, ROWS[0][1], ROWS[1][0], col);
    wall(side, line, a0, a1, ROWS[1][1], WALL, col);
    for (const row of ROWS) for (let k = 0; k <= n; k++) {
      wall(side, line, k ? a0 + k * w - 0.61 : a0, k < n ? a0 + k * w + 0.61 : a1, ...row, col);
      if (k < n) window4(side, line, a0 + k * w + 0.6, a0 + (k + 1) * w - 0.6, row);
    }
  };
  // Continuous window strip with thin mullions, set back in the wall.
  // At an inner corner it stops at a jamb (J), so that the recess is closed.
  const J = 0.3;
  const strip = (side, line, a0, a1, [ya, yb]) => {
    on(side, line, a0, a1, ya, yb, -0.28, -0.2, C.glass, 0.85);
    on(side, line, a0, a1, ya, ya + 0.08, -0.2, -0.05, C.trim);
    const n = Math.round((a1 - a0) / 1.02);
    for (let k = 1; k < n; k++) { const a = a0 + (a1 - a0) * k / n; on(side, line, a - 0.035, a + 0.035, ya, yb, -0.2, -0.12, C.trim); }
  };
  const ledge = (side, line, a0, a1, y, out) => { // y is the measured top
    on(side, line, a0, a1, y - 0.2, y - 0.03, -0.05, out, C.white);
    on(side, line, a0, a1, y - 0.03, y, -0.05, out - 0.06, C.ledge);
  };
  const door = (side, line, a, w, ya, h = 2.2, col = C.door) => {
    on(side, line, a - w / 2 - 0.08, a + w / 2 + 0.08, ya, ya + h + 0.08, -0.25, 0.05, C.trim);
    on(side, line, a - w / 2, a + w / 2, ya, ya + h, 0, 0.09, col);
  };

  // 1. North face (10 bays), east face (14 bays) and the yard side of the south arm (6 bays): the same 6.1 m module.
  grid('N', N, W, E1, 10, C.base, C.wall);
  grid('E', E, V2, V3, 14, C.base, C.wall);
  grid('N', SN, W, BAR, 6, C.brick, C.wall);
  for (const w of [['E', E1, N, V1], ['N', V1, E1 - 0.3, E2], ['E', E2, V1, V2], ['S', V2, E - 0.3, E2], ['S', V3, E3 - 0.3, E]]) {
    wall(...w, FOOT, 1.6, C.base);
    wall(...w, 1.6, WALL, C.wall);
  }

  // 2. South-east block. East side: one window bay. South side: brick panel in a white frame, with the sign.
  const [B0, B1] = [-155, -150.1];
  wall('E', E3, V3, PS, FOOT, 1.6, C.base);
  for (const [a, b] of [[1.6, ROWS[0][0]], [ROWS[0][1], ROWS[1][0]], [ROWS[1][1], WALL]]) wall('E', E3, V3, PS, a, b, C.wall);
  for (const row of ROWS) {
    wall('E', E3, V3, B0 + 0.02, ...row, C.wall);
    wall('E', E3, B1 - 0.02, PS, ...row, C.wall);
    window4('E', E3, B0, B1, row);
  }
  wall('W', P0, S - 0.3, PS, FOOT, WALL, C.white);
  on('S', PS, P0 + 0.3, E3 - 0.3, FOOT, WALL, -0.3, -0.07, C.brick);
  on('S', PS, P0 + 0.012, P0 + 0.36, FOOT, WALL, -0.29, 0, C.white);
  on('S', PS, E3 - 0.36, E3 - 0.012, FOOT, WALL, -0.29, 0, C.white);
  // Letters 0.42 m high as strokes on a 2 x 4 grid.
  const FONT = {
    I: [[1, 0, 1, 4]], N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]], D: [[0, 0, 0, 4], [0, 4, 1.5, 4], [1.5, 4, 2, 3], [2, 3, 2, 1], [2, 1, 1.5, 0], [1.5, 0, 0, 0]],
    U: [[0, 4, 0, 0], [0, 0, 2, 0], [2, 0, 2, 4]], S: [[2, 4, 0, 4], [0, 4, 0, 2], [0, 2, 2, 2], [2, 2, 2, 0], [2, 0, 0, 0]], T: [[0, 4, 2, 4], [1, 4, 1, 0]],
    R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 2], [2, 2, 0, 2], [0.8, 2, 2, 0]], A: [[0, 0, 1, 4], [1, 4, 2, 0], [0.4, 1.4, 1.6, 1.4]],
    L: [[0, 4, 0, 0], [0, 0, 2, 0]], E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.7, 2], [0, 0, 2, 0]],
  };
  [['INDUSTRIAL', 3.65], ['STUDIES', 3.0]].forEach(([word, y]) => [...word].forEach((c, i) => {
    for (const [a, b, p, q] of FONT[c]) {
      const s = 0.105, du = (p - a) * s * 1.1, dy = (q - b) * s, L = Math.hypot(du, dy);
      push(new THREE.BoxGeometry(L + 0.05, 0.06, 0.05).rotateZ(Math.atan2(dy, du))
        .translate(P0 + 0.76 + i * 0.375 + (a + p) / 2 * s * 1.1, y + (b + q) / 2 * s, PS + 0.0), C.dark);
    }
  }));

  // 3. South face: nine 6.1 m bays between white posts, two ledges, a deep white top band; the last bay is the entrance.
  const BAY = (P0 - W) / 9, D0 = P0 - BAY, DV = S - 1.8;
  wall('S', S, W, D0, FOOT, SOUTH[0][0], C.brick);
  wall('S', S, W, D0 + 0.03, SOUTH[0][1], SOUTH[1][0], C.brick);
  wall('S', S, W, P0, SOUTH[1][1], WALL, C.white);
  for (const [ya, yb] of SOUTH) wall('S', S, W, W + 0.35, ya, yb, C.wall);
  strip('S', S, W + 0.33, D0, SOUTH[0]);
  strip('S', S, W + 0.33, P0, SOUTH[1]);
  ledge('S', S, W + 0.05, P0 - 0.01, 2.97, 1.85);
  ledge('S', S, W + 0.05, P0 - 0.01, 6.63, 1.85);
  for (let k = 1; k < 9; k++) for (const [ya, yb] of [[FOOT, 2.76], [2.98, 6.42]]) on('S', S, W + k * BAY - 0.15, W + k * BAY + 0.15, ya, yb, -0.2, 0.16, C.white);
  wall('S', S, D0, P0, SOUTH[0][1], SOUTH[1][0], C.white);
  wall('S', S, D0, D0 + 0.6, FOOT, SOUTH[0][1], C.white);
  // Entrance: doors 1.8 m behind the face, a glass sidelight, five leaves, glass over them (2022 photo).
  box(D0 + 0.3, P0, DV - 0.3, S + 0.02, FOOT, 0.2, C.paving);
  box(D0 + 0.29, D0 + 0.59, DV, S - 0.02, 0.2, 2.78, C.white);
  box(P0 - 0.01, P0 + 0.28, DV, S - 0.31, 0.2, 2.78, C.white);
  box(D0 + 0.3, P0, DV - 0.2, S - 0.31, 2.78, 2.9, C.white);
  box(D0 + 0.5, P0, DV - 0.2, DV, 0.15, 2.8, C.glass, 0.85);
  const L0 = D0 + 1.45, LW = (P0 - 0.12 - L0) / 5;
  box(D0 + 0.59, P0 - 0.02, DV, DV + 0.08, 2.3, 2.42, C.trim);
  for (let k = 0; k <= 5; k++) box(L0 + k * LW - 0.05, L0 + k * LW + 0.05, DV, DV + 0.1, 0.2, 2.78, C.trim);
  for (let k = 0; k < 5; k++) for (const [ya, yb] of [[0.2, 0.42], [1.0, 1.35], [2.05, 2.3]]) box(L0 + k * LW + 0.04, L0 + (k + 1) * LW - 0.04, DV, DV + 0.06, ya, yb, C.door);

  // 4. North yard. South side of the north arm: ledges over window strips, a wide pale door near the inner corner.
  const cap = (side, line, a0, a1) => on(side, line, a0, a1, 8.45, WALL, -0.02, 0.03, C.white);
  const X = BAR - 1.4; // front of the bar's ledges
  wall('S', NS, W, BAR + J, FOOT, ROWS[0][0], C.brick);
  wall('S', NS, W, BAR + J, 3.55, ROWS[1][0], C.brick);
  wall('S', NS, W, BAR + J, 7.24, WALL, C.brick);
  for (const [i, yb, y] of [[0, 3.55, 3.79], [1, 7.24, 7.44]]) {
    wall('S', NS, W, W + 0.75, ROWS[i][0], yb, C.brick);
    wall('S', NS, BAR - J, BAR + J, ROWS[i][0], yb, C.brick);
    strip('S', NS, W + 0.73, BAR - J, [ROWS[i][0], yb]);
    ledge('S', NS, W + 0.7, X, y, 1.9);
  }
  door('S', NS, 162.6, 2.3, 0.05, 2.7);
  cap('S', NS, W, BAR);
  // West side of the bar: one high ledge, two blue windows low in the wall.
  wall('W', BAR, NS, RN, FOOT, WALL, C.brick);
  ledge('W', BAR, NS + 0.01, RN, 7.45, 1.4);
  cap('W', BAR, NS + 0.04, RN);
  for (const [a, b, n] of [[-229.2, -226.3, 3], [-224.7, -220.3, 4]]) {
    on('W', BAR, a, b, 1.1, 3.3, -0.05, 0.05, C.trim);
    for (let k = 0; k < n; k++) { const w = (b - a - 0.1) / n; on('W', BAR, a + 0.1 + k * w, a + (k + 1) * w, 1.2, 3.2, 0, 0.09, C.blue, 0.85); }
  }
  // Dark red canopy along the middle arm, with four small pale boxes on it.
  box(137, BAR - 0.02, MN - 2.4, MN + 0.02, 3.5, 3.76, C.canopy);
  box(136.7, 137, MN - 2.4, MN - 0.01, FOOT, 3.78, C.white);
  for (const u of [142, 148.8, 155.4, 161.8]) box(u - 0.35, u + 0.35, MN - 2.1, MN - 1.4, 3.75, 4.55, C.box);

  // 5. Middle arm, one storey, and the raised block that stands on its east end.
  wall('N', MN, W, BAR, FOOT, 3.6, C.brick);
  wall('N', MN, W, BAR, 3.6, MRIM - 0.2, C.wall);
  wall('W', W, MN, MS, FOOT, 3.6, C.brick);
  wall('W', W, MN, MS, 3.6, MRIM - 0.2, C.wall);
  const M0 = 137.8; // the ledge and the strip start east of a plain corner (overhead)
  wall('S', MS, W, BAR, FOOT, ROWS[0][0], C.brick);
  wall('S', MS, W, M0 + 0.02, ROWS[0][0], 3.5, C.wall);
  wall('S', MS, W, BAR, 3.5, MRIM - 0.2, C.wall);
  wall('S', MS, BAR - J, BAR, ROWS[0][0], 3.5, C.brick);
  strip('S', MS, M0, BAR - J, [ROWS[0][0], 3.5]);
  ledge('S', MS, M0, X, 3.71, 1.9);
  for (const [u, w] of [[143.5, 1], [160.6, 1], [166.6, 1.9]]) door('S', MS, u, w, 0.05, 2.3);
  wall('N', RN, R0, BAR + J, MDECK - 0.2, WALL, C.brick);
  wall('S', RS, R0, BAR + J, MDECK - 0.2, WALL, C.brick);
  wall('W', R0, RN, RS, MDECK - 0.2, WALL, C.brick);
  door('W', R0, RN + 1.9, 1.5, MDECK, 2.2);
  door('W', R0, RN + 8.9, 0.9, MDECK, 2.2);
  on('W', R0, RN + 3.3, RN + 7.8, 6, 7.9, -0.05, 0.05, C.trim);
  for (let k = 0; k < 5; k++) on('W', R0, RN + 3.4 + k * 0.88, RN + 4.18 + k * 0.88, 6.1, 7.8, 0, 0.09, C.blue, 0.85);

  // 6. South yard, west side of the bar: two ledges over window strips.
  wall('W', BAR, RS, SN, FOOT, ROWS[0][0], C.brick);
  wall('W', BAR, RS, SN, 3.45, ROWS[1][0], C.brick);
  wall('W', BAR, RS, SN, 7.21, WALL, C.brick);
  wall('W', BAR, RS, MS + J, ROWS[0][0], 3.45, C.brick);
  wall('W', BAR, SN - J, SN + J, ROWS[0][0], 3.45, C.brick);
  wall('W', BAR, RS - J, RS + J, ROWS[1][0], 7.21, C.brick);
  wall('W', BAR, SN - J, SN + J, ROWS[1][0], 7.21, C.brick);
  strip('W', BAR, MS + J, SN - J, [ROWS[0][0], 3.45]);
  strip('W', BAR, RS + J, SN - J, [ROWS[1][0], 7.21]);
  ledge('W', BAR, MS + 0.01, SN - 0.01, 3.65, 1.4);
  ledge('W', BAR, RS + 0.01, SN - 0.01, 7.41, 1.4);
  cap('W', BAR, RS, SN);

  // 7. West ends (overhead): pale paint, a tall narrow window over a canopied door on each high arm.
  const Q = -238.4; // south of it the north arm's end is brick
  wall('W', W, N, Q, FOOT, 1.6, C.base);
  wall('W', W, N, Q, 1.6, WALL, C.wall);
  wall('W', W, Q - 0.03, NS, FOOT, WALL, C.brick);
  cap('W', W, Q, NS);
  wall('W', W, SN, S, FOOT, WALL, C.wall);
  const tall = (v, ya, yb) => { on('W', W, v - 0.6, v + 0.6, ya, yb, -0.05, 0.05, C.trim); on('W', W, v - 0.5, v + 0.5, ya + 0.1, yb - 0.1, 0, 0.09, C.glass, 0.85); };
  const walk = walkKit();
  const FL = 0.75, stoop = (v0, v1) => { box(W - 1.5, W + 0.01, v0, v1, FOOT, FL, C.paving); walk.box(W - 1.5, W, v0, v1, FOOT, FL); };
  door('W', W, -253, 1, FL);
  stoop(-254, -251.6);
  push(new THREE.ExtrudeGeometry(new THREE.Shape([[-251.6, FOOT], [-251.6, FL], [-246, -0.2], [-246, FOOT]].map(([v, y]) => new THREE.Vector2(-v, y))), // ramp
    { depth: 1.5, bevelEnabled: false }).rotateY(Math.PI / 2).translate(W - 1.5, 0, 0), C.paving);
  walk.ramp(W - 1.5, W, -251.6, -246, FL, -0.2, 'v');
  walk.wall(W - 1.475, W - 1.425, -254, -246, FOOT, FL + 0.95);
  const rail = (v0, y0, v1, y1) => push(new THREE.BoxGeometry(0.05, 0.05, Math.hypot(v1 - v0, y1 - y0)).rotateX(Math.atan2(y0 - y1, v1 - v0)).translate(W - 1.45, (y0 + y1) / 2, (v0 + v1) / 2), C.dark);
  rail(-254, FL + 0.95, -251.6, FL + 0.95);
  rail(-251.6, FL + 0.95, -246, 0.75);
  for (const [v, y] of [[-253.95, FL], [-251.6, FL], [-248.8, 0.27], [-246.05, -0.2]]) box(W - 1.475, W - 1.425, v - 0.025, v + 0.025, y - 0.05, y + 0.95, C.dark);
  tall(-239.6, 3.45, 8.3);
  door('W', W, -239.6, 1, FL);
  stoop(-240.9, -238.5);
  for (let k = 1; k < 4; k++) box(W - 1.5, W - 0.01, -238.5 + (k - 1) * 0.3, -238.5 + k * 0.3, FOOT, FL - k * 0.24, C.paving);
  walk.ramp(W - 1.5, W, -238.5, -237.6, FL - 0.24, FL - 0.96, 'v', { rise: 0.24 });
  on('W', W, -241, -238.45, 3.2, 3.38, -0.05, 1.3, C.wall);
  tall(-154.2, 3.15, 6.6);
  door('W', W, -154.2, 1, 0.03);
  on('W', W, -155.6, -152.8, 2.9, 3.08, -0.05, 1.3, C.white);

  // 8. Roofs: flat decks and thin parapet rims.
  const grow = (ring, d) => ring.map((p, i) => { // offset of a ring that runs clockwise seen from above; edges follow u or v
    const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], o = [p[0], p[1]];
    for (const [s, e] of [[a, p], [p, b]]) {
      const du = Math.sign(Math.round((e[0] - s[0]) * 100)), dv = Math.sign(Math.round((e[1] - s[1]) * 100));
      o[0] += dv * d; o[1] -= du * d;
    }
    return o;
  });
  const shape = ring => new THREE.Shape(ring.map(([u, v]) => new THREE.Vector2(u, -v)));
  const cover = (ring, deck, rim, h, col) => {
    push(new THREE.ShapeGeometry(shape(grow(ring, -0.1))).rotateX(-Math.PI / 2).translate(0, deck, 0), C.roof);
    const s = shape(grow(ring, 0.05));
    s.holes.push(new THREE.Path(grow(ring, -0.36).map(([u, v]) => new THREE.Vector2(u, -v))));
    push(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, rim - h, 0), col);
  };
  cover(HIGH, DECK, RIM, 0.31, C.wall);
  cover([MID[0], [BAR + 0.5, MN], [BAR + 0.5, MS], MID[3]], MDECK, MRIM, 0.21, C.white);
  // White fascia over the rim on the south side and in the yards (photos, overhead); it is wall-coloured on the streets.
  for (const [side, line, a0, a1] of [['S', S, W - 0.05, P0], ['W', P0, S + 0.05, PS + 0.08], ['S', PS, P0 - 0.05, E3 + 0.05], ['S', NS, W - 0.05, BAR],
    ['W', BAR, NS + 0.05, RN], ['N', RN, R0 - 0.05, BAR], ['W', R0, RN - 0.08, RS + 0.08], ['S', RS, R0 - 0.05, BAR], ['W', BAR, RS + 0.05, SN], ['W', W, Q, NS + 0.08]])
    on(side, line, a0, a1, WALL - 0.02, RIM + 0.02, -0.1, 0.08, C.white);
  box(R0 + 0.1, BAR + 1, RN + 0.1, RS - 0.1, DECK - 0.1, 9.28, C.roof); // the raised block's roof, nearly level with its rim
  // Pale L-shaped roof box: the main part, and a lower part along its north and east sides (LiDAR 10.35 and 9.55).
  box(176.9, 181.3, -168.6, -156.9, DECK - 0.1, 10.35, C.box);
  box(176.9, 183.6, -170.5, -168.6, DECK - 0.1, 9.55, C.box);
  box(181.3, 183.6, -168.6, -160.3, DECK - 0.1, 9.55, C.box);

  // 9. Fenced bike pad at the south-east corner (overhead for its plan, 2022 photos for the fence). Outside the footprint.
  const PAD = [[189.5, PS + 0.3], [189.5, -140.6], [191.4, -138.6], [198.9, -138.6], [198.9, PS + 0.3], [E3 + 0.1, PS + 0.3]];
  const gy = Math.max(...PAD.map(p => groundAt(...p))) + 0.06, top = gy + 2.3;
  push(new THREE.ExtrudeGeometry(shape(PAD), { depth: gy + 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.6, 0), C.paving);
  for (let i = 0; i < 5; i++) {
    const [a, b] = [PAD[i], PAD[i + 1]], du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv), rot = Math.atan2(-dv, du);
    const bar = (s, w, ya, yb, d) => push(new THREE.BoxGeometry(w, yb - ya, d).rotateY(rot).translate(a[0] + du * s / L, (ya + yb) / 2, a[1] + dv * s / L), C.dark);
    for (const y of [gy + 0.15, top - 0.25]) bar(L / 2, L, y, y + 0.05, 0.04);
    const n = Math.round(L / 0.28), m = Math.max(1, Math.round(L / 2.4));
    for (let k = 1; k < n; k++) bar(L * k / n, 0.03, gy + 0.05, top, 0.03);
    for (let k = 0; k <= m; k++) bar(L * k / m, 0.08, gy - 0.05, top + 0.06, 0.08);
  }

  const mesh = new THREE.Mesh(mergeGeometries(parts, false), material);
  mesh.position.y = lift;
  mesh.rotation.y = Math.atan2(sT, cT);
  walk.install(mesh);
  return mesh;
}

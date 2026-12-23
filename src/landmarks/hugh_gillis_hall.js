// landmarks/hugh_gillis_hall.js: Hugh Gillis Hall (HGH, OSM w25774784): two-storey classroom ring around the low roof of
// the University Theatre, with a tall fly tower, a second roof block and a windowless west wing.
//
// Seen:
// - data-images/main-campus/HGH/hugh-gillis-hall.jpg (overhead): massing, both glazed corners, south ribbon and louvred
//   windows, tiled recesses, west wall windows, low link roof south of the wing.
// - Mapillary, 9 Jan 2025 (images 619543750688414, 906116185057631, 2152534011862726, 671424945462624, 913751137320979,
//   1827184764352247, 1155713906232369): north wall (window rhythm, ribbon, red framed entrance, tiled ends), west side
//   (tile panels, orange-red foyer with tall windows, canopy lettered UNIVERSITY THEATRE, double doors, notice case).
// - Mapillary, 12 Apr 2026 (images 947706517660483, 849848514794702): south windows and tiled south-east corner today.
// - Calisphere 6d5430e08de22d64a1f88b397bac522c and c12930c4bc6a58a4cec2fe31af752e12 (1950s): south wall bays, window
//   groups, both corners.
// Inferred: the west half of the north windows (mirrored from the east half; only their style is seen), the exact place
// of the north entrance (the middle of the wall) and its doors, the foyer window count, tile on the outer face of the
// north-east block. The east wall was not seen: plain.
//
// Campus frame: x = u (east-north-east), z = v (south-south-east). Heights are world y with the pad at -0.14. Block
// edges and roof levels are measured from the 2020 USGS LiDAR.
import { walkKit } from './walk_kit.js';
import { addBlockText } from './garage_kit.js';

export default function hughGillisHall({ THREE, building, palette, paint, mergeGeometries, material }) {
  const FOOT = -1.3, MAIN = 9.95, TOP = 10.25, LOW = 8.95, LEDGE = 5.8;
  const C = {
    wall: '#eeeae1', band: '#d9dad6', trim: palette.trim, roof: palette.roof, glass: palette.glass, floor: palette.paving,
    tile: '#8a4a4a', grout: '#c9a39c',     // glazed panels at the corners
    red: '#a0625d',                        // stucco of the fly tower, roof block and west wing
    foyer: '#a34e33', frame: '#84524a',    // theatre foyer and canopy; window frames and north entrance
    blind: '#b5b1a4', dark: '#33383c', case: '#8d9186',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const quad = (a, b, c, d, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.computeVertexNormals();
    push(g, col);
  };
  const box = (u0, u1, v0, v1, y0, y1, col, glow) =>
    push(new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0).translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2), col, glow);
  // Flat roof; ys gives the level at the corners (u0 v0), (u1 v0), (u1 v1), (u0 v1) when it is not level.
  const flat = (u0, u1, v0, v1, y, col = C.roof, ys = [y, y, y, y]) =>
    quad([u0, ys[0], v0], [u0, ys[3], v1], [u1, ys[2], v1], [u1, ys[1], v0], col);

  // A wall runs from p to q with the outside on its left as seen from above (north wall west to east, and so on round).
  const wall = (p, q, y0, y1, col) =>
    quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], col);
  // Box on a wall: s0..s1 metres along it, o0..o1 metres out of it.
  const on = ([p, q], s0, s1, y0, y1, o0, o1, col, glow) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), du = (q[0] - p[0]) / L, dv = (q[1] - p[1]) / L;
    const a = [p[0] + du * s0 + dv * o0, p[1] + dv * s0 - du * o0], b = [p[0] + du * s1 + dv * o1, p[1] + dv * s1 - du * o1];
    box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), y0, y1, col, glow);
  };
  const len = ([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]);

  // Parapet along a path (same direction rule): coping 4 cm proud of the wall, mitred at the corners. The top is pale;
  // `face` gives the colour of the outer edge of each length.
  const parapet = (P, top, roof, face = () => C.trim, closed = false) => {
    const col = C.trim;
    const n = P.length, dir = i => { const p = P[i % n], q = P[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; };
    const off = (i, d) => {
      const a = i > 0 || closed ? dir((i + n - 1) % n) : dir(0), b = i < n - 1 || closed ? dir(i) : a;
      return [P[i][0] + d * (a[0] === b[0] && a[1] === b[1] ? a[0] : a[0] + b[0]), P[i][1] + d * (a[0] === b[0] && a[1] === b[1] ? a[1] : a[1] + b[1])];
    };
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n, o0 = off(i, 0.04), o1 = off(j, 0.04), i0 = off(i, -0.3), i1 = off(j, -0.3), t = top - 0.28;
      wall(o0, o1, t, top, face(i));
      wall(i1, i0, roof - 0.1, top, col);
      quad([o0[0], top, o0[1]], [i0[0], top, i0[1]], [i1[0], top, i1[1]], [o1[0], top, o1[1]], col);
      quad([o0[0], t, o0[1]], [o1[0], t, o1[1]], [P[j][0], t, P[j][1]], [P[i][0], t, P[i][1]], face(i));
    }
  };
  // Free-standing block on a roof, or the fly tower.
  const block = (u0, u1, v0, v1, y0, top, roof, col) => {
    const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    P.forEach((p, i) => wall(p, P[(i + 1) % 4], y0, top - 0.1, col));
    flat(u0, u1, v0, v1, roof);
    parapet(P, top, roof, () => col, true);
  };

  // 1. Classroom ring. One path round the outside, then along the edge of the low theatre roof.
  const ring = [
    [-193.3, -239.2], [-193.3, -249.5], [-223.6, -249.5], [-223.6, -244], [-230, -244], // over the low roof
    [-230, -249.7], [-233.6, -249.7], [-233.6, -258.9], [-229.84, -258.9], [-229.84, -258.1], // north-west tiled block
    [-175.7, -258.1], [-175.7, -258.7], [-172.2, -258.7], [-172.2, -249.5], [-175.7, -249.5], // north wall, north-east block
    [-175.7, -230.1], [-174.4, -230.1], [-174.4, -209.9], [-175.55, -209.9], [-175.55, -199.65], // east wall
    [-176.25, -199.65], [-176.25, -196.35], [-182.2, -196.35], [-182.2, -196.85], [-185.15, -196.85], // south-east corner
    [-185.15, -199.8], [-230.5, -199.8], [-230.5, -196.4], [-233.6, -196.4], [-233.6, -208.9], // south wall, south-west corner
  ];
  const seg = i => [ring[i], ring[i + 1]];
  const TILED = new Set([5, 6, 7, 8, 10, 11, 12, 13, 20, 21, 22, 24]), NORTH = 9, SOUTH = 25;
  for (let i = 0; i < ring.length - 1; i++) {
    if (i === NORTH) continue; // built below, around the entrance
    wall(...seg(i), i < 4 ? LOW - 0.6 : FOOT, TOP - 0.1, i === 23 ? C.band : TILED.has(i) ? C.tile : C.wall);
  }
  parapet(ring, TOP, MAIN, i => TILED.has(i) ? C.tile : C.trim);
  parapet([[-210, -209.5], [-199.7, -209.5], [-199.7, -228], [-193.3, -228]], TOP, MAIN);
  wall([-210, -209.5], [-199.7, -209.5], LOW - 0.6, TOP - 0.1, C.wall);
  wall([-199.7, -209.5], [-199.7, -228], LOW - 0.6, TOP - 0.1, C.wall);
  wall([-199.7, -228], [-193.3, -228], LOW - 0.6, TOP - 0.1, C.wall);
  for (const r of [
    [-233.6, -229.84, -258.9, -249.7], [-229.84, -175.7, -258.1, -249.5], [-175.7, -172.2, -258.7, -249.5], [-230, -223.6, -249.7, -244],
    [-193.3, -175.7, -249.5, -228], [-199.7, -175.7, -228, -209.5], [-175.7, -174.4, -230.1, -209.9],
    [-233.6, -175.55, -209.5, -199.8], [-185.15, -176.25, -199.8, -196.6], [-233.6, -230.5, -199.8, -196.4],
  ]) flat(...r, MAIN);

  // Tile panels of about 1.2 x 1.8 m: pale joints.
  for (const i of TILED) {
    const w = seg(i), L = len(w), n = Math.max(1, Math.round(L / 1.22));
    if (L < 1) continue;
    for (let k = 1; k < n; k++) on(w, L * k / n - 0.025, L * k / n + 0.025, FOOT, TOP - 0.3, -0.02, 0.035, C.grout);
    for (let y = 1.2; y < TOP - 1; y += 1.8) on(w, 0.02, L - 0.02, y - 0.025, y + 0.025, -0.02, 0.03, C.grout);
  }

  // 2. Upper-storey ribbon: framed bays with a window strip between two pale panels.
  const ribbon = (w, bays, lights) => {
    const L = len(w), b = L / bays;
    on(w, 0, L, LEDGE - 0.1, LEDGE + 0.06, -0.05, 0.16, C.trim);
    on(w, 0, L, LEDGE + 0.06, TOP - 0.28, -0.05, 0.03, C.band);
    for (let k = 0; k <= bays; k++) {
      const s = Math.min(Math.max(k * b, 0.08), L - 0.08);
      on(w, s - 0.08, s + 0.08, LEDGE + 0.06, TOP - 0.28, 0, 0.14, C.trim);
    }
    for (let k = 0; k < bays; k++) {
      const s0 = k * b + 0.14, p = (b - 0.28) / lights;
      on(w, s0, s0 + lights * p, 7.05, 8.8, 0, 0.06, C.trim);
      for (let j = 0; j < lights; j++) on(w, s0 + j * p + 0.05, s0 + (j + 1) * p - 0.05, 7.13, 8.72, 0.02, 0.09, C.glass, 0.85);
    }
  };
  // Ground-floor steel window: `n` lights side by side, each with horizontal bars and pale blinds behind the glass.
  const steel = (w, s0, s1, y0, y1, n = 1) => {
    on(w, s0, s1, y0, y1, -0.05, 0.05, C.frame);
    const p = (s1 - s0) / n, h = (y1 - y0 - 0.08) / 5;
    for (let j = 0; j < n; j++) for (let r = 0; r < 5; r++)
      on(w, s0 + j * p + 0.06, s0 + (j + 1) * p - 0.06, y0 + 0.08 + r * h, y0 + r * h + h, 0.02, 0.08, r ? C.blind : C.glass, 0.6);
  };

  // North wall on San Fernando Street: 20 bays, two windows to a bay, entrance in the middle.
  const N = seg(NORTH), NL = len(N), NB = NL / 20, e0 = NL / 2 - NB / 2, e1 = NL / 2 + NB / 2, HEAD = 5.2, FLOOR = 0;
  wall(N[0], [N[0][0] + e0, -258.1], FOOT, TOP - 0.1, C.wall);
  wall([N[0][0] + e1, -258.1], N[1], FOOT, TOP - 0.1, C.wall);
  wall([N[0][0] + e0, -258.1], [N[0][0] + e1, -258.1], HEAD - 0.1, TOP - 0.1, C.wall);
  ribbon(N, 20, 4);
  for (let j = 0; j < 17; j++) {
    const s = (0.605 + 0.505 * j) * NB, d = 0.42 * NB;
    steel(N, s, s + d, 1, 3.15);
    steel(N, NL - s - d, NL - s, 1, 3.15);
  }
  on(N, 0, e0, 0.88, 1, -0.05, 0.08, C.trim); // sill line
  on(N, e1, NL, 0.88, 1, -0.05, 0.08, C.trim);
  on(N, e0, e0 + 0.35, FOOT, HEAD, -1.5, 0.7, C.frame); // red-brown frame, dark recess and steps
  on(N, e1 - 0.35, e1, FOOT, HEAD, -1.5, 0.7, C.frame);
  on(N, e0 + 0.35, e1 - 0.35, HEAD - 0.4, HEAD, -1.5, 0.7, C.frame);
  on(N, e0 + 0.35, e1 - 0.35, FLOOR, HEAD - 0.4, -1.5, -1.35, C.dark);
  for (let k = 0; k < 3; k++) on(N, e0 + 0.35, e1 - 0.35, FOOT, FLOOR - k * 0.18, -1.4, 0.02 + k * 0.3, C.floor);
  // Walking: the three steps into the recess, up to the closed door, between the two sides of the frame.
  const walk = walkKit(), nu = s => N[0][0] + s, face = -258.1;
  for (let k = 0; k < 3; k++) walk.box(nu(e0 + 0.35), nu(e1 - 0.35), face - 0.02 - k * 0.3, face + 1.4, FOOT, FLOOR - k * 0.18);
  for (const s of [e0, e1 - 0.35]) walk.wall(nu(s), nu(s + 0.35), face - 0.7, face + 1.5, FOOT, HEAD);

  // South wall: 17 ribbon bays; from the east, three louvred groups, then single windows.
  const S = seg(SOUTH);
  ribbon(S, 17, 2);
  for (const s of [1.3, 10.9, 20.5]) {
    steel(S, s, s + 6.7, 0.95, 3.8, 5);
    on(S, s - 0.2, s + 6.9, 3.8, 3.95, -0.05, 0.28, C.frame); // hood
  }
  for (const s of [30.6, 32.3, 34, 35.7, 40.4, 42.2]) steel(S, s, s + 1.1, 0.95, 3.05);

  // Glazed corners: south-east entrance and south-west stair.
  const glazed = (w, s0, s1, y0, y1, cols, rows) => {
    on(w, s0, s1, y0, y1, -0.05, 0.05, C.trim);
    const p = (s1 - s0 - 0.1) / cols, h = (y1 - y0 - 0.1) / rows;
    for (let a = 0; a < cols; a++) for (let r = 0; r < rows; r++)
      on(w, s0 + 0.1 + a * p, s0 + a * p + p, y0 + 0.1 + r * h, y0 + r * h + h, 0.02, 0.09, C.glass, 0.85);
  };
  const doors = (w, s0, s1, y0, y1) => { // double door in a pale frame
    on(w, s0, s1, y0, y1, -0.05, 0.07, C.trim);
    const m = (s0 + s1) / 2;
    for (const [a, b] of [[s0 + 0.14, m - 0.06], [m + 0.06, s1 - 0.14]]) {
      on(w, a, b, y0 + 0.25, y0 + 1.05, 0.02, 0.11, C.glass, 0.85);
      on(w, a, b, y0 + 1.2, y1 - 0.14, 0.02, 0.11, C.glass, 0.85);
    }
  };
  const SE = seg(23);
  glazed(SE, 0.15, 2.8, 2.6, 9.7, 3, 6);
  doors(SE, 0.5, 2.45, 0.1, 2.5);
  box(-185.1, -182.25, -196.9, -194.8, FOOT, 0.1, C.floor);
  glazed(seg(27), 0.35, 2.75, 0.3, 9.6, 3, 7);

  // 3. Low theatre roof: level in the north, a shallow valley in the south (measured).
  flat(-223.6, -193.3, -249.5, -244, LOW);
  const VAL = [[-230, 9.15], [-221, 9.5], [-211.5, 8.85], [-202, 9.35], [-193.3, 9]];
  for (let i = 0; i < VAL.length - 1; i++) {
    const [ua, a] = VAL[i], [ub, b] = VAL[i + 1];
    flat(ua, ub, -244, -240, 0, C.roof, [LOW, LOW, b, a]);
    flat(ua, ub, -240, -227.3, 0, C.roof, [a, b, b, a]);
  }
  flat(-210, -202, -227.3, -209.5, 0, C.roof, [8.93, 9.35, LOW, LOW]);
  flat(-202, -199.7, -227.3, -209.5, 0, C.roof, [9.35, 9.26, LOW, LOW]);
  parapet([[-230, -227.4], [-230, -244]], 9.75, 9.1);

  // West wall: pale above, tall foyer windows in orange-red below; pale with two pairs of windows at the north end.
  const W = [[-230, -230.9], [-230, -244]];
  wall([-230, -227.3], W[1], FOOT, 9.65, C.wall);
  for (const y of [1.2, 6.6]) {
    on(seg(4), 1.4, 3.9, y, y + 1.7, -0.05, 0.05, C.trim);
    for (const s of [1.5, 2.72]) on(seg(4), s, s + 1.08, y + 0.1, y + 1.6, 0.02, 0.09, C.glass, 0.85);
  }

  // 4. West wing, fly tower and second block, all red stucco.
  const wing = [[-248.1, -227.3], [-222.7, -227.3], [-222.7, -208.9], [-248.1, -208.9]];
  wall(wing[0], wing[1], FOOT, 11.6, C.red);
  wall(wing[2], wing[3], FOOT, 11.6, C.red);
  wall(wing[3], wing[0], FOOT, 11.6, C.red);
  flat(-248.1, -222.7, -227.3, -208.9, 11.35);
  parapet([wing[2], wing[3], wing[0], wing[1]], 11.7, 11.35, () => C.red);
  block(-222.7, -210, -229.2, -208.8, LOW - 0.6, 19.15, 18.75, C.red);
  block(-193.3, -184.2, -239.2, -224.7, LOW - 0.6, 13.05, 12.8, C.red);

  // 5. Theatre foyer along the wing's north wall and up the west wall, with its flat roof.
  const FT = 5.65, F = [[-243.65, -230.9], [-230.25, -230.9]];
  wall([-243.65, -227.3], F[0], FOOT, FT - 0.05, C.foyer);
  wall(F[0], F[1], FOOT, FT - 0.05, C.foyer);
  flat(-243.65, -230, -230.9, -227.3, FT - 0.05);
  on(W, 0, 13.1, FOOT, FT - 0.05, -0.05, 0.25, C.foyer);
  box(-243.7, -230.25, -230.98, -230.7, FT - 0.1, FT, C.trim);
  box(-243.75, -243.45, -230.7, -227.35, FT - 0.1, FT, C.trim);
  box(-230.33, -229.95, -244.05, -230.98, FT - 0.1, FT, C.trim);
  const tall = (w, s, o) => {
    on(w, s, s + 1, 1.1, 3.4, o - 0.05, o + 0.04, C.frame);
    for (let r = 0; r < 5; r++) on(w, s + 0.07, s + 0.93, 1.17 + r * 0.45, 1.55 + r * 0.45, o, o + 0.08, C.glass, 0.85);
  };
  for (let k = 0; k < 7; k++) tall(W, 1.1 + k * 1.7, 0.25);
  for (let k = 0; k < 5; k++) tall(F, 12.4 - 1 - k * 1.7, 0);
  on(W, 0, 13.15, 0.95, 1.05, 0.2, 0.33, C.trim);

  // 6. University Theatre entrance: canopy in the notch north of the wing, lettered on its north edge. The notch is outside
  //    the footprint, so the player can walk up to the doors.
  const DOOR = [[-248.1, -227.3], [-243.65, -227.3]], EDGE = [[-248.2, -231], [-243.7, -231]];
  box(-248.2, -243.7, -231, -227.2, 4, 4.42, C.foyer);
  box(-248.26, -243.7, -231.06, -227.36, 4.42, 4.5, C.trim);
  box(-248.1, -247.7, -230.9, -230.5, FOOT, 4, C.foyer);
  on(DOOR, 0, 4.4, FOOT, 4, -0.05, 0.06, C.foyer);
  on(DOOR, 1, 3, 2.35, 3.25, 0, 0.12, C.trim);
  on(DOOR, 1.12, 2.88, 2.45, 3.15, 0.05, 0.16, C.glass, 0.85);
  doors([[-248.1, -227.36], [-243.65, -227.36]], 1, 3, -0.02, 2.35);
  on(DOOR, 3.4, 4.2, 1, 2.3, 0, 0.14, C.case);
  // `s` runs west to east here; read from the street that is right to left, so the text is mirrored back.
  addBlockText('University Theatre', { sCenter: -2.25, yCenter: 4.21, letterH: 0.24, maxW: 3.9,
    emitRect: (s0, s1, y0, y1) => on(EDGE, -s1, -s0, y0, y1, -0.02, 0.04, C.trim) });

  // 7. Low link roof between the wing and the library (overhead and LiDAR).
  box(-248, -237, -208.95, -205.33, FOOT, 4.45, C.wall);
  flat(-248, -237, -208.9, -205.33, 4.5);

  const mesh = new THREE.Mesh(mergeGeometries(parts, false), material);
  mesh.position.y = building.base + 0.14;
  mesh.rotation.y = Math.atan2(0.5128, 0.8585);
  // The outline on the map, opened at the recess of the north entrance (between its corners 11 and 12).
  const world = walk.install(mesh), door = [[e0, 0], [e0, 1.35], [e1, 1.35], [e1, 0]].map(([s, o]) => world(nu(s), face + o));
  mesh.userData.collide = [[...building.rings[0].slice(0, 12), ...door, ...building.rings[0].slice(12)]];
  return mesh;
}

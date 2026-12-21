// landmarks/hammer_theatre.js: Hammer Theatre Center (HT, OSM w26174501): blue ribbed-metal volumes on a low concrete base.
// Heights, roof outlines and wall leans are measured from USGS LiDAR (metres above ground), not taken from the single
// baked h. The footprint gives the base plan; the rest comes from data-images/main-campus/HT/:
// - hammer-theatre.jpg (overhead): layout of the volumes, roof court, skylight, south-east base wall, east end window.
// - ground-03.jpg: north-west concrete grid and its shapes, cafe awnings, louvred east volume, yellow square.
// - ground-04/05.jpg: leaning west face, red arc, sign box (left blank), recessed glass entrance, green strip, fin tower.
// - ground-01.jpg: south windows, slanted seam, balcony. ground-02 and ground-plaza-sculptures confirm the west side.
// Inferred, no ground photo: 3rd Street wall, east cladding, and the open ground under the south-east overhang.
// Local frame: origin at footprint point 16, +u along the south facade (east-north-east), +v out of it, y above the base.

export default function hammerTheatre({ THREE, building, palette, paint, mergeGeometries, material }) {
  const R = building.rings[0], O = R[16];
  const theta = Math.atan2(R[16][1] - R[15][1], R[15][0] - R[16][0]), cT = Math.cos(theta), sT = Math.sin(theta);
  const P = R.map(([x, z]) => [(x - O[0]) * cT - (z - O[1]) * sT, (x - O[0]) * sT + (z - O[1]) * cT]);

  const C = {
    blue: '#274275', rib: '#345389', panel: '#304e84', seam: '#1c3056', soffit: '#22365f', // navy ribbed metal (ground-01, 03)
    concrete: '#a9acaa', grid: '#858a8c', gridDark: '#676c6f', // grey base and darker cast grid (ground-03)
    cafe: '#a89f87', awning: '#2b2c30',                        // cafe band and awnings (ground-03)
    red: '#c4574b', green: '#1f9a78', yellow: '#ecd42e', pale: '#cfccc0', magenta: '#c4559c', sky: '#3f9ad6', // applied shapes (ground-03, 04)
    glass: palette.glass, dark: '#26303a', frame: palette.trim, roof: palette.roof, paving: palette.paving,
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const v2 = pts => pts.map(([a, b]) => new THREE.Vector2(a, b));
  const extrude = (pts, depth, holes) => {
    const shape = new THREE.Shape(v2(pts));
    for (const h of holes) shape.holes.push(new THREE.Path(v2(h)));
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  };

  // Upright solid from a (u, v) polygon. `top` gives other corners at yB, for leaning walls.
  const prism = (pts, yA, yB, col, { holes = [], top = null, glow = 0 } = {}) => {
    const neg = q => q.map(([u, v]) => [u, -v]);
    const g = extrude(neg(pts), yB - yA, holes.map(neg)).rotateX(-Math.PI / 2).translate(0, yA, 0);
    if (top) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > (yA + yB) / 2) {
        const k = pts.findIndex(([u, v]) => Math.hypot(u - p.getX(i), v - p.getZ(i)) < 1e-3);
        p.setX(i, top[k][0]); p.setZ(i, top[k][1]);
      }
    }
    push(g, col, glow);
  };
  const box = (u0, u1, v0, v1, yA, yB, col, o) => prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], yA, yB, col, o);

  // A wall plane through a -> b, facing right of that direction seen from above (outward). Points on it are
  // (s along, y up); d is the distance out. A leaning wall moves out by `lean` per metre below H; `twist` adds lean along s.
  const H = 25.1; // parapet of the two tall volumes
  const face = (a, b, lean = 0, twist = 0) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { a, s, n: [-s[1], s[0]], L, lean, twist };
  };
  const place = (F, g) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const s = p.getX(i), y = p.getY(i), d = p.getZ(i) + (F.lean + F.twist * s) * (H - y);
      p.setXYZ(i, F.a[0] + F.s[0] * s + F.n[0] * d, y, F.a[1] + F.s[1] * s + F.n[1] * d);
    }
    return g;
  };
  const slab = (F, pts, d0, d1, col, { holes = [], glow = 0 } = {}) =>
    push(place(F, extrude(pts, d1 - d0, holes).translate(0, 0, d0)), col, glow);
  const rect = (s0, s1, y0, y1) => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
  const pane = (F, s0, s1, y0, y1, col = C.glass, glow = 0.85) => { // framed window
    slab(F, rect(s0 - 0.12, s1 + 0.12, y0 - 0.12, y1 + 0.12), -0.05, 0.12, C.seam);
    slab(F, rect(s0, s1, y0, y1), 0, 0.16, col, { glow });
  };
  // Ribs of the metal cladding: one strip every `pitch` metres, cut to the wall outline and around its holes.
  const ribs = (F, pts, holes = [], pitch = 0.8) => {
    const hits = s => [pts, ...holes].flatMap(q => q.flatMap(([a, ya], i) => {
      const [b, yb] = q[(i + 1) % q.length];
      return (a > s) !== (b > s) ? [ya + (yb - ya) * (s - a) / (b - a)] : [];
    })).sort((a, b) => a - b);
    const ss = pts.map(q => q[0]), s1 = Math.max(...ss);
    for (let s = Math.min(...ss) + pitch / 2; s < s1 - 0.1; s += pitch) {
      const l = hits(s - 0.09), r = hits(s + 0.09);
      if (l.length !== r.length) continue;
      for (let i = 0; i < l.length; i += 2) {
        const y0 = Math.max(l[i], r[i]) + 0.04, y1 = Math.min(l[i + 1], r[i + 1]) - 0.04;
        if (y1 - y0 > 0.3) slab(F, rect(s - 0.09, s + 0.09, y0, y1), 0, 0.07, C.rib);
      }
    }
  };
  const clad = (F, pts, thick, holes = []) => { slab(F, pts, -thick, 0, C.blue, { holes }); ribs(F, pts, holes); };
  const flip = pts => pts.map(([a, y]) => [-a, y]); // north and east faces run against +u / +v
  const tube = (F, cs, cy, r, a0, a1, w, d0, d1, col) => { // flat ring or arc on a wall (radians)
    const n = Math.ceil(Math.abs(a1 - a0) / 0.2), at = (k, q) => [cs + q * Math.cos(a0 + (a1 - a0) * k / n), cy + q * Math.sin(a0 + (a1 - a0) * k / n)];
    for (let k = 0; k < n; k++) slab(F, [at(k, r - w / 2), at(k, r + w / 2), at(k + 1, r + w / 2), at(k + 1, r - w / 2)], d0, d1, col);
  };

  // Measured levels: base roof and parapet, underside of the overhang, terrace, step roofs, fin tower.
  const Y_BASE = 4.9, Y_PAR = 5.3, Y_OVER = 5.7, Y_TER = 14.3, Y_STEP = 19.4, Y_FIN = 18.4;

  // 1. Ground slab over the whole footprint.
  prism(P, -0.7, 0.18, C.paving);

  // 2. Low concrete base: west plaza wall, cafe, north-west side, 3rd Street side. The entrance corner stays open.
  const wallDir = [(P[9][0] - P[8][0]), (P[9][1] - P[8][1])], k22 = (-14.6 - P[22][1]) / wallDir[1];
  const wallEnd = [P[22][0] + wallDir[0] * k22, -14.6];
  const base = [wallEnd, ...P.slice(22), ...P.slice(0, 11), [P[12][0], P[10][1]], [P[12][0], -4.6], [17, -4.6], [17, -14.6]];
  const court = [[41.7, -34.2], [46.1, -34.8], [47.4, -28.9], [43, -28.2]]; // small roof court (overhead)
  prism(base, 0.18, Y_BASE, C.concrete, { holes: [court] });
  prism(base.map(([u, v]) => [u + (20 - u) * 0.004, v + (-28 - v) * 0.004]), Y_BASE - 0.02, Y_BASE + 0.04, C.roof, { holes: [court] });
  prism(court, 0.06, 0.28, C.paving);
  court.forEach((a, i) => { // kerb around it
    const F = face(a, court[(i + 1) % 4]);
    slab(F, rect(-0.25, F.L + 0.25, Y_BASE - 0.1, 5.5 + i * 0.01), -0.25, 0.03, C.concrete);
  });
  for (let i = 0; i < base.length - 4; i++) { // parapet; base runs clockwise from above, so faces take b -> a
    const F = face(base[i + 1], base[i]);
    slab(F, rect(0, F.L, Y_BASE - 0.1, Y_PAR + (i % 2) * 0.01), -0.35, 0.03, C.concrete);
  }
  slab(face([44.6, -47.6], [36.2, -46]), rect(0, 8.5, Y_BASE, 5.45), -0.3, 0, C.concrete); // cross wall on the roof

  for (const [u0, u1, v0, v1] of [[21, 32.5, -51.5, -51.3], [21, 32.5, -46.2, -46], [21, 21.2, -51.3, -46.2], [32.3, 32.5, -51.3, -46.2]])
    box(u0, u1, v0, v1, Y_BASE, 7.1, C.pale); // metal screen around roof equipment (ground-03.jpg)

  // 3. Base walls. Cafe windows with awnings on the west corner and two north-west bays (ground-03.jpg).
  const awning = (F, s0, s1) => {
    slab(F, rect(s0 + 0.2, s1 - 0.2, 1.1, 3.3), -0.05, 0.06, C.dark, { glow: 0.85 });
    for (let s = s0 + 0.2, n = Math.round((s1 - s0) / 2.8), i = 0; i <= n; i++) slab(F, rect(s + i * (s1 - s0 - 0.5) / n, s + 0.1 + i * (s1 - s0 - 0.5) / n, 1.1, 3.3), 0, 0.1, C.frame);
    const g = extrude([[0.02, 3.1], [1.15, 3.1], [1.15, 3.3], [0.02, 3.95]], s1 - s0, []); // (out, y) profile along the wall
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const o = p.getX(i); p.setX(i, s1 - p.getZ(i)); p.setZ(i, o); }
    push(place(F, g), C.awning);
  };
  const cafeW = face(P[27], P[26]), nwA = face(P[0], P[27]), nwB = face(P[4], P[3]);
  slab(cafeW, rect(0.05, cafeW.L, 3.9, Y_BASE - 0.12), 0, 0.05, C.cafe);
  awning(cafeW, 0.3, 14);
  awning(nwA, 0.3, nwA.L - 0.4);
  awning(nwB, 0.3, nwB.L - 0.3);
  // Plain panel joints on the long blank walls (3rd Street side inferred).
  for (const [i, j] of [[8, 7], [9, 8]]) {
    const F = face(P[i], P[j]), n = Math.round(F.L / 4.6);
    for (let k = 1; k < n; k++) slab(F, rect(k * F.L / n - 0.05, k * F.L / n + 0.05, 0.25, Y_BASE - 0.12), 0, 0.03, C.grid);
    slab(F, rect(0.1, F.L - 0.1, 3.5, 3.6), 0, 0.04, C.grid);
  }
  { // plaza wall: dark screen and poster panels, left blank (ground-04.jpg)
    const F = face(P[22], wallEnd);
    slab(F, rect(2.6, 8.6, 3.5, 4.8), 0, 0.12, C.dark);
    for (const s of [0.7, 3.6, 6.4]) slab(F, rect(s, s + 1.6, 1.3, 3.2), 0, 0.08, C.panel);
  }
  { // south-east side: blue glass with white mullions, a dark band, and the pale skylight wall above (overhead)
    const F = face(P[10], P[9]), G = face([P[12][0], P[10][1]], P[10]);
    for (const [Q, s0, s1] of [[F, 0.3, F.L - 0.3], [G, 0.3, G.L - 0.3]]) {
      slab(Q, rect(s0, s1, 0.35, 3.7), 0, 0.06, C.panel, { glow: 0.85 });
      for (let k = 0, n = Math.round((s1 - s0) / 1.8); k <= n; k++) { const s = s0 + (s1 - s0 - 0.1) * k / n; slab(Q, rect(s, s + 0.1, 0.35, 3.7), 0, 0.11, C.frame); }
    }
    slab(F, rect(11, F.L - 0.02, 3.9, Y_BASE + 0.45), 0, 0.09, C.awning);
    slab(F, [[1.7, Y_BASE], [10.8, Y_BASE], [10.8, 8.95], [4.7, 8.95]], -11, 0.06, C.concrete);
    const slope = [[1.55, Y_BASE + 0.05], [4.55, 9], [4.7, 8.95], [1.7, Y_BASE]]; // glazed west slope with pale bars
    slab(F, slope, -10.6, -0.6, C.glass, { glow: 0.85 });
    for (let k = 0; k < 6; k++) slab(F, slope.map(([s, y], i) => i < 2 ? [s - 0.06, y + 0.06] : [s, y]), -10.7 + k * 2, -10.5 + k * 2, C.frame);
  }

  // 4. Recessed entrance under the south-west corner: glass lobby, doors, columns, dark box-office wall (ground-05.jpg).
  prism([[2.6, -14.9], [2.6, -3.6], [17.3, -3.6], [17.3, -14.9]], 0.05, Y_OVER + 0.05, C.glass, { glow: 0.85 });
  for (const [F, s0, s1] of [[face([2.6, 0], [2.6, 1]), -14.6, -3.6], [face([0, -3.6], [1, -3.6]), 2.6, 17]]) {
    for (let k = 0, n = Math.round((s1 - s0) / 1.5); k <= n; k++) { const s = s0 + (s1 - s0) * k / n; slab(F, rect(s - 0.07, s + 0.07, 0.1, Y_OVER), -0.05, 0.1, C.soffit); }
    for (const y of [2.7, 4.3]) slab(F, rect(s0, s1, y, y + 0.14), -0.05, 0.07, C.soffit);
  }
  box(9.5, 14, -3.65, -1.6, 0.05, 3, C.glass, { glow: 0.85 }); // door vestibule with white frames
  for (let k = 0; k <= 5; k++) box(9.45 + k * 0.88, 9.6 + k * 0.88, -1.7, -1.52, 0.05, 3.05, C.frame);
  box(9.4, 14.1, -3.62, -1.5, 3, 3.2, C.frame);
  for (const [u, v] of [[0.7, -13.2], [2.1, -3.1]]) push(new THREE.CylinderGeometry(0.28, 0.28, Y_OVER, 12).translate(u, Y_OVER / 2 + 0.05, v), C.seam);
  { const F = face([0, -4.6], [1, -4.6]); slab(F, rect(17, 30.1, 0.08, Y_OVER), 0, 0.08, C.soffit); slab(F, rect(22, 29, 1.1, 2.9), 0, 0.14, C.cafe, { glow: 0.6 }); }

  // 5. Rear (fly) tower. West and north-west skins stop short of the corner, where the concrete grid shows (ground-03.jpg).
  const TN = -40.4, TS = -27.6, TU = 0.2, TE = 27.5, G_TOP = 18, TW = face([TU, 0], [TU, 1]);
  prism([[0.4, TN + 1.3], [27.2, TN + 1.3], [27.2, TS - 0.1], [0.4, TS - 0.1]], Y_BASE, 24.1, C.blue);
  box(0.5, 27.2, TN + 0.3, TS - 0.3, 24.1, 24.16, C.roof);
  clad(TW, [[TN, G_TOP], [-37.7, Y_BASE], [TS, Y_BASE], [TS, H], [TN, H]], 0.4);
  slab(TW, [[TN + 0.05, G_TOP - 0.05], [TN + 0.05, Y_BASE], [-37.7, Y_BASE]], -0.6, -0.12, C.grid);
  slab(TW, rect(-39.5, -37.1, 21.5, 23.9), 0, 0.22, C.yellow);
  const NF = face([0, TN], [-1, TN]);
  clad(NF, flip([[TU, H], [TU, G_TOP], [13, G_TOP], [17.2, Y_BASE], [TE, Y_BASE], [TE, H]]), 1.3);
  slab(NF, flip(rect(18.1, 18.4, Y_BASE, H + 0.02)), 0, 0.1, C.seam);
  slab(NF, flip([[TU + 0.15, Y_BASE], [TU + 0.15, G_TOP], [13, G_TOP], [17.2, Y_BASE]]), -1.5, -1.25, C.gridDark);
  for (const q of [rect(TU + 0.14, 1.5, Y_BASE, G_TOP - 0.03), rect(6.1, 6.8, Y_BASE, 17.4), rect(14.1, 14.6, Y_BASE, 11.8),
    [[1.4, 17.3], [1.4, G_TOP - 0.02], [12.95, G_TOP - 0.02], [13.1, 17.3]], [[1.4, 11.7], [1.4, 12.4], [14.75, 12.4], [15, 11.7]]])
    slab(NF, flip(q), -1.3, -0.12, C.grid);
  tube(NF, -9.9, 8.6, 2.5, 0, 2 * Math.PI, 0.45, -1.27, -0.75, C.magenta);
  slab(NF, flip([[11.6, 16.1], [12.1, 16.1], [10.8, 13], [10.3, 13]]), -1.27, -0.75, C.sky);
  tube(NF, -1.5, Y_BASE, 1.8, 2.2, Math.PI, 3.5, -1.27, -0.75, C.yellow); // quarter disc: yellow and pale sectors
  tube(NF, -1.5, Y_BASE, 1.8, Math.PI / 2, 2.2, 3.5, -1.27, -0.85, C.pale);
  pane(NF, -19.6, -18.7, 16.6, 17.8, C.yellow);
  const TSF = face([0, TS], [1, TS]);
  slab(TSF, rect(TU, TE, Y_TER - 0.4, H), -0.4, 0, C.panel);
  ribs(TSF, [[TU, 14.7], [0.5, 14.7], [3.2, H], [TU, H]], [], 0.5);
  slab(TSF, rect(3.4, 15.2, H - 0.35, H + 0.1), -0.1, 0.15, C.green);
  slab(face([TE, 0], [TE, -1]), flip(rect(TN + 0.02, TS - 0.02, Y_BASE, H - 0.01)), -0.4, -0.02, C.blue);

  // 6. Terrace and front volume share one leaning west face with the entrance opening cut through it (ground-04.jpg).
  const LEAN = 0.238, UW = 3.2, UE = 27.7, WF = face([UW, 0], [UW, 1], LEAN), uW = y => UW - LEAN * (H - y);
  const N0 = -14, N1 = -18.6, Y_RAIL = Y_TER + 0.3, opening = [[-9.4, 7], [-3.4, 7], [-4.1, 13.4], [-9.4, 13.4]];
  const west = [[TS, Y_OVER], [-0.5, Y_OVER], [-0.5, H], [N0, H], [N1, Y_RAIL], [TS, Y_RAIL]];
  clad(WF, west, 1.9, [opening]);
  slab(WF, rect(TS, -0.5, Y_PAR, Y_OVER + 0.02), -1.9, -0.1, C.soffit); // shadow gap over the plaza wall
  slab(WF, rect(-10, -3, 6.6, 13.8), -2, -1.7, C.glass, { glow: 0.85 });
  for (const s of [-7.6, -5.6]) slab(WF, rect(s, s + 0.14, 6.8, 13.6), -1.75, -1.6, C.seam);
  slab(WF, rect(-9.6, -3.3, 9.6, 10.6), -1.75, -1.55, C.blue);
  slab(WF, rect(N1 + 0.3, -0.6, 14.7, 14.84), 0, 0.09, C.seam);
  tube(WF, -13.1, 23.6, 6.7, -2.2, 0.15, 0.42, 0, 0.3, C.red);
  pane(WF, -14.4, -12.7, 12.9, 13.7, '#6f8f7c');
  pane(WF, -23.4, -22, 7.7, 9, '#6f8f7c');
  { // sign box and its slanted cheeks: footprint points 17 to 20
    const [u0, v1] = P[18], v0 = P[19][1], uB = uW(Y_OVER);
    box(u0, uB + 0.3, v0, v1, Y_OVER - 0.2, 7.05, C.blue);
    slab(face([u0, 0], [u0, 1]), rect(v0 + 0.1, v1 - 0.1, 5.6, 6.95), 0, 0.08, C.dark);
    for (const v of [v0, v1 - 0.35]) {
      const F = face([0, v + 0.35], [1, v + 0.35]);
      slab(F, [[u0 + 0.02, 7.05], [uW(7.05) + 0.1, 7.05], [uW(13.6) + 0.1, 13.6], [uW(13.6) - 0.35, 13.6]], -0.33, -0.02, C.panel);
    }
  }
  box(0.8, 27.4, TS - 0.2, -14.7, Y_BASE, Y_TER - 0.1, C.blue);
  box(2.7, 27.4, -14.7, -0.4, Y_OVER, Y_TER, C.soffit);
  box(0.5, 2.8, -14.7, -0.4, Y_OVER + 0.02, 6, C.soffit);
  box(1.2, 27.4, TS, N0 + 0.1, Y_TER - 0.1, Y_TER, C.roof);
  { const F = face([uW(Y_RAIL) + 0.2, 0], [uW(Y_RAIL) + 0.2, 1]); // terrace railing
    for (const y of [15.05, 15.5]) slab(F, rect(TS + 0.05, N1 + 0.4, y, y + 0.07), -0.04, 0.03, C.seam);
    for (let s = TS + 0.6; s < N1; s += 1.6) slab(F, rect(s, s + 0.07, Y_TER, 15.5), -0.03, 0.02, C.seam); }
  prism([[2.7, N0 + 0.3], [27.4, N0 + 0.3], [27.4, -0.4], [2.7, -0.4]], Y_TER - 0.2, 24.5, C.blue, { top: [[4.9, N0 + 0.3], [27.4, N0 + 0.3], [27.4, -0.4], [4.9, -0.4]] });
  box(3.3, 27.4, N0 + 0.2, -0.4, 24.5, 24.56, C.roof);
  slab(face([0, N0], [-1, N0]), flip([[uW(Y_TER) + 0.1, Y_TER - 0.2], [UE, Y_TER - 0.2], [UE, H - 0.01], [UW + 0.05, H - 0.01]]), -0.35, 0, C.blue);
  slab(face([UE, 0], [UE, -1]), flip(rect(N0 + 0.02, -0.45, Y_TER - 0.3, H - 0.02)), -0.4, -0.02, C.blue);

  // 7. South facade: a flat blade wider than the volume behind it, slanted seam, scattered windows (ground-01, overhead).
  const SF = face([0, 0], [1, 0]), uS = uW(Y_OVER);
  clad(SF, rect(uS, UE, Y_OVER, H), 0.5);
  slab(SF, [[uS, 15.3], [UE, 9], [UE, 9.25], [uS, 15.55]], 0, 0.1, C.seam);
  for (const [a, b, y0, y1] of [[8, 9.2, 8.5, 10.6], [11.4, 12.4, 13, 15.1], [13.4, 20.2, 19.9, 21.5], [13.4, 20.2, 12.3, 14.2], [20.8, 26.2, 13.2, 13.9], [20, 23.4, 7.9, 8.6], [24.9, 26.2, 6.9, 8.9]]) pane(SF, a, b, y0, y1);
  slab(face([uS, 0], [uS, 1]), rect(-0.5, 0.02, 8.2, 26.6), -0.12, 0.12, C.green); // green corner strip

  // 8. Balcony wedge and the fin tower: footprint points 12 to 15. A thin wall carries the tower on the east (ground-01.jpg).
  const A = P[15], B = P[14], D = [31.3, P[13][1]], FT = Y_FIN;
  prism([A, B, [B[0], 0.02], [A[0], 0.02]], 5.1, 6.7, C.soffit);
  { const F = face(A, B);
    clad(F, rect(0, F.L, 5.05, 7.1), 0.2);
    for (const y of [7.5, 7.95]) slab(F, rect(0, F.L, y, y + 0.07), -0.13, -0.06, C.seam);
    for (let s = 0.1; s < F.L; s += 1.55) slab(F, rect(s, s + 0.07, 7.1, 7.95), -0.13, -0.07, C.seam); }
  box(B[0], D[0], -5.8, D[1], 5.2, FT - 0.3, C.panel);
  slab(face([B[0], 0], [B[0], 1]), rect(-4.6, 0, 5.15, Y_OVER), 0, 0.03, C.soffit);
  box(B[0] + 0.2, D[0] - 0.2, -5.8, D[1] - 0.2, FT - 0.3, FT - 0.2, C.roof);
  box(P[13][0] - 0.4, P[13][0] - 0.03, -4.55, D[1] - 0.05, 0.1, 5.2, C.soffit);
  for (const [a, b, s0, s1] of [[[B[0], 0], [B[0], 1], 0.05, D[1]], [[0, D[1]], [1, D[1]], B[0], D[0]], [[D[0], 0], [D[0], -1], -D[1], 5.8]]) {
    const F = face(a, b);
    slab(F, rect(s0, s1, FT - 0.4, FT), -0.2, 0.03, C.panel);
    for (let y = 6.4; y < FT - 0.6; y += 1.15) slab(F, rect(s0, s1, y, y + (Math.abs(y - 12) < 0.6 ? 0.2 : 0.06)), 0, 0.04, C.seam);
  }

  // 9. Stepped east side (LiDAR, overhead): two inner blocks, a lower roof, and tall leaning screens around it.
  box(27.4, 29.7, TS + 0.05, -15.5, Y_BASE, Y_STEP - 0.05, C.blue);
  box(27.6, 29.5, TS + 0.2, -15.5, Y_STEP - 0.05, Y_STEP, C.roof);
  box(27.4, 31.6, -15.5, -5.6, 7.15, Y_STEP, C.blue);
  box(27.4, 30.4, -9, -4.65, Y_BASE, 7.2, C.soffit);
  box(27.8, 31.4, -15.3, -5.9, Y_STEP, Y_STEP + 0.05, C.roof);
  const EM = -30, TOP = 21.5, LN = face([0, -36.7], [-1, -36.7], 0.19), vN = y => -36.7 - 0.19 * (H - y);
  box(27.4, 33.7, -37.4, EM, Y_BASE, Y_TER - 0.1, C.blue);
  box(27.4, 36.3, EM - 0.1, P[10][1], Y_BASE, Y_TER - 0.12, C.blue);
  box(27.4, 36.3, P[10][1] - 0.1, 0, 7.1, Y_TER - 0.12, C.soffit); // south end hangs over the ground
  box(27.5, 33.6, -38.4, EM, Y_TER - 0.1, Y_TER, C.roof);
  box(27.5, 36.4, EM, 0, Y_TER - 0.12, Y_TER - 0.02, C.roof);
  slab(LN, flip(rect(TE - 0.05, 34, Y_BASE, TOP)), -0.35, 0, C.seam); // louvred north face (ground-03.jpg)
  for (let y = 5.6; y < TOP - 0.3; y += 0.6) slab(LN, flip(rect(TE, 34, y, y + 0.26)), 0, 0.14, C.rib);
  clad(face([34, 0], [34, -1]), flip([[vN(Y_BASE) + 0.02, Y_BASE], [EM, Y_BASE], [EM, TOP - 0.02], [vN(TOP) + 0.02, TOP - 0.02]]), 0.35);
  const TWIST = 0.0057, EF = face([36.5, 0], [36.5, -1], 0, TWIST), uE = (v, y) => 36.5 - TWIST * v * (H - y);
  const topE = v => Math.min(TOP, Y_TER + (0.1 - v) * (TOP - Y_TER) / 21.1);
  const cuts = [EM, -27, -24, -21, -18, -15.3, -12.6, -10, -7.5, -5, -2.5, 0.1]; // strips keep the twisted wall smooth
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], low = a < -10 ? Y_BASE : 7.1;
    slab(EF, flip([[a, low], [b, low], [b, topE(b)], [a, topE(a)]]), -0.35, 0, C.blue);
  }
  ribs(EF, flip([[EM, Y_BASE], [-10, Y_BASE], [-10, 7.1], [0.1, 7.1], [0.1, Y_TER], [-21, TOP], [EM, TOP]]));
  slab(face([0, EM], [-1, EM]), flip([[33.8, Y_BASE], [uE(EM, Y_BASE) - 0.03, Y_BASE], [uE(EM, TOP) - 0.03, TOP - 0.03], [33.8, TOP - 0.03]]), -0.35, 0.02, C.blue);
  { const F = face([0, 0.12], [1, 0.12]); // glazed south end
    slab(F, rect(31.35, 36.47, 7.05, Y_TER - 0.02), -0.3, 0, C.panel);
    slab(F, rect(31.8, 36.1, 7.7, 13.5), 0, 0.06, C.glass, { glow: 0.85 });
    for (const u of [31.8, 33.2, 34.6, 36]) slab(F, rect(u, u + 0.1, 7.7, 13.5), 0, 0.11, C.frame);
    for (const y of [7.7, 9.6, 11.5, 13.4]) slab(F, rect(31.8, 36.1, y, y + 0.1), 0, 0.1, C.frame); }

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(O[0], building.base, O[1]);
  mesh.rotation.y = theta;
  return mesh;
}

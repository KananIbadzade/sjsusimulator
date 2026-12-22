// landmarks/spartan_village.js: Spartan Village on the Paseo (SVP, OSM w39018242), a curved residence tower on a
// podium. Outline from the baked footprint; roof heights measured from USGS 3DEP LiDAR (Santa Clara County, 2020).
// - ground-curve.jpg (Wikimedia Commons, Christian Hendrich, CC BY-SA 3.0), from the plaza to the west: curved wall with
//   8 rows of single windows, a 2-storey glazed top between piers, a deep eave, tall glazed podium bays, and a bay with
//   its own roof on the north side.
// - spartan-village.png (overhead): 10 window rows, the slab, recess and west wing, the sloped metal roof strip, the
//   roof screen and penthouse, the lower south-west roof, the loading box, and the glazed south-west front.
// Inferred: the north and east walls, the wing's inner wall, the storey height, and most of the podium (hidden by
// trees in the ground photo), which is kept plain. Images: data-images/main-campus/SVP/.

export default function spartanVillage({ THREE, building, palette, paint, mergeGeometries, material }) {
  const R = building.rings[0];
  // Local frame: origin at the north-east corner R[2]; +u along the north wall (R[1] -> R[2], east-north-east),
  // +v towards the south wall. Paths run north -> west -> south -> east, so "outward" is always (-t.v, t.u).
  const [ox, oz] = R[2], theta = Math.atan2(oz - R[1][1], ox - R[1][0]);
  const cT = Math.cos(theta), sT = Math.sin(theta);
  const P = R.map(([x, z]) => [(x - ox) * cT + (z - oz) * sT, -(x - ox) * sT + (z - oz) * cT]);

  const C = {
    wall: '#cfb9ab',        // pink-tan stone (ground-curve.jpg)
    band: '#e6dbd0',        // paler course on every floor (both images)
    pierBand: '#6f7a78',    // grey-green course on the top-floor piers (ground-curve.jpg)
    glass: palette.glass,
    frame: palette.trim,
    metal: palette.roofSlate, // sloped roof strip (overhead)
    fascia: '#83898f',      // lighter roof edge (overhead)
    screen: '#9b9b96',      // roof screen panels (overhead)
    deck: palette.roof,
    base: palette.base,
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  // Vertical prism from a local (u, v) polygon.
  const prism = (pts, yA, yB, col) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, -v))),
      { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    push(g.rotateX(-Math.PI / 2).translate(0, yA, 0), col);
  };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];

  // A wall path: points, outward normals and running length. at(s) also extends past both ends.
  const path = pts => {
    const S = [0], N = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    });
    for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const at = s => {
      let i = 0;
      while (i < pts.length - 2 && s > S[i + 1]) i++;
      const k = (s - S[i]) / (S[i + 1] - S[i]), q = Math.min(1, Math.max(0, k)), mix = (a, b, t) => a.map((x, j) => x + (b[j] - x) * t);
      return { p: mix(pts[i], pts[i + 1], k), n: mix(N[i], N[i + 1], q) };
    };
    return { L: S[S.length - 1], S, at, N };
  };
  const line = (a, b) => path([a, b]);

  // Sweep a convex (outward, y) profile along a path from s0 to s1. The last-to-first side is left open (it is
  // inside the wall) unless `closed`. o may be a function of s.
  const sweep = (w, s0, s1, prof, col, { closed = false, glow = 0 } = {}) => {
    if (s1 - s0 < 0.02) return;
    const cuts = [s0, ...w.S.filter(s => s > s0 + 0.05 && s < s1 - 0.05), s1];
    const rows = cuts.map(s => { const { p, n } = w.at(s); return prof.map(([o, y]) => { const d = typeof o === 'function' ? o(s) : o; return [p[0] + n[0] * d, y, p[1] + n[1] * d]; }); });
    const v = [], tri = (a, b, c) => v.push(...a, ...b, ...c), m = prof.length;
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < (closed ? m : m - 1); j++) {
      const a = rows[i], b = rows[i + 1], k = (j + 1) % m;
      tri(a[j], b[j], b[k]); tri(a[j], b[k], a[k]);
    }
    const A = rows[0], B = rows[rows.length - 1];
    for (let j = 1; j + 1 < m; j++) { tri(A[0], A[j], A[j + 1]); tri(B[0], B[j + 1], B[j]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    push(g, col, glow);
  };
  const box = (w, s0, s1, yA, yB, o0, o1, col, opt) => sweep(w, s0, s1, [[o0, yA], [o1, yA], [o1, yB], [o0, yB]], col, opt);
  const pane = (w, s0, s1, yA, yB, o, col = C.glass) => box(w, s0, s1, yA, yB, o - 0.03, o, col, { glow: 0.85 });
  // Smooth curve through control points, resampled at about 2.4 m.
  const smooth = pts => {
    const c = new THREE.CatmullRomCurve3(pts.map(([u, v]) => new THREE.Vector3(u, 0, v)), false, 'centripetal');
    return c.getSpacedPoints(Math.round(c.getLength() / 2.4)).map(p => [p.x, p.z]);
  };

  // Heights in m above base. LiDAR: podium roof 12.6, eave 43.6, top of the metal strip 48, tower deck 43.4, screen 48.8,
  // penthouse 49.4, lower south-west roof 6.9, loading box 3.7. The 10 floors between podium and eave are equal.
  const Y_POD = 13.1, FL = 2.95, Y_TOP2 = Y_POD + 8 * FL, Y_EAVE = Y_POD + 10 * FL + 0.5, Y_DECK = Y_EAVE + 0.3, Y_RIDGE = 48;
  const Y_LOW = 7.25, Y_BOX = 4.05; // parapet tops of the lower south-west roof and the loading box
  const T = 0.35; // wall skin thickness = window recess

  // ---- Podium -------------------------------------------------------------------------------------------------
  const curve = smooth([P[1], P[0], ...[19, 18, 17, 16, 15, 14].map(i => P[i])]);
  const front = path([P[2], ...curve]);
  const uStep = -70, stepN = [uStep, P[10][1]], stepS = [uStep, P[12][1]];
  const sGlass = -P[1][0] - 6.6; // the glazed bays start west of the neighbouring link block on the north wall
  const inner = curve.map((p, i) => { const n = front.N[i + 1]; return [p[0] - n[0] * 0.45, p[1] - n[1] * 0.45]; });
  const Y0 = -0.8, yD = Y_POD - 0.5;
  prism([P[2], [-sGlass, P[1][1] * sGlass / -P[1][0]], [-sGlass, 0.45], ...inner, P[13], P[12], stepS, stepN, P[9], P[6], P[5], P[4], P[3]], Y0, yD, C.wall);
  prism([stepN, stepS, P[11], P[10]], Y0, Y_LOW - 0.4, C.wall);
  prism([P[9], P[8], P[7], P[6]], Y0, Y_BOX - 0.4, C.wall);
  // Roof decks, a few centimetres over the wall prisms.
  prism([[P[2][0] - 0.2, 0.2], ...inner, [P[13][0] + 0.2, P[13][1]], [P[12][0] + 0.2, P[12][1] - 0.2], [uStep - 0.2, stepS[1] - 0.2], [uStep - 0.2, stepN[1] - 0.2], [P[3][0] - 0.2, P[3][1] - 0.2]], yD - 0.1, yD + 0.05, C.deck);
  prism(rect(uStep + 0.2, P[11][0] - 0.2, P[10][1] + 0.2, P[11][1] - 0.2), Y_LOW - 0.5, Y_LOW - 0.35, C.deck);
  prism(rect(P[8][0] + 0.2, P[7][0] - 0.2, P[9][1] + 0.2, P[8][1] - 0.2), Y_BOX - 0.5, Y_BOX - 0.35, C.deck);

  // Plain podium wall: base course, pale courses and a parapet.
  const courses = (w, s0, s1, yTop, yFrom = 0) => {
    if (yFrom === 0) box(w, s0, s1 + 0.07, Y0, 0.9, -0.2, 0.07, C.base);
    for (let y = 2.7; y < yTop - 1.2; y += 2.1) if (y > yFrom) box(w, s0, s1 + 0.05, y, y + 0.4, -0.2, 0.05, C.band);
  };
  const parapet = (w, s0, s1, yTop) => box(w, s0, s1 + 0.09, yTop - 0.5, yTop, -T, 0.09, C.band, { closed: true });
  const plain = (a, b, yTop, yFrom = 0, s0 = T) => { const w = line(a, b); courses(w, Math.min(s0, 0.2), w.L, yTop, yFrom); parapet(w, s0, w.L, yTop); return w; };
  plain(P[14], P[13], Y_POD);
  const sw = plain(P[13], P[12], Y_POD);
  plain(P[12], stepS, Y_POD);
  plain(stepS, stepN, Y_POD, Y_LOW);
  const yard = path([stepN, P[10], P[9], P[6], P[5]]); // south wall over the lower roof, the yard and the loading box
  [Y_LOW, 0, Y_BOX, 0].forEach((yFrom, i) => courses(yard, yard.S[i] + (i ? 0 : 0.2), yard.S[i + 1] - (i < 3 ? 0.07 : 0), Y_POD, yFrom));
  parapet(yard, T, yard.L, Y_POD);
  plain(P[5], P[4], Y_POD);
  plain(P[4], P[3], Y_POD);
  plain(P[3], P[2], Y_POD);
  plain(stepS, P[11], Y_LOW, 0, 0.1);
  plain(P[11], P[10], Y_LOW);
  plain(P[9], P[8], Y_BOX);
  const dock = plain(P[8], P[7], Y_BOX);
  plain(P[7], P[6], Y_BOX);

  // North wall (plain, inferred) and the glazed bays round the curve (seen at the left of the ground photo).
  courses(front, 0.2, sGlass, Y_POD);
  parapet(front, T, front.L, Y_POD);
  {
    const s0 = sGlass, s1 = front.L, n = Math.round((s1 - s0) / 6.2), p = (s1 - s0) / n, yA = 0.6, yB = 9.7;
    box(front, s0, s1, Y0, yA, -0.45, 0, C.base);
    box(front, s0, s1, yB, yD, -0.45, 0, C.wall);
    box(front, s0 - 0.04, s1 + 0.04, 10.9, 11.3, -0.2, 0.05, C.band);
    for (let k = 0; k <= n; k++) {
      const a = Math.max(s0, s0 + k * p - 0.95), b = Math.min(s1, s0 + k * p + 0.95);
      box(front, a, b, yA, yB, -0.45, 0, C.wall);
      for (const y of [2.7, 4.8, 6.9]) box(front, a - 0.04, b + 0.04, y, y + 0.4, -0.36, 0.05, C.band);
      if (k === n) break;
      const g0 = b, g1 = s0 + (k + 1) * p - 0.95;
      pane(front, g0, g1, yA, yB, -0.38);
      box(front, g0, g1, 4.6, 5.5, -0.4, -0.28, C.pierBand);
      for (const f of [1 / 3, 2 / 3]) box(front, g0 + (g1 - g0) * f - 0.05, g0 + (g1 - g0) * f + 0.05, yA, yB, -0.4, -0.3, C.frame);
    }
  }

  // South-west front: glazing above and below a pale sloped canopy (overhead).
  box(sw, 1.0, sw.L - 0.8, 0.95, 4.6, -0.1, 0.1, C.glass, { glow: 0.85 });
  box(sw, 1.0, sw.L - 0.8, 6.6, 10.6, -0.1, 0.1, C.glass, { glow: 0.85 });
  for (let k = 0; k <= 6; k++) {
    const s = 1.0 + (sw.L - 1.8) * k / 6;
    for (const [a, b] of [[0.95, 4.6], [6.6, 10.6]]) box(sw, s - 0.09, s + 0.09, a, b, 0, 0.17, C.frame);
  }
  sweep(sw, 0.8, sw.L - 0.6, [[-0.05, 4.9], [1.7, 4.7], [1.7, 4.9], [-0.05, 5.9]], C.frame);
  // Service doors in the yard (overhead).
  for (const s of [4.2, 34.6, 44.6].map(d => yard.S[1] + d)) box(yard, s - 1.3, s + 1.3, 0.05, 3.2, 0, 0.12, C.frame);
  box(dock, 7.4, 10.0, 0.05, 3.0, 0, 0.12, C.frame);
  prism(rect(-69.5, -65.5, 31, 36.5), Y_LOW - 0.5, Y_LOW + 1.3, C.wall); // small box on the lower roof (overhead)

  // ---- Tower ---------------------------------------------------------------------------------------------------
  const uE = -5, vN = 2.6, vS = P[10][1] - 0.45, vEnd = 34.6, uIn = -72.5, vRec = vS - 2.2, uSlab = -62.8;
  const back = (i, d) => { const n = path([P[14], P[15], P[16], P[17], P[18], P[19], P[0], P[1]]).N[i]; return n.map(x => x * d); };
  const ctl = [19, 18, 17, 16, 15].map((pi, k) => { const n = back(5 - k, 2.6); return [P[pi][0] + n[0], P[pi][1] + n[1]]; });
  const wallPts = ext => [[uE + ext, vN], ...smooth([[-46, vN], [P[1][0], vN], [P[0][0] + 0.3, P[0][1] + 2.6], ...ctl, [-86.6, 28.4], [-87.1, vEnd]]), ...(ext ? [[-87.1, vEnd + ext]] : [])];
  const outer = path(wallPts(0)), roofLine = path(wallPts(1.2));
  for (const w of [outer, roofLine]) w.N[w.N.length - 1] = [-1, 0];

  // Window wall: skin T thick with recessed glass. cols = window centres; topped = 2-storey glazed top floors.
  const facade = (w, s0, s1, cols, { topped = false, win = 2.4 } = {}) => {
    const rows = topped ? 8 : 10;
    for (let r = 0; r <= rows; r++) {
      const y = Y_POD + r * FL, yA = r ? y - 0.35 : yD, yB = r < rows ? y + 0.7 : topped ? y : Y_EAVE;
      box(w, s0, s1, yA, yB, -T, 0, C.wall);
      if (r === rows) break;
      box(w, s0, s1 + 0.04, y + 0.1, y + 0.5, -T, 0.04, C.band);
      const edges = [s0, ...cols.flatMap(c => [c - win / 2, c + win / 2]), s1];
      for (let k = 0; k < edges.length; k += 2) box(w, edges[k], edges[k + 1], y + 0.7, y + FL - 0.35, -T, 0, C.wall);
    }
    for (const c of cols) pane(w, c - win / 2, c + win / 2, Y_POD + 0.5, Y_POD + rows * FL - 0.2, -T + 0.08);
    if (!topped) return;
    const gap = cols.length > 1 ? cols[1] - cols[0] : s1 - s0, half = gap / 2 - 0.65;
    box(w, s0, s1 + 0.25, Y_TOP2, Y_TOP2 + 0.3, -T, 0.25, C.band);
    const edges = [s0, ...cols.flatMap(c => [c - half, c + half]), s1];
    for (let k = 0; k < edges.length; k += 2) {
      box(w, edges[k], edges[k + 1], Y_TOP2 + 0.3, Y_EAVE, -0.6, 0.02, C.wall);
      box(w, edges[k] - 0.05, edges[k + 1] + 0.05, Y_TOP2 + 2.6, Y_TOP2 + 3.1, -0.48, 0.06, C.pierBand);
    }
    for (const c of cols) {
      pane(w, c - half, c + half, Y_TOP2 + 0.3, Y_EAVE, -0.5);
      for (const y of [1.6, 2.75, 4.1]) box(w, c - half, c + half, Y_TOP2 + y, Y_TOP2 + y + 0.1, -0.5, -0.4, C.frame);
      for (const f of [-1 / 3, 1 / 3]) box(w, c + half * f - 0.05, c + half * f + 0.05, Y_TOP2 + 0.3, Y_EAVE, -0.5, -0.38, C.frame);
    }
  };
  const evenly = (s0, s1, pitch) => { const n = Math.max(1, Math.round((s1 - s0) / pitch)); return Array.from({ length: n }, (_, k) => s0 + (s1 - s0) * (k + 0.5) / n); };

  // North wall, the bay with its own roof, then the curve down to the south-west end.
  const b0 = 19.5, b1 = 32.5, bayO = 1.3;
  facade(outer, T, b0, evenly(T, b0, 5.3), { topped: true });
  facade(outer, b1, outer.L, evenly(b1, outer.L, 5.3), { topped: true });
  const bay = line([uE - b0, vN - bayO], [uE - b1, vN - bayO]);
  facade(bay, 0, bay.L, evenly(0, bay.L, 5.3), { topped: true });
  for (const [d, yA, yB] of [[0.3, yD, Y_TOP2], [0.55, Y_TOP2, Y_EAVE]]) prism(rect(uE - b1 + 0.02, uE - b0 - 0.02, vN - bayO + d, vN + 1), yA, yB, C.wall);

  // South-west end wall: one window column to the right, a glazed pair of top floors to the left (overhead).
  const end = line([-87.1, vEnd], [uIn, vEnd]);
  facade(end, T, end.L, [end.L * 0.72]);
  box(end, 3.2, 7.6, Y_TOP2 + 0.6, Y_EAVE - 0.3, -0.1, 0.09, C.glass, { glow: 0.85 });
  for (const s of [3.2, 5.4, 7.6]) box(end, s - 0.08, s + 0.08, Y_TOP2 + 0.6, Y_EAVE - 0.3, 0, 0.15, C.frame);
  const wing = line([uIn, vEnd], [uIn, vRec]);
  facade(wing, T, wing.L, [wing.L / 2]);
  const recess = line([uIn, vRec], [uSlab, vRec]);
  facade(recess, 0, recess.L, [recess.L * 0.55], { win: 0.8 });
  const ret = line([uSlab, vRec], [uSlab, vS]);
  facade(ret, 0, ret.L, []);
  // South wall: 10 window columns with two wider gaps, spaced as in the overhead.
  const south = line([uSlab, vS], [uE, vS]);
  facade(south, T, south.L, [0.031, 0.119, 0.207, 0.336, 0.463, 0.552, 0.64, 0.728, 0.816, 0.904].map(f => f * south.L));
  const east = line([uE, vS], [uE, vN]);
  facade(east, T, east.L, evenly(T, east.L, 5.3));

  // ---- Roof ----------------------------------------------------------------------------------------------------
  // Tower deck, then the metal strip that rises inward from the eave.
  const L = roofLine.L, depth = s => -(11.6 + 3 * Math.min(1, Math.max(0, (s - 45) / 45)));
  const within = (d, a, b) => outer.S.map(s => outer.at(s)).map(({ p, n }) => [p[0] - n[0] * d, p[1] - n[1] * d]).slice(a, b);
  prism([[uE - 0.2, vN + 0.4], ...within(0.4, 1, -1), [-86.7, vEnd - 0.3], [uIn - 0.2, vEnd - 0.3], [uIn - 0.2, vRec - 0.2], [uSlab + 0.2, vRec - 0.2], [uSlab + 0.2, vS - 0.2], [uE - 0.2, vS - 0.2]], Y_DECK - 0.4, Y_DECK, C.deck);
  sweep(roofLine, 0, L, [[1.25, Y_EAVE], [1.25, Y_EAVE + 0.45], [depth, Y_RIDGE], [depth, Y_EAVE]], C.metal, { closed: true });
  sweep(roofLine, -0.05, L + 0.05, [[1.0, Y_EAVE - 0.08], [1.4, Y_EAVE - 0.08], [1.4, Y_EAVE + 0.4], [1.0, Y_EAVE + 0.4]], C.fascia, { closed: true });
  box(roofLine, 1.3, L - 1.3, Y_DECK - 0.1, Y_RIDGE - 0.35, s => depth(s) - 0.06, s => depth(s) + 0.3, C.band, { closed: true });
  sweep(roofLine, b0 + 0.6, b1 + 1.8, [[2.7, Y_EAVE - 0.05], [2.7, Y_EAVE + 0.55], [-9, Y_RIDGE - 0.2], [-9, Y_RIDGE - 1.2]], C.metal, { closed: true });

  // Pale gable over the south-west end wall (overhead).
  sweep(roofLine, L - 0.2, L + 0.09, [[-2.2, Y_EAVE + 0.55], [-14.2, Y_RIDGE - 0.35], [-14.2, Y_EAVE + 0.55]], C.band);

  // Roof screen on three sides of the slab, on a small ledge (overhead).
  const Y_SCR = 48.65, vIn = vN + 11.6;
  let sW = 40; // where the strip's inner edge crosses the west side of the screen
  const edge = () => { const { p, n } = roofLine.at(sW), d = depth(sW); return [p[0] + n[0] * d, p[1] + n[1] * d]; };
  while (edge()[0] > uSlab) sW += 0.1;
  const vW = edge()[1];
  const panels = (w, s0, s1) => {
    box(w, s0, s1, Y_EAVE - 0.1, Y_SCR, -0.25, -0.02, C.screen, { closed: true });
    const n = Math.round((s1 - s0) / 4.8);
    for (let k = 0; k <= n; k++) { const s = s0 + 0.1 + (s1 - s0 - 0.2) * k / n; box(w, s - 0.07, s + 0.07, Y_EAVE + 0.3, Y_SCR, -0.1, 0.05, C.frame); }
    box(w, s0, s1 + 0.06, Y_SCR, Y_SCR + 0.12, -0.31, 0.06, C.frame, { closed: true });
  };
  panels(line([uSlab, vW], [uSlab, vS]), 0.05, vS - vW);
  panels(south, 0.31, south.L);
  panels(east, 0.31, vS - vIn);
  box(south, -0.8, south.L + 0.8, Y_EAVE, Y_EAVE + 0.25, -0.02, 0.8, C.fascia);
  box(recess, 0, recess.L - 0.02, Y_EAVE, Y_EAVE + 0.9, -T, 0.06, C.band, { closed: true }); // recess parapet
  box(ret, 0, ret.L - 0.02, Y_EAVE, Y_EAVE + 0.25, -0.02, 0.8, C.fascia);

  // Penthouse and two small rooms inside the screen (overhead).
  prism(rect(-50, -34, 16, 26.6), Y_DECK - 0.1, 49.35, C.band);
  prism(rect(-49.7, -34.3, 16.3, 26.3), 49.2, 49.42, C.deck);
  prism(rect(-33.98, -32, 18, 24), Y_DECK - 0.1, Y_DECK + 1.6, C.wall);
  prism(rect(-8.6, -5.6, 21.5, 26.5), Y_DECK - 0.1, Y_DECK + 2.4, C.wall);

  const geo = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, building.base, oz);
  mesh.rotation.y = -theta;
  return mesh;
}

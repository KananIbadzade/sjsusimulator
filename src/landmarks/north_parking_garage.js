// landmarks/north_parking_garage.js: SJSU North Parking Garage (NPG), OSM r13509190, S 9th / S 10th / E San Fernando.
// The Student Services Center is its ground floor; the entrance is under the spiral ramp on 9th Street.
//
// Seen (Mapillary 360 street photos, reference only, plus the campus map drawings of the building):
// - S 9th St, Dec 1 2022 (Mapillary 360 pKeys 159553899735856, 674195770769991, 720838915647488, 1175238366738910):
//   pale concrete drum in four sloping tiers that S-curves into the deck walls, floating over a deep shadowed SSC
//   entrance arcade with one square pale concrete column tucked cleanly under the lip plus two recessed interior piers;
//   continuous sloping bottom lip down to stepped pale-tan concrete bench/planter ledges on the south shoulder;
//   warm terracotta brick-paver forecourt seated flush on sidewalk grade with three square concrete bollards and a low
//   square concrete plinth on the north side; recessed storefront with ochre side alcove, framed roll-up panel, deep
//   navy accent wall (no logo), and silver-aluminum glazed double doors with transom, push bars, and recessed soffit
//   downlights; raised dark letters on both shoulders; open decks with slab edges and three-bar pale rails under a deep
//   pale top band; white ground storey wall north of the drum behind a sloped red-brick bank; glazed ground storey
//   south of the drum; stair towers of concrete slabs with an open railed strip.
// - S 9th St at Elizabeth St, Dec 2022: dark red-brown vertical fins on the north face and round the corner, a round blue
//   duct, a car exit, a sloped brick bank, a low brick enclosure on 9th St.
// - E San Fernando St: fins bay by bay, slab edges in the gaps, glass ground storey set back behind a sloped brick bank,
//   car entry at the west end. The printed banners are temporary and left out.
// - S 10th St, Jan 2023: the same fins, blue ducts at the gaps, open concrete stairs.
// Measured: footprint; LiDAR (2020) deck 16.0, parapet 17.0, decks 3.1 m apart, towers 23.1, links 19.0, east stairs 18.7,
// lights 22.2 and both ramps of the spiral: the west one falls from the deck's north mouth, the east one is the same shape
// turned 180 degrees round the open core.
// Inferred: bay counts, exact duct places, stall lines, door layout, the south face of the towers (from the drawing).
// Local frame: u = east-north-east, v = south-south-east, y = world height.
import { addBlockText } from './garage_kit.js';

export default function northParkingGarage({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const C = {
    pale: '#d9d5cb', wall: '#cbc6bb', band: '#d3cfc5', shade: '#a29d94', joint: '#9b968c', slab: '#4c4946', soffit: '#383635',
    dark: '#232224', core: '#212022', fin: '#4d2b27', brick: '#a5594c', brickHi: '#b86f5f', cap: '#cfc8bb', rail: '#d6d9d8',
    glass: '#2c4a52', glassDeep: '#1d323a', deck: '#6b6766', ramp: '#605d5d', line: '#d8d6cf', blue: '#2f68b8', navy: '#223e68',
    letter: '#35322f', green: '#5d7d42', paver: '#a97364', paverEdge: '#8e5c4f', yellow: '#d2b26e', sandstone: '#c8b6a2',
    sandCap: '#dcd0c1', frame: '#4a4f54', post: '#8d9296', lamp: '#f4ecd2',
  };
  const FOOT = -1.4, L = [3.6, 6.7, 9.8, 12.9], DECK = 16, TOP = 17, SLAB = 0.45, FIN0 = 3.0, BAND0 = 14.9, FLOOR = -0.36;
  const xz = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];
  // Drawn 9th St sidewalk sits 0.15 m above terrain heightAt; fall back to FLOOR if heightAt is absent.
  const grade = (u, v) => { if (!heightAt) return FLOOR; const [x, z] = xz(u, v); return heightAt(x, z) + 0.15; };

  // ---- triangles, collected by colour ----
  const bags = new Map();
  const tri = (hex, glow, ...p) => { const k = hex + glow; if (!bags.has(k)) bags.set(k, { hex, glow, a: [] }); bags.get(k).a.push(...p.flat()); };
  // quad a-b-c-d ([u, y, v] corners in order), turned to face n
  const quad = (a, b, c, d, n, hex, glow = 0) => {
    const e = b.map((q, i) => q - a[i]), f = c.map((q, i) => q - a[i]);
    const s = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
    if (s >= 0) tri(hex, glow, a, b, c, a, c, d); else tri(hex, glow, a, c, b, a, d, c);
  };
  // box; skip: any of 'u' 'U' 'y' 'Y' 'v' 'V' (small = low side)
  const box = (u0, u1, y0, y1, v0, v1, hex, skip = '', glow = 0) => {
    const has = k => !skip.includes(k);
    if (has('u')) quad([u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0], [-1, 0, 0], hex, glow);
    if (has('U')) quad([u1, y0, v0], [u1, y0, v1], [u1, y1, v1], [u1, y1, v0], [1, 0, 0], hex, glow);
    if (has('v')) quad([u0, y0, v0], [u1, y0, v0], [u1, y1, v0], [u0, y1, v0], [0, 0, -1], hex, glow);
    if (has('V')) quad([u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1], [0, 0, 1], hex, glow);
    if (has('y')) quad([u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], [0, -1, 0], hex, glow);
    if (has('Y')) quad([u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1], [0, 1, 0], hex, glow);
  };
  // wall along a line of [u, v, y0, y1], from offset oa (face A) to offset ob (face B); going south, + is west
  const wall = (pts, oa, ob, hex, { bottom = false, faceA = true, faceB = true, top = true } = {}) => {
    const dir = (p, q) => { const x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; };
    const side = pts.map((p, i) => {
      const a = i ? dir(pts[i - 1], p) : dir(p, pts[1]), b = i < pts.length - 1 ? dir(p, pts[i + 1]) : a;
      const k = 1 + a[0] * b[0] + a[1] * b[1];
      return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
    });
    const at = (i, o, y) => [pts[i][0] + side[i][0] * o, y, pts[i][1] + side[i][1] * o];
    for (let i = 0; i < pts.length - 1; i++) {
      const j = i + 1, n = dir(pts[i], pts[j]), [, , a0, a1] = pts[i], [, , b0, b1] = pts[j];
      if (faceB) quad(at(i, ob, a0), at(j, ob, b0), at(j, ob, b1), at(i, ob, a1), [n[0], 0, n[1]], hex);
      if (faceA) quad(at(i, oa, a0), at(j, oa, b0), at(j, oa, b1), at(i, oa, a1), [-n[0], 0, -n[1]], hex);
      if (top) quad(at(i, oa, a1), at(j, oa, b1), at(j, ob, b1), at(i, ob, a1), [0, 1, 0], hex);
      if (bottom) quad(at(i, oa, a0), at(j, oa, b0), at(j, ob, b0), at(i, ob, a0), [0, -1, 0], hex);
    }
    if (faceA && faceB) for (const [i, s] of [[0, -1], [pts.length - 1, 1]]) {
      const n = side[i], [, , y0, y1] = pts[i];
      quad(at(i, oa, y0), at(i, ob, y0), at(i, ob, y1), at(i, oa, y1), [n[1] * s, 0, -n[0] * s], hex);
    }
  };

  // ---- decks: slabs, dark core, top deck ----
  for (const y of L) {
    box(230, 302.8, y - SLAB, y, -435.9, -382.4, C.slab, 'V');
    box(230, 302.8, y - SLAB, y, -353.8, -300.1, C.slab, 'v');
    box(302.8, 307.5, y - SLAB, y, -430.3, -305.1, C.slab, 'u');
  }
  const C0 = FOOT, C1 = DECK - SLAB;
  box(235.5, 300, C0, C1, -433, -382.4, C.core, 'yYV');
  box(235.5, 300, C0, C1, -353.8, -303, C.core, 'yYv');
  box(300, 304.6, C0, C1, -427.4, -308, C.core, 'yYu');
  box(231.8, 235.5, C0, C1, -433, -428, C.core, 'yYU'); box(231.8, 235.5, C0, C1, -308, -303, C.core, 'yYU'); // no view through the west corners
  // the open shaft round the spiral
  quad([247.55, C0, -382.4], [247.55, C0, -353.8], [247.55, C1, -353.8], [247.55, C1, -382.4], [-1, 0, 0], C.dark);
  quad([231.4, C0, -382.4], [247.55, C0, -382.4], [247.55, C1, -382.4], [231.4, C1, -382.4], [0, 0, 1], C.dark);
  quad([231.4, C0, -353.8], [247.55, C0, -353.8], [247.55, C1, -353.8], [231.4, C1, -353.8], [0, 0, -1], C.dark);
  for (const y of L.slice(1)) box(247.2, 247.55, y - 0.5, y + 0.7, -378.2, -358.3, C.shade, 'U');
  // end walls where the open decks meet the drum
  box(229.8, 235.5, FOOT, C1, -382.7, -382.4, C.wall, 'yYU');
  box(229.8, 235.5, FOOT, C1, -353.8, -353.5, C.wall, 'yYU');

  const outer = [[229.8, -353.8], [229.8, -299.6], [303.3, -299.6], [303.3, -304.6], [308.05, -304.6], [308.05, -430.8], [303.3, -430.8], [303.3, -436.2], [229.8, -436.4], [229.8, -382.4]];
  const notch = [[231.4, -382.4], [231.4, -383], [238.2, -383], [238, -379.7], [242.3, -378.2], [247.5, -378.2], [247.5, -358.3], [241.9, -358.3], [240.4, -356.6], [239.6, -353.6], [232.8, -353.6], [233, -357.1], [231.4, -356.8], [231.4, -353.8]];
  const plan = [...outer, ...notch].map(([u, v]) => new THREE.Vector2(u, -v));
  for (const f of THREE.ShapeUtils.triangulateShape(plan, [])) {
    const [a, b, c] = f.map(i => [plan[i].x, DECK, -plan[i].y]);
    if ((b[2] - a[2]) * (c[0] - a[0]) > (b[0] - a[0]) * (c[2] - a[2])) tri(C.deck, 0, a, b, c); else tri(C.deck, 0, a, c, b);
  }
  for (const [a, b, d] of [[229.8, 303.3, [-436.2, -382.4]], [229.8, 303.3, [-353.8, -299.8]], [303.3, 308, [-430.8, -304.6]]])
    quad([a, C1, d[0]], [b, C1, d[0]], [b, C1, d[1]], [a, C1, d[1]], [0, -1, 0], C.soffit);
  wall(outer.map(([u, v]) => [u, v, BAND0, TOP]), -0.3, 0.12, C.band, { bottom: true }); // the deep pale top band
  wall([[238.1, -379.8], [242.3, -378.2], [247.5, -378.2], [247.5, -358.3], [241.9, -358.3]].map(p => [...p, C1, TOP]), -0.15, 0.15, C.band, { bottom: true });
  wall([[233, -357.1], [231.4, -356.8], [231.4, -354.2]].map(p => [...p, C1, TOP]), -0.15, 0.15, C.band, { bottom: true });

  // ---- open decks on 9th Street: slab edges, rails, columns ----
  const open = [[-430, -408.7], [-405.9, -382.4], [-353.8, -330.6], [-327.7, -305.4]];
  for (const [v0, v1] of open) {
    for (const y of L) {
      box(229.72, 230.05, y - 0.55, y + 0.3, v0, v1, C.pale, 'U');
      for (const h of [0.5, 0.78, 1.06]) box(229.78, 229.88, y + h, y + h + 0.1, v0, v1, C.rail);
      const n = Math.round((v1 - v0) / 2.9);
      for (let i = 0; i <= n; i++) { const v = v0 + 0.1 + (v1 - v0 - 0.2) * i / n; box(229.88, 229.98, y + 0.3, y + 1.16, v - 0.06, v + 0.06, C.post, 'yYU'); }
      for (const t of [0.25, 0.75]) { const v = v0 + (v1 - v0) * t; box(232.4, 232.6, y + 2.42, y + 2.5, v - 0.9, v + 0.9, C.lamp, 'Y', 1); } // strip lights
    }
    const n = Math.max(2, Math.round((v1 - v0) / 8));
    for (let i = 0; i <= n; i++) { const v = v0 + 0.35 + (v1 - v0 - 0.7) * i / n; box(230.5, 231.2, FOOT, C1, v - 0.35, v + 0.35, C.shade, 'yY'); }
  }
  // ground storey on 9th Street
  box(229.86, 230.3, FOOT, 3.05, -405.9, -382.4, C.pale, 'yYU');
  for (const [v0, v1] of [open[0], open[2], open[3]]) {
    box(229.86, 230.22, FOOT, 1.42, v0, v1, C.brick, 'yU');
    box(229.80, 230.28, 1.42, 1.54, v0, v1, C.cap, 'U');
    quad([231.55, 1.48, v0], [231.55, 1.48, v1], [231.55, 3.16, v1], [231.55, 3.16, v0], [-1, 0, 0], C.glassDeep);
    quad([230.22, 1.48, v0], [231.55, 1.48, v0], [231.55, 1.48, v1], [230.22, 1.48, v1], [0, 1, 0], C.shade);
    // crisp storefront header, transom, and vertical mullions on the recessed SSC ground glazing
    box(231.42, 231.58, 3.05, 3.18, v0, v1, C.frame, 'U');
    box(231.44, 231.56, 2.52, 2.60, v0, v1, C.rail, 'U');
    const mn = Math.max(4, Math.round((v1 - v0) / 2.8));
    for (let i = 0; i <= mn; i++) {
      const mv = v0 + 0.08 + (v1 - v0 - 0.16) * i / mn;
      box(231.44, 231.56, 1.48, 3.12, mv - 0.045, mv + 0.045, C.rail, 'yYU');
    }
  }
  // low brick enclosure at the north end
  box(226.3, 229.86, FOOT, 1.75, -430.2, -416.75, C.brick, 'yU');
  box(226.2, 229.86, 1.75, 2.1, -430.3, -416.65, C.cap, 'U');

  // ---- fin faces: along (du, dv) from (u, v), outward normal (nu, nv) ----
  const face = (u, v, du, dv, len, nu, nv, bays, closed = () => true) => {
    const P = (s, o, y) => [u + du * s + nu * o, y, v + dv * s + nv * o]; // o: metres outside the outline
    const bar = (s0, s1, o0, o1, y0, y1, hex, skip = '') => { // skip: i = inner side, e = ends, y, Y
      const a = P(s0, o0, 0), b = P(s1, o1, 0), m = nu ? { i: nu > 0 ? 'u' : 'U', e: 'vV' } : { i: nv > 0 ? 'v' : 'V', e: 'uU' };
      box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2]), hex, [...skip].map(k => m[k] || k).join(''));
    };
    const w = len / bays;
    for (let k = 0; k < bays; k++) {
      const a = k * w, gap = 0.5, n = Math.round((w - 2 * gap) / 0.52);
      for (let i = 0; i < n; i++) { const s = a + gap + (i + 0.5) * (w - 2 * gap) / n; bar(s - 0.11, s + 0.11, -0.26, 0, FIN0, BAND0, C.fin, 'iY'); }
      for (const y of [5, 8.1, 11.2, 14.3]) bar(a + gap, a + w - gap, -0.42, -0.34, y - 0.08, y + 0.08, C.dark, 'iey'); // fin rails
      if (closed(k)) {
        quad(P(a, -1.2, -0.6), P(a + w, -1.2, -0.6), P(a + w, -1.2, 3.2), P(a, -1.2, 3.2), [nu, 0, nv], C.glass);
        for (const t of [0.02, 1 / 3, 2 / 3]) bar(a + w * t, a + w * t + 0.1, -1.2, -1.12, 0.8, 3.15, C.rail, 'iyY');
        quad(P(a, -1.18, 0.95), P(a + w, -1.18, 0.95), P(a + w, 0.12, FOOT), P(a, 0.12, FOOT), [nu * 0.7, 0.7, nv * 0.7], C.brickHi);
      } else {
        bar(a + 0.4, a + w - 0.4, -0.5, -0.1, 2.35, FIN0 + 0.05, C.cap); // beam over a car entry
        quad(P(a, -3, FLOOR), P(a + w, -3, FLOOR), P(a + w, 0, FLOOR), P(a, 0, FLOOR), [0, 1, 0], C.ramp);
        quad(P(a, -2.95, FOOT), P(a + w, -2.95, FOOT), P(a + w, -2.95, 3.2), P(a, -2.95, 3.2), [nu, 0, nv], C.dark);
        for (const [s, d] of [[a, 1], [a + w, -1]]) quad(P(s, -3, FOOT), P(s, 0, FOOT), P(s, 0, 3.2), P(s, -3, 3.2), [du * d, 0, dv * d], C.wall);
      }
    }
    for (let k = 0; k <= bays; k++) { // slab edges and a column in the gaps
      const s = Math.min(len - 0.45, Math.max(0.45, k * w));
      for (const y of L) bar(s - 0.42, s + 0.42, -0.62, -0.3, y - 0.45, y + 0.5, C.pale, 'i');
      bar(s - 0.3, s + 0.3, -1.1, -0.62, FOOT, C1, C.shade, 'iyY');
    }
  };
  const S = 73.5 / 9;
  face(229.8, -299.6, 1, 0, 73.5, 0, 1, 9, k => k > 0);              // E San Fernando St, entry in the west bay
  face(229.8, -436.3, 1, 0, 73.5, 0, -1, 9, k => k !== 1);           // Elizabeth St, exit in the second bay
  face(308.05, -430.8, 0, 1, 21.5, 1, 0, 3);                         // S 10th St, between the stairs
  face(308.05, -402.3, 0, 1, 68.8, 1, 0, 8);
  face(308.05, -326.6, 0, 1, 22, 1, 0, 3);
  face(303.3, -436.2, 0, 1, 5.4, 1, 0, 1); face(303.3, -304.6, 0, 1, 5, 1, 0, 1); // the two notched east corners
  face(303.3, -430.8, 1, 0, 4.75, 0, -1, 1); face(303.3, -304.6, 1, 0, 4.75, 0, 1, 1);
  face(229.8, -436.3, 0, 1, 6.3, -1, 0, 1); face(229.8, -305.4, 0, 1, 5.8, -1, 0, 1); // returns on 9th St

  // corner posts, where two fin faces meet
  for (const [u, v] of [[229.95, -300.85], [229.95, -436.15], [302.05, -436.05], [302.05, -300.85], [306.8, -430.65], [306.8, -305.85]]) {
    box(u, u + 1.1, FOOT, C1, v, v + 1.1, C.shade, 'yY');
    box(u - 0.2, u + 1.3, FOOT, 0.35, v - 0.2, v + 1.3, C.brick, 'y');
  }

  // blue ducts: they stand outside the footprint, so each one gets its own collision outline
  const ducts = [];
  const duct = (u, v, nu, nv, y1) => {
    ducts.push([u + nu * 0.5, v + nv * 0.5]);
    const r = 0.45, N = 8, c = i => [Math.cos(i / N * 2 * Math.PI) * r, Math.sin(i / N * 2 * Math.PI) * r], cu = u + nu * 0.5, cv = v + nv * 0.5;
    for (let i = 0; i < N; i++) {
      const [a, b] = c(i), [d, e] = c(i + 1);
      quad([cu + a, FOOT, cv + b], [cu + d, FOOT, cv + e], [cu + d, y1, cv + e], [cu + a, y1, cv + b], [a + d, 0, b + e], C.blue);
    }
    box(cu - (nu ? 0.95 : 0.45), cu + 0.45, y1 - 0.45, y1 + 0.45, cv - 0.45, cv + (nv < 0 ? 0.95 : 0.45), C.blue);
  };
  duct(229.8 + S * 2, -436.3, 0, -1, 12.6);
  duct(308.05, -402.3 + 8.6 * 4, 1, 0, 12.6); duct(308.05, -402.3 + 8.6 * 7, 1, 0, 12.6); duct(308.05, -326.6 + 22 / 3, 1, 0, 12.6);

  // ---- the spiral: outer edge, inner edge, height; the east ramp is this one turned round the core ----
  const CU = 235.5, CV = -368.3;
  const keys = [[231.4, -383, 238.2, -383, 16.02], [230.6, -380, 238, -379.5, 15.85], [227.7, -377, 236.6, -376, 15.5], [225.2, -374.5, 233.8, -372.9, 15.1], [223.9, -371.5, 231.6, -371, 14.6],
    [223.5, -368.4, 230.8, -368.3, 14.1], [223.9, -365.2, 231.4, -365.8, 13.9], [225.2, -362.2, 232.6, -364.2, 13.65], [227.7, -359.2, 233.6, -363.6, 13.3], [230.8, -356.9, 234.6, -363.3, 12.9], [235.5, -355.9, 236.5, -363.4, 12.3], [240, -357, 238.4, -364.3, 11.9]];
  const SUB = 3, path = [], K = j => keys[Math.min(keys.length - 1, Math.max(0, j))];
  for (let n = 0; n <= (keys.length - 1) * SUB; n++) { // Catmull-Rom through the keys
    const i = Math.min(keys.length - 2, Math.floor(n / SUB)), t = n / SUB - i;
    path.push(keys[0].map((_, q) => { const a = K(i - 1)[q], b = K(i)[q], c = K(i + 1)[q], d = K(i + 2)[q]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }));
  }
  const turn = p => [2 * CU - p[0], 2 * CV - p[1], 2 * CU - p[2], 2 * CV - p[3], p[4]];
  for (const [ramp, east] of [[path, false], [path.map(turn), true]]) {
    for (let i = 0; i < ramp.length - 1; i++) {
      const a = ramp[i], b = ramp[i + 1];
      quad([a[0], a[4], a[1]], [b[0], b[4], b[1]], [b[2], b[4], b[3]], [a[2], a[4], a[3]], [0, 1, 0], C.ramp);
    }
    wall(ramp.map(p => [p[2], p[3], p[4] - 0.6, p[4] + 1]), -0.15, 0.15, C.pale, { bottom: true });
    wall(ramp.map(p => [p[2], p[3], p[4] - 4.2, p[4] - 0.6]), -0.1, 0.1, C.dark, { top: false });
    if (east) {
      wall(ramp.slice(0, 28).map(p => [p[0], p[1], p[4] - 0.6, p[4] + 1]), -0.15, 0.15, C.pale, { bottom: true });
      wall(ramp.slice(0, 31).map(p => [p[0], p[1], 2, p[4] - 0.6]), -0.1, 0.1, C.dark, { top: false });
    }
  }
  // open core: dark shaft with the parapets of the lower turns, and two columns
  const ring = (r, y0, y1, hex) => { const N = 20; for (let i = 0; i < N; i++) {
    const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI, m = (a + b) / 2, p = (t, y) => [CU + Math.cos(t) * r, y, CV + Math.sin(t) * r];
    quad(p(a, y0), p(b, y0), p(b, y1), p(a, y1), [-Math.cos(m), 0, -Math.sin(m)], hex); } };
  ring(4.95, FOOT, 12, C.dark);
  for (const y of [1.6, 4.7, 7.8, 10.6]) ring(4.5, y - 0.5, y + 0.7, C.shade);
  for (const dv of [-4.3, 4.3]) box(CU - 0.3, CU + 0.3, FOOT, 14, CV + dv - 0.3, CV + dv + 0.3, C.pale, 'y');
  quad([230, FLOOR, -374], [241, FLOOR, -374], [241, FLOOR, -362.5], [230, FLOOR, -362.5], [0, 1, 0], C.shade);

  // drum wall: floats over the entrance, slopes continuously down to the stepped base on its south side
  const lip = i => i <= 11 ? 3.26 - i * 0.01 : Math.max(0.55, 3.15 - (i - 11) * (2.60 / 12));
  const drum = path.slice(0, 27).map((p, i) => [p[0], p[1], i <= 23 ? lip(i) : FOOT, p[4] + 1.1]);
  const south = [[231.3, -356], [231.5, -353.7]].map(([u, v], i) => [u, v, FOOT, 13.95 - i * 0.2]);
  wall(drum.slice(0, 24), -0.35, 0, C.pale, { bottom: true });
  wall([[drum[23][0], drum[23][1], FOOT, drum[23][3]], ...drum.slice(24), ...south], -0.35, 0, C.pale);
  const line9 = [...drum, ...south];
  for (const k of [1, 2, 3]) wall(line9.map(([u, v, , y]) => [u, v, y - 3.35 * k - 0.04, y - 3.35 * k + 0.04]), 0, 0.03, C.joint, { faceA: false, top: false });
  // dark backing over the low south shoulder, under the deck
  quad([231.5, 13, -354.1], [233, 13, -354.1], [233, C1, -354.1], [231.5, C1, -354.1], [0, 0, -1], C.dark);

  // entrance of the Student Services Center, under the drum
  const back = [
    [231.4, -382.4], [231.9, -378.4], [230.8, -375.2], [229.4, -372.0],
    [228.8, -368.4], [228.8, -365.0], [228.5, -361.4], [227.2, -359.8],
  ].map(p => [...p, FOOT, 3.45]);
  wall(back, -0.22, 0, C.wall, { top: false });
  // continuous shadowed arcade soffit from drum inner lip back past the recessed lobby wall
  for (let i = 0; i < 23; i++) {
    const a = drum[i], b = drum[i + 1];
    const sy = p => Math.max(p[2] + 0.02, Math.min(3.32, p[2] + 0.28));
    const bk = p => [Math.max(p[0] + 5.2, 232.6), sy(p), p[1] + (CV - p[1]) * 0.22];
    quad([a[0], a[2] + 0.015, a[1]], [b[0], b[2] + 0.015, b[1]], bk(b), bk(a), [0, -1, 0], C.soffit);
  }
  // close the narrow gap where the north end of the drum meets the north ground wall
  box(229.8, 231.6, FOOT, 3.35, -382.7, -382.3, C.wall, 'yY');
  // warm terracotta brick-paver forecourt seated cleanly on the sloped 9th St sidewalk grade (+3.4 cm)
  const paverEdge = [];
  for (let i = 0; i <= 23; i++) {
    const p = path[i];
    const blend = Math.max(0, Math.min(1, (i - 3) / 6));
    const outerU = (1 - blend) * 224.8 + blend * Math.max(222.75, p[0] - 0.55);
    paverEdge.push([outerU, p[1]]);
  }
  const P_COLS = 6;
  for (let i = 0; i < paverEdge.length - 1; i++) {
    const [u0a, v0] = paverEdge[i], [u0b, v1] = paverEdge[i + 1];
    const u1a = 232.4, u1b = 232.4;
    for (let c = 0; c < P_COLS; c++) {
      const f0 = c / P_COLS, f1 = (c + 1) / P_COLS;
      const ua0 = u0a + (u1a - u0a) * f0, ua1 = u0a + (u1a - u0a) * f1;
      const ub0 = u0b + (u1b - u0b) * f0, ub1 = u0b + (u1b - u0b) * f1;
      const y00 = grade(ua0, v0) + 0.034, y10 = grade(ua1, v0) + 0.034;
      const y01 = grade(ub0, v1) + 0.034, y11 = grade(ub1, v1) + 0.034;
      quad([ua0, y00, v0], [ub0, y01, v1], [ub1, y11, v1], [ua1, y10, v0], [0, 1, 0], c === 0 ? C.paverEdge : C.paver);
    }
  }
  // recessed soffit downlights under the curved concrete canopy
  for (const [lu, lv] of [[228.5, -378.8], [227.6, -375.6], [226.4, -372.4], [226.0, -369.0], [226.3, -365.8]]) {
    const ly = lv > -371.5 ? 2.86 : 3.22;
    box(lu - 0.16, lu + 0.16, ly - 0.03, ly + 0.02, lv - 0.16, lv + 0.16, C.lamp, 'Y', 1);
  }
  const pane = (i, t0, t1, y0, y1, o, hex, glow = 0) => { // flat panel on the back wall, o metres in front
    const [a, b] = [back[i], back[i + 1]], du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv), n = [-dv / l, du / l];
    const q = (t, y) => [a[0] + du * t + n[0] * o, y, a[1] + dv * t + n[1] * o];
    quad(q(t0, y0), q(t1, y0), q(t1, y1), q(t0, y1), [n[0], 0, n[1]], hex, glow);
  };
  // Bay 0 (far north under drum): ochre side wall, dark recessed service door, framed roll-up panel
  pane(0, 0.02, 0.42, FOOT, 3.15, 0.03, C.yellow);
  pane(0, 0.08, 0.34, FOOT, 2.28, 0.06, C.dark);
  pane(0, 0.42, 0.50, FOOT, 3.15, 0.08, C.shade);
  pane(0, 0.50, 0.96, FOOT, 2.75, 0.05, C.pale);
  pane(0, 0.50, 0.96, 2.75, 3.15, 0.06, C.shade);
  for (const hy of [0.55, 1.15, 1.75, 2.35]) pane(0, 0.52, 0.94, hy, hy + 0.03, 0.07, C.joint);
  // Bay 1 (north-center): deep SJSU navy architectural feature wall (no trademarked logos)
  pane(1, 0.02, 0.98, FOOT, 2.95, 0.04, C.navy);
  pane(1, 0.02, 0.98, FOOT, 0.18, 0.06, C.dark);
  pane(1, 0.02, 0.06, FOOT, 3.05, 0.09, C.shade);
  pane(1, 0.94, 0.98, FOOT, 3.05, 0.09, C.shade);
  // Bays 2, 3, 4 (main glazed SSC storefront & central double entry doors at bay 3)
  for (const i of [2, 3, 4]) {
    const isMainDoor = i === 3;
    pane(i, 0.02, 0.98, FOOT, 2.86, 0.04, isMainDoor ? C.glassDeep : C.glass);
    // dark perimeter frame & overhead vestibule header
    pane(i, 0.01, 0.99, 2.74, 2.94, 0.08, C.frame);
    pane(i, 0.01, 0.99, FOOT, 0.08, 0.08, C.frame);
    // transom bar & silver aluminum mullions
    pane(i, 0.02, 0.98, 2.12, 2.22, 0.09, C.rail);
    for (const t of [0.02, 0.34, 0.65, 0.95]) pane(i, t, t + 0.035, FOOT, 2.86, 0.09, C.rail);
    if (isMainDoor) {
      // double glass entry doors in center bay (push bars, bottom kickplates, warm interior lobby light above transom)
      pane(i, 0.18, 0.82, 2.36, 2.62, 0.055, C.lamp, 0.6);
      pane(i, 0.485, 0.515, 0.08, 2.12, 0.10, C.rail);
      for (const [t0, t1] of [[0.06, 0.48], [0.52, 0.94]]) {
        pane(i, t0, t1, 0.08, 0.24, 0.10, C.rail);     // bottom kickplate
        pane(i, t0 + 0.05, t1 - 0.05, 0.94, 1.01, 0.11, C.rail); // stainless push bar
      }
    } else {
      // glazed storefront sidelights with clean low sill rail
      pane(i, 0.02, 0.98, 0.18, 0.26, 0.09, C.rail);
    }
  }
  // Bay 5 (south recessed glazing tucked behind stepped concrete ledges)
  pane(5, 0.02, 0.98, FOOT, 2.45, 0.04, C.glassDeep);
  for (const t of [0.02, 0.34, 0.66, 0.95]) pane(5, t, t + 0.035, FOOT, 2.45, 0.08, C.rail);
  pane(5, 0.02, 0.98, 1.75, 1.84, 0.08, C.rail);

  // main square concrete column tucked cleanly under the curved drum lip (never poking proud of drum face)
  box(224.22, 225.02, FOOT, 2.98, -372.32, -371.52, C.pale, 'yY');
  box(224.28, 224.96, 2.94, 3.16, -372.26, -371.58, C.shade, 'yY');
  // two recessed interior structural piers visible inside the shadowed SSC arcade (north of student path)
  box(227.35, 228.00, FOOT, 3.32, -375.55, -374.90, C.shade, 'yY');
  box(226.75, 227.40, FOOT, 3.28, -373.25, -372.60, C.shade, 'yY');

  // stepped pale-tan concrete retaining bench/planter ledges tucked under the descending south drum lip
  const ledge1 = [[224.7, -366.6], [225.2, -364.2], [226.5, -361.4], [228.1, -359.3]];
  const ledge2 = [[225.5, -366.3], [226.0, -364.0], [227.2, -361.4], [228.5, -359.6]];
  wall(ledge1.map(([u, v]) => [u, v, FOOT, grade(u, v) + 0.42]), -0.85, 0, C.sandstone);
  wall(ledge1.map(([u, v]) => [u, v, grade(u, v) + 0.42, grade(u, v) + 0.50]), -0.88, 0.04, C.sandCap);
  wall(ledge2.map(([u, v]) => [u, v, FOOT, grade(u, v) + 0.78]), -0.75, 0, C.sandstone);
  wall(ledge2.map(([u, v]) => [u, v, grade(u, v) + 0.78, grade(u, v) + 0.86]), -0.78, 0.04, C.sandCap);

  // low square pale concrete seat/planter plinth & three square concrete bollards on the north forecourt apron
  const plinthY = grade(226.4, -381.0);
  box(225.4, 227.4, FOOT, plinthY + 0.34, -382.0, -380.0, C.shade, 'yY');
  box(225.28, 227.52, plinthY + 0.34, plinthY + 0.48, -382.12, -379.88, C.pale);
  const bollards = [[223.9, -374.6], [223.9, -377.4], [224.5, -380.1]];
  for (const [bu, bv] of bollards) {
    const by = grade(bu, bv);
    box(bu - 0.19, bu + 0.19, FOOT, by + 0.66, bv - 0.19, bv + 0.19, C.pale, 'yY');
    box(bu - 0.21, bu + 0.21, by + 0.66, by + 0.73, bv - 0.21, bv + 0.21, C.sandCap);
  }

  // raised letters, horizontally level on both shoulders of the drum
  const run = [0];
  for (let i = 1; i < line9.length; i++) run.push(run[i - 1] + Math.hypot(line9[i][0] - line9[i - 1][0], line9[i][1] - line9[i - 1][1]));
  const onDrum = (s, yAbs) => {
    let i = 0; while (i < run.length - 2 && run[i + 1] < s) i++;
    const t = (s - run[i]) / (run[i + 1] - run[i]), a = line9[i], b = line9[i + 1], du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv), n = [-dv / l, 0, du / l];
    return { p: [a[0] + du * t + n[0] * 0.055, yAbs, a[1] + dv * t + n[2] * 0.055], n };
  };
  for (const [c, yTop] of [[9.4, 5.02], [24.6, 3.78]]) for (const [text, dy] of [['STUDENT SERVICES', 0], ['CENTER', -0.60]])
    addBlockText(text, { sCenter: c, yCenter: yTop + dy, letterH: 0.42, emitRect: (s0, s1, y0, y1) => {
      const a = onDrum(s0, y0);
      quad(a.p, onDrum(s1, y0).p, onDrum(s1, y1).p, onDrum(s0, y1).p, a.n, C.letter);
    } });

  // ---- stair towers on 9th Street (the north one is the same, 78.1 m up the street) ----
  for (const d of [0, -78.1]) {
    const V = v => v + d, H = 23.1;
    box(221.85, 225.8, FOOT, H, V(-334.9), V(-330.9), C.wall, 'y');
    box(221.85, 224.7, FOOT, H, V(-328.2), V(-325.1), C.wall, 'y');
    box(222.5, 225.8, FOOT, H - 0.9, V(-330.9), V(-328.2), C.dark, 'yvV');
    box(221.85, 225.8, H - 0.9, H, V(-330.9), V(-328.2), C.wall, 'vV');
    for (let y = 1.7; y < 21.5; y += 1.55) { // stair landings and rails in the open strip
      box(221.95, 222.5, y - 0.12, y + 0.12, V(-330.9), V(-328.2), C.shade, 'vVU');
      for (const h of [0.5, 0.95]) box(221.95, 222.03, y + h, y + h + 0.08, V(-330.9), V(-328.2), C.rail, 'vVU');
    }
    for (let y = 2.7; y < H - 1; y += 3.1) { // panel joints
      box(221.82, 225.8, y - 0.03, y + 0.03, V(-334.93), V(-330.9), C.joint, 'yYUV');
      box(221.82, 224.73, y - 0.03, y + 0.03, V(-328.2), V(-325.07), C.joint, 'yYv');
    }
    box(223.5, 224.2, 1.2, 20.5, V(-325.1), V(-325.03), C.blue, 'v'); // blue strip on the south side
    // link to the decks: landings, rails and a roof
    box(225.8, 229.8, FOOT, 18.6, V(-330.3), V(-328), C.dark, 'yYuU');
    box(225.7, 229.9, 18.6, 19, V(-330.6), V(-327.7), C.wall);
    for (const y of [...L, DECK]) for (const v of [-330.6, -327.95]) {
      box(225.8, 229.8, y - 0.4, y + 0.25, V(v), V(v + 0.25), C.pale, 'uU');
      for (const h of [0.55, 0.95]) box(225.8, 229.8, y + h, y + h + 0.08, V(v + 0.08), V(v + 0.16), C.rail, 'uU');
    }
  }

  // ---- open concrete stairs on 10th Street ----
  for (const [v0, v1, p0] of [[-409.3, -402.3, -405.4], [-333.5, -326.6, -333.5]]) {
    box(308.05, 311.1, FOOT, 18.3, v0 + 0.3, v1 - 0.3, C.dark, 'yYu');
    box(308.05, 312, 18.3, 18.7, v0, v1, C.wall);
    for (const p of [p0, p0 + 2.75]) box(308.05, 312.05, FOOT, 18.3, p, p + 0.35, C.wall, 'yYu');
    for (let y = 0.5; y < 17; y += 1.55) {
      box(308.05, 311.4, y - 0.15, y + 0.15, v0 + 0.05, v1 - 0.05, C.pale, 'u');
      for (const h of [0.55, 0.95]) box(308.05, 311.45, y + h, y + h + 0.08, v0 + 0.05, v1 - 0.05, C.rail, 'uy');
    }
  }

  // ---- sloped brick bank & planters at the foot of the 9th Street wall ----
  const planters = [[-401.6, -384.6], [-351.5, -337], [-321, -301.5]];
  for (const [idx, [v0, v1]] of planters.entries()) {
    if (idx === 0) {
      // north of the spiral: sloped red-brick battered bank against the white ground wall (seen in Mapillary Dec 2022)
      quad([227.9, FOOT, v0], [227.9, FOOT, v1], [229.86, 1.25, v1], [229.86, 1.25, v0], [-0.75, 0.66, 0], C.brickHi);
      for (const [vv, nv] of [[v0, -1], [v1, 1]]) {
        quad([227.9, FOOT, vv], [229.86, FOOT, vv], [229.86, 1.25, vv], [227.9, FOOT, vv], [0, 0, nv], C.brick);
      }
      box(229.74, 229.92, 1.22, 1.34, v0, v1, C.cap, 'U');
    } else {
      box(227.9, 229.74, FOOT, 0.4, v0, v1, C.brick, 'yYU');
      box(227.85, 228.2, 0.4, 0.55, v0, v1, C.brickHi, 'y');
      quad([228.2, 0.44, v0], [229.86, 0.44, v0], [229.86, 0.44, v1], [228.2, 0.44, v1], [0, 1, 0], C.green);
    }
  }

  // ---- roof: stall lines and lights ----
  const line = (u0, v0, u1, v1) => {
    const l = Math.hypot(u1 - u0, v1 - v0), a = -(v1 - v0) / l * 0.06, b = (u1 - u0) / l * 0.06, y = DECK + 0.03;
    quad([u0 - a, y, v0 - b], [u1 - a, y, v1 - b], [u1 + a, y, v1 + b], [u0 + a, y, v0 + b], [0, 1, 0], C.line);
  };
  const clear = (u, v) => u > 248.5 || v < -388 || v > -352;
  for (const s of [247.5, 259.4, 271.3, 283.2, 295.1]) for (let v = -427; v <= -309; v += 3.1)
    for (const k of [-1, 1]) if (clear(s + k * 4.2, v)) line(s, v, s + k * 4.2, v + 2.4);
  for (let v = -432; v <= -304; v += 2.9) { if (clear(230, v)) line(230.4, v, 234.9, v + 1.4); if (v > -429 && v < -307) line(303.2, v + 1.4, 307.6, v); }
  for (let u = 237; u < 301; u += 2.9) { line(u, -435.8, u, -431.2); line(u, -300.2, u, -304.8); }
  for (const u of [248, 271, 295]) for (const v of [-417, -396, -378, -358.8, -339, -318]) {
    box(u - 0.1, u + 0.1, DECK, 22.1, v - 0.1, v + 0.1, C.post, 'yY');
    box(u - 1.5, u + 1.5, 22.05, 22.2, v - 0.15, v + 0.15, C.post);
  }

  const parts = [...bags.values()].map(({ hex, glow, a }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    g.computeVertexNormals();
    return paint(g, hex, glow);
  });
  const mesh = new THREE.Mesh(mergeGeometries(parts).rotateY(Math.atan2(0.5128, 0.8585)), material);
  mesh.userData.collide = [building.rings[0], ...planters.map(([a, b]) => [xz(227.9, a), xz(229.7, a), xz(229.7, b), xz(227.9, b)]),
    [xz(225.28, -382.12), xz(227.52, -382.12), xz(227.52, -379.88), xz(225.28, -379.88)],
    ...bollards.map(([u, v]) => [xz(u - 0.21, v - 0.21), xz(u + 0.21, v - 0.21), xz(u + 0.21, v + 0.21), xz(u - 0.21, v + 0.21)]),
    ...ducts.map(([u, v]) => [xz(u - 0.45, v - 0.45), xz(u + 0.45, v - 0.45), xz(u + 0.45, v + 0.45), xz(u - 0.45, v + 0.45)])];
  return mesh;
}

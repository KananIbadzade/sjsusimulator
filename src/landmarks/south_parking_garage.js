// landmarks/south_parking_garage.js: South Parking Garage (SPG), OSM w25774762, E San Salvador St and S 7th St.
//
// Seen: the two overheads (south and west faces, roof), and Mapillary street photos of the south face by jleistman20
//   (10 Jan 2020, from 6th St at 37.332455, -121.880564 and the next five frames east) and IVIS (31 Aug 2018, westbound).
//   They show FIVE parking levels: ground, three covered, roof. Cream bands run past wide columns about 17.7 m apart, with
//   a two-bar rail on each band and black openings behind. The ground level has a low wall and a mesh screen. The lowest
//   band reads "SAN JOSE STATE UNIVERSITY / SOUTH GARAGE".
// Measured (LiDAR 2020 and footprint): outline, the sloped roof decks, the lamp pole positions, 3.0 m between levels.
//   The south half climbs west, the north half falls west, so the west end of each south level meets a north level.
// Inferred: the north and west faces (same system as the south), the plain east wall (the police building hides it), the
//   stair flights, the lamp pole heads, stall spacing. The way out in the west wall is on the map, but the measured levels
//   leave no headroom for it, so it is not drawn.
// Frame: u = 0.8585x - 0.5128z (east-north-east), v = 0.5128x + 0.8585z (south-south-east).
import { addBlockText } from './garage_kit.js';

const W = -156.65, E = -24.95, N = 172.35, S = 259.85, MID = 216; // outline and the split between the two roof halves
const FOOT = -0.8, FLOOR = 3, DEPTH = 7;                         // wall foot, level pitch, depth of the open decks
const DROP = 0.75, LIP = 0.17;                                   // the band hangs below its deck and stands above it
const C = { cream: '#e0d0b1', panel: '#d6c6a8', rail: '#b48e80', deck: '#85827e', line: '#d9d8d2', floor: '#6a645b', roofIn: '#37322d',
  dark: '#211e1c', col: '#8f8470', lamp: '#efe9d2', steel: '#dfe2e2', brick: '#9c5645', text: '#5b8a90', pole: '#a9aaa6' };
const NORTH = [[W, 12.24], [-145, 12.24], [-135.8, 12.17], [-41, 13.67], [E, 13.67]];
const SOUTH = [[W, 15.27], [-141.5, 15.27], [-49.5, 13.67], [E, 13.67]];
const at = (t, s) => { // straight-line table lookup
  let i = 1; while (i < t.length - 1 && s > t[i][0]) i++;
  const [a, p] = t[i - 1], [b, q] = t[i]; return p + (q - p) * (s - a) / (b - a);
};

export default function southParkingGarage({ THREE, paint, mergeGeometries, material }) {
  const parts = {};
  const tri = (hex, a, b, c) => (parts[hex] ??= []).push(...a, ...b, ...c);
  const quad = (hex, a, b, c, d) => { tri(hex, a, b, c); tri(hex, a, c, d); }; // points are [u, y, v]
  // A bar along u or v from s0 to s1, across t0..t1, with its own bottom and top at each end.
  const bar = (hex, axis, s0, s1, t0, t1, b0, h0, b1 = b0, h1 = h0, caps = true) => {
    const p = (s, y, t) => (axis === 'u' ? [s, y, t] : [t, y, s]);
    if (t0 > t1) [t0, t1] = [t1, t0];
    const q = [p(s0, b0, t0), p(s1, b1, t0), p(s1, b1, t1), p(s0, b0, t1), p(s0, h0, t0), p(s1, h1, t0), p(s1, h1, t1), p(s0, h0, t1)];
    const faces = [[4, 7, 6, 5], [0, 1, 2, 3], [0, 4, 5, 1], [3, 2, 6, 7], [0, 3, 7, 4], [1, 5, 6, 2]];
    for (const f of faces.slice(0, caps ? 6 : 4)) { const k = f.map(i => q[i]); quad(hex, ...(axis === 'u' ? k : k.reverse())); }
  };
  const box = (hex, u0, u1, v0, v1, y0, y1) => bar(hex, 'u', u0, u1, v0, v1, y0, y1);
  const post = (hex, u, v, r, y0, y1) => { // no top or bottom
    const c = [[u - r, v + r], [u + r, v + r], [u + r, v - r], [u - r, v - r]];
    c.forEach((a, i) => { const b = c[(i + 1) % 4]; quad(hex, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); });
  };

  // One open face: along `axis` from s0 to s1 at t, o = outward sign, roof levels and ground as tables.
  const STAIRS = [[-141.3, -135.2], [-46.9, -40.4]], GATE = [-60.8, -54.2];
  const face = ({ axis, t, o, s0, s1, roof, ground, cols, levels = 5, clear = [], gate, back }) => {
    const inn = d => t - o * d, y = (s, k) => at(roof, s) - FLOOR * k;
    const cuts = [...new Set([s0, s1, ...roof.map(r => r[0]), ...clear.flat(), ...(gate ?? [])])].filter(s => s >= s0 && s <= s1).sort((a, b) => a - b);
    const P = (s, h, d) => (axis === 'u' ? [s, h, inn(d)] : [inn(d), h, s]);
    const Q = (hex, a, b, c, d, flip) => (flip ? quad(hex, d, c, b, a) : quad(hex, a, b, c, d));
    const turn = (axis === 'u') === (o < 0); // which way round the inner faces go
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i], m = (a + b) / 2, stair = clear.some(r => m > r[0] && m < r[1]), open = gate && m > gate[0] && m < gate[1];
      for (let k = 0; k < levels; k++) {
        const ya = y(a, k), yb = y(b, k), low = k === levels - 1;
        if (low && !open) { const f = (s, h) => Math.max(h + LIP, at(ground, s) + 0.5); bar(C.cream, axis, a, b, t, inn(0.3), FOOT, f(a, ya), FOOT, f(b, yb)); }
        if (low && open) bar(C.floor, axis, a, b, t, inn(0.3), FOOT, ya - 0.01, FOOT, yb - 0.01);
        if (!low) bar(C.cream, axis, a, b, t, inn(0.3), ya - DROP, ya + LIP, yb - DROP, yb + LIP);
        if (k) { // floor and dark ceiling of the open deck
          Q(C.floor, P(a, ya, 0.3), P(b, yb, 0.3), P(b, yb, DEPTH), P(a, ya, DEPTH), turn);
          const ca = ya + FLOOR - 0.3, cb = yb + FLOOR - 0.3;
          Q(C.roofIn, P(a, ca, 0.3), P(b, cb, 0.3), P(b, cb, DEPTH), P(a, ca, DEPTH), !turn);
        }
        if (stair || open && low) continue;
        for (const h of [0.6, 1.12]) bar(C.rail, axis, a, b, inn(0.1), inn(0.17), ya + h, ya + h + 0.07, yb + h, yb + h + 0.07, false);
      }
    }
    for (let k = 0; k < levels; k++) {
      const n = Math.round((s1 - s0) / 2.3);
      for (let i = 0; i <= n; i++) {
        const s = Math.min(s1 - 0.14, Math.max(s0 + 0.14, s0 + (s1 - s0) * i / n)), low = k === levels - 1;
        if (clear.some(r => s > r[0] && s < r[1]) || low && gate && s > gate[0] && s < gate[1]) continue;
        const [u, v] = axis === 'u' ? [s, inn(0.135)] : [inn(0.135), s];
        post(C.rail, u, v, 0.035, y(s, k) + LIP - 0.05, y(s, k) + (low ? FLOOR - DROP + 0.05 : 1.15)); // the mesh screen's posts reach the band
      }
      if (k) for (let s = s0 + 5; s < s1 - 3; s += 8.83) bar(C.lamp, axis, s, s + 1.3, inn(2.4), inn(2.6), y(s, k) + 2.45, y(s, k) + 2.55); // tube lights
    }
    for (const s of cols) {
      const a = Math.max(s0 + 0.02, s - 0.55), b = Math.min(s1 - 0.02, s + 0.55);
      bar(C.cream, axis, a, b, inn(0.08), inn(0.65), FOOT, y(a, 0) - 0.4, FOOT, y(b, 0) - 0.4);
      if (a > s0 + 1 && b < s1 - 1) bar(C.col, axis, s - 0.3, s + 0.3, inn(5.6), inn(6.2), FOOT, y(s, 0) - 0.4);
    }
    const b = [back[0], ...roof.map(r => r[0]).filter(s => s > back[0] && s < back[1]), back[1]]; // the dark end of the decks
    for (let i = 1; i < b.length; i++) Q(C.dark, P(b[i - 1], FOOT, DEPTH), P(b[i], FOOT, DEPTH), P(b[i], y(b[i], 0) - 0.2, DEPTH), P(b[i - 1], y(b[i - 1], 0) - 0.2, DEPTH), turn);
  };
  const bays = [W, -135.2, -117.54, -99.88, -82.22, -64.56, -46.9, E];
  face({ axis: 'u', t: S, o: 1, s0: W, s1: E, roof: SOUTH, ground: [[W, 1.85], [-135.2, 1.7], [-90, 1.6], [-46.9, 1.35], [E, 1.1]], cols: bays, clear: STAIRS, gate: GATE, back: [W + DEPTH, E] });
  face({ axis: 'u', t: N, o: -1, s0: W, s1: E, roof: NORTH, ground: [[W, 0.3], [-141, 0.85], [-90, 0.7], [E, 1.1]], cols: bays, clear: STAIRS, back: [W + DEPTH, E] });
  const west = [[N, 0.75], [194, 1.4], [MID, 1.8], [S, 2]];
  face({ axis: 'v', t: W, o: -1, s0: N, s1: MID, roof: [[N, 12.24], [MID, 12.24]], ground: west, cols: [N, 190, 207.4], back: [N + DEPTH, MID] });
  face({ axis: 'v', t: W, o: -1, s0: MID, s1: S, roof: [[MID, 15.27], [S, 15.27]], ground: west, cols: [224.7, 242, S], back: [MID, S - DEPTH] });

  // East wall: solid, with the bands carried round and a rail on top.
  bar(C.panel, 'v', N + 0.02, S - 0.02, E - 0.35, E - 0.06, FOOT, 13.67 + LIP - 0.02);
  for (let k = 0; k < 4; k++) bar(C.cream, 'v', N, S, E - 0.4, E, 13.67 - FLOOR * k - DROP, 13.67 - FLOOR * k + LIP);
  for (const h of [0.6, 1.12]) bar(C.rail, 'v', N, S, E - 0.17, E - 0.1, 13.67 + h, 13.74 + h, 13.67 + h, 13.74 + h, false);
  for (let v = N + 2.4; v < S - 1; v += 2.3) post(C.rail, E - 0.135, v, 0.035, 13.8, 14.82);

  // Roof decks, the step between the halves, and what stands on them.
  const strip = (t, v0, v1) => { for (let i = 1; i < t.length; i++) { const [a, p] = t[i - 1], [b, q] = t[i]; quad(C.deck, [a, p, v1], [b, q, v1], [b, q, v0], [a, p, v0]); } };
  strip(NORTH, N, MID); strip(SOUTH, MID, S);
  const steps = [...new Set([...NORTH, ...SOUTH].map(p => p[0]))].filter(u => u < -45).concat(-45).sort((a, b) => a - b);
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i], ya = at(SOUTH, a), yb = at(SOUTH, b);
    quad(C.dark, [a, ya - 0.1, MID + 0.02], [b, yb - 0.1, MID + 0.02], [b, at(NORTH, b) - 0.1, MID + 0.02], [a, at(NORTH, a) - 0.1, MID + 0.02]);
    bar(C.cream, 'u', a, b, MID - 0.3, MID, ya - DROP, ya + 0.3, yb - DROP, yb + 0.3);
    for (const h of [0.7, 1.12]) bar(C.rail, 'u', a, b, MID - 0.19, MID - 0.12, ya + h, ya + h + 0.07, yb + h, yb + h + 0.07);
  }
  for (let u = W + 0.6; u < -45; u += 2.3) post(C.rail, u, MID - 0.155, 0.035, at(SOUTH, u) + 0.25, at(SOUTH, u) + 1.15);
  for (const [t, u, v] of [[SOUTH, -47, 220], [NORTH, -120, 213]]) { // two roof hatches
    const y = at(t, u); box(C.cream, u - 1.2, u + 1.2, v - 0.8, v + 0.8, y - 0.1, y + 0.9); box(C.dark, u - 0.9, u + 0.9, v - 0.5, v + 0.5, y + 0.8, y + 0.93);
  }
  for (const u of [-134.5, -106, -76, -46]) for (const [t, v] of [[NORTH, 192], [SOUTH, 240]]) {
    const y = at(t, u); box(C.cream, u - 0.3, u + 0.3, v - 0.3, v + 0.3, y - 0.1, y + 0.8);
    post(C.pole, u, v, 0.08, y + 0.7, 22.9); box(C.pole, u - 1.1, u + 1.1, v - 0.18, v + 0.18, 22.85, 23.05);
  }
  const line = (t, u0, v0, u1, v1) => { // painted stall line, 12 cm wide
    const l = Math.hypot(u1 - u0, v1 - v0), a = -(v1 - v0) / l * 0.06, b = (u1 - u0) / l * 0.06, p = (u, v) => [u, at(t, u) + 0.035, v];
    const q = [p(u0 + a, v0 + b), p(u1 + a, v1 + b), p(u1 - a, v1 - b), p(u0 - a, v0 - b)]; quad(C.line, ...q);
  };
  for (const [t, one, mid] of [[NORTH, [[N + 0.4, 177.4], [211, MID - 0.4]], [187.5, 201.2]], [SOUTH, [[MID + 0.4, 221], [254.6, S - 0.4]], [230.7, 244.7]]]) {
    for (let u = -141; u <= -42; u += 2.75) {
      for (const [a, b] of one) line(t, u, a, u + 1.2, b);
      for (const m of mid) { line(t, u, m - 4.6, u + 1.2, m); line(t, u + 1.2, m, u + 2.4, m + 4.6); }
    }
    for (const m of mid) for (const [a, b] of [[-139.8, -135.8], [-135.8, -90], [-90, -49.5], [-49.5, -41]]) line(t, a, m, b, m);
  }
  for (let v = N + 7; v < S - 5; v += 2.75) if (Math.abs(v - MID) > 1.5) { const t = v < MID ? NORTH : SOUTH; line(t, W + 0.4, v, W + 5, v); line(t, E - 5, v, E - 0.4, v); }

  // Stair towers: white steel flights between the levels, a cover and a curved brick foot on the street side.
  for (const [u0, u1] of STAIRS) for (const o of [1, -1]) {
    const um = (u0 + u1) / 2, face0 = o > 0 ? S : N, V = d => face0 + o * d, out = o > 0 ? 4.4 : 3.8, half = out / 2;
    const y = k => at(o > 0 ? SOUTH : NORTH, um) - FLOOR * k, foot = Math.max(y(4), o > 0 ? 1.4 : 1.1);
    box(C.cream, u0 - 0.05, u1 + 0.05, ...[V(0.02), V(out - 0.1)].sort((a, b) => a - b), FOOT, foot);
    const slab = (a, b, d0, d1, h) => bar(C.steel, 'u', a, b, V(d0), V(d1), h - 0.2, h);
    const rail = (a, b, d, h0, h1) => { for (const h of [0.55, 1.05]) bar(C.steel, 'u', a, b, V(d), V(d - 0.07), h0 + h, h0 + h + 0.07, h1 + h, h1 + h + 0.07); bar(C.steel, 'u', a, b, V(d), V(d - 0.07), h0 - 0.3, h0 + 0.08, h1 - 0.3, h1 + 0.08); };
    const end = (u, h) => { for (const q of [0.55, 1.05]) bar(C.steel, 'v', ...[V(0.05), V(out - 0.05)].sort((a, b) => a - b), u - 0.035, u + 0.035, h + q, h + q + 0.07); };
    const a = u0 + 1.3, b = u1 - 1.3;
    for (let k = 0; k < 4; k++) {
      const top = y(k), low = k === 3 ? foot : y(k + 1), half1 = (top + low) / 2, n = 6;
      slab(u0 + 0.05, a, 0.02, out - 0.05, top); slab(b, u1 - 0.05, 0.02, out - 0.05, half1); end(u0 + 0.1, top); end(u1 - 0.1, half1);
      rail(u0 + 0.1, a, out - 0.05, top, top); rail(b, u1 - 0.1, out - 0.05, half1, half1);
      rail(a, b, out - 0.05, low, half1); rail(b, a, half, half1, top);
      for (let i = 0; i < n; i++) {
        const s0 = a + (b - a) * i / n, s1 = a + (b - a) * (i + 1) / n, r = (half1 - low) / n;
        slab(s0, s1, half + 0.05, out - 0.12, low + r * (i + 1)); slab(s0, s1, 0.05, half - 0.08, half1 + r * (n - i));
      }
    }
    const crown = y(0) + (o > 0 ? 2.6 : 1.1);
    for (const u of [u0 + 0.12, u1 - 0.12]) for (const d of [0.12, out - 0.12]) post(C.steel, u, V(d), 0.1, FOOT, crown);
    if (o < 0) continue;
    box(C.steel, u0 - 0.1, u1 + 0.1, S + 0.02, S + out + 0.1, crown, crown + 0.18);
    const h = foot + 1.1, ring = (r, i) => { const w = Math.PI * i / 12; return [um - Math.cos(w) * (3.35 - r), S + 2.3 + Math.sin(w) * (2.3 - r)]; };
    const wall = [[um - 3.35, S], ...Array.from({ length: 13 }, (_, i) => ring(0, i)), [um + 3.35, S]], inner = [[um - 3.05, S], ...Array.from({ length: 13 }, (_, i) => ring(0.3, i)), [um + 3.05, S]];
    for (let i = 1; i < wall.length; i++) {
      const [p, q, r, s] = [wall[i - 1], wall[i], inner[i], inner[i - 1]], g = (c, k) => [c[0], k, c[1]];
      quad(C.brick, g(p, FOOT), g(q, FOOT), g(q, h), g(p, h)); quad(C.brick, g(p, h), g(q, h), g(r, h), g(s, h)); quad(C.brick, g(r, FOOT), g(s, FOOT), g(s, h), g(r, h));
    }
  }

  // Way in from San Salvador St: a short apron from the deck down to the driveway.
  bar(C.floor, 'v', S - 0.02, S + 2.2, GATE[0], GATE[1], FOOT, at(SOUTH, -57) - 12 - 0.02, FOOT, 1.45);
  // Lettering on the lowest band, centred on the middle bay.
  const slope = (13.67 - 15.27) / 92;
  for (const [text, dy] of [['SAN JOSE STATE UNIVERSITY', -0.08], ['SOUTH GARAGE', -0.5]]) addBlockText(text, { sCenter: -91, yCenter: at(SOUTH, -91) - 9 + dy, letterH: 0.32,
    emitRect: (a, b, y0, y1) => { const d = slope * ((a + b) / 2 + 91); quad(C.text, [a, y0 + d, S + 0.03], [b, y0 + d, S + 0.03], [b, y1 + d, S + 0.03], [a, y1 + d, S + 0.03]); } });

  const mesh = new THREE.Mesh(mergeGeometries(Object.entries(parts).map(([hex, p]) => {
    for (let i = 0; i < p.length; i += 3) { const u = p[i], v = p[i + 2]; p[i] = 0.8585 * u + 0.5128 * v; p[i + 2] = -0.5128 * u + 0.8585 * v; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    return paint(g, hex);
  })), material);
  return mesh;
}

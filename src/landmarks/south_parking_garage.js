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
// Inside: the walkable decks are the measured roof slopes, 3.0 m apart: up the south half, across at the west end, up the north
//   half, across at the east end, four times round to the roof. The ways in are the gate on San Salvador Street, a short drive at
//   the north-east corner (a lane on the map; the LiDAR ground rises there to the level of the deck), and the two stairs on the
//   campus side. The lanes and rows follow the painted roof and the lanes on the map; inferred: columns, beams and lights, that
//   the lower decks are painted like the roof, the closed room at the low west end, and which stalls are taken.
// Frame: u = 0.8585x - 0.5128z (east-north-east), v = 0.5128x + 0.8585z (south-south-east).
import { addBlockText } from './garage_kit.js';
import { garageInside } from './garage_inside.js';

const W = -156.65, E = -24.95, N = 172.35, S = 259.85, MID = 216; // outline and the split between the two roof halves
const FOOT = -0.8, FLOOR = 3;                                    // wall foot, level pitch
const DROP = 0.75, LIP = 0.17;                                   // the band hangs below its deck and stands above it
const C = { cream: '#e0d0b1', panel: '#d6c6a8', rail: '#b48e80', deck: '#85827e', line: '#d9d8d2', floor: '#a09888', column: '#8f8470',
  ceiling: '#aba18f', dark: '#211e1c', lamp: '#efe9d2', steel: '#dfe2e2', brick: '#9c5645', text: '#5b8a90', pole: '#a9aaa6' };
const NORTH = [[W, 12.24], [-145, 12.24], [-135.8, 12.17], [-41, 13.67], [E, 13.67]];
const SOUTH = [[W, 15.27], [-141.5, 15.27], [-49.5, 13.67], [E, 13.67]];
const at = (t, s) => { // straight-line table lookup
  let i = 1; while (i < t.length - 1 && s > t[i][0]) i++;
  const [a, p] = t[i - 1], [b, q] = t[i]; return p + (q - p) * (s - a) / (b - a);
};
const uv = (x, z) => [0.8585 * x - 0.5128 * z, 0.5128 * x + 0.8585 * z], xz = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];

// The lowest deck of the north half lies up to 1.4 m under the ground around it.
export const place = { name: 'South Parking Garage', pits: [{ ring: [xz(-151.95, 177.2), xz(-62, 177.2), xz(-62, MID + 0.5), xz(-151.95, MID + 0.5)], y: -1 }] };

export default function southParkingGarage(ctx) {
  const { THREE, paint, mergeGeometries, material } = ctx, g = garageInside(ctx, { uv, xz, seed: 25774762, colors: C });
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
  const post = (hex, u, v, r, y0, y1, flat) => { // no top or bottom; flat: only the two sides that look along v ('u') or along u ('v')
    const c = [[u - r, v + r], [u + r, v + r], [u + r, v - r], [u - r, v - r]];
    c.forEach((a, i) => { if (flat && i % 2 === (flat === 'u' ? 1 : 0)) return; const b = c[(i + 1) % 4]; quad(hex, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); });
  };

  // One open face: along `axis` from s0 to s1 at t, o = outward sign, roof levels and ground as tables.
  // doors: openings to a stair, [from, to, lowest level they reach]; gate: the way in for cars on the lowest level.
  const STAIRS = [[-141.3, -135.2], [-46.9, -40.4]], DOORS = [[-141.05, -139.7], [-46.35, -44.9]], GATE = [-60.8, -54.2], LANE = [173.2, 176.9];
  const face = ({ axis, t, o, s0, s1, roof, ground, cols, levels = 5, doors = [], gate }) => {
    const inn = d => t - o * d, y = (s, k) => at(roof, s) - FLOOR * k, door = (s, k) => doors.some(r => s > r[0] && s < r[1] && k <= r[2]);
    const cuts = [...new Set([s0, s1, ...roof.map(r => r[0]), ...doors.flatMap(r => r.slice(0, 2)), ...(gate ?? [])])].filter(s => s >= s0 && s <= s1).sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i], m = (a + b) / 2, open = gate && m > gate[0] && m < gate[1];
      for (let k = 0; k < levels; k++) {
        const ya = y(a, k), yb = y(b, k), low = k === levels - 1, way = door(m, k), lip = way ? -0.01 : LIP;
        if (low && !open) { const f = (s, h) => (way ? h + lip : Math.max(h + LIP, at(ground, s) + 0.5)); bar(C.cream, axis, a, b, t, inn(0.3), FOOT, f(a, ya), FOOT, f(b, yb)); }
        if (low && open) bar(C.floor, axis, a, b, t, inn(0.3), FOOT, ya - 0.01, FOOT, yb - 0.01);
        if (!low) bar(C.cream, axis, a, b, t, inn(0.3), ya - DROP, ya + lip, yb - DROP, yb + lip);
        if (way || open && low) continue;
        for (const h of [0.6, 1.12]) bar(C.rail, axis, a, b, inn(0.1), inn(0.17), ya + h, ya + h + 0.07, yb + h, yb + h + 0.07, false);
      }
    }
    for (let k = 0; k < levels; k++) {
      const n = Math.round((s1 - s0) / 2.3);
      for (let i = 0; i <= n; i++) {
        const s = Math.min(s1 - 0.14, Math.max(s0 + 0.14, s0 + (s1 - s0) * i / n)), low = k === levels - 1;
        if (door(s, k) || low && gate && s > gate[0] && s < gate[1]) continue;
        const [u, v] = axis === 'u' ? [s, inn(0.135)] : [inn(0.135), s];
        post(C.rail, u, v, 0.035, y(s, k) + LIP - 0.05, y(s, k) + (low ? FLOOR - DROP + 0.05 : 1.15), axis); // the mesh screen's posts reach the band
      }
    }
    for (const s of cols) {
      const a = Math.max(s0 + 0.02, s - 0.55), b = Math.min(s1 - 0.02, s + 0.55), d = [inn(0.08), inn(0.65)].sort((p, q) => p - q);
      bar(C.cream, axis, a, b, ...d, FOOT, y(a, 0) - 0.4, FOOT, y(b, 0) - 0.4);
      if (axis === 'u') g.wall(a, b, ...d, FOOT, y(s, 0) - 0.4); else g.wall(...d, a, b, FOOT, y(s, 0) - 0.4);
    }
  };
  const bays = [W, -135.2, -117.54, -99.88, -82.22, -64.56, -46.9, E];
  face({ axis: 'u', t: S, o: 1, s0: W, s1: E, roof: SOUTH, ground: [[W, 1.85], [-135.2, 1.7], [-90, 1.6], [-46.9, 1.35], [E, 1.1]], cols: bays, doors: DOORS.map(d => [...d, 4]), gate: GATE });
  face({ axis: 'u', t: N, o: -1, s0: W, s1: E, roof: NORTH, ground: [[W, 0.3], [-141, 0.85], [-90, 0.7], [E, 1.1]], cols: bays, doors: DOORS.map((d, i) => [...d, 3 + i]) });
  const west = [[N, 0.75], [194, 1.4], [MID, 1.8], [S, 2]];
  face({ axis: 'v', t: W, o: -1, s0: N, s1: MID, roof: [[N, 12.24], [MID, 12.24]], ground: west, cols: [N, 190, 207.4] });
  face({ axis: 'v', t: W, o: -1, s0: MID, s1: S, roof: [[MID, 15.27], [S, 15.27]], ground: west, cols: [224.7, 242, S] });

  // East wall: solid, with the bands carried round and a rail on top. The drive at its north end leaves under the lowest band.
  bar(C.panel, 'v', LANE[1], S - 0.02, E - 0.35, E - 0.06, FOOT, 13.67 + LIP - 0.02);
  bar(C.panel, 'v', N + 0.02, LANE[1], E - 0.35, E - 0.06, 13.67 - 9.7, 13.67 + LIP - 0.02);
  bar(C.panel, 'v', N + 0.02, LANE[0], E - 0.35, E - 0.06, FOOT, 13.67 - 9.7);
  bar(C.floor, 'u', E - 0.36, E + 6, LANE[0], LANE[1], FOOT, 1.65, FOOT, 0.84);
  for (let k = 0; k < 4; k++) bar(C.cream, 'v', N, S, E - 0.4, E, 13.67 - FLOOR * k - DROP, 13.67 - FLOOR * k + LIP);
  for (const h of [0.6, 1.12]) bar(C.rail, 'v', N, S, E - 0.17, E - 0.1, 13.67 + h, 13.74 + h, 13.67 + h, 13.74 + h, false);
  for (let v = N + 2.4; v < S - 1; v += 2.3) post(C.rail, E - 0.135, v, 0.035, 13.8, 14.82);

  // The step between the roof halves, and what stands on them.
  const steps = [...new Set([...NORTH, ...SOUTH].map(p => p[0]))].filter(u => u < -45).concat(-45).sort((a, b) => a - b);
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i], ya = at(SOUTH, a), yb = at(SOUTH, b);
    bar(C.cream, 'u', a, b, MID - 0.3, MID, ya - DROP, ya + 0.3, yb - DROP, yb + 0.3);
    for (const h of [0.7, 1.12]) bar(C.rail, 'u', a, b, MID - 0.19, MID - 0.12, ya + h, ya + h + 0.07, yb + h, yb + h + 0.07);
  }
  for (let u = W + 0.6; u < -45; u += 2.3) post(C.rail, u, MID - 0.155, 0.035, at(SOUTH, u) + 0.25, at(SOUTH, u) + 1.15);
  for (const [t, u, v] of [[SOUTH, -47, 220], [NORTH, -120, 213]]) { // two roof hatches
    const y = at(t, u); g.wall(u - 1.2, u + 1.2, v - 0.8, v + 0.8, y - 0.1, y + 0.9); box(C.cream, u - 1.2, u + 1.2, v - 0.8, v + 0.8, y - 0.1, y + 0.9); box(C.dark, u - 0.9, u + 0.9, v - 0.5, v + 0.5, y + 0.8, y + 0.93);
  }
  for (const u of [-134.5, -106, -76, -46]) for (const [t, v] of [[NORTH, 192], [SOUTH, 240]]) {
    const y = at(t, u); box(C.cream, u - 0.3, u + 0.3, v - 0.3, v + 0.3, y - 0.1, y + 0.8); g.wall(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y - 0.1, 22);
    post(C.pole, u, v, 0.08, y + 0.7, 22.9); box(C.pole, u - 1.1, u + 1.1, v - 0.18, v + 0.18, 22.85, 23.05);
  }

  // ---- inside. Deck k is k levels under the roof; 4 lies on the ground.
  const TOP = 20.5, A = -141.5, B = -45, inner = bays.slice(1, -1), between = [-126.4, -108.7, -91, -73.4, -55.7]; // TOP: of the felt outer walls; A to B: the split between the halves
  for (const { t, v0, v1, edges, mids, lanes, ends } of [
    { t: NORTH, v0: N, v1: MID, edges: [[N + 0.6, 177.4], [211, MID - 0.6]], mids: [187.5, 201.2], lanes: [180, 194.3, 208.4], ends: [N + 7, 213.7] },
    { t: SOUTH, v0: MID, v1: S, edges: [[MID + 0.4, 221], [254.6, S - 0.6]], mids: [230.7, 244.7], lanes: [223.6, 237.7, 252], ends: [217.85, 254.6] },
  ]) {
    for (let k = 0; k < 5; k++) {
      const y = u => at(t, u) - FLOOR * k, ground = k === 4, open = !k, taken = [0.1, 0.2, 0.28, 0.36, 0.46][k];
      for (let i = 1; i < t.length; i++) g.deck(t[i - 1][0], t[i][0], v0, v1, y(t[i - 1][0]), y(t[i][0]), { deep: ground ? 0 : 0.3, hex: open ? C.deck : C.floor, open });
      for (const [a, b] of edges) for (const [u0, u1] of ground && b > MID + 20 ? [[-141, -63.9], [-52.9, -41.8]] : [[-141, -41.9]]) g.row('u', u0, u1, a, b, y, { lean: 1.2, taken, open });
      for (const m of mids) {
        g.row('u', -141, -41.9, m - 4.6, m + 4.6, y, { lean: 2.4, double: true, taken, open });
        for (const [a, b] of [[-139.8, -135.8], [-135.8, -90], [-90, -49.5], [-49.5, -41]]) g.quad([a, y(a) + 0.03, m - 0.05], [b, y(b) + 0.03, m - 0.05], [b, y(b) + 0.03, m + 0.05], [a, y(a) + 0.03, m + 0.05], [0, 1, 0], C.line);
      }
      if (!ground || v0 === MID) g.row('v', ...ends, W + 0.6, W + 5, y, { taken, open });
      g.row('v', ...ends, E - 5, E - 0.6, y, { taken, open });
      if (ground) continue;
      for (const u of inner) g.beam(u - 0.25, u + 0.25, v0 + 0.3, v1, y(u) - 0.3, y(u) - DROP);
      for (const u of between) for (const v of lanes) g.light('u', u, v, y(u) - 0.42);
      for (const u of [-147, -34]) for (const v of mids) g.light('v', v, u, y(u) - 0.42);
    }
    for (const u of inner) for (const m of mids) g.column(u, m, FOOT, at(t, u) - 0.3);
  }
  // The split: a band with a rail on the higher side, a rail on the lower side, and under the lowest deck a wall.
  g.wall(A, B, MID - 0.3, MID + 0.02, FOOT, TOP);
  g.wall(W, A, MID - 0.3, MID + 0.02, at(SOUTH, W) - DROP, TOP); // only the roofs have a step here
  for (const u of inner) g.column(u, MID - 0.14, FOOT, at(SOUTH, u) - 0.3, 0.25);
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i], y = (u, k) => at(SOUTH, u) - FLOOR * k, c = MID + 0.02;
    quad(C.panel, [a, y(a, 4) - 0.01, c], [b, y(b, 4) - 0.01, c], [b, FOOT, c], [a, FOOT, c]);
    if (a < A) continue;
    for (let k = 1; k < 4; k++) {
      bar(C.cream, 'u', a, b, MID - 0.3, MID, y(a, k) - DROP, y(a, k) + 0.3, y(b, k) - DROP, y(b, k) + 0.3);
      for (const h of [0.7, 1.12]) bar(C.rail, 'u', a, b, MID - 0.19, MID - 0.12, y(a, k) + h, y(a, k) + h + 0.07, y(b, k) + h, y(b, k) + h + 0.07, false);
    }
  }
  for (let k = 0; k < 4; k++) {
    g.rail('u', -125, -68, MID - 0.42, at(NORTH, -125) - FLOOR * k, at(NORTH, -68) - FLOOR * k, { felt: false });
    if (k) for (let u = A + 0.1; u < B; u += 4.6) post(C.rail, u, MID - 0.155, 0.035, at(SOUTH, u) - FLOOR * k + 0.25, at(SOUTH, u) - FLOOR * k + 1.15, 'u');
  }
  // Outer walls, as a player feels them, with the ways in.
  for (const [v0, v1, gaps] of [[S - 0.3, S, [DOORS[0], GATE, DOORS[1]]], [N, N + 0.3, DOORS]]) {
    let u = W;
    for (const [a, b] of [...gaps, [E, E]]) { g.wall(u, a, v0, v1, FOOT, TOP); u = b; }
    for (const [a, b] of DOORS) g.keep(a - 0.5, b + 0.5, v0 - 5.5, v1 + 5.5);
  }
  g.wall(...GATE, S - 0.3, S, at(SOUTH, -57) - 9 - DROP, TOP);
  g.wall(...DOORS[0], N, N + 0.3, FOOT, 2.3); // the stair starts at the walk outside, higher than the lowest deck
  g.wall(W, W + 0.3, N, S, FOOT, TOP);
  g.wall(E - 0.35, E, N, LANE[0], FOOT, TOP); g.wall(E - 0.35, E, LANE[1], S, FOOT, TOP); g.wall(E - 0.35, E, ...LANE, 13.67 - 9 - DROP, TOP);
  g.ramp(...GATE, S - 0.3, S + 2.2, 1.8, 1.45, 'v');
  g.ramp(E - 0.36, E + 6, ...LANE, 1.66, 0.84);
  // Closed room at the low west end, where the ground outside stands against the wall.
  const room = [W + 0.3, -151.9, N + 0.3, MID], tall = [FOOT, at(NORTH, W) - 9.3];
  g.wall(...room, ...tall);
  g.block(...room, tall, tall, C.panel, { skip: 'uvVyY' }); g.block(...room, tall, tall, C.dark, { skip: 'UVyY' });

  // Stair towers: flights between the levels, a cover and a curved brick foot on the street side. White steel there, beige concrete
  // on the campus side.
  for (const [u0, u1] of STAIRS) for (const o of [1, -1]) {
    const frame = o > 0 ? C.steel : C.panel, um = (u0 + u1) / 2, face0 = o > 0 ? S : N, V = d => face0 + o * d, out = o > 0 ? 4.4 : 3.8, half = out / 2;
    const y = k => at(o > 0 ? SOUTH : NORTH, um) - FLOOR * k, foot = Math.max(y(4), o > 0 ? 1.4 : 0.98);
    box(C.cream, u0 - 0.05, u1 + 0.05, ...[V(0.02), V(out - 0.1)].sort((a, b) => a - b), FOOT, foot);
    const slab = (a, b, d0, d1, h) => bar(frame, 'u', a, b, V(d0), V(d1), h - 0.2, h);
    const rail = (a, b, d, h0, h1) => { for (const h of [0.55, 1.05]) bar(frame, 'u', a, b, V(d), V(d - 0.07), h0 + h, h0 + h + 0.07, h1 + h, h1 + h + 0.07); bar(frame, 'u', a, b, V(d), V(d - 0.07), h0 - 0.3, h0 + 0.08, h1 - 0.3, h1 + 0.08); };
    const end = (u, h) => { for (const q of [0.55, 1.05]) bar(frame, 'v', ...[V(0.05), V(out - 0.05)].sort((a, b) => a - b), u - 0.035, u + 0.035, h + q, h + q + 0.07); };
    const a = u0 + 1.3, b = u1 - 1.3, crown = y(0) + (o > 0 ? 2.6 : 1.1), R = (d0, d1) => [V(d0), V(d1)].sort((p, q) => p - q), door = o > 0 ? FOOT : y(3) - 0.14; // on the campus side one walks in under the first landing
    g.deck(u0 - 0.05, u1 + 0.05, ...R(-0.1, out - 0.1), foot, foot, { deep: 0, draw: false });
    g.wall(u0, a, ...R(out - 0.1, out + 0.05), door, TOP); g.wall(a, u1, ...R(out - 0.1, out + 0.05), FOOT, TOP);
    g.wall(u0 - 0.05, u0 + 0.1, ...R(0, out), door, TOP); g.wall(u1 - 0.1, u1 + 0.05, ...R(0, out), FOOT, TOP);
    g.wall(a, b, ...R(half - 0.03, half + 0.03), FOOT, TOP); g.wall(a - 0.05, a + 0.05, ...R(half, out), y(0) - 0.2, TOP);
    for (const h of [0.55, 1.05]) bar(frame, 'v', ...R(half, out - 0.05), a - 0.035, a + 0.035, y(0) + h, y(0) + h + 0.07); // end of the roof landing
    if (o < 0 && foot > 1.4) { box(C.cream, u0 - 0.05, a + 0.2, ...R(out - 0.1, out + 0.5), FOOT, 1.35); g.deck(u0 - 0.05, a + 0.2, ...R(out - 0.1, out + 0.5), 1.35, 1.35, { deep: 0, draw: false }); }
    for (let k = 0; k < 4; k++) {
      const top = y(k), low = k === 3 ? foot : y(k + 1), half1 = (top + low) / 2, n = 6;
      slab(u0 + 0.05, a, 0.02, out - 0.05, top); slab(b, u1 - 0.05, 0.02, out - 0.05, half1); end(u0 + 0.1, top); end(u1 - 0.1, half1);
      rail(u0 + 0.1, a, out - 0.05, top, top); rail(b, u1 - 0.1, out - 0.05, half1, half1);
      rail(a, b, out - 0.05, low, half1); rail(b, a, half, half1, top);
      const deep = { deep: 0.14, draw: false }, flight = { rise: (half1 - low) / n, deep: 0.14 };
      g.deck(u0 + 0.05, a, ...R(-0.1, out - 0.05), top, top, deep); g.deck(b, u1 - 0.05, ...R(-0.1, out - 0.05), half1, half1, deep);
      g.ramp(a, b, ...R(half, out - 0.1), low, half1, 'u', flight); g.ramp(a, b, ...R(-0.1, half), top, half1, 'u', flight);
      for (let i = 0; i < n; i++) {
        const s0 = a + (b - a) * i / n, s1 = a + (b - a) * (i + 1) / n, r = (half1 - low) / n;
        slab(s0, s1, half + 0.05, out - 0.12, low + r * (i + 1)); slab(s0, s1, 0.05, half - 0.08, half1 + r * (n - i));
      }
    }
    for (const u of [u0 + 0.12, u1 - 0.12]) for (const d of [0.12, out - 0.12]) { post(frame, u, V(d), 0.1, FOOT, crown); g.wall(u - 0.1, u + 0.1, ...R(d - 0.1, d + 0.1), FOOT, crown); }
    if (o < 0) continue;
    box(frame, u0 - 0.1, u1 + 0.1, S + 0.02, S + out + 0.1, crown, crown + 0.18);
    const h = foot + 1.1, ring = (r, i) => { const w = Math.PI * i / 12; return [um - Math.cos(w) * (3.35 - r), S + 2.3 + Math.sin(w) * (2.3 - r)]; };
    const wall = [[um - 3.35, S], ...Array.from({ length: 13 }, (_, i) => ring(0, i)), [um + 3.35, S]], inner = [[um - 3.05, S], ...Array.from({ length: 13 }, (_, i) => ring(0.3, i)), [um + 3.05, S]];
    for (let i = 1; i < wall.length; i++) {
      const [p, q, r, s] = [wall[i - 1], wall[i], inner[i], inner[i - 1]], c = (e, k) => [e[0], k, e[1]];
      quad(C.brick, c(p, FOOT), c(q, FOOT), c(q, h), c(p, h)); quad(C.brick, c(p, h), c(q, h), c(r, h), c(s, h)); quad(C.brick, c(r, FOOT), c(s, FOOT), c(s, h), c(r, h));
      g.prism([p, q, r, s], FOOT, h);
    }
  }

  // Way in from San Salvador St: a short apron from the deck down to the driveway.
  bar(C.floor, 'v', S - 0.02, S + 2.2, GATE[0], GATE[1], FOOT, at(SOUTH, -57) - 12 - 0.02, FOOT, 1.45);
  // Lettering on the lowest band, centred on the middle bay.
  const slope = (13.67 - 15.27) / 92;
  for (const [text, dy] of [['SAN JOSE STATE UNIVERSITY', -0.08], ['SOUTH GARAGE', -0.5]]) addBlockText(text, { sCenter: -91, yCenter: at(SOUTH, -91) - 9 + dy, letterH: 0.32,
    emitRect: (a, b, y0, y1) => { const d = slope * ((a + b) / 2 + 91); quad(C.text, [a, y0 + d, S + 0.03], [b, y0 + d, S + 0.03], [b, y1 + d, S + 0.03], [a, y1 + d, S + 0.03]); } });

  const { geometries, cars } = g.finish();
  const shell = Object.entries(parts).map(([hex, p]) => {
    for (let i = 0; i < p.length; i += 3) [p[i], p[i + 2]] = xz(p[i], p[i + 2]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals();
    return paint(geo, hex);
  });
  const group = new THREE.Group();
  group.add(new THREE.Mesh(mergeGeometries([...shell, ...geometries]), material), cars);
  g.install(group);
  return group;
}

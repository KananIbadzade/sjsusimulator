// landmarks/event_center_inside.js: the Event Center from the inside. The glass doors under the round medallion lead into a lobby, and
// two passages from there to the arena floor. The white doors on the upper level lead into the foyer behind the stands.
//
// Seen, on visitors' photos: blue seats on both long sides and at the west end, up to one level with openings behind them; concrete walls and
// parapets at the west corners, with a way out to the floor on each side of the west stand; a stair in the middle of it; a black curtain with
// a very wide screen over it at the east end, and a blue column with a stepped head on each side; a dark ceiling with steel girders and rows
// of lamps; six blocks of seats on a long side; five white double doors in a row, with three slanted blades over each.
// Measured: the outer walls, the upper level and the roof (event_center.js). The space under the south edge fits the upper level.
// Inferred: the height of the floor (just over the ground of the map), 16 rows, their rise and depth, the size of the lobby and of the passages, and the
// place of girders and lamps. The screen shows no sponsor, seal or mascot.
//
// Everything is in the frame of event_center.js: u along the arena, v across, heights in world metres.
import { garageInside } from './garage_inside.js';

const MID = -2.4;                                   // the long axis of the arena
const ROWS = 16, RISE = 0.4, DEEP = 0.85, PITCH = 0.56; // rows of a stand, and the room for one seat
const SIDE = 14.4, WEST = 1.6;                      // the first row of the long sides, from the axis; and of the west stand (u)
const END = [3, 47], TOP = SIDE + ROWS * DEEP;      // the long stands along u, and where the upper level begins behind them
export const LOBBY = { door: [-1.62, -0.18], hall: [-41.2, -28.4, -16.4, 11.6], ways: [[-16.4, -13], [8.2, 11.6]], high: 3.1 };
export const BAYS = Array.from({ length: 8 }, (_, k) => -14.35 + 3.7 * k), OPEN_BAYS = [3, 4]; // the middle of each door on the upper level
// Openings between the foyer and the stands [v0, v1]
export const PORTALS = [[-22, -18], [-16, -13.2], [-11.8, -7.6], [-6.8, -3.2], [-1.6, 2], [2.8, 7], [8.4, 11.2], [13.2, 17.2]];
// What is empty inside the building, [u0, u1, v0, v1, low, high]: heights over the plaza. up: the upper level.
export const voids = up => [
  [-48.2, -41, -3.4, 1.6, -0.3, 2.95], [...LOBBY.hall, -0.3, LOBBY.high], ...LOBBY.ways.map(([a, b]) => [-28.6, -14, a, b, -0.3, LOBBY.high]),
  [-14.2, 63.2, -23.6, 21.9, -0.3, 18.1], [-10.5, 66.6, -36.1, -23.4, -0.3, 9.7], [-10, 66.6, 21.7, 27, -0.3, 9.7], [-10, 66.6, 21.7, 31.4, 5.4, 9.7],
  ...PORTALS.map(([a, b]) => [-15.3, -14, a, b, up, up + 2.8]),
];

export function buildInside(ctx, { toUV, toWorld, Y, up, floor }) {
  const { THREE, paint, material, mergeGeometries } = ctx;
  const C = { floor: '#8d9092', ceiling: '#4a4744', column: '#cfc4ad', rail: '#2b2e33', lamp: '#fff3d6', line: '#f2efe6' };
  const c = { wall: '#e8dabd', cap: '#ded3bb', step: '#a3a6ab', riser: '#5d6064', dark: '#1d1a1e', steel: '#7a656f', blue: '#2f6fe0', wood: '#ffd394', woodDark: '#f6bd76', black: '#17171b', tile: '#ddd4c4', yellow: '#d9a326' };
  const g = garageInside(ctx, { uv: (x, z) => toUV([x, z]), xz: (u, v) => toWorld(u, v), seed: 25774723, colors: C });
  const F = Y(floor), U = Y(up), roofAt = v => (v < -23.5 ? Y(18.4) + (v + 23.5) * 0.69 : v > 21.8 ? Y(18.4) - (v - 21.8) * 0.8 : Y(17.9)); // under the roof
  const plate = (u0, u1, v0, v1, y, hex, glow = 0) => g.quad([u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1], [0, 1, 0], hex, glow);
  const sits = [], seats = [];

  // ---- lobby and the two passages
  const [h0, h1, k0, k1] = LOBBY.hall, H = Y(LOBBY.high);
  for (const [a, b, d, e] of [[-48.6, h0, -3.4, 1.6], [h0, h1, k0, k1], ...LOBBY.ways.map(w => [h1, -14.2, ...w])]) g.deck(a, b, d, e, F, F, { deep: 0, hex: c.tile });
  g.wall(-48.2, -47.8, -3.4, LOBBY.door[0], F, H); g.wall(-48.2, -47.8, LOBBY.door[1], 1.6, F, H);
  for (const v of [-3.6, 1.6]) g.wall(-48.2, h0, v, v + 0.2, F, H);
  g.wall(h0 - 0.3, h0, k0, -3.4, F, H); g.wall(h0 - 0.3, h0, 1.6, k1, F, H);
  for (const v of [k0 - 0.3, k1]) g.wall(h0, -14, v, v + 0.3, F, H);
  g.wall(h1, -14, LOBBY.ways[0][1], LOBBY.ways[1][0], F, H);
  for (let u = h0 + 1.6; u < h1; u += 3.2) for (let v = k0 + 2; v < k1; v += 4.2) g.light('v', v, u, H - 0.02);
  for (const [a, b] of LOBBY.ways) for (let u = -26; u < -15; u += 4) g.light('u', u, (a + b) / 2, H - 0.02);
  g.wall(-33.6, -32.4, -8, 3.2, F, F + 1.08, c.blue); g.block(-33.7, -32.3, -8.1, 3.3, [F + 1.08, F + 1.14], [F + 1.08, F + 1.14], c.cap); // a counter
  g.block(h1 - 0.06, h1 - 0.02, -8, 3.2, [F + 1.7, F + 2.5], [F + 1.7, F + 2.5], C.lamp, { glow: 0.8 });                                   // the lit board behind it
  for (const v of [-1.62, -0.18]) g.block(-49, -48.1, v - 0.03, v + 0.03, [F, F + 2.7], [F, F + 2.7], '#e9e4d8');                      // the open leaves of the door

  // ---- arena floor with the court
  g.deck(-14.2, 63.2, MID - TOP, MID + TOP, F, F, { deep: 0, hex: '#efe8da' });
  const cu = 27, L = 14.325, W = 7.62, y1 = F + 0.03, y2 = F + 0.045;
  plate(cu - L - 2.6, cu + L + 2.6, MID - W - 2.2, MID + W + 2.2, F + 0.015, c.blue); plate(cu - L - 1, cu + L + 1, MID - W - 1, MID + W + 1, y1, c.wood);
  for (let i = -7; i <= 7; i += 2) plate(cu - L - 1, cu + L + 1, MID + i * 1.1 - 0.55, MID + i * 1.1 + 0.55, y1 + 0.006, c.woodDark);
  const bar = (u0, v0, u1, v1) => { const d = Math.hypot(u1 - u0, v1 - v0), a = (u1 - u0) / d * 0.03, b = (v1 - v0) / d * 0.03; g.quad([cu + u0 - b, y2, MID + v0 + a], [cu + u1 - b, y2, MID + v1 + a], [cu + u1 + b, y2, MID + v1 - a], [cu + u0 + b, y2, MID + v0 - a], [0, 1, 0], C.line); };
  const arc = (u, v, r, a0, a1, n = 18) => { for (let i = 0; i < n; i++) { const p = k => a0 + (a1 - a0) * k / n; bar(u + Math.cos(p(i)) * r, v + Math.sin(p(i)) * r, u + Math.cos(p(i + 1)) * r, v + Math.sin(p(i + 1)) * r); } };
  bar(-L, -W, L, -W); bar(L, -W, L, W); bar(L, W, -L, W); bar(-L, W, -L, -W); bar(0, -W, 0, W); arc(0, 0, 1.83, 0, Math.PI * 2);
  for (const s of [-1, 1]) {
    const hoop = s * (L - 1.575), key = s * (L - 5.8), cut = Math.asin(6.7 / 7.24);
    bar(s * L, -2.44, key, -2.44); bar(s * L, 2.44, key, 2.44); bar(key, -2.44, key, 2.44); arc(key, 0, 1.83, 0, Math.PI * 2);
    bar(s * L, -6.7, hoop - s * 7.24 * Math.cos(cut), -6.7); bar(s * L, 6.7, hoop - s * 7.24 * Math.cos(cut), 6.7);
    arc(hoop, 0, 7.24, s > 0 ? Math.PI - cut : -cut, s > 0 ? Math.PI + cut : cut);
  }

  // ---- stands. A stand climbs in rows away from the floor: at(d, s) turns the way up and along into (u, v).
  function stand(at, s0, s1, blocks, yaw) {
    const span = (a, b, d0, d1) => { const p = at(d0, a), q = at(d1, b); return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])]; };
    for (let i = 0; i < ROWS; i++) {
      const y = F + RISE * (i + 1), d = i * DEEP, [a, b, e, f] = span(s0, s1, d, d + DEEP);
      g.ramp(a, b, e, f, y, y);
      g.block(a, b, e, f, [F, y], [F, y], i % 2 ? c.step : '#adb0b4', { skip: 'y' });
      const p = blocks.concat([[s1, s1]]), aisle = p.map((q, k) => [k ? p[k - 1][1] : s0, q[0]]).filter(q => q[1] - q[0] > 0.3);
      for (const [m, n] of aisle) g.block(...span(m, n, d - DEEP * 0.42, d), [y - RISE, y - RISE / 2], [y - RISE, y - RISE / 2], c.riser, { skip: 'y' }); // half steps in the aisles
      for (const [m, n] of blocks) {
        g.wall(...span(m, n, d + DEEP - 0.03, d + DEEP), y, y + 0.8); // the backs of the seats: from row to row one goes by the aisle
        const count = Math.floor((n - m) / PITCH), from = (m + n) / 2 - (count - 1) / 2 * PITCH;
        for (let k = 0; k < count; k++) {
          const [u, v] = at(d + 0.6, from + k * PITCH), [x, z] = toWorld(u, v);
          seats.push([x, y, z]); seats.at(-1).yaw = yaw;
          sits.push({ x, y: y + 0.45, z, floor: y, yaw });
        }
      }
    }
  }
  const split = (s0, s1, n, gap) => { const w = (s1 - s0 - (n - 1) * gap) / n; return Array.from({ length: n }, (_, i) => [s0 + i * (w + gap), s0 + i * (w + gap) + w]); };
  const [ax, az] = toWorld(0, 0), toward = (du, dv) => { const [px, pz] = toWorld(du, dv); return Math.atan2(-(px - ax), -(pz - az)); }; // a direction as a yaw
  stand((d, s) => [s, MID - SIDE - d], ...END, split(...END, 6, 1.25), toward(0, 1));
  stand((d, s) => [s, MID + SIDE + d], ...END, split(...END, 6, 1.25), toward(0, -1));
  const w0 = -12.6, w1 = 7.8;
  stand((d, s) => [WEST - d, s], w0, w1, [[w0 + 0.95, MID - 0.9], [MID + 0.9, w1 - 0.95]], toward(1, 0));
  const back = WEST - ROWS * DEEP; // the upper level behind the west stand
  g.rail('u', back, WEST, MID, U, F + RISE, { felt: false, gap: 2.2 });
  for (const v of [w0, w1]) g.rail('u', back, WEST, v, U, F + RISE, { gap: 2.4 });
  for (const s of [-1, 1]) { // the ends of the long stands
    const far = MID + s * TOP, near = MID + s * SIDE;
    for (const u of END) g.rail('v', Math.min(far, near), Math.max(far, near), u, s < 0 ? U : F + RISE, s < 0 ? F + RISE : U, { gap: 2.4 });
  }

  // ---- upper level: the foyer, the bridges over the two passages, the corners and the ways behind the stands
  const level = (a, b, d, e, sides = '') => g.deck(a, b, d, e, U, U, { deep: 0.35, hex: c.tile, sides });
  level(-26.7, -14.2, -16.8, 13.8);
  for (const s of [-1, 1]) g.slope([[-26.7, U, s < 0 ? -16.8 : 13.8], [-14.9, U, s < 0 ? -28.5 : 24.5], [-14.2, U, s < 0 ? -28.5 : 24.5], [-14.2, U, s < 0 ? -16.8 : 13.8]], { deep: 0.35, hex: c.tile, under: false });
  level(-14.2, back, -16.8, 12, 'U');
  level(-14.2, -10.5, -23.4, -16.8); level(-10.5, END[0], -36.1, -16.8); level(END[0], 49, -36.1, MID - TOP);
  level(-14.2, -10, 12, 21.7); level(-10, END[0], 12, 31.3); level(END[0], 49, MID + TOP, 31.3);
  const parapet = (a, b, d, e, y = F) => { g.wall(a, b, d, e, y, U + 1, c.wall, y === F ? 'y' : ''); g.block(a - 0.05, b + 0.05, d - 0.05, e + 0.05, [U + 1, U + 1.08], [U + 1, U + 1.08], c.cap); };
  parapet(back, END[0], -16.95, -16.7); parapet(back, END[0], 11.9, 12.15);
  for (const [a, b] of [[-16.7, w0], [w1, 11.9]]) parapet(back - 0.12, back + 0.12, a, b, U - 0.36); // over the passages
  for (const v of [MID - TOP, MID + TOP]) parapet(END[1], 49, v - 0.12, v + 0.12);

  // ---- walls. The shell of event_center.js shows its inner faces; here is what it lacks, and what a player feels.
  const felt = (...a) => g.wall(...a);
  for (let k = 0; k <= BAYS.length; k++) { // the west front between the doors, and the doors that stay closed
    const a = k ? BAYS[k - 1] + 1.3 : -16.9, b = k < BAYS.length ? BAYS[k] - 1.3 : 13.9;
    felt(-26.95, -26.6, a, b, U, U + 4.4);
    if (k < BAYS.length && !OPEN_BAYS.includes(k)) felt(-26.95, -26.6, b, b + 2.6, U, U + 4.4);
  }
  for (const s of [-1, 1]) { const a = s < 0 ? -16.8 : 13.8, b = s < 0 ? -28.5 : 24.5; g.prism([[-26.9, a], [-26.5, a], [-14.7, b], [-15.1, b]], U, U + 4.4); felt(-15.1, -14.2, s < 0 ? -28.9 : 24.5, s < 0 ? -28.5 : 24.9, U, U + 4.4); }
  const ends = [-29, ...PORTALS.flat(), 25]; // the wall between the foyer and the arena, with its openings
  for (let i = 0; i < ends.length; i += 2) felt(-14.75, -14.2, ends[i], ends[i + 1], U, U + 4.4);
  felt(-14.75, -14.2, LOBBY.ways[0][1], LOBBY.ways[1][0], F, U - 0.4); felt(-14.75, -14.2, -23.6, k0, F, U - 0.4); felt(-14.75, -14.2, k1, 21.9, F, U - 0.4);
  for (const [a, b, d, e] of [[-14.2, -10.5, -23.9, -23.5], [-14.2, -10, 21.7, 22.1]]) g.wall(a, b, d, e, F, d < 0 ? Y(17) : Y(17), c.wall);
  for (const [a, b, d, e] of [[-11, -10.5, -36.6, -23.5], [-10.5, -10, 21.8, 31.8], [-11, 67, -36.6, -36.1], [-10.5, 67, 31.3, 31.8]]) felt(a, b, d, e, F, U + 4.4);
  felt(58.4, 63.8, -36, 31, F, Y(17));
  for (const s of [-1, 1]) { // the east corners: a wall up to the roof at the end of the upper way, and on to the stage
    const v0 = s < 0 ? -36.1 : 21.8, v1 = s < 0 ? -23.5 : 31.4, a = s < 0 ? -23.9 : 21.4;
    felt(49, 49.4, v0, v1, F, U + 4.4); g.wall(49, 63.2, a, a + 0.4, F, Y(17.9), c.wall);
    g.quad([49, F, v0], [49, F, v1], [49, roofAt(v1) - 0.02, v1], [49, roofAt(v0) - 0.02, v0], [-1, 0, 0], c.wall);
    const v = MID + s * 18.2; // the blue column with its stepped head
    g.wall(56.2, 57.2, v - 0.5, v + 0.5, F, Y(12.4), c.blue);
    for (let i = 0; i < 4; i++) g.block(56.2 - i * 0.22, 57.2 + i * 0.22, v - 0.5 - i * 0.45, v + 0.5 + i * 0.45, [F + 3 + i * 0.5, F + 3.5 + i * 0.5], [F + 3 + i * 0.5, F + 3.5 + i * 0.5], i % 2 ? c.blue : '#4a86f0');
    const d = MID + s * 21.35; medal(-14.18, Y(11.6), d - s * 6.6); medal(-14.18, Y(11.6), d - s * 13.2);
  }
  function medal(u, y, v) { // the round sign on a pier, seen from the arena
    for (const [r, hex, out] of [[1.05, '#e6dcc6', 0.02], [0.85, '#7c4437', 0.04], [0.62, '#e6dcc6', 0.06], [0.36, '#315444', 0.08]]) for (let i = 0; i < 14; i++) {
      const p = k => [u + out, y + Math.cos(k / 14 * Math.PI * 2) * r, v + Math.sin(k / 14 * Math.PI * 2) * r];
      g.quad([u + out, y, v], p(i), p(i + 1), p(i + 1), [1, 0, 0], hex);
    }
  }

  // ---- the east end: curtain and screen
  g.block(58.2, 58.5, MID - 14.5, MID + 14.5, [F, F + 6.6], [F, F + 6.6], c.black);
  for (let v = MID - 14.3; v < MID + 14.4; v += 0.7) g.block(58.1, 58.2, v, v + 0.32, [F, F + 6.5], [F, F + 6.5], '#212127', { skip: 'yYU' });
  g.block(57.9, 58.4, MID - 12.6, MID + 12.6, [F + 7, F + 11.6], [F + 7, F + 11.6], c.black);
  const pane = (a, b, y0, y1, hex, glow = 1, out = 57.88) => g.quad([out, F + y0, MID + a], [out, F + y0, MID + b], [out, F + y1, MID + b], [out, F + y1, MID + a], [-1, 0, 0], hex, glow);
  pane(-12.4, 12.4, 7.2, 11.4, '#12409a'); pane(-4.6, 4.6, 7.5, 11.1, '#0c2c6e', 1, 57.86);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) pane(...[s * 5.6, s * (9.6 + (i * 7 % 3))].sort((a, b) => a - b), 7.8 + i * 0.52, 8.06 + i * 0.52, i % 3 ? '#8fb0e6' : '#e5b93a', 1, 57.86); }
  g.block(57.95, 58.5, -23.4, MID - 14.5, [F, F + 3.4], [F, F + 3.4], c.black); g.block(57.95, 58.5, MID + 14.5, 21.4, [F, F + 3.4], [F, F + 3.4], c.black);

  g.block(58.5, 58.6, MID - 14.5, MID + 14.5, [F + 6.6, Y(17.8)], [F + 6.6, Y(17.8)], '#2b2a30'); // dark behind the screen, with plain banners over it
  for (let i = -4; i <= 4; i++) g.block(58.3, 58.36, MID + i * 1.9 - 0.55, MID + i * 1.9 + 0.55, [F + 12.2, F + 14], [F + 12.2, F + 14], i % 2 ? '#e8e2d2' : c.blue);

  // ---- ceiling, girders, lamps
  const top = Y(17.9);
  g.quad([-14.2, top, -23.5], [63.2, top, -23.5], [63.2, top, 21.8], [-14.2, top, 21.8], [0, -1, 0], c.dark);
  g.quad([-10.5, roofAt(-36.1), -36.1], [66.6, roofAt(-36.1), -36.1], [66.6, roofAt(-23.51), -23.5], [-10.5, roofAt(-23.51), -23.5], [0, -1, 0], c.dark);
  g.quad([-10, roofAt(21.81), 21.8], [66.6, roofAt(21.81), 21.8], [66.6, roofAt(31.4), 31.4], [-10, roofAt(31.4), 31.4], [0, -1, 0], c.dark);
  const steel = (u0, u1, v0, v1, y0, y1, hex = c.steel) => g.block(u0, u1, v0, v1, [y0, y1], [y0, y1], hex, { skip: 'Y' });
  for (let u = -8; u < 58; u += 7.3) {
    steel(u - 0.16, u + 0.16, -23.4, 21.7, top - 2.1, top - 1.85); steel(u - 0.14, u + 0.14, -23.4, 21.7, top - 0.3, top - 0.05);
    for (let i = 0; i < 12; i++) { const a = -23.4 + i * 3.758, b = a + 3.758, [p, q] = i % 2 ? [top - 0.2, top - 2] : [top - 2, top - 0.2]; for (const s of [-1, 1]) g.quad([u, p - 0.09, a], [u, q - 0.09, b], [u, q + 0.09, b], [u, p + 0.09, a], [s, 0, 0], c.steel); }
  }
  for (let v = -20; v < 21; v += 5.7) steel(-14, 57.5, v - 0.07, v + 0.07, top - 1.15, top - 0.98);
  for (let u = -11; u < 57; u += 4.9) for (let v = -21; v < 20; v += 5.7) { // lamps
    const y = top - 2.3 - (Math.round(u + v) % 3) * 0.12, r = 0.34;
    steel(u - r, u + r, v - r, v + r, y, y + 0.34, '#2c2a2e'); g.quad([u - r, y - 0.01, v - r], [u + r, y - 0.01, v - r], [u + r, y - 0.01, v + r], [u - r, y - 0.01, v + r], [0, -1, 0], C.lamp, 1);
  }
  for (let u = -4; u < 56; u += 14.6) for (const v of [-18, 13.5]) { steel(u - 0.06, u + 0.06, v - 1.4, v + 1.4, top - 2.62, top - 2.5, c.yellow); steel(u - 0.06, u + 0.06, v - 0.06, v + 0.06, top - 2.5, top - 2.1, c.yellow); }
  for (let v = -13; v < 12; v += 3.7) for (const u of [-23, -18]) g.light('v', v, u, Y(11.15)); // the foyer

  // ---- shapes: one mesh for the rooms, one for all seats, one for what shines. Drawn only for a camera at the doors or inside.
  // Lamps and the screen shine by themselves (glow 0.8 and more).
  const { geometries } = g.finish(), shines = o => o.attributes.aGlow.getX(0) > 0.75, rooms = new THREE.Mesh(mergeGeometries(geometries.filter(o => !shines(o))), material);
  const lights = new THREE.Mesh(mergeGeometries(geometries.filter(shines)), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const part = (w, h, d, x, y, z, hex, lean = 0) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.deleteAttribute('uv'); return paint(b.rotateX(lean).translate(x, y, z), hex); };
  // A seat looks to -z, like a person: the hips are at its zero.
  const chair = mergeGeometries([part(0.47, 0.07, 0.42, 0, 0.42, -0.02, '#3f86ff'), part(0.47, 0.46, 0.06, 0, 0.66, 0.19, '#3575ec', 0.16), part(0.08, 0.4, 0.2, 0, 0.2, 0.08, '#26282c')]);
  const rowsOfSeats = new THREE.InstancedMesh(chair, material, seats.length), m = new THREE.Matrix4();
  seats.forEach((p, i) => rowsOfSeats.setMatrixAt(i, m.makeRotationY(p.yaw).setPosition(...p)));
  rowsOfSeats.frustumCulled = false;
  const inside = new THREE.LOD(); // the renderer asks a LOD in every frame what to show; this one looks where the camera is
  inside.name = 'event-center-inside';
  inside.add(rooms, rowsOfSeats, lights);
  const at = new THREE.Vector3();
  inside.update = camera => {
    at.setFromMatrixPosition(camera.matrixWorld);
    const [u, v] = toUV([at.x, at.z]), near = at.y < Y(19) && v > -36.6 && v < 31.8 && u < 67 && (u > -34.3 || (u > -62 && at.y < Y(5) && Math.abs(v + 1) < 12));
    rooms.visible = rowsOfSeats.visible = lights.visible = near;
  };
  rooms.visible = rowsOfSeats.visible = lights.visible = false;
  return { inside, sits, install: o => g.install(o), roofAt };
}

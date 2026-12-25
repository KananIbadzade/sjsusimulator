// students.js: students on campus. Some walk between doors, some cycle, some stand and talk, some sit on real benches, and
// some rest on the lawns (lawn_life.js).
//
// Where everybody is comes from the clock alone: each way there and back divides a period of twenty minutes, so every visitor
// sees the same students in the same places, and test/students.test.js can check a whole period for people who would meet.
// The ways and the starting times are planned by tools/plan_student_routes.mjs. Only a player who stands in the way changes
// anything: the student stops, steps aside if there is room, and catches up with the clock later.
import { AVATAR_PRESETS } from './avatar.js';
import { WALKS, RIDES, STROLLS } from './student_routes.js';
import { LAWN, FEW_LAWN, lawnPlaces, staysLate } from './lawn_life.js';

export const PERIOD = 1200;
const STEP = 0.5;                       // metres between two points of a track
const FEW = { walks: 18, rides: 4, strolls: 6, groups: 2, sitters: 12, lawn: FEW_LAWN }; // on phones and at Low quality: 60 people instead of 162
export const CROWD = 162;
// How many stay at night, of [the short list, all others]: walks, rides, strolls, then talking groups and tables or benches as a
// whole. The best lit ones stay. On the lawns only the two who look at the sky do.
const LATE = { walk: [7, 12], ride: [1, 3], stroll: [2, 4], group: [1, 3], seats: [2, 4] };
const table = k => (k < 6 ? Math.floor(k / 3) : k >> 1); // SITTERS in company: two tables of three, then pairs
export const GROUPS = [
  { x: 14, z: -6, n: 3, turn: 0.4 }, { x: -208, z: 26.3, n: 3, turn: 1.2 }, { x: 258.6, z: -42.3, n: 2, turn: 0.8 }, { x: -95, z: 182, n: 4, turn: 0.3 },
  { x: 222.5, z: 50.2, n: 2, turn: 2 }, { x: 190, z: -120, n: 2, turn: 1.1 }, { x: 25.4, z: -161.2, n: 2, turn: 0.2 }, { x: -285, z: -12, n: 2, turn: 2.6 },
];
// The nearest places in seats.js: friends at a table by the Student Union, at one in Campus Village and on a bench at Duncan Hall;
// then pairs on the benches of the tree walk, at Tower Hall, by the fountains, at the tables of the Boccardo court and on the plaza.
export const SITTERS = [[0.8, -94.8], [-0.5, -94], [0.5, -93.7], [302, 19.3], [302.6, 18.9], [302.5, 19.4], [-114.7, 303.5], [-114, 303.2],
  [-262.94, 3.95], [-263.3, 3.35], [-272.69, -11.2], [-273.05, -11.8], [-281.23, -23.23], [-281.59, -22.63], [-256.89, 14.08], [-257.25, 13.48], [-225.54, 65], [-225.9, 64.4], [-217.95, 77.71], [-218.31, 77.11],
  [-173.95, 81.73], [-174.55, 82.09], [-236.27, 19.52], [-236.87, 19.88], [-187.8, 64.81], [-188.4, 65.17], [37.7, 72.09], [38.77, 71.46], [189.46, -166.92], [190.06, -167.28], [195.27, -165.97], [194.67, -165.61], [-46.6, 152.2], [-47.2, 152.5]];

// Colors and hair from the character editor, chosen by number.
const LOOKS = {
  hairStyle: ['short', 'long', 'fade', 'ponytail'], skin: ['#e7c6a5', '#ae704c', '#f6d5c2', '#542e22', '#d99f70', '#804930'],
  hair: ['#2a2420', '#5d3924', '#2a2420', '#a55332', '#ddba73'], top: ['#307860', '#f2efdf', '#b64450', '#323948', '#e5a823', '#0055a2', '#f2efdf'],
  pants: ['#2d3748', '#7b8794', '#5c4b3c', '#1f2937', '#4a5568'], backpack: ['#263545', '#90443e', '#3c745e', '#e5a823', '#783e86', '#0055a2'],
};
const look = i => {
  const parts = Object.fromEntries(Object.entries(LOOKS).map(([k, list], n) => [k, list[(i + Math.floor(i / (n + 4)) * (n + 2)) % list.length]]));
  return { ...AVATAR_PRESETS.male, ...parts, body: parts.hairStyle === 'ponytail' || i % 3 === 1 ? 'female' : 'male' };
};
// How much two people look the same, 0 to 8: the top counts most, because one sees it from far away.
export const likeness = (a, b) => Object.keys(LOOKS).reduce((sum, k) => sum + (a[k] === b[k] ? (k === 'top' ? 3 : 1) : 0), 0);

// The seats of SITTERS, one each: the nearest place that no other student has.
export function takeSeats(seats, floor) {
  const found = SITTERS.map(([x, z]) => { const s = seats?.nearest(x, floor(x, z), z, 3); if (s) s.spot.by = SITTERS; return s; });
  for (const s of found) if (s) s.spot.by = null;
  return found;
}
export function groupPlaces({ x, z, n, turn }) {
  return Array.from({ length: n }, (_, i) => { const a = turn + i / n * Math.PI * 2, r = n === 2 ? 0.55 : 0.7; return { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, yaw: a }; });
}

// One way along a planned line, on its right side: samples every STEP metres, with the corners rounded.
function lane(points, side, ends) {
  const line = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az, room] = points[i], [bx, bz] = points[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / STEP));
    for (let k = 0; k < n; k++) line.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, room]);
  }
  line.push([...points.at(-1).slice(0, 2), points.at(-2)[2]]);
  const N = line.length, around = (i, r, pick) => { const m = Math.min(r, i, N - 1 - i); let sum = 0; for (let k = -m; k <= m; k++) sum += pick(i + k); return sum / (2 * m + 1); };
  const wide = ends ? 3 : 6, round = line.map((_, i) => [around(i, wide, k => line[k][0]), around(i, wide, k => line[k][1])]);
  const room = line.map((_, i) => { let r = 4; for (let k = Math.max(0, i - 4); k <= Math.min(N - 1, i + 4); k++) r = Math.min(r, line[k][2]); return r; });
  const want = room.map((r, i) => Math.max(0, Math.min(side, r - (ends ? 0.5 : 0.6), ends ? Math.max(0, Math.min(i, N - 1 - i) * STEP - 2) * 0.3 : side)));
  const out = round.map(([x, z], i) => {
    const a = round[Math.max(0, i - 1)], b = round[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, off = around(i, 4, k => want[k]);
    return { x: x - dz / l * off, z: z + dx / l * off, right: Math.max(0, room[i] - 0.5 - off), left: Math.max(0, room[i] - 0.5 + off) }; // how far one may step aside
  });
  return ends ? out : out.map((p, i) => ({ ...p, x: around(i, 5, k => out[k].x), z: around(i, 5, k => out[k].z) })); // far from the line, a corner gets sharper
}
// The same line the other way round; the room belongs to the stretch after a point.
const turned = points => points.map((_, i) => { const k = points.length - 1 - i; return [points[k][0], points[k][1], k ? points[k - 1][2] : 0]; });

// The whole round of one student: its samples, the way at each, and the time at each.
function track({ points, start = 0 }, mode, loop = mode === 'bike') { // loop: turns at the ends of its line instead of going in at a door
  const ride = loop, side = mode === 'bike' ? 1.5 : loop ? 1.1 : 0.5, there = lane(points, side, !ride), home = lane(turned(points), side, !ride);
  const bend = (a, b) => { // half a circle between the two lanes at the end of a ride
    const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, dx = a.x - cx, dz = a.z - cz, n = 8;
    return Array.from({ length: n - 1 }, (_, i) => { const t = -(i + 1) / n * Math.PI, c = Math.cos(t), s = Math.sin(t); return { x: cx + dx * c - dz * s, z: cz + dx * s + dz * c, right: 0, left: 0 }; });
  };
  const pts = ride ? [...there, ...bend(there.at(-1), home[0]), ...home, ...bend(home.at(-1), there[0]), { ...there[0] }] : [...there, ...home];
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + (!ride && i === there.length ? 0 : Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)));
  // The number of rounds in the period is a power of two: two people who pass each other well once do so every time.
  const L = at.at(-1), most = PERIOD * (mode === 'bike' ? 5 : 1.55) / L, rounds = 2 ** Math.max(0, Math.floor(Math.log2(ride ? most : PERIOD / (L / 1.5 + 24)))), time = PERIOD / rounds;
  const speed = ride ? L / time : Math.max(1.05, L / (time - 24)), rest = ride ? 0 : (time - L / speed) / 2;
  return { pts, at, L, half: ride ? L : at[there.length - 1], join: there.length - 1, time, speed, rest, start, mode, loop, y: new Float32Array(pts.length).fill(NaN) };
}

// Where the student of a track is at time t (seconds): { x, z, yaw, s, i, f, inside }.
export function locate(T, t, out = {}) {
  const u = ((t + T.start) % T.time + T.time) % T.time;
  const go = T.half / T.speed;
  out.inside = T.rest > 0 && (u > go && u < go + T.rest || u > T.time - T.rest);
  let s = u < go ? u * T.speed : u < go + T.rest ? T.half : Math.min(T.L, (u - T.rest) * T.speed);
  if (T.rest && u >= go + T.rest) s = Math.max(s, T.half + 1e-6);
  let a = 0, b = T.pts.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (T.at[m] <= s) a = m; else b = m; }
  const p = T.pts[a], q = T.pts[b], f = T.at[b] > T.at[a] ? (s - T.at[a]) / (T.at[b] - T.at[a]) : 0;
  // look one point back and ahead, so the body turns through a corner instead of jumping
  const w = k => { const c = T.loop ? (k + T.pts.length - 1) % (T.pts.length - 1) : s <= T.half ? Math.min(Math.max(k, 0), T.join) : Math.max(k, T.join + 1); return T.pts[Math.min(c, T.pts.length - 1)]; };
  const dir = k => { const m = w(k - 1), n = w(k + 1); return [n.x - m.x, n.z - m.z]; }, d0 = dir(a), d1 = dir(b);
  out.x = p.x + (q.x - p.x) * f; out.z = p.z + (q.z - p.z) * f;
  out.yaw = Math.atan2(-(d0[0] + (d1[0] - d0[0]) * f), -(d0[1] + (d1[1] - d0[1]) * f));
  out.i = a; out.j = b; out.f = f;
  return out;
}

export const planTracks = (walks = WALKS, rides = RIDES, strolls = STROLLS) => [...walks.map(w => track(w, 'foot')), ...rides.map(r => track(r, 'bike')), ...strolls.map(s => track(s, 'foot', true))];

// Which people are often seen together: in one talking group, at one table, at one door, or near each other at 3 of 100 moments.
export function company(people) {
  const near = (p, q, r) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < r * r, friends = people.map(() => []);
  const ends = people.map(p => (p.T ? [p.T.pts[0], p.T.pts[p.T.join]] : [p])), seen = people.map(p => Array.from({ length: 100 }, (_, k) => (p.T ? locate(p.T, k * 11) : p)));
  people.forEach((p, i) => {
    for (let j = 0; j < i; j++) {
      let times = ends[i].some(a => ends[j].some(b => near(a, b, 3))) ? 3 : 0;
      for (let k = 0; k < 100 && times < 3; k++) { const a = seen[i][k], b = seen[j][k]; if (near(a, b, 8) && !a.inside && !b.inside) times++; }
      if (times === 3) { friends[i].push(people[j]); friends[j].push(p); }
    }
  });
  return friends;
}

// How well a place is lit: 1 under a lamp, 0 from 20 m on.
export const lightAt = (lamps, x, z) => lamps.reduce((best, [a, , b]) => Math.max(best, 1 - Math.hypot(a - x, b - z) / 20), 0);

// Marks who is still there at night. Nobody gets another way, so whoever stays never meets more people than by day.
function stayLate(people, lamps) {
  const units = new Map();
  for (const p of people) {
    if (p.group?.late) p.late = true;
    if (!p.unit) continue;
    const key = p.unit.join(), T = p.T, places = T ? T.pts.filter((_, i) => i % 12 === 0) : [p];
    if (!units.has(key)) units.set(key, { kind: p.unit[0], few: p.few, light: places.reduce((s, q) => s + lightAt(lamps, q.x, q.z), 0) / places.length, people: [] });
    units.get(key).people.push(p);
  }
  for (const [kind, most] of Object.entries(LATE)) for (const few of [true, false])
    [...units.values()].filter(u => u.kind === kind && u.few === few).sort((a, b) => b.light - a.light).slice(0, most[few ? 0 : 1]).forEach(u => { for (const p of u.people) p.late = true; });
}

// crowd: crowd.js, from its person number "first" on. seats: seats.js. floor(x, z): the height where people stand. lamps: lamps.js.
export function createStudents({ crowd, first = 0, seats, floor, lamps = [] }) {
  const people = [], tracks = planTracks();
  tracks.forEach((T, i) => { const ride = T.mode === 'bike', few = ride ? i - WALKS.length < FEW.rides : T.loop ? i - WALKS.length - RIDES.length < FEW.strolls : i < FEW.walks; people.push({ T, few, unit: [ride ? 'ride' : T.loop ? 'stroll' : 'walk', i], lag: 0, wait: 0, side: 0, go: 1, r: ride ? 0.5 : 0.28, at: {} }); });
  GROUPS.forEach((g, k) => groupPlaces(g).forEach((p, i) => people.push({ stand: p, unit: ['group', k], group: g, turn: i, few: k < FEW.groups, r: 0.28, x: p.x, z: p.z })));
  takeSeats(seats, floor).forEach((s, k) => { if (s) people.push({ seat: s, unit: ['seats', table(k)], few: k < FEW.sitters, r: 0, x: s.x, z: s.z }); });
  LAWN.forEach((g, k) => { const group = { n: g[3], late: staysLate(g) }; lawnPlaces(g).forEach((p, i) => people.push({ rest: p, group, turn: i, few: k < FEW.lawn, r: p.mode === 'lie' ? 0.45 : 0.34, x: p.x, z: p.z })); });
  stayLate(people, lamps);
  const friends = company(people);
  people.forEach((p, i) => { // of 64 outfits each takes the one least like those of its company, and never one that somebody has
    const others = people.slice(0, i).map(o => [o.person.outfit, friends[i].includes(o)]);
    const price = look => others.reduce((sum, [o, friend]) => { const same = likeness(look, o); return sum + (friend || same === 8 ? same ** 2 : 0); }, 0);
    const [outfit] = Array.from({ length: 64 }, (_, k) => look(i + k * 163)).map(o => [o, price(o)]).reduce((a, b) => (b[1] < a[1] ? b : a));
    p.id = i; p.person = { x: 0, y: 0, z: 0, yaw: 0, mode: 'foot', speed: 0, talk: 0, outfit };
  });
  const height = (T, k) => (Number.isNaN(T.y[k]) ? T.y[k] = floor(T.pts[k].x, T.pts[k].z) : T.y[k]);

  // Is somebody at (x, z) in the way of p? Returns how far to the right of its way, or null.
  function ahead(p, x, z, width, reach) {
    const dx = x - p.x, dz = z - p.z, fx = -Math.sin(p.at.yaw), fz = -Math.cos(p.at.yaw), along = dx * fx + dz * fz, across = -dx * fz + dz * fx;
    return along > -0.15 && along < reach && Math.abs(across) < width ? across : null;
  }
  function walk(p, dt, now, player) {
    const { T, at, person } = p, ride = T.mode === 'bike', far = Math.hypot(p.x - player.x, p.z - player.z) > 90;
    if (far || locate(T, now, at).inside && locate(T, now - p.lag, at).inside) p.lag = p.side = 0; // nobody sees the jump
    locate(T, now - p.lag, at);
    const a = T.pts[at.i], room = across => (across > 0 ? a.right : a.left);
    const near = !at.inside && !far && Math.abs(player.y - (p.y ?? player.y)) < 1.5;
    let inWay = near ? ahead(p, player.x, player.z, ride ? 0.95 : 0.72, ride ? 3.2 : 1.35) : null, aim = 0;
    if (near && (inWay !== null || p.wait > 1)) {
      // the player's place across the way, from the middle of the lane: pass on the side with room, the nearer one first
      const q = (inWay ?? ahead(p, player.x, player.z, 2.5, 3)) ?? null, gap = ride ? 1.05 : 0.8;
      if (q !== null) aim = [p.side + q - gap, p.side + q + gap].filter(v => Math.abs(v) <= room(v)).sort((u, v) => Math.abs(u) - Math.abs(v))[0] ?? p.side;
    }
    if (inWay === null && p.lag > 0 && !far) inWay = people.some(o => o !== p && o.shown && (!o.lag || o.id < p.id) && ahead(p, o.x, o.z, 0.6, 1.1) !== null) ? 0 : null;
    const was = { x: p.x, z: p.z, side: p.side, lag: p.lag };
    p.wait = inWay !== null ? p.wait + dt : Math.max(0, p.wait - dt * 0.5);
    if (p.wait > 1 || Math.abs(aim) < Math.abs(p.side)) p.side += Math.max(-dt * 0.9, Math.min(dt * 0.9, aim - p.side));
    p.go += ((inWay !== null ? 0 : p.lag > 0.05 ? 1.3 : 1) - p.go) * Math.min(1, dt * 7);
    p.lag = Math.max(0, p.lag + dt * (1 - p.go));
    if (p.lag < 0.02 && inWay === null) p.lag = 0;
    locate(T, now - p.lag, at);
    p.x = at.x + Math.cos(at.yaw) * p.side; p.z = at.z - Math.sin(at.yaw) * p.side;
    // Too near to the player, or to a student after leaving the planned way: not a step more.
    const closer = (o, least) => { const d = Math.hypot(p.x - o.x, p.z - o.z); return d < least && d < Math.hypot(was.x - o.x, was.z - o.z); };
    if (near && (closer(player, p.r + 0.4) || (p.side || p.lag) && people.some(o => o !== p && o.shown && (!o.lag || o.id < p.id) && closer(o, 0.75)))) {
      Object.assign(p, was, { lag: was.lag + dt, go: 0 });
      locate(T, now - p.lag, at);
    }
    p.y = height(T, at.i) + (height(T, at.j) - height(T, at.i)) * at.f;
    p.hidden = at.inside;
    Object.assign(person, { x: p.x, y: p.y, z: p.z, yaw: at.yaw, mode: T.mode, speed: p.go < 0.08 ? 0 : T.speed * p.go });
  }

  // now: seconds, the same for everybody. few: the short list. night: only those who stay late. player: position, or null.
  function update(dt, now, player, few, night = false) {
    people.forEach((p, i) => {
      const { person } = p;
      p.shown = (!few || p.few) && (!night || !!p.late);
      if (p.seat) { // a seat in use by a student cannot be taken, and a student does not take one from the player
        const { spot } = p.seat;
        if (p.shown && !spot.by) spot.by = p; else if (!p.shown && spot.by === p) spot.by = null;
        p.shown &&= spot.by === p;
        Object.assign(person, { x: p.seat.x, y: p.seat.floor, z: p.seat.z, yaw: p.seat.yaw, mode: 'sit', seat: p.seat.y - p.seat.floor });
      } else if (p.rest) {
        p.y ??= floor(p.x, p.z) + (p.rest.mode === 'foot' ? 0 : 0.035); // on the blanket
        const { yaw, mode, pose, talks } = p.rest, speaks = talks && Math.floor(now / 5) % p.group.n === p.turn;
        person.talk += ((speaks ? 1 : talks ? 0.1 : 0) - person.talk) * Math.min(1, dt * 2);
        Object.assign(person, { x: p.x, y: p.y, z: p.z, yaw, mode, pose, seat: 0 });
      } else if (p.stand) {
        p.y ??= floor(p.x, p.z);
        const speaks = Math.floor(now / 5) % p.group.n === p.turn;
        person.talk += ((speaks ? 1 : 0.12) - person.talk) * Math.min(1, dt * 2);
        Object.assign(person, { x: p.x, y: p.y, z: p.z, yaw: p.stand.yaw });
      } else if (p.shown) { walk(p, dt, now, player); p.shown = !p.hidden; }
      if (p.shown) crowd.set(first + i, person); else crowd.hide(first + i);
    });
  }
  // Keeps the player from walking through a student.
  function resolveCollision(pos, r) {
    for (const p of people) {
      if (!p.shown || !p.r || Math.abs((p.y ?? 0) - pos.y) > 1.6) continue;
      const dx = pos.x - p.x, dz = pos.z - p.z, d = Math.hypot(dx, dz), need = p.r + r;
      if (d < need) { pos.x = p.x + (d ? dx / d : 1) * need; pos.z = p.z + (d ? dz / d : 0) * need; }
    }
  }
  return { people, update, resolveCollision, clock: () => Date.now() / 1000 };
}

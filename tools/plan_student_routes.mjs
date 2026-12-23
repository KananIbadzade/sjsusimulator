#!/usr/bin/env node
// plan_student_routes.mjs: finds the ways of the walking and cycling students and writes src/student_routes.js.
//
//   node tools/plan_student_routes.mjs
//
// Run it again when test/students.test.js says that something new stands in the way of a route. It builds the campus without
// a browser (test/world.js), marks everything drawn between 0.25 and 2 m over the ground, and looks for the cheapest way
// between two doors: on walks and plazas, away from walls, over a street only on a crosswalk, never up a high step. Where no
// way is left, or two people would always meet, a spare way takes the place: these are notes. At the end comes a table of how
// many people each part of the campus sees. A problem is something that needs a change by hand: a talking group or a seat in
// students.js that is no longer possible, an empty square, no spare way left. Then the file stays as it is and the exit code is 1.
import { writeFileSync } from 'node:fs';
import { buildWorld, triangles } from '../test/world.js';
import { inside, closest, toPts } from '../src/geom.js';
import { STATIONS } from '../src/campus_life.js';
import { DOCKS } from '../src/vehicles.js';
import { GROUPS, SITTERS, PERIOD, groupPlaces, locate, planTracks, takeSeats } from '../src/students.js';
import { createSeats } from '../src/seats.js';

// Doors at ground level, measured on the landmark models: x, z and the way out as steps along the campus grid (u = ENE, v = SSE).
const DOORS = {
  'Student Union west': [-41.4, -88.5, -1, 0], 'Student Union south': [50.4, -123.1, 0, 1], 'Engineering': [8.6, -168.6, 0, 1],
  'Industrial Studies': [46.2, -247.6, 0, 1], 'Student Services Center': [7, -434.1, -1, 0], 'Wellness Center west': [-1.8, 33.8, 1, 0],
  'Wellness Center east': [10.1, 60.9, 1, 0], 'Dwight Bentel Hall': [-150.4, 46.9, 0, 1], 'Spartan Memorial': [-187.8, 97.3, 1, 0],
  'Faculty Offices': [-115.3, 66, 0, 1], 'Washington Square Hall': [-238.9, 85.7, 0, -1], 'King Library': [-300.7, -1.35, 1, 0],
  'Uchida Hall': [-253.8, 132.8, 0, -1], 'Spartan Complex': [-141.5, 158.3, 0, 1], 'Administration': [-164.6, -135.6, -1, 0], 'SRAC': [71.9, 78, -1, 0],
  'MacQuarrie Hall west': [-64.1, 192.1, -1, 0], 'MacQuarrie Hall east': [-47.95, 174, 1, 0], 'Sweeney Hall': [31.3, 111, 1, 0], 'Clark Hall': [-119.6, -81, 0, 1],
  'Campus Village C': [274.35, -24.8, 0, 1],
  'Health Building': [184.6, -66.9, 1, 0], 'Hugh Gillis Hall': [-327.7, -68.9, 0, -1],
};
const WALKS = [ // the first 18 are the ones on phones
  ['Student Union west', 'Wellness Center west'], ['SRAC', 'Student Union west'], ['King Library', 'Dwight Bentel Hall'], ['Washington Square Hall', 'Faculty Offices'],
  ['Spartan Complex', 'Wellness Center east'], ['Student Union south', 'Engineering'], ['Uchida Hall', 'King Library'], ['Industrial Studies', 'Student Services Center'],
  ['Administration', 'Spartan Memorial'], ['MacQuarrie Hall east', 'SRAC'], ['Spartan Complex', 'Sweeney Hall'], ['Clark Hall', 'Dwight Bentel Hall'],
  ['Health Building', 'Campus Village C'], ['Hugh Gillis Hall', 'Clark Hall'], ['Campus Village C', 'SRAC'], ['Health Building', 'Industrial Studies'],
  ['Engineering', 'Wellness Center west'], ['MacQuarrie Hall west', 'Wellness Center west'],
  ['SRAC', 'King Library'], ['Uchida Hall', 'Student Union west'], ['Spartan Complex', 'SRAC'], ['Industrial Studies', 'Student Union south'], ['Administration', 'Dwight Bentel Hall'],
  ['Washington Square Hall', 'Wellness Center west'], ['Faculty Offices', 'Administration'], ['Spartan Memorial', 'SRAC'], ['Administration', 'Student Union west'], ['Uchida Hall', 'Spartan Complex'],
  ['MacQuarrie Hall west', 'Spartan Memorial'], ['Sweeney Hall', 'Student Union west'], ['Clark Hall', 'King Library'], ['MacQuarrie Hall east', 'Wellness Center east'],
  ['Clark Hall', 'Engineering'], ['Student Services Center', 'Student Union south'], ['Hugh Gillis Hall', 'Spartan Memorial'], ['MacQuarrie Hall east', 'Uchida Hall'],
  ['Health Building', 'SRAC'], ['Campus Village C', 'Sweeney Hall'], ['MacQuarrie Hall west', 'Uchida Hall'], ['Hugh Gillis Hall', 'Administration'],
];
// Cyclists ride up and down a line, on the right, and turn at its ends. The first four are the ones on phones.
const RIDES = [[[30, 62], [-52, -84]], [[-146, 202], [-60, 150]], [[196, 0], [290, -60]], [[-110, -100], [60, -180]], [[52, 66], [196, -20]], [[138, 134], [198, 98]],
  [[-208, 205], [-170, 180], [-146, 202]], [[60, -330], [100, -268]], [[250, 20], [330, 60]], [[320, 85], [345, 70]], [[300, 90], [260, 45]], [[-60, -95], [-107, -70]]];
// Strollers do the same on foot, in places without a door in the list above, also along the streets at the edge. The first six are the ones on phones.
const STROLLS = [[[-85, -135], [-125, -165]], [[140, -226], [168, -213], [216, -239], [313, -92]], [[-140, 274], [-70, 242]], [[-326, -126], [-162, -226]], [[-30, 215], [60, 150]], [[130, 192], [304, 130], [384, 82]],
  [[30, 120], [90, 220]], [[-126, -242], [-30, -290]], [[64, -346], [138, -388]], [[150, -380], [222, -244]], [[322, -88], [362, -4]], [[-60, 232], [-12, 312], [132, 238]],
  [[-30, 326], [-135, 388]], [[-400, -52], [-347, 38], [-240, 213], [-188, 224]], [[75, -94], [98, -56]], [[151, -139], [181, -93]]];
const SPARES = { // these take the place of ways that do not work
  walk: [['Clark Hall', 'Faculty Offices'], ['King Library', 'Washington Square Hall'], ['Student Services Center', 'Engineering'],
    ['Health Building', 'Wellness Center east'], ['King Library', 'Administration'], ['Sweeney Hall', 'SRAC'], ['Clark Hall', 'Spartan Memorial'], ['Uchida Hall', 'Wellness Center west']],
  ride: [[[-150, 222], [-90, 200]], [[-20, 80], [60, 96]], [[60, -190], [155, -222]], [[-110, -72], [55, -190]]],
  stroll: [[[200, -20], [300, 20]], [[-120, 180], [-40, 205]], [[-220, 20], [-130, 60]], [[290, -66], [150, 10]], [[-183, -105], [-107, -70]], [[-283, -29], [-204, -19]], [[-159, 173], [-108, 157]]],
};

const U = [0.8585, -0.5128], V = [0.5128, 0.8585], RES = 0.4, X0 = -430, Z0 = -450, W = 2050, H = 2130, N = W * H;
const world = buildWorld(), { data, ground, streets, buildings, floor } = world;
const cell = (x, z) => Math.floor((z - Z0) / RES) * W + Math.floor((x - X0) / RES), xOf = c => X0 + (c % W + 0.5) * RES, zOf = c => Z0 + (Math.floor(c / W) + 0.5) * RES;
const onMap = (x, z) => x > X0 + 1 && z > Z0 + 1 && x < X0 + W * RES - 1 && z < Z0 + H * RES - 1;
const heights = new Float32Array(N).fill(NaN), height = c => (Number.isNaN(heights[c]) ? heights[c] = floor(xOf(c), zOf(c)) : heights[c]);

// every cell whose middle lies in a box
const cellsIn = (x0, z0, x1, z1, each) => {
  const i0 = Math.max(1, Math.floor((x0 - X0) / RES)), i1 = Math.min(W - 2, Math.floor((x1 - X0) / RES)), j0 = Math.max(1, Math.floor((z0 - Z0) / RES)), j1 = Math.min(H - 2, Math.floor((z1 - Z0) / RES));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) each(j * W + i);
};
const span = pts => { const x = pts.map(p => p[0]), z = pts.map(p => p[1]); return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; };

// ---- what stands in the way
const FINE = 0.1, FW = W * RES / FINE, fine = new Uint8Array(N * (RES / FINE) ** 2); // the same marks to 10 cm
const blocked = new Uint8Array(N), sunk = new Uint8Array(N); // sunk: a drawn floor lies over the one that people stand on
const mark = (x, y, z) => {
  if (!onMap(x, z)) return;
  const c = cell(x, z), over = y - height(c);
  if (over > 0.29 && over < 1.75) fine[Math.floor((z - Z0) / FINE) * FW + Math.floor((x - X0) / FINE)] = 1;
  if (over > 0.25 && over < 2) blocked[c] = 1; else if (over > 0.07 && over <= 0.25) sunk[c] = 1;
};
const split = (a, b, c) => {
  const lo = Math.min(a[1], b[1], c[1]), hi = Math.max(a[1], b[1], c[1]), g = world.heightAt(a[0], a[2]), slope = 0.6 + 0.15 * Math.hypot(Math.max(a[0], b[0], c[0]) - Math.min(a[0], b[0], c[0]), Math.max(a[2], b[2], c[2]) - Math.min(a[2], b[2], c[2]));
  if (lo > g + 2 + slope || hi < g - slope) return; // far over the heads, or under the ground
  const long = [[a, b, c], [b, c, a], [c, a, b]].map(t => [Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1], t[0][2] - t[1][2]), t]).sort((p, q) => q[0] - p[0])[0];
  const [p, q, r] = long[1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  if (long[0] < 0.45) { for (const k of [a, b, c, m]) mark(...k); return; }
  split(p, m, r); split(m, q, r);
};
for (const o of [world.landmarks.group, world.signs.group, ...world.props.group.children.filter(c => /benches|lamps/.test(c.name)), world.trees.group]) {
  triangles(o, (ax, ay, az, bx, by, bz, cx, cy, cz) => { if (onMap(ax, az) && onMap(bx, bz) && onMap(cx, cz)) split([ax, ay, az], [bx, by, bz], [cx, cy, cz]); });
}
const disc = (x, z, r) => { for (let a = -r; a <= r; a += RES / 2) for (let b = -r; b <= r; b += RES / 2) if (a * a + b * b <= r * r) blocked[cell(x + a, z + b)] = 1; };
for (const [x, z] of STATIONS) disc(x, z, 1.7);
for (const { x, z } of DOCKS) if (onMap(x, z)) disc(x, z, 2);

// ---- what a step costs: 1 on a walk or a plaza, more on grass, impossible on a road
const cost = new Float32Array(N).fill(12);
const fill = (ring, value) => cellsIn(...span(ring), c => { if (inside([ring], xOf(c), zOf(c))) cost[c] = value; });
const strip = (pts, half, value) => {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], [x0, z0, x1, z1] = span([a, b]);
    cellsIn(x0 - half, z0 - half, x1 + half, z1 + half, c => { if (closest(xOf(c), zOf(c), ...a, ...b)[2] <= half * half) cost[c] = value; });
  }
};
for (const a of data.areas) if (a.k === 'paving') fill(toPts(a.rings[0]), a.lot ? Infinity : 1);
for (const a of data.areas) if (a.k === 'water') fill(toPts(a.rings[0]), Infinity);
for (const p of data.paths) if (p.k === 'path') strip(toPts(p.p), Math.max(p.w, 3.2) / 2, 1);
for (const p of data.paths) if (p.k === 'road') for (const run of streets.outside(toPts(p.p))) strip(run, p.w / 2 + 0.2, Infinity);
for (const p of ground.plazas) if (p.hard) fill(p.ring, 1);
for (const s of streets.cells) fill(s.poly, s.kind === 'road' ? Infinity : 1);
for (const J of streets.junctions) for (const x of J.crossings) strip([x.a, x.b], x.width / 2, 1);
for (const b of buildings.records) {
  const rings = b.collide || b.rings;
  if (rings.length) cellsIn(...span(rings.flat()), c => { if (!blocked[c] && inside(rings, xOf(c), zOf(c))) blocked[c] = 1; });
}

const problems = [], notes = [];
const free = g => groupPlaces(g).every(p => { // room to stand for everybody, on level ground beside no road
  let ok = Math.abs(height(cell(p.x, p.z)) - height(cell(g.x, g.z))) < 0.12;
  cellsIn(p.x - 0.5, p.z - 0.5, p.x + 0.5, p.z + 0.5, c => { if (blocked[c] || sunk[c] || cost[c] === Infinity) ok = false; });
  return ok;
});
for (const g of GROUPS) {
  if (!free(g)) {
    let to = null;
    for (let r = 0.5; r < 20 && !to; r += 0.5) for (let q = 0; q < 16 && !to; q++) { const x = g.x + Math.cos(q / 8 * Math.PI) * r, z = g.z + Math.sin(q / 8 * Math.PI) * r; if (cost[cell(x, z)] === 1 && free({ ...g, x, z })) to = [x, z]; }
    problems.push(`the talking group at ${g.x}, ${g.z} has no room any more; the nearest free place is ${to ? to.map(v => v.toFixed(1)).join(', ') : 'more than 20 m away'}`);
  }
}
for (const g of GROUPS) for (const p of groupPlaces(g)) disc(p.x, p.z, 0.5);
const sitting = takeSeats(createSeats({ benches: world.props.benches, heightAt: world.standing }), floor);
SITTERS.forEach(([x, z], i) => { if (!sitting[i]) problems.push(`the student who sits at ${x}, ${z} finds no free seat within 3 m`); });

console.log('grid', (performance.now() / 1000).toFixed(1), 's');
// ---- distance to the nearest thing in the way, and to the edge of the walk, up to 4 m
const distance = zero => {
  const out = new Float32Array(N).fill(4), relax = (c, d, w) => { if (out[c] > out[d] + w) out[c] = out[d] + w; };
  for (let c = 0; c < N; c++) if (zero(c)) out[c] = 0;
  for (let c = W + 1; c < N; c++) { relax(c, c - 1, RES); relax(c, c - W, RES); relax(c, c - W - 1, RES * 1.41); relax(c, c - W + 1, RES * 1.41); }
  for (let c = N - W - 2; c >= 0; c--) { relax(c, c + 1, RES); relax(c, c + W, RES); relax(c, c + W + 1, RES * 1.41); relax(c, c + W - 1, RES * 1.41); }
  return out;
};
const ledge = new Uint8Array(N); // a step too high to walk up
for (let c = 0; c < N - W; c++) if (!blocked[c]) for (const n of [c + 1, c + W]) if (!blocked[n] && Math.abs(height(c) - height(n)) > 0.2) ledge[c] = ledge[n] = 1;
const room = distance(c => blocked[c] || ledge[c] || cost[c] === Infinity), edge = distance(c => cost[c] > 1), off = distance(c => cost[c] === 1);

// Each way makes the walk it follows a little dearer for the next ones, so that people spread. It counts 5 m to each side:
// on one walk all should keep to one line, because the two directions pass each other beside it.
const used = new Uint8Array(N);
const wear = pts => { const seen = new Set(); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], [x0, z0, x1, z1] = span([a, b]); cellsIn(x0 - 5, z0 - 5, x1 + 5, z1 + 5, c => { if (closest(xOf(c), zOf(c), ...a, ...b)[2] <= 25) seen.add(c); }); } for (const c of seen) used[c]++; };
const price = (c, need) => (room[c] < need ? Infinity : cost[c] * (sunk[c] ? 3 : 1) * (1 + Math.min(used[c], 6) * 0.05) * (1 + Math.max(0, 1.9 - room[c]) * 1.2 + Math.max(0, 1.5 - edge[c]) * 0.8));
const NEXT = [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, 1.41], [W - 1, 1.41], [1 - W, 1.41], [-1 - W, 1.41]];
function search(from, to, need) { // A* with a binary heap; "need" may give less room near the ends
  const best = new Map([[from, 0]]), came = new Map(), heap = [[0, from]], done = new Set();
  const guess = c => Math.hypot(xOf(c) - xOf(to), zOf(c) - zOf(to)) / RES;
  const push = e => { let i = heap.push(e) - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const j = (i - 1) >> 1; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let j = 2 * i + 1; if (j >= heap.length) break; if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++; if (heap[j][0] >= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } } return top; };
  while (heap.length) {
    const c = pop()[1];
    if (c === to) { const way = [c]; while (came.has(way[0])) way.unshift(came.get(way[0])); return way; }
    if (done.has(c)) continue;
    done.add(c);
    for (const [d, l] of NEXT) {
      const n = c + d, p = price(n, need(n));
      if (p === Infinity || done.has(n) || Math.abs(height(n) - height(c)) > 0.2) continue;
      const g = best.get(c) + p * l;
      if (g < (best.get(n) ?? Infinity)) { best.set(n, g); came.set(n, c); push([g + guess(n), n]); }
    }
  }
  return null;
}
// Pull the way straight wherever the straight line costs no more.
function straighten(way, need) {
  const line = (a, b) => { const n = Math.ceil(Math.hypot(xOf(a) - xOf(b), zOf(a) - zOf(b)) / 0.2) || 1; let sum = 0; for (let i = 0; i <= n; i++) { const c = cell(xOf(a) + (xOf(b) - xOf(a)) * i / n, zOf(a) + (zOf(b) - zOf(a)) * i / n); sum += price(c, need(c)) * 0.2 / RES; } return sum; };
  const out = [way[0]];
  for (let i = 0; i < way.length - 1;) {
    let j = i + 1, sum = 0, last = i + 1;
    for (let k = i + 1; k < way.length; k++) { sum += price(way[k], need(way[k])) * Math.hypot(xOf(way[k]) - xOf(way[k - 1]), zOf(way[k]) - zOf(way[k - 1])) / RES; if (k - last > 90) break; if (line(way[i], way[k]) <= sum * 1.03 + 0.6) j = last = k; }
    out.push(way[j]); i = j;
  }
  return out;
}
const spare = (a, b) => { let r = 4; const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.3) || 1; for (let i = 0; i <= n; i++) r = Math.min(r, room[cell(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)]); return r; };
const row = pts => pts.map((p, i) => [+p[0].toFixed(1), +p[1].toFixed(1), +Math.max(0, i + 1 < pts.length ? spare(p, pts[i + 1]) : 0).toFixed(1)]);

// What is wrong with a way as somebody really goes along it, on the right side and with round corners? test/students.test.js
// asks the same. porch: this far from its ends a walk leads through a door.
const crossings = streets.junctions.flatMap(J => J.crossings);
function fault(T, porch = 0) {
  const ends = [0, T.join, T.join + 1, T.pts.length - 1].map(k => T.pts[k]), clear = (x, z) => { for (let a = -0.4; a <= 0.4; a += FINE) for (let b = -0.4; b <= 0.4; b += FINE) if (a * a + b * b < 0.13 && fine[Math.floor((z + b - Z0) / FINE) * FW + Math.floor((x + a - X0) / FINE)]) return false; return true; };
  let last = null, grass = 0;
  for (const p of T.pts) {
    const { x, z } = p, y = floor(x, z), at = `at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    const door = porch ? Math.min(...ends.map(e => Math.hypot(x - e.x, z - e.z))) : 9;
    if (door > 1.7 && !clear(x, z)) return `touches something ${at}`;
    if (door < porch) { last = null; continue; }
    if (buildings.grid.at(x, z).some(b => inside(b.collide || b.rings, x, z))) return `leads into a building ${at}`;
    if (streets.find(x, z)?.kind === 'road' && !crossings.some(q => closest(x, z, ...q.a, ...q.b)[2] < (q.width / 2 + 0.3) ** 2)) return `leaves the crosswalk ${at}`;
    if (last && Math.hypot(x - last.x, z - last.z) < 0.8 && Math.abs(y - last.y) > 0.2) return `has a high step ${at}`;
    if (off[cell(x, z)] > 0.6) grass++;
    last = { x, z, y };
  }
  if (grass > T.pts.length * 0.1) return `is ${(100 * grass / T.pts.length).toFixed(0)}% on grass`;
  for (let t = 0, was = null; t < T.time; t += 0.1) {
    const p = locate(T, t);
    if (was && !was.inside && !p.inside && Math.abs(Math.atan2(Math.sin(p.yaw - was.yaw), Math.cos(p.yaw - was.yaw))) > 0.5) return `turns too fast at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;
    was = p;
  }
  return null;
}
// One way: { names, pts }, or a text that says why there is none.
function walk(names) {
  const ends = names.map(name => { // step out of the door until there is room to stand
    const [x, z, u, v] = DOORS[name], n = [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
    for (let d = 0.6; d < 7; d += 0.2) { const c = cell(x + n[0] * d, z + n[1] * d); if (room[c] >= 0.55) return { c, inside: [x - n[0] * 0.7, z - n[1] * 0.7] }; }
    return `no room in front of ${name}`;
  });
  const shut = ends.find(e => typeof e === 'string');
  if (shut) return shut;
  const near = c => ends.some(e => Math.hypot(xOf(c) - xOf(e.c), zOf(c) - zOf(e.c)) < 7);
  let wrong = 'no way';
  for (const width of [0.95, 1.15, 1.35]) {
    const need = c => (near(c) ? width - 0.45 : width), way = search(ends[0].c, ends[1].c, need);
    if (!way) break;
    const pts = straighten(way, need).map(c => [xOf(c), zOf(c)]), out = row([ends[0].inside, ...pts, ends[1].inside]), porch = Math.max(...ends.map(e => Math.hypot(xOf(e.c) - e.inside[0], zOf(e.c) - e.inside[1])));
    wrong = fault(planTracks([{ points: out }], [], [])[0], Math.max(3, porch + 0.5));
    if (wrong) continue;
    wear(pts);
    console.log(names.join(' - '), `${(way.length * RES * 1.1).toFixed(0)} m, ${pts.length} points, on grass ${(100 * way.filter(c => cost[c] > 1).length / way.length).toFixed(0)}%`);
    return { names, pts: out };
  }
  return wrong;
}
function line(stops, widths, kind) {
  let wrong = 'no way';
  for (const width of widths) {
    const need = () => width, snap = ([x, z]) => { for (let r = 0; r < 25; r += 0.4) for (let q = 0; q < 24; q++) { const c = cell(x + Math.cos(q / 12 * Math.PI) * r, z + Math.sin(q / 12 * Math.PI) * r); if (room[c] >= width + 0.3 && cost[c] === 1) return c; } return cell(x, z); }; // the nearest open walk
    const cells = stops.map(snap), parts = cells.slice(1).map((c, i) => search(cells[i], c, need));
    if (parts.includes(null) || cells[0] === cells.at(-1)) continue;
    const pts = parts.flatMap((way, i) => straighten(way, need).slice(i ? 1 : 0)).map(c => [xOf(c), zOf(c)]), long = i => Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) > 4;
    while (pts.length > 2 && !long(1)) pts.shift(); // no bend where they turn round
    while (pts.length > 2 && !long(pts.length - 1)) pts.pop();
    for (let i = pts.length - 2; i > 0; i--) if (!(long(i) && long(i + 1)) && spare(pts[i - 1], pts[i + 1]) >= width) pts.splice(i, 1);
    const points = row(pts);
    wrong = fault(planTracks([], ...(kind === 'ride' ? [[{ points }], []] : [[], [{ points }]]))[0]);
    if (wrong) continue;
    wear(pts);
    console.log(JSON.stringify(stops), `${width * 2} m wide, ${pts.length} points`);
    return { pts: points };
  }
  return wrong;
}
const FIND = { walk, ride: s => line(s, [1.7, 2, 1.4], 'ride'), stroll: s => line(s, [1.1, 1.3, 0.9, 0.7], 'stroll') }; // strollers also take a narrow walk
const title = (kind, what) => `the ${kind} ${kind === 'walk' ? what.join(' - ') : JSON.stringify(what)}`;
function plan(kind, what, why = null) { // why: this way does not work, take a spare one at once
  for (;;) {
    const found = why ?? FIND[kind](what);
    if (typeof found !== 'string') return { kind, what, ...found };
    const next = SPARES[kind].shift();
    if (!next) { problems.push(`${title(kind, what)}: ${found}, and no spare one is left`); return null; }
    notes.push(`${title(kind, what)}: ${found}; ${title(kind, next)} takes its place`);
    what = next; why = null;
  }
}
const ways = [...WALKS.map(w => plan('walk', w)), ...RIDES.map(w => plan('ride', w)), ...STROLLS.map(w => plan('stroll', w))].filter(Boolean);
// A talking group inside something new has room, but nobody gets to it.
for (const g of GROUPS) {
  const [x, z] = ways.flatMap(w => w.pts.slice(1, -1)).reduce((a, b) => (Math.hypot(b[0] - g.x, b[1] - g.z) < Math.hypot(a[0] - g.x, a[1] - g.z) ? b : a)), need = () => 0.5;
  const reached = groupPlaces(g).some(p => { const [a, b, c] = [0.9, 1.1, 1.3].map(d => cell(p.x + Math.sin(p.yaw) * d, p.z + Math.cos(p.yaw) * d)); return !blocked[a] && !blocked[b] && room[c] >= 0.5 && search(c, cell(x, z), need); });
  if (!reached) problems.push(`the talking group at ${g.x}, ${g.z}: no way leads to it`);
}

// ---- when each one starts: nobody may meet anybody else in the whole period
// near[i][j][d]: how near i and j come to each other in the whole period if i starts d half seconds later than j. Two people are
// at one time at the samples a and b when a - b = d, so all starting times come out of one look at who passes where.
const STEPS = PERIOD * 2, SEE = 4, of = kind => ways.filter(w => w.kind === kind).map(w => ({ points: w.pts }));
let tracks, paths, near, starts;
function meetings() {
  tracks = planTracks(of('walk'), of('ride'), of('stroll'));
  paths = tracks.map(T => Array.from({ length: STEPS }, (_, k) => { const p = locate(T, k / 2); return p.inside ? null : [p.x, p.z]; }));
  near = tracks.map(() => []);
  const squares = new Map(), key = (x, z) => Math.floor(x / SEE) * 4096 + Math.floor(z / SEE);
  paths.forEach((path, i) => {
    path.forEach((p, a) => {
      if (!p) return;
      const p2 = path[(a + 1) % STEPS] || p;
      for (let sx = -1; sx <= 1; sx++) for (let sz = -1; sz <= 1; sz++) for (const [j, b] of squares.get(key(p[0] + sx * SEE, p[1] + sz * SEE)) || []) {
        const q = paths[j][b], q2 = paths[j][(b + 1) % STEPS] || q, x = p[0] - q[0], z = p[1] - q[1];
        if (x * x + z * z > SEE * SEE) continue;
        const dx = p2[0] - q2[0] - x, dz = p2[1] - q2[1] - z, t = Math.max(0, Math.min(1, -(x * dx + z * dz) / (dx * dx + dz * dz || 1))), table = near[i][j] ??= new Float32Array(STEPS).fill(9), d = (a - b + STEPS) % STEPS;
        table[d] = Math.min(table[d], Math.hypot(x + dx * t, z + dz * t));
      }
    });
    path.forEach((p, a) => { if (p) { const k = key(...p); if (!squares.has(k)) squares.set(k, []); squares.get(k).push([i, a]); } });
  });
}
const gap = (i, j, s = starts[i]) => { const [a, b, d] = i > j ? [i, j, s - starts[j]] : [j, i, starts[j] - s]; return near[a][b]?.[(d + STEPS) % STEPS] ?? 9; };
const close = () => tracks.flatMap((_, i) => tracks.slice(0, i).flatMap((_, j) => (gap(i, j) < 0.95 ? [[i, j]] : [])));
// Move the ones who come too near to a better time, one after the other. A pair that stays too near counts more and more, so
// that in the end others make room for it.
function arrange() {
  starts = tracks.map((_, i) => i * 74 % STEPS);
  const weight = tracks.map(() => new Float32Array(tracks.length).fill(1)), miss = d => (d < 0.95 ? 1 + 4 * (0.95 - d) : d < 1.2 ? 0.02 : 0);
  const price = (i, s, most) => { let sum = 0; for (let j = 0; j < tracks.length && sum < most; j++) if (j !== i) sum += miss(gap(i, j, s)) * weight[i][j]; return sum; };
  let left = close(), best = [left.length, [...starts]];
  for (let turn = 0; turn < 4000 && left.length; turn++) {
    const pair = left[turn * 7919 % left.length], i = pair[turn % 2];
    let to = starts[i], least = price(i, to, Infinity);
    for (let n = 1; n < STEPS && least > 0; n++) { const s = (starts[i] + n * 7) % STEPS, sum = price(i, s, least); if (sum < least) { least = sum; to = s; } }
    starts[i] = to;
    left = close();
    for (const [a, b] of left) { weight[a][b] += 0.1; weight[b][a] += 0.1; }
    if (left.length < best[0]) best = [left.length, [...starts]];
  }
  starts = best[1];
}
for (;;) {
  meetings();
  arrange();
  console.log('starting times', (performance.now() / 1000).toFixed(1), 's');
  const tight = close().filter(([i, j]) => gap(i, j) < 0.9);
  if (!tight.length) break;
  const all = tight.flat(), count = i => all.filter(k => k === i).length, worst = [...all].sort((a, b) => count(b) - count(a) || b - a)[0]; // a ride or a stroll rather than a walk
  const other = tight.find(pair => pair.includes(worst)).find(i => i !== worst), { kind, what } = ways[worst];
  const instead = plan(kind, what, `always comes too near to ${title(ways[other].kind, ways[other].what)}`);
  if (!instead) break;
  ways[worst] = instead;
}
ways.forEach((w, i) => {
  w.start = starts[i] / 2;
  const m = Math.min(...tracks.map((_, j) => (j === i ? 9 : gap(i, j)))), T = tracks[i];
  console.log(title(w.kind, w.what), 'start', w.start, 'nearest anybody comes', m.toFixed(2), 'speed', T.speed.toFixed(2), 'rest', T.rest.toFixed(0), 'round', T.time.toFixed(0));
});

// ---- how many different people pass or stay in each square of 60 m, from S 4th St to S 10th St and from E San Fernando St to
// E San Salvador St. A square counts as open when it has at least 150 square metres of walk or plaza with room for a person.
const SQUARE = 60, COLS = 11, ROWS = 9, U0 = -318, V0 = -272, open = new Float32Array(COLS * ROWS), seen = Array.from({ length: COLS * ROWS }, () => new Set());
const square = (x, z) => { const i = Math.floor((U[0] * x + U[1] * z - U0) / SQUARE), j = Math.floor((V[0] * x + V[1] * z - V0) / SQUARE); return i >= 0 && j >= 0 && i < COLS && j < ROWS ? j * COLS + i : -1; };
for (let c = 0; c < N; c++) if (cost[c] === 1 && room[c] >= 0.95) { const q = square(xOf(c), zOf(c)); if (q >= 0) open[q] += RES * RES; }
const visit = (who, x, z) => { const q = square(x, z); if (q >= 0) seen[q].add(who); };
paths.forEach((path, i) => path.forEach(p => { if (p) visit(i, ...p); }));
GROUPS.forEach((g, k) => groupPlaces(g).forEach((p, i) => visit(`g${k} ${i}`, p.x, p.z)));
sitting.forEach((s, i) => { if (s) visit(`s${i}`, s.x, s.z); });
console.log('people in each square of 60 m; west is left, San Fernando Street is up; "." has no open walk');
for (let j = 0; j < ROWS; j++) console.log(Array.from({ length: COLS }, (_, i) => { const q = j * COLS + i; return (seen[q].size || (open[q] >= 150 ? 'EMPTY' : '.')).toString().padStart(6); }).join(''));
seen.forEach((s, q) => { if (!s.size && open[q] >= 150) { const u = U0 + (q % COLS + 0.5) * SQUARE, v = V0 + (Math.floor(q / COLS) + 0.5) * SQUARE; problems.push(`nobody comes to the square around ${(U[0] * u + V[0] * v).toFixed(0)}, ${(U[1] * u + V[1] * v).toFixed(0)} (${open[q].toFixed(0)} square metres of walks)`); } });
if (notes.length) console.log(`notes (${notes.length}):\n  ${notes.join('\n  ')}`);
console.log(problems.length ? `PROBLEMS (${problems.length}), src/student_routes.js stays as it was:\n  ${problems.join('\n  ')}` : 'no problems', `\n${(performance.now() / 1000).toFixed(0)} s`);

const text = pts => pts.map(p => `[${p}]`).join(', ');
const lines = kind => ways.filter(w => w.kind === kind).map(w => `  { ${w.names ? `from: '${w.names[0]}', to: '${w.names[1]}', ` : ''}start: ${w.start}, points: [${text(w.pts)}] },`).join('\n');
if (problems.length) process.exitCode = 1;
else writeFileSync(new URL('../src/student_routes.js', import.meta.url), `// student_routes.js: written by tools/plan_student_routes.mjs. Do not edit by hand.
// Points are [x, z, room]: room is the free width on each side of the line up to the next point, in metres (4 at most).
// A walk starts and ends 0.7 m behind a door. start: seconds, so that nobody meets anybody.
export const WALKS = [
${lines('walk')}
];
export const RIDES = [
${lines('ride')}
];
export const STROLLS = [
${lines('stroll')}
];
`);
if (process.argv[2]) { // a picture for a check by eye: node tools/plan_student_routes.mjs map.ppm
  const px = Buffer.alloc(N * 3);
  for (let c = 0; c < N; c++) { const v = blocked[c] ? [40, 40, 40] : cost[c] === Infinity ? [150, 150, 160] : cost[c] === 1 ? [235, 228, 212] : [150, 190, 120]; if (sunk[c]) v[0] = 255; px.set(v, c * 3); }
  const dot = (x, z, col, r = 1) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) px.set(col, (cell(x, z) + a + b * W) * 3); };
  for (const { kind, pts } of ways) for (let i = 0; i + 1 < pts.length; i++) for (let t = 0; t <= 1; t += 0.004) dot(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, { walk: [220, 30, 60], ride: [30, 60, 230], stroll: [0, 150, 90] }[kind]);
  for (const g of [...GROUPS, ...sitting.filter(Boolean)]) dot(g.x, g.z, [160, 0, 200], 4);
  writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px]));
}

#!/usr/bin/env node
// plan_student_routes.mjs: finds the ways of the walking and cycling students and writes src/student_routes.js.
//
//   node tools/plan_student_routes.mjs
//
// Run it again when test/students.test.js says that something new stands in the way of a route. It builds the campus without
// a browser (test/world.js), marks everything drawn between 0.25 and 2 m over the ground, and looks for the cheapest way
// between two doors: on walks and plazas, away from walls, over a street only on a crosswalk, never up a high step.
import { writeFileSync } from 'node:fs';
import { buildWorld, triangles } from '../test/world.js';
import { inside, closest, toPts } from '../src/geom.js';
import { STATIONS } from '../src/campus_life.js';
import { DOCKS } from '../src/vehicles.js';
import { GROUPS, PERIOD, groupPlaces, locate, planTracks } from '../src/students.js';

// Doors at ground level, measured on the landmark models: x, z and the way out as steps along the campus grid (u = ENE, v = SSE).
const DOORS = {
  'Student Union west': [-41.4, -88.5, -1, 0], 'Student Union south': [50.4, -123.1, 0, 1], 'Engineering': [8.6, -168.6, 0, 1],
  'Industrial Studies': [46.2, -247.6, 0, 1], 'Student Services Center': [7, -434.1, -1, 0], 'Wellness Center west': [-1.8, 33.8, 1, 0],
  'Wellness Center east': [10.1, 60.9, 1, 0], 'Dwight Bentel Hall': [-150.4, 46.9, 0, 1], 'Spartan Memorial': [-187.8, 97.3, 1, 0],
  'Faculty Offices': [-115.3, 66, 0, 1], 'Washington Square Hall': [-238.9, 85.7, 0, -1], 'King Library': [-300.7, -1.35, 1, 0],
  'Uchida Hall': [-253.8, 132.8, 0, -1], 'Spartan Complex': [-141.5, 158.3, 0, 1], 'Administration': [-164.6, -135.6, -1, 0], 'SRAC': [71.9, 78, -1, 0],
};
const WALKS = [ // the first nine are the ones on phones
  ['Student Union west', 'Wellness Center west'], ['SRAC', 'Student Union west'], ['King Library', 'Dwight Bentel Hall'], ['Washington Square Hall', 'Faculty Offices'],
  ['Spartan Complex', 'Wellness Center east'], ['Student Union south', 'Engineering'], ['Uchida Hall', 'King Library'],
  ['Industrial Studies', 'Student Services Center'], ['Administration', 'Spartan Memorial'], ['Engineering', 'Wellness Center west'],
  ['SRAC', 'King Library'], ['Uchida Hall', 'Student Union west'], ['Spartan Complex', 'SRAC'], ['Industrial Studies', 'Student Union south'], ['Administration', 'Dwight Bentel Hall'],
  ['Washington Square Hall', 'Wellness Center west'], ['Faculty Offices', 'Administration'], ['Spartan Memorial', 'SRAC'], ['Administration', 'Student Union west'], ['Uchida Hall', 'Spartan Complex'],
];
// Cyclists ride up and down a line, on the right, and turn at its ends.
const RIDES = [[[30, 62], [-52, -84]], [[-200, 215], [-20, 120]], [[52, 66], [196, -20]], [[138, 134], [198, 98]], [[196, 0], [290, -60]], [[-110, -100], [60, -180]]];
// Strollers do the same on foot, in places without a door in the list above.
const STROLLS = [[[200, -20], [300, 20]], [[290, -66], [150, 10]], [[-30, 215], [60, 150]], [[-120, 180], [-40, 205]], [[-220, 20], [-130, 60]], [[100, -60], [190, -90]], [[30, 120], [90, 220]], [[-60, -130], [40, -30]]];

const U = [0.8585, -0.5128], V = [0.5128, 0.8585], RES = 0.4, X0 = -350, Z0 = -450, W = 1850, H = 1950, N = W * H;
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
const blocked = new Uint8Array(N), sunk = new Uint8Array(N); // sunk: a drawn floor lies over the one that people stand on
const mark = (x, y, z) => {
  if (!onMap(x, z)) return;
  const c = cell(x, z), over = y - height(c);
  if (over > 0.25 && over < 2) blocked[c] = 1; else if (over > 0.07 && over <= 0.25) sunk[c] = 1;
};
const split = (a, b, c) => {
  const lo = Math.min(a[1], b[1], c[1]), hi = Math.max(a[1], b[1], c[1]), g = world.heightAt(a[0], a[2]), slope = 0.6 + 0.15 * Math.hypot(Math.max(a[0], b[0], c[0]) - Math.min(a[0], b[0], c[0]), Math.max(a[2], b[2], c[2]) - Math.min(a[2], b[2], c[2]));
  if (lo > g + 2 + slope || hi < g - slope) return; // far over the heads, or under the ground
  const long = [[a, b, c], [b, c, a], [c, a, b]].map(t => [Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1], t[0][2] - t[1][2]), t]).sort((p, q) => q[0] - p[0])[0];
  if (long[0] < 0.45) { for (const p of [a, b, c]) mark(...p); return; }
  const [p, q, r] = long[1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  split(p, m, r); split(m, q, r);
};
for (const o of [world.landmarks.group, world.signs.group, ...world.props.group.children.filter(c => /benches|lamps/.test(c.name)), world.trees.group]) {
  triangles(o, (ax, ay, az, bx, by, bz, cx, cy, cz) => { if (onMap(ax, az) && onMap(bx, bz) && onMap(cx, cz)) split([ax, ay, az], [bx, by, bz], [cx, cy, cz]); });
}
const disc = (x, z, r) => { for (let a = -r; a <= r; a += RES / 2) for (let b = -r; b <= r; b += RES / 2) if (a * a + b * b <= r * r) blocked[cell(x + a, z + b)] = 1; };
for (const [x, z] of STATIONS) disc(x, z, 1.7);
for (const { x, z } of DOCKS) if (onMap(x, z)) disc(x, z, 2);
for (const g of GROUPS) for (const p of groupPlaces(g)) disc(p.x, p.z, 0.5);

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
for (const p of data.paths) if (p.k === 'path') strip(toPts(p.p), Math.max(p.w, 3.2) / 2, 1);
for (const p of data.paths) if (p.k === 'road') for (const run of streets.outside(toPts(p.p))) strip(run, p.w / 2 + 0.2, Infinity);
for (const p of ground.plazas) if (p.hard) fill(p.ring, 1);
for (const s of streets.cells) fill(s.poly, s.kind === 'road' ? Infinity : 1);
for (const J of streets.junctions) for (const x of J.crossings) strip([x.a, x.b], x.width / 2, 1);
for (const b of buildings.records) {
  const rings = b.collide || b.rings;
  if (rings.length) cellsIn(...span(rings.flat()), c => { if (!blocked[c] && inside(rings, xOf(c), zOf(c))) blocked[c] = 1; });
}

console.log('grid', (performance.now() / 1000).toFixed(1), 's');
// ---- distance to the nearest thing in the way, and to the edge of the walk, up to 4 m
const distance = zero => {
  const out = new Float32Array(N).fill(4), relax = (c, d, w) => { if (out[c] > out[d] + w) out[c] = out[d] + w; };
  for (let c = 0; c < N; c++) if (zero(c)) out[c] = 0;
  for (let c = W + 1; c < N; c++) { relax(c, c - 1, RES); relax(c, c - W, RES); relax(c, c - W - 1, RES * 1.41); relax(c, c - W + 1, RES * 1.41); }
  for (let c = N - W - 2; c >= 0; c--) { relax(c, c + 1, RES); relax(c, c + W, RES); relax(c, c + W + 1, RES * 1.41); relax(c, c + W - 1, RES * 1.41); }
  return out;
};
const room = distance(c => blocked[c] || cost[c] === Infinity), edge = distance(c => cost[c] > 1);

const price = (c, need) => (room[c] < need ? Infinity : cost[c] * (sunk[c] ? 3 : 1) * (1 + Math.max(0, 1.9 - room[c]) * 1.2 + Math.max(0, 1.5 - edge[c]) * 0.8));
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

const walks = [], rides = [], strolls = [];
for (const names of WALKS) try {
  const ends = names.map(name => { // step out of the door until there is room to stand
    const [x, z, u, v] = DOORS[name], n = [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
    for (let d = 0.6; d < 7; d += 0.2) { const c = cell(x + n[0] * d, z + n[1] * d); if (room[c] >= 0.55) { console.log(`  ${name}: free ${d.toFixed(1)} m from the door`); return { c, inside: [x - n[0] * 0.7, z - n[1] * 0.7] }; } }
    throw new Error(`no room in front of ${name}: ${JSON.stringify([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([p, q]) => [p, q, ...[0.6, 1, 1.6, 2.4, 3.2].map(d => room[cell(x + (U[0] * p + V[0] * q) * d, z + (U[1] * p + V[1] * q) * d)].toFixed(1))].join(' ')))}`);
  });
  const near = c => ends.some(e => Math.hypot(xOf(c) - xOf(e.c), zOf(c) - zOf(e.c)) < 7), need = c => (near(c) ? 0.5 : 0.95);
  const way = search(ends[0].c, ends[1].c, need);
  if (!way) { console.log('NO WAY', names.join(' - ')); continue; }
  const pts = straighten(way, need).map(c => [xOf(c), zOf(c)]);
  walks.push({ names, pts: row([ends[0].inside, ...pts, ends[1].inside]) });
  const all = way.map(c => [cost[c], sunk[c]]);
  console.log(names.join(' - '), `${(way.length * RES * 1.1).toFixed(0)} m, ${pts.length} points, on grass ${(100 * all.filter(q => q[0] > 1).length / all.length).toFixed(0)}%, sunk ${all.filter(q => q[1]).length}`);
} catch (e) { console.log(e.message); }
for (const [stops, list, width] of [...RIDES.map(s => [s, rides, 1.7]), ...STROLLS.map(s => [s, strolls, 1.1])]) {
  const need = () => width, snap = ([x, z]) => { for (let r = 0; r < 25; r += 0.4) for (let q = 0; q < 24; q++) { const c = cell(x + Math.cos(q / 12 * Math.PI) * r, z + Math.sin(q / 12 * Math.PI) * r); if (room[c] >= width + 0.3 && cost[c] === 1) return c; } return cell(x, z); }; // the nearest open walk
  const cells = stops.map(snap), way = cells.slice(1).flatMap((c, i) => search(cells[i], c, need) || (console.log('NO RIDE', stops, cells.map(q => room[q])), []));
  if (way.length) { const pts = straighten(way, need).map(c => [xOf(c), zOf(c)]); list.push({ pts: row(pts) }); console.log(list === rides ? 'ride' : 'stroll', `${(way.length * RES * 1.1).toFixed(0)} m, ${pts.length} points`); }
}

// ---- when each one starts: nobody may meet anybody else in the whole period
const tracks = planTracks(walks.map(w => ({ points: w.pts })), rides.map(r => ({ points: r.pts })), strolls.map(r => ({ points: r.pts }))), placed = [], STEPS = PERIOD * 2;
[...walks, ...rides, ...strolls].forEach((w, i) => {
  const T = tracks[i], path = Array.from({ length: STEPS }, (_, k) => { const p = locate(T, k / 2); return p.inside ? [1e6 + i * 1e4, 0] : [p.x, p.z]; });
  let best = null;
  for (let start = i * 37 % PERIOD, n = 0; n < PERIOD / 1.5 && !(best?.gap > 1.4); n++, start = (start + 1.5) % PERIOD) {
    let gap = 9;
    for (const other of placed) for (let k = 0; k < STEPS && gap > (best?.gap ?? 0); k++) { const p = path[(k + start * 2) % STEPS], q = other[k]; gap = Math.min(gap, Math.hypot(p[0] - q[0], p[1] - q[1])); }
    if (!best || gap > best.gap) best = { start, gap };
  }
  w.start = best.start;
  placed.push(path.map((_, k) => path[(k + best.start * 2) % STEPS]));
  console.log('start', best.start, 'nearest anybody comes', best.gap.toFixed(2), 'speed', T.speed.toFixed(2), 'rest', T.rest.toFixed(0), 'round', T.time);
});

const text = pts => pts.map(p => `[${p}]`).join(', ');
writeFileSync(new URL('../src/student_routes.js', import.meta.url), `// student_routes.js: written by tools/plan_student_routes.mjs. Do not edit by hand.
// Points are [x, z, room]: room is the free width on each side of the line up to the next point, in metres (4 at most).
// A walk starts and ends 0.7 m behind a door. start: seconds, so that nobody meets anybody.
export const WALKS = [
${walks.map(w => `  { from: '${w.names[0]}', to: '${w.names[1]}', start: ${w.start}, points: [${text(w.pts)}] },`).join('\n')}
];
export const RIDES = [
${rides.map(r => `  { start: ${r.start}, points: [${text(r.pts)}] },`).join('\n')}
];
export const STROLLS = [
${strolls.map(r => `  { start: ${r.start}, points: [${text(r.pts)}] },`).join('\n')}
];
`);
if (process.argv[2]) { // a picture for a check by eye: node tools/plan_student_routes.mjs map.ppm
  const px = Buffer.alloc(N * 3);
  for (let c = 0; c < N; c++) { const v = blocked[c] ? [40, 40, 40] : cost[c] === Infinity ? [150, 150, 160] : cost[c] === 1 ? [235, 228, 212] : [150, 190, 120]; if (sunk[c]) v[0] = 255; px.set(v, c * 3); }
  const dot = (x, z, col, r = 1) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) px.set(col, (cell(x, z) + a + b * W) * 3); };
  for (const [list, col] of [[walks, [220, 30, 60]], [rides, [30, 60, 230]]]) for (const { pts } of list) for (let i = 0; i + 1 < pts.length; i++) for (let t = 0; t <= 1; t += 0.004) dot(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, col);
  for (const g of GROUPS) dot(g.x, g.z, [160, 0, 200], 4);
  writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px]));
}

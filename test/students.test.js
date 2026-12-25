import test from 'node:test';
import assert from 'node:assert/strict';
import { createStudents, CROWD, planTracks, locate, groupPlaces, takeSeats, likeness, company, GROUPS, SITTERS, PERIOD } from '../src/students.js';
import { WALKS, RIDES, STROLLS } from '../src/student_routes.js';
import { createSeats } from '../src/seats.js';
import { STATIONS } from '../src/campus_life.js';
import { inside, closest, Grid, toPts } from '../src/geom.js';
import { buildWorld, triangles } from './world.js';

const world = buildWorld(), { streets, buildings, floor, data, ground } = world, tracks = planTracks();
const seats = createSeats({ benches: world.props.benches, heightAt: world.standing });
const crowd = () => { const drawn = new Map(); return { drawn, set: (i, p) => drawn.set(i, { ...p }), hide: i => drawn.delete(i) }; };
const crossings = streets.junctions.flatMap(J => J.crossings);
const away = { x: 5000, y: 0, z: 5000 };
// The points of a track without the last metres at a door, where the way leads through the porch and the door itself. The first
// free place outside a door is the second point of a walk.
const doorstep = i => (WALKS[i] ? Math.max(3, 0.5 + Math.max(...[WALKS[i].points, WALKS[i].points.toReversed()].map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1])))) : 0);
const open = (T, porch = 1.7) => T.pts.filter((p, i) => T.loop || Math.min(...[0, T.join, T.join + 1, T.pts.length - 1].map(k => Math.hypot(p.x - T.pts[k].x, p.z - T.pts[k].z))) > porch);
const name = (T, p) => `${T.mode} ${tracks.indexOf(T)} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;

test('190 people, 60 on phones, the same for the same time', () => {
  const a = crowd(), b = crowd(), one = createStudents({ crowd: a, seats, floor }), t = 1766440000;
  one.update(1 / 60, t, away, false);
  assert.deepEqual([WALKS, RIDES, STROLLS, GROUPS, GROUPS.flatMap(groupPlaces), SITTERS].map(l => l.length), [40, 12, 16, 8, 20, 34]);
  assert.equal(one.people.length, CROWD);
  assert.equal(CROWD, 190);
  assert.ok(one.people.filter(p => p.seat).length === 34 && a.drawn.size > 165, `${a.drawn.size} people are outside`);
  one.update(1 / 60, t, away, true);
  assert.equal(one.people.filter(p => p.few).length, 60);
  assert.ok(a.drawn.size <= 60 && a.drawn.size > 48 && one.people.filter(p => p.seat && p.seat.spot.by).length === 12, 'the other seats are free again');
  one.people.forEach(p => { if (p.seat) p.seat.spot.by = null; });
  const two = createStudents({ crowd: b, seats, floor });
  for (let k = 200; k >= 0; k--) two.update(1 / 30, t - k / 30, away, false); // somebody who came earlier
  one.update(1 / 60, t, away, false);
  one.people.forEach((p, i) => { if (p.T && p.shown) assert.ok(Math.hypot(p.x - two.people[i].x, p.z - two.people[i].z) < 1e-6); });
  two.people.concat(one.people).forEach(p => { if (p.seat) p.seat.spot.by = null; });
});

test('no way leads into a building or water, over a road beside the crosswalks, or up a high step', () => {
  const water = data.areas.filter(a => a.k === 'water').map(a => toPts(a.rings[0])), pools = world.landmarks.group.getObjectByName('landmark:w1078136775').userData.pools;
  let striped = 0;
  for (const T of tracks) {
    let last = null;
    for (const p of open(T, doorstep(tracks.indexOf(T)))) {
      assert.ok(!buildings.grid.at(p.x, p.z).some(b => inside(b.collide || b.rings, p.x, p.z)), `${name(T, p)} is inside a building`);
      assert.ok(!water.some(r => inside([r], p.x, p.z)) && pools.floorAt(p.x, p.z) === null, `${name(T, p)} is in the water`);
      if (streets.find(p.x, p.z)?.kind === 'road') {
        assert.ok(crossings.some(x => closest(p.x, p.z, ...x.a, ...x.b)[2] < (x.width / 2 + 0.3) ** 2), `${name(T, p)} is on the road`);
        striped++;
      }
      const y = floor(p.x, p.z);
      if (last && Math.hypot(p.x - last.x, p.z - last.z) < 0.8) assert.ok(Math.abs(y - last.y) < 0.21, `${name(T, p)}: a step of ${(y - last.y).toFixed(2)} m`);
      last = { ...p, y };
    }
  }
  assert.ok(striped > 10, 'one way crosses a street');
});

test('nothing drawn stands in a way: no tree, bench, sign, wall or table', () => {
  const grid = new Grid(2);
  for (const T of tracks) for (const p of open(T)) grid.add([T, p, floor(p.x, p.z)], p.x - 0.3, p.z - 0.3, p.x + 0.3, p.z + 0.3);
  const check = (x, y, z) => { for (const [T, p, f] of grid.at(x, z)) assert.ok(Math.hypot(p.x - x, p.z - z) > 0.3 || y < f + 0.3 || y > f + 1.7, `${name(T, p)}: something at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`); };
  const split = (a, b, c) => {
    const x0 = Math.min(a[0], b[0], c[0]), x1 = Math.max(a[0], b[0], c[0]), z0 = Math.min(a[2], b[2], c[2]), z1 = Math.max(a[2], b[2], c[2]), size = Math.max(x1 - x0, z1 - z0, Math.abs(a[1] - b[1]), Math.abs(a[1] - c[1]), Math.abs(b[1] - c[1]));
    if (Math.min(a[1], b[1], c[1]) > 8 || size < 4 && !grid.at((x0 + x1) / 2, (z0 + z1) / 2).length && ![[x0, z0], [x1, z0], [x0, z1], [x1, z1]].some(q => grid.at(...q).length)) return;
    if (size < 0.3) return check(...a);
    const long = [[a, b, c], [b, c, a], [c, a, b]].sort((p, q) => Math.hypot(...p[0].map((v, i) => v - p[1][i])) < Math.hypot(...q[0].map((v, i) => v - q[1][i])) ? 1 : -1)[0], [p, q, r] = long, m = p.map((v, i) => (v + q[i]) / 2);
    split(p, m, r); split(m, q, r);
  };
  for (const o of [world.landmarks.group, world.signs.group, world.trees.group, ...world.props.group.children.filter(c => /benches|lamps/.test(c.name))]) triangles(o, (ax, ay, az, bx, by, bz, cx, cy, cz) => { if (Math.abs(ax) < 400 && Math.abs(az) < 480) split([ax, ay, az], [bx, by, bz], [cx, cy, cz]); });
  for (const T of tracks) for (const p of open(T)) for (const [x, z] of STATIONS) assert.ok(Math.hypot(p.x - x, p.z - z) > 1, `${name(T, p)}: a petitioner`);
});

test('the ways follow the walks and plazas', () => {
  const paved = data.areas.filter(a => a.k === 'paving').map(a => toPts(a.rings[0])).concat(ground.plazas.filter(p => p.hard).map(p => p.ring)), walks = data.paths.filter(p => p.k !== 'road').map(p => [toPts(p.p), Math.max(p.w, 3.2) / 2 + 0.6]);
  const on = (x, z) => streets.find(x, z) || paved.some(r => inside([r], x, z)) || walks.some(([pts, half]) => pts.some((p, i) => i && closest(x, z, ...pts[i - 1], ...p)[2] < half * half));
  for (const T of tracks) { const pts = open(T).filter((_, i) => i % 4 === 0), share = pts.filter(p => on(p.x, p.z)).length / pts.length; assert.ok(share > 0.88, `${T.mode} ${tracks.indexOf(T)}: ${(share * 100).toFixed(0)}% on walks`); }
});

test('nobody meets anybody else in the whole period', () => {
  const still = [...GROUPS.flatMap(groupPlaces)];
  for (let t = 0; t < PERIOD; t += 0.5) {
    const now = tracks.map(T => locate(T, t)).map((p, i) => ({ ...p, bike: tracks[i].mode === 'bike' })).filter(p => !p.inside);
    now.forEach((a, i) => {
      for (const b of now.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.85, `${t} s at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
      for (const b of still) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.8, `a talking group at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
    });
  }
});

// The squares of the planner: 60 m along the campus grid, from S 4th St to S 10th St and from E San Fernando St to E San Salvador St.
test('every part of campus with walks sees people', () => {
  const COLS = 11, ROWS = 9, square = (x, z) => { const i = Math.floor((0.8585 * x - 0.5128 * z + 318) / 60), j = Math.floor((0.5128 * x + 0.8585 * z + 272) / 60); return i >= 0 && j >= 0 && i < COLS && j < ROWS ? j * COLS + i : -1; };
  const seen = Array.from({ length: COLS * ROWS }, () => new Set()), open = new Array(COLS * ROWS).fill(0), visit = (who, p) => { const q = square(p.x, p.z); if (q >= 0) seen[q].add(who); };
  tracks.forEach((T, i) => { for (let t = 0; t < T.time; t += 1) { const p = locate(T, t); if (!p.inside) visit(i, p); } });
  [...GROUPS.flatMap(groupPlaces), ...takeSeats(seats, floor)].forEach((p, i) => visit(`still ${i}`, p));
  for (const p of data.paths) if (p.k === 'path') toPts(p.p).forEach(([x, z], i, all) => { // metres of walks
    if (!i) return;
    const [a, b] = all[i - 1], L = Math.hypot(x - a, z - b);
    for (let d = 0.5; d < L; d++) { const px = a + (x - a) * d / L, pz = b + (z - b) * d / L, q = square(px, pz); if (q >= 0 && !buildings.grid.at(px, pz).some(b => inside(b.collide || b.rings, px, pz))) open[q]++; }
  });
  const empty = open.flatMap((m, q) => (m > 60 && !seen[q].size ? [`column ${q % COLS}, row ${Math.floor(q / COLS)}: ${m} m of walks`] : []));
  assert.deepEqual(empty, []);
  assert.ok(seen.filter(s => s.size).length >= 90 && seen.filter(s => s.size > 1).length >= 60, `${seen.filter(s => s.size).length} squares with people, ${seen.filter(s => s.size > 1).length} with more than one`);
});

test('people who are often together do not look the same', () => {
  const { people } = createStudents({ crowd: crowd(), seats, floor }), friends = company(people);
  people.forEach((p, i) => {
    for (const o of people.slice(0, i)) {
      const same = likeness(p.person.outfit, o.person.outfit); // 8 is the same in everything, 3 the same top alone
      assert.ok(same < 8, `${i} and ${o.id} wear the same`);
      if (friends[i].includes(o)) assert.ok(same < (p.T || o.T ? 5 : 3), `${i} and ${o.id} are often together: ${same}`);
    }
    if (p.group) assert.equal(friends[i].filter(o => o.group === p.group).length, p.group.n - 1);
  });
  assert.ok(people.every((p, i) => !p.seat || friends[i].some(o => o.seat)), 'nobody sits alone');
  for (const k of ['skin', 'hair', 'top', 'pants', 'backpack']) assert.ok(new Set(people.map(p => p.person.outfit[k])).size >= 4, k);
});

test('people move smoothly: no jumps, no spinning', () => {
  for (const T of tracks) for (let t = 0, last = null; t < T.time; t += 0.1) {
    const p = locate(T, t);
    if (last && !p.inside && !last.inside) {
      assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < T.speed * 0.1 + 0.05, `${name(T, p)}: a jump`);
      const turn = Math.abs(Math.atan2(Math.sin(p.yaw - last.yaw), Math.cos(p.yaw - last.yaw)));
      assert.ok(turn < 0.6, `${name(T, p)}: turned ${turn.toFixed(2)} in 0.1 s`);
    }
    last = p;
  }
});

test('a student does not walk into a player, passes when there is room, and gets back on time', () => {
  for (const [i, T] of tracks.entries()) {
    const s = createStudents({ crowd: crowd(), seats: null, floor }), me = s.people[i], mid = T.pts[Math.floor(T.pts.length * 0.22)];
    let t = (T.at[Math.floor(T.pts.length * 0.22)] - 8 * T.speed) / T.speed - T.start;
    const player = { x: mid.x, y: floor(mid.x, mid.z), z: mid.z };
    let near = 9;
    for (let k = 0; k < 30 * 40; k++) { s.update(1 / 30, t += 1 / 30, player, false); if (me.shown) near = Math.min(near, Math.hypot(me.x - player.x, me.z - player.z)); }
    assert.ok(near > 0.55 && near < 3.5, `${T.mode} ${i} came as near as ${near.toFixed(2)} m`);
    const lag = me.lag;
    // ten minutes: somebody who is late may walk behind a slower student for a while
    for (let k = 0; k < 30 * 600 && me.lag; k++) s.update(1 / 30, t += 1 / 30, { x: mid.x + 30, y: 0, z: mid.z + 30 }, false);
    assert.ok(me.lag === 0, `${T.mode} ${i}: ${lag.toFixed(1)} s late, still ${me.lag.toFixed(1)} s`);
  }
});

test('every group of benches has a free place beside the students', () => {
  const s = createStudents({ crowd: crowd(), seats, floor });
  s.update(1 / 60, 0, away, false);
  for (const group of new Set(seats.list.map(q => q.group))) assert.ok(seats.spots.some(p => p.seat.group === group && !p.by), group);
});

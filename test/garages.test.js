// The walkable parking garages: the way of the cars from the street to the roof and back, the stairs, the open edges, the
// parked cars, and every spot that a person can reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeHeightField } from '../src/terrain.js';
import { buildBuildings } from '../src/buildings.js';
import { LANDMARKS, buildLandmarks } from '../src/landmarks/index.js';
import { inside, closest } from '../src/geom.js';

const data = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const { heightAt } = makeHeightField(data.terrain);
const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS)));
const landmarks = buildLandmarks(buildings.records, heightAt, buildings.grid);
landmarks.group.updateMatrixWorld(true);
const floor = (x, z, y) => Math.max(heightAt(x, z), landmarks.floorAt(x, z, y));
const R = 0.38, STEP = 0.5; // player radius; the highest step a player may meet
const campus = { xz: (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], uv: (x, z) => [0.8585 * x - 0.5128 * z, 0.5128 * x + 0.8585 * z] };

// The same rules as collide() in src/player.js: building outlines first, then the landmarks' own blocks.
function collide(pos) {
  const near = new Set([[R, R], [-R, R], [R, -R], [-R, -R]].flatMap(([a, b]) => buildings.grid.at(pos.x + a, pos.z + b)));
  for (const b of near) {
    if (pos.y > b.top - 0.2 || pos.y + 1.8 < b.base - 2) continue;
    const rings = b.collide || b.rings;
    let best = null;
    for (const r of rings) r.forEach((p, i) => { const c = closest(pos.x, pos.z, ...p, ...r[(i + 1) % r.length]); if (!best || c[2] < best[2]) best = c; });
    if (!best) continue;
    const d = Math.sqrt(best[2]), into = inside(rings, pos.x, pos.z);
    if (!into && d >= R) continue;
    const k = (into ? -R : R) / (d || 1);
    pos.x = best[0] + (pos.x - best[0]) * k; pos.z = best[1] + (pos.z - best[1]) * k;
  }
  landmarks.resolveCollision(pos, R);
}

// Walks through world points like the player does. Returns the last place, the highest step up and down, and whether it arrived.
function walk(points, y, speed, dt) {
  collide({ x: 1e5, y: 0, z: 1e5 }); // away from every landmark: forgets the walk before
  const p = { x: points[0][0], y: 0, z: points[0][1] };
  p.y = floor(p.x, p.z, y ?? heightAt(p.x, p.z));
  let vy = 0, up = 0, drop = 0;
  for (const [gx, gz] of points.slice(1)) {
    for (let still = 0, last = Infinity, n = 0; ; n++) {
      const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.3) break;
      still = d > last - 0.01 ? still + 1 : 0; last = d;
      if (still > 25 || n > 4000) return { arrived: false, p, up, drop };
      const x0 = p.x, z0 = p.z, y0 = p.y, m = Math.min(d, speed * dt);
      p.x += dx / d * m; p.z += dz / d * m;
      collide(p);
      const g = floor(p.x, p.z, p.y);
      drop = Math.max(drop, p.y - g);
      vy -= 16 * dt; p.y += vy * dt;
      if (p.y <= g || (p.y - g < 0.45 && vy <= 0)) { p.y = g; vy = 0; }
      const room = landmarks.ceilAt(p.x, p.z, p.y) - g;
      if (room < 1.85 && room < landmarks.ceilAt(x0, z0, p.y) - floor(x0, z0, p.y)) { p.x = x0; p.z = z0; p.y = y0; }
      up = Math.max(up, p.y - y0);
    }
  }
  return { arrived: true, p, up, drop };
}

// Everywhere a person can go from one place, in steps of half a metre: Map of "i,j,height in half metres" to [u, v, y, headroom].
// falls: places where one step ends more than a step lower.
function explore(frame, [u0, u1, v0, v1], start, hooks) {
  const D = 0.5, seen = new Map(), falls = [], ground = (x, z, y) => Math.max(heightAt(x, z), hooks.floorAt(x, z, y));
  const visit = (i, j, y) => {
    const u = i * D, v = j * D, [x, z] = frame.xz(u, v), p = { x, y, z };
    hooks.resolveCollision({ x: 1e5, y: 0, z: 1e5 }, R); hooks.resolveCollision(p, R);
    if (Math.hypot(p.x - x, p.z - z) > 0.02) return null; // a wall, a car
    const h = ground(x, z, y), room = hooks.ceilAt(x, z, h) - h;
    return room < 1.85 ? null : [u, v, h, room];
  };
  const todo = [], add = (i, j, here) => { const key = `${i},${j},${Math.round(here[2] / D)}`; if (!seen.has(key)) { seen.set(key, here); todo.push([i, j, here[2]]); } };
  const [i, j] = start.map(c => Math.round(c / D)); add(i, j, visit(i, j, heightAt(...frame.xz(...start)) + 0.3));
  while (todo.length) {
    const [i, j, y] = todo.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = (i + a) * D, v = (j + b) * D;
      if (u < u0 || u > u1 || v < v0 || v > v1) continue;
      const here = visit(i + a, j + b, y);
      if (!here) continue;
      if (here[2] < y - 0.65) falls.push([u, v, y, here[2]]); else add(i + a, j + b, here);
    }
  }
  return { seen, falls };
}

// The drawn triangles of a garage in its own frame, [u, y, v] each, sorted into squares of 4 m.
function shapes(object, frame) {
  const cells = new Map(), P = new THREE.Vector3();
  object.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const a = o.geometry.attributes.position, n = o.geometry.index;
    for (let i = 0; i < (n ? n.count : a.count); i += 3) {
      const t = [0, 1, 2].map(k => { P.fromBufferAttribute(a, n ? n.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); const [u, v] = frame.uv(P.x, P.z); return new THREE.Vector3(u, P.y, v); });
      const lo = k => Math.floor(Math.min(...t.map(p => p.getComponent(k))) / 4), hi = k => Math.floor(Math.max(...t.map(p => p.getComponent(k))) / 4);
      for (let a = lo(0); a <= hi(0); a++) for (let b = lo(2); b <= hi(2); b++) { const key = `${a},${b}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(t); }
    }
  });
  return (u, v) => cells.get(`${Math.floor(u / 4)},${Math.floor(v / 4)}`) || [];
}
const hit = new THREE.Vector3(), ray = new THREE.Ray();
const meets = (from, to, [a, b, c]) => { // does the line from one point to another go through the triangle?
  ray.origin.copy(from); ray.direction.copy(to).sub(from);
  const length = ray.direction.length(); ray.direction.divideScalar(length || 1);
  return ray.intersectTriangle(a, b, c, false, hit) !== null && hit.distanceTo(from) < length;
};
const apart = (a, b) => a.some((p, i) => { // two outlines
  const q = a[(i + 1) % a.length], along = r => r.map(c => c[0] * (q[1] - p[1]) - c[1] * (q[0] - p[0])), A = along(a), B = along(b);
  return Math.max(...B) <= Math.min(...A) || Math.min(...B) >= Math.max(...A);
});

const along = (s, table) => { // straight lines between s, height, s, height ...
  let i = 2; while (i < table.length - 2 && s > table[i]) i += 2;
  return table[i - 1] + (table[i + 1] - table[i - 1]) * (s - table[i - 2]) / (table[i] - table[i - 2]);
};
const tower = (u0, u1, v0, v1) => [[u1, v0], [u1, v1], [u0, v1], [u0, v0]]; // once round a stair: up along v0, back along v1
const turns = (n, once) => Array.from({ length: n }, () => once).flat();
// North Parking Garage: up half a turn, then over the end of the deck and on, on the measured middle of the ramp.
const EAST = [[236.2, -353.6], [237.4, -358], [240.5, -362.4], [242.6, -368.3], [240.6, -374], [236, -377]], WEST = EAST.map(([u, v]) => [471 - u, -736.6 - v]);
const spiral = n => Array.from({ length: n }, (_, i) => [...(i % 2 ? WEST : EAST)].reverse().concat(i < n - 1 ? [] : [[i % 2 ? 235 : 236.5, i % 2 ? -388 : -349]])).flat();
const shaft = (n, u0, u1, v0, v1) => turns(n, [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]); // up along u0, back along u1
const SCG = buildings.records.find(r => r.id === 'w956530357').base, EAST_OF = [0.8606572863, 0.5091846772]; // South Campus Garage: its zero and its frame
const GARAGES = [
  {
    name: 'South Parking Garage', id: 'w25774762', frame: campus, roof: 15.2, area: [-156.3, -25.3, 172.7, 259.5], street: [-57.5, 264],
    decks: (u, v) => [0, 3, 6, 9, 12].map(d => (v < 216 ? along(u, [-156.65, 12.24, -145, 12.24, -135.8, 12.17, -41, 13.67, -24.95, 13.67]) : along(u, [-156.65, 15.27, -141.5, 15.27, -49.5, 13.67, -24.95, 13.67])) - d),
    // [axis, place, outward, from, to, openings]: the line that nobody may cross; an opening [from, to, true] is only on the ground
    edges: [['u', 172.35, -1, -155, -26, [[-142, -139], [-47.5, -44]]], ['u', 259.85, 1, -155, -26, [[-142, -139], [-61, -54, true], [-47.5, -44]]], ['v', -156.65, -1, 173, 259, []], ['v', -24.95, 1, 177.5, 259, []],
      ['u', 216, 1, -140, -46, []], ['u', 216, -1, -140, -46, []]],
    ways: { // from the street to the roof
      'San Salvador Street gate': [[-57.5, 268], [-57.5, 253], ...turns(4, [[-140, 252], [-146.5, 246], [-146.5, 214], [-140, 208.4], [-42, 208.4], [-34.5, 214], [-34.5, 246], [-42, 252]]), [-140, 252], [-148, 246]],
      'drive at the north-east corner': [[-12, 174.6], [-27, 174.8], [-34.5, 180], [-34.5, 246], [-42, 252], ...turns(4, [[-140, 252], [-146.5, 246], [-146.5, 214], [-140, 208.4], [-42, 208.4], [-34.5, 214], [-34.5, 246], [-42, 252]]), [-140, 252], [-148, 246]],
    },
    stairs: { // the way up and the height at its end
      'north-east stair, from the walk outside': [[[-46.2, 166.3], [-46.2, 169.5], ...turns(3, tower(-46.2, -41.05, 169.5, 171.4)), ...tower(-46.2, -41.05, 169.5, 171.4).slice(0, 3), [-46, 171.4], [-46, 175]], 13.59],
      'north-west stair, from the walk outside': [[[-140.6, 166.3], [-140.6, 169.5], ...turns(3, tower(-140.6, -135.85, 169.5, 171.4)), ...tower(-140.6, -135.85, 169.5, 171.4).slice(0, 3), [-140.6, 171.4], [-140.6, 175]], 12.2],
      'south-east stair, from the lowest deck': [[[-45.9, 256], [-46.05, 260.9], [-46.1, 263], ...turns(3, tower(-46.1, -41.05, 263, 260.9)), ...tower(-46.1, -41.05, 263, 260.9).slice(0, 3), [-46, 260.9], [-46, 257]], 13.67],
      'south-west stair, from the lowest deck': [[[-140.5, 256], [-140.6, 260.9], [-140.6, 263], ...turns(3, tower(-140.6, -135.85, 263, 260.9)), ...tower(-140.6, -135.85, 263, 260.9).slice(0, 3), [-140.6, 260.9], [-140.6, 257]], 15.25],
    },
  },
  {
    name: 'North Parking Garage', id: 'r13509190', frame: campus, roof: 16, area: [230.4, 307.2, -435.4, -300.4], street: [242, -442],
    decks: (u, v) => (u > 303 && (v < -430 || v > -305.4) || u < 247.8 && v > -384.5 && v < -352 ? [] : [16, 12.9, 9.8, 6.7, 3.6]),
    edges: [['u', -436.4, -1, 232, 302, []], ['u', -299.6, 1, 232, 302, []], ['v', 229.8, -1, -434, -384, []], ['v', 229.8, -1, -352, -301, []], ['v', 308.05, 1, -429, -306, [[-404.5, -402], [-333.5, -331]]],
      ['v', 247.5, -1, -377, -359.5, []], ['u', -430.8, -1, 304, 307, []], ['u', -304.6, 1, 304, 307, []]],
    ways: {
      'exit on Elizabeth Street': [[242, -445], [242, -430], [236.5, -388], ...spiral(5)],
      'entry on San Fernando Street': [[234.5, -291], [234.5, -306], [250.9, -306.5], [250.9, -388], [236.5, -388], ...spiral(5)],
    },
    stairs: {
      'north stair on 10th Street': [[[314, -403.8], [310.4, -403.6], ...shaft(5, 310.4, 308.95, -403.3, -408.3), [306, -403.3], [300.5, -403.3]], 16],
      'south stair on 10th Street': [[[314, -332], [310.4, -332.2], ...shaft(5, 310.4, 308.95, -332.4, -327.6), [306, -332.4], [300.5, -332.4]], 16],
    },
  },
  {
    name: 'South Campus Garage', id: 'w956530357', roof: 9.9 + SCG, area: [0.7, 93.8, 0.7, 110.3], street: [55, 113],
    frame: { xz: (u, v) => [1330.6 + EAST_OF[0] * u + EAST_OF[1] * v, 1572.7 - EAST_OF[1] * u + EAST_OF[0] * v], uv: (x, z) => [EAST_OF[0] * (x - 1330.6) - EAST_OF[1] * (z - 1572.7), EAST_OF[1] * (x - 1330.6) + EAST_OF[0] * (z - 1572.7)] },
    decks: (u, v) => (u < 5.7 && (v < 6 || v > 105) || u > 88.8 && v > 105.5 ? [] : [9.9, 6.75, 3.6, along(v, [0, 0.04, 40, 0.05, 60, 0.08, 87.2, 0.14, 111, 0.25])].map(y => y + SCG)),
    edges: [['u', 0, -1, 15, 93, []], ['u', 111, 1, 15, 87, [[38.4, 55.4, true]]], ['v', 0, -1, 7.5, 104, [[47, 57, true]]], ['v', 94.45, 1, 88, 104, []], ['v', 94.45, 1, 61, 82, []]],
    ways: {
      'Alma Avenue': [[42.5, 117], [42.5, 100], [84, 99.7], [84, 85], [98, 84.9], [98, 48.5], [98, 10], [91, 9.7], [84, 9.7], [84, 48], [84, 54], [98, 54], [98, 20], [90, 12], [84, 9.7]],
      'portal on 10th Street': [[-8, 55], [9, 55], [9, 45.1], [84, 45.1], [84, 85], [98, 84.9], [98, 10], [91, 9.7], [84, 9.7], [84, 54], [98, 54], [98, 20], [90, 12], [84, 9.7]],
      'south end of the ramp wing': [[98.5, 95], [98.5, 84], [98, 48.5], [84, 48.5], [84, 85], [98, 84.9], [98, 60], [98, 20], [90, 12], [84, 9.7]],
    },
    stairs: {
      'north-west stair, from the door on the north side': [[[7.6, -4], [7.6, 2], [7.6, 5.05], [1.6, 5.05], ...turns(3, [[1.6, 0.8], [4, 0.8], [4, 5.05], [1.6, 5.05]]).slice(0, -1), [9, 5.05], [9.5, 8]], 9.9 + SCG],
      'south-west stair, from the door on the south side': [[[7.6, 115], [7.6, 109], [7.6, 105.95], [1.6, 105.95], ...turns(3, [[1.6, 110.2], [4, 110.2], [4, 105.95], [1.6, 105.95]]).slice(0, -1), [9, 105.95], [9.5, 103]], 9.9 + SCG],
    },
  },
];

for (const g of GARAGES) {
  const xz = pts => pts.map(p => g.frame.xz(...p)), object = landmarks.group.getObjectByName(`landmark:${g.id}`), hooks = object.userData;
  const where = p => [...g.frame.uv(p.x, p.z), p.y].map(c => c.toFixed(1)).join(', ');
  const climb = (label, way, top) => test(`${g.name}: ${label}, up and down`, () => {
    for (const [mode, speed, dt] of [['walking', 3.0, 1 / 30], ['sprinting', 6.5, 1 / 60], ['on a bike', 7.5, 1 / 60]]) {
      const pts = xz(way), start = g.decks(...way[0]).at(-1) + 0.3, up = walk(pts, Math.max(start, heightAt(...pts[0])), speed, dt);
      assert.ok(up.arrived, `${mode} up: stopped at ${where(up.p)}`);
      assert.ok(Math.abs(up.p.y - top) < 0.12, `${mode} up: ends at ${up.p.y.toFixed(2)}, not ${top}`);
      assert.ok(up.up <= STEP && up.drop <= STEP + 0.1, `${mode} up: a step of ${up.up.toFixed(2)} m, a drop of ${up.drop.toFixed(2)} m`);
      const down = walk([...pts].reverse(), up.p.y, speed, dt), low = floor(...pts[0], start);
      assert.ok(down.arrived, `${mode} down: stopped at ${where(down.p)}`);
      assert.ok(Math.abs(down.p.y - low) < 0.15, `${mode} down: ends at ${down.p.y.toFixed(2)}, not ${low.toFixed(2)}`);
      assert.ok(down.up <= STEP && down.drop <= STEP + 0.1, `${mode} down: a step of ${down.up.toFixed(2)} m, a drop of ${down.drop.toFixed(2)} m`);
    }
  });
  for (const [name, way] of Object.entries(g.ways)) climb(`from the ${name} to the roof`, way, g.roof);
  for (const [name, [way, top]] of Object.entries(g.stairs)) climb(name, way, top);

  test(`${g.name}: every open edge blocks, on every deck`, () => {
    let tried = 0;
    for (const [axis, t, out, from, to, gaps] of g.edges) for (let s = from; s <= to; s += 2.9) {
      const at = d => (axis === 'u' ? [s, t + out * d] : [t + out * d, s]), [a, b] = xz([at(-1.2), at(2.5)]);
      for (const [k, y] of g.decks(...at(-1.2)).entries()) for (const [speed, dt] of [[4.6, 1 / 30], [22, 1 / 30]]) {
        if (gaps.some(([a, b, ground]) => s > a && s < b && (!ground || k === g.decks(...at(-1.2)).length - 1))) continue;
        const p = { x: a[0], y, z: a[1] }; hooks.resolveCollision({ x: 1e5, y: 0, z: 1e5 }, R); hooks.resolveCollision(p, R);
        if (Math.hypot(p.x - a[0], p.z - a[1]) > 0.02 || Math.abs(floor(a[0], a[1], y + 0.1) - y) > 0.1) continue; // a car stands here, or no deck
        const q = walk([a, b], y + 0.1, speed, dt); tried++;
        assert.ok(!q.arrived && Math.abs(q.p.y - y) < 1.2, `crossed at ${at(0)}, deck at ${y.toFixed(1)}, ${speed} m/s: now at ${where(q.p)}`);
      }
    }
    assert.ok(tried > 300, `${tried} tries`);
  });

  test(`${g.name}: each parked car stands on a deck, clear of walls, columns and other cars`, () => {
    const cars = [], near = shapes(object, g.frame), M = new THREE.Matrix4();
    object.traverse(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); const e = M.elements, [u, v] = g.frame.uv(e[12], e[14]), [a, b] = g.frame.uv(e[12] + e[8], e[14] + e[10]); cars.push({ u, v, y: e[13], du: a - u, dv: b - v }); } });
    assert.ok(cars.length > 100, `${cars.length} cars`);
    const corner = (c, a, b) => [c.u + c.du * a - c.dv * b, c.v + c.dv * a + c.du * b], ring = c => [[2.2, 0.9], [2.2, -0.9], [-2.2, -0.9], [-2.2, 0.9]].map(q => corner(c, ...q)), wrong = [];
    cars.forEach((c, i) => {
      const say = what => wrong.push(`${what} at ${c.u.toFixed(1)}, ${c.v.toFixed(1)}, ${c.y.toFixed(1)}`), outline = ring(c);
      for (const [u, v] of outline) if (!g.decks(u, v).some(y => Math.abs(y - c.y) < 0.12)) say('no deck');
      for (const d of cars.slice(i + 1)) if (Math.abs(c.y - d.y) < 1.4 && Math.hypot(c.u - d.u, c.v - d.v) < 5 && !apart(outline, ring(d)) && !apart(ring(d), outline)) say('two cars');
      const around = new Set([...outline, [c.u, c.v]].flatMap(q => near(...q)));
      const lines = [0.35, 0.8, 1.3].flatMap(h => { const p = outline.map(([u, v]) => new THREE.Vector3(u, c.y + h, v)); return [[p[0], p[1]], [p[1], p[2]], [p[2], p[3]], [p[3], p[0]], [p[0], p[2]], [p[1], p[3]]]; });
      if ([...around].some(t => lines.some(([p, q]) => meets(p, q, t)))) say('a wall or a column');
    });
    assert.deepEqual(wrong, []);
  });

  test(`${g.name}: a person can go everywhere, with room over the head, and nobody falls`, () => {
    const [u0, u1, v0, v1] = g.area, { seen, falls } = explore(g.frame, [u0 - 9, u1 + 9, v0 - 9, v1 + 9], g.street, hooks), all = [...seen.values()];
    assert.deepEqual(falls.filter(f => f[2] - f[3] > 1), []);
    const rooms = all.filter(p => p[0] > u0 && p[0] < u1 && p[1] > v0 && p[1] < v1), low = rooms.reduce((a, b) => (b[3] < a[3] ? b : a));
    assert.ok(low[3] >= 2, `${low[3].toFixed(2)} m of headroom at ${low.slice(0, 3)}`);
    const n = g.decks(u0 + 1, v0 + 1).length;
    for (let k = 0; k < n; k++) { // the free part of each deck is one piece with the street
      let free = 0, reached = 0;
      for (let i = Math.ceil(u0 * 2); i <= u1 * 2; i++) for (let j = Math.ceil(v0 * 2); j <= v1 * 2; j++) {
        const u = i / 2, v = j / 2, y = g.decks(u, v)[k], [x, z] = g.frame.xz(u, v), p = { x, y, z };
        if (y === undefined || y === null) continue;
        hooks.resolveCollision({ x: 1e5, y: 0, z: 1e5 }, R); hooks.resolveCollision(p, R);
        if (Math.hypot(p.x - x, p.z - z) > 0.02) continue;
        const h = floor(x, z, y + 0.1);
        assert.ok(Math.abs(h - y) < 0.12, `floor at ${h.toFixed(2)}, not ${y.toFixed(2)}, at ${u}, ${v}`);
        free++;
        if ([0, 1, -1].some(d => Math.abs((seen.get(`${i},${j},${Math.round(y * 2) + d}`)?.[2] ?? 99) - y) < 0.2)) reached++;
      }
      assert.ok(free > 1000 && reached > free * 0.97, `deck ${k}: ${reached} of ${free} free places can be reached`);
    }
  });

  test(`${g.name}: the floor that people feel is the one that is drawn`, () => {
    const near = shapes(object, g.frame), [u0, u1, v0, v1] = g.area, down = new THREE.Vector3(), up = new THREE.Vector3();
    for (let u = u0 + 1; u < u1; u += 6.3) for (let v = v0 + 1; v < v1; v += 5.7) for (const y of g.decks(u, v)) {
      if (y === undefined || y === null) continue;
      up.set(u, y + 0.2, v); down.set(u, y - 0.12, v);
      assert.ok(near(u, v).some(t => meets(up, down, t)), `nothing drawn at ${u.toFixed(1)}, ${v.toFixed(1)}, ${y.toFixed(1)}`);
    }
  });
}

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

// Walks through world points like the player does. Returns the last height, the highest step up and down, and whether it arrived.
function walk(points, y, speed = 4.6, dt = 1 / 30) {
  collide({ x: 1e5, y: 0, z: 1e5 }); // away from every landmark: forgets the walk before
  const p = { x: points[0][0], y: 0, z: points[0][1] };
  p.y = floor(p.x, p.z, y ?? heightAt(p.x, p.z));
  let vy = 0, up = 0, drop = 0;
  for (const [gx, gz] of points.slice(1)) {
    for (let still = 0, last = Infinity, n = 0; ; n++) {
      const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.3) break;
      still = d > last - 0.01 ? still + 1 : 0; last = d;
      if (still > 25 || n > 2000) return { arrived: false, y: p.y, up, drop };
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
  return { arrived: true, y: p.y, up, drop };
}

const meshOf = id => landmarks.group.children.find(o => o.name === `landmark:${id}`);
const at = (id, pts) => pts.map(([u, v]) => { const p = meshOf(id).localToWorld(new THREE.Vector3(u, 0, v)); return [p.x, p.z]; });
const EC = 'w25774723';

// [name, landmark, way up in the model's own metres, height of the last point above the model's zero]
const STAIRS = [
  ['Event Center, north entrance', EC, [[-78, -12.3], [-73, -12.3], [-62, -12.3], [-59, -20], [-41, -23], [-33, -23], [-30.7, -20]], 6.37],
  ['Event Center, south entrance', EC, [[-78, 21.2], [-73, 21.2], [-59, 21.2], [-50, 21.2], [-40, 23.7], [-30.7, 23.7]], 6.37],
  ['Event Center, across the upper deck to the rotunda terrace', EC, [[-78, 21.2], [-59, 21.2], [-40, 23.7], [-30.7, 20], [-30.7, -20], [-33, -23], [-41, -23], [-59, -20], [-58, -14]], 4.25],
];

for (const [name, id, way, height] of STAIRS) test(`${name}: up and down`, () => {
  const pts = at(id, way), top = meshOf(id).position.y + height;
  for (const [mode, speed, dt] of [['walking', 4.6, 1 / 30], ['sprinting', 9.5, 1 / 30], ['on a bike', 14.5, 1 / 60]]) {
    const up = walk(pts, undefined, speed, dt);
    assert.ok(up.arrived, `${mode} up: stopped at height ${up.y.toFixed(2)}`);
    assert.ok(Math.abs(up.y - top) < 0.12, `${mode} up: ends at ${up.y.toFixed(2)}, not ${top.toFixed(2)}`);
    assert.ok(up.up <= STEP, `${mode} up: a step of ${up.up.toFixed(2)} m`);
    const down = walk([...pts].reverse(), top + 0.05, speed, dt);
    assert.ok(down.arrived, `${mode} down: stopped at height ${down.y.toFixed(2)}`);
    assert.ok(down.y < heightAt(...pts[0]) + 0.35, `${mode} down: ends at ${down.y.toFixed(2)}, above the ground`);
    assert.ok(down.drop <= STEP + 0.1, `${mode} down: a drop of ${down.drop.toFixed(2)} m`);
  }
  // The floor is where the model draws it.
  const [x, z] = pts.at(-1), ray = new THREE.Raycaster(new THREE.Vector3(x, top + 1, z), new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObject(meshOf(id))[0];
  assert.ok(hit && Math.abs(hit.point.y - top) < 0.1, `drawn surface at ${hit?.point.y.toFixed(2)}, floor at ${top.toFixed(2)}`);
});

// [name, landmark, from, toward, height of the start above the model's zero]
const WALLS = [
  ['Event Center, wall beside the north stairs', EC, [-67, -12], [-67, -20], 2.6],
  ['Event Center, wall beside the south stairs', EC, [-66, 21], [-66, 12], 3.4],
  ['Event Center, north terrace from the ground', EC, [-55, -34], [-55, -26], 0],
  ['Event Center, box office from the ground', EC, [-66, 37], [-66, 30], 0],
  ['Event Center, pylon', EC, [-78, -7.3], [-68, -7.3], 0],
  ['Event Center, closed doors on the upper deck', EC, [-30.7, 0], [-24, 0], 6.7],
  ['Event Center, railing over the Sport Club roof', EC, [-31, 5], [-38, 5], 6.7],
  ['Event Center, railing of the north terrace', EC, [-55, -26], [-55, -33], 4.6],
  ['Event Center, railing of the south terrace', EC, [-40, 30], [-40, 36], 6.7],
];

test('walls, railings, columns and closed doors beside the stairs still block', () => {
  for (const [name, id, from, to, height] of WALLS) for (const [speed, dt] of [[4.6, 1 / 30], [22, id === EC ? 1 / 60 : 1 / 30]])
    assert.equal(walk(at(id, [from, to]), meshOf(id).position.y + height, speed, dt).arrived, false, `${name} at ${speed} m/s`);
});

test('a player far from every landmark gets a quick answer', () => {
  assert.equal(landmarks.floorAt(5000, 5000, 0), -Infinity);
  assert.equal(landmarks.ceilAt(5000, 5000, 0), Infinity);
});

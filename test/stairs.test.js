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
    for (let still = 0, last = Infinity; ;) {
      const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.3) break;
      still = d > last - 0.01 ? still + 1 : 0; last = d;
      if (still > 25) return { arrived: false, y: p.y, up, drop };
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
  ['Event Center, north entrance', EC, [[-78, -22], [-72, -22], [-57, -22], [-49, -22], [-43, -22], [-33, -22], [-30, -20]], 7.64],
  ['Event Center, south entrance', EC, [[-64, 22], [-59, 22.2], [-44, 22.2], [-41, 22.2], [-33, 22.2], [-29, 22]], 7.64],
  ['Event Center, across the upper deck and the rotunda terrace', EC, [[-64, 22.2], [-30, 22.2], [-32, 10], [-32, -10], [-30, -22], [-50, -22], [-55, -19], [-55, -15.5], [-58, -12]], 5.04],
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
  ['Event Center, wall north of the stairs', EC, [-65, -27.5], [-65, -33], 2.9],
  ['Event Center, wall south of the stairs', EC, [-60, -19.5], [-60, -12], 4.2],
  ['Event Center, handrail', EC, [-65, -25], [-65, -22.5], 2.9],
  ['Event Center, stairs from outside', EC, [-60, -36], [-60, -25], 0],
  ['Event Center, pylon', EC, [-68, -11], [-68, -20], 0],
  ['Event Center, closed doors on the upper deck', EC, [-32, 0], [-26, 0], 7.7],
  ['Event Center, railing over the Sport Club roof', EC, [-33, 5], [-40, 5], 7.7],
  ['Event Center, railing at the north corner', EC, [-27, -28], [-20, -28], 7.7],
  ['Event Center, railing at the south corner', EC, [-27, 22], [-20, 22], 7.7],
];

test('walls, railings, columns and closed doors beside the stairs still block', () => {
  for (const [name, id, from, to, height] of WALLS) for (const [speed, dt] of [[4.6, 1 / 30], [22, 1 / 30]])
    assert.equal(walk(at(id, [from, to]), meshOf(id).position.y + height, speed, dt).arrived, false, `${name} at ${speed} m/s`);
});

test('a player far from every landmark gets a quick answer', () => {
  assert.equal(landmarks.floorAt(5000, 5000, 0), -Infinity);
  assert.equal(landmarks.ceilAt(5000, 5000, 0), Infinity);
});

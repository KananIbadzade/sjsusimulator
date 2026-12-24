import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, triangles } from './world.js';
import { inside, toPts } from '../src/geom.js';

const world = buildWorld(), { data, buildings, landmarks, trees, heightAt } = world, LOTS = ['lot-tenth-street', 'lot-corporation-yard', 'lot-administration'];
const cars = [];
landmarks.group.updateMatrixWorld(true);
for (const id of LOTS) landmarks.group.getObjectByName(`landmark:${id}`).traverse(o => {
  if (!o.isInstancedMesh) return;
  for (let i = 0; i < o.count; i++) { // the middle of the car and its long axis, in world metres
    const m = o.matrixWorld.clone().multiply(o.matrixWorld.clone().fromArray(o.instanceMatrix.array, i * 16)).elements;
    cars.push({ id, x: m[12], y: m[13], z: m[14], ax: m[8], az: m[10] });
  }
});
const corners = ({ x, z, ax, az }, long = 2.2, wide = 0.9) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [x + ax * a * long - az * b * wide, z + az * a * long + ax * b * wide]);

test('every parked car stands on the ground of a real car park, away from buildings', () => {
  assert.ok(cars.length > 90 && cars.length < 160, `${cars.length} cars`);
  const lots = data.areas.filter(a => a.lot).map(a => toPts(a.rings[0]));
  for (const c of cars) {
    assert.ok(Math.abs(c.y - heightAt(c.x, c.z)) < 0.05);
    for (const [x, z] of corners(c)) {
      assert.ok(lots.some(r => inside([r], x, z)), `${c.id}: outside the car park at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(!buildings.grid.at(x, z).some(b => inside(b.rings, x, z)), `${c.id}: in a building at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

test('nothing else stands in a parked car: no stair, wall or tree, and no second car', () => {
  const boxes = cars.map(c => corners(c)), hits = new Set();
  const near = new Map(), key = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4); // cars by squares of 4 m
  cars.forEach((c, i) => { for (const a of [-3, 0, 3]) for (const b of [-3, 0, 3]) { const k = key(c.x + a, c.z + b); if (!near.get(k)?.includes(i)) near.set(k, [...(near.get(k) || []), i]); } });
  const look = (what, x, y, z) => near.get(key(x, z))?.forEach(i => { const c = cars[i]; if (y > c.y + 0.3 && y < c.y + 1.4 && inside([boxes[i]], x, z)) hits.add(`${what} in ${c.id} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`); });
  for (const o of [...landmarks.group.children.filter(o => !LOTS.includes(o.name.replace('landmark:', ''))), trees.group]) triangles(o, (...p) => {
    for (const [i, j, k] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.34, 0.33, 0.33]]) look(o.name || 'tree', p[0] * i + p[3] * j + p[6] * k, p[1] * i + p[4] * j + p[7] * k, p[2] * i + p[5] * j + p[8] * k);
  });
  cars.forEach((c, i) => boxes.forEach((b, j) => { if (i < j && Math.hypot(c.x - cars[j].x, c.z - cars[j].z) < 5 && b.some(q => inside([boxes[i]], ...q))) hits.add(`two cars at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`); }));
  assert.deepEqual([...hits], []);
});

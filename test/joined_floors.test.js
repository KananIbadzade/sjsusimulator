import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld } from './world.js';

const { heightAt, landmarks, data, buildings } = buildWorld();
const world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];
const floor = (x, z, y = 9) => Math.max(heightAt(x, z), landmarks.floorAt(x, z, y));

test('the steps at the Science Building rise evenly from a flat landing, with no lawn over them', () => {
  const a = [-309.5, 17.9], b = [-324, 26.5], n = 580, ys = [];
  for (let i = 0; i <= n; i++) ys.push(floor(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 2));
  const jumps = ys.slice(1).map((y, i) => y - ys[i]).filter(d => Math.abs(d) > 0.09); // the floor of the walk itself is 8 cm thick
  assert.ok(jumps.length >= 3 && jumps.every(d => d > 0.1 && d < 0.2), `steps of ${jumps.map(d => d.toFixed(2))}`);
  assert.ok(Math.abs(Math.max(...jumps) - Math.min(...jumps)) < 0.03, 'all steps are equal');
});

test('the lower walk at Boccardo Business Center is level, and no old way of the map crosses the lawn beside it', () => {
  for (let v = -26; v < -4; v += 1) for (const u of [235.6, 238.6]) assert.ok(Math.abs(floor(...world(u, v), 0) + 1.3) < 0.2, `${floor(...world(u, v), 0)} at ${u}, ${v}`);
  for (const { p } of data.paths) for (let i = 0; i < p.length; i += 2) {
    const u = 0.8585 * p[i] - 0.5128 * p[i + 1], v = 0.5128 * p[i] + 0.8585 * p[i + 1];
    assert.ok(!(u > 228.5 && u < 234 && v > -23 && v < -8), `a way at ${u.toFixed(1)}, ${v.toFixed(1)}`);
  }
});

test('between the planter and the fence at Joe West Hall a wall stands along the whole edge', () => {
  const inWall = (x, z) => buildings.grid.at(x, z).some(({ collide = [] }) => collide.some(r => { let c = false; r.forEach(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; }); return c; }));
  for (let u = 197.2; u < 202; u += 0.3) assert.ok(inWall(...world(u, 187.9)), `open at u ${u.toFixed(1)}`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { planWalks, planFloor, layFloor, slabJobs, quick } from '../src/walks.js';
import { area, inside } from '../src/geom.js';

const FIELD = { x0: -50, z0: -50, sx: 3.1, sz: 3.1 };
const line = (id, ...pts) => ({ id, pts, half: 1.6, open: [false, false] });
function floor(lines, skip = () => false) {
  const plan = planWalks(lines, skip), polys = [], edges = [];
  layFloor(planFloor(plan, FIELD), FIELD, p => polys.push(p), (a, b) => edges.push([a, b]));
  return { plan, polys, edges, over: (x, z) => polys.filter(p => inside([p], x, z)).length, size: polys.reduce((s, p) => s + Math.abs(area(p)), 0) };
}

test('one straight walk is exactly as large as its line and width, with few triangles', () => {
  const { size, polys } = floor([line(0, [-20, 1], [20, 9])]);
  assert.ok(Math.abs(size - Math.hypot(40, 8) * 3.2) < 0.5, `${size} m2`);
  assert.ok(polys.length < 160, `${polys.length} pieces`);
});

test('two crossing walks are one floor: nothing lies twice, and the corners are round', () => {
  const { over, size } = floor([line(0, [-20, 0], [20, 0]), line(1, [0, -20], [0, 20])]);
  for (let x = -6.03; x < 6; x += 0.31) for (let z = -6.07; z < 6; z += 0.31) assert.ok(over(x, z) <= 1, `twice at ${x}, ${z}`);
  assert.equal(over(1.77, 1.79), 1, 'just outside the corner of both walks');
  assert.equal(over(2.9, 2.9), 0, 'the lawn');
  const cross = 2 * 40 * 3.2 - 3.2 ** 2, round = 4 * (1 - Math.PI / 4) * 1.2 ** 2;
  assert.ok(Math.abs(size - cross - round) < 0.4, `${size} m2, not ${cross + round}`);
});

test('two pieces of one straight walk join without a bump', () => {
  const { over } = floor([line(0, [-20, 0], [0, 0]), line(1, [0, 0], [20, 0])]);
  for (let x = -5; x < 5; x += 0.13) { assert.equal(over(x, 1.55), 1); assert.equal(over(x, 1.65), 0); }
});

test('a walk ends at a slanted plaza edge without a gap, and has no edge there', () => {
  const plaza = (x, z) => x + z > 10;
  const { over, edges } = floor([{ ...line(0, [-20, 0], [10, 0]), open: [false, true] }], plaza);
  for (let z = -1.5; z < 1.5; z += 0.17) { assert.equal(over(9.9 - z, z), 1, `gap at ${z}`); assert.equal(over(10.1 - z, z), 0); }
  assert.ok(edges.every(([a, b]) => (a[0] + b[0] + a[1] + b[1]) / 2 < 9.9), 'no low wall between walk and plaza');
});

test('slabs and joints stay on the paving, and only one walk keeps them at a crossing', () => {
  const lines = [line(0, [-20, 0], [20, 0]), line(1, [0, -10], [0, 10])], { plan } = floor(lines), slabs = [];
  for (const [, job] of slabJobs(lines, plan)) job((ring, tone) => {
    const [x, z] = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / 4);
    assert.ok(plan.paved(x, z), `off the walk at ${x}, ${z}`);
    if (tone) slabs.push(ring);
  });
  assert.ok(slabs.length > 40);
  for (let x = -1.53; x < 1.6; x += 0.3) for (let z = -1.51; z < 1.6; z += 0.3) assert.ok(slabs.filter(r => inside([r], x, z)).length <= 1);
});

test('quick gives the same answers as the slow question', () => {
  const slow = (x, z) => x * x + z * z < 100, fast = quick(slow);
  for (let x = -14; x < 14; x += 0.37) for (let z = -14; z < 14; z += 0.41) assert.equal(fast(x, z), slow(x, z));
});

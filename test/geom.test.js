import test from 'node:test';
import assert from 'node:assert/strict';
import { inside, insideOf, rng } from '../src/geom.js';

test('insideOf gives the same answer as inside, also on corners, on edges and with holes', () => {
  const r = rng(3);
  for (let k = 0; k < 60; k++) {
    const n = 3 + Math.floor(r() * 200), ring = (size, turn) => Array.from({ length: n }, (_, i) => { const a = turn * i / n * Math.PI * 2, d = size * (0.5 + r()); return [Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d)]; });
    const rings = k % 2 ? [ring(40, 1), ring(10, -1)] : [ring(40, 1)], quick = insideOf(rings);
    for (let q = 0; q < 2000; q++) { const x = (r() - 0.5) * 130, z = (r() - 0.5) * 130; assert.equal(quick(x, z), inside(rings, x, z)); }
    for (let x = -60; x <= 60; x += 3) for (let z = -60; z <= 60; z++) assert.equal(quick(x, z), inside(rings, x, z), `${x}, ${z}`);
  }
  assert.equal(insideOf([])(0, 0), false);
});

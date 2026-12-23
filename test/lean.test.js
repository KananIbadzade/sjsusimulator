import test from 'node:test';
import assert from 'node:assert/strict';
import { lean } from '../src/lean.js';
import { buildWorld } from './world.js';

const world = buildWorld(), groups = [world.buildings.group, world.landmarks.group];

test('packed shapes hold the same colours, lights and normals as before, in less memory', () => {
  const each = f => groups.forEach(g => g.traverse(o => { if (o.geometry) f(o.geometry); }));
  const size = () => { let n = 0; const seen = new Set(); each(g => { for (const a of [...Object.values(g.attributes), g.index]) { const d = a?.data || a; if (d && !seen.has(d)) { seen.add(d); n += d.array.byteLength; } } }); return n; };
  const before = new Map(), full = size();
  each(g => before.set(g, { ...g.attributes }));
  groups.forEach(lean);
  for (const [g, old] of before) {
    const n = g.attributes.position.count, step = Math.max(1, Math.floor(n / 400));
    assert.ok(g.boundingSphere.radius > 0);
    assert.equal(g.attributes.position, old.position, 'places stay exact');
    for (const [name, off] of [['normal', 0.006], ['color', 1e-5], ['aGlow', 1e-5]]) {
      if (!old[name]) continue;
      assert.equal(g.attributes[name].count, n);
      for (let i = 0; i < n; i += step) for (let k = 0; k < old[name].itemSize; k++) {
        const a = old[name].getComponent(i, k), b = g.attributes[name].getComponent(i, k);
        assert.ok(Math.abs(a - b) <= off, `${name}: ${a} became ${b}`); // also fails if a value lies outside 0 to 1
      }
    }
  }
  assert.ok(size() < full * 0.75, `${(size() / 1e6).toFixed(0)} of ${(full / 1e6).toFixed(0)} MB`);
});

test('the page lets go of a shape when the graphics chip has it', () => {
  const g = world.landmarks.group.children[0].geometry, buffers = [...Object.values(g.attributes), g.index].filter(Boolean).map(a => a.data || a);
  buffers.forEach(b => b.onUploadCallback());
  assert.ok(buffers.every(b => b.array === null));
  assert.ok(g.attributes.position.count > 0, 'the number of corners is still known');
});

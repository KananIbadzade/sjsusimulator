import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWorld, triangles } from './world.js';
import { makeHeightField, buildTerrain } from '../src/terrain.js';
import { inside } from '../src/geom.js';
import { palette } from '../src/look.js';
import { PLACES, PAVING, PLANTED, keptClear } from '../src/places.js';

const { terrain } = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));

test('a pit lies at its own level, and the terrain is open over it and at most 4.5 m past it', () => {
  const ring = [[108, -196], [124, -205], [130, -194], [114, -185]], field = makeHeightField(terrain, [{ ring, y: -3.7 }]), plain = makeHeightField(terrain, []);
  assert.equal(field.heightAt(119, -195), -3.7);
  assert.equal(field.heightAt(100, -195), plain.heightAt(100, -195));
  const drawn = [];
  triangles(buildTerrain(field, null), (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const t = [[ax, az], [bx, bz], [cx, cz]];
    if (t.every(([x, z]) => Math.abs(x - 119) < 40 && Math.abs(z + 195) < 40)) drawn.push(t);
  });
  const covered = (x, z) => drawn.some(t => inside([t], x, z));
  for (let x = 95; x < 143; x += 0.9) for (let z = -218; z < -172; z += 0.9) {
    const far = Math.min(...ring.map(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % 4], l = (bx - ax) ** 2 + (bz - az) ** 2, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); return Math.hypot(ax + (bx - ax) * k - x, az + (bz - az) * k - z); }));
    if (inside([ring], x, z)) assert.ok(!covered(x, z), `ground drawn in the pit at ${x}, ${z}`);
    else if (far > 4.5) assert.ok(covered(x, z), `hole in the ground at ${x}, ${z}`);
  }
});

test('the places have what they ask for', () => {
  const { ground, trees, props } = buildWorld(), last = (x, z) => PAVING.findLast(p => inside([p.ring], x, z));
  for (const { ring } of PAVING) for (const [x, z] of ring) assert.ok(Number.isFinite(x) && Number.isFinite(z));
  for (const { ring, color } of PAVING) {
    const [x, z] = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length);
    if (color !== palette.grass && inside([ring], x, z) && last(x, z).color === color) assert.ok(ground.blocked(x, z), `trees may grow on the paving at ${x}, ${z}`);
  }
  for (const [x, z] of props.benches) assert.ok(!keptClear(x, z), `bench at ${x}, ${z}`);
  const planted = PLANTED.map(([x, z]) => `${x.toFixed(2)},${z.toFixed(2)}`), found = new Set();
  for (const mesh of trees.group.children) for (let i = 0; i < mesh.count; i++) {
    const [x, z] = [mesh.instanceMatrix.array[i * 16 + 12], mesh.instanceMatrix.array[i * 16 + 14]], key = `${x.toFixed(2)},${z.toFixed(2)}`;
    if (planted.includes(key)) found.add(key); else assert.ok(!keptClear(x, z), `tree of the bake at ${key}`);
  }
  assert.equal(found.size, new Set(planted).size, 'a planted tree is missing');
  assert.equal(new Set(PLACES.map(p => p.name)).size, PLACES.length);
});

test('a surveyed palm inside `clear` goes, and the rest of its row stays', () => {
  const { trees } = buildWorld(), at = (x, z) => trees.group.children.some(m => Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array.subarray(i * 16 + 12, i * 16 + 15)).some(p => Math.hypot(p[0] - x, p[2] - z) < 0.1));
  assert.ok(!at(-26.77, -60.17), 'the palm in front of the arch');
  for (const [x, z] of [[-32.09, -69.33], [-21.44, -51]]) assert.ok(at(x, z), `its neighbour at ${x}, ${z}`);
});

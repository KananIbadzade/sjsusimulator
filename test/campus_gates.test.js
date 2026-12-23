import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { closest, inside } from '../src/geom.js';
import { lucasGate, bankGate, swensonGate, boyceGate } from '../src/landmarks/campus_gates.js';

const data = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const ctx = { THREE, heightAt: () => 0, paint: g => g, mergeGeometries, material: new THREE.MeshBasicMaterial() };
const world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];
// Each gate, its number of solid parts, and the middle of every way through it (campus frame).
const GATES = [
  ['Lucas', lucasGate, 2, [[303.2, 90.2], [303.2, 79.4], [303.2, 98]]],
  ['Bank', bankGate, 6, [[17.6, 254.4], [15.4, 250], [15.4, 241.2], [15.4, 232.4], [15.4, 221.5]]],
  ['Swenson', swensonGate, 2, [[-314.4, -18.2]]],
  ['Boyce', boyceGate, 4, [[214.8, -252.3], [208.15, -252.3], [221.45, -252.3], [204.5, -252.3]]],
];

for (const [name, build, solids, ways] of GATES) test(`${name} gate: small, open to walk through, clear of roads`, () => {
  const mesh = build(ctx), rings = mesh.userData.collide;
  assert.ok(mesh.geometry.attributes.position.count / 3 < 6000);
  assert.equal(rings.length, solids);
  const gap = ([x, z], r) => Math.min(...r.map((p, i) => Math.sqrt(closest(x, z, ...p, ...r[(i + 1) % r.length])[2])));
  for (const way of ways) for (const r of rings) {
    assert.ok(!inside([r], ...world(...way)) && gap(world(...way), r) > 0.6, `way at ${way}`);
  }
  for (const p of data.paths) if (p.k === 'road') for (let i = 0; i + 3 < p.p.length; i += 2) for (const r of rings) for (const q of r) {
    assert.ok(Math.sqrt(closest(...q, ...p.p.slice(i, i + 4))[2]) > p.w / 2, `corner ${q} in a road`);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import buildSRAC from '../src/landmarks/srac.js';

const data = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const raw = data.buildings.find(b => b.id === 'w1078136775');
const ring = [];
for (let i = 0; i < raw.rings[0].length; i += 2) ring.push([raw.rings[0][i], raw.rings[0][i + 1]]);
const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
const record = { id: raw.id, rings: [ring], base: 0, top: raw.h, h: raw.h, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };

const build = heightAt => buildSRAC({ THREE, building: record, heightAt, paint: g => g, mergeGeometries, material: new THREE.MeshBasicMaterial() });
// Campus-grid (u, v) to world, the same frame the builder uses (mesh rotation and position).
const frame = mesh => (u, v) => {
  const c = Math.cos(mesh.rotation.y), s = Math.sin(mesh.rotation.y);
  return [mesh.position.x + u * c + v * s, mesh.position.z - u * s + v * c];
};

test('the whole deck around the pools is walkable, including the connector by the east pool', () => {
  const mesh = build(() => 0), at = frame(mesh), { floorAt } = mesh.userData;
  const deck = floorAt(...at(20, 36));
  assert.ok(Number.isFinite(deck));
  for (const [u, v] of [[56, 16], [45, 15], [57, 20], [59, -10], [92, 4], [-15, 30]]) assert.equal(floorAt(...at(u, v)), deck, `${u}, ${v}`);
  for (const [u, v] of [[-17, 17], [50, 10], [70, 40]]) assert.equal(floorAt(...at(u, v)), -Infinity, `${u}, ${v} is off the deck`);
});

test('the deck clears a terrain high point that sits between the old sample points', () => {
  const flat = build(() => 0), at = frame(flat);
  const [bx, bz] = at(30, 38);
  const bump = (x, z) => (Math.hypot(x - bx, z - bz) < 2 ? 1.0 : 0);
  const raised = build(bump);
  assert.ok(raised.userData.floorAt(bx, bz) >= 1.0, 'deck stays above the bump');
});

const { mesh, pools, depth, outline } = (() => {
  const mesh = build(() => 0), at = frame(mesh), { pools } = mesh.userData;
  return { mesh, pools, outline: pools.outlines, depth: (u, v) => { const f = pools.floorAt(...at(u, v)); return f === null ? null : pools.level - f; } };
})();
const deckY = () => mesh.userData.floorAt(...frame(mesh)(20, 36));

test('the pools are as deep as they should be, and the floor is the pool floor', () => {
  for (let u = -6; u <= 17.4; u += 0.9) for (let v = 24; v < 38.6; v += 0.9) assert.ok(depth(u, v) > 1.69 && depth(u, v) <= 2.001, `lap ${u}, ${v}: ${depth(u, v)}`);
  for (let u = 67; u < 90; u += 2) for (let v = -22; v < 27.5; v += 2) assert.ok(depth(u, v) >= 2 && depth(u, v) <= 3, `competition ${u}, ${v}`);
  assert.ok(depth(78, 27.5) > 2.98 && depth(78, -22.3) < 2.02);
  for (const p of [[20, 30], [76, 4]]) assert.equal(mesh.userData.floorAt(...frame(mesh)(...p)), depth(...p) === null ? deckY() : pools.level - depth(...p));
  assert.ok(depth(76, 4) > 2 && depth(24, 28) > 1.7);
  assert.ok(pools.level < deckY() && pools.level > deckY() - 0.3, 'the water is just under the deck');
});

test('the lap pool and the leisure pool are one body of water with steps at the far end', () => {
  let last = depth(5, 26);
  for (let u = 5; u <= 47; u += 0.05) {
    const v = u < 20 ? 26 : u < 30 ? 26 + (u - 20) * 0.4 : 30 + (u - 30) * 0.2, d = depth(u, v);
    assert.ok(d !== null, `dry at ${u}, ${v}`);
    assert.ok(Math.abs(d - last) < 0.26, `a wall of ${Math.abs(d - last)} m at ${u}`);
    last = d;
  }
  assert.ok(last < 0.3, 'the last step is ankle deep');
});

test('the edge is found from both sides, and the deck beyond it is free all the way round', () => {
  for (const ring of outline) ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
    for (let k = 0; k < n; k++) {
      const x = ax + (bx - ax) * (k + 0.5) / n, z = az + (bz - az) * (k + 0.5) / n, L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L;
      const from = pools.edge(x - nx * 0.2, z - nz * 0.2);
      assert.ok(pools.floorAt(x - nx * 0.02, z - nz * 0.02) !== null && pools.floorAt(x + nx * 0.02, z + nz * 0.02) === null, `inside and outside at ${x}, ${z}`);
      const a = Math.atan2(from.nz, from.nx), beside = [0, 0.6, -0.6, 1.2, -1.2].map(t => [from.x + Math.cos(a + t) * 0.6, from.z + Math.sin(a + t) * 0.6]);
      const out = beside.find(p => pools.floorAt(...p) === null);
      assert.ok(from.d < 0.21 && out, `no way out at ${x}, ${z}`);
      assert.equal(mesh.userData.floorAt(...out), deckY());
    }
  });
});

test('the recreation center with its water stays in the triangle and draw call budget', () => {
  let triangles = 0, calls = 0;
  mesh.traverse(o => { if (o.isMesh) { calls++; triangles += o.geometry.attributes.position.count / 3; } });
  assert.ok(triangles <= 20000 && calls <= 3, `${triangles} triangles, ${calls} draw calls`);
});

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

test('the whole connected pool deck is walkable, including the connector by the east pool', () => {
  const mesh = build(() => 0), at = frame(mesh), { floorAt } = mesh.userData;
  const deck = floorAt(...at(20, 30));
  assert.ok(Number.isFinite(deck));
  for (const [u, v] of [[56, 16], [45, 15], [57, 20], [59, -10], [76, 4], [-15, 30]]) assert.equal(floorAt(...at(u, v)), deck, `${u}, ${v}`);
  for (const [u, v] of [[-17, 17], [50, 10], [70, 40]]) assert.equal(floorAt(...at(u, v)), -Infinity, `${u}, ${v} is off the deck`);
});

test('the deck clears a terrain high point that sits between the old sample points', () => {
  const flat = build(() => 0), at = frame(flat);
  const [bx, bz] = at(30, 30);
  const bump = (x, z) => (Math.hypot(x - bx, z - bz) < 2 ? 1.0 : 0);
  const raised = build(bump);
  assert.ok(raised.userData.floorAt(bx, bz) >= 1.0, 'deck stays above the bump');
});

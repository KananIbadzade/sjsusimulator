import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import buildWestGarage from '../src/landmarks/west_garage.js';

const data = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const raw = data.buildings.find(b => b.id === 'w25774765');
const ring = [];
for (let i = 0; i < raw.rings[0].length; i += 2) ring.push([raw.rings[0][i], raw.rings[0][i + 1]]);
const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
const record = { id: raw.id, rings: [ring], base: 0, top: raw.h, h: raw.h, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
const garage = buildWestGarage({ THREE, building: record, heightAt: () => 0, palette: {}, paint: g => g, mergeGeometries, material: new THREE.MeshBasicMaterial() });
const { floorAt, roofed } = garage.userData;

test('the air above each upper deck is open, the slab itself is solid', () => {
  const [x0, z0, x1, z1] = record.box;
  let checked = 0;
  for (let x = x0; x <= x1 && checked < 400; x += 3) for (let z = z0; z <= z1 && checked < 400; z += 3) {
    const deck = floorAt(x, z, 20); // highest deck at or below 20 m
    if (![3.96, 7.16, 10.36, 13.56].some(d => Math.abs(deck - d) < 1e-6)) continue; // upper deck slabs, not ramps or stairs
    if (floorAt(x, z, deck + 0.05) !== deck) continue;
    assert.equal(roofed(x, deck + 0.1, z), false, `standing above the deck at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.equal(roofed(x, deck - 0.2, z), true, `inside the slab at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    checked++;
  }
  assert.ok(checked > 20, `checked ${checked} deck points`);
});

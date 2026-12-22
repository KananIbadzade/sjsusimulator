import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { lowGeometryMask } from '../src/grass.js';
import { makeHeightField, buildTerrain } from '../src/terrain.js';
import { outsideZone } from '../src/ground.js';
import { archetype, inferredRoof } from '../src/buildings.js';
import { palette } from '../src/look.js';

const flat = () => 0;
const triangleGroup = (pts, y) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, z]) => [x, y, z]), 3));
  const group = new THREE.Group();
  group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial()));
  return group;
};

test('a large low landmark triangle keeps grass off its whole area, not just its centre', () => {
  const occupied = lowGeometryMask(triangleGroup([[-200, -200], [200, -200], [-200, 200]], 0.1), flat);
  assert.equal(occupied(-150, -150), true, 'far corner of a 400 m pad');
  assert.equal(occupied(-10, -10), true, 'near the centre');
  assert.equal(occupied(150, 150), false, 'outside the triangle');
});

test('landmark geometry high above the ground does not block grass', () => {
  const occupied = lowGeometryMask(triangleGroup([[0, 0], [20, 0], [0, 20]], 8), flat);
  assert.equal(occupied(3, 3), false);
});

test('every terrain build shares one grain texture', () => {
  const field = makeHeightField({ x0: 0, z0: 0, dx: 10, dz: 10, nx: 3, nz: 3, h: new Array(9).fill(0) });
  const grainOf = group => group.children[0].material.uniforms.uGrain.value;
  const a = grainOf(buildTerrain(field, null)), b = grainOf(buildTerrain(field, null));
  assert.ok(a.isDataTexture);
  assert.equal(a, b);
});

test('outsideZone separates main campus, downtown blocks, and surrounding neighborhood', () => {
  assert.equal(outsideZone(0, 0), 'campus');
  assert.equal(outsideZone(-416, 63), 'downtown', 'Paseo Plaza west of 4th St');
  assert.equal(outsideZone(-432, -132), 'downtown', '4th Street Garage north of San Fernando');
  assert.equal(outsideZone(323, -151), 'neighborhood', 'East of 10th St residential');
  assert.equal(outsideZone(120, 340), 'neighborhood', 'South of San Salvador residential');
});

test('outer-block archetypes and inferred roofs stay inside the shared palette', () => {
  const house = { id: 'w1', kind: 'house', h: 7.2 };
  const rect = [[0, 0], [10, 0], [10, 14], [0, 14]];
  assert.ok(['hipped', 'gabled'].includes(inferredRoof(house, rect, [rect], 'neighborhood', 0.3)));
  assert.equal(inferredRoof(house, rect, [rect], 'campus', 0.3), null);
  assert.equal(inferredRoof({ id: 'w2', kind: 'garage', h: 4.5 }, rect, [rect], 'neighborhood', 0.3), null);
  assert.equal(archetype({ id: 'w39020116', name: '4th Street Garage', kind: 'parking', h: 27 }, false, 0.5, 'downtown').wall, palette.wallGarage);
  assert.equal(archetype({ id: 'r11369677', name: 'Paseo Plaza', kind: 'apartments', h: 20.8 }, false, 0.5, 'downtown').wall, palette.wallDowntown[0]);
});

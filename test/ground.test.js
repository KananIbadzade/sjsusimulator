import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { lowGeometryMask } from '../src/grass.js';
import { makeHeightField, buildTerrain } from '../src/terrain.js';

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

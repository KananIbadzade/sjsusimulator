import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lampsIn } from '../src/lamps.js';
import { paintLit } from '../src/look.js';

const box = (w, h, d, x, y, z, glow) => paintLit(new THREE.BoxGeometry(w, h, d).rotateY(Math.atan2(0.5128, 0.8585)).translate(x, y, z), '#ffffff', glow);

test('finds bulbs in a finished model, and no windows, signs or lamps on a tower', () => {
  const model = new THREE.Mesh(mergeGeometries([
    box(0.4, 0.5, 0.4, 0, 4, 0, 1), box(0.1, 4, 0.1, 0, 2, 0, 0), // a lamp on its post
    paintLit(new THREE.SphereGeometry(0.25, 8, 6).translate(9, 3, 9), '#ffffff', 0.8), // a globe
    box(0.9, 1, 0.06, 20, 4, 0, 1),   // a window
    box(5, 0.5, 0.3, 40, 4, 0, 1),    // a sign
    box(0.4, 0.5, 0.4, 60, 30, 0, 1), // high up
  ].map(g => (g.index ? g.toNonIndexed() : g))));
  model.position.set(100, 2, 50);
  const found = lampsIn(model, () => 2).sort((a, b) => a[0] - b[0]);
  assert.equal(found.length, 2);
  [[100, 6, 50, 2], [109, 5, 59, 2]].forEach((lamp, i) => lamp.forEach((v, k) => assert.ok(Math.abs(found[i][k] - v) < 0.05, `${found[i]}`)));
});

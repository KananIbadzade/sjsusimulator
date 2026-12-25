// The statue of Tommie Smith and John Carlos: its size, where it looks, and that nobody walks through it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import smithCarlosStatue from '../src/landmarks/smith_carlos_statue.js';
import { palette, paintLit, solidMaterial } from '../src/look.js';
import { inside } from '../src/geom.js';

const mesh = smithCarlosStatue({ THREE, heightAt: () => 0, palette, paint: paintLit, mergeGeometries, material: solidMaterial(true) });
const p = mesh.geometry.attributes.position, near = []; // the points of the statue, from its middle
for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < 4.2 && p.getY(i) > 0.1) near.push([p.getX(i), p.getY(i), p.getZ(i)]);

test('one shape within its budget, 6.6 m high', () => {
  assert.ok(p.count / 3 <= 20000, `${p.count / 3} triangles`);
  assert.ok(near.every(q => q.every(Number.isFinite)));
  const top = Math.max(...near.map(q => q[1]));
  assert.ok(top > 6.4 && top < 6.8, `${top.toFixed(2)} m`);
});

test('the two men lift their fists toward the round plaza in the north', () => {
  const mean = (a, b) => { const l = near.filter(q => q[1] > a && q[1] < b); return l.reduce((s, q) => s + q[2], 0) / l.length; };
  assert.ok(mean(6.3, 7) < mean(3.4, 4.2) - 0.4, 'the higher fist is north of the bodies'); // -z is north
});

test('the podium stops people, also with the men on it', () => {
  const [slab] = mesh.userData.collide;
  assert.ok(near.filter(q => q[1] > 0.2 && q[1] < 2.4).every(([x, , z]) => inside([slab], x + mesh.position.x, z + mesh.position.z)));
});

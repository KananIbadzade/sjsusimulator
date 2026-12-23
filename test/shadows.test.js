import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createShadows } from '../src/shadows.js';
import { setHour, U, NO_MAP } from '../src/look.js';

function stage(size = 1024) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), drawn = [];
  let target = null;
  const renderer = { setRenderTarget: t => { target = t; }, render: () => drawn.push(target.depthTexture) };
  const shadows = createShadows({ renderer, scene, heightAt: () => 0 });
  shadows.setQuality(size);
  const frame = (x, y, z) => { drawn.length = 0; camera.position.set(x, y, z); shadows.update(camera); return ['Near', 'Far', 'Move'].filter(k => drawn.includes(U[`uShadow${k}`].value)); };
  return { scene, shadows, frame };
}

test('what stands still is drawn once, and again only after some metres', () => {
  setHour(14);
  const { frame } = stage();
  assert.deepEqual(frame(0, 2, 0), ['Near', 'Far', 'Move']);
  assert.deepEqual(frame(3, 2, 0), ['Move']);
  assert.deepEqual(frame(13, 2, 0), ['Near', 'Move']);
  assert.deepEqual(frame(100, 2, 0), ['Near', 'Move'], 'one still map per frame');
  assert.deepEqual(frame(100, 2, 0), ['Far', 'Move']);
  setHour(8);
  assert.deepEqual(frame(100, 2, 0), ['Near', 'Far', 'Move'], 'the sun has moved');
});

test('a map that moves on keeps its texels in the same places, so no edge crawls', () => {
  for (const hour of [8, 14, 18, 21]) {
    setHour(hour);
    const size = 1024, { frame } = stage(size), at = () => ['Near', 'Move'].map(k => new THREE.Vector3(7, 1, -5).applyMatrix4(U[`uShadow${k}M`].value).multiplyScalar(size));
    frame(0, 2, 0);
    const before = at();
    frame(14.3, 2.6, -9.1);
    at().forEach((p, i) => { for (const k of ['x', 'y']) {
      const step = p[k] - before[i][k];
      assert.ok(Math.abs(step) > 1, 'the map has moved');
      assert.ok(Math.abs(step - Math.round(step)) < 0.01, `hour ${hour}: moved by ${step} texels`);
    } });
  }
});

test('a level that is chosen high up in the air has a real texture in every map', () => {
  const { shadows, frame } = stage(0);
  shadows.setQuality(512);
  assert.deepEqual(frame(0, 150, 0), ['Near', 'Far']);
  assert.equal(U.uShadowMove.value, NO_MAP);
  assert.deepEqual(frame(0, 2, 0).at(-1), 'Move');
  assert.notEqual(U.uShadowMove.value, NO_MAP);
});

test('see-through things cast nothing, and Low has no maps at all', () => {
  const { scene, shadows, frame } = stage(), wall = new THREE.Mesh(), water = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ transparent: true }));
  scene.add(wall, water);
  shadows.add(scene);
  assert.equal(wall.layers.mask, 3);
  assert.equal(water.layers.mask, 1);
  shadows.setQuality(0);
  assert.deepEqual(frame(0, 2, 0), []);
  assert.equal(U.uShadow.value, 0);
  for (const k of ['uShadowNear', 'uShadowFar', 'uShadowMove', 'uAboveTop']) assert.ok(U[k].value?.isDepthTexture && U[k].value.version > 0, `${k} holds a real texture, or nothing would be drawn`);
});

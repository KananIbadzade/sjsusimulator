import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LAWN, FEW_LAWN, lawnPlaces, buildBlankets } from '../src/lawn_life.js';
import { FLOWERS, toFlowers } from '../src/nature.js';
import { planTracks } from '../src/students.js';
import { createPlayer } from '../src/player.js';
import { createAvatar } from '../src/avatar.js';
import { solidMaterial } from '../src/look.js';
import { Grid, inside } from '../src/geom.js';
import { lowGeometryMask } from '../src/grass.js';
import { buildWorld, triangles } from './world.js';

const world = buildWorld(), { heightAt, standing, ground, streets, trees, buildings, landmarks } = world, low = lowGeometryMask(landmarks.group, heightAt);

test('40 students rest on open lawn: no walk, tree, bed, wall or route under them', () => {
  assert.equal(LAWN.flatMap(lawnPlaces).length, 40);
  assert.equal(LAWN.slice(0, FEW_LAWN).flatMap(lawnPlaces).length, 14);
  const near = new Grid(4);
  for (const T of planTracks()) for (const p of T.pts) near.add(p, p.x - 1.2, p.z - 1.2, p.x + 1.2, p.z + 1.2);
  for (const g of LAWN) {
    const [kind, cx, cz] = g, corners = kind === 'stand' ? [] : [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: cx + Math.sin(i * 0.785) * 1.4, z: cz + Math.cos(i * 0.785) * 1.4 }));
    for (const { x, z } of [...lawnPlaces(g), ...corners, { x: cx, z: cz }]) {
      const at = `${kind} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
      assert.ok(!ground.blocked(x, z) && !streets.covers(x, z) && !low(x, z), `${at}: not open`);
      assert.ok(Math.abs(standing(x, z) - heightAt(x, z)) < 0.03 && Math.abs(heightAt(x, z) - heightAt(cx, cz)) < 0.25, `${at}: not level`);
      assert.ok(!buildings.grid.at(x, z).some(b => inside(b.collide || b.rings, x, z)), `${at}: in a building`);
      assert.ok(!near.at(x, z).some(p => Math.hypot(p.x - x, p.z - z) < 1), `${at}: on a route`);
    }
    assert.equal(trees.nearCount(cx, cz, 1.7), 0, `${kind} at ${cx}, ${cz}: a tree`);
  }
});

test('whoever sits or lies on the grass does it on one of the three big lawns', () => {
  const big = [[-203, 54, 27], [-145, -32, 20], [-281, 32, 26]]; // by the fountain, by the statue, before the library
  for (const [kind, x, z] of LAWN) if (kind !== 'stand') assert.ok(big.some(([a, b, r]) => Math.hypot(x - a, z - b) < r), `${kind} at ${x}, ${z}`);
});

test('blankets lie on the lawn, all in one shape', () => {
  let n = 0;
  triangles(buildBlankets(heightAt), (...p) => { n++; for (let i = 0; i < 9; i += 3) { const over = p[i + 1] - heightAt(p[i], p[i + 2]); assert.ok(over > 0 && over < 0.6, `${over.toFixed(2)} m over the ground`); } });
  assert.ok(n > 1000 && n < 20000, `${n} triangles`);
});

test('on the ground nobody sinks in or floats, in any pose', () => {
  const a = createAvatar(solidMaterial()), v = new THREE.Vector3();
  for (const build of ['male', 'female']) for (const [mode, pose] of [['sit', 'cross'], ['sit', 'knees'], ['sit', 'back'], ['sit', 'laptop'], ['sit', 'guitar'], ['lie', ''], ['lie', 'front'], ['lie', 'sleep']]) {
    a.setBuild(build);
    a.animate({ mode, pose, seat: 0, speed: 0, ground: true, phase: 0, dt: 1, time: 3, walkSpeed: 3 });
    a.root.updateMatrixWorld(true);
    const joint = o => v.setFromMatrixPosition(o.matrixWorld).y, { body, headPivot, legs, arms } = a.parts, hand = o => v.set(0, -0.22, 0).applyMatrix4(o.matrixWorld).y, foot = o => v.set(0, -0.42, 0).applyMatrix4(o.matrixWorld).y;
    assert.ok(joint(body) > 0.05 && joint(body) < 0.2, `${build} ${mode} ${pose}: hips at ${joint(body)}`);
    assert.ok(joint(headPivot) > (mode === 'lie' ? 0.1 : 0.45) && joint(headPivot) < 0.75, `${build} ${mode} ${pose}: neck at ${joint(headPivot)}`);
    for (const y of [...legs.flatMap(l => [joint(l.knee), foot(l.knee)]), ...arms.flatMap(q => [joint(q.elbow), hand(q.elbow)])]) assert.ok(y > -0.08, `${build} ${mode} ${pose}: ${y.toFixed(2)} m`);
  }
});

test('a visitor sits down on the grass, lies down, stands up again, and not on paving', () => {
  globalThis.addEventListener ??= () => {};
  const hints = [], p = createPlayer({ camera: new THREE.PerspectiveCamera(), dom: { addEventListener() {} }, heightAt: () => 0, buildings: { grid: new Grid(16), records: [] }, playing: () => true, grass: x => x < 50, onSeat: h => hints.push(h) });
  const run = (seconds, each = 1 / 60) => { for (let t = 0; t < seconds; t += each) p.update(each); };
  run(2); assert.equal(hints.at(-1), 'grass', 'the hint comes after a moment of rest');
  p.toggleSit(); run(0.5); assert.deepEqual([p.getMode(), hints.at(-1)], ['sit', 'down']);
  p.toggleSit(); run(3); assert.deepEqual([p.getMode(), hints.at(-1)], ['lie', 'lie']);
  assert.ok(p.state.camPitch > 0.6, 'the view goes up to the sky');
  p.toggleSit(); run(3); assert.equal(p.getMode(), 'foot'); assert.ok(p.state.camPitch < 0, 'and down again');
  p.toggleSit(); p.toggleSit(); run(0.2); p.stick.y = 1; run(1); assert.equal(p.getMode(), 'foot'); assert.ok(Math.hypot(p.pos.x, p.pos.z) > 1, 'a move key stands up and walks');
  p.stick.y = 0; run(1); p.toggleSit(); p.toggleSit(); p.setMode('bike'); assert.deepEqual([p.getMode(), p.state.seat], ['bike', null]);
  p.setMode('foot'); p.toggleSit(); p.toggleSit(); p.go(60, 0); assert.deepEqual([p.getMode(), p.state.seat], ['foot', null], 'a trip by map ends the rest');
  run(2); p.toggleSit(); p.setMode('lie'); assert.equal(p.getMode(), 'foot', 'nobody sits on paving');
});

test('the bees have flowers: every bed is on campus and outside the buildings', () => {
  for (const [x, z] of FLOWERS) { assert.equal(toFlowers(x, z), 0); assert.ok(!buildings.grid.at(x, z).some(b => inside(b.collide || b.rings, x, z)), `${x}, ${z}`); }
});

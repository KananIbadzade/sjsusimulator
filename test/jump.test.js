import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPlayer, MODES } from '../src/player.js';
import { createAvatar } from '../src/avatar.js';
import { createTrack } from '../src/live_motion.js';
import { solidMaterial } from '../src/look.js';
import { Grid } from '../src/geom.js';

globalThis.addEventListener ??= () => {};
const make = () => createPlayer({ camera: new THREE.PerspectiveCamera(), dom: { addEventListener() {} }, heightAt: () => 0, buildings: { grid: new Grid(16), records: [] }, playing: () => true });
const run = (p, seconds, look = () => {}) => { for (let t = 0; t < seconds; t += 1 / 60) { p.update(1 / 60); look(t); } };

test('walking, running, bike and scooter use the chosen campus speeds, and mode 4 is Superman', () => {
  assert.equal(MODES.foot.walk, 2.0);
  assert.equal(MODES.foot.boost, 5.0);
  assert.equal(MODES.bike.walk, 6.0);
  assert.equal(MODES.bike.boost, 8.0);
  assert.equal(MODES.scooter.walk, 7.5);
  assert.equal(MODES.scooter.boost, 11.0);
  assert.equal(MODES.fly.label, 'Superman');
  const p = make(); p.stick.y = 1; run(p, 2);
  assert.ok(Math.abs(Math.hypot(p.state.vx, p.state.vz) - 2.0) < 0.05);
  p.stick.boost = true; run(p, 2);
  assert.ok(Math.abs(Math.hypot(p.state.vx, p.state.vz) - 5.0) < 0.05);
});

test('a second jump in the air goes higher and flips once, and holding the key does not flip', () => {
  const top = press => { const p = make(); let high = 0, flips = 0, was = 0; p.jump(); run(p, 0.3); press(p); run(p, 2, () => { high = Math.max(high, p.pos.y); if (p.state.flip && !was) flips++; was = p.state.flip; }); return { high, flips, p }; };
  const once = top(() => {}), held = top(p => p.jump(true)), twice = top(p => { p.jump(); p.jump(); });
  assert.equal(held.high, once.high);
  assert.ok(twice.high > once.high + 1, `${twice.high} and ${once.high}`);
  assert.deepEqual([once.flips, held.flips, twice.flips], [0, 0, 1]);
  assert.ok(twice.p.state.ground && !twice.p.state.flip && !twice.p.state.flipped);
});

test('a flip turns forward all the way round, and the knees bend on landing', () => {
  const a = createAvatar(solidMaterial()), { body, legs } = a.parts, input = { mode: 'foot', speed: 0, phase: 0, walkSpeed: 6, dt: 1 / 60, ground: false };
  let last = 0, turned = 0;
  for (let k = 0; k <= 43; k++) { a.animate({ ...input, time: k / 60, vy: 7.6 - k * 16 / 60, flip: k / 43 }); if (k > 12) turned += Math.min(0.1, body.rotation.x - last); last = body.rotation.x; }
  assert.ok(turned < -4.5 && Math.abs(last + 2 * Math.PI) < 0.5, `turned ${turned}, ends at ${last}`);
  for (let k = 0; k < 30; k++) a.animate({ ...input, time: 1, vy: -7 });
  a.animate({ ...input, time: 1, ground: true }); a.animate({ ...input, time: 1, ground: true }); a.animate({ ...input, time: 1, ground: true });
  for (let k = 0; k < 8; k++) a.animate({ ...input, time: 1, ground: true });
  const deep = legs[0].knee.rotation.x;
  for (let k = 0; k < 90; k++) a.animate({ ...input, time: 1, ground: true });
  assert.ok(deep < legs[0].knee.rotation.x - 0.2, 'deeper than when standing');
});

test('others see the flip, although no message names it', () => {
  const p = make(), track = createTrack(), seen = {}, out = {};
  const send = t => track.push(t, { x: 0, y: p.pos.y, z: 0, yaw: 0, mode: 'foot', boost: false, ground: p.state.ground, seat: 0 });
  for (const [name, second] of [['one jump', false], ['two jumps', true]]) {
    let t = second ? 9000 : 0, most = 0; const from = t; send(t); p.jump();
    for (let k = 1; k < 150; k++) { p.update(1 / 60); t = from + k * 1000 / 60; if (second && k === 20) p.jump(); if (k % 12 === 0) send(t); track.at(t - 550, out); most = Math.max(most, out.flip); }
    seen[name] = most;
  }
  assert.equal(seen['one jump'], 0);
  assert.ok(seen['two jumps'] > 0.8, `saw ${seen['two jumps']}`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createPlayer } from '../src/player.js';
import { inside, rng } from '../src/geom.js';

globalThis.addEventListener ??= () => {};
const world = buildWorld(), { landmarks, heightAt, buildings } = world;
const pools = landmarks.group.getObjectByName('landmark:w1078136775').userData.pools, modes = [];
const camera = new THREE.PerspectiveCamera(), player = createPlayer({
  camera, dom: { addEventListener() {} }, heightAt, buildings, pools, playing: () => true, onMode: m => modes.push(m),
  floorAt: landmarks.floorAt, ceilAt: landmarks.ceilAt, roofed: landmarks.roofed, resolveCollision: landmarks.resolveCollision,
});
const { pos, state, stick } = player, deck = landmarks.floorAt(...pools.outlines[1][0].map((c, i) => c + [0, -1][i] * 1.2));
const run = (seconds, until = () => false) => { for (let t = 0; t < seconds; t += 1 / 60) { player.update(1 / 60); if (until()) return true; } return false; };
const walk = (nx, nz, boost = false) => { player.look(Math.atan2(-nx, -nz)); stick.x = 0; stick.y = 1; stick.boost = boost; }; // towards (nx, nz)
const dry = () => pools.floorAt(pos.x, pos.z) === null && state.mode === 'foot' && state.ground && Math.abs(pos.y - deck) < 0.01;

// A point every metre of each outline: { x, z, nx, nz } with the way out of the water.
const rim = pools.outlines.map(ring => ring.flatMap(([ax, az], i) => {
  const [bx, bz] = ring[(i + 1) % ring.length], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L);
  return Array.from({ length: n }, (_, k) => ({ x: ax + (bx - ax) * (k + 0.5) / n, z: az + (bz - az) * (k + 0.5) / n, nx: (bz - az) / L, nz: -(bx - ax) / L }));
}));

test('from every metre of the edge a person gets into the water and out again', () => {
  for (const { x, z, nx, nz } of rim.flat()) {
    player.go(x + nx * 0.5, z + nz * 0.5, deck);
    if (pools.floorAt(pos.x, pos.z) !== null) continue; // the corner where the two pools meet
    walk(-nx, -nz);
    assert.ok(run(2, () => pools.floorAt(pos.x, pos.z) !== null && pos.y <= pools.level), `cannot get in at ${x}, ${z}`);
    run(0.6);
    walk(nx, nz);
    assert.ok(run(6, dry), `cannot get out at ${x}, ${z}: ${state.mode} at ${pos.toArray()}`);
  }
});

test('Space near the edge climbs out, and in the middle it does not', () => {
  for (const { x, z, nx, nz } of rim.flat().filter(({ x, z, nx, nz }, i) => i % 5 === 0 && pools.level - pools.floorAt(x - nx, z - nz) > 1.35)) {
    stick.y = 0;
    player.go(x - nx, z - nz);
    run(0.5);
    player.jump();
    assert.ok(run(2, dry), `at ${x}, ${z}`);
  }
  player.go(...[0, 1].map(i => pools.outlines[1].reduce((s, p) => s + p[i] / 4, 0)));
  run(0.5); player.jump(); run(2);
  assert.equal(state.mode, 'swim');
});

test('200 random places in the water: the swimmer floats at the surface, the camera stays over it, and everybody gets out', () => {
  const next = rng(7);
  let deep = 0;
  for (let n = 0; n < 200;) {
    const ring = pools.outlines[n % 2], xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    const x = Math.min(...xs) + next() * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + next() * (Math.max(...zs) - Math.min(...zs));
    if (!inside([ring], x, z)) continue;
    n++;
    stick.y = 0;
    player.go(x, z);
    run(0.5);
    const swims = pools.level - pools.floorAt(x, z) > 1.3;
    if (swims) { deep++; assert.equal(state.mode, 'swim'); assert.equal(pos.y, pools.level); }
    const a = next() * Math.PI * 2;
    walk(Math.cos(a), Math.sin(a), n % 3 === 0);
    player.look(state.camYaw, next() * 2 - 1.15); // also looking up from below
    assert.ok(run(40, () => {
      assert.ok(pos.y >= (pools.floorAt(pos.x, pos.z) ?? deck) - 0.01 || state.mode === 'foot' && !state.ground, `under the floor at ${pos.toArray()}`);
      if (pools.floorAt(camera.position.x, camera.position.z) !== null) assert.ok(camera.position.y > pools.level + 0.2, `camera at ${camera.position.y - pools.level}`);
      return dry();
    }), `stuck at ${pos.toArray()} from ${x}, ${z}`);
  }
  assert.ok(deep > 150);
});

test('the open gate at S 8th Street leads from the street to the pools and back, on foot and by bike', () => {
  const mesh = landmarks.group.getObjectByName('landmark:w1078136775'), c = Math.cos(mesh.rotation.y), s = Math.sin(mesh.rotation.y);
  const at = (u, v) => [mesh.position.x + u * c + v * s, mesh.position.z - u * s + v * c];
  for (const mode of ['foot', 'bike']) for (const u of [46.3, 49.2, 52.2]) {
    let last = null;
    const smooth = () => { if (last !== null) assert.ok(Math.abs(pos.y - last) < 0.25, `a jump of ${pos.y - last} m`); last = pos.y; return false; };
    stick.y = 0;
    player.go(...at(u, 47)); player.setMode(mode);
    walk(-s, -c);
    assert.ok(run(4, () => smooth() || Math.abs(pos.y - deck) < 0.01), `${mode} cannot get in at ${u}`);
    walk(s, c);
    assert.ok(run(4, () => smooth() || pos.y < deck - 0.55), `${mode} cannot get out at ${u}`);
    player.setMode('foot');
  }
});

test('a rider gets off in the water, a swimmer cannot get on, and flying goes in and out', () => {
  const e = rim[1][30];
  for (const mode of ['bike', 'scooter']) {
    stick.y = 0;
    player.go(e.x + e.nx * 2, e.z + e.nz * 2, deck); player.setMode(mode);
    walk(-e.nx, -e.nz);
    assert.ok(run(3, () => state.mode === 'swim'), mode);
    player.setMode(mode); player.setMode('sit'); player.ride();
    assert.equal(state.mode, 'swim');
  }
  player.setMode('fly');
  assert.equal(state.mode, 'fly');
  stick.y = 0; run(1);
  assert.ok(pos.y >= pools.level + 0.59, 'over the water');
  player.setMode('foot');
  assert.ok(run(3, () => state.mode === 'swim'));
  assert.equal(pos.y, pools.level);
});

test('nobody walks through the south wall of the pool yard, also not in the corner by the building', () => {
  const mesh = landmarks.group.getObjectByName('landmark:w1078136775'), at = (u, v) => mesh.localToWorld(new THREE.Vector3(u, 0, v));
  for (let u = -17.3; u < 40; u += 0.5) for (const side of [-0.6, 0, 0.6]) {
    const a = at(u, 41), b = at(u + side, 42);
    player.go(a.x, a.z, deck);
    walk(b.x - a.x, b.z - a.z);
    run(1.5);
    assert.ok(mesh.worldToLocal(pos.clone()).z < 42, `through the wall at ${u}, ${side}`);
  }
});

// The Event Center from the inside: a visitor walks in by both doors, over the arena floor, up the stands, and sits down.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createPlayer } from '../src/player.js';
import { createSeats } from '../src/seats.js';
import { setHour, setIndoors, U } from '../src/look.js';

globalThis.addEventListener ??= () => {};
const world = buildWorld(), { landmarks, heightAt, buildings, floorAt } = world, hall = landmarks.group.getObjectByName('landmark:w25774723'), at = (u, v) => { const p = hall.localToWorld(new THREE.Vector3(u, 0, v)); return [p.x, p.z]; };
const back = (x, z) => { const p = hall.worldToLocal(new THREE.Vector3(x, 0, z)); return [p.x, p.z]; }, { sits, indoors } = hall.userData;
const seats = createSeats({ heightAt, more: sits }), camera = new THREE.PerspectiveCamera();
const player = createPlayer({ camera, dom: { addEventListener() {} }, heightAt, buildings, seats, playing: () => true, floorAt, ceilAt: landmarks.ceilAt, roofed: landmarks.roofed, resolveCollision: landmarks.resolveCollision });
const { pos, state, stick } = player, FLOOR = floorAt(...at(27, -2.4), heightAt(...at(27, -2.4)) + 0.5), UP = floorAt(...at(-20, 0), hall.position.y + 7);
function walk(points, { boost = false, dt = 1 / 30, most = 40 } = {}) { // true if every point was reached; most: seconds for one leg
  for (const [u, v] of points) {
    const [x, z] = at(u, v); let t = 0;
    while (Math.hypot(pos.x - x, pos.z - z) > 0.45) {
      if ((t += dt) > most) return false;
      player.look(Math.atan2(-(x - pos.x), -(z - pos.z)), 0); stick.y = 1; stick.boost = boost; player.update(dt);
    }
  }
  stick.y = 0; stick.boost = false; for (let i = 0; i < 20; i++) player.update(dt);
  return true;
}
const start = (u, v, y) => { player.setMode('foot'); player.go(...at(u, v), y); }, here = () => `at ${back(pos.x, pos.z).map(n => n.toFixed(1))}, ${(pos.y - FLOOR).toFixed(2)} m over the floor`;
const LOBBY = [[-47.5, -0.9], [-39, -0.9]], NORTH = [[-30, -14.7], [-14, -14.7], [-3, -14.7], [5, -14.7]];

test('the floor lies over the ground everywhere, and the upper level over the floor', () => {
  for (let u = -13; u < 57; u += 2) for (let v = -15; v < 11; v += 2) { const [x, z] = at(u, v); assert.ok(Math.abs(floorAt(x, z, FLOOR + 0.3) - FLOOR) < 0.01 || u < 2, `${u}, ${v}`); assert.ok(heightAt(x, z) < FLOOR - 0.03, 'a lawn in the arena'); }
  assert.ok(UP - FLOOR > 6 && UP - FLOOR < 7);
});

for (const [name, boost, dt] of [['walking', false, 1 / 30], ['running', true, 1 / 60], ['running with few frames', true, 1 / 15]]) test(`from the plaza through the lobby to the arena and back, ${name}`, () => {
  start(-56, -0.9); assert.ok(walk([...LOBBY, ...NORTH, [27, -2.4]], { boost, dt }), here()); assert.ok(Math.abs(pos.y - FLOOR) < 0.02, here());
  assert.ok(walk([[5, 9.9], [-14, 9.9], [-30, 9.9], [-39, -0.9], [-47.5, -0.9], [-56, -0.9]], { boost, dt }), here()); assert.ok(Math.abs(pos.y - floorAt(pos.x, pos.z, pos.y)) < 0.05);
});
test('from the terrace through the white doors to the foyer, down the west stand to the floor, up a long stand and round', () => {
  start(-31, -3.25, UP); assert.ok(walk([[-25, -3.25], [-20, -5], [-13, -5], [-13, -2.4], [3, -2.4]]), here()); assert.ok(Math.abs(pos.y - FLOOR) < 0.02, here());
  const aisle = 3 + (44 - 5 * 1.25) / 6 + 0.62;
  assert.ok(walk([[aisle, -14], [aisle, -33]]), here()); assert.ok(Math.abs(pos.y - UP) < 0.02, here());
  assert.ok(walk([[0, -33], [-5, -20], [-12.8, -20], [-13, -15], [-13, 10], [-12.8, 15], [0, 28.5], [aisle, 28.5], [aisle, 10]]), here()); assert.ok(Math.abs(pos.y - FLOOR) < 0.02, here());
  start(-24, 0.45, UP); assert.ok(walk([[-31, 0.45]]), here());
});
test('nobody walks through a wall, a rail, a closed door or the rows of seats', () => {
  const stuck = (u, v, y, to, limit) => { start(u, v, y); walk([to], { boost: true, most: 5 }); stick.y = 0; const p = back(pos.x, pos.z); assert.ok(limit(p), `${u}, ${v} to ${to}: ${here()}`); };
  stuck(-24, -14.35, UP, [-32, -14.35], p => p[0] > -26.6);        // a closed door
  stuck(-31, 8, UP, [-20, 8], p => p[0] < -26.9);
  stuck(-5, -20, UP, [-5, -10], p => p[1] < -16.9);                 // the parapet over the passage
  stuck(20, -33, UP, [20, -45], p => p[1] > -36.2);
  stuck(20, 28.5, UP, [20, 40], p => p[1] < 31.4);
  stuck(55, -2.4, FLOOR, [80, -2.4], p => p[0] < 58.5);
  stuck(-38, 5, FLOOR, [-60, 5], p => p[0] > -41.3);
  stuck(27, 11, FLOOR, [27, 28], p => p[1] < 13.5);                 // over the backs of the seats
  stuck(0, -14.7, FLOOR, [0, -25], p => p[1] > -16.8);
  stuck(20, 40, undefined, [20, 20], p => p[1] > 27.3);             // from the street
  stuck(30, -45, undefined, [30, -20], p => p[1] < -36.5);
});
test('2560 seats, each on its row; a visitor sits down in one and stands up again', () => {
  assert.equal(sits.length, 2560);
  for (const s of sits.filter((_, i) => i % 37 === 0)) assert.ok(Math.abs(floorAt(s.x, s.z, s.floor + 0.1) - s.floor) < 0.01 && Math.abs(s.y - s.floor - 0.45) < 0.01);
  const aisle = 3 + (44 - 5 * 1.25) / 6 + 0.62;
  start(aisle, -20.5, FLOOR + 2.5); assert.ok(walk([[aisle + 1.6, -20.6]], { most: 6 }), here());
  const y = pos.y; player.toggleSit(); for (let i = 0; i < 30; i++) player.update(1 / 30);
  assert.equal(state.mode, 'sit'); assert.ok(state.seat.y - y > 0.3 && Math.abs(state.seat.floor - y) < 0.5, here());
  const [fu, fv] = back(pos.x - Math.sin(state.yaw), pos.z - Math.cos(state.yaw)), [u, v] = back(pos.x, pos.z); assert.ok(fv > v + 0.9 && Math.abs(fu - u) < 0.1, 'looks at the court');
  player.toggleSit(); for (let i = 0; i < 30; i++) player.update(1 / 30);
  assert.equal(state.mode, 'foot'); assert.ok(walk([[aisle, -20.6], [aisle, -14]]), here());
});
test('the light of the hall is the same at night, and the night outside comes back', () => {
  const cam = (u, v, y) => { const [x, z] = at(u, v); return { x, y, z }; };
  assert.ok(indoors(cam(27, 0, FLOOR + 2)) && indoors(cam(-20, 0, UP + 1.6)) && indoors(cam(-36, 0, FLOOR + 1.6))); assert.ok(!indoors(cam(-31, 0, UP + 1.6)) && !indoors(cam(-55, 0, FLOOR + 2)) && !indoors(cam(27, 45, FLOOR + 2)) && !indoors(cam(27, 0, FLOOR + 40)));
  setHour(21); const dark = U.uShadeMul.value.x; setIndoors(true); const lit = U.uShadeMul.value.x; assert.ok(lit > dark * 3); setHour(14); assert.equal(U.uShadeMul.value.x, lit); setHour(21); setIndoors(false); assert.equal(U.uShadeMul.value.x, dark); setHour(14);
});
test('three draw calls inside, few triangles, and nothing of it is drawn from the street', () => {
  const inside = hall.getObjectByName('event-center-inside'), meshes = inside.children, tri = meshes.map(o => o.geometry.attributes.position.count / 3);
  assert.equal(meshes.length, 3); assert.ok(tri[0] + tri[2] < 20000 && tri[1] <= 40, tri.join());
  hall.parent.updateMatrixWorld(true);
  const see = (u, v, y) => { camera.position.set(...[at(u, v)[0], y, at(u, v)[1]]); camera.updateMatrixWorld(true); inside.update(camera); return meshes.every(o => o.visible); };
  assert.ok(see(27, 0, FLOOR + 3) && see(-31, 0, UP + 2) && see(-58, -1, FLOOR + 2)); assert.ok(!see(27, 45, FLOOR + 2) && !see(-90, 0, FLOOR + 3) && !see(27, 0, FLOOR + 40) && !see(27, -60, FLOOR + 3));
});

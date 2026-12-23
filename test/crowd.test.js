import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCrowd } from '../src/crowd.js';
import { createAvatar, AVATAR_PRESETS } from '../src/avatar.js';
import { solidMaterial } from '../src/look.js';

const eye = new THREE.Vector3(), m = new THREE.Matrix4();
const used = crowd => crowd.group.children.filter(o => o.visible && o.count);
const base = { x: 3, y: 1, z: -2, yaw: 0, outfit: AVATAR_PRESETS.male };

test('60 people in every pose, build and hairstyle take 15 draw calls', () => {
  const crowd = createCrowd({ max: 60 }), modes = ['foot', 'bike', 'scooter', 'fly', 'sit', 'swim'], hair = ['short', 'fade', 'ponytail', 'long'];
  for (let i = 0; i < 60; i++) crowd.set(i, { x: i, y: 0, z: 0, yaw: i, mode: modes[i % 6], speed: 3, outfit: { ...AVATAR_PRESETS[i % 2 ? 'male' : 'female'], hairStyle: hair[i % 4] } });
  crowd.update(1 / 60, eye);
  assert.equal(used(crowd).length, 15);
  assert.equal(crowd.group.children[2].count, 60, 'one head each');
  for (let i = 0; i < 59; i++) crowd.hide(i);
  crowd.update(1 / 60, eye);
  assert.equal(crowd.group.children[2].count, 1);
  crowd.update(1 / 60, new THREE.Vector3(5000, 0, 0));
  assert.equal(used(crowd).length, 0, 'nobody is drawn far away');
});

test('each pose puts every body part where the avatar has it', () => {
  for (const [mode, more] of Object.entries({ foot: { speed: 4.6 }, run: { mode: 'foot', speed: 9.5, boost: true }, jump: { mode: 'foot', ground: false }, fly: { speed: 20, vFwd: 18, vRight: 5 }, sit: { seat: 0.5 }, bike: { speed: 6 }, scooter: { speed: 6 }, tread: { mode: 'swim' }, crawl: { mode: 'swim', speed: 2.6 } })) {
    const crowd = createCrowd({ max: 1 }), avatar = createAvatar(solidMaterial()), input = { mode, boost: false, ground: true, speed: 0, ...more };
    crowd.set(0, { ...base, ...input });
    for (let i = 0; i < 40; i++) {
      crowd.update(1 / 60, eye);
      avatar.animate({ ...input, phase: 0, dt: 1 / 60, time: (i + 1) / 60, walkSpeed: mode === 'foot' ? 4.6 : { run: 4.6, fly: 22 }[mode] ?? 14.5 });
    }
    avatar.root.position.add(new THREE.Vector3(base.x, base.y, base.z));
    avatar.root.updateMatrixWorld(true);
    const { torsos, head, arms, legs } = avatar.parts, near = (mesh, part, i = 0) => {
      mesh.getMatrixAt(i, m);
      m.elements.forEach((v, k) => assert.ok(Math.abs(v - part.matrixWorld.elements[k]) < 1e-4, `${mode}: ${v} and ${part.matrixWorld.elements[k]}`));
    };
    const [torso, , heads, , , , , upper, lower, thigh, shin] = crowd.group.children;
    near(torso, torsos.male); near(heads, head);
    arms.forEach((a, i) => { near(upper, a.upper, i); near(lower, a.lower, i); });
    legs.forEach((l, i) => { near(thigh, l.thigh, i); near(shin, l.shin, i); });
  }
});

test('a sitting person has the soles on the ground and the hips on the seat', () => {
  for (const seat of [0.36, 0.46, 0.55, 0.6]) {
    const crowd = createCrowd({ max: 1 });
    crowd.set(0, { ...base, mode: 'sit', seat });
    crowd.update(1 / 60, eye);
    const [, , , , , , , , , thigh, shin] = crowd.group.children, box = new THREE.Box3();
    let low = Infinity, hips = 0;
    for (let i = 0; i < 2; i++) {
      shin.getMatrixAt(i, m); low = Math.min(low, box.setFromBufferAttribute(shin.geometry.attributes.position.clone().applyMatrix4(m)).min.y);
      thigh.getMatrixAt(i, m); hips = m.elements[13];
    }
    assert.ok(Math.abs(low - base.y) < 0.06, `soles ${(low - base.y).toFixed(3)} m over the ground on a ${seat} m seat`);
    assert.ok(Math.abs(hips - base.y - seat - 0.07) < 0.02);
  }
});

test('outfit colors reach the parts that wear them', () => {
  const crowd = createCrowd({ max: 2 });
  crowd.set(0, { ...base, outfit: { ...AVATAR_PRESETS.male, top: '#123456', skin: '#abcdef' } });
  crowd.update(1 / 60, eye);
  const g = crowd.group.children[0].geometry.attributes;
  assert.equal(g.aWearA.getZ(0), 0x123456);
  assert.equal(g.aWearA.getX(0), 0xabcdef);
  assert.ok([1, 3, 4, 5, 6].every(slot => g.aSlot.array.includes(slot)));
});

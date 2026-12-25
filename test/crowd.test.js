import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBicycleRig } from '../src/vehicles.js';
import { createCrowd } from '../src/crowd.js';
import { createAvatar, tonesOf, TONES, AVATAR_PRESETS } from '../src/avatar.js';
import { solidMaterial } from '../src/look.js';

const eye = new THREE.Vector3(), m = new THREE.Matrix4();
const used = crowd => crowd.group.children.filter(o => o.visible && o.count);
const mesh = (crowd, name) => crowd.group.getObjectByName(name);
const base = { x: 3, y: 1, z: -2, yaw: 0, outfit: AVATAR_PRESETS.male };

test('96 people in every pose, build and hairstyle take at most 22 draw calls', () => {
  const crowd = createCrowd({ max: 96 }), modes = ['foot', 'bike', 'scooter', 'fly', 'sit', 'swim'], hair = ['short', 'fade', 'ponytail', 'long'];
  for (let i = 0; i < 96; i++) crowd.set(i, { x: i, y: 0, z: 0, yaw: i, mode: modes[i % 6], speed: 3, outfit: { ...AVATAR_PRESETS[i % 2 ? 'male' : 'female'], hairStyle: hair[i % 4] } });
  crowd.update(1 / 60, eye);
  assert.ok(used(crowd).length <= 22, `${used(crowd).length} draw calls`);
  assert.equal(mesh(crowd, 'male head').count + mesh(crowd, 'female head').count, 96, 'one head each');
  for (let i = 0; i < 95; i++) crowd.hide(i);
  crowd.update(1 / 60, eye);
  assert.equal(mesh(crowd, 'male head').count + mesh(crowd, 'female head').count, 1);
  crowd.update(1 / 60, new THREE.Vector3(5000, 0, 0));
  assert.equal(used(crowd).length, 0, 'nobody is drawn far away');
});

test('each pose puts every body part where the avatar has it', () => {
  const poses = { foot: { speed: 4.6 }, stand: { mode: 'foot' }, talk: { mode: 'foot', talk: 1 }, run: { mode: 'foot', speed: 9.5, boost: true }, jump: { mode: 'foot', ground: false }, fly: { speed: 20, vFwd: 18, vRight: 5 }, sit: { seat: 0.5 }, ...Object.fromEntries(['cross', 'back', 'laptop', 'guitar', 'knees'].map(pose => [pose, { mode: 'sit', seat: 0, pose, talk: 1 }])), lie: { mode: 'lie' }, front: { mode: 'lie', pose: 'front' }, bike: { speed: 6 }, scooter: { speed: 6 }, tread: { mode: 'swim' }, crawl: { mode: 'swim', speed: 2.6 } };
  for (const build of ['male', 'female']) for (const [mode, more] of Object.entries(poses)) {
    const crowd = createCrowd({ max: 1 }), avatar = createAvatar(solidMaterial()), input = { mode, boost: false, ground: true, speed: 0, ...more }, outfit = AVATAR_PRESETS[build];
    avatar.setOutfit(outfit);
    crowd.set(0, { ...base, ...input, outfit });
    for (let i = 0; i < 40; i++) { // the last frame is at 4.35 s, in the middle of a blink
      const dt = i ? 1 / 60 : 3.7;
      crowd.update(dt, eye);
      avatar.animate({ ...input, phase: 0, dt, time: 3.7 + i / 60, walkSpeed: { foot: 3.0, run: 3.0, fly: 22, scooter: 9.0 }[mode] ?? (input.mode === 'foot' ? 2 : 7.5) });
    }
    avatar.root.position.add(new THREE.Vector3(base.x, base.y, base.z));
    avatar.root.updateMatrixWorld(true);
    const { meshes, hairMeshes } = avatar.parts, near = (name, part, i = 0) => {
      mesh(crowd, name).getMatrixAt(i, m);
      m.elements.forEach((v, k) => assert.ok(Math.abs(v - part.matrixWorld.elements[k]) < 1e-4, `${build} ${mode}, ${name}: ${v} and ${part.matrixWorld.elements[k]}`));
    };
    for (const [name, one] of Object.entries(meshes[build])) [one].flat().forEach((o, i) => near(`${build} ${name}`, o, i));
    near(`hair ${outfit.hairStyle}`, hairMeshes[outfit.hairStyle]);
    assert.ok(meshes[build].eyes.scale.y < 0.7 && meshes[build].torso.scale.z !== 1, 'the test looks at a blink and a breath');
  }
});

test('a person who changes the build leaves no old part behind', () => {
  const crowd = createCrowd({ max: 1 }), shown = () => used(crowd).map(o => o.name).sort();
  crowd.set(0, base);
  crowd.update(1 / 60, eye);
  assert.ok(shown().includes('male torso'));
  crowd.set(0, { ...base, outfit: AVATAR_PRESETS.female });
  crowd.update(1 / 60, eye);
  assert.deepEqual(shown(), ['eyes', 'head', 'lower', 'shin', 'thigh', 'torso', 'upper'].map(k => `female ${k}`).concat('hair ponytail').sort());
  crowd.set(0, { ...base, outfit: { ...AVATAR_PRESETS.male, hairStyle: 'mohawk' } });
  crowd.update(1 / 60, eye);
  assert.ok(shown().includes('hair short') && !shown().some(n => n.startsWith('female')));
});

test('outfit colors reach the parts that wear them', () => {
  const crowd = createCrowd({ max: 2 }), outfit = { ...AVATAR_PRESETS.male, hairStyle: 'fade', top: '#123456', skin: '#abcdef' }, tones = tonesOf(outfit);
  crowd.set(0, { ...base, outfit });
  crowd.update(1 / 60, eye);
  for (const o of used(crowd)) {
    const g = o.geometry.attributes, sent = ['aWearA', 'aWearB', 'aWearC', 'aWearD', 'aWearE'].flatMap(k => [...g[k].array.slice(0, 3)]);
    TONES.forEach((tone, i) => assert.equal(sent[i], parseInt(tones[tone].slice(1), 16), `${o.name}: ${tone}`));
    assert.ok(Object.keys(g).length + 3 <= 16, 'vertex attributes, the matrix counts as four');
  }
  const slots = new Set(used(crowd).flatMap(o => [...o.geometry.attributes.aSlot.array]));
  assert.deepEqual([...slots].sort((a, b) => a - b), Array.from({ length: 14 }, (_, i) => i), 'every tone is worn, and 0 is a fixed color');
});

test('colors go to the graphics card only when they change', () => {
  const crowd = createCrowd({ max: 2 }), sent = () => mesh(crowd, 'male torso').geometry.attributes.aWearA.version;
  crowd.set(0, base);
  crowd.set(1, base);
  crowd.update(1 / 60, eye);
  const first = sent();
  crowd.set(0, { ...base, x: 9, speed: 2 });
  crowd.update(1 / 60, eye);
  assert.equal(sent(), first);
  crowd.set(1, { ...base, outfit: { ...AVATAR_PRESETS.male, top: '#307860' } });
  crowd.update(1 / 60, eye);
  assert.ok(sent() > first);
});

test('somebody who rests far away keeps the pose for some frames, and moves at once when the place changes', () => {
  const crowd = createCrowd({ max: 1 }), at = () => { mesh(crowd, 'male torso').getMatrixAt(0, m); return [...m.elements]; }, far = new THREE.Vector3(100, 0, 0), rest = { ...base, mode: 'sit', seat: 0, pose: 'cross' };
  crowd.set(0, rest); crowd.update(1 / 60, far); crowd.set(0, rest); crowd.update(1 / 60, far);
  const seen = new Set();
  for (let i = 0; i < 48; i++) { crowd.set(0, rest); crowd.update(1 / 60, far); seen.add(at().join()); }
  assert.ok(seen.size > 1 && seen.size < 8, `${seen.size} poses in 48 frames`);
  crowd.set(0, { ...rest, x: base.x + 1 }); crowd.update(1 / 60, far);
  assert.ok(Math.abs(at()[12] - base.x - 1) < 0.2, 'one metre further');
});

test('far people outside the view are left out, near ones stay for their shadow', () => {
  const crowd = createCrowd({ max: 3 }), north = new THREE.Vector3(0, 0, -1);
  [[0, -50], [0, 50], [0, 10]].forEach(([x, z], i) => crowd.set(i, { ...base, x, y: 0, z }));
  crowd.update(1 / 60, eye, north);
  assert.equal(mesh(crowd, 'male head').count, 2, 'one in front, one close behind');
  crowd.update(1 / 60, eye);
  assert.equal(mesh(crowd, 'male head').count, 3);
});

test('riders have a frame and both wheels, also when a kept pose is drawn again', () => {
  for (const [mode, axles] of [['bike', 1.06], ['scooter', 0.86]]) {
    const crowd = createCrowd({ max: 2 }), at = (name, i) => { mesh(crowd, name).getMatrixAt(i, m); return new THREE.Vector3().setFromMatrixPosition(m); };
    crowd.set(0, { ...base, mode }); crowd.set(1, { ...base, x: 30, mode, outfit: AVATAR_PRESETS.female });
    for (let frame = 0; frame < 30; frame++) { // both stand still: the far one is drawn from its last pose in most frames
      crowd.update(1 / 60, eye);
      assert.deepEqual([mesh(crowd, mode).count, mesh(crowd, `${mode} wheel`).count], [2, 4]);
      for (const i of [0, 2]) { const d = at(`${mode} wheel`, i).distanceTo(at(`${mode} wheel`, i + 1)); assert.ok(Math.abs(d - axles) < 0.01, `${mode}, rider ${i / 2}, frame ${frame}: the wheels are ${d} m apart`); }
    }
  }
});
test('a bicycle holds together: the frame reaches both axles, and the wheels stand on the ground', () => {
  const { group, wheels, wheelR } = createBicycleRig(solidMaterial()), p = group.children[0].geometry.attributes.position;
  for (const w of wheels) {
    let near = 9; for (let i = 0; i < p.count; i++) near = Math.min(near, Math.hypot(p.getY(i) - w.position.y, p.getZ(i) - w.position.z));
    assert.ok(near < 0.03, `the frame ends ${near} m beside an axle`);
    const box = new THREE.Box3().setFromBufferAttribute(w.geometry.attributes.position); assert.ok(Math.abs(box.min.y + w.position.y) < 0.012 && Math.abs(w.position.y - wheelR) < 1e-9);
  }
  assert.ok((p.count + 2 * wheels[0].geometry.attributes.position.count) / 3 < 2200);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAvatar, tonesOf, TONES, AVATAR_PRESETS } from '../src/avatar.js';
import { SKELETON } from '../src/avatar_design.js';
import { solidMaterial } from '../src/look.js';

const BUILDS = ['male', 'female'], v = new THREE.Vector3();
const stand = { mode: 'foot', speed: 0, boost: false, ground: true, phase: 0, walkSpeed: 4.6 };
const dressed = build => { const a = createAvatar(solidMaterial()); a.setOutfit(AVATAR_PRESETS[build]); return a; };
const heightOf = o => o.getWorldPosition(v).y;
function lowest(mesh) {
  const p = mesh.geometry.attributes.position;
  let y = Infinity;
  for (let i = 0; i < p.count; i++) y = Math.min(y, v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).y);
  return y;
}
// Plays a pose for some seconds and looks at it after every frame.
function play(avatar, input, seconds, look, dt = 1 / 30) {
  for (let t = dt; t < seconds; t += dt) {
    avatar.animate({ ...stand, ...input, dt, time: t, phase: (t * (input.speed || 0) / 3.1) % 1 });
    avatar.root.updateMatrixWorld(true);
    look(t);
  }
}

for (const build of BUILDS) {
  test(`${build}: soles on the ground and hips on the seat, on low and high benches`, () => {
    const a = dressed(build), { shin } = a.parts.meshes[build];
    for (const seat of [0.36, 0.46, 0.60, 0.70]) play(a, { mode: 'sit', seat }, 3, () => {
      for (const m of shin) assert.ok(Math.abs(lowest(m)) < 0.03, `sole at ${lowest(m).toFixed(3)} on ${seat}`);
      for (const l of a.parts.legs) assert.ok(Math.abs(heightOf(l.hip) - seat - 0.077) < 0.02, `hip at ${heightOf(l.hip).toFixed(3)} on ${seat}`);
    }, 0.25);
  });

  test(`${build}: a standing or walking person touches the ground and does not sink in`, () => {
    const a = dressed(build), { shin } = a.parts.meshes[build];
    for (const speed of [0, 0.6, 1.4, 4.6]) play(a, { speed, walkSpeed: Math.min(4.6, Math.max(2, speed)) }, 5, t => {
      const low = Math.min(...shin.map(lowest));
      if (t > 1) assert.ok(low > -0.045 && low < 0.04, `sole at ${low.toFixed(3)} at ${speed} m/s`);
    }, 0.1);
  });

  test(`${build}: the mouth of a swimmer stays over the water`, () => {
    for (const speed of [0, 2.6]) {
      const a = dressed(build);
      play(a, { mode: 'swim', speed }, 4, t => assert.ok(heightOf(a.parts.headPivot) + 0.08 > 0, `${speed} m/s, ${t.toFixed(1)} s: ${heightOf(a.parts.headPivot).toFixed(3)}`));
    }
  });

  test(`${build}: hands reach the handlebar`, () => {
    const a = dressed(build);
    play(a, { mode: 'bike', speed: 6 }, 2, () => {
      for (const { elbow } of a.parts.arms) {
        const hand = elbow.localToWorld(v.set(0, -SKELETON[build].fore - 0.05, 0));
        assert.ok(Math.hypot(hand.y - 0.985, hand.z + 0.40) < 0.08, `hand at ${hand.toArray().map(n => n.toFixed(2))}`);
      }
    });
  });

  test(`${build}: eyes blink but are open most of the time`, () => {
    const a = dressed(build), open = [];
    play(a, {}, 10, () => open.push(a.parts.meshes[build].eyes.scale.y), 1 / 60);
    assert.ok(Math.min(...open) < 0.2);
    assert.ok(open.filter(y => y > 0.95).length > 0.9 * open.length);
  });

  test(`${build}: no pose gives NaN, also with dt 0 and dt 1`, () => {
    for (const input of [{}, { talk: 1 }, { speed: 9.5, boost: true }, { ground: false }, { mode: 'bike', speed: 9 }, { mode: 'scooter', speed: 9 }, { mode: 'fly', speed: 30, vFwd: 30, vRight: -9 }, { mode: 'sit' }, { mode: 'swim', speed: 2 }]) {
      const a = dressed(build);
      for (const dt of [0, 1, 1 / 60, 0]) {
        a.animate({ ...stand, ...input, dt, time: dt * 7 });
        a.root.updateMatrixWorld(true);
        a.root.traverse(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite), JSON.stringify(input)));
      }
    }
  });
}

test('only the chosen build and hairstyle show, and an unknown hairstyle is short', () => {
  const a = createAvatar(solidMaterial()), { meshes, hairMeshes } = a.parts;
  for (const [body, hairStyle, hair] of [['male', 'fade', 'fade'], ['female', 'long', 'long'], ['male', 'mohawk', 'short'], ['female', undefined, 'short']]) {
    a.setOutfit({ ...AVATAR_PRESETS[body], hairStyle });
    for (const b of BUILDS) for (const m of Object.values(meshes[b]).flat()) assert.equal(m.visible, b === body);
    assert.deepEqual(Object.keys(hairMeshes).filter(k => hairMeshes[k].visible), [hair]);
  }
});

test('saved colors stay, and every tone is a color', () => {
  for (const outfit of [...Object.values(AVATAR_PRESETS), { ...AVATAR_PRESETS.male, skin: '#542e22', hair: '#ddba73', top: '#f2efdf', pants: '#7b8794', backpack: '#263545' }]) {
    const tones = tonesOf(outfit);
    assert.deepEqual(Object.keys(tones), TONES);
    for (const k of ['skin', 'hair', 'top', 'pants', 'backpack']) assert.equal(tones[k], outfit[k]);
    for (const k of TONES) assert.match(tones[k], /^#[0-9a-f]{6}$/);
  }
  assert.equal(tonesOf(AVATAR_PRESETS.female).trim, '#0055a2');
  const a = dressed('male'), { torso } = a.parts.meshes.male, c = new THREE.Color().fromBufferAttribute(torso.geometry.attributes.color, torso.userData.ranges.top[0][0]);
  assert.equal(`#${c.getHexString()}`, AVATAR_PRESETS.male.top);
});

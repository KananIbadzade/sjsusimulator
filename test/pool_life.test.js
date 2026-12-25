import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPoolLife, shuttle, GUARD_CHAIRS, WHISTLE } from '../src/pool_life.js';
import { createAvatar } from '../src/avatar.js';
import { solidMaterial } from '../src/look.js';
import { buildWorld, triangles } from './world.js';

const world = buildWorld(), pools = world.landmarks.group.getObjectByName('landmark:w1078136775').userData.pools;
const [mx, mz] = pools.place(56, 12), camera = new THREE.Vector3(mx, pools.deck + 2, mz), away = { x: mx, y: pools.deck, z: mz };
const life = createPoolLife({ pools }), at = (t, inWater = false, who = life) => { who.update(1 / 30, t, camera, null, away, inWater); return who.people.map(p => ({ ...p.person })); };
const depth = p => { const f = pools.floorAt(p.x, p.z); return f === null ? null : pools.level - f; };

test('twelve people, ten on phones, the same for the same time', () => {
  assert.equal(life.people.length, 12);
  assert.equal(createPoolLife({ pools, few: true }).people.length, 10);
  const other = createPoolLife({ pools });
  at(500, false, other); // somebody who came earlier
  at(1234.5).forEach((p, i) => { const q = at(1234.5, false, other)[i]; assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1e-9 && p.yaw === q.yaw); });
});

test('swimmers stay in deep water, away from walls and from each other, and turn round without a jump', () => {
  let last = null;
  for (let t = 0; t < 400; t += 0.2) {
    const now = at(t), wet = now.filter(p => p.mode === 'swim');
    assert.equal(wet.length, 7);
    for (const p of wet) {
      assert.ok(depth(p) > 1.2, `${t}: ${depth(p)} m of water at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
      assert.ok(pools.edge(p.x, p.z).d > 0.9, `${t}: too near to the edge`);
    }
    wet.forEach((a, i) => { for (const b of wet.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2); });
    if (last) now.forEach((p, i) => {
      assert.ok(Math.hypot(p.x - last[i].x, p.z - last[i].z) < 0.3, `${t}: person ${i} jumps`);
      assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw - last[i].yaw), Math.cos(p.yaw - last[i].yaw))) < 0.9, `${t}: person ${i} spins`);
    });
    last = now;
  }
});

test('the ball flies in an arc from hands to hands and stays over the water', () => {
  let last = null, top = 0;
  for (let t = 0; t < 60; t += 0.02) {
    const b = life.ballAt(t);
    assert.ok(depth(b) !== null && b.y > pools.level + 0.4, `${t}`);
    if (last) assert.ok(Math.hypot(b.x - last.x, b.y - last.y, b.z - last.z) < 0.25, `${t}: the ball jumps`);
    top = Math.max(top, b.y); last = b;
  }
  assert.ok(top > pools.level + 1.5 && top < pools.level + 3);
});

test('the others are on the deck: loungers, somebody at the edge, a lifeguard on a chair and one who walks', () => {
  for (let t = 0; t < 120; t += 1) {
    const dry = at(t).filter(p => p.mode !== 'swim');
    assert.equal(dry.filter(p => p.mode === 'lie').length, 2);
    for (const p of dry) assert.equal(depth(p), null, `${t}: ${p.mode} in the water`);
    const [chair, walker] = dry.slice(-2);
    assert.ok(Math.abs(chair.y + chair.seat - pools.deck - 1.78) < 0.03, 'on the seat');
    assert.equal(walker.y, pools.deck);
  }
  const feet = at(0).find(p => p.mode === 'sit' && p.y < pools.deck); // hips on the edge, feet under the water
  assert.ok(feet.y < pools.level - 0.1 && pools.edge(feet.x, feet.z).d < 0.3);
});

test('both lifeguards turn the head to a visitor in the water, and only then', () => {
  assert.ok(life.guards.every(g => { at(10); return g.person.watch === null; }));
  at(10, true);
  for (const { person: g } of life.guards) { const a = g.yaw + g.watch, d = Math.hypot(away.x - g.x, away.z - g.z); assert.ok(Math.hypot(g.x - Math.sin(a) * d - away.x, g.z - Math.cos(a) * d - away.z) < 0.01); }
  const avatar = createAvatar(solidMaterial(), 'swim'), pose = watch => { for (let i = 0; i < 60; i++) avatar.animate({ mode: 'foot', speed: 0, ground: true, phase: 0, dt: 1 / 30, time: 2, walkSpeed: 3, watch }); return avatar.parts.headPivot.rotation.y; };
  assert.ok(Math.abs(pose(0.9) - 0.9) < 0.05 && Math.abs(pose(3) - 1.25) < 0.05 && Math.abs(pose(null)) < 0.6, 'as far as a neck turns');
});

test('a whistle now and then, louder near the lifeguard, and nothing far from the pools', () => {
  at(0); let n = 0;
  for (let t = 0; t < 10 * WHISTLE; t += 0.5) { at(t); const loud = life.whistle(t, away); if (loud) { n++; assert.ok(loud < 1); } }
  assert.ok(n >= 9 && n <= 10, `${n} whistles`);
  life.update(1 / 30, 9999, new THREE.Vector3(-200, 5, 0), null, away, false);
  assert.ok(!life.group.visible && life.whistle(99999, away) === 0);
});

test('swimwear: no backpack, strap or shoe, and few triangles for chairs and ball', () => {
  const count = wear => Object.values(createAvatar(solidMaterial(), wear).parts.meshes.male).flat().reduce((n, m) => n + m.geometry.attributes.position.count, 0);
  assert.ok(count('swim') < count('') * 0.9, `${count('swim')} and ${count('')}`);
  assert.ok(!createAvatar(solidMaterial(), 'swim').parts.meshes.male.torso.userData.ranges.backpack);
  let n = 0; for (const o of life.group.children.filter(c => c.isMesh)) triangles(o, () => n++);
  assert.ok(n < 3000, `${n} triangles`);
  assert.equal(GUARD_CHAIRS.length, 3);
});

test('back and forth: from one end to the other with a rest at both', () => {
  assert.deepEqual([shuttle(10, 1, 2, 5).at, shuttle(10, 1, 2, 11).at, shuttle(10, 1, 2, 11).stop, shuttle(10, 1, 2, 17).at, shuttle(10, 1, 2, 23).stop, shuttle(10, 1, 2, 24).at], [0.5, 1, 1, 0.5, 1, 0]);
});

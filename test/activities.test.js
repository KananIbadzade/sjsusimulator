// What a visitor can do with G: the ball game with the dog and the photo at the arch, played without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createPlayer } from '../src/player.js';
import { createActivities } from '../src/activities.js';
import { createDog, gameAt, landing, CYCLE, HOME } from '../src/dog.js';
import { createPhotoSpot, poseAt, capLift, BEAT, YOURS, GRADUATE } from '../src/photo_spot.js';
import { createAvatar, gowned, AVATAR_PRESETS } from '../src/avatar.js';
import { WAVES } from '../src/moves.js';
import { MOVES } from '../src/live_format.js';
import { solidMaterial } from '../src/look.js';
import { onBlanket } from '../src/lawn_life.js';
import { Grid, inside } from '../src/geom.js';

let press = null;
globalThis.addEventListener = (type, f) => { if (type === 'keydown' && f.toString().includes('KeyG')) press = f; };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), DT = 1 / 30;
const G = (target = { tagName: 'CANVAS' }) => press({ code: 'KeyG', target });

function scene(make) {
  const crowd = { people: [], set(i, p) { this.people[i] = { ...p }; }, hide(i) { this.people[i] = null; } }, hint = {}, button = {};
  const player = createPlayer({ camera: new THREE.PerspectiveCamera(), dom: { addEventListener() {} }, heightAt: () => 0, buildings: { grid: new Grid(16), records: [] }, playing: () => true });
  const it = make(crowd), activities = createActivities({ player, dom: { addEventListener() {} }, hint, button, note: {}, playButton: {}, playing: () => true }), look = new THREE.Vector3(0, 0, -1);
  activities.add(it);
  const s = { it, player, crowd, hint, button, now: CYCLE * 1000, text: () => (hint.hidden === false ? hint.textContent : null) };
  s.run = (seconds, each = () => {}) => { for (let t = 0; t < seconds; t += DT) { s.now += DT; player.update(DT); it.update(DT, s.now, player, player.pos, look); activities.update(); each(); } };
  return s;
}
const dogScene = () => scene(crowd => createDog({ heightAt: () => 0, crowd, slot: 0, open: () => true }));
const photoScene = () => scene(crowd => createPhotoSpot({ standing: () => 0, crowd, slot: 0 }));

test('the ball and the dog stay on open lawn, whatever the round', () => {
  const { ground, streets, trees, buildings } = buildWorld();
  for (let n = 0; n < 200; n++) {
    const p = landing(n);
    for (let k = 0.2; k <= 1; k += 0.1) {
      const x = HOME.x + (p.x - HOME.x) * k, z = HOME.z + (p.z - HOME.z) * k;
      assert.ok(!ground.blocked(x, z) && !streets.covers(x, z) && !buildings.grid.at(x, z).some(b => inside(b.collide || b.rings, x, z)), `round ${n}: ${x}, ${z}`);
      assert.ok(!trees.nearCount(x, z, 0.9) && !onBlanket(x, z), `round ${n}: a tree or a blanket at ${x}, ${z}`);
    }
  }
});

test('the game of the clock has no jumps, also from one round to the next', () => {
  let last = gameAt(0);
  for (let t = DT; t < CYCLE * 6; t += DT) {
    const g = gameAt(t);
    assert.ok(far(g.dog, last.dog) < 9 * DT, `the dog at ${t}`);
    if (g.ball && last.ball) assert.ok(Math.hypot(far(g.ball, last.ball), g.ball.y - last.ball.y) < 16 * DT, `the ball at ${t}`);
    assert.ok(!g.ball || g.ball.y > 0);
    last = g;
  }
});

test('a visitor throws, gets the ball back, pets the dog, and walks away', () => {
  const s = dogScene(), { player, it } = s;
  player.go(HOME.x + 2.5, HOME.z - 1.5); player.look(Math.atan2(8, -12));
  s.run(4); assert.equal(s.text(), null, 'the dog is busy');
  s.run(7); assert.equal(s.text(), 'G  Throw the ball'); assert.equal(s.button.textContent, 'Throw');
  G({ tagName: 'INPUT' }); assert.equal(it.round, null, 'not while somebody types');
  G(); assert.equal(it.round.state, 'throw'); assert.equal(player.state.act.name, 'throw');
  let most = 0; s.run(9, () => { most = Math.max(most, far(it.dog, player.pos)); });
  assert.ok(most > 8, `the dog ran ${most} m`); assert.equal(it.round.state, 'wait'); assert.ok(far(it.dog, player.pos) < 1.5);
  assert.equal(s.text(), 'G  Pet the dog');
  G(); assert.equal(player.state.act.name, 'pet'); s.run(3); assert.equal(s.text(), 'G  Throw the ball');
  player.go(0, 0); player.pos.set(HOME.x + 40, 0, HOME.z); s.run(DT * 3); assert.equal(s.text(), null);
  s.run(CYCLE * 2); assert.equal(it.round, null, 'home again'); assert.ok(far(it.dog, HOME) < 16);
  player.pos.set(HOME.x + 300, 0, HOME.z); s.run(DT * 2); assert.equal(s.crowd.people[0], null); assert.ok(!it.group.visible);
});

test('without being asked again the dog goes home after a while', () => {
  const s = dogScene();
  s.player.go(HOME.x + 2.5, HOME.z - 1.5); s.run(11); G(); s.run(9); assert.equal(s.it.round.state, 'wait');
  s.run(14 + CYCLE * 2); assert.equal(s.it.round, null);
});

test('the cap goes up once per round of poses and comes back to the head', () => {
  const names = new Set(); let top = 0, last = null;
  for (let t = 0; t < BEAT * 4; t += DT / 2) {
    const p = poseAt(t), lift = capLift(p); names.add(p.name);
    if (lift === null) assert.ok(last === null || last < 0.1, 'back on the head'); else { assert.ok(last !== null || lift < 0.1); top = Math.max(top, lift); if (p.flash) assert.ok(lift > 1.5, 'the picture shows the cap in the air'); }
    last = lift;
  }
  assert.equal(names.size, 4); assert.ok(top > 1.8);
});

test('a visitor poses in cap and gown until G, a step, a jump or the map', () => {
  const s = photoScene(), { player } = s, gown = () => player.rig.children[0].children.filter(o => o.visible).length === 1 && player.rig.children[0].children[0].visible === false;
  const join = () => { player.go(YOURS.x - 2, YOURS.z + 2); s.run(0.2); assert.equal(s.text(), 'G  Pose in cap and gown'); G(); s.run(0.5); assert.ok(s.it.joined && gown()); };
  join(); s.run(BEAT * 5); assert.ok(s.it.joined, 'as long as the visitor likes'); assert.ok(far(player.pos, YOURS) < 0.01 && far(YOURS, GRADUATE) > 0.9);
  assert.equal(s.text(), 'G  Stop posing');
  for (const [what, end] of Object.entries({ G, step: () => { player.stick.y = 1; }, jump: () => player.jump(), map: () => player.go(0, 0), bike: () => player.setMode('bike') })) {
    if (!s.it.joined) join();
    end(); s.run(0.3); player.clearInput();
    assert.ok(!s.it.joined && !gown() && !player.state.act, what);
    s.run(1); player.setMode('foot');
  }
});

test('the gown hides the legs, has no backpack, and every gesture keeps the feet on the ground', () => {
  assert.equal(WAVES.length, MOVES);
  for (const wear of ['', 'gown']) for (const body of ['male', 'female']) {
    const a = createAvatar(solidMaterial(), wear), box = new THREE.Box3(); a.setOutfit(wear ? gowned(AVATAR_PRESETS[body]) : AVATAR_PRESETS[body]);
    assert.equal(!!a.parts.meshes[body].cap, wear === 'gown'); assert.equal(!!a.parts.meshes[body].torso.userData.ranges.backpack, wear === '');
    for (const gesture of ['throw', 'pet', 'camera', 'hips', 'proud', 'cheer', 'toss', 'kick', 'stop', 'bump', 'lift', 'spike', ...WAVES.map(w => w.name)]) for (let p = 0; p <= 1; p += 0.1) {
      for (let i = 0; i < 20; i++) a.animate({ mode: 'foot', speed: 0, ground: true, phase: 0, dt: DT, time: 3, walkSpeed: 3, gesture, progress: p });
      a.root.updateMatrixWorld(true);
      box.makeEmpty(); for (const m of a.parts.meshes[body].shin) box.expandByObject(m, true);
      assert.ok(Math.abs(box.min.y) < 0.05, `${wear} ${body} ${gesture} ${p}: ${box.min.y}`);
    }
  }
});

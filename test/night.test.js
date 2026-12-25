// Who is on campus at night, and what happens to a visitor's game when night falls and when it is day again.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { isNight, setHour, setIndoors, TIMES } from '../src/look.js';
import { createActivities } from '../src/activities.js';
import { createPlayer } from '../src/player.js';
import { createDog, HOME } from '../src/dog.js';
import { createPhotoSpot, YOURS } from '../src/photo_spot.js';
import { createSoccer, FIELD } from '../src/soccer.js';
import { createVolleyball, COURT } from '../src/volleyball.js';
import { createPoolLife } from '../src/pool_life.js';
import { createNature, FLOWERS } from '../src/nature.js';
import { createStudents, lightAt } from '../src/students.js';
import { createSeats } from '../src/seats.js';
import { buildBlankets } from '../src/lawn_life.js';
import { lampsIn } from '../src/lamps.js';
import { shootingStar } from '../src/sky.js';
import { Grid } from '../src/geom.js';

globalThis.addEventListener ??= () => {};
const world = buildWorld(), lamps = [...world.props.lamps, ...lampsIn(world.landmarks.group, world.standing)], away = { x: 5000, y: 0, z: 5000 };
const DT = 1 / 30, look = new THREE.Vector3(0, 0, -1), T0 = 1766440000;

test('night is the hour that the visitor chose, also inside the Event Center', () => {
  assert.deepEqual(TIMES.map(t => { setHour(t.hour); return isNight(); }), [false, false, false, true]);
  setIndoors(true); assert.ok(isNight()); setIndoors(false); setHour(14); assert.ok(!isNight());
});

test('at night about a third of the students are left, on lit walks and near lamps, and by day all come back', () => {
  const drawn = new Set(), crowd = { set: i => drawn.add(i), hide: i => drawn.delete(i) }, seats = createSeats({ benches: world.props.benches, heightAt: world.standing });
  const all = createStudents({ crowd, seats, floor: world.floor, lamps }), { people } = all, count = (few, night) => { all.update(DT, T0, away, few, night); return drawn.size; };
  for (const few of [false, true]) {
    const day = people.filter(p => !few || p.few).length, late = people.filter(p => p.late && (!few || p.few)).length;
    assert.ok(late <= day * 0.36 && late >= day * 0.25, `${late} of ${day}`);
    const before = count(few, false), dark = count(few, true);
    assert.ok(dark <= late && dark < before / 2, `${before} by day, ${dark} at night`);
    assert.ok(people.every(p => !p.shown || p.late));
    assert.equal(count(few, false), before, 'day again');
  }
  count(false, true);
  assert.deepEqual(people.filter(p => p.shown && p.rest).map(p => p.rest.pose), ['back', 'back'], 'on the grass: the two who look at the sky');
  assert.ok(people.filter(p => p.seat && !p.late).every(p => !p.seat.spot.by), 'their benches are free');
  for (const p of people) if (p.late && (p.seat || p.stand)) assert.ok(lightAt(lamps, p.x, p.z) > 0, `a lamp near ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
  const lit = p => { const q = p.T.pts.filter((_, i) => i % 6 === 0); return q.filter(a => lightAt(lamps, a.x, a.z) > 0).length / q.length; }, mean = l => l.reduce((s, p) => s + lit(p), 0) / l.length;
  const walkers = people.filter(p => p.T), late = mean(walkers.filter(p => p.late)), rest = mean(walkers.filter(p => !p.late));
  assert.ok(late > rest + 0.05 && late > 0.5, `lit for ${late.toFixed(2)} of the way, the others ${rest.toFixed(2)}`);
  people.forEach(p => { if (p.seat) p.seat.spot.by = null; });
});

test('the blankets go with their people, but not the one of the two who look at the sky', () => {
  const blankets = buildBlankets(world.heightAt), seen = () => blankets.children.filter(m => m.visible).length;
  assert.equal(seen(), 2); blankets.userData.setNight(true); assert.equal(seen(), 1); blankets.userData.setNight(false); assert.equal(seen(), 2);
});

// Everything with the key G: what a visitor sees by day, at night, and by day again.
function scene(make) {
  const people = [], crowd = { set: (i, p) => { people[i] = p; }, hide: i => { people[i] = null; } }, hint = {};
  const player = createPlayer({ camera: new THREE.PerspectiveCamera(), dom: { addEventListener() {} }, heightAt: () => 0, buildings: { grid: new Grid(16), records: [] }, playing: () => true });
  const it = make(crowd), activities = createActivities({ player, dom: { addEventListener() {} }, hint, button: {}, note: {}, playButton: {}, playing: () => true });
  activities.add(it);
  const s = { it, player, people, press: activities.press, now: T0, text: () => (hint.hidden === false ? hint.textContent : null) };
  s.run = (seconds, night = false) => { for (let t = 0; t < seconds; t += DT) { s.now += DT; player.update(DT); it.update(DT, s.now, player, player.pos, look, night); activities.update(); } };
  return s;
}
const PLACES = {
  soccer: [() => createSoccer({ heightAt: () => 0 }), FIELD.x + 2, FIELD.z + 6, 'Play soccer', s => s.it.match],
  volleyball: [() => createVolleyball({ heightAt: () => 0 }), COURT.x + 2, COURT.z + 3, 'Play volleyball', s => s.it.match],
  'the photo': [crowd => createPhotoSpot({ standing: () => 0, crowd, slot: 0 }), YOURS.x, YOURS.z + 1, 'Pose in cap and gown', s => s.it.joined],
  'the dog': [crowd => createDog({ heightAt: () => 0, crowd, slot: 0, open: () => true }), HOME.x + 1, HOME.z + 1, 'Throw the ball', s => s.it.round],
};
for (const [name, [make, x, z, text, busy]] of Object.entries(PLACES)) test(`${name}: nobody is there at night, a visitor's game ends cleanly, and by day it goes on`, () => {
  const s = scene(make), { player, it } = s, until = () => { for (let k = 0; k < 900 && !s.text()?.includes(text); k++) s.run(DT); assert.ok(s.text()?.includes(text), `by day: ${s.text()}`); };
  const seen = () => { const out = []; it.group.traverseVisible(o => { if (o.isMesh && (!o.isInstancedMesh || o.count)) out.push(o); }); return out.length; };
  player.go(x, z); s.run(0.2); until();
  s.press(); s.run(0.2); assert.ok(busy(s), 'joined');
  s.run(0.1, true);
  assert.ok(!busy(s), 'left'); assert.equal(s.text(), null); assert.equal(it.offer(player), null);
  assert.ok(!s.people[0]); assert.ok(seen() <= (name === 'soccer' || name === 'volleyball' ? 1 : 0), `${seen()} things are still there`); // the lines and the net
  assert.deepEqual([player.state.wide, player.state.face, !!player.state.gown, player.state.act?.still ?? false], [0, null, false, false]);
  s.press(); s.run(30, true); assert.equal(s.text(), null, 'the key does nothing');
  const here = { x: FIELD.x, y: 0, z: FIELD.z }; it.resolveCollision(here, 0.4); assert.deepEqual([here.x, here.z], [FIELD.x, FIELD.z], 'nobody is in the way');
  until(); s.press(); s.run(0.2); assert.ok(busy(s), 'joined again');
});

test('at night the net still stands, the pools are empty but for the chairs, and the bees sleep', () => {
  const net = createVolleyball({ heightAt: () => 0 }), s = scene(() => net);
  s.player.go(COURT.x, COURT.z + 3); s.run(0.1, true);
  const p = { x: COURT.x, y: 0, z: COURT.z }; net.resolveCollision(p, 0.4); assert.ok(Math.hypot(p.x - COURT.x, p.z - COURT.z) > 0.4, 'the net');
  const { pools } = world.landmarks.group.getObjectByName('landmark:w1078136775').userData, life = createPoolLife({ pools }), [x, z] = pools.place(56, 12), eye = new THREE.Vector3(x, pools.deck + 2, z);
  const seen = night => { life.update(DT, T0, eye, null, eye, false, night); let n = 0; life.group.traverseVisible(o => { if (o.isMesh && (!o.isInstancedMesh || o.count)) n++; }); return n; };
  assert.ok(seen(false) > 5); assert.equal(seen(true), 1); const guard = life.people.at(-1).person, q = { x: guard.x, y: guard.y, z: guard.z }; life.resolveCollision(q, 0.4); assert.equal(q.x, guard.x);
  assert.equal(life.whistle(T0, eye) + life.whistle(T0 + 60, eye), 0); assert.ok(seen(false) > 5);
  const nature = createNature({ heightAt: () => 0, trees: { oneNear: () => null } }), bees = nature.group.children[0], [bx, bz] = FLOWERS[0];
  nature.update(DT, { x: bx, z: bz }, true, false); assert.ok(bees.count > 0); nature.update(DT, { x: bx, z: bz }, true, true); assert.equal(bees.count, 0);
});

test('a shooting star is rare and short, starts over the trees and falls', () => {
  let seen = 0, count = 0, was = null;
  for (let t = 0; t < 4000; t += 0.05) {
    const s = shootingStar(t);
    if (s) { seen += 0.05; if (!was) count++; assert.ok(s.from.y > 0.4 && s.to.y > 0.1 && s.to.y < s.from.y); }
    was = s;
  }
  assert.equal(count, 100); assert.ok(seen / count < 1, `${(seen / count).toFixed(2)} s each`);
});

// The soccer game on the lawn: the pair by the clock, and a visitor who joins, plays badly, and leaves in every possible way.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createPlayer } from '../src/player.js';
import { createSoccer, gameAt, onField, FIELD, BEAT } from '../src/soccer.js';
import { kickTo, moveBall, landingOf } from '../src/ball.js';
import { bodyParts } from '../src/avatar_design.js';
import { onBlanket } from '../src/lawn_life.js';
import { Grid, inside, rng } from '../src/geom.js';

globalThis.addEventListener ??= () => {};
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), look = new THREE.Vector3(0, 0, -1);
function scene({ dt = 1 / 30, seed = 1 } = {}) {
  const player = createPlayer({ camera: new THREE.PerspectiveCamera(), dom: { addEventListener() {} }, heightAt: () => 0, buildings: { grid: new Grid(16), records: [] }, playing: () => true });
  const game = createSoccer({ heightAt: () => 0, random: rng(seed) }), s = { game, player, now: BEAT * 1000 };
  s.run = (seconds, each = () => {}) => { for (let t = 0; t < seconds; t += dt) { s.now += dt; player.update(dt); game.update(dt, s.now, player, player.pos, look); each(); } };
  s.join = () => { player.go(FIELD.x + 2, FIELD.z + 6); s.run(0.2); assert.equal(game.offer(player).label, 'Play'); game.press(player); s.run(0.1); assert.ok(game.match); };
  s.face = p => player.look(Math.atan2(-(p.x - player.pos.x), -(p.z - player.pos.z)));
  s.click = held => { game.hold(true, player); s.run(held); game.hold(false, player); };
  s.until = (test, most = 30) => { let t = 0; while (!test() && t < most) { s.run(dt); t += dt; } assert.ok(test(), `not within ${most} s: ${test}`); };
  // runs after the ball like a person who watches the ring
  s.chase = () => { const m = game.match, g = m.by === null && m.to === 'me' ? landingOf(m.ball) : null; player.stick.y = 0; if (g && far(g, player.pos) > 0.4) { s.face(g); player.stick.y = Math.min(1, far(g, player.pos)); } };
  return s;
}

test('the field lies on open lawn, away from beds, trees, walks and picnics', () => {
  const { ground, streets, trees, buildings } = buildWorld();
  for (let x = FIELD.x - 22; x < FIELD.x + 22; x += 0.7) for (let z = FIELD.z - 22; z < FIELD.z + 22; z += 0.7) {
    if (!onField({ x, z }, 1)) continue;
    assert.ok(!ground.blocked(x, z) && !streets.covers(x, z) && !trees.nearCount(x, z, 1.5) && !onBlanket(x, z) && !buildings.grid.at(x, z).some(b => inside(b.collide || b.rings, x, z)), `${x}, ${z}`);
  }
});

test('by the clock: no jumps, long balls, always on the field', () => {
  const dt = 1 / 30; let last = gameAt(0);
  for (let t = dt; t < BEAT * 12; t += dt) {
    const g = gameAt(t);
    assert.ok(Math.hypot(far(g.ball, last.ball), g.ball.y - last.ball.y) < 20 * dt, `ball at ${t}`);
    g.players.forEach((p, i) => { assert.ok(far(p, last.players[i]) < 7 * dt, `player ${i} at ${t}`); assert.ok(onField(p)); });
    assert.ok(onField(g.ball) && g.ball.y >= 0);
    last = g;
  }
  const g = gameAt(BEAT * 7 + 0.01); assert.ok(far(g.players[0], g.players[1]) > 16);
});

test('a kick lands where it was aimed, bounces, and comes to rest', () => {
  const b = { x: 0, y: 0, z: 0 }, to = { x: 12, z: -9 }; Object.assign(b, kickTo(b, to, 1.6));
  const l = landingOf(b); assert.ok(far(l, to) < 1e-9 && Math.abs(l.time - 1.6) < 1e-9);
  let top = 0, t = 0; while (t < 1.6) { moveBall(b, 1 / 120); top = Math.max(top, b.y); t += 1 / 120; }
  assert.ok(far(b, to) < 0.4 && top > 2.8);
  for (t = 0; t < 8; t += 1 / 60) moveBall(b, 1 / 60);
  assert.ok(b.vx === 0 && b.vz === 0 && b.y === 0 && far(b, to) < 15);
});

for (const dt of [1 / 60, 1 / 30, 0.1]) test(`a triangle of passes, ${Math.round(1 / dt)} frames a second`, () => {
  const s = scene({ dt, seed: 7 }), { game, player } = s; s.join();
  let mine = 0, best = 0;
  s.run(90, () => {
    const m = game.match; assert.ok(m, 'still in the game'); best = Math.max(best, m.passes);
    if (m.by === 'me') { player.stick.y = 0; s.face(game.people[mine % 2]); game.hold(true, player); if (mine++ % 2) game.hold(false, player); } else { game.hold(false, player); s.chase(); }
    assert.ok(Number.isFinite(m.ball.x + m.ball.y + m.ball.z) && onField(m.ball, 14));
    for (const p of game.people) assert.ok(onField(p, 6));
  });
  assert.ok(mine >= 6, `${mine} balls for the visitor`); assert.ok(best >= 9, `best ${best} in a row`);
  assert.match(game.offer(player).note, /in a row|Pass the ball/);
});

test('the ball runs with the visitor and stops at the line', () => {
  const s = scene(), { game, player } = s; s.join(); s.until(() => { s.chase(); return game.match.by === 'me'; });
  player.look(Math.PI); player.stick.y = 1;
  s.run(1); assert.equal(game.match.by, 'me'); assert.ok(far(game.match.ball, player.pos) < 1.1);
  s.until(() => !onField(player.pos)); s.run(0.8);
  assert.ok(game.match && onField(game.match.ball), 'the ball stays inside');
  s.run(2); assert.equal(game.match, null, 'two seconds outside end the game'); assert.equal(game.offer(player), null);
});

test('a ball shot away comes back, and the count starts again', () => {
  const s = scene(), { game, player } = s; s.join(); s.until(() => { s.chase(); return game.match.by === 'me'; });
  player.stick.y = 0; const away = game.people.reduce((a, p) => [a[0] + p.x - player.pos.x, a[1] + p.z - player.pos.z], [0, 0]);
  player.look(Math.atan2(away[0], away[1])); s.click(0.5); assert.notEqual(game.match.by, 'me');
  s.until(() => !onField(game.match.ball, 0.2) || !game.match.ball.vx, 5); s.run(0.1); assert.equal(game.match.passes, 0);
  s.until(() => typeof game.match.by === 'number', 7); assert.ok(onField(game.people[game.match.by], 6));
});

test('every way out, also while the ball flies, and the two go on', () => {
  const ways = { G: s => s.game.press(s.player), bike: s => s.player.setMode('bike'), Superman: s => s.player.setMode('fly'), map: s => s.player.go(0, 0), 'map near': s => s.player.go(FIELD.x - 9, FIELD.z + 4) };
  for (const [name, out] of Object.entries(ways)) for (const flying of [true, false]) {
    const s = scene({ seed: 3 }); s.join(); s.until(() => (s.game.match.ball.y > 1) === flying);
    out(s); s.run(0.1); assert.equal(s.game.match, null, name);
    s.game.hold(true, s.player); s.game.hold(false, s.player); // a click now does nothing
    s.player.setMode('foot'); s.player.go(FIELD.x, FIELD.z + 20); s.run(12);
    gameAt(s.now).players.forEach((p, i) => assert.ok(far(p, s.game.people[i]) < 0.2, `${name}: back in the game of the clock`));
    s.join(); assert.ok(s.game.match, 'and again');
  }
});

test('who does nothing for a minute leaves, and a page in the background does no harm', () => {
  const s = scene(); s.join(); s.run(50); assert.ok(s.game.match); s.run(12); assert.equal(s.game.match, null);
  s.run(5); s.join(); s.now += 3600; s.run(1); assert.ok(s.game.match && onField(s.game.match.ball, 14));
});

test('players wear no backpack', () => { for (const sex of ['male', 'female']) assert.ok(!bodyParts(sex, 'sport').torso.some(([tone]) => tone === 'backpack' || tone === 'strap')); });

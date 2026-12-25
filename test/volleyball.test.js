// Volleyball: the rules as numbers, the game by the clock, and a visitor who plays, misses, and leaves.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createPlayer } from '../src/player.js';
import { createMatch, LONG, WIDE, NET, POINTS } from '../src/volley_match.js';
import { createVolleyball, world as place, local, COURT, CYCLE } from '../src/volleyball.js';
import { onBlanket } from '../src/lawn_life.js';
import { planTracks } from '../src/students.js';
import { Grid, inside, rng } from '../src/geom.js';

globalThis.addEventListener ??= () => {};
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), view = new THREE.Vector3(0, 0, -1);
function scene({ dt = 1 / 30, seed = 1 } = {}) {
  let game = null;
  const player = createPlayer({ camera: new THREE.PerspectiveCamera(), dom: { addEventListener() {} }, heightAt: () => 0, buildings: { grid: new Grid(16), records: [] }, playing: () => true, resolveCollision: (pos, r) => game?.resolveCollision(pos, r) });
  game = createVolleyball({ heightAt: () => 0, random: rng(seed) });
  const s = { game, player, now: CYCLE * 1000 };
  s.run = (seconds, each = () => {}) => { for (let t = 0; t < seconds; t += dt) { s.now += dt; player.update(dt); game.update(dt, s.now, player, player.pos, view); each(); } };
  s.join = (v = -4) => { const p = place(1, v); player.go(p.x, p.z); s.run(0.2); assert.equal(game.offer(player)?.label, 'Play'); game.press(player); s.run(0.1); assert.ok(game.match); };
  // plays like a person: runs into the yellow ring, and jumps for a lifted ball
  s.bot = (jump = true) => { const m = game.match, f = m.flight, { stick } = player; stick.x = stick.y = 0; const yours = f && m.who === m.me, p = local(player.pos), to = yours ? f.b : m.home(m.me), w = place(to.u, to.v), d = far(w, player.pos);
    if (d > 0.3) { player.look(Math.atan2(-(w.x - player.pos.x), -(w.z - player.pos.z))); stick.y = Math.min(1, d * 1.2); stick.boost = d > 2.5; } else { const n = place(p.u, 0); player.look(Math.atan2(-(n.x - player.pos.x), -(n.z - player.pos.z))); }
    if (jump && yours && f.kind === 'set' && f.time - f.t < 0.34 && f.time - f.t > 0.1 && player.state.ground) player.jump(); };
  return s;
}

test('the court lies on open lawn, away from trees, walks, routes and beds', () => {
  const { ground, streets, trees, buildings, heightAt } = buildWorld(), h = heightAt(COURT.x, COURT.z), pts = planTracks().flatMap(T => T.pts);
  for (let u = -WIDE - 1.5; u <= WIDE + 1.5; u += 0.6) for (let v = -LONG - 1.5; v <= LONG + 1.5; v += 0.6) {
    const { x, z } = place(u, v);
    assert.ok(!ground.blocked(x, z) && !streets.covers(x, z) && !trees.nearCount(x, z, 3) && !onBlanket(x, z) && !buildings.grid.at(x, z).some(b => inside(b.collide || b.rings, x, z)), `${x}, ${z}`);
    assert.ok(Math.abs(heightAt(x, z) - h) < 0.5, `not level at ${x}, ${z}: ${heightAt(x, z) - h}`);
    assert.ok(!pts.some(p => Math.hypot(p.x - x, p.z - z) < 1), `a route at ${x}, ${z}`);
  }
});

test('the rules: over the net, at most three touches, right points, change of sides at 11', () => {
  let games = 0, points = 0, longest = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const m = createMatch({ random: rng(seed) }); let last = { ...m.ball }, score = [0, 0], side = m.flip;
    m.turned = () => { games++; assert.equal(m.flip, -side); side = m.flip; score = [0, 0]; };
    for (let i = 0; i < 60 * 400; i++) {
      m.step(1 / 60);
      const b = m.ball, step = Math.hypot(b.u - last.u, b.v - last.v, b.y - last.y);
      assert.ok(Number.isFinite(step) && step < 0.6, `the ball jumps ${step} m`);
      if (b.v * last.v < 0 && m.phase === 'fly') assert.ok(b.y > NET + 0.1, `through the net at ${b.y}`);
      assert.ok(m.touches <= 3); longest = Math.max(longest, m.rally);
      const now = m.score[0] + m.score[1], was = score[0] + score[1];
      if (now !== was) { points++; assert.equal(now, was + 1); assert.ok(Math.max(...m.score) <= POINTS); score = [...m.score]; }
      if (m.phase === 'fly') m.players.forEach((p, k) => assert.ok(p.v * m.side(k) > 0, 'everybody stays on the own side'));
      last = { ...b };
    }
  }
  assert.ok(games >= 6 && points > 120 && longest > 12, `${games} games, ${points} points, ${longest} touches`);
});

test('by the clock everybody sees the same, whenever they came, and nobody jumps', () => {
  const a = scene(), b = scene({ dt: 1 / 45 }), at = place(0, 12);
  for (const s of [a, b]) { s.player.go(at.x, at.z); }
  b.now += 17.3; a.run(30); b.run(12.7);
  b.now = a.now; a.run(0.001); b.run(0.001); b.now = a.now; a.game.update(0, a.now, a.player, a.player.pos, view); b.game.update(0, a.now, b.player, b.player.pos, view);
  assert.ok(Math.hypot(a.game.shown.ball.u - b.game.shown.ball.u, a.game.shown.ball.v - b.game.shown.ball.v) < 1e-9);
  let last = null, lastBall = null; a.run(CYCLE * 4, () => {
    const p = a.game.people.map(q => ({ x: q.x, z: q.z })), ball = place(a.game.shown.ball.u, a.game.shown.ball.v);
    if (last) { p.forEach((q, i) => assert.ok(far(q, last[i]) < 0.45, `player ${i} jumps ${far(q, last[i])} m`)); assert.ok(far(ball, lastBall) < 1, 'the ball jumps'); }
    last = p; lastBall = ball;
  });
});

for (const dt of [1 / 60, 1 / 30, 0.08]) test(`a visitor plays whole games, ${Math.round(1 / dt)} frames a second`, () => {
  const s = scene({ dt, seed: 5 }), { game, player } = s; s.join();
  let hard = 0, touches = 0, games = 0, side = game.match.side(game.match.me), rally = 0, seen = null;
  s.run(420, () => {
    const m = game.match; assert.ok(m, 'still in the game'); s.bot();
    if (m.last === m.me && m.rally !== rally) { touches++; if (m.flight?.kind === 'hard' && m.flight !== seen) { hard++; seen = m.flight; } } rally = m.rally;
    if (m.side(m.me) !== side) { games++; side = m.side(m.me); assert.ok(local(player.pos).v * side > 0, 'the visitor changed sides too'); }
    const { u, v } = local(player.pos); assert.ok(v * side > 0 && Math.abs(v) < LONG + 2 && Math.abs(u) < WIDE + 1.5, `left the half: ${u}, ${v}`);
  });
  assert.ok(touches > 30 && hard > 4 && games >= 1, `${touches} touches, ${hard} hard hits, ${games} games`);
  assert.match(game.offer(player).note, /^(You \d+ : \d+ Them|You win .*|They win .*)$/);
});

test('without a jump the ball still goes over, and who stands still loses points but breaks nothing', () => {
  const s = scene({ seed: 9 }); s.join(); let over = 0, last = null;
  s.run(120, () => { s.bot(false); const m = s.game.match; if (m.last === m.me && m.flight?.kind === 'soft' && m.flight !== last) { over++; last = m.flight; } }); assert.ok(over > 2, `${over} soft balls`);
  const t = scene({ seed: 2 }); t.join(); t.run(55); assert.ok(t.game.match.score[1] > 0); t.run(8); assert.equal(t.game.match, null, 'gone after a minute');
});

test('every way out, also in the middle of a jump, and the four go on', () => {
  const ways = { G: s => s.game.press(s.player), bike: s => s.player.setMode('bike'), Superman: s => s.player.setMode('fly'), map: s => s.player.go(0, 0), sit: s => { s.player.state.mode = 'sit'; } };
  for (const [name, out] of Object.entries(ways)) for (const v of [-4, 4]) {
    const s = scene({ seed: 4 }); s.join(v); s.run(6, () => s.bot()); if (name !== 'sit') s.player.jump(); s.run(0.1); out(s); s.run(0.1);
    assert.equal(s.game.match, null, name); assert.equal(s.player.state.wide, 0);
    s.player.state.mode = 'foot'; const p = place(0, 14); s.player.go(p.x, p.z); s.run(6);
    s.game.shown.players.forEach((q, i) => assert.ok(far(place(q.u, q.v), s.game.people[i]) < 0.01, `${name}: back in the game of the clock`));
  }
});

test('nobody walks through the net, but round it', () => {
  const s = scene(), a = place(0.5, -2.5); s.player.go(a.x, a.z); s.run(0.1); const b = place(0.5, 5); s.player.look(Math.atan2(-(b.x - a.x), -(b.z - a.z))); s.player.stick.y = 1; s.run(2);
  assert.ok(local(s.player.pos).v < 0, 'stopped at the net');
});

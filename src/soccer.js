// soccer.js: two students pass long balls to each other on the lawn between the science building and MacQuarrie Hall. A visitor can
// join, and the pair becomes a triangle.
//
// Without a visitor the clock alone says where the ball and the two are, so everybody sees the same. Who joins gets an own copy of
// the game, played step by step, until they leave; then the two run back to where the clock has them.
import * as THREE from 'three';
import { kickTo, moveBall, landingOf, soccerBall, landingRing } from './ball.js';
import { createCrowd } from './crowd.js';
import { paint, solidMaterial } from './look.js';

export const FIELD = { x: -99, z: 215, long: 15, wide: 9.5 }; // the middle, and half of each side; in line with the campus buildings
export const BEAT = 4.4;                          // seconds from one pass to the next
const FLY = 2, SEE = 150, R = 0.125, RUN = 5.6, ME = 'me';
const world = (u, v) => ({ x: FIELD.x + 0.8585 * u + 0.5128 * v, z: FIELD.z - 0.5128 * u + 0.8585 * v });
const local = p => { const x = p.x - FIELD.x, z = p.z - FIELD.z; return { u: 0.8585 * x - 0.5128 * z, v: 0.5128 * x + 0.8585 * z }; };
export const onField = (p, more = 0) => { const { u, v } = local(p); return Math.abs(u) <= FIELD.long + more && Math.abs(v) <= FIELD.wide + more; };
function keepIn(p, more = 0) { const { u, v } = local(p), a = FIELD.long + more, b = FIELD.wide + more; return world(Math.min(a, Math.max(-a, u)), Math.min(b, Math.max(-b, v))); }

const mix = (a, b, t) => a + (b - a) * t, between = (a, b, t) => ({ x: mix(a.x, b.x, t), z: mix(a.z, b.z, t) });
const clamp = t => Math.min(1, Math.max(0, t)), ease = t => { const f = clamp(t); return f * f * (3 - 2 * f); };
const turned = a => Math.atan2(Math.sin(a), Math.cos(a)), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z)), ahead = (p, yaw, d) => ({ x: p.x - Math.sin(yaw) * d, z: p.z - Math.cos(yaw) * d });
const chance = n => { const v = Math.sin(n * 91.3 + 4.1) * 43758.5453; return v - Math.floor(v); };

// ---- the game by the clock. Pass k goes to player 1 when k is even, else to player 0, and never quite to the same place.
const base = i => world(i ? 11 : -11, 0), receiver = k => (k % 2 ? 0 : 1);
const spot = k => { const s = receiver(k) ? 1 : -1; return world(s * 11 + (chance(k) - 0.5) * 4.4, (chance(k + 0.5) - 0.5) * 10); };
export function gameAt(now) {
  const k = Math.floor(now / BEAT), t = now - k * BEAT, r = receiver(k), from = spot(k - 1), to = spot(k), next = spot(k + 1);
  const start = ahead(from, toward(from, to), 0.5), stop = ahead(to, toward(to, from), 0.42), players = [];
  players[r] = { ...between(base(r), to, ease((t - 0.2) / 1.6)), yaw: toward(to, t < FLY + 0.7 ? from : next), gesture: t > FLY - 0.3 && t < FLY + 0.35 ? ['stop', (t - FLY + 0.3) / 0.65] : t > BEAT - 0.4 ? ['kick', (t - BEAT + 0.4) / 0.8] : null };
  players[1 - r] = { ...between(from, base(1 - r), ease((t - 0.7) / 2.4)), yaw: toward(from, to), gesture: t < 0.4 ? ['kick', (t + 0.4) / 0.8] : null };
  const ball = t < FLY ? { ...between(start, stop, t / FLY), y: 4.9 * t * (FLY - t) } : { ...between(stop, ahead(to, toward(to, next), 0.5), ease((t - FLY - 0.3) / 1.2)), y: Math.max(0, 0.16 * Math.sin((t - FLY) / 0.35 * Math.PI) * (t < FLY + 0.35 ? 1 : 0)) };
  return { k, t, players, ball, flying: t < FLY, stop, to: r };
}

// White lines, laid on the grass.
function lines(heightAt) {
  const pos = [], W = 0.05, { long: a, wide: b } = FIELD;
  const line = (u0, v0, u1, v1) => {
    const L = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(L / 0.5), du = (u1 - u0) / L * W, dv = (v1 - v0) / L * W;
    const at = (t, s) => { const { x, z } = world(mix(u0 - du, u1 + du, t) - dv * s, mix(v0 - dv, v1 + dv, t) + du * s); return [x, heightAt(x, z) + 0.035, z]; };
    for (let i = 0; i < n; i++) { const p = at(i / n, 1), q = at(i / n, -1), r = at((i + 1) / n, 1), s = at((i + 1) / n, -1); pos.push(...p, ...r, ...q, ...q, ...r, ...s); }
  };
  line(-a, -b, a, -b); line(a, -b, a, b); line(a, b, -a, b); line(-a, b, -a, -b); line(0, -b, 0, b);
  for (let i = 0; i < 24; i++) { const c = k => [Math.cos(k * Math.PI / 12) * 3, Math.sin(k * Math.PI / 12) * 3]; line(...c(i), ...c(i + 1)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return paint(g, '#f1f2ea');
}

export function createSoccer({ heightAt, random = Math.random }) {
  const group = new THREE.Group(), material = solidMaterial(), ballMesh = soccerBall(material, R), ring = landingRing(), crowd = createCrowd({ max: 2, wear: 'sport', far: SEE });
  group.name = 'soccer';
  group.add(new THREE.Mesh(lines(heightAt), material), ballMesh, ring, crowd.group);
  const looks = [
    { body: 'male', hairStyle: 'short', skin: '#d99f70', hair: '#2a2420', top: '#c8453a', pants: '#2d3748', backpack: '#c8453a' },
    { body: 'female', hairStyle: 'ponytail', skin: '#804930', hair: '#2a2420', top: '#2f6fb0', pants: '#28384c', backpack: '#2f6fb0' },
  ];
  const people = looks.map((outfit, i) => ({ ...base(i), y: 0, yaw: 0, speed: 0, mode: 'foot', outfit, watch: null, gesture: '', progress: 0 }));
  let here = false, match = null, pressed = null, spin = new THREE.Quaternion(), turn = new THREE.Quaternion(), axis = new THREE.Vector3(), old = { x: 0, z: 0 };
  let time = 0, back = false; // the two are on the way back to the game of the clock

  // ---- the visitor's own game. by: who has the ball (0, 1, 'me') or null; to: who runs for it; last: who touched it last.
  function join(player, now) {
    const g = gameAt(now), side = local(player.pos).v < 0 ? -1 : 1;
    match = { ball: { ...g.ball, vx: 0, vy: 0, vz: 0 }, by: g.flying ? null : g.to, to: g.to, last: g.flying ? 1 - g.to : g.to, wait: 0, free: 0, still: 0, passes: 0, out: -4, idle: 0, kicks: [9, 9],
      homes: [world(-10, -side * 5), world(10, -side * 5)], x: player.pos.x, z: player.pos.z };
    if (g.flying) Object.assign(match.ball, kickTo(match.ball, g.stop, FLY - g.t));
    back = false;
  }
  function leave() { match = null; pressed = null; back = true; }
  const nearest = p => (far(people[0], p) < far(people[1], p) ? 0 : 1);

  function kick(from, target, time) {
    Object.assign(match.ball, kickTo(match.ball, target, time));
    match.last = from; match.by = null; match.free = match.still = match.wait = 0;
  }
  function take(who) {
    const m = match;
    if (m.last !== null && m.last !== who) m.passes++;
    Object.assign(m, { by: who, to: null, last: who, wait: 0 }); Object.assign(m.ball, { vx: 0, vy: 0, vz: 0 });
  }
  function newBall() { // to the student near the middle
    const i = nearest(FIELD);
    Object.assign(match, { by: i, to: null, last: null, wait: 0, passes: 0 }); Object.assign(match.ball, ahead(people[i], people[i].yaw, 0.5), { y: 0, vx: 0, vy: 0, vz: 0 });
  }
  function step(dt, player) {
    const m = match, b = m.ball, p = player.pos;
    if (m.by === null) {
      moveBall(b, dt); m.free += dt;
      const rests = !b.vx && !b.vz && !b.y;
      m.still = rests ? m.still + dt : 0;
      if (rests || !onField(b, 0.2)) m.passes = 0;
      const mine = far(b, p) < 0.95 && b.y < 1.1 && Math.abs(p.y - heightAt(p.x, p.z)) < 0.6;
      if (mine && (m.last !== ME || m.free > 0.6)) take(ME);
      else for (const i of [0, 1]) if (m.by === null && far(b, people[i]) < 0.75 && b.y < 0.9 && (m.last !== i || m.free > 0.8)) take(i);
      if (m.by === null && (m.to === null || (m.to === ME && m.still > 1.2 && far(b, p) > 2.5))) m.to = nearest(landingOf(b));
      if (m.by === null && m.free > 6) newBall();
    } else if (m.by === ME) { // the ball runs before the feet, but not over the line
      const w = keepIn(ahead(p, player.state.yaw, 0.55), -R), k = Math.min(1, dt * 14);
      b.x = mix(b.x, w.x, k); b.z = mix(b.z, w.z, k); b.y = mix(b.y, 0, k);
      if (far(b, p) > 1.5) Object.assign(m, { by: null, to: ME, free: 0, still: 0 });
    } else { // a student: stops it, turns, passes
      const i = m.by, s = people[i], w = ahead(s, s.yaw, 0.5), k = Math.min(1, dt * 12);
      b.x = mix(b.x, w.x, k); b.z = mix(b.z, w.z, k); b.y = mix(b.y, 0, k);
      if (!m.wait) m.next = random() < 0.68 && onField(p, 1) ? ME : 1 - i;
      m.wait += dt;
      if (m.wait > 1.1) {
        const a = random() * Math.PI * 2, off = random() * 1.5, q = m.next === ME ? p : people[m.next], target = keepIn({ x: q.x + Math.cos(a) * off, z: q.z + Math.sin(a) * off }, -1);
        m.kicks[i] = 0;
        kick(i, target, 0.85 + far(b, target) * 0.052);
        m.to = m.next;
      }
    }
    for (const i of [0, 1]) {
      const s = people[i], runs = m.by === null && m.to === i, goal = m.by === i ? s : runs ? keepIn(b.y > 0.5 || b.vy > 1 ? landingOf(b) : b, 5) : m.homes[i], d = far(s, goal);
      const v = d < 0.12 ? 0 : Math.min(runs ? RUN : 3.4, d * 4);
      if (v) { s.x += (goal.x - s.x) / d * v * dt; s.z += (goal.z - s.z) / d * v * dt; }
      s.speed = v;
      const want = v > 0.8 ? toward(s, goal) : m.by === i && m.wait > 0.35 ? toward(s, m.next === ME ? p : people[m.next]) : m.by === i ? s.yaw : toward(s, b);
      s.yaw += turned(want - s.yaw) * Math.min(1, dt * 8);
      m.kicks[i] += dt;
      const g = m.by === i && m.wait < 0.35 ? ['stop', 0.45 + m.wait] : m.by === i && m.wait > 0.75 ? ['kick', (m.wait - 0.75) / 0.7] : m.kicks[i] < 0.35 ? ['kick', 0.5 + m.kicks[i] / 0.7] : null;
      s.gesture = g ? g[0] : ''; s.progress = g ? Math.min(1, g[1]) : 0;
    }
  }
  function play(dt, player) {
    const m = match, p = player.pos, moved = Math.hypot(p.x - m.x, p.z - m.z);
    m.x = p.x; m.z = p.z;
    m.idle = moved > 0.002 || pressed !== null ? 0 : m.idle + dt;
    m.out = onField(p) ? 0 : m.out + dt;
    if (player.state.mode !== 'foot' || moved > 5 || m.out > 2 || !onField(p, 8) || m.idle > 60) return leave();
    if (pressed !== null) pressed += dt;
    for (let left = Math.min(dt, 0.5); left > 1e-6; left -= 1 / 60) step(Math.min(left, 1 / 60), player);
  }
  // The visitor passes to the student in the middle of the view, or straight on if there is none.
  function pass(player, high) {
    const m = match, p = player.pos, yaw = player.state.camYaw;
    m.idle = 0;
    if (m.by !== ME) return;
    const off = [0, 1].map(i => Math.abs(turned(toward(p, people[i]) - yaw))), i = off[0] < off[1] ? 0 : 1, seen = off[i] < 0.6;
    const target = seen ? people[i] : ahead(p, yaw, 13), d = far(m.ball, target);
    player.gesture('kick', 0.5, seen ? toward(p, target) : yaw, false);
    player.state.act.t = 0.2; // the click is the moment of the kick
    kick(ME, target, high ? 1.35 + d * 0.05 : 0.3 + d * 0.055);
    m.to = seen ? i : null;
  }

  function byClock(dt, now) {
    const g = gameAt(now);
    let there = true;
    people.forEach((s, i) => {
      const q = g.players[i], d = far(s, q), v = Math.min(back ? RUN * 1.25 : 99, d / Math.max(dt, 1e-4));
      if (back && d > 0.3) there = false;
      if (d > 1e-4) { const f = Math.min(1, v * dt / d); s.x = mix(s.x, q.x, f); s.z = mix(s.z, q.z, f); }
      s.speed = d > 60 ? 0 : Math.min(v, 7);
      const want = back && d > 0.6 ? toward(s, q) : q.yaw;
      s.yaw += turned(want - s.yaw) * Math.min(1, dt * 8);
      [s.gesture, s.progress] = q.gesture && !(back && d > 0.6) ? q.gesture : ['', 0];
    });
    if (back && there && !g.flying) back = false;
    return g.ball;
  }

  // now: seconds, the same for everybody
  function update(dt, now, player, camera, look, night = false) {
    time = now;
    group.visible = far(camera, FIELD) < SEE;
    here = group.visible && !night; // at night only the lines are there
    ballMesh.visible = ring.visible = crowd.group.visible = here;
    if (match && !here) leave();
    if (!here) return void (back &&= !night);
    if (match) play(dt, player);
    const b = match ? match.ball : byClock(dt, now);
    ballMesh.visible = !back; // after a visitor left, the two run back first
    ballMesh.position.set(b.x, heightAt(b.x, b.z) + b.y + R, b.z);
    const dx = b.x - old.x, dz = b.z - old.z, d = Math.hypot(dx, dz);
    if (d > 1e-5 && d < 3) ballMesh.quaternion.copy(spin.premultiply(turn.setFromAxisAngle(axis.set(dz / d, 0, -dx / d), d / R * 0.6)));
    old = { x: b.x, z: b.z };
    const land = match && match.by === null && b.y > 0.3 ? landingOf(b) : null;
    ring.visible = !!land && land.time > 0.12;
    if (land) ring.position.set(land.x, heightAt(land.x, land.z) + 0.1, land.z);
    people.forEach((s, i) => {
      s.y = heightAt(s.x, s.z);
      s.watch = turned(toward(s, b) - s.yaw);
      crowd.set(i, s);
    });
    crowd.update(dt, camera, look);
  }

  function offer(player) {
    const { mode, ground } = player.state;
    if (match) return { text: 'Leave the game     Click  Pass     Hold  Long ball', label: 'Leave', play: 'Pass', note: match.passes ? `${match.passes} ${match.passes > 1 ? 'passes' : 'pass'} in a row` : 'Pass the ball' };
    return here && !back && mode === 'foot' && ground && onField(player.pos, 4) ? { text: 'Play soccer', label: 'Play' } : null;
  }
  function press(player) { if (match) leave(); else if (offer(player)) join(player, time); }
  // The click or the button for a pass goes down, and up again. Held for a moment it is a long, high ball.
  function hold(down, player) {
    if (!match) return;
    if (down) pressed = 0;
    else if (pressed !== null) { const high = pressed > 0.28; pressed = null; pass(player, high); }
  }
  function resolveCollision(pos, r) {
    if (!here) return;
    for (const s of people) {
      const dx = pos.x - s.x, dz = pos.z - s.z, d = Math.hypot(dx, dz), need = 0.28 + r;
      if (d < need && Math.abs(pos.y - s.y) < 1.6) { pos.x = s.x + (d ? dx / d : 1) * need; pos.z = s.z + (d ? dz / d : 0) * need; }
    }
  }
  return { group, people, update, offer, press, hold, resolveCollision, get match() { return match; } };
}

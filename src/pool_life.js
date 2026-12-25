// pool_life.js: people at the pools of the recreation center. Four swim lengths, three play with a ball in the round pool, two lie
// on loungers, one sits at the edge with the feet in the water, and two lifeguards in red watch: one on a high chair, one walks.
//
// As in students.js, everything comes from the clock alone, so all visitors see the same, also the ball. They have a crowd of
// their own (crowd.js) with swimwear in place of hoodies and backpacks; far from the pools it costs nothing.
// Places are in the frame of the recreation center (srac.js), as (u, v); pools.place() turns them into world metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCrowd } from './crowd.js';
import { paint, solidMaterial } from './look.js';

const NEAR = 120;                                    // nobody is there for a visitor further away than this (m)
const LENGTHS = [ // the middle of a lane from wall to wall: [u, v, u, v, metres per second, seconds later]
  [78.4, -21.2, 78.4, 26.4, 1.25, 0], [73.1, -21.2, 73.1, 26.4, 1.05, 31], [-5, 32.4, 16.4, 32.4, 1.0, 9], [-5, 27.5, 16.4, 27.5, 1.15, 20],
];
const REST = 4;                                      // seconds at each wall
const GAME = { u: 40.3, v: 32.4, r: 2.1, beat: 2.4, turns: [0, 1, 2, 0, 2, 1, 0, 1] }; // who has the ball, one after the other
export const GUARD_CHAIRS = [[62.4, -4, 1], [62.4, 14, 1], [91.4, 22, -1]]; // [u, v, the side of u with the water]
const BEAT = [[14.5, 20.4], [48.5, 20.4]], WALK = 0.9, PAUSE = 6; // the way of the lifeguard on foot
export const WHISTLE = 53;                           // seconds from one whistle to the next
const RED = '#c9271f', look = (body, hairStyle, skin, hair, top, pants) => ({ body, hairStyle, skin, hair, top: top || skin, pants, backpack: '#c9271f' });
const OUTFITS = {
  swim: [look('male', 'short', '#d99f70', '#2a2420', null, '#1d4f91'), look('female', 'ponytail', '#e7c6a5', '#5d3924', '#1f2f4d', '#1f2f4d'), look('male', 'fade', '#804930', '#2a2420', null, '#2f7a5b'), look('female', 'long', '#ae704c', '#2a2420', '#7a2f6b', '#7a2f6b')],
  ball: [look('male', 'short', '#f6d5c2', '#a55332', null, '#d9792b'), look('female', 'ponytail', '#ae704c', '#2a2420', '#e0b02c', '#e0b02c'), look('male', 'fade', '#542e22', '#2a2420', null, '#2c9aa8')],
  rest: [look('female', 'long', '#f6d5c2', '#ddba73', '#d9566a', '#d9566a'), look('male', 'short', '#ae704c', '#2a2420', null, '#3b4f8a'), look('female', 'short', '#804930', '#2a2420', '#2a8f8a', '#2a8f8a')],
  guard: [look('male', 'short', '#d99f70', '#5d3924', RED, RED), look('female', 'ponytail', '#e7c6a5', '#2a2420', RED, RED)],
};
const turned = a => Math.atan2(Math.sin(a), Math.cos(a));

// Back and forth between two points: how far (0 to 1), which way, and the seconds since the last stop began (or -1 on the way).
export function shuttle(length, speed, rest, t) {
  const go = length / speed, all = 2 * (go + rest), u = ((t % all) + all) % all, back = u >= go + rest, w = back ? u - go - rest : u;
  const far = Math.min(1, w / go);
  return { at: back ? 1 - far : far, back, stop: w > go ? w - go : -1 };
}

export function createPoolLife({ pools, few = false }) {
  const { deck, level } = pools, crowd = createCrowd({ max: 12, wear: 'swim', far: NEAR }), group = new THREE.Group(), people = [];
  group.name = 'pool-life';
  const W = (u, v) => { const [x, z] = pools.place(u, v); return { x, z }; };
  const facing = (du, dv) => { const a = W(0, 0), b = W(du, dv); return Math.atan2(-(b.x - a.x), -(b.z - a.z)); };
  const add = (outfit, r, move) => people.push({ r, move, person: { x: 0, y: deck, z: 0, yaw: 0, speed: 0, talk: 0, watch: null, outfit } });

  // 1. Lengths. At the wall the swimmer rests and turns round.
  LENGTHS.slice(0, few ? 2 : 4).forEach(([a, b, c, d, speed, later], i) => {
    const L = Math.hypot(c - a, d - b), there = facing(c - a, d - b);
    add(OUTFITS.swim[i], 0.5, (p, t) => {
      const s = shuttle(L, speed, REST, t + later), turn = s.stop < 0 ? 0 : Math.min(1, s.stop / (REST * 0.7)) * Math.PI;
      Object.assign(p, W(a + (c - a) * s.at, b + (d - b) * s.at), { y: level, mode: 'swim', speed: s.stop < 0 ? speed : 0, yaw: there + (s.back ? Math.PI : 0) + turn });
    });
  });

  // 2. The ball game: three in a ring. The ball rests in raised hands, then flies to the next one.
  const seats = [0, 1, 2].map(i => { const a = i * 2.094 + 0.5; return { u: GAME.u + Math.sin(a) * GAME.r, v: GAME.v + Math.cos(a) * GAME.r, yaw: facing(-Math.sin(a), -Math.cos(a)) }; });
  const play = t => { const k = Math.floor(t / GAME.beat), n = GAME.turns.length; return { from: GAME.turns[((k % n) + n) % n], to: GAME.turns[(((k + 1) % n) + n) % n], f: t / GAME.beat - k }; };
  function ballAt(t) {
    const { from, to, f } = play(t), a = W(seats[from].u, seats[from].v), b = W(seats[to].u, seats[to].v), q = Math.max(0, (f - 0.3) / 0.7);
    return { x: a.x + (b.x - a.x) * q, y: level + 0.52 + 4 * q * (1 - q) * 1.5, z: a.z + (b.z - a.z) * q };
  }
  seats.forEach((s, i) => add(OUTFITS.ball[i], 0.45, (p, t) => {
    const { from, to, f } = play(t), up = (i === from && f < 0.45) || (i === to && f > 0.55) ? 1 : 0, ball = ballAt(t), w = W(s.u, s.v);
    Object.assign(p, w, { y: level, mode: 'swim', yaw: s.yaw, talk: up, watch: turned(Math.atan2(-(ball.x - w.x), -(ball.z - w.z)) - s.yaw) });
  }));

  // 3. Two on loungers beside the lap pool, and one at the edge of the round pool.
  [[9.3, 21.2], [11.6, 21.2]].forEach(([u, v], i) => add(OUTFITS.rest[i], 0, p => Object.assign(p, W(u, v - 0.42), { y: deck + 0.42, mode: 'lie', pose: 'lounge', yaw: facing(0, 1) })));
  { const w = W(37.4, 25.6), { x, z, nx, nz } = pools.edge(w.x, w.z); // nx, nz: out of the water
    add(OUTFITS.rest[2], 0.35, p => Object.assign(p, { x: x + nx * 0.16, z: z + nz * 0.16, y: deck + 0.08 - 0.46, seat: 0.46, mode: 'sit', yaw: Math.atan2(nx, nz) })); }

  // 4. The lifeguards. Whoever is in the water is watched by both.
  const [cu, cv, cs] = GUARD_CHAIRS[1];
  add(OUTFITS.guard[0], 0, p => Object.assign(p, W(cu + cs * 0.12, cv), { y: deck + 1.02, seat: 0.76, mode: 'sit', yaw: facing(cs, 0) }));
  const [[bu, bv], [eu, ev]] = BEAT, L = Math.hypot(eu - bu, ev - bv), along = facing(eu - bu, ev - bv), water = facing(0, 1);
  add(OUTFITS.guard[1], 0.3, (p, t) => {
    const s = shuttle(L, WALK, PAUSE, t + 12), yaw = along + (s.back ? Math.PI : 0), next = yaw + Math.PI, k = s.stop < 0 ? 0 : Math.min(1, s.stop / 0.8), out = s.stop < 0 ? 0 : Math.max(0, (s.stop - PAUSE + 0.8) / 0.8);
    const look = yaw + turned(water - yaw) * k; // at the end of the way: a look over the water, then back
    Object.assign(p, W(bu + (eu - bu) * s.at, bv + (ev - bv) * s.at), { y: deck, mode: 'foot', speed: s.stop < 0 ? WALK : 0, yaw: look + turned(next - look) * out });
  });
  const guards = people.slice(-2);

  // 5. The ball, the high chairs with a red seat and a rescue tube, towels.
  const parts = [], at = (geometry, u, y, v, color) => { const { x, z } = W(u, v), g = geometry.index ? geometry.toNonIndexed() : geometry; g.deleteAttribute('uv'); parts.push(paint(g.rotateY(facing(0, -1)).translate(x, deck + y, z), color)); };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  for (const [u, v, s] of GUARD_CHAIRS) {
    for (const a of [-0.42, 0.42]) for (const b of [-0.42, 0.42]) at(box(0.07, 1.75, 0.07), u + a, 0.875, v + b, '#f1efe8');
    for (const y of [0.35, 0.7]) at(box(0.05, 0.05, 0.84), u + s * 0.42, y, v, '#f1efe8');
    at(box(0.42, 0.05, 0.84), u + s * 0.5, 1.0, v, '#f1efe8'); at(box(0.92, 0.08, 0.92), u, 1.74, v, RED); at(box(0.07, 0.62, 0.92), u - s * 0.43, 2.08, v, RED);
    for (const b of [-0.45, 0.45]) at(box(0.8, 0.05, 0.06), u, 2.0, v + b, '#f1efe8');
    at(new THREE.CapsuleGeometry(0.075, 0.75, 3, 8), u - s * 0.52, 0.62, v + 0.2, RED);
  }
  at(box(0.62, 0.02, 1.2), 9.3, 0.43, 21.4, '#e8c24a'); at(box(0.62, 0.02, 1.2), 11.6, 0.43, 21.4, '#5aa7c7'); at(box(0.5, 0.03, 0.8), 38.6, 0.03, 23.7, '#d9566a');
  const material = solidMaterial(), still = new THREE.Mesh(mergeGeometries(parts), material);
  const stripes = ['#f4f2ea', '#c9271f', '#f4f2ea', '#2350a8', '#f4f2ea', '#e0a92c'].map((c, i) => { const g = new THREE.SphereGeometry(0.19, 3, 9, i * Math.PI / 3, Math.PI / 3).toNonIndexed(); g.deleteAttribute('uv'); return paint(g, c); });
  const ball = new THREE.Mesh(mergeGeometries(stripes), material);
  group.add(crowd.group, still, ball);
  const middle = W(60, 15);
  let here = false, blown = null, wave = 0;

  // now: seconds, the same for everybody. night: nobody is there, only the chairs. visitor: the position of the player. inWater: is the player in a pool?
  function update(dt, now, camera, look, visitor, inWater, night = false) {
    group.visible = Math.hypot(camera.x - middle.x, camera.z - middle.z) < NEAR;
    here = ball.visible = crowd.group.visible = group.visible && !night;
    if (!here) return;
    people.forEach((p, i) => {
      p.move(p.person, now);
      if (guards.includes(p)) p.person.watch = inWater ? turned(Math.atan2(-(visitor.x - p.person.x), -(visitor.z - p.person.z)) - p.person.yaw) : null;
      crowd.set(i, p.person);
    });
    const b = ballAt(now);
    ball.position.set(b.x, b.y, b.z); ball.rotation.set(now * 2.1, now * 1.3, 0);
    if ((wave -= dt) < 0) { // one of the swimmers near the camera moves the water
      wave = 0.7;
      const near = people.filter(p => p.person.mode === 'swim' && Math.hypot(p.person.x - camera.x, p.person.z - camera.z) < 30), one = near[Math.floor(Math.random() * near.length)];
      if (one) pools.ripple(one.person.x, one.person.z, one.person.speed ? 0.3 : 0.18);
    }
    crowd.update(dt, camera, look);
  }
  // How loud a whistle is that begins now for somebody at pos, or 0. Asked once per frame.
  function whistle(now, pos) {
    const k = Math.floor(now / WHISTLE), first = blown !== null && blown !== k;
    blown = k;
    return here && first ? Math.max(0, 1 - Math.hypot(pos.x - guards[1].person.x, pos.z - guards[1].person.z) / 70) : 0;
  }
  function resolveCollision(pos, r) {
    if (!here) return;
    for (const { r: own, person } of people) {
      if (!own || Math.abs(person.y - pos.y) > 1.2) continue;
      const dx = pos.x - person.x, dz = pos.z - person.z, d = Math.hypot(dx, dz), need = own + r;
      if (d < need) { pos.x = person.x + (d ? dx / d : 1) * need; pos.z = person.z + (d ? dz / d : 0) * need; }
    }
  }
  return { group, people, guards, update, whistle, resolveCollision, ballAt };
}

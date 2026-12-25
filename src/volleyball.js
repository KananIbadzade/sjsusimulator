// volleyball.js: two against two on the lawn west of Tower Hall. A visitor can take the place of one student.
//
// Without a visitor the clock decides: every CYCLE seconds the same kind of game starts from the same places, with random numbers that
// belong to that cycle, so everybody sees the same. Who joins gets an own match (volley_match.js) with a score.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landingRing } from './ball.js';
import { createCrowd } from './crowd.js';
import { rng } from './geom.js';
import { paint, solidMaterial } from './look.js';
import { createMatch, LONG, WIDE, NET } from './volley_match.js';

export const COURT = { x: -243, z: -12 }, CYCLE = 40; // the middle of the net
const SEE = 130, R = 0.13, STEP = 1 / 60, RUN = 6;
export const world = (u, v) => ({ x: COURT.x + 0.8585 * u + 0.5128 * v, z: COURT.z - 0.5128 * u + 0.8585 * v });
export const local = p => { const x = p.x - COURT.x, z = p.z - COURT.z; return { u: 0.8585 * x - 0.5128 * z, v: 0.5128 * x + 0.8585 * z }; };
const TURN = Math.atan2(0.5128, 0.8585);         // rotates the frame of the court into the world
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turned = a => Math.atan2(Math.sin(a), Math.cos(a)), toward = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
const near = (p, more) => { const { u, v } = local(p); return Math.abs(u) < WIDE + more && Math.abs(v) < LONG + more; };
const clockMatch = n => createMatch({ random: rng(n * 7 + 5), serve: t => t < CYCLE - 9, ends: t => t > CYCLE - 11 });

function buildCourt(heightAt) {
  const parts = [], pos = [], y0 = heightAt(COURT.x, COURT.z);
  const line = (u0, v0, u1, v1) => {
    const L = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(L / 0.5), du = (u1 - u0) / L * 0.045, dv = (v1 - v0) / L * 0.045;
    const at = (t, s) => { const { x, z } = world(u0 - du + (u1 - u0 + 2 * du) * t - dv * s, v0 - dv + (v1 - v0 + 2 * dv) * t + du * s); return [x, heightAt(x, z) + 0.035, z]; };
    for (let i = 0; i < n; i++) { const p = at(i / n, 1), q = at(i / n, -1), r = at((i + 1) / n, 1), s = at((i + 1) / n, -1); pos.push(...p, ...r, ...q, ...q, ...r, ...s); }
  };
  line(-WIDE, -LONG, WIDE, -LONG); line(WIDE, -LONG, WIDE, LONG); line(WIDE, LONG, -WIDE, LONG); line(-WIDE, LONG, -WIDE, -LONG);
  const lines = new THREE.BufferGeometry(); lines.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lines.computeVertexNormals(); parts.push(paint(lines, '#f1f2ea'));
  const add = (g, u, y, v, color) => { const o = g.toNonIndexed(), p = world(u, v); o.deleteAttribute('uv'); parts.push(paint(o.rotateY(TURN).translate(p.x, y0 + y, p.z), color)); };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), end = WIDE + 0.5, low = NET - 1;
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.045, 0.045, NET + 0.35, 10), s * end, NET / 2, 0, '#5d6670'); add(new THREE.CylinderGeometry(0.11, 0.11, 1.5, 12), s * end, 0.75, 0, '#2350a8'); }
  add(box(2 * end, 0.07, 0.022), 0, NET, 0, '#f4f2ea'); add(box(2 * end, 0.05, 0.02), 0, low, 0, '#f4f2ea');
  for (let y = low + 0.16; y < NET - 0.05; y += 0.16) add(box(2 * end, 0.012, 0.012), 0, y, 0, '#3a4048');
  for (let u = -end + 0.16; u < end; u += 0.16) add(box(0.012, 1, 0.012), u, NET - 0.5, 0, '#3a4048');
  return mergeGeometries(parts);
}

export function createVolleyball({ heightAt, random = Math.random }) {
  const group = new THREE.Group(), material = solidMaterial(), crowd = createCrowd({ max: 4, wear: 'sport', far: SEE }), ring = landingRing(), y0 = heightAt(COURT.x, COURT.z);
  group.name = 'volleyball';
  const colors = ['#f2efe6', '#e5b93a', '#2f6db0'], faces = [0, 1, 2, 3, 4, 5].map(i => paint((g => (g.deleteAttribute('uv'), g))(new THREE.SphereGeometry(R, 3, 9, i * Math.PI / 3, Math.PI / 3).toNonIndexed()), colors[i % 3]));
  const ball = new THREE.Mesh(mergeGeometries(faces), material);
  group.add(new THREE.Mesh(buildCourt(heightAt), material), ball, ring, crowd.group);
  const look = (body, hairStyle, skin, hair, top, pants) => ({ body, hairStyle, skin, hair, top, pants, backpack: top });
  const outfits = [look('female', 'ponytail', '#f6d5c2', '#a55332', '#e0a92c', '#2d3748'), look('male', 'fade', '#804930', '#2a2420', '#e0a92c', '#28384c'), look('male', 'short', '#e7c6a5', '#5d3924', '#2a8f8a', '#2d3748'), look('female', 'long', '#ae704c', '#2a2420', '#2a8f8a', '#28384c')];
  const people = outfits.map((outfit, i) => ({ ...world(i % 2 ? 1.7 : -1.7, i < 2 ? -4 : 4), y: y0, yaw: 0, speed: 0, mode: 'foot', ground: true, outfit, watch: null, gesture: '', progress: 0 }));
  let here = false, match = null, own = false, cycle = null, steps = 0, back = false, visitor = null, idle = 0, rest = 0;

  function byClock(now) { // the match of this cycle, as many steps on as the clock says
    const n = Math.floor(now / CYCLE), want = Math.floor((now - n * CYCLE) / STEP);
    if (cycle !== n || want < steps) { cycle = n; steps = 0; match = clockMatch(n); }
    while (steps < want) { match.step(STEP); steps++; }
  }
  // Seen from the visitor's half: which way is the net, as a yaw
  const netYaw = () => { const s = match.side(match.me), a = world(0, s), b = world(0, 0); return toward(a, b); };
  function join(player) {
    const p = local(player.pos), s = p.v < 0 ? 0 : 2, i = far(people[s], player.pos) < far(people[s + 1], player.pos) ? s : s + 1, from = match;
    match = createMatch({ random, me: i });
    from.players.forEach((q, k) => Object.assign(match.players[k], { u: q.u, v: q.v })); Object.assign(match.ball, from.ball);
    match.server = i ^ 1;
    match.turned = () => { const w = world(-visitor.u, -visitor.v); player.go(w.x, w.z); visitor = local(player.pos); player.state.yaw = netYaw(); player.look(netYaw(), -0.2); };
    own = true; idle = rest = 0; visitor = p;
    player.look(netYaw(), -0.2); player.state.wide = 1;
  }
  function leave(player) { player.state.face = null; own = false; cycle = null; back = true; ring.visible = false; player.state.wide = 0; }
  function play(dt, player) {
    const p = local(player.pos), { state } = player, moved = Math.hypot(p.u - visitor.u, p.v - visitor.v);
    if (state.mode !== 'foot' || moved > 4 || !near(player.pos, 4)) return leave(player);
    idle = moved > 0.002 || !state.ground ? 0 : idle + dt;
    if (idle > 60) return leave(player);
    const s = -match.side(match.me), turn = turned(state.camYaw - netYaw()), before = match.last === match.me ? match.rally : -1; // the view aims a hit
    state.face = netYaw();
    visitor = { ...p, h: Math.max(0, player.pos.y - heightAt(player.pos.x, player.pos.z)), vy: state.vy, speed: Math.hypot(state.vx, state.vz), aim: Math.min(WIDE - 0.5, Math.max(0.5 - WIDE, p.u + Math.tan(Math.min(1, Math.max(-1, turn))) * -s * -4.5)) };
    for (rest = Math.min(rest + dt, 0.5); rest >= STEP; rest -= STEP) match.step(STEP, visitor);
    // The arms: ready a moment before the touch, then the swing itself
    const f = match.flight, coming = f && match.who === match.me, name = !coming ? null : f.kind === 'set' ? (visitor.h > 0.1 ? 'spike' : null) : f.time - f.t < 0.25 && Math.hypot(p.u - f.b.u, p.v - f.b.v) < 1.4 ? (f.kind === 'pass' ? 'lift' : 'bump') : null;
    if (match.last === match.me && match.rally !== before && match.rally > 0) { player.gesture(match.players[match.me].act?.name || 'bump', 0.6, netYaw(), false); state.act.t = 0.17; }
    else if (name) { if (state.act?.name !== name) player.gesture(name, 0.6, netYaw(), false); state.act.t = Math.min(state.act.t, 0.12); }
  }

  function update(dt, now, player, camera, view, night = false) {
    group.visible = far(camera, COURT) < SEE;
    here = group.visible && !night; // at night only the net and the lines are there
    ball.visible = ring.visible = crowd.group.visible = here;
    if (own && !here) leave(player);
    if (!here) return void (back &&= !night);
    if (own) play(dt, player);
    if (!own) byClock(now);
    const b = match.ball, w = world(b.u, b.v);
    let there = true;
    people.forEach((s, i) => {
      const p = match.players[i], sits = own && i === match.me; // whose place the visitor has: watches beside the court
      const q = sits ? world(WIDE + 1.7, match.side(i) * 2.2) : world(p.u, p.v), d = far(s, q), v = back || sits ? RUN : 1e6;
      if (d > 0.4 && !sits) there = false;
      const f = d > 1e-5 ? Math.min(1, v * dt / d) : 0;
      s.x += (q.x - s.x) * f; s.z += (q.z - s.z) * f;
      s.speed = v === RUN ? (d > 0.05 ? RUN * 0.8 : 0) : p.speed;
      s.y = heightAt(s.x, s.z) + (sits ? 0 : p.h); s.ground = sits || p.h === 0;
      const want = v === RUN && d > 0.6 ? toward(s, q) : far(s, w) > 0.7 ? toward(s, w) : s.yaw;
      s.yaw += turned(want - s.yaw) * Math.min(1, dt * 9);
      s.watch = turned(toward(s, w) - s.yaw);
      s.gesture = !sits && p.act ? p.act.name : ''; s.progress = s.gesture ? Math.min(1, p.act.t / p.act.time) : 0;
      crowd.set(i, s);
    });
    if (back && there) back = false;
    ball.visible = !back;
    ball.position.set(w.x, heightAt(w.x, w.z) + b.y + R * 0.2, w.z); ball.rotation.set(now % 100 * 5, now % 100 * 3, 0);
    const f = own && match.flight; ring.visible = !!f;
    if (f) { const t = world(f.b.u, f.b.v); ring.position.set(t.x, heightAt(t.x, t.z) + 0.1, t.z); ring.scale.setScalar(match.who === match.me ? 1.6 : 0.8); ring.material.color.set(match.who === match.me ? 0xffd34d : 0xf4f2ea); }
    crowd.update(dt, camera, view);
  }

  function note() {
    const [a, b] = match.me < 2 ? match.score : [...match.score].reverse();
    if (match.over) return a > b ? `You win ${a} : ${b}` : `They win ${b} : ${a}`;
    return `You ${a} : ${b} Them`;
  }
  function offer(player) {
    const { mode, ground } = player.state;
    if (own) return { text: 'Leave     Stand in the ring     Space at the net  Hard hit', label: 'Leave', note: note() };
    return here && !back && mode === 'foot' && ground && near(player.pos, 3.5) ? { text: 'Play volleyball', label: 'Play' } : null;
  }
  function press(player) { if (own) leave(player); else if (offer(player)) join(player); }
  function resolveCollision(pos, r) {
    if (!group.visible || pos.y - y0 > NET || !near(pos, 6)) return;
    const p = local(pos), was = { ...p };
    if (own && visitor && Math.hypot(p.u - visitor.u, p.v - visitor.v) < 3) { // a player stays in the own half
      const s = match.side(match.me);
      p.u = Math.min(WIDE + 1.2, Math.max(-WIDE - 1.2, p.u)); p.v = s * Math.min(LONG + 1.8, Math.max(r + 0.1, p.v * s));
    } else if (Math.abs(p.u) < WIDE + 0.6 && Math.abs(p.v) < r + 0.05) p.v = (p.v < 0 ? -1 : 1) * (r + 0.05); // nobody walks through the net
    if (p.u !== was.u || p.v !== was.v) { const q = world(p.u, p.v); pos.x = q.x; pos.z = q.z; }
    if (here) people.forEach(s => { const dx = pos.x - s.x, dz = pos.z - s.z, d = Math.hypot(dx, dz), need = 0.25 + r; if (d < need && d > 0) { pos.x = s.x + dx / d * need; pos.z = s.z + dz / d * need; } });
  }
  return { group, people, update, offer, press, resolveCollision, get match() { return own ? match : null; }, get shown() { return match; } };
}

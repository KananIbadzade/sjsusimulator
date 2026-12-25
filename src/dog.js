// dog.js: a student plays with a dog on the lawn before the library. The student throws a ball, the dog runs after it, catches it,
// brings it back, sits down and waits. A visitor who comes near can throw once, or pet the dog.
//
// Without a visitor the clock alone says where the dog and the ball are, so everybody sees the same. When a visitor throws, the dog
// belongs to the own page for a moment: it brings the ball back to the visitor, then it runs home, and waits there until the game
// of the clock comes to its rest again.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial } from './look.js';
import { tube } from './avatar_shapes.js';

export const HOME = { x: -279, z: 26 };   // the owner; the lawn lies to the south-west
const AIM = Math.atan2(8, -12), SEE = 90;   // the middle of the field as a yaw; nobody is drawn further away (m)
export const CYCLE = 17;                  // seconds from one throw to the next
const T = { swing: 0.9, throw: 1.5, land: 2.3, run: 1.2, back: 4.6, sit: 8.2, give: 9.4 }; // what happens when, in seconds
const RUN = 7;                            // the dog, metres per second
const LAB = '#d8b277', DARK = '#b98d52', NOSE = '#2a2019', COLLAR = '#c23a33';

const mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), clamp = t => Math.min(1, Math.max(0, t));
const turned = a => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
const chance = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const ahead = (p, yaw, d) => ({ x: p.x - Math.sin(yaw) * d, z: p.z - Math.cos(yaw) * d });

// Where the ball of round n comes down.
export const landing = n => ahead(HOME, AIM + (chance(n) - 0.5) * 0.95, 10.5 + chance(n + 0.5) * 3.5);

// The game by the clock: the place of the dog and of the ball, and what the owner does.
export function gameAt(now) {
  const n = Math.floor(now / CYCLE), t = now - n * CYCLE, spot = landing(n), yaw = toward(HOME, spot), side = ahead(HOME, yaw - 1.1, 1.0), front = ahead(HOME, toward(HOME, landing(n + 1)) - 1.1, 1.0);
  const out = { n, t, yaw, rest: t > T.give, dog: { ...side, yaw, run: 0, sit: 1 }, ball: null, held: 'owner' };
  const go = (a, b, k) => ({ x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), yaw: toward(a, b), run: 1, sit: 0 });
  const catchAt = ahead(spot, yaw + Math.PI, 0.35);
  if (t >= T.run && t < T.back - 0.6) out.dog = go(side, catchAt, ease(clamp((t - T.run) / (T.back - 0.6 - T.run))));
  else if (t >= T.back - 0.6 && t < T.back) out.dog = { ...catchAt, yaw: yaw + ease((t - T.back + 0.6) / 0.6) * Math.PI, run: 0.3, sit: 0 };
  else if (t >= T.back && t < T.sit) out.dog = go(catchAt, front, ease((t - T.back) / (T.sit - T.back)));
  else if (t >= T.sit) out.dog = { ...front, yaw: toward(front, HOME), run: 0, sit: clamp((t - T.sit) / 0.5) };
  if (t >= T.swing && t < T.back - 0.5) { out.held = null; out.ball = flight(HOME, spot, t - T.swing, T.land - T.swing); } else if (t >= T.back - 0.5 && t < T.give) out.held = 'dog';
  out.gesture = t < T.throw ? ['throw', t / T.throw] : t > T.give - 0.7 && t < T.give + 0.7 ? ['pet', (t - T.give + 0.7) / 1.4] : ['', 0];
  if (t < 0.3) out.dog.yaw = mix(0, turned(yaw - toward(side, HOME)), ease(t / 0.3)) + toward(side, HOME); // looks up, then where the ball will go
  return out;
}
// A throw from a to b in `time` seconds, then two small jumps and a short roll: { x, y, z }, y over the ground.
function flight(a, b, t, time) {
  const k = Math.min(1, t / time), after = t - time, hop = after > 0 ? Math.abs(Math.sin(Math.min(after, 0.9) / 0.45 * Math.PI)) * 0.45 * Math.max(0, 1 - after / 0.9) : 0;
  return { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), y: k < 1 ? 1.9 * (1 - k) + 0.04 + 4 * k * (1 - k) * 2.6 : 0.04 + hop };
}

// The dog: a body with a head, a tail and four legs that move. Its nose points to -z, like all people here.
export function buildDog(material) {
  const root = new THREE.Group(), trunk = new THREE.Group(), joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const ball = (r, sx, sy, sz, x, y, z, color, n = 9) => { const g = new THREE.SphereGeometry(r, n, 6).toNonIndexed(); g.deleteAttribute('uv'); return paint(g.scale(sx, sy, sz).translate(x, y, z), color); };
  const body = (path, radii, color = LAB) => { const g = tube(path, radii, 10); g.deleteAttribute('uv'); return paint(g, color); };
  const mesh = (parent, ...parts) => { const m = new THREE.Mesh(mergeGeometries(parts), material); parent.add(m); return m; };
  root.add(trunk); trunk.position.y = 0.44;
  mesh(trunk, body([[0, -0.02, 0.33], [0, 0, 0.24], [0, 0.01, 0.06], [0, -0.005, -0.12], [0, 0.0, -0.24]], [0.085, [0.128, 0.132], [0.122, 0.118], [0.140, 0.150], [0.115, 0.125]]),
    body([[0, 0.0, -0.20], [0, 0.09, -0.285], [0, 0.19, -0.345]], [[0.105, 0.110], [0.088, 0.092], 0.078]), body([[0, 0.112, -0.300], [0, 0.140, -0.316]], [0.091, 0.088], COLLAR));
  const head = joint(trunk, 0, 0.2, -0.36);
  mesh(head, ball(0.105, 0.95, 0.92, 1.05, 0, 0.05, -0.03, LAB), ball(0.06, 0.95, 0.8, 1.5, 0, 0.015, -0.15, '#e4ba78'), ball(0.022, 1.2, 0.9, 0.9, 0, 0.035, -0.238, NOSE, 6), ball(0.014, 1, 1.1, 0.8, -0.045, 0.085, -0.115, NOSE, 6), ball(0.014, 1, 1.1, 0.8, 0.045, 0.085, -0.115, NOSE, 6),
    ball(0.055, 0.35, 1.25, 0.8, -0.105, 0.03, 0.0, DARK, 7), ball(0.055, 0.35, 1.25, 0.8, 0.105, 0.03, 0.0, DARK, 7));
  const tail = joint(trunk, 0, 0.07, 0.36); mesh(tail, ball(0.035, 0.9, 0.9, 4.2, 0, 0.0, 0.13, DARK, 7));
  const legs = [[-0.085, -0.2], [0.085, -0.2], [-0.085, 0.24], [0.085, 0.24]].map(([x, z]) => { const l = joint(trunk, x, -0.06, z); mesh(l, ball(0.05, 0.85, 2.6, 1, 0, -0.13, 0, LAB, 7), ball(0.036, 0.9, 3, 0.95, 0, -0.26, 0.005, LAB, 7), ball(0.045, 0.9, 0.6, 1.3, 0, -0.352, -0.015, '#e4ba78', 7)); return l; });
  // run: 0 to 1; sit: 0 to 1; way: metres run so far; look: the head to the side; happy: how fast the tail goes
  function pose({ run, sit, way, time, look = 0, up = 0, happy = 1 }) {
    const p = way / 1.5 * Math.PI * 2, s = Math.sin(p), c = Math.cos(p);
    trunk.position.y = 0.44 + run * Math.abs(s) * 0.07 - sit * 0.12;
    trunk.rotation.x = sit * 0.62 + run * c * 0.10;
    trunk.position.z = sit * 0.06;
    legs.forEach((l, i) => { const front = i < 2, a = front ? s : -s, late = i % 2 ? 0.35 : 0; l.rotation.x = run * (a * Math.cos(late) + c * Math.sin(late)) * 0.95 - sit * (front ? 0.60 : -0.85); l.position.y = -0.06 + (front ? -0.02 : 0.03) * sit; });
    head.rotation.set(-sit * 0.62 + up + run * 0.12 + Math.sin(time * 1.3) * 0.05 * (1 - run), look, Math.sin(time * 0.7) * 0.10 * sit);
    tail.rotation.set(-0.75 + sit * 0.35, Math.sin(time * (7 + happy * 7)) * (0.35 + 0.35 * happy), 0);
  }
  const mouth = joint(head, 0, 0.0, -0.21);
  return { root, pose, mouth };
}

export function createDog({ heightAt, crowd, slot, open }) {
  const group = new THREE.Group(), material = solidMaterial(), dog = buildDog(material);
  group.name = 'dog';
  const bg = new THREE.IcosahedronGeometry(0.042, 1); bg.deleteAttribute('uv');
  const ball = new THREE.Mesh(paint(bg, '#cfe04a'), material), at = new THREE.Vector3();
  group.add(dog.root, ball);
  const outfit = { body: 'female', hairStyle: 'ponytail', skin: '#e7c6a5', hair: '#5d3924', top: '#2f7a6b', pants: '#4a5568', backpack: '#90443e' };
  const person = { x: HOME.x, y: heightAt(HOME.x, HOME.z), z: HOME.z, yaw: AIM, mode: 'foot', speed: 0, talk: 0, outfit, watch: null, gesture: '', progress: 0 };
  const me = { ...HOME, yaw: AIM, way: 0, run: 0, sit: 1 };  // the dog as drawn
  let mine = null, petted = -99, time = 0, here = false, game = null; // mine: the round of the visitor { state, t, from, spot, ... }

  const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
  const ready = () => (mine ? mine.state === 'wait' : game?.rest);
  // As far as open lawn goes in this direction, at most 13 m.
  function reachOf(from, yaw) { let d = 0; while (d < 13 && open(ahead(from, yaw, d + 0.5).x, ahead(from, yaw, d + 0.5).z)) d += 0.5; return d - 0.6; }

  // The dog goes to a point like a dog: turns quickly, runs, slows down before it. True when there.
  function follow(to, dt, stop = 0.15) {
    const d = Math.hypot(to.x - me.x, to.z - me.z);
    if (d < stop) { me.run += (0 - me.run) * Math.min(1, dt * 10); return true; }
    const step = Math.min(d, Math.min(RUN, 1.2 + d * 2.6) * dt), yaw = toward(me, to);
    me.yaw += turned(yaw - me.yaw) * Math.min(1, dt * 9);
    me.x += (to.x - me.x) / d * step; me.z += (to.z - me.z) / d * step; me.way += step;
    me.run += (Math.min(1, step / dt / 4) - me.run) * Math.min(1, dt * 10); me.sit += (0 - me.sit) * Math.min(1, dt * 12);
    return false;
  }
  const rest = (dt, yaw) => { me.sit += (1 - me.sit) * Math.min(1, dt * 5); me.yaw += turned(yaw - me.yaw) * Math.min(1, dt * 6); };

  function visitorRound(dt, player) {
    const m = mine, p = player.pos;
    m.t += dt;
    if (m.state !== 'home' && (!near(p, m.spot, 32) || player.state.mode !== 'foot')) m.state = 'home'; // walked away: back to the owner
    if (m.state === 'throw') {
      rest(dt, m.yaw);
      if (m.t > 0.35) { me.sit = 0; follow(ahead(m.spot, m.yaw + Math.PI, 0.3), dt); }
      if (m.t > 0.45 + m.time && near(me, m.spot, 0.6)) { m.state = 'bring'; m.t = 0; }
    } else if (m.state === 'bring') {
      const beside = ahead(p, player.state.yaw - 0.75, 1.15); // not behind the visitor, as the camera sees it
      if (follow(beside, dt, 0.35)) { m.state = 'wait'; m.t = 0; }
    } else if (m.state === 'wait') {
      if (!near(me, p, 3.2)) { m.state = 'bring'; return; }
      rest(dt, toward(me, p));
      if (m.t > 14) m.state = 'home';
    } else if (follow(game.rest ? game.dog : ahead(HOME, AIM - 1.1, 1), dt, 0.25)) { // home again: sits until the game of the clock is at rest too
      rest(dt, toward(me, HOME));
      if (game.rest && me.sit > 0.9) mine = null;
    }
  }

  // now: seconds, the same for everybody
  function update(dt, now, player, camera, look, night = false) {
    here = !night && Math.hypot(camera.x - HOME.x, camera.z - HOME.z) < SEE; // both go home at night
    group.visible = here;
    if (!here) { crowd.hide(slot); mine = null; return; }
    time += dt; game = gameAt(now);
    if (mine) visitorRound(dt, player);
    else {
      const { x, z, yaw, run, sit } = game.dog;
      me.way += Math.hypot(x - me.x, z - me.z) < 2 ? Math.hypot(x - me.x, z - me.z) : 0;
      const soft = Math.min(1, dt * 12);
      Object.assign(me, { x, z, yaw, run: mix(me.run, run, soft), sit: mix(me.sit, sit, soft) });
    }
    const love = time - petted < 2.5;
    dog.root.position.set(me.x, heightAt(me.x, me.z), me.z); dog.root.rotation.y = me.yaw;
    dog.pose({ run: me.run, sit: me.sit, way: me.way, time, happy: love ? 1.6 : ready() ? 1 : 0.4, up: love ? 0.35 : ready() ? 0.25 : 0 });
    // The ball: in the air, in the mouth, in a hand
    const held = mine ? (mine.state === 'throw' ? null : 'dog') : game.held;
    let b = mine ? (mine.state === 'throw' && mine.t > 0.45 ? flight(mine.from, mine.spot, mine.t - 0.45, mine.time) : null) : game.ball;
    if (b) ball.position.set(b.x, b.y + heightAt(b.x, b.z), b.z);
    else if (held === 'dog') { dog.root.updateMatrixWorld(true); ball.position.copy(dog.mouth.getWorldPosition(at)); }
    else { const h = mine && mine.state === 'throw' ? ahead(player.pos, player.state.yaw - 1.1, 0.27) : ahead(HOME, person.yaw - 1.1, 0.25); ball.position.set(h.x, heightAt(h.x, h.z) + 0.66, h.z); }
    ball.visible = !(held === 'owner' && !mine && game.t < T.swing); // the arm goes too fast to carry it
    const [gesture, progress] = mine ? ['', 0] : game.gesture, want = mine ? toward(HOME, me) : game.t < T.back ? game.yaw : toward(HOME, me);
    person.yaw += turned(want - person.yaw) * Math.min(1, dt * 5);
    Object.assign(person, { gesture, progress, watch: turned(toward(HOME, me) - person.yaw) });
    crowd.set(slot, person);
  }

  const offer = player => {
    if (!here || player.state.mode !== 'foot' || !player.state.ground || Math.abs(player.pos.y - person.y) > 2 || !ready()) return null;
    if (near(player.pos, me, 1.5) && time - petted > 9) return { text: 'Pet the dog', label: 'Pet' };
    return near(player.pos, me, 5) || near(player.pos, HOME, 5) ? { text: 'Throw the ball', label: 'Throw' } : null;
  };
  function press(player) {
    const what = offer(player);
    if (!what) return;
    if (what.label === 'Pet') { petted = time; player.gesture('pet', 1.8, toward(player.pos, me)); return; }
    const yaw = player.state.camYaw, from = { x: player.pos.x, z: player.pos.z }, d = Math.max(2, reachOf(from, yaw));
    mine = { state: 'throw', t: 0, from, yaw, spot: ahead(from, yaw, d), time: 0.6 + d * 0.065 };
    player.gesture('throw', 0.75, yaw, false);
  }
  function resolveCollision(pos, r) {
    if (!here || Math.abs(pos.y - person.y) > 1.6) return;
    for (const [q, own] of [[HOME, 0.3], [me, me.run > 0.3 ? 0 : 0.25]]) {
      const dx = pos.x - q.x, dz = pos.z - q.z, d = Math.hypot(dx, dz), need = own + r;
      if (own && d < need) { pos.x = q.x + (d ? dx / d : 1) * need; pos.z = q.z + (d ? dz / d : 0) * need; }
    }
  }
  return { group, dog: me, person, update, offer, press, resolveCollision, get round() { return mine; } };
}

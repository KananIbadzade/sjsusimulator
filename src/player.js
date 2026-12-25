// player.js: third-person student character, walk/sprint/jump, bicycle & e-scooter riding, sitting on benches and on the grass, swimming, and orbit camera.
import * as THREE from 'three';
import { solidMaterial } from './look.js';
import { inside, closest } from './geom.js';
import { createBicycleRig, createScooterRig } from './vehicles.js';
import { createAvatar, gowned } from './avatar.js';

const R = 0.38, EYE = 1.62;
const SWIM = 1.3, FLOAT = 0.62; // deeper than SWIM a person swims; FLOAT: the view's height over the water then
export const STRIDE = 1.55;
export const stepLength = speed => (speed < 4.6 ? 0.25 + speed * 0.283 : 1.55 + (speed - 4.6) * 0.175); // metres on foot: faster means longer steps, so the feet do not slide
const FLIP = { up: 7.6, time: 0.72 }; // the second jump in the air: m/s, and seconds for the forward flip
export const MODES = {
  foot:    { label: 'On Foot',   walk: 3.0,  boost: 6.5,  accel: 44, turn: 12, jump: 6.2, dist: 4.5, fovBoost: 4, lean: 0.13 },
  bike:    { label: 'Bicycle',   walk: 7.5,  boost: 9.5,  accel: 16, turn: 6.5, jump: 4.8, dist: 5.8, fovBoost: 9, lean: 0.24 },
  scooter: { label: 'E-Scooter', walk: 9.0,  boost: 12.5, accel: 22, turn: 8.5, jump: 5.2, dist: 5.4, fovBoost: 8, lean: 0.20 },
  fly:     { label: 'Superman',  walk: 22,   boost: 70,   accel: 90, turn: 8,   jump: 0,   dist: 7.2, fovBoost: 12, lean: 0.35 },
  sit:     { label: 'Sitting',   walk: 0,    boost: 0,    accel: 34, turn: 12,  jump: 0,   dist: 4.2, fovBoost: 0, lean: 0 },
  lie:     { label: 'Lying down', walk: 0,   boost: 0,    accel: 34, turn: 12,  jump: 0,   dist: 4.2, fovBoost: 0, lean: 0 }, // on the grass, after sitting there
  swim:    { label: 'Swimming',  walk: 2.6,  boost: 4.4,  accel: 9,  turn: 6,   jump: 0,   dist: 4.8, fovBoost: 2, lean: 0 }, // starts and ends by itself; y is the water surface
};
const RIDES = ['bike', 'scooter'];
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

export function createPlayer({ camera, dom, heightAt: terrainAt, buildings, docks, seats, grass, pools, onMode, onSeat, playing, floorAt, ceilAt, roofed, resolveCollision }) {
  // Walkable ground: the terrain, raised by landmark floors (a passage floor, its steps, or multi-level decks) where they exist.
  // A pool floor lies under the terrain, so inside a pool it alone counts.
  const heightAt = (x, z, y) => pools?.floorAt(x, z) ?? (floorAt ? Math.max(terrainAt(x, z), floorAt(x, z, y)) : terrainAt(x, z));
  const overWater = (x, z, y) => (pools?.floorAt(x, z) != null ? pools.level : heightAt(x, z, y)); // for the camera and for flying
  const pos = new THREE.Vector3(0, heightAt(0, 0), 0);
  const st = {
    mode: 'foot', yaw: 0, camYaw: 0, camPitch: -0.18, sensitivity: 1,
    vx: 0, vz: 0, vy: 0, ground: true, phase: 0, lean: 0, camDist: 4.5, boost: false,
    flip: 0, flipped: false, // 0 to 1 through a flip; one flip until the feet touch the ground
    wide: 0, // 1 for a view from further back and higher, for a game
    face: null, // where to look while standing, in a game
    gown: false, // in cap and gown
    act: null, // a gesture like a throw: { name, t, time, yaw, still }
    seat: null, // while sitting or lying: the place from seats.js, or { grass: true, ... } on a lawn
  };
  const keys = new Set();

  // Articulated stylized student character (shared solidMaterial)
  const mat = solidMaterial();
  const plain = createAvatar(mat);
  let avatar = plain, robe = null, outfit = null;
  function setOutfit(next) { outfit = next; plain.setOutfit(next); robe?.setOutfit(gowned(next)); }
  let animTime = 0;

  const bike = createBicycleRig(mat);
  const scooter = createScooterRig(mat);
  bike.group.visible = false;
  scooter.group.visible = false;

  const tilt = new THREE.Group();
  tilt.add(avatar.root, bike.group, scooter.group);
  const rig = new THREE.Group();
  rig.add(tilt);

  function setMode(next) {
    if (!MODES[next] || next === st.mode || next === 'swim' || (next === 'lie' && !st.seat?.grass)) return;
    if (next !== 'fly' && (st.mode === 'swim' || climb || (RIDES.includes(next) && wet()))) return; // in the water: swim, or fly away
    climb = null;
    if (next === 'sit') return sit();
    if (next === 'lie') { tip = 0.72; return change('lie'); }
    if (st.seat) rise();
    change(next);
  }
  function wearGown(on) { // cap and gown, or the own clothes again; the gown is made when it is needed first
    if (on && !robe) { robe = createAvatar(mat, 'gown'); if (outfit) robe.setOutfit(gowned(outfit)); tilt.add(robe.root); }
    avatar = on ? robe : plain;
    st.gown = !!on;
    plain.root.visible = !on;
    if (robe) robe.root.visible = on;
  }
  function wearCap(on) { for (const set of Object.values(robe?.parts.meshes || {})) set.cap.scale.setScalar(on ? 1 : 0); }
  // Something the character does while it stands (it ends with a step), or while it walks too.
  const gesture = (name, time, yaw, still = true) => { st.act = { name, t: 0, time, yaw, still }; };
  function change(next) {
    if (st.mode === 'fly' || next === 'fly') st.vx = st.vz = st.vy = 0;
    st.mode = next;
    st.flip = 0;
    bike.group.visible = next === 'bike';
    scooter.group.visible = next === 'scooter';
    onMode?.(next, MODES[next].label);
  }

  // ---- sitting. The view glides from the old place to the new one; the way back is always free, because the player came from there.
  const glide = new THREE.Vector3();
  let eye = EYE, wayBack = null, moving = false, waitForStop = false, hint = null, idle = 0;
  let widening = 0;
  let tip = null; // while the view goes up to the sky or back by itself: where to; turning the view by hand ends it
  function place(x, y, z) {
    glide.set(pos.x + glide.x - x, pos.y + glide.y - y, pos.z + glide.z - z);
    pos.set(x, y, z);
    st.vx = st.vz = st.vy = 0;
  }
  function sit() {
    if (st.mode !== 'foot' || !st.ground) return;
    const s = seats?.nearest(pos.x, pos.y, pos.z) || (grass?.(pos.x, pos.z) ? { grass: true, x: pos.x, y: pos.y, z: pos.z, floor: pos.y, yaw: st.yaw, spot: {} } : null);
    if (!s) return;
    wayBack = [pos.x, pos.y, pos.z];
    waitForStop = moving;
    s.spot.by = 'player';
    // Planters and tables stop the player as high as their building does. Around a seat the camera looks over them, and over
    // the outline of a building that covers the seat.
    s.around = buildings.grid.at(s.x, s.z).map(b => {
      const rings = b.collide || b.rings, covered = inside(rings, s.x, s.z);
      return [b, rings.filter(r => covered && inside([r], s.x, s.z) || r.every(p => Math.hypot(p[0] - s.x, p[1] - s.z) < 11))];
    }).filter(q => q[1].length);
    st.seat = s;
    st.yaw = s.yaw;
    place(s.x, s.floor, s.z);
    change('sit');
  }
  function rise() {
    const s = st.seat, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    s.spot.by = st.seat = null;
    if (st.mode === 'lie') tip = -0.18;
    if (s.grass) return;
    for (const [f, side] of [[0.75, 0], [0.75, 0.5], [0.75, -0.5], [1.1, 0], [0, 0.95], [0, -0.95], [-0.9, 0]]) {
      const x = s.x + fx * f - fz * side, z = s.z + fz * f + fx * side, y = heightAt(x, z, s.floor + 0.3);
      if (Math.abs(y - s.floor) < 0.5 && fits(x, y, z)) return place(x, y, z);
    }
    place(...wayBack);
  }
  const toggleSit = () => setMode(st.mode === 'lie' ? 'foot' : st.mode !== 'sit' ? 'sit' : st.seat.grass ? 'lie' : 'foot'); // on the grass: sit, lie, stand up

  // ---- water. A swimmer leaves by swimming against an edge, or with Space near one: up the wall, then over the coping.
  let climb = null, push = 0, stroke = 0, bob = 0, bobSpeed = 0, dry = true;
  const wet = () => pools?.floorAt(pos.x, pos.z) != null && pos.y < pools.level - 0.05;
  function step(mode, y) { // the same place with another meaning of y: the view does not jump
    eye += pos.y - y;
    pos.y = y;
    change(mode);
  }
  function climbOut() {
    const e = pools.edge(pos.x, pos.z), a = Math.atan2(e.nz, e.nx);
    for (const far of [0.6, 0.9, 1.3]) for (const turn of [0, 0.6, -0.6, 1.2, -1.2]) {
      const x = e.x + Math.cos(a + turn) * far, z = e.z + Math.sin(a + turn) * far, y = heightAt(x, z, pools.level + 0.5);
      if (pools.floorAt(x, z) != null || Math.abs(y - pools.level) > 0.6 || !fits(x, y, z)) continue;
      if (st.mode !== 'foot') step('foot', pools.level - SWIM);
      climb = { t: 0, from: pos.clone(), to: new THREE.Vector3(x, y, z) };
      st.vx = st.vz = st.vy = push = 0;
      st.ground = false;
      return true;
    }
    return false;
  }
  function climbing(dt) {
    climb.t = Math.min(1, climb.t + dt / 0.65);
    const { t, from, to } = climb, ease = k => THREE.MathUtils.smoothstep(k, 0, 1), over = ease((t - 0.45) / 0.55);
    pos.set(from.x + (to.x - from.x) * over, from.y + (to.y - from.y) * ease(t / 0.6), from.z + (to.z - from.z) * over);
    const turn = Math.atan2(from.x - to.x, from.z - to.z) - st.yaw;
    st.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
    if (t === 1) { climb = null; st.ground = true; }
  }
  // After a step to the side: keep a swimmer inside the pool, and lift whoever walks or swims against its edge.
  function water(x0, z0, dt) {
    const floor = pools.floorAt(pos.x, pos.z);
    if (st.mode === 'swim') {
      if (floor != null && pools.level - floor < SWIM - 0.1) { step('foot', floor); st.ground = true; return; }
      let against = false;
      for (let k = 0; k < 2; k++) {
        const e = pools.edge(pos.x, pos.z), inWater = pools.floorAt(pos.x, pos.z) != null;
        if (inWater && e.d >= R) break;
        pos.x = e.x - e.nx * R; pos.z = e.z - e.nz * R;
        against ||= move.x * e.nx + move.z * e.nz > 0.3;
      }
      push = against ? push + dt : 0;
      if (push > 0.2 && climbOut()) return;
      const speed = Math.hypot(st.vx, st.vz);
      if ((stroke += dt * (speed > 0.5 ? 1 : 0.35)) > 0.4) { stroke = 0; pools.ripple(pos.x, pos.z, 0.25 + speed * 0.08); }
      return;
    }
    if (floor == null) { // out of the water: a high edge takes a climb, a step is walked
      dry = true;
      if (pools.floorAt(x0, z0) == null || heightAt(pos.x, pos.z, pools.level + 0.5) - pos.y < 0.5) return;
      pos.x = x0; pos.z = z0;
      climbOut();
      return;
    }
    if (pos.y - floor > 0.45) st.ground = false;
    if (pos.y > pools.level - 0.05) { dry = true; return; }
    if (dry) { dry = false; pools.splash(pos.x, pos.z, Math.min(1.3, 0.35 - st.vy * 0.12)); }
    if (RIDES.includes(st.mode)) setMode('foot');
    if (pos.y < pools.level - SWIM) {
      bob = 0; bobSpeed = Math.max(-4, st.vy * 0.5); push = 0;
      step('swim', pools.level);
      st.vy = 0; st.ground = false;
    }
  }

  // ---- input
  const stick = { x: 0, y: 0, boost: false };
  function jump(held = false) {
    if (st.seat) return setMode('foot');
    if (st.mode === 'swim') {
      if (pools.edge(pos.x, pos.z).d > 1.6 || !climbOut()) bobSpeed = 1.6;
      return;
    }
    if (!st.ground) { // a second press in the air: higher, with a forward flip
      if (held || st.mode !== 'foot' || climb || st.flipped) return;
      st.vy = FLIP.up; st.flip = 0.001; st.flipped = true;
      return;
    }
    st.vy = MODES[st.mode].jump;
    st.ground = false;
  }
  function ride() {
    setMode(st.mode === 'foot' || st.seat ? (docks?.nearest(pos.x, pos.z)?.kind ?? 'scooter') : 'foot');
  }
  function turn(dx, dy) {
    tip = null;
    st.camYaw -= dx * st.sensitivity;
    st.camPitch = Math.min(0.85, Math.max(-1.15, st.camPitch - dy * st.sensitivity));
  }
  function clearInput() {
    keys.clear();
    stick.x = stick.y = 0;
    stick.boost = false;
  }
  addEventListener('keydown', e => {
    if (!playing()) return;
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    keys.add(e.code);
    if (e.code === 'Space') jump(e.repeat);
    if (e.code === 'Digit1') setMode('foot');
    if (e.code === 'Digit2') setMode('bike');
    if (e.code === 'Digit3') setMode('scooter');
    if (e.code === 'Digit4') setMode('fly');
    if (e.code === 'KeyE' && !e.repeat) ride();
    if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey) toggleSit();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', clearInput);
  dom.addEventListener('click', e => { if (playing() && e.pointerType !== 'touch' && !document.body.classList.contains('touch')) dom.requestPointerLock?.(); });
  addEventListener('mousemove', e => {
    if (!playing() || document.pointerLockElement !== dom) return;
    turn(e.movementX * 0.0025, e.movementY * 0.0025);
  });

  // ---- 2D building footprint collision
  const near = (x, z) => {
    const s = new Set();
    for (const [a, b] of [[R, R], [-R, R], [R, -R], [-R, -R]]) for (const r of buildings.grid.at(x + a, z + b)) s.add(r);
    return s;
  };
  function collide() {
    for (const b of near(pos.x, pos.z)) {
      if (pos.y > b.top - 0.2 || pos.y + 1.8 < b.base - 2) continue;
      let best = null;
      const rings = b.collide || b.rings; // a landmark may open a walkable passage through its footprint
      for (const r of rings) for (let i = 0; i < r.length; i++) {
        const c = closest(pos.x, pos.z, ...r[i], ...r[(i + 1) % r.length]);
        if (!best || c[2] < best[2]) best = c;
      }
      if (!best) continue;
      const d = Math.sqrt(best[2]), into = inside(rings, pos.x, pos.z);
      if (!into && d >= R) continue;
      const nx = (pos.x - best[0]) / (d || 1), nz = (pos.z - best[1]) / (d || 1), s = into ? -1 : 1;
      pos.x = best[0] + nx * s * R; pos.z = best[1] + nz * s * R;
    }
    resolveCollision?.(pos, R);
  }
  // True if a person fits at (x, y, z): the collision above would not push them away.
  function fits(x, y, z) {
    const [px, py, pz] = pos;
    pos.set(x, y, z); collide();
    const free = Math.hypot(pos.x - x, pos.z - z) < 0.02;
    pos.set(px, py, pz);
    return free;
  }
  const walls = b => { // a building's outlines, without those around the seat in use
    const all = b.collide || b.rings, skip = st.seat?.around.find(q => q[0] === b)?.[1];
    return skip ? all.filter(r => !skip.includes(r)) : all;
  };
  const solid = (x, y, z) => y < overWater(x, z, y) + 0.25 || roofed?.(x, y, z) || // the floor under the probe, not under the player
    [...buildings.grid.at(x, z)].some(b => y < b.top + 0.7 && y > b.base - 3 && inside(walls(b), x, z));

  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), move = new THREE.Vector3();
  const pivot = new THREE.Vector3(), dir = new THREE.Vector3(), probe = new THREE.Vector3();

  function update(dt) {
    dt = Math.min(dt, 0.05);
    moving = Math.hypot(stick.x, stick.y) > 0.2 || MOVE_KEYS.some(k => keys.has(k));
    if (!moving) waitForStop = false; // a key still held from walking up to the bench does not stand up again
    if (st.seat && moving && !waitForStop) setMode('foot');
    const cfg = MODES[st.mode], sitting = st.seat !== null, inStand = !!st.seat?.spot.seat?.steep, // in a stand the view comes from higher and closer, over the backs of the seats
      lying = st.mode === 'lie';
    const flying = st.mode === 'fly';
    if (flying) {
      const cp = Math.cos(st.camPitch);
      fwd.set(-Math.sin(st.camYaw) * cp, Math.sin(st.camPitch), -Math.cos(st.camYaw) * cp);
    } else fwd.set(-Math.sin(st.camYaw), 0, -Math.cos(st.camYaw));
    right.set(Math.cos(st.camYaw), 0, -Math.sin(st.camYaw));
    move.copy(fwd).multiplyScalar(stick.y).addScaledVector(right, stick.x);
    if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(fwd);
    if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(fwd);
    if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);
    st.boost = stick.boost || keys.has('ShiftLeft') || keys.has('ShiftRight');

    if (climb) move.set(0, 0, 0);

    const wade = st.mode === 'foot' && wet() ? 1 - 0.5 * Math.min(1, (pools.level - pos.y) / SWIM) : 1; // slower in deeper water
    const topSpeed = (st.boost ? cfg.boost : cfg.walk) * wade;
    if (move.lengthSq() > 1) move.normalize();
    const tx = move.x * topSpeed, tz = move.z * topSpeed;
    const ty = flying ? move.y * topSpeed + (keys.has('Space') ? topSpeed : 0) : 0;
    const blend = Math.min(1, cfg.accel * dt / Math.max(topSpeed, 1));
    st.vx += (tx - st.vx) * blend;
    st.vz += (tz - st.vz) * blend;
    if (flying) st.vy += (ty - st.vy) * blend;

    const x0 = pos.x, z0 = pos.z;
    pos.x += st.vx * dt;
    pos.z += st.vz * dt;
    const speed = Math.hypot(st.vx, st.vz, flying ? st.vy : 0);
    let yawDelta = 0;
    if (speed > 0.35 && !flying && !(st.face !== null && !st.ground)) {
      const want = Math.atan2(-st.vx, -st.vz);
      yawDelta = Math.atan2(Math.sin(want - st.yaw), Math.cos(want - st.yaw));
      st.yaw += yawDelta * Math.min(1, dt * cfg.turn);
    }
    if (flying) st.yaw = st.camYaw;
    const { act } = st;
    if (st.face !== null && !act && (!st.ground || (!moving && speed < 1.5))) st.yaw += Math.atan2(Math.sin(st.face - st.yaw), Math.cos(st.face - st.yaw)) * Math.min(1, dt * 10);
    if (act) {
      if (st.mode !== 'foot' || (act.still && (moving || !st.ground)) || (act.t += dt) >= act.time) st.act = null;
      else if (!moving) st.yaw += Math.atan2(Math.sin(act.yaw - st.yaw), Math.cos(act.yaw - st.yaw)) * Math.min(1, dt * 12);
    }
    if (!flying && !sitting && !climb) {
      collide();
      if (pools) water(x0, z0, dt);
    }

    const swimming = st.mode === 'swim', g = flying ? overWater(pos.x, pos.z, pos.y) : heightAt(pos.x, pos.z, pos.y);
    if (flying) {
      pos.y += st.vy * dt;
      if (pos.y < g + 0.6) { pos.y = g + 0.6; if (st.vy < 0) st.vy = 0; }
      if (pos.y > g + 80) { pos.y = g + 80; if (st.vy > 0) st.vy = 0; }
      st.ground = false;
    } else if (climb) climbing(dt);
    else if (!sitting && !swimming) {
      st.vy -= 16 * dt; pos.y += st.vy * dt;
      if (pos.y <= g) { pos.y = g; st.vy = 0; st.ground = true; st.flipped = false; }
      else if (st.ground && pos.y - g < 0.45 && st.vy <= 0) pos.y = g;
      if (ceilAt) {
        const c = ceilAt(pos.x, pos.z, pos.y), room = c - g;
        if (room < 1.85 && room < ceilAt(x0, z0, pos.y) - heightAt(x0, z0, pos.y)) {
          // no headroom here (under a ramp or a stair flight): undo the step, unless it gains headroom
          pos.x = x0; pos.z = z0; st.vx = st.vz = 0;
          pos.y = Math.max(pos.y, heightAt(x0, z0, pos.y));
        } else if (pos.y + 1.85 > c) { pos.y = Math.max(g, c - 1.85); if (st.vy > 0) st.vy = 0; }
      }
    }

    const moved = Math.hypot(pos.x - x0, pos.z - z0);
    const stride = st.mode === 'foot' ? stepLength(speed) : STRIDE * (st.boost && !swimming ? 1.5 : 1);
    st.phase = (st.phase + moved / (stride * 2)) % 1;
    if (st.flip) st.flip = st.ground || st.flip >= 1 ? 0 : Math.min(1, st.flip + dt / FLIP.time);
    const targetLean = cfg.lean ? THREE.MathUtils.clamp(-yawDelta * 1.4, -cfg.lean, cfg.lean) * Math.min(1, speed / 6) : 0;
    st.lean += (targetLean - st.lean) * Math.min(1, dt * 8);

    glide.multiplyScalar(Math.exp(-dt * 11));
    rig.position.copy(pos).add(glide);
    if (swimming) { // sinks in after a jump and comes up again
      bobSpeed -= (bob * 30 + bobSpeed * 6) * dt; bob += bobSpeed * dt;
      rig.position.y += bob;
    }
    rig.rotation.y = st.yaw;
    tilt.rotation.z = st.lean;

    animTime += dt;
    const hFx = -Math.sin(st.yaw), hFz = -Math.cos(st.yaw);
    const hRx = Math.cos(st.yaw), hRz = -Math.sin(st.yaw);
    const vFwd = st.vx * hFx + st.vz * hFz;
    const vRight = st.vx * hRx + st.vz * hRz;
    avatar.animate({ mode: st.mode, speed, boost: st.boost, ground: st.ground, phase: st.phase, dt, time: animTime, walkSpeed: cfg.walk, yawDelta, vFwd, vRight, seat: sitting ? st.seat.y - st.seat.floor : 0, turn: yawDelta, vy: st.vy, flip: st.flip, gesture: st.act?.name, progress: st.act ? st.act.t / st.act.time : 0 });
    if (st.mode === 'bike') for (const w of bike.wheels) w.rotation.x -= moved / bike.wheelR;
    else if (st.mode === 'scooter') for (const w of scooter.wheels) w.rotation.x -= moved / scooter.wheelR;

    // third-person camera with ray pull-in and dynamic speed FOV
    eye += ((swimming ? FLOAT : lying ? 0.42 : EYE - (sitting ? st.seat.grass ? 0.86 : inStand ? -0.28 : 0.42 : 0)) - eye) * Math.min(1, dt * (lying ? 4 : 8));
    if (tip !== null) { st.camPitch += (tip - st.camPitch) * Math.min(1, dt * 3); if (Math.abs(tip - st.camPitch) < 0.01) tip = null; }
    widening += (st.wide - widening) * Math.min(1, dt * 3);
    pivot.set(pos.x, pos.y + eye + widening * 0.5 + (st.mode === 'bike' ? 0.25 : 0), pos.z).add(glide);
    if (pools?.floorAt(pos.x, pos.z) != null) pivot.y = Math.max(pivot.y, pools.level + 0.55); // the view stays over the water
    dir.set(Math.sin(st.camYaw) * Math.cos(st.camPitch), -Math.sin(st.camPitch), Math.cos(st.camYaw) * Math.cos(st.camPitch));
    const wantDist = inStand ? 1.7 : cfg.dist * (st.boost && speed > 1 ? 1.1 : 1) + widening * 1.8;
    let free = wantDist;
    for (let t = 0.3; t <= wantDist; t += 0.25) {
      probe.copy(pivot).addScaledVector(dir, t);
      if (solid(probe.x, probe.y, probe.z)) { free = Math.max(0.3, t - 0.3); break; }
    }
    st.camDist = free < st.camDist ? free : st.camDist + (free - st.camDist) * Math.min(1, dt * 3);
    camera.position.copy(pivot).addScaledVector(dir, st.camDist);
    rig.visible = st.camDist > 1.2;
    camera.lookAt(pivot);
    const fov = (camera.aspect < 1 ? 75 : 55) + (speed > 2 ? cfg.fovBoost * Math.min(1, speed / cfg.boost) : 0);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }

    const nearSeat = st.mode === 'foot' && st.ground && seats ? seats.nearest(pos.x, pos.y, pos.z) : null;
    idle = st.mode === 'foot' && st.ground && !moving && speed < 0.2 ? idle + dt : 0;
    const show = lying ? 'lie' : sitting ? st.seat.grass ? 'down' : 'sit' : nearSeat ? 'near' : idle > 1 && grass?.(pos.x, pos.z) ? 'grass' : null;
    if (show !== hint) onSeat?.(hint = show);
  }

  return {
    rig, pos, state: st, update, setMode, setOutfit, getMode: () => st.mode,
    clearInput, stick, jump, ride, turn, toggleSit, gesture, wearGown, wearCap, build: () => (outfit?.body === 'female' ? 'female' : 'male'),
    go(x, z, y) { if (st.seat) setMode('foot'); climb = null; if (st.mode === 'swim') change('foot'); eye = EYE; glide.set(0, 0, 0); pos.set(x, heightAt(x, z, y), z); st.vx = st.vz = st.vy = 0; st.ground = true; },
    look(yaw, pitch = st.camPitch) { tip = null; st.camYaw = yaw; st.camPitch = pitch; },
  };
}

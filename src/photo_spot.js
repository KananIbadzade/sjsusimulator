// photo_spot.js: graduation photos before the arch of Tower Hall. A graduate in cap and gown poses, a friend takes the pictures. A
// visitor who joins gets a cap and a gown too and does the same poses beside the graduate, seen from the side of the camera.
//
// The poses come from the clock alone, so everybody sees the same ones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCrowd } from './crowd.js';
import { createCap, gowned } from './avatar.js';
import { SKELETON } from './avatar_design.js';
import { paint, solidMaterial } from './look.js';

const place = (u, v) => ({ x: 0.8585 * u + 0.5128 * v, z: -0.5128 * u + 0.8585 * v }); // the frame of the campus: u along the front of the hall
export const GRADUATE = place(-187, -98.2), YOURS = place(-187, -97.1), FRIEND = place(-191.4, -95.7);
const SEE = 90, POSES = ['hips', 'proud', 'cheer', 'toss'];
export const BEAT = 5;                    // seconds for one pose
const FLASH = 1.6;                        // seconds after a pose began; the cap is at its highest then
const toward = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
const FRONT = toward(place(0, 0), place(-1, 0)); // they look away from the arch

export function poseAt(now) {
  const k = Math.floor(now / BEAT), t = now - k * BEAT;
  return { name: POSES[k % POSES.length], t, progress: t / BEAT, flash: t > FLASH && t < FLASH + 0.12 };
}
// How high over the head the cap is while it is off, or null while it is worn. The hands lift it, throw it, catch it and put it on.
export function capLift({ name, progress: p }) {
  if (name !== 'toss' || p < 0.14 || p > 0.6) return null;
  const HANDS = 0.36, ease = f => f * f * (3 - 2 * f);
  if (p < 0.2) return HANDS * ease((p - 0.14) / 0.06);
  if (p > 0.44) return HANDS * (1 - ease((p - 0.44) / 0.16));
  const f = (p - 0.2) / 0.24;
  return HANDS + 4 * f * (1 - f) * 1.7;
}

export function createPhotoSpot({ standing, crowd, slot }) {
  const group = new THREE.Group(), material = solidMaterial(), own = createCrowd({ max: 1, wear: 'gown', far: SEE });
  group.name = 'photo-spot';
  const at = p => ({ ...p, y: standing(p.x, p.z), mode: 'foot', speed: 0 });
  const graduate = { ...at(GRADUATE), yaw: FRONT, outfit: gowned({ body: 'female', hairStyle: 'long', skin: '#ae704c', hair: '#2a2420' }) };
  const middle = { x: (GRADUATE.x + YOURS.x) / 2, z: (GRADUATE.z + YOURS.z) / 2 };
  const friend = { ...at(FRIEND), yaw: toward(FRIEND, GRADUATE), gesture: 'camera', outfit: { body: 'male', hairStyle: 'fade', skin: '#d99f70', hair: '#2a2420', top: '#8a3f3a', pants: '#3a4250', backpack: '#39424e' } };
  const yours = at(YOURS);

  const part = (geometry, x, y, z, color) => { const g = geometry.toNonIndexed(); g.deleteAttribute('uv'); return paint(g.translate(x, y, z), color); };
  const camera = new THREE.Mesh(mergeGeometries([part(new THREE.BoxGeometry(0.15, 0.10, 0.06), 0, 0, 0, '#23262b'), part(new THREE.BoxGeometry(0.06, 0.035, 0.05), 0, 0.065, 0, '#23262b'),
    part(new THREE.CylinderGeometry(0.036, 0.040, 0.09, 12).rotateX(Math.PI / 2), 0, -0.004, -0.07, '#34383f'), part(new THREE.CylinderGeometry(0.027, 0.027, 0.004, 12).rotateX(Math.PI / 2), 0, -0.004, -0.116, '#8fb4c9')]), material);
  const light = opacity => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false });
  const flash = new THREE.Group();
  flash.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), light(1)), new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 2), light(0.35)));
  flash.position.set(0, 0.07, -0.05);
  camera.add(flash);
  camera.position.set(friend.x - Math.sin(friend.yaw) * 0.215, friend.y + 1.555, friend.z - Math.cos(friend.yaw) * 0.215);
  camera.rotation.y = friend.yaw;
  const caps = [createCap(material), createCap(material)];
  group.add(own.group, camera, ...caps);

  let here = false, joined = false, pose = poseAt(0), sex = 'male';
  function fly(cap, p, build, lift) { // the cap is a thing of its own while it is off the head
    cap.visible = lift !== null;
    if (!cap.visible) return;
    const f = Math.min(1, Math.max(0, (pose.progress - 0.2) / 0.24)), S = SKELETON[build];
    cap.position.set(p.x, p.y + S.hip + S.neck + lift, p.z);
    cap.rotation.set(-f * Math.PI * 2, FRONT + f * 1.2 * Math.PI * 2 * (f < 1 ? 1 : 0), 0, 'YXZ');
  }
  function leave(player) { joined = false; player.wearGown(false); player.state.act = null; }

  // now: seconds, the same for everybody
  function update(dt, now, player, view, look, night = false) {
    here = !night && Math.hypot(view.x - middle.x, view.z - middle.z) < SEE;
    if (joined && (night || !player.state.act || Math.hypot(player.pos.x - yours.x, player.pos.z - yours.z) > 0.5)) leave(player); // a step, a jump, a ride, the map or the night ends it
    group.visible = here;
    if (!here) { crowd.hide(slot); return; }
    pose = poseAt(now);
    const lift = capLift(pose), bare = lift !== null;
    own.set(0, { ...graduate, gesture: pose.name, progress: pose.progress, bare });
    own.update(dt, view, look);
    crowd.set(slot, friend);
    flash.visible = pose.flash;
    fly(caps[0], graduate, 'female', lift);
    fly(caps[1], yours, sex, joined ? lift : null);
    if (joined) { strike(player); player.wearCap(!bare); }
  }
  function strike(player) { player.gesture(pose.name, BEAT, FRONT); player.state.act.t = Math.min(pose.t, BEAT - 0.15); }

  function offer(player) {
    if (joined) return { text: 'Stop posing', label: 'Stop' };
    const { pos, state } = player;
    return here && state.mode === 'foot' && state.ground && Math.abs(pos.y - yours.y) < 1.5 && Math.hypot(pos.x - middle.x, pos.z - middle.z) < 5 ? { text: 'Pose in cap and gown', label: 'Pose' } : null;
  }
  function press(player) {
    if (joined) return leave(player);
    if (!offer(player)) return;
    joined = true; sex = player.build();
    player.go(YOURS.x, YOURS.z, yours.y);
    player.state.yaw = FRONT;
    player.look(FRONT + Math.PI, -0.06);
    player.wearGown(true);
    strike(player);
  }
  function resolveCollision(pos, r) {
    if (!here) return;
    for (const p of [graduate, friend]) {
      const dx = pos.x - p.x, dz = pos.z - p.z, d = Math.hypot(dx, dz), need = 0.35 + r;
      if (d < need && Math.abs(p.y - pos.y) < 1.6) { pos.x = p.x + (d ? dx / d : 1) * need; pos.z = p.z + (d ? dz / d : 0) * need; }
    }
  }
  return { group, update, offer, press, resolveCollision, get joined() { return joined; } };
}

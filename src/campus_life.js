import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial } from './look.js';
import { FIXED, tonesOf } from './avatar.js';
import { loft } from './avatar_shapes.js';
import { SKELETON, bodyParts, headParts, hairParts } from './avatar_design.js';

// Each home has a clear six-metre run on Tower Lawn or outside the Student Union.
const HOMES = [
  [-185, 31], [-204, 47], [-173, 51],
  [12, -96], [-26, -79], [42, -104],
];

function squirrel() {
  const fur = '#a45e36', dark = '#663921', cream = '#ffdfb2', black = '#201918';
  const parts = [];
  function tuft(color, x, y, z, w, h, d, tilt = 0) {
    const g = new THREE.IcosahedronGeometry(1, 1);
    parts.push(paint(g.scale(w, h, d).rotateX(tilt).translate(x, y, z), color));
  }
  // Face +Z. Curl the plume back over the haunches.
  tuft(dark, 0, 0.28, -0.29, 0.12, 0.27, 0.12, -0.83);
  tuft(fur, 0, 0.56, -0.44, 0.19, 0.36, 0.2, 0.13);
  tuft(fur, 0, 0.82, -0.32, 0.17, 0.23, 0.17, 1.1);
  tuft(cream, 0, 0.84, -0.15, 0.115, 0.12, 0.13);
  tuft(fur, 0, 0.32, 0, 0.19, 0.29, 0.21, 0.32);
  tuft(cream, 0, 0.32, 0.13, 0.14, 0.235, 0.11, 0.32);
  tuft(fur, 0, 0.625, 0.14, 0.205, 0.18, 0.2);
  tuft(cream, 0, 0.58, 0.29, 0.123, 0.085, 0.096);
  tuft(black, 0, 0.615, 0.373, 0.04, 0.03, 0.03);
  for (const side of [-1, 1]) {
    tuft(fur, side * 0.15, 0.17, -0.055, 0.11, 0.15, 0.16);
    tuft(dark, side * 0.15, 0.055, 0.06, 0.08, 0.055, 0.17);
    tuft(dark, side * 0.086, 0.39, 0.222, 0.052, 0.09, 0.055, 0.6);
    tuft(fur, side * 0.125, 0.78, 0.076, 0.068, 0.111, 0.062, -0.26);
    tuft(dark, side * 0.125, 0.79, 0.11, 0.038, 0.068, 0.034);
    tuft(black, side * 0.119, 0.663, 0.29, 0.043, 0.05, 0.04);
    tuft('#fffaf0', side * 0.123, 0.681, 0.323, 0.012, 0.014, 0.012);
  }
  return mergeGeometries(parts);
}

export function createSquirrels(heightAt) {
  const mesh = new THREE.InstancedMesh(squirrel(), solidMaterial(), HOMES.length);
  mesh.name = 'squirrels';
  const pose = new THREE.Object3D();
  pose.rotation.order = 'YXZ';
  const animals = HOMES.map(([x, z], i) => ({ x, z, yaw: i * 2, phase: i, curious: false }));
  animals.forEach((a, i) => {
    mesh.setMatrixAt(i, pose.matrix.makeTranslation(a.x, heightAt(a.x, a.z), a.z));
  });

  function update(dt, player) {
    const { x, z } = player.pos;
    const range = player.getMode() === 'foot' ? 8 : 5;
    let visible = false;
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i], [hx, hz] = HOMES[i];
      const dx = x - hx, dz = z - hz, distance = Math.hypot(dx, dz);
      if (distance > 65) {
        if (a.x !== hx || a.z !== hz) mesh.setMatrixAt(i, pose.matrix.makeTranslation(hx, heightAt(hx, hz), hz));
        a.x = hx; a.z = hz; a.curious = false;
        continue;
      }
      visible = true;
      a.curious = distance < range + (a.curious ? 1 : 0);
      let tx = hx, tz = hz;
      if (a.curious && distance > 1.5) {
        // Stop just to one side so the avatar doesn't obscure the stare.
        const run = Math.min(distance - 1.35, 5.85), side = i % 3 === 1 ? -1.12 : 1.12;
        tx += (dx * run + dz * side) / distance;
        tz += (dz * run - dx * side) / distance;
      }
      const gap = Math.hypot(tx - a.x, tz - a.z);
      const moving = gap > 0.05;
      const yaw = moving ? Math.atan2(tx - a.x, tz - a.z)
        : a.curious ? Math.atan2(x - a.x, z - a.z) : a.yaw;
      const turn = Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw));
      a.yaw += turn * Math.min(1, dt * 12);
      let hop = 0;
      if (moving && Math.abs(turn) < 0.65) {
        const step = Math.min(gap, dt * (a.curious ? 3.9 : 2.4));
        a.x += (tx - a.x) * step / gap;
        a.z += (tz - a.z) * step / gap;
        a.phase += step * 4;
        hop = Math.abs(Math.sin(a.phase));
      } else a.phase += dt * 3;
      pose.position.set(a.x, heightAt(a.x, a.z) + hop * 0.15, a.z);
      pose.rotation.set(moving ? 0.48 : a.curious ? -0.12 : 0.04 * Math.sin(a.phase), a.yaw, 0);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.visible = visible;
    if (visible) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  function nearest(x, z) {
    let best = null;
    for (const a of animals) {
      const dist = Math.hypot(x - a.x, z - a.z);
      if (!best || dist < best.dist) best = { dist, curious: a.curious };
    }
    return best;
  }
  return { mesh, update, nearest };
}

// Local walking axes along 7th Street and the perpendicular Paseo de San Carlos.
export const STATIONS = [
  [-30, -44, 0.514, 0.857], [-9, -16, 0.514, 0.857], [19, 33, 0.514, 0.857],
  [81, 52, 0.857, -0.514], [124, 26, 0.857, -0.514],
];

function petitionerParts() {
  const S = SKELETON.male, { torso, upper, lower, thigh, shin } = bodyParts('male'), { head, eyes, eyeY } = headParts('male');
  const denim = '#263a51', gold = '#e5a823', shirt = '#127b82';
  const tones = { ...tonesOf({ skin: '#be825a', hair: '#302824', top: shirt, pants: denim }), ...FIXED, shoe: '#f4eee2', cap: gold };
  const at = (specs, x, y, z = 0) => specs.map(([tone, g]) => paint(g.clone().translate(x, y, z), tones[tone]));
  const box = (color, x, y, z, w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z);
    g.deleteAttribute('uv');
    return paint(g, color);
  };
  const cap = [
    ['cap', loft([[0.232, 0.170, 0.176, 0.182], [0.300, 0.164, 0.168, 0.174], [0.352, 0.128, 0.130, 0.136], [0.380, 0.070, 0.070, 0.074], [0.388, 0, 0, 0]], 14)],
    ['cap', loft([[0.232, 0.118, 0.285, 0, 2.4], [0.248, 0.124, 0.292, 0, 2.4]], 12, { top: 'flat', bottom: 'flat' })],
  ];
  const neck = S.hip + S.neck, [sx, sy] = [S.shoulder[0], S.hip + S.shoulder[1]], leg = side => [...at(thigh, side * S.hipX, S.hip), ...at(shin, side * S.hipX, S.hip - S.thigh)];
  const body = mergeGeometries([ // without the backpack; the empty arm hangs down
    ...at(torso.filter(([tone]) => !/pack|strap/i.test(tone)), 0, S.hip),
    ...at([...head, ...hairParts('fade'), ...cap], 0, neck), ...at(eyes, 0, neck + eyeY),
    ...leg(-1), ...leg(1), ...at(upper, sx, sy), ...at(lower, sx, sy - S.upper),
  ]).rotateY(Math.PI); // characters look along -z, a greeter along +z
  // A single moving part pivoted at the shoulder; the paper faces the player.
  const arm = [
    mergeGeometries([...at(upper, 0, 0), ...at(lower, 0, -S.upper)]).rotateX(Math.PI),
    box('#925730', 0, 0.665, 0.066, 0.36, 0.46, 0.03),
    box('#fff9e8', 0, 0.665, 0.086, 0.31, 0.405, 0.014),
    box(denim, 0, 0.865, 0.105, 0.145, 0.055, 0.025),
  ];
  for (let row = 0; row < 5; row++) arm.push(box(denim, 0, 0.78 - row * 0.06, 0.096, 0.24, 0.012, 0.01));
  return [body, mergeGeometries(arm)];
}

export function createPetitioners(heightAt, counter) {
  const material = solidMaterial(), group = new THREE.Group();
  const [bodies, arms] = petitionerParts().map(g => new THREE.InstancedMesh(g, material, STATIONS.length));
  group.add(bodies, arms);
  const pose = new THREE.Object3D(), wave = new THREE.Object3D();
  wave.position.set(SKELETON.male.shoulder[0] + 0.01, SKELETON.male.hip + SKELETON.male.shoulder[1], 0);
  const encounters = STATIONS.map(() => ({ reach: 0, entry: 0, resolved: false, yaw: 0 }));
  let time = 0, score = 0, lastX = 0, lastZ = 0;

  // Returns the greeter who reaches out to the visitor, as { station, x, y, z }, or null.
  function update(dt, { x, z }) {
    time += dt;
    const jumped = Math.hypot(x - lastX, z - lastZ) > 2;
    lastX = x; lastZ = z;
    let count = 0, nearby = false, closest = 7, greeter = null;
    for (let i = 0; i < STATIONS.length; i++) {
      const [hx, hz, ux, uz] = STATIONS[i], a = encounters[i];
      const dx = x - hx, dz = z - hz, distance = Math.hypot(dx, dz);
      if (distance > 9 || jumped) {
        a.entry = 0; a.resolved = false; a.reach = 0;
      }
      if (distance > 65) continue;
      const active = distance < 7;
      nearby ||= distance < 10;
      if (distance > 0.1) a.yaw = Math.atan2(dx, dz);
      a.reach += ((active ? 1 : 0) - a.reach) * Math.min(1, dt * 5);
      const px = hx + Math.sin(a.yaw) * a.reach, pz = hz + Math.cos(a.yaw) * a.reach;
      // Only a continuous pass from one side to the other counts. Contact
      // or crossing too wide consumes this attempt until the player leaves.
      const along = dx * ux + dz * uz;
      if (active && !a.resolved) {
        if (!a.entry && Math.abs(along) > 2) a.entry = Math.sign(along);
        if (distance < a.reach + 0.95 || (Math.abs(along) < 1 && distance > 5)) a.resolved = true;
        else if (a.entry * along < -2) {
          a.resolved = true;
          counter.textContent = `Clipboards dodged: ${++score}`;
        }
      } else if (!active && a.entry) a.resolved = true;

      pose.position.set(px, heightAt(px, pz) + 0.08 * Math.sin(a.reach * Math.PI), pz);
      pose.rotation.y = a.yaw;
      if (distance < closest) { closest = distance; greeter = { station: i, x: px, y: pose.position.y, z: pz }; }
      pose.updateMatrix();
      bodies.setMatrixAt(count, pose.matrix);
      wave.rotation.z = -2.55 + a.reach * (1.97 + 0.4 * Math.sin(time * 7 + i));
      wave.updateMatrix();
      arms.setMatrixAt(count++, wave.matrix.premultiply(pose.matrix));
    }
    counter.hidden = !nearby && !score;
    group.visible = count > 0;
    if (count) for (const mesh of group.children) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    return greeter;
  }
  return { group, update };
}

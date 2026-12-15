import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial } from './look.js';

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
  return { mesh, update };
}

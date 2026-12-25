// ball.js: how a ball flies, bounces and rolls, for the games on the lawns. Heights are over the ground, so a lawn counts as flat.
import * as THREE from 'three';
import { paint } from './look.js';

const GRAVITY = 9.8;

// The speed that brings a ball from a to b on the ground in `time` seconds: { vx, vy, vz }.
export const kickTo = (a, b, time) => ({ vx: (b.x - a.x) / time, vz: (b.z - a.z) / time, vy: GRAVITY * time / 2 - a.y / time });

// One step of a free ball { x, y, z, vx, vy, vz }. It loses speed at every bounce and while it rolls.
export function moveBall(b, dt) {
  b.x += b.vx * dt; b.z += b.vz * dt;
  b.y += b.vy * dt - GRAVITY * dt * dt / 2;
  b.vy -= GRAVITY * dt;
  if (b.y > 0) return;
  b.y = 0;
  let keep = Math.max(0, 1 - 1.1 * dt); // rolling on grass
  if (b.vy < -1.2) { b.vy *= -0.48; keep = 0.62; } else b.vy = 0;
  b.vx *= keep; b.vz *= keep;
  if (!b.vy && Math.hypot(b.vx, b.vz) < 0.3) b.vx = b.vz = 0;
}
// Where a ball in the air comes down: { x, z, time }.
export function landingOf(b) {
  const time = (b.vy + Math.sqrt(b.vy * b.vy + 2 * GRAVITY * b.y)) / GRAVITY;
  return { x: b.x + b.vx * time, z: b.z + b.vz * time, time };
}

// White with twelve dark patches.
export function soccerBall(material, r) {
  const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, spots = new THREE.IcosahedronGeometry(1, 0).attributes.position, m = new THREE.Vector3(), q = new THREE.Vector3();
  g.deleteAttribute('uv');
  const color = paint(g, '#f6f4ee').attributes.color, dark = new THREE.Color('#23262b');
  for (let i = 0; i < p.count; i += 3) {
    m.set(0, 0, 0); for (let k = 0; k < 3; k++) m.add(q.fromBufferAttribute(p, i + k)); m.normalize();
    let near = 0; for (let k = 0; k < spots.count; k++) near = Math.max(near, m.dot(q.fromBufferAttribute(spots, k).normalize()));
    if (near > 0.94) for (let k = 0; k < 3; k++) color.setXYZ(i + k, dark.r, dark.g, dark.b);
  }
  return new THREE.Mesh(g, material);
}
// A flat ring on the ground: where the ball will land.
export function landingRing() {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.visible = false;
  return ring;
}

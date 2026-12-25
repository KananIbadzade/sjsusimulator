// nature.js: small life around the camera. Bees over the flower beds, and leaves that fall from the trees and drift with the wind.
// Two instanced meshes, so two draw calls at most. Nothing here is important: phones have fewer, Low quality has none.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial, U } from './look.js';

const uv = (u, v, r) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v, r];
// Beds with flowers: [x, z, radius]. Roses, the white bushes at Tower Hall and the tree walk, the beds at Uchida Hall and the plaza.
export const FLOWERS = [[-181, -56, 2.5], [-170, -62.5, 2.5], [-175.5, -65, 2], [-174, -53.5, 2], uv(-187, -101, 1.6), uv(-187, -94.4, 1.6), uv(-205, -87.2, 2), uv(-225, -16.8, 1.8), uv(-274, -12, 1.8), uv(-264.4, -12, 1.5), uv(-123.5, 103.2, 1.8)];
const SEE = 28, LEAF = { fall: 7, lie: 3, near: 26 };

// Metres to the nearest edge of a flower bed, for the hum of the bees.
export const toFlowers = (x, z) => Math.min(...FLOWERS.map(([a, b, r]) => Math.max(0, Math.hypot(a - x, b - z) - r)));

export function createNature({ heightAt, trees, few = false }) {
  const group = new THREE.Group(), material = solidMaterial(), BEES = few ? 12 : 30, LEAVES = few ? 14 : 40;
  group.name = 'nature';
  const ball = (r, sx, x, color) => paint(new THREE.IcosahedronGeometry(r).scale(1, 1, sx).translate(0, 0, x), color);
  const bee = mergeGeometries([ball(0.014, 1.5, 0, '#d99b1c'), ball(0.0145, 0.35, 0.006, '#2a2018'), ball(0.011, 1, -0.022, '#2a2018'), paint(new THREE.IcosahedronGeometry(0.014).scale(1.5, 0.12, 0.6).translate(0, 0.014, 0), '#e8edf0')]);
  const leaf = new THREE.BufferGeometry(); // two triangles with a fold, seen from both sides
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.07, 0.04, 0.015, 0, 0, 0, 0.06, 0, 0, -0.07, 0, 0, 0.06, -0.04, 0.015, 0, 0, 0, -0.07, 0, 0, 0.06, 0.04, 0.015, 0, 0, 0, -0.07, -0.04, 0.015, 0, 0, 0, 0.06], 3));
  leaf.computeVertexNormals();
  const make = (geometry, n) => { const m = new THREE.InstancedMesh(geometry, material, n); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m; };
  const bees = make(bee, BEES), leaves = make(paint(leaf, '#b98a3a'), LEAVES), o = new THREE.Object3D();
  const falling = Array.from({ length: LEAVES }, (_, i) => ({ t: -i * (LEAF.fall + LEAF.lie) / LEAVES, x: 0, z: 0, top: 0, floor: 0, spin: i * 2.4, on: false }));

  function update(dt, camera, shown, night = false) { // at night the bees sleep
    group.visible = shown;
    if (!shown) return;
    const now = U.uTime.value, { x, z } = camera;
    bees.count = 0;
    if (!night) for (const [fx, fz, r] of FLOWERS) {
      if (Math.hypot(fx - x, fz - z) > SEE) continue;
      const floor = heightAt(fx, fz);
      for (let k = 0; k < 6 && bees.count < BEES; k++) { // each flies slow loops of its own, and stops at a flower now and then
        const a = now * (0.5 + k * 0.07) + k * 1.9 + fx, stop = Math.max(0, Math.sin(now * 0.4 + k * 2.3)), w = 1 - stop * 0.8;
        o.position.set(fx + Math.sin(a) * r * (0.5 + 0.4 * Math.sin(a * 0.37 + k)), floor + 1.15 + Math.sin(a * 1.7) * 0.3 + Math.sin(now * 9 + k) * 0.02 * w, fz + Math.cos(a * 0.83 + k) * r * 0.8);
        o.rotation.set(0, -a, 0); o.scale.setScalar(1.3); o.updateMatrix();
        bees.setMatrixAt(bees.count++, o.matrix);
      }
    }
    leaves.count = 0;
    for (const l of falling) {
      l.t += dt;
      if (l.t > LEAF.fall + LEAF.lie || (l.t > 0 && !l.on)) { // a new leaf from one of the trees around
        const tree = trees.oneNear(x, z, LEAF.near);
        l.on = !!tree; l.t = l.on ? 0 : -1 - Math.random() * 2;
        if (!tree) continue;
        l.x = tree[0] + (Math.random() - 0.5) * 5; l.z = tree[1] + (Math.random() - 0.5) * 5; l.floor = heightAt(l.x, l.z); l.top = 3.5 + Math.random() * 2.5;
      }
      if (l.t < 0 || !l.on) continue;
      const f = Math.min(1, l.t / LEAF.fall), swing = Math.sin(l.t * 2.2 + l.spin) * (1 - f), out = l.t > LEAF.fall ? 1 - (l.t - LEAF.fall) / LEAF.lie : 1;
      o.position.set(l.x + f * 2.6 + swing * 0.5, l.floor + 0.05 + l.top * (1 - f), l.z + f * 1.1 + Math.cos(l.t * 1.7 + l.spin) * 0.3 * (1 - f));
      o.rotation.set(swing * 0.9, l.spin + l.t * (1 - f), swing); o.scale.setScalar(Math.min(1, out * 3)); o.updateMatrix();
      leaves.setMatrixAt(leaves.count++, o.matrix);
    }
    for (const m of [bees, leaves]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.visible; }
  }
  return { group, update };
}

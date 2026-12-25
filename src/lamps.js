// lamps.js: every lamp that lights the campus at night: the street lamps, and the ones that landmarks bring along.
//
//   lampsIn(group, heightAt)   finds the lamps in finished models: [[x, y, z of the bulb, height of the ground], ...]
//   buildHalos(lamps)          one draw call with a soft halo around each; update() before every frame
//
// A landmark does not say where its lamps are, but its bulbs glow (aGlow). A small lump of glowing corners that is thick in all
// directions and hangs at the height of a lamp is one; windows and light strips are flat, signs are long.
import * as THREE from 'three';
import { U, LIGHT, FOG } from './look.js';

const CELL = 0.5, ALONG = [0.8585, -0.5128], ACROSS = [0.5128, 0.8585]; // the campus grid: walls run along it, so windows are thin in it

export function lampsIn(group, heightAt) {
  const cells = new Map(), p = new THREE.Vector3();
  group.updateMatrixWorld(true);
  group.traverse(({ isMesh, isInstancedMesh, geometry, matrixWorld }) => {
    const glow = geometry?.attributes.aGlow, at = geometry?.attributes.position;
    if (!isMesh || isInstancedMesh || !glow || !geometry.attributes.color) return; // water has no colour of its own
    for (let i = 0; i < glow.count; i++) {
      if (glow.array[i] < 0.3) continue;
      p.fromBufferAttribute(at, i).applyMatrix4(matrixWorld);
      const key = [p.x, p.y, p.z].map(v => Math.floor(v / CELL)).join();
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push([p.x * ALONG[0] + p.z * ALONG[1], p.y, p.x * ACROSS[0] + p.z * ACROSS[1]]);
    }
  });
  const lamps = [];
  for (const start of cells.keys()) { // walk through the cells that touch: one lump of light
    if (!cells.has(start)) continue;
    const todo = [start], lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    while (todo.length) {
      const key = todo.pop(), corners = cells.get(key);
      if (!corners) continue;
      cells.delete(key);
      for (const c of corners) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], c[k]); hi[k] = Math.max(hi[k], c[k]); }
      const [a, b, c] = key.split(',').map(Number);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) todo.push(`${a + i},${b + j},${c + k}`);
    }
    if (lo.some((v, k) => hi[k] - v < 0.12 || hi[k] - v > 1.1)) continue;
    const [u, y, v] = lo.map((a, k) => (a + hi[k]) / 2), x = u * ALONG[0] + v * ACROSS[0], z = u * ALONG[1] + v * ACROSS[1], ground = heightAt(x, z);
    if (y > ground + 1.8 && y < ground + 8) lamps.push([x, y, z, ground]);
  }
  return lamps;
}

export function buildHalos(lamps) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.4, 6.4), new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      varying vec2 vDisc; varying vec3 vWorld;
      void main() {
        vDisc = uv * 2.0 - 1.0;
        vec4 center = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vWorld = center.xyz;
        vec4 eye = viewMatrix * center;
        eye.xyz *= 1.0 - 0.7 / max(length(eye.xyz), 1.4); // a step nearer, so that the lamp itself does not cut it
        gl_Position = projectionMatrix * (eye + vec4(position.xy, 0.0, 0.0));
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      varying vec2 vDisc; varying vec3 vWorld;
      void main() {
        float r = length(vDisc), rim = 1.0 - smoothstep(0.6, 1.0, r), a = rim * (0.42 * exp(-9.0 * r) + 0.18 * exp(-3.2 * r)); // a bright heart in a wide faint one
        float fade = 1.0 - smoothstep(140.0, 300.0, distance(cameraPosition, vWorld));
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.38), a * uNight * fade);
      }`,
  }), lamps.length), at = new THREE.Matrix4();
  mesh.name = 'lamp-halos';
  mesh.frustumCulled = false;
  lamps.forEach(([x, y, z], i) => mesh.setMatrixAt(i, at.makeTranslation(x, y, z)));
  return { mesh, update() { mesh.visible = U.uNight.value > 0; } };
}

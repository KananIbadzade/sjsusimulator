// lawn_life.js: students on the lawns. Friends on a blanket with food, somebody asleep, somebody with a laptop or a guitar, people
// who look at the sky, and small groups that stand and talk. students.js moves them, crowd.js draws them; the blankets and the
// things on them are one shape for the whole campus.
//
// A group is [kind, x, z, people, turn]. Each place is open lawn: test/lawn_life.test.js checks trees, walks, routes and beds. The
// first groups are the ones on phones. Whoever sits or lies does it on one of the three big lawns: by the fountain and by the statue
// next to Tower Hall, and before the library. Nobody rests on the small lawns between the buildings.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial } from './look.js';

export const FEW_LAWN = 5;
export const LAWN = [
  ['picnic', -140, -34, 4, 0.5], ['nap', -137.2, -21.6, 2, 1.9], ['picnic', -200, 46, 4, 0.2], ['view', -205, 68, 2, 3.6], ['laptop', -262, 18, 2, 2.4],
  ['picnic', -147, -25, 3, 1.1], ['laptop', -153, -42, 2, 0.3], ['guitar', -214, 50, 3, 2.2], ['picnic', -180, 42, 2, 1.4], ['nap', -222, 42, 2, 0.4],
  ['picnic', -300, 45, 2, 0.9],
  ['stand', -164.3, 28.7, 3, 0.4], ['stand', -122.6, 53, 3, 1.3], ['stand', 232.6, 61.9, 3, 2.0], ['stand', -160.9, 59.5, 3, 0.9],
];
const CLOTH = [['#b8453c', '#efe6d6'], ['#2f6db0', '#e6ebee'], ['#d9a22f', '#f3ead2'], ['#3f8a70', '#e4eadb'], ['#7a4f8c', '#e9dfea'], ['#33485e', '#c7d0d6']];

// Where the people of a group are, and how. yaw 0 looks north.
export function lawnPlaces([kind, x, z, n, turn]) {
  const at = (a, r, more) => ({ x: x + Math.sin(turn + a) * r, z: z + Math.cos(turn + a) * r, yaw: turn + a, ...more });
  if (kind === 'stand') return Array.from({ length: n }, (_, i) => at(i / n * Math.PI * 2, 0.72, { mode: 'foot', talks: true }));
  const poses = { picnic: ['cross', 'knees', 'cross', 'back'], guitar: ['guitar', 'cross', 'knees'] }[kind];
  if (poses) return Array.from({ length: n }, (_, i) => at(i / n * Math.PI * 2, n === 2 ? 0.62 : 0.85, { mode: 'sit', pose: poses[i], talks: poses[i] !== 'guitar' }));
  const beside = (s, more) => ({ x: x + Math.cos(turn) * s, z: z - Math.sin(turn) * s, yaw: turn, ...more }); // side by side, all the same way
  if (kind === 'nap') return [beside(-0.42, { mode: 'lie', pose: 'sleep' }), beside(0.45, { mode: 'lie', pose: 'front', yaw: turn + Math.PI })].slice(0, n);
  if (kind === 'view') return [beside(-0.42, { mode: 'sit', pose: 'back' }), beside(0.42, { mode: 'lie', pose: 'back' })].slice(0, n);
  return [beside(-0.45, { mode: 'sit', pose: 'laptop' }), beside(0.45, { mode: 'sit', pose: 'cross', talks: true })].slice(0, n); // laptop
}
export const staysLate = ([kind]) => kind === 'view'; // at night only the two who look at the sky are there
export const onBlanket = (x, z) => LAWN.some(([kind, a, b]) => kind !== 'stand' && Math.hypot(x - a, z - b) < 1.75);

export function buildBlankets(heightAt) {
  const day = [], late = [], box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (r1, r0, h, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n);
  LAWN.forEach((g, k) => {
    const [kind, x, z, , turn] = g;
    if (kind === 'stand') return;
    const parts = staysLate(g) ? late : day;
    const c = Math.cos(turn), s = Math.sin(turn), at = (a, b) => [x + a * c + b * s, z - a * s + b * c]; // a to the right, b to the back
    const [dark, light] = CLOTH[k % CLOTH.length], N = 8, half = 1.12, squares = [[], []];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, b]) => { const [px, pz] = at((a / N * 2 - 1) * half, (b / N * 2 - 1) * half); return [px, heightAt(px, pz) + 0.035, pz]; });
      squares[(i + j) % 2].push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
    }
    squares.forEach((pos, i) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.computeVertexNormals(); parts.push(paint(o, i ? light : dark)); });
    // One thing on the blanket: turned with it, its foot at (a, b)
    const put = (o, a, b, up, color, yaw = 0) => { const [px, pz] = at(a, b), q = o.index ? o.toNonIndexed() : o; q.deleteAttribute('uv'); parts.push(paint(q.rotateY(turn + yaw).translate(px, heightAt(px, pz) + 0.035 + up, pz), color)); };
    if (kind === 'picnic') {
      put(box(0.4, 0.2, 0.27), 0.05, 0, 0.1, '#9a6a3c', 0.4); put(box(0.42, 0.03, 0.29), 0.05, 0, 0.21, '#b98550', 0.4); put(new THREE.TorusGeometry(0.15, 0.014, 4, 9, Math.PI), 0.05, 0, 0.22, '#7c522c', 0.4);
      for (const [a, b, color] of [[-0.3, 0.22, '#f4f2ea'], [0.38, -0.24, '#f4f2ea'], [-0.2, -0.32, '#f4f2ea']]) { put(tube(0.1, 0.08, 0.015), a, b, 0.012, color); put(new THREE.IcosahedronGeometry(0.035), a, b, 0.045, ['#c8502f', '#d8a63a', '#7fa04a'][(k + (a > 0)) % 3]); }
      put(tube(0.035, 0.028, 0.1, 8), 0.34, 0.2, 0.05, '#c23a33'); put(tube(0.035, 0.028, 0.1, 8), -0.42, -0.06, 0.05, '#2f6db0'); put(tube(0.03, 0.035, 0.24, 8), 0.4, 0.02, 0.12, '#5b8f6a');
    }
    if (kind === 'laptop') { put(box(0.33, 0.018, 0.23), -0.45, -0.31, 0.21, '#aeb4b8'); put(box(0.33, 0.22, 0.012).rotateX(-0.32), -0.45, -0.46, 0.31, '#3b4148'); put(box(0.3, 0.19, 0.004).rotateX(-0.32), -0.45, -0.451, 0.312, '#9cc3dc'); put(tube(0.036, 0.028, 0.11, 8), -0.02, -0.4, 0.055, '#f4f2ea'); }
    if (kind === 'guitar') { // on the lap of the first person, who sits at the back edge and looks to the middle
      const lap = 0.85 - 0.2, body = '#b8742f';
      for (const [a, r] of [[0.13, 0.17], [-0.07, 0.135]]) put(tube(r, r, 0.085, 14).rotateX(Math.PI / 2), a, lap, 0.3, body);
      put(tube(0.045, 0.045, 0.01, 10).rotateX(Math.PI / 2), 0.05, lap - 0.044, 0.31, '#2a1c12'); put(box(0.52, 0.045, 0.025).rotateZ(-0.18), -0.42, lap - 0.03, 0.37, '#4a2f1c'); put(box(0.12, 0.075, 0.03).rotateZ(-0.18), -0.72, lap - 0.03, 0.425, '#2f2018');
    }
    if (kind === 'nap') { put(box(0.2, 0.012, 0.26).rotateZ(0.16), 0.36, 1.0, 0.02, '#f1ece0', Math.PI); put(box(0.2, 0.012, 0.26).rotateZ(-0.16), 0.55, 1.0, 0.02, '#f1ece0', Math.PI); }
    if (kind === 'view') { put(tube(0.036, 0.028, 0.12, 8), -0.02, -0.5, 0.06, '#f4f2ea'); put(tube(0.036, 0.028, 0.12, 8), 0.08, -0.42, 0.06, '#c79a62'); }
  });
  const material = solidMaterial(), group = new THREE.Group(), [byDay] = [day, late].map(parts => { const m = new THREE.Mesh(mergeGeometries(parts), material); group.add(m); return m; });
  group.name = 'blankets';
  group.userData.setNight = night => { byDay.visible = !night; };
  return group;
}

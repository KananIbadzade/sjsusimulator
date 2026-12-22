// street_signs.js: traffic signals, signs and flexible posts from data/street_marks.json, each with its source there.
//
// One InstancedMesh per type on the shared material. Signals are static: no light changes. Sign faces are flat shapes in
// plain colours; no agency marks. "at" and "s" give the place in the frame of a block (street_markings.js); the front looks
// toward the block end or side named in "face". Signs and signals stop the player; the flexible posts do not.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial } from './look.js';
import { Grid } from './geom.js';
import { addBlockText } from './landmarks/garage_kit.js';

const C = { pole: '#4b5257', steel: '#8b9194', dark: '#23272a', red: '#c0392f', amber: '#8a6a24', green: '#2c5a3c', lit: '#46c07a', white: '#f1efe8', lime: '#c6d64a', black: '#25282a', post: '#3f8f5f' };
const POST = 0.09;
const box = (hex, x, y, z, w, h, d) => paint(new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z), hex);
const pole = (hex, r, y0, y1) => paint(new THREE.CylinderGeometry(r, r * 1.15, y1 - y0, 8).toNonIndexed().translate(0, (y0 + y1) / 2, 0), hex);
const plate = (hex, sides, r, y, z, turn) => paint(new THREE.CylinderGeometry(r, r, 0.02, sides).toNonIndexed().rotateY(turn).rotateX(Math.PI / 2).translate(0, y, z), hex);
const words = (hex, text, y, h, maxW, z) => { const out = []; addBlockText(text, { sCenter: 0, yCenter: y, letterH: h, maxW, emitRect: (a, b, c, d) => out.push(box(hex, (a + b) / 2, (c + d) / 2, z, b - a, d - c, 0.008)) }); return out; };
// a signal head with its front to +z
const head = (x, y, z) => [box(C.dark, x, y, z, 0.36, 1.05, 0.24), ...[[0.32, C.red], [0, C.amber], [-0.32, C.lit]].map(([d, hex]) => paint(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 10).toNonIndexed().rotateX(Math.PI / 2).translate(x, y + d, z + 0.13), hex))];
const walker = z => [plate(C.black, 10, 0.055, 2.52, z, 0), box(C.black, 0, 2.34, z, 0.09, 0.24, 0.02), ...[[-0.08, 0.35], [0.08, -0.35]].map(([x, a]) => paint(new THREE.BoxGeometry(0.05, 0.26, 0.02).toNonIndexed().rotateZ(a).translate(x, 2.13, z), C.black))];

export const SIGNS = {
  signal: () => [pole(C.pole, 0.08, 0, 3.4), ...head(0, 3.1, 0.2), box(C.dark, 0.28, 2.35, 0.1, 0.34, 0.36, 0.2)],
  mast: arm => { // the arm reaches to the left of the driver who sees the front; a negative length turns it to the right
    const side = Math.sign(arm), long = Math.abs(arm);
    return [pole(C.pole, 0.12, 0, 6.2), paint(new THREE.CylinderGeometry(0.05, 0.09, long, 6).toNonIndexed().rotateZ(side * (Math.PI / 2 - 0.06)).translate(-arm / 2, 5.75, 0), C.pole), ...head(-arm + side * 0.2, 5.45, 0.18), ...head(-side * 0.32, 3.1, 0.18)];
  },
  'stop-sign': () => [pole(C.steel, 0.035, 0, 2.6), plate(C.white, 8, 0.4, 2.35, 0.05, Math.PI / 8), plate(C.red, 8, 0.365, 2.35, 0.06, Math.PI / 8), ...words(C.white, 'STOP', 2.35, 0.24, 0.56, 0.075)],
  'ped-sign': () => [pole(C.steel, 0.035, 0, 2.75), plate(C.lime, 4, 0.5, 2.35, 0.05, 0), ...walker(0.07), box(C.lime, 0, 1.72, 0.05, 0.6, 0.3, 0.02)],
  'speed-20': () => [pole(C.steel, 0.035, 0, 2.6), box(C.white, 0, 2.25, 0.05, 0.6, 0.76, 0.02), ...words(C.black, 'SPEED', 2.52, 0.09, 0.46, 0.065), ...words(C.black, 'LIMIT', 2.39, 0.09, 0.46, 0.065), ...words(C.black, '20', 2.1, 0.32, 0.46, 0.065)],
  'posts-white': () => [pole(C.white, 0.045, 0, 0.9), pole(C.steel, 0.05, 0.62, 0.72)],
  'posts-green': () => [pole(C.post, 0.045, 0, 0.9), pole(C.white, 0.05, 0.5, 0.6), pole(C.white, 0.05, 0.7, 0.8)],
};

// Where each one stands: { type, x, z, yaw, item }. The +z of a model turns to its front.
export function planSigns(frames, { items }) {
  const out = [];
  for (const item of items) {
    if (!SIGNS[item.k] && item.k !== 'posts') continue;
    const f = frames.get(item.b);
    if (!f) throw new Error(`street_marks.json: no block "${item.b}"`);
    const spot = (s, dir) => { const [x, z] = f.at(s, f.off(item.at, s)); return { x, z, yaw: Math.atan2(dir[0], dir[1]), item }; };
    if (item.k === 'posts') { for (let s = item.s[0]; s <= item.s[1]; s += item.step) out.push({ type: `posts-${item.color}`, ...spot(s, f.axis(s).u) }); continue; }
    const { u } = f.axis(item.s), side = [-u[1], u[0]], dir = { a: [-u[0], -u[1]], b: u, r: side, l: [-side[0], -side[1]] }[item.face];
    out.push({ type: item.k, arm: item.arm, ...spot(item.s, dir) });
  }
  return out;
}

export function buildStreetSigns({ frames, marks, heightAt, streets }) {
  const group = new THREE.Group(), material = solidMaterial(), sites = planSigns(frames, marks), kinds = new Map(), solid = new Grid(4), m = new THREE.Matrix4();
  group.name = 'street-signs';
  for (const s of sites) { const k = s.arm ? `${s.type} ${s.arm}` : s.type; (kinds.get(k) || kinds.set(k, []).get(k)).push(s); }
  for (const [k, list] of kinds) {
    const mesh = new THREE.InstancedMesh(mergeGeometries(SIGNS[list[0].type](list[0].arm)), material, list.length);
    mesh.name = k;
    list.forEach(({ x, z, yaw, type }, i) => {
      mesh.setMatrixAt(i, m.makeRotationY(yaw).setPosition(x, heightAt(x, z) + Math.max(0, streets.lift(x, z)) - 0.05, z));
      if (!type.startsWith('posts')) solid.add([x, z], x - 0.8, z - 0.8, x + 0.8, z + 0.8);
    });
    group.add(mesh);
  }
  const resolveCollision = (pos, r) => {
    for (const [x, z] of solid.at(pos.x, pos.z)) {
      const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz), need = r + POST;
      if (d < need) { pos.x = x + (d ? dx / d : 1) * need; pos.z = z + (d ? dz / d : 0) * need; }
    }
  };
  return { group, sites, resolveCollision };
}

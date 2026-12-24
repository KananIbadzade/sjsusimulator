// landmarks/garage_kit.js: shared low-poly parked cars (InstancedMesh on solidMaterial), crisp 3D block wall
// lettering, deterministic PRNG, and 2D AABB collision helper for multi-level SJSU parking structures & signage.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const CAR_COLORS = [
  '#eceee9', '#eceee9', '#eceee9', // pearl white
  '#d2d6da', '#d2d6da', '#d2d6da', // bright silver
  '#889098', '#889098',            // metallic grey
  '#3f454d', '#3f454d',            // charcoal
  '#2c4566', '#2c4566',            // deep navy
  '#9e3538',                       // crimson red
  '#4d7396',                       // steel blue
  '#426349',                       // forest sage
  '#c8bba2',                       // champagne beige
  '#645347',                       // dark bronze
  '#1d5ba8',                       // Spartan blue
  '#d49c2a',                       // Spartan gold
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Push circle (u, v, r) outside [u0, u1] x [v0, v1] by shortest axis overlap.
export function pushOutAABB(pt, r, u0, u1, v0, v1) {
  const eu0 = u0 - r, eu1 = u1 + r, ev0 = v0 - r, ev1 = v1 + r;
  if (pt.u <= eu0 || pt.u >= eu1 || pt.v <= ev0 || pt.v >= ev1) return;
  const du0 = pt.u - eu0, du1 = eu1 - pt.u;
  const dv0 = pt.v - ev0, dv1 = ev1 - pt.v;
  const m = Math.min(du0, du1, dv0, dv1);
  if (m === du0) pt.u = eu0;
  else if (m === du1) pt.u = eu1;
  else if (m === dv0) pt.v = ev0;
  else pt.v = ev1;
}

// seen(nx, ny): says by its normal whether anybody can see a face. The others are left out: a garage holds hundreds of cars.
function makePart(THREE, geo, hex, tint = 0, glow = 0, seen = (nx, ny) => ny > -0.9) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  g.computeVertexNormals();
  const { position, normal } = g.attributes, keep = [];
  for (let i = 0; i < position.count; i += 3) if (seen(normal.getX(i), normal.getY(i))) keep.push(i, i + 1, i + 2);
  for (const [name, a] of [['position', position], ['normal', normal]]) g.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap(i => [a.getX(i), a.getY(i), a.getZ(i)]), 3));
  const n = g.attributes.position.count;
  const c = new THREE.Color(hex);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(n).fill(tint), 1));
  g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
  return g;
}

// Create Sedan and SUV geometries oriented along +Z (front at +Z, rear at -Z, wheels resting at y = 0).
export function createCarPrototypes(THREE) {
  const buildVehicle = (isSuv) => {
    const parts = [];
    const addBox = (w, h, l, x, y, z, hex, tint = 0, glow = 0, rx = 0) => {
      const g = new THREE.BoxGeometry(w, h, l);
      if (rx) g.rotateX(rx);
      g.translate(x, y, z);
      parts.push(makePart(THREE, g, hex, tint, glow));
    };
    const addWheel = (x, z, r) => {
      const tire = new THREE.CylinderGeometry(r, r, 0.24, 8);
      tire.rotateZ(Math.PI / 2);
      tire.translate(x, r, z);
      parts.push(makePart(THREE, tire, '#1f2328', 0, 0, (nx, ny) => ny > -0.9 && nx * x > -0.5)); // not the side toward the car
      const rim = new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.26, 6);
      rim.rotateZ(Math.PI / 2);
      rim.translate(x, r, z);
      parts.push(makePart(THREE, rim, '#b8bec4', 0, 0, nx => nx * x > 0.5));
    };

    const W = isSuv ? 1.88 : 1.78;
    const L = isSuv ? 4.58 : 4.42;
    const rWheel = isSuv ? 0.35 : 0.31;
    const yFloor = isSuv ? 0.34 : 0.26;
    const bodyH = isSuv ? 0.64 : 0.56;
    const cabH = isSuv ? 0.68 : 0.56;
    const cabL = isSuv ? 2.58 : 2.18;
    const cabZ = isSuv ? -0.36 : -0.18;

    // Lower painted body + bumpers
    addBox(W, bodyH, L - 0.16, 0, yFloor + bodyH * 0.5, 0, '#ffffff', 1, 0);
    addBox(W * 0.98, 0.20, L + 0.04, 0, yFloor + 0.10, 0, '#30353b', 0, 0);
    // Cabin roof & pillars (tinted)
    addBox(W - 0.22, cabH, cabL, 0, yFloor + bodyH + cabH * 0.5 - 0.02, cabZ, '#ffffff', 1, 0);
    // Dark window wrap (slightly proud horizontally, inset from roof top)
    addBox(W - 0.19, cabH * 0.72, cabL - 0.20, 0, yFloor + bodyH + cabH * 0.44, cabZ, '#24313c', 0, 0);
    // Sloped front windshield & rear glass
    const wsZ = cabZ + cabL * 0.5 + 0.16;
    addBox(W - 0.26, 0.10, cabH * 1.15, 0, yFloor + bodyH + cabH * 0.42, wsZ, '#24313c', 0, 0, 0.68);
    const rwZ = cabZ - cabL * 0.5 - (isSuv ? 0.08 : 0.18);
    addBox(W - 0.26, 0.10, cabH * (isSuv ? 1.02 : 1.16), 0, yFloor + bodyH + cabH * 0.42, rwZ, '#24313c', 0, 0, isSuv ? -1.15 : -0.62);
    // Headlights & grille (+Z front)
    const fZ = L * 0.5 - 0.06;
    addBox(W * 0.42, 0.16, 0.08, 0, yFloor + bodyH * 0.48, fZ, '#24282e', 0, 0);
    for (const sx of [-1, 1]) {
      addBox(0.32, 0.15, 0.08, sx * (W * 0.34), yFloor + bodyH * 0.56, fZ, '#edf3f8', 0, 0);
      addBox(0.34, 0.14, 0.08, sx * (W * 0.34), yFloor + bodyH * 0.58, -fZ, '#b82e2a', 0, 0);
    }
    // 4 wheels
    const wx = W * 0.5 - 0.06, wz = L * 0.30;
    addWheel(-wx, wz, rWheel);
    addWheel(wx, wz, rWheel);
    addWheel(-wx, -wz, rWheel);
    addWheel(wx, -wz, rWheel);

    return mergeGeometries(parts);
  };
  return { sedan: buildVehicle(false), suv: buildVehicle(true) };
}

// Build up to 2 InstancedMeshes (Sedans + SUVs) sharing `material`.
export function buildParkedCars({ THREE, material, spots, toWorld }) {
  const protos = createCarPrototypes(THREE);
  const byKind = { sedan: [], suv: [] };
  for (const s of spots) (s.kind === 'suv' ? byKind.suv : byKind.sedan).push(s);

  const group = new THREE.Group();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), vPos = new THREE.Vector3();
  const vScale = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();

  for (const kind of ['sedan', 'suv']) {
    const list = byKind[kind];
    if (!list.length) continue;
    const mesh = new THREE.InstancedMesh(protos[kind], material, list.length);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const [wx, wy, wz, wyaw] = toWorld(s.u, s.y, s.v, s.yaw);
      vPos.set(wx, wy, wz);
      q.setFromAxisAngle(up, wyaw);
      m4.compose(vPos, q, vScale);
      mesh.setMatrixAt(i, m4);
      col.set(s.colorHex);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}

// Compact 5x7 pixel-font glyph table for architectural wall signage (each row is 5 bits MSB->LSB).
const GLYPHS = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x12, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1e, 0x01, 0x01, 0x0e, 0x01, 0x01, 0x1e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x0e, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x01, 0x0e],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x04],
  '-': [0x00, 0x00, 0x00, 0x0e, 0x00, 0x00, 0x00],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
};

// Render raised 3D block text along any horizontal tangent callback `emitRect(s0, s1, y0, y1)`.
// Horizontal bit runs on each row are merged to keep triangle count minimal.
export function addBlockText(text, { sCenter, yCenter, letterH, maxW = Infinity, emitRect }) {
  const str = String(text).toUpperCase();
  const pxH = letterH / 7;
  let pxW = pxH * 0.85, adv = pxW * 6.4;
  const rawW = Math.max(1, str.length * adv - pxW * 1.4);
  if (rawW > maxW) {
    const scale = maxW / rawW;
    pxW *= scale;
    adv *= scale;
  }
  const totalW = str.length * adv - pxW * 1.4;
  let sCur = sCenter - totalW * 0.5;
  const yTop = yCenter + letterH * 0.5;
  for (const ch of str) {
    const rows = GLYPHS[ch];
    if (rows) {
      for (let r = 0; r < 7; r++) {
        const bits = rows[r];
        let c = 0;
        while (c < 5) {
          if (!((bits >> (4 - c)) & 1)) { c++; continue; }
          const c0 = c;
          while (c < 5 && ((bits >> (4 - c)) & 1)) c++;
          const y1 = yTop - r * pxH, y0 = y1 - pxH * 0.96;
          emitRect(sCur + c0 * pxW, sCur + c * pxW, y0, y1);
        }
      }
    }
    sCur += adv;
  }
}

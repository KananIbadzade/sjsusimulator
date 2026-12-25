// avatar.js: the jointed student character: two builds, four hairstyles, all poses and small signs of life. Its shapes come from avatar_design.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './look.js';
import { mix, mul } from './avatar_shapes.js';
import { SKELETON, bodyParts, headParts, hairParts, capParts } from './avatar_design.js';

const { clamp } = THREE.MathUtils;

function recolor(mesh, map) {
  const attr = mesh.geometry.attributes.color;
  const ranges = mesh.userData.ranges;
  const c = new THREE.Color();
  for (const [k, hex] of Object.entries(map)) {
    if (!hex || !ranges?.[k]) continue;
    c.set(hex);
    for (const [a, b] of ranges[k]) for (let i = a; i < b; i++) attr.setXYZ(i, c.r, c.g, c.b);
  }
  attr.needsUpdate = true;
}

export const AVATAR_PRESETS = {
  male:   { body: 'male',   hairStyle: 'short',    skin: '#e7c6a5', hair: '#2a2420', top: '#0055a2', pants: '#2d3748', backpack: '#e5a823' },
  female: { body: 'female', hairStyle: 'ponytail', skin: '#f6d5c2', hair: '#5d3924', top: '#e5a823', pants: '#28384c', backpack: '#0055a2' },
};

// The six colors of an outfit make all the others. A part names the tone it wears, or one of the fixed colors.
export const TONES = ['skin', 'hair', 'top', 'pants', 'backpack', 'trim', 'topDark', 'pantsDark', 'packDark', 'fade', 'brow', 'lip', 'mouth'];
export const FIXED = { strap: '#1e2733', sole: '#f5f2eb', white: '#fbfaf6', iris: '#5b3a22', dark: '#1c1512' };
export function tonesOf(outfit) {
  const { skin, hair, top, pants, backpack } = { ...AVATAR_PRESETS[outfit.body === 'female' ? 'female' : 'male'], ...outfit };
  return {
    skin, hair, top, pants, backpack, trim: top === '#e5a823' ? '#0055a2' : '#e5a823',
    topDark: mul(top, 0.74), pantsDark: mix(mul(pants, 1.35), '#8a93a0', 0.18), packDark: mul(backpack, 0.76), fade: mix(skin, hair, 0.58),
    brow: mul(hair, 0.8), lip: mix(skin, '#a8453f', 0.40), mouth: mix(mul(skin, 0.35), '#6b2a26', 0.5),
  };
}

function buildPainted(specs, mat) {
  const ranges = {};
  let n = 0;
  for (const [name, geo] of specs) {
    const tone = name === 'shoe' ? 'top' : name, count = geo.attributes.position.count;
    paint(geo, FIXED[tone] || '#ffffff');
    (ranges[tone] ||= []).push([n, n + count]);
    n += count;
  }
  const mesh = new THREE.Mesh(mergeGeometries(specs.map(s => s[1])), mat);
  mesh.userData.ranges = ranges;
  return mesh;
}

// ---- signs of life, from the clock alone
const lid = t => (t < 0.16 ? Math.sin(t / 0.16 * Math.PI) : 0);
const blink = time => Math.max(lid(time % 4.3), lid((time + 0.4) % 12.9));  // every 4.3 s, sometimes twice
const chance = i => { const v = Math.sin(i * 91.7) * 4375.5; return (v - Math.floor(v)) * 2 - 1; };
function glance(t, every) { // -1 to 1: looks somewhere else every few seconds, and turns there in 0.6 s
  const n = Math.floor(t / every), f = Math.min(1, (t / every - n) * every / 0.6);
  return chance(n - 1) + (chance(n) - chance(n - 1)) * f * f * (3 - 2 * f);
}

// Gestures of somebody who stands or walks, from the start (0) to the end (1). A key: when; the right arm, then the left one
// (forward, outward, bend of the elbow, forearm inward); the body forward, the body to the left, the head down, the knees bent;
// and, where a leg does something, the right hip forward and its knee.
const GESTURES = {
  throw: [[0, 0.1, 0.1, 0.3, 0, 0.1, 0.1, 0.2, 0, 0, 0, 0, 0], [0.35, 2.85, 0.35, 1.7, 0, 1.0, 0.1, 0.3, 0, -0.10, -0.45, 0, 0.12], [0.6, 2.3, 0.1, 0.2, 0, 0.1, 0.2, 0.4, 0, 0.16, 0.30, 0, 0.16],
    [0.76, 1.0, -0.1, 0.1, 0, -0.2, 0.2, 0.3, 0, 0.20, 0.35, 0, 0.12], [1, 0.1, 0.1, 0.3, 0, 0.1, 0.1, 0.2, 0, 0, 0, 0, 0]],
  pet: [[0, 0.1, 0.1, 0.3, 0, 0.1, 0.1, 0.2, 0, 0, 0, 0, 0], [0.3, 1.15, 0, 0.2, 0, -0.35, 0.05, 0.5, 0, 0.75, 0.1, 0, 0.62], [0.45, 1.35, 0.05, 0.1, 0, -0.35, 0.05, 0.5, 0, 0.75, 0.1, 0, 0.62],
    [0.6, 1.1, 0, 0.25, 0, -0.35, 0.05, 0.5, 0, 0.75, 0.1, 0, 0.62], [0.75, 1.35, 0.05, 0.1, 0, -0.35, 0.05, 0.5, 0, 0.75, 0.1, 0, 0.62], [1, 0.1, 0.1, 0.3, 0, 0.1, 0.1, 0.2, 0, 0, 0, 0, 0]],
  kick: [[0, 0.1, 0.2, 0.3, 0, 0.1, 0.2, 0.3, 0, 0, 0, 0, 0, 0, 0], [0.3, 0.7, 0.35, 0.5, 0, -0.7, 0.75, 0.4, 0, 0.10, -0.25, 0.1, 0.12, -0.85, -1.15], [0.5, -0.3, 0.45, 0.4, 0, 0.6, 0.6, 0.5, 0, 0.12, 0.10, 0.1, 0.12, 0.45, -0.25],
    [0.68, -0.6, 0.4, 0.4, 0, 0.9, 0.5, 0.5, 0, -0.08, 0.30, 0, 0.05, 1.15, -0.10], [1, 0.1, 0.1, 0.3, 0, 0.1, 0.1, 0.2, 0, 0, 0, 0, 0, 0, 0]],
  stop: [[0, 0.1, 0.2, 0.3, 0, 0.1, 0.2, 0.3, 0, 0, 0, 0, 0, 0, 0], [0.4, 0.2, 0.5, 0.4, 0, 0.3, 0.55, 0.4, 0, 0.08, 0.15, 0.25, 0.12, 0.65, -0.45], [1, 0.1, 0.1, 0.3, 0, 0.1, 0.1, 0.2, 0, 0, 0, 0, 0, 0, 0]],
  bump: [[0, 0.5, 0, 0.4, 0.1, 0.5, 0, 0.4, 0.1, 0.10, 0, 0, 0.30], [0.3, 0.95, -0.16, 0.05, 0, 0.95, -0.16, 0.05, 0, 0.20, 0, -0.1, 0.42], [0.55, 1.35, -0.16, 0.05, 0, 1.35, -0.16, 0.05, 0, 0.05, 0, -0.15, 0.10], [1, 0.4, 0.1, 0.4, 0, 0.4, 0.1, 0.4, 0, 0, 0, 0, 0.05]],
  lift: [[0, 1.9, 0.15, 1.5, 0.2, 1.9, 0.15, 1.5, 0.2, -0.05, 0, -0.35, 0.25], [0.3, 2.3, 0.12, 0.95, 0.2, 2.3, 0.12, 0.95, 0.2, -0.06, 0, -0.45, 0.15], [0.55, 2.85, 0.12, 0.2, 0, 2.85, 0.12, 0.2, 0, -0.02, 0, -0.35, 0], [1, 1.4, 0.15, 0.6, 0, 1.4, 0.15, 0.6, 0, 0, 0, 0, 0]],
  spike: [[0, 2.5, 0.35, 1.9, 0, 2.6, 0.2, 0.1, 0, -0.20, -0.45, -0.2, 0], [0.3, 2.95, 0.1, 0.15, 0, 1.4, 0.3, 0.6, 0, 0.05, 0.05, -0.15, 0], [0.55, 1.2, -0.1, 0.1, 0, 0.3, 0.3, 0.6, 0, 0.25, 0.30, 0, 0], [1, 0.3, 0.1, 0.3, 0, 0.2, 0.1, 0.3, 0, 0, 0, 0, 0]],
  camera: [[0, 1.20, -0.02, 1.95, 0.42, 1.20, -0.02, 1.95, 0.42, 0.06, 0, 0.06, 0.10]],
  hips: [[0, -0.15, 0.80, 0.35, 1.75, 0.10, 0.14, 0.2, 0, 0, -0.18, 0, 0.03]],
  proud: [[0, 2.75, 0.22, 0.25, 0, -0.15, 0.80, 0.35, 1.75, -0.04, 0.12, -0.08, 0]],
  cheer: [[0, 2.75, 0.45, 0.2, 0, 2.75, 0.45, 0.2, 0, -0.06, 0, -0.14, 0]],
  toss: [[0, 1.9, 0.25, 1.75, 0.5, 1.9, 0.25, 1.75, 0.5, 0, 0, 0, 0.1], [0.14, 1.9, 0.25, 1.75, 0.5, 1.9, 0.25, 1.75, 0.5, 0, 0, 0.05, 0.1], [0.2, 2.95, 0.2, 0.1, 0, 2.95, 0.2, 0.1, 0, -0.06, 0, -0.3, 0], [0.44, 2.9, 0.25, 0.15, 0, 2.9, 0.25, 0.15, 0, -0.06, 0, -0.3, 0], [0.6, 1.9, 0.25, 1.75, 0.5, 1.9, 0.25, 1.75, 0.5, 0, 0, 0, 0.05], [0.8, 0.1, 0.12, 0.2, 0, 0.1, 0.12, 0.2, 0, 0, 0, 0, 0]],
};
// Moves that repeat: the keys a and b by turns, n times, between a quick start and end from the rest.
const REST = [0.1, 0.1, 0.25, 0, 0.1, 0.1, 0.25, 0, 0, 0, 0, 0];
const swing = (n, ...keys) => [[0, ...REST], ...Array.from({ length: n }, (_, i) => [0.1 + 0.8 * i / (n - 1), ...keys[i % keys.length]]), [1, ...REST]];
Object.assign(GESTURES, {
  wave: swing(9, [0.15, 2.45, 0.35, 0.45, 0.1, 0.1, 0.25, 0, 0, 0.06, -0.05, 0], [0.15, 2.25, 0.35, -0.55, 0.1, 0.1, 0.25, 0, 0, 0.06, -0.05, 0]),
  clap: swing(11, [0.85, -0.06, 1.15, 0.80, 0.85, -0.06, 1.15, 0.80, 0.04, 0, -0.05, 0.03], [0.85, 0.12, 1.05, 0.12, 0.85, 0.12, 1.05, 0.12, 0, 0, -0.08, 0]),
  dance: swing(13, [2.5, 0.35, 0.5, 0, 0.3, 0.55, 1.5, 0.4, 0.05, 0.35, 0.05, 0.05, 0.10, -0.2], [1.2, 0.5, 1.6, 0.3, 1.2, 0.5, 1.6, 0.3, 0.10, 0, 0.12, 0.38],
    [0.3, 0.55, 1.5, 0.4, 2.5, 0.35, 0.5, 0, 0.05, -0.35, 0.05, 0.05, 0.75, -0.9], [1.2, 0.5, 1.6, 0.3, 1.2, 0.5, 1.6, 0.3, 0.10, 0, 0.12, 0.38]),
  thumbs: swing(4, [0.55, 0.10, 1.15, 0, 0.1, 0.1, 0.25, 0, 0, 0.08, 0.02, 0], [0.62, 0.10, 1.12, 0, 0.1, 0.1, 0.25, 0, 0, 0.08, 0.14, 0]),
  point: swing(3, [1.5, 0.02, 0.05, 0, 0.1, 0.1, 0.25, 0, 0.05, 0.18, 0, 0.03]),
  laugh: swing(13, [0.45, 0.12, 1.5, 0.75, 0.45, 0.12, 1.5, 0.75, 0.30, 0, 0.10, 0.12], [0.42, 0.14, 1.5, 0.72, 0.42, 0.14, 1.5, 0.72, 0.12, 0, -0.22, 0.05]),
});
function gestureAt(name, t) {
  const keys = GESTURES[name], n = keys.findIndex(k => k[0] >= t), b = keys[n < 0 ? keys.length - 1 : n], a = keys[Math.max(0, n < 0 ? keys.length - 1 : n - 1)];
  const f = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0, s = f * f * (3 - 2 * f);
  return Array.from({ length: 14 }, (_, i) => { const v = a[i + 1] ?? 0; return v + ((b[i + 1] ?? 0) - v) * s; });
}

const SADDLE = [0.981, 0.255], BAR = [0.985, -0.40];      // of the bicycle (vehicles.js): [y, z] of the hips and of the hands
const LEAN = Object.fromEntries(Object.entries(SKELETON).map(([build, S]) => { // as far forward as the arms need to reach the bar
  let a = 0.10;
  while (a < 0.95 && Math.hypot(SADDLE[0] + S.shoulder[1] * Math.cos(a) - BAR[0], SADDLE[1] - S.shoulder[1] * Math.sin(a) - BAR[1]) > (S.upper + S.fore) * 0.97) a += 0.02;
  return [build, a];
}));

// What a pose keeps from frame to frame. Everybody needs one: the player here, each person of a crowd in crowd.js.
export const freshBlend = () => ({ flyFwd: 0, flyRight: 0, run: 0, swim: 0, turn: 0, air: 0, land: 0, vy: 0, fell: false, watch: 0, seen: 0, act: 0, keys: null });
const pace = speed => clamp((speed - 2.5) / 8.5, 0, 1); // 0 a walk, 0.4 a jog, 1 a sprint

// A graduate wears a black gown and cap over the same skin and hair.
export const gowned = outfit => ({ ...outfit, top: '#24262e', pants: '#24262e' });
export function createCap(mat) {
  const cap = buildPainted(capParts(), mat);
  recolor(cap, tonesOf(gowned(AVATAR_PRESETS.male)));
  return cap;
}

// wear: '' for hoodie and backpack, 'sport' for no backpack, 'swim' or 'gown'
export function createAvatar(mat, wear = '') {
  const joint = parent => { const g = new THREE.Group(); parent.add(g); return g; };
  const root = new THREE.Group(), body = joint(root), headPivot = joint(body); // the hips and the top of the neck
  const arms = [-1, 1].map(side => { const shoulder = joint(body); return { side, shoulder, elbow: joint(shoulder) }; });
  const legs = [-1, 1].map(side => { const hip = joint(body); return { side, hip, knee: joint(hip) }; });

  const meshes = {}, hairMeshes = {};
  for (const build of ['male', 'female']) {
    const b = bodyParts(build, wear), { head, eyes, eyeY } = headParts(build);
    const one = (specs, parent) => { const m = buildPainted(specs, mat); parent.add(m); return m; };
    const pair = (specs, parents) => { // left and right share the geometry
      const l = one(specs, parents[0]), r = new THREE.Mesh(l.geometry, mat);
      r.userData = l.userData;
      parents[1].add(r);
      return [l, r];
    };
    meshes[build] = {
      torso: one(b.torso, body), head: one(head, headPivot), eyes: one(eyes, headPivot),
      upper: pair(b.upper, arms.map(a => a.shoulder)), lower: pair(b.lower, arms.map(a => a.elbow)),
      thigh: pair(b.thigh, legs.map(l => l.hip)), shin: pair(b.shin, legs.map(l => l.knee)),
    };
    meshes[build].eyes.position.y = eyeY;
    if (wear === 'gown') meshes[build].cap = one(capParts(), headPivot);
  }
  for (const style of ['short', 'fade', 'ponytail', 'long']) headPivot.add(hairMeshes[style] = buildPainted(hairParts(style), mat));

  // Subtle stylized speed-streak lines behind the character when sprinting or flying fast
  const streaks = new THREE.Group();
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xfffefa, transparent: true, opacity: 0.45, depthWrite: false });
  const streakBars = [
    [-0.28, 1.15, 0.55], [0.28, 1.05, 0.65], [0, 1.48, 0.72], [-0.18, 0.65, 0.58], [0.20, 0.72, 0.62],
  ].map(([x, y, z]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.9), streakMat);
    m.position.set(x, y, z);
    streaks.add(m);
    return m;
  });
  streaks.visible = false;
  root.add(streaks);

  const own = freshBlend();
  let S, now, lean;

  function setBuild(build) {
    if (now === meshes[build]) return;
    S = SKELETON[build]; now = meshes[build]; lean = LEAN[build];
    for (const [k, set] of Object.entries(meshes)) for (const m of Object.values(set).flat()) m.visible = k === build;
    headPivot.position.y = S.neck;
    for (const a of arms) { a.shoulder.position.set(a.side * S.shoulder[0], S.shoulder[1], 0.004); a.elbow.position.y = -S.upper; }
    for (const l of legs) { l.hip.position.x = l.side * S.hipX; l.knee.position.y = -S.thigh; }
  }
  function setOutfit(outfit) {
    setBuild(outfit.body === 'female' ? 'female' : 'male');
    const style = hairMeshes[outfit.hairStyle] ? outfit.hairStyle : 'short', tones = tonesOf(outfit);
    for (const [k, m] of Object.entries(hairMeshes)) m.visible = k === style;
    for (const m of new Set([...Object.values(now).flat(), hairMeshes[style]])) recolor(m, tones);
  }
  setOutfit(AVATAR_PRESETS.male);

  // Bends two joints so that their end reaches the point y, z (height and depth, as the root sees them). bend: -1 a knee, 1 an elbow.
  function reach(upper, lower, L1, L2, y, z, bend) {
    const dy = y - body.position.y, dz = z - body.position.z, c = Math.cos(body.rotation.x), s = Math.sin(body.rotation.x);
    const ty = dy * c + dz * s - upper.position.y, tz = dz * c - dy * s - upper.position.z, d = clamp(Math.hypot(ty, tz), 0.08, (L1 + L2) * 0.999);
    upper.rotation.x = Math.atan2(-tz, -ty) - bend * Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    lower.rotation.x = bend * (Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)));
  }
  const footTo = (l, y, z) => reach(l.hip, l.knee, S.thigh, S.hip - S.thigh, y, z, -1);
  const handTo = (a, y, z) => reach(a.shoulder, a.elbow, S.upper, S.fore + 0.05, y, z, 1);
  const legDown = l => { // how far a leg reaches down from the hips; a tilted foot adds its heel or its toes
    const a = body.rotation.x + l.hip.rotation.x, b = a + l.knee.rotation.x;
    return S.thigh * Math.cos(a) + (S.hip - S.thigh) * Math.cos(b) + Math.max(0.08 * Math.sin(b), -0.09 * Math.sin(b));
  };

  function animate({ mode, speed, boost, ground, phase, dt, time, walkSpeed, vFwd = 0, vRight = 0, seat = 0.46, talk = 0, turn = 0, vy = 0, flip = 0, pose = '', watch = null, gesture = '', progress = 0 }, blend = own) {
    const lerp = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
    const moving = speed > 0.35;
    const flyFwd = blend.flyFwd = lerp(blend.flyFwd, mode === 'fly' ? clamp(vFwd / 12, -1, 1) : 0, 8);
    const flyRight = blend.flyRight = lerp(blend.flyRight, mode === 'fly' ? clamp(vRight / 12, -1, 1) : 0, 8);
    // turn: how sharp the way bends, positive to the left. vy: up or down, m/s. flip: 0 to 1 through a forward flip.
    const airborne = mode === 'foot' && !ground, look = blend.turn = lerp(blend.turn, mode === 'foot' ? clamp(turn, -1, 1) : 0, 10);
    const run = blend.run = lerp(blend.run, mode === 'foot' ? pace(speed) : 0, airborne ? 0 : 8);
    if (airborne) { blend.vy = vy; blend.fell = true; } else if (blend.fell) { blend.fell = false; blend.land = mode === 'foot' ? clamp(-blend.vy / 8, 0, 1) : 0; }
    const air = blend.air = lerp(blend.air, airborne ? 1 : 0, 16), land = blend.land = lerp(blend.land, 0, 5);
    const stroke = blend.swim = lerp(blend.swim, mode === 'swim' && moving ? 1 : 0, 6);

    // Reset base transforms
    root.position.set(0, 0, 0);
    body.position.set(0, S.hip, 0);
    body.rotation.set(0, 0, 0);
    for (const l of legs) l.hip.rotation.set(0, 0, 0, 'XYZ');
    for (const a of arms) a.elbow.rotation.z = 0;
    const act = blend.act = lerp(blend.act, mode === 'foot' && gesture ? 1 : 0, 9);

    // Breathing, blinking and looking around never stop
    const still = mode === 'sit' ? 1 : mode === 'lie' ? 0.3 : mode === 'foot' && ground ? (1 - Math.min(1, speed / 1.2)) * (1 - act) : 0;
    const breath = Math.sin(time * 1.7), chest = breath * 0.010;
    now.torso.scale.set(1 + chest * 0.7, 1 + chest * 0.25, 1 + chest * 1.5);
    for (const a of arms) a.shoulder.position.y = S.shoulder[1] + breath * 0.0035;
    now.eyes.scale.y = pose === 'sleep' ? 0.13 : 1 - blink(time) * 0.87;
    headPivot.rotation.set(glance(time + 50, 5.1) * 0.10 * still, glance(time, 3.7) * 0.55 * still, 0);

    if (mode === 'foot') {
      const rate = Math.min(1, speed / Math.max(walkSpeed, 1)), p = phase * Math.PI * 2, amp = 0.52 + run * 0.40;
      body.rotation.set(-(0.05 * rate + run * 0.20), Math.sin(p) * (0.07 + run * 0.08) * rate, Math.cos(p) * (S === SKELETON.female ? 0.035 : 0.018) * rate);
      headPivot.rotation.x -= body.rotation.x * 0.7;
      headPivot.rotation.y -= body.rotation.y * 0.8;
      headPivot.rotation.z = -body.rotation.z * 0.8;
      body.rotation.y += look * 0.16 * rate; // the shoulders and, more, the eyes go into the turn first
      headPivot.rotation.y += look * 0.45;
      for (let i = 0; i < 2; i++) {
        const s = (i ? 1 : -1) * Math.sin(p) * rate, lift = Math.max(0, Math.cos(p + (i ? 0 : Math.PI))) * rate, back = Math.max(0, -s);
        legs[i].hip.rotation.x = s * amp + run * 0.22 * lift - body.rotation.x * 0.5;
        legs[i].knee.rotation.x = -(0.08 * rate + lift * (0.80 + run * 0.75) + back * run * 0.45);
        arms[i].shoulder.rotation.set(-s * (0.46 + run * 0.45), 0, arms[i].side * (0.075 + run * 0.06));
        arms[i].elbow.rotation.x = 0.16 + rate * 0.12 + back * 0.35 + run * 1.05;
      }
      // The lower foot stands on the ground; a run also has a moment in the air
      body.position.y = Math.min(S.hip, Math.max(legDown(legs[0]), legDown(legs[1]))) + run * 0.05 * Math.abs(Math.cos(p)) * rate;
      if (still) { // the weight is on one leg and the other knee is soft; it changes sides slowly
        const w = clamp(Math.sin(time * 0.42) * 2.2, -1, 1) * still, ease = (from, to) => from + (to - from) * still;
        body.position.x = w * 0.045;
        body.position.y -= 0.006 * Math.abs(w);
        body.rotation.z += w * 0.060;
        headPivot.rotation.z -= w * 0.045;
        for (let i = 0; i < 2; i++) {
          const l = legs[i], a = arms[i], free = Math.max(0, -w * l.side), hip = l.hip.rotation.x, knee = l.knee.rotation.x;
          footTo(l, 0, (i ? 0.012 : -0.012) - free * 0.075);
          l.hip.rotation.x = ease(hip, l.hip.rotation.x + 0.16 * free);
          l.knee.rotation.x = ease(knee, l.knee.rotation.x - 0.27 * free);
          l.hip.rotation.z = ease(0, Math.atan2(l.side * (0.018 + free * 0.02) - body.position.x, S.hip) - body.rotation.z);
          a.shoulder.rotation.x = ease(a.shoulder.rotation.x, (i ? 0.07 : 0.04) + breath * 0.008);
          a.shoulder.rotation.z = ease(a.shoulder.rotation.z, a.side * (0.095 + breath * 0.006) - body.rotation.z * 0.6);
          a.elbow.rotation.x = ease(a.elbow.rotation.x, i ? 0.28 : 0.20);
        }
      }
      if (talk) { // standing in a conversation: talk is how lively, 0 to 1
        const one = Math.max(0, Math.sin(time * 1.3)) * talk, two = Math.max(0, Math.sin(time * 0.9 + 2)) * talk;
        arms[1].shoulder.rotation.x += one * (0.55 + Math.sin(time * 5) * 0.12);
        arms[1].elbow.rotation.x += one * 1.15;
        arms[0].shoulder.rotation.x += two * 0.40;
        arms[0].elbow.rotation.x += two * 0.95;
        headPivot.rotation.x = Math.sin(time * 2.1) * 0.06;
        headPivot.rotation.y = Math.sin(time * 0.7) * 0.22;
      }
      if (gesture) { const to = gestureAt(gesture, progress); blend.keys = act < 0.2 || !blend.keys ? to : blend.keys.map((v, i) => lerp(v, to[i], 16)); }
      if (act > 0.01 && blend.keys) {
        const [, , , , , , , , lean, twist, nod, squat, hip, knee] = blend.keys, to = (r, k, v) => { r[k] += (v - r[k]) * act; };
        [1, 0].forEach((i, n) => {
          const [forward, out, bend, inward] = blend.keys.slice(n * 4), { side, shoulder, elbow } = arms[i];
          to(shoulder.rotation, 'x', forward + lean); to(shoulder.rotation, 'z', side * out); to(elbow.rotation, 'x', bend); to(elbow.rotation, 'z', -side * inward);
        });
        body.rotation.x -= lean * act; body.rotation.y += twist * act;
        headPivot.rotation.x += (lean * 0.55 - nod) * act; headPivot.rotation.y -= twist * 0.8 * act;
        for (const l of legs) { l.hip.rotation.x += (lean + squat * 0.85) * act; l.hip.rotation.y -= twist * act; l.knee.rotation.x -= squat * 1.45 * act; }
        legs[1].hip.rotation.x += hip * act; legs[1].knee.rotation.x += knee * act;
        body.position.y = Math.min(S.hip, Math.max(legDown(legs[0]), legDown(legs[1])));
      }
      if (land > 0.01) { // the knees take the weight; at a run they only give a little
        const bend = land * (1 - 0.5 * run);
        body.rotation.x -= bend * 0.24;
        headPivot.rotation.x += bend * 0.18;
        for (let i = 0; i < 2; i++) {
          legs[i].hip.rotation.x += bend * 0.85;
          legs[i].knee.rotation.x -= bend * 1.45;
          arms[i].shoulder.rotation.z += arms[i].side * bend * 0.45;
          arms[i].elbow.rotation.x += bend * 0.4;
        }
        body.position.y = Math.min(S.hip, Math.max(legDown(legs[0]), legDown(legs[1])));
      }
      if (air > 0.01) { // up with one knee and both arms, down with the legs reaching for the ground and the arms wide
        const rise = clamp(blend.vy / 8 + 0.5, 0, 1), tuck = flip > 0 ? Math.sin(Math.PI * flip) ** 0.6 : 0;
        const to = (o, k, free, rolled) => { o.rotation[k] += (free + (rolled - free) * tuck - o.rotation[k]) * air; };
        body.position.y += (S.hip + 0.04 - body.position.y) * air;
        to(body, 'x', -0.08 - 0.12 * rise - 0.12 * run, -0.25);
        to(body, 'z', 0, 0);
        to(headPivot, 'x', 0.10 * rise - 0.22 * (1 - rise), -0.55);
        for (let i = 0; i < 2; i++) {
          to(legs[i].hip, 'x', i ? 0.22 + 0.60 * rise : 0.04 - 0.34 * rise, 1.80);
          to(legs[i].knee, 'x', i ? -0.30 - 0.85 * rise : -0.20 - 0.40 * rise, -2.15);
          if (act > 0.5) continue; // the arms have something to do
          to(arms[i].shoulder, 'x', i ? 0.25 + 0.75 * rise : 0.25 + 0.95 * rise, 1.05);
          to(arms[i].shoulder, 'z', arms[i].side * (0.95 - 0.65 * rise), arms[i].side * 0.10);
          to(arms[i].elbow, 'x', 0.35 + 0.35 * rise, 1.55);
        }
        if (flip > 0) body.rotation.x -= flip * flip * (3 - 2 * flip) * Math.PI * 2;
      }
    } else if (mode === 'fly') {
      // Directional flying: W = arms first, S = backward lean, A/D = symmetric left/right bank
      const f = Math.max(0, flyFwd), k = Math.max(0, -flyFwd), rest = 1 - f - k, move = Math.min(1, Math.hypot(flyFwd, flyRight));
      const flutter = Math.sin(time * (boost ? 14 : 7)) * 0.06 * move, spread = Math.abs(flyRight) * 0.28 + k * 0.26;
      body.position.y = S.hip + 0.06 + Math.sin(time * 3.0) * 0.08 * (1 - move) + f * 0.14;
      body.rotation.set(-f * 1.42 + k * 0.68, 0, -flyRight * 0.58);
      headPivot.rotation.set(f * 1.05 - k * 0.36, 0, flyRight * 0.22);
      arms[0].shoulder.rotation.set(0.18 * rest + (boost ? 3.02 : 0.10) * f + 0.68 * k, 0, -0.24 * (1 - f * 0.5) - spread - flyRight * 0.16);
      arms[0].elbow.rotation.x = 0.25 * (1 - f) + (boost ? 0.08 : 0.25) * f;
      arms[1].shoulder.rotation.set(0.22 * rest + 3.05 * f + 0.68 * k, 0, 0.24 * (1 - f * 0.65) + spread - flyRight * 0.16);
      arms[1].elbow.rotation.x = 0.25 * (1 - f) + 0.06 * f;
      legs[0].hip.rotation.set(0.14 * rest + (-0.06 + flutter) * f + 0.46 * k, 0, -flyRight * 0.12);
      legs[0].knee.rotation.x = -0.30 * rest - 0.05 * f - 0.42 * k;
      legs[1].hip.rotation.set(-0.14 * rest + (0.10 - flutter) * f + 0.34 * k, 0, -flyRight * 0.12);
      legs[1].knee.rotation.x = -0.16 * rest - 0.42 * f - 0.32 * k;
    } else if (mode === 'bike') {
      // Hips over the saddle, hands on the bar, feet on the pedals
      body.position.set(0, ...SADDLE);
      body.rotation.x = -lean;
      headPivot.rotation.x = lean * 0.85;
      const crank = Math.max(0.36, SADDLE[0] - S.hip + 0.17);
      for (let i = 0; i < 2; i++) {
        const a = phase * Math.PI * 4 + i * Math.PI;
        footTo(legs[i], crank - 0.02 + Math.sin(a) * 0.15, 0.02 - Math.cos(a) * 0.15);
        handTo(arms[i], ...BAR);
        arms[i].shoulder.rotation.z = arms[i].side * clamp((0.25 - S.shoulder[0]) / 0.5, 0, 0.14);
      }
    } else if (mode === 'sit' && seat < 0.15) {
      // On the ground. cross: legs crossed; back: leaning on the hands with long legs; otherwise the knees up and the arms round them.
      const crossed = pose === 'cross' || pose === 'laptop' || pose === 'guitar';
      body.position.y = seat + S.thighR * 0.95;
      body.rotation.x = pose === 'back' ? 0.42 : pose === 'laptop' ? -0.16 : crossed ? -0.06 : -0.12;
      headPivot.rotation.x -= body.rotation.x * 0.6 + (pose === 'laptop' ? 0.28 : 0);
      for (let i = 0; i < 2; i++) {
        const l = legs[i], a = arms[i];
        if (crossed) { // the thighs go out to the sides, and the shins come back to the middle, one before the other
          l.hip.rotation.set(1.42 - body.rotation.x, -l.side * 1.42, l.side * 0.86, 'XZY');
          l.knee.rotation.x = i ? -2.25 : -2.08;
          a.shoulder.rotation.set(0.62, 0, a.side * 0.26); a.elbow.rotation.x = 0.42;
        } else if (pose === 'back') {
          footTo(l, 0.05 + i * 0.06, -(S.hip - 0.03));
          a.shoulder.rotation.set(-0.98, 0, a.side * 0.30); a.elbow.rotation.x = 0.06;
        } else {
          footTo(l, 0.01, -0.47 - i * 0.05);
          handTo(a, body.position.y + 0.27, -0.36);
          a.shoulder.rotation.z = -a.side * 0.22;
        }
        if (pose === 'laptop') { handTo(a, 0.25, -0.33); a.shoulder.rotation.z = -a.side * 0.08; a.elbow.rotation.x += Math.sin(time * 9 + i * 2) * 0.03; }
      }
      if (pose === 'guitar') { // one hand on the neck, the other one strums
        arms[0].shoulder.rotation.set(0.72, 0, arms[0].side * 0.62); arms[0].elbow.rotation.x = 1.30 + Math.sin(time * 1.1) * 0.10;
        arms[1].shoulder.rotation.set(0.34, 0, arms[1].side * 0.20); arms[1].elbow.rotation.x = 1.18 + Math.sin(time * 7.5) * 0.16;
      } else if (talk && pose !== 'laptop') {
        const one = Math.max(0, Math.sin(time * 1.3)) * talk;
        arms[1].shoulder.rotation.x += (pose === 'back' ? 1.6 : 0.3) * one; arms[1].elbow.rotation.x += one * 0.9;
        headPivot.rotation.x += Math.sin(time * 2.1) * 0.05;
      }
    } else if (mode === 'lie') {
      // On the back with one hand under the head and one knee up, or on the front with the head up, over a book.
      const front = pose === 'front';
      const lounge = pose === 'lounge'; // on the slanted back of a lounger
      body.position.y = front ? 0.15 : lounge ? 0.09 : 0.13;
      body.rotation.x = front ? -1.36 : lounge ? 0.78 : 1.52;
      headPivot.rotation.x += front ? 0.85 : -0.22;
      for (let i = 0; i < 2; i++) {
        const l = legs[i], a = arms[i];
        if (front) {
          l.hip.rotation.x = -0.10; l.knee.rotation.x = i ? -1.15 - Math.sin(time * 1.6) * 0.22 : -0.10;
          a.shoulder.rotation.set(1.62, 0, a.side * 0.22); a.elbow.rotation.x = 0.95;
        } else {
          l.hip.rotation.set((i ? 0.82 : 0.02) + (lounge ? 0.74 : 0), 0, l.side * 0.06); l.knee.rotation.x = i ? -1.42 : -0.05;
          if (i) { a.shoulder.rotation.set(0.36, 0, -a.side * 0.12); a.elbow.rotation.x = 1.25; } else { a.shoulder.rotation.set(2.55, 0, a.side * 0.75); a.elbow.rotation.x = 1.95; }
        }
      }
    } else if (mode === 'sit') {
      // On a seat of the given height: hips on it, thighs down to the knees, shins upright, soles on the ground, hands on the lap.
      body.position.y = seat + S.thighR * 0.86;
      body.rotation.x = 0.05;
      const thigh = Math.acos(clamp((body.position.y - S.hip + S.thigh) / S.thigh, -0.4, 0.95));
      for (let i = 0; i < 2; i++) {
        legs[i].hip.rotation.x = thigh - body.rotation.x;
        legs[i].knee.rotation.x = -thigh + (i ? 0.08 : -0.05);
        handTo(arms[i], body.position.y + S.thighR * 1.15, -S.thigh * (i ? 0.62 : 0.54));
        arms[i].shoulder.rotation.z = arms[i].side * (0.02 - (S.shoulder[0] - S.hipX) * 0.42);
      }
    } else if (mode === 'swim') {
      // y is the water surface; the neck is a little under it, whatever the build.
      // Moving: front crawl, one stroke of each arm per phase turn, legs flutter. Still: upright, treading water.
      const part = (still, swim) => still + (swim - still) * stroke, p = phase * Math.PI * 2, t = time * 2.6;
      body.position.y = part(0.03 * Math.sin(time * 1.9) - S.neck, -0.035 - 0.287 * S.neck);
      body.rotation.set(part(-0.12, -1.28), part(0, Math.sin(p) * 0.28), 0);
      headPivot.rotation.set(part(0.06, 1.12), part(Math.sin(time * 0.5) * 0.2, -Math.sin(p) * 0.2), 0);
      for (let i = 0; i < 2; i++) {
        const side = arms[i].side, turn = Math.PI - (phase + i / 2) % 1 * Math.PI * 2; // over the water to the front, then down and back
        const kick = Math.sin(p * 3 + i * Math.PI), tread = Math.sin(t + i * Math.PI);
        arms[i].shoulder.rotation.set(part(0.75 + Math.sin(t) * 0.15, turn), 0, side * part(0.85 + Math.cos(t) * 0.25, 0.12));
        arms[i].elbow.rotation.x = part(0.55, 0.15 + Math.max(0, -Math.sin(turn)) * 0.95);
        legs[i].hip.rotation.x = part(0.55 + tread * 0.35, kick * 0.24);
        legs[i].hip.rotation.z = side * part(0.18, 0);
        legs[i].knee.rotation.x = part(-0.95 + tread * 0.35, -0.14 + kick * 0.12);
        if (talk && !moving) { arms[i].shoulder.rotation.set(2.75, 0, side * 0.12); arms[i].elbow.rotation.x = 0.35; } // both hands up for a ball
      }
    } else {
      // E-scooter: grounded on deck, staggered stance, gripping upright handlebars
      root.position.set(0, 0.17, 0.03);
      body.position.y = S.hip - 0.025;
      body.rotation.x = -0.08;
      headPivot.rotation.x = 0.06;
      for (let i = 0; i < 2; i++) {
        footTo(legs[i], 0, i ? 0.17 : -0.16);
        handTo(arms[i], 0.93, -0.46);
        arms[i].shoulder.rotation.z = 0;
      }
    }

    const eyes = blend.watch = lerp(blend.watch, watch === null ? 0 : 1, 5); // somebody or something to look at
    if (watch !== null) blend.seen = clamp(watch, -1.25, 1.25);
    if (eyes > 0.01) headPivot.rotation.y += (blend.seen - headPivot.rotation.y) * eyes;

    const fastFx = (mode === 'fly' && speed > 18) || (mode === 'foot' && run > 0.45 && moving);
    streaks.visible = fastFx;
    if (fastFx) {
      streakMat.opacity = mode === 'fly' ? Math.min(0.55, speed / 95) : 0.32 * run;
      streakBars.forEach((b, i) => {
        b.position.z = 0.45 + ((time * (mode === 'fly' ? 14 : 7) + i * 0.37) % 1.2);
      });
    }
  }

  return { root, setOutfit, setBuild, animate, parts: { body, headPivot, arms, legs, meshes, hairMeshes } };
}

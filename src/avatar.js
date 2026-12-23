// avatar.js: articulated stylized student character (male/female builds, hairstyles, sprint & Superman fly animations).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './look.js';

const norm = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const g = norm(new THREE.BoxGeometry(w, h, d));
  if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
  return g.translate(x, y, z);
};
const cyl = (rt, rb, h, seg, x = 0, y = 0, z = 0, rx = 0, rz = 0) => {
  const g = norm(new THREE.CylinderGeometry(rt, rb, h, seg));
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz);
  return g.translate(x, y, z);
};
const sph = (rx, ry, rz, x = 0, y = 0, z = 0) =>
  norm(new THREE.IcosahedronGeometry(1, 1)).scale(rx, ry, rz).translate(x, y, z);

function buildPainted(specs, mat) {
  const geos = [], ranges = {};
  let offset = 0;
  for (const [group, geo, hex] of specs) {
    paint(geo, hex);
    const count = geo.attributes.position.count;
    (ranges[group] ||= []).push([offset, offset + count]);
    offset += count;
    geos.push(geo);
  }
  const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
  mesh.userData.ranges = ranges;
  return mesh;
}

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

export const SHOULDER = { male: 0.255, female: 0.225 };                       // half the shoulder width of each build
export const trimOf = top => (top === '#e5a823' ? '#0055a2' : '#e5a823');    // the second color of an outfit

export function createAvatar(mat) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // hip pivot at y = 0.80
  body.position.set(0, 0.80, 0);
  root.add(body);

  // Two subtle torso builds (male: broader shoulders; female: tapered waist + hoodie hem)
  const makeTorso = isFemale => buildPainted([
    ['pants', box(isFemale ? 0.34 : 0.36, 0.14, 0.22, 0, 0.01, 0), '#2d3748'],
    ['top',   cyl(isFemale ? 0.175 : 0.215, isFemale ? 0.185 : 0.185, 0.44, 8, 0, 0.28, 0).scale(1.12, 1, 0.66), '#0055a2'],
    ['top',   box(isFemale ? 0.35 : 0.41, 0.12, 0.22, 0, 0.44, 0), '#0055a2'],
    ['top',   cyl(0.085, 0.105, 0.06, 8, 0, 0.51, 0), '#0055a2'],
    ['trim',  box(isFemale ? 0.20 : 0.24, 0.055, 0.018, 0, 0.35, -0.122), '#e5a823'],
    ['skin',  cyl(0.062, 0.068, 0.11, 8, 0, 0.55, 0), '#e7c6a5'],
    // Backpack + front pouch + shoulder straps
    ['backpack', box(0.28, 0.34, 0.14, 0, 0.29, 0.18), '#e5a823'],
    ['backpack', box(0.22, 0.14, 0.05, 0, 0.21, 0.26), '#e5a823'],
    ['strap',    box(0.032, 0.36, 0.025, -0.115, 0.32, -0.114), '#1e2733'],
    ['strap',    box(0.032, 0.36, 0.025,  0.115, 0.32, -0.114), '#1e2733'],
    ['strap',    box(0.032, 0.035, 0.25, -0.115, 0.49, 0.02), '#1e2733'],
    ['strap',    box(0.032, 0.035, 0.25,  0.115, 0.49, 0.02), '#1e2733'],
  ], mat);
  const torsos = { male: makeTorso(false), female: makeTorso(true) };
  torsos.female.visible = false;
  body.add(torsos.male, torsos.female);

  // Head pivot at top of neck (world y = 1.38 when standing)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.58, 0);
  body.add(headPivot);

  const head = buildPainted([
    ['skin', sph(0.155, 0.17, 0.155, 0, 0.145, 0), '#e7c6a5'],
    ['skin', sph(0.035, 0.045, 0.025, -0.155, 0.145, 0.01), '#e7c6a5'],
    ['skin', sph(0.035, 0.045, 0.025,  0.155, 0.145, 0.01), '#e7c6a5'],
    ['skin', sph(0.022, 0.022, 0.028, 0, 0.13, -0.152), '#e7c6a5'],
    ['eye',  box(0.034, 0.042, 0.016, -0.055, 0.16, -0.148), '#1c1816'],
    ['eye',  box(0.034, 0.042, 0.016,  0.055, 0.16, -0.148), '#1c1816'],
    ['eye',  box(0.046, 0.014, 0.014, -0.055, 0.195, -0.146), '#2a2420'],
    ['eye',  box(0.046, 0.014, 0.014,  0.055, 0.195, -0.146), '#2a2420'],
    ['mouth', box(0.068, 0.014, 0.012, 0, 0.088, -0.144), '#7a4b40'],
  ], mat);
  headPivot.add(head);

  // Four selectable hairstyles
  const hairMeshes = {
    short: buildPainted([
      ['hair', sph(0.166, 0.105, 0.168, 0, 0.235, 0.01), '#2a2420'],
      ['hair', box(0.28, 0.075, 0.10, 0, 0.24, -0.105, 0.15), '#2a2420'],
      ['hair', box(0.30, 0.14, 0.12, 0, 0.175, 0.095), '#2a2420'],
    ], mat),
    fade: buildPainted([
      ['hair', box(0.24, 0.105, 0.25, 0, 0.295, -0.005), '#2a2420'],
      ['hair', box(0.27, 0.05, 0.27, 0, 0.245, 0.01), '#2a2420'],
      ['hair', box(0.27, 0.08, 0.08, 0, 0.19, 0.115), '#2a2420'],
    ], mat),
    ponytail: buildPainted([
      ['hair', sph(0.170, 0.115, 0.172, 0, 0.235, 0.01), '#5d3924'],
      ['hair', box(0.29, 0.08, 0.09, 0, 0.245, -0.105, 0.18), '#5d3924'],
      ['hair', box(0.31, 0.17, 0.14, 0, 0.175, 0.085), '#5d3924'],
      ['trim', cyl(0.042, 0.042, 0.035, 8, 0, 0.22, 0.18, 0.6), '#e5a823'],
      ['hair', cyl(0.045, 0.082, 0.24, 7, 0, 0.11, 0.24, -0.35), '#5d3924'],
    ], mat),
    long: buildPainted([
      ['hair', sph(0.172, 0.115, 0.174, 0, 0.235, 0.01), '#5d3924'],
      ['hair', box(0.30, 0.08, 0.09, 0, 0.245, -0.105, 0.16), '#5d3924'],
      ['hair', box(0.32, 0.36, 0.12, 0, 0.06, 0.11), '#5d3924'],
      ['hair', box(0.07, 0.30, 0.12, -0.155, 0.09, 0.02), '#5d3924'],
      ['hair', box(0.07, 0.30, 0.12,  0.155, 0.09, 0.02), '#5d3924'],
    ], mat),
  };
  for (const [k, m] of Object.entries(hairMeshes)) { m.visible = k === 'short'; headPivot.add(m); }

  // Articulated arms: shoulder pivot -> upper sleeve + elbow pivot -> forearm + hand
  const arms = [-1, 1].map(side => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * SHOULDER.male, 0.44, 0);
    body.add(shoulder);
    const upper = buildPainted([
      ['top', sph(0.068, 0.068, 0.068, 0, 0, 0), '#0055a2'],
      ['top', cyl(0.062, 0.056, 0.25, 7, 0, -0.125, 0), '#0055a2'],
    ], mat);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    const lower = buildPainted([
      ['skin', sph(0.052, 0.052, 0.052, 0, 0, 0), '#e7c6a5'],
      ['skin', cyl(0.050, 0.044, 0.23, 7, 0, -0.115, 0), '#e7c6a5'],
      ['skin', sph(0.052, 0.056, 0.052, 0, -0.25, 0), '#e7c6a5'],
    ], mat);
    elbow.add(lower);
    shoulder.add(upper, elbow);
    return { shoulder, elbow, upper, lower, side };
  });

  // Articulated legs: hip pivot -> thigh + knee pivot -> shin + sneaker (bottom rests at y = 0)
  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.02, 0);
    body.add(hip);
    const thigh = buildPainted([
      ['pants', sph(0.082, 0.082, 0.082, 0, 0, 0), '#2d3748'],
      ['pants', cyl(0.078, 0.068, 0.37, 8, 0, -0.185, 0), '#2d3748'],
    ], mat);
    const knee = new THREE.Group();
    knee.position.set(0, -0.37, 0);
    const shin = buildPainted([
      ['pants', sph(0.066, 0.066, 0.066, 0, 0, 0), '#2d3748'],
      ['pants', cyl(0.065, 0.056, 0.32, 8, 0, -0.16, 0), '#2d3748'],
      ['shoe',  box(0.115, 0.085, 0.22, 0, -0.36, -0.045), '#0055a2'],
      ['sole',  box(0.122, 0.032, 0.235, 0, -0.394, -0.045), '#f5f2eb'],
    ], mat);
    knee.add(shin);
    hip.add(thigh, knee);
    return { hip, knee, thigh, shin, side };
  });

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

  const own = { flyFwd: 0, flyRight: 0, run: 0, swim: 0 }; // what a pose keeps from frame to frame; crowd.js brings one for each person

  function setOutfit({ body: build = 'male', hairStyle = 'short', skin, hair, top, pants = '#2d3748', backpack }) {
    const isFemale = build === 'female';
    torsos.male.visible = !isFemale;
    torsos.female.visible = isFemale;
    for (const a of arms) a.shoulder.position.x = a.side * SHOULDER[isFemale ? 'female' : 'male'];
    for (const [k, m] of Object.entries(hairMeshes)) m.visible = k === (hairMeshes[hairStyle] ? hairStyle : 'short');
    const trim = trimOf(top);
    for (const t of Object.values(torsos)) recolor(t, { top, pants, skin, backpack, trim });
    recolor(head, { skin });
    for (const m of Object.values(hairMeshes)) recolor(m, { hair, trim });
    for (const a of arms) { recolor(a.upper, { top }); recolor(a.lower, { skin }); }
    for (const l of legs) { recolor(l.thigh, { pants }); recolor(l.shin, { pants, shoe: top }); }
  }

  function animate({ mode, speed, boost, ground, phase, dt, time, walkSpeed, yawDelta, vFwd = 0, vRight = 0, seat = 0.46, talk = 0 }, blend = own) {
    const lerp = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
    const moving = speed > 0.35;
    const targetRun = mode === 'foot' && ground && boost && speed > walkSpeed * 1.15 ? 1 : 0;
    const flyFwd = blend.flyFwd = lerp(blend.flyFwd, mode === 'fly' ? THREE.MathUtils.clamp(vFwd / 12, -1, 1) : 0, 8);
    const flyRight = blend.flyRight = lerp(blend.flyRight, mode === 'fly' ? THREE.MathUtils.clamp(vRight / 12, -1, 1) : 0, 8);
    const runBlend = blend.run = lerp(blend.run, targetRun, 10);
    const stroke = blend.swim = lerp(blend.swim, mode === 'swim' && moving ? 1 : 0, 6);

    // Reset base transforms
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    body.position.set(0, 0.80, 0);
    body.rotation.set(0, 0, 0);
    for (let i = 0; i < 2; i++) legs[i].hip.rotation.z = 0;

    if (mode === 'foot') {
      const rate = Math.min(1, speed / Math.max(walkSpeed, 1));
      const p = phase * Math.PI * 2;
      const swing = Math.sin(p) * rate;
      const amp = 0.58 + runBlend * 0.42;
      const bob = ground ? (Math.abs(Math.sin(p)) * (0.045 + runBlend * 0.055) * rate + (1 - rate) * Math.sin(time * 2.2) * 0.012) : 0.05;
      body.position.y = 0.80 + bob;
      body.rotation.x = ground ? -(0.05 * rate + runBlend * 0.25) : -0.10;
      body.rotation.y = Math.sin(p) * (0.06 + runBlend * 0.08) * rate;
      headPivot.rotation.x = -body.rotation.x * 0.7;

      for (let i = 0; i < 2; i++) {
        const s = i ? swing : -swing;
        const lift = Math.max(0, Math.cos(p + (i ? 0 : Math.PI))) * rate;
        if (!ground) {
          legs[i].hip.rotation.x = i ? 0.48 : -0.22;
          legs[i].knee.rotation.x = i ? -0.78 : -0.35;
          arms[i].shoulder.rotation.set(i ? -0.35 : 0.55, 0, arms[i].side * 0.35);
          arms[i].elbow.rotation.x = 0.65;
        } else {
          legs[i].hip.rotation.x = s * amp;
          legs[i].knee.rotation.x = -(0.12 * rate + lift * (0.55 + runBlend * 0.55));
          arms[i].shoulder.rotation.set(-s * (amp * 0.95), 0, arms[i].side * (0.06 + runBlend * 0.08));
          arms[i].elbow.rotation.x = 0.22 + Math.max(0, -s) * 0.45 + runBlend * 0.85;
        }
      }
      if (talk) { // standing in a conversation: talk is how lively, 0 to 1
        const one = Math.max(0, Math.sin(time * 1.3)) * talk, two = Math.max(0, Math.sin(time * 0.9 + 2)) * talk;
        arms[1].shoulder.rotation.x += one * (0.55 + Math.sin(time * 5) * 0.12);
        arms[1].elbow.rotation.x += one * 1.15;
        arms[0].shoulder.rotation.x += two * 0.40;
        arms[0].elbow.rotation.x += two * 0.95;
        headPivot.rotation.set(Math.sin(time * 2.1) * 0.06, Math.sin(time * 0.7) * 0.22, 0);
      }
    } else if (mode === 'fly') {
      // Directional flying: W = Superman forward, S = backward lean, A/D = symmetric left/right bank
      const fwdAmt = Math.max(0, flyFwd);
      const backAmt = Math.max(0, -flyFwd);
      const sideAmt = Math.abs(flyRight);
      const moveAmt = Math.min(1, Math.hypot(flyFwd, flyRight));
      const hoverBob = Math.sin(time * 3.0) * 0.08 * (1 - moveAmt);
      body.position.y = 0.86 + hoverBob + fwdAmt * 0.14;
      body.rotation.x = -fwdAmt * 1.42 + backAmt * 0.68;
      body.rotation.z = -flyRight * 0.58;
      headPivot.rotation.x = fwdAmt * 1.12 - backAmt * 0.36;
      headPivot.rotation.z = flyRight * 0.22;
      const flutter = Math.sin(time * (boost ? 14 : 7)) * 0.06 * moveAmt;

      // Arms: Superman reach on W, air-brake spread on S, symmetric bank balance on A/D
      const leftReach = boost ? 3.02 : 0.28;
      const lArmX = 0.18 * (1 - fwdAmt - backAmt) + leftReach * fwdAmt + 0.68 * backAmt;
      const rArmX = 0.22 * (1 - fwdAmt - backAmt) + 3.05 * fwdAmt + 0.68 * backAmt;
      const bankSpread = sideAmt * 0.28 + backAmt * 0.26;
      arms[0].shoulder.rotation.set(lArmX, 0, -0.20 * (1 - fwdAmt * 0.5) - bankSpread - flyRight * 0.16);
      arms[0].elbow.rotation.x = 0.25 * (1 - fwdAmt) + (boost ? 0.08 : 0.45) * fwdAmt + 0.25 * backAmt;
      arms[1].shoulder.rotation.set(rArmX, 0, 0.20 * (1 - fwdAmt * 0.65) + bankSpread - flyRight * 0.16);
      arms[1].elbow.rotation.x = 0.25 * (1 - fwdAmt) + 0.06 * fwdAmt + 0.25 * backAmt;

      // Legs: trail back on W, angle forward on S, tuck gently with A/D lean
      legs[0].hip.rotation.x = 0.14 * (1 - fwdAmt - backAmt) + (-0.06 + flutter) * fwdAmt + 0.46 * backAmt;
      legs[0].knee.rotation.x = -0.30 * (1 - fwdAmt - backAmt) - 0.05 * fwdAmt - 0.42 * backAmt;
      legs[1].hip.rotation.x = -0.14 * (1 - fwdAmt - backAmt) + (-0.10 - flutter) * fwdAmt + 0.34 * backAmt;
      legs[1].knee.rotation.x = -0.16 * (1 - fwdAmt - backAmt) - 0.08 * fwdAmt - 0.32 * backAmt;
      legs[0].hip.rotation.z = -flyRight * 0.12;
      legs[1].hip.rotation.z = -flyRight * 0.12;
    } else if (mode === 'bike') {
      root.position.set(0, 0.26, 0.26);
      body.position.y = 0.72;
      body.rotation.x = -0.34;
      headPivot.rotation.x = 0.30;
      const ped = phase * Math.PI * 4;
      for (let i = 0; i < 2; i++) {
        const a = ped + (i ? Math.PI : 0);
        legs[i].hip.rotation.x = 0.84 + Math.sin(a) * 0.36;
        legs[i].knee.rotation.x = -1.10 - Math.cos(a) * 0.30;
        arms[i].shoulder.rotation.set(1.16, 0, arms[i].side * -0.06);
        arms[i].elbow.rotation.x = 0.28;
      }
    } else if (mode === 'sit') {
      // On a seat of the given height: hips on it, thighs down to the knees, shins upright, soles on the ground, hands on the lap.
      const drop = THREE.MathUtils.clamp(seat + 0.07 - 0.41, -0.10, 0.26), thigh = Math.acos(drop / 0.37);
      body.position.y = seat + 0.09 + Math.sin(time * 1.7) * 0.004;
      headPivot.rotation.set(0.04 + Math.sin(time * 0.31) * 0.05, Math.sin(time * 0.23) * 0.35, 0);
      for (let i = 0; i < 2; i++) {
        legs[i].hip.rotation.x = thigh;
        legs[i].knee.rotation.x = -thigh + (i ? 0.10 : -0.06);
        arms[i].shoulder.rotation.set(0.02, 0, arms[i].side * -0.09);
        arms[i].elbow.rotation.x = 0.88;
      }
    } else if (mode === 'swim') {
      // y is the water surface. Moving: front crawl, one stroke of each arm per phase turn, legs flutter. Still: upright, treading water.
      const mix = (still, swim) => still + (swim - still) * stroke, p = phase * Math.PI * 2, t = time * 2.6;
      body.position.y = mix(-0.58 + Math.sin(time * 1.9) * 0.03, -0.20);
      body.rotation.set(mix(-0.12, -1.28), mix(0, Math.sin(p) * 0.28), 0);
      headPivot.rotation.set(mix(0.06, 1.12), mix(Math.sin(time * 0.5) * 0.2, -Math.sin(p) * 0.2), 0);
      for (let i = 0; i < 2; i++) {
        const side = arms[i].side, turn = Math.PI - (phase + i / 2) % 1 * Math.PI * 2; // over the water to the front, then down and back
        const kick = Math.sin(p * 3 + i * Math.PI), tread = Math.sin(t + i * Math.PI);
        arms[i].shoulder.rotation.set(mix(0.75 + Math.sin(t) * 0.15, turn), 0, side * mix(0.85 + Math.cos(t) * 0.25, 0.12));
        arms[i].elbow.rotation.x = mix(0.55, 0.15 + Math.max(0, -Math.sin(turn)) * 0.95);
        legs[i].hip.rotation.x = mix(0.55 + tread * 0.35, kick * 0.24);
        legs[i].hip.rotation.z = side * mix(0.18, 0);
        legs[i].knee.rotation.x = mix(-0.95 + tread * 0.35, -0.14 + kick * 0.12);
      }
    } else {
      // E-scooter: grounded on deck, staggered stance, gripping upright handlebars
      root.position.set(0, 0.17, 0.03);
      body.position.y = 0.78;
      body.rotation.x = -0.10;
      headPivot.rotation.x = 0.08;
      legs[0].hip.rotation.x = 0.20;  legs[0].knee.rotation.x = -0.20;
      legs[1].hip.rotation.x = -0.14; legs[1].knee.rotation.x = -0.10;
      for (let i = 0; i < 2; i++) {
        arms[i].shoulder.rotation.set(0.95, 0, arms[i].side * -0.08);
        arms[i].elbow.rotation.x = 0.36;
      }
    }

    const fastFx = (mode === 'fly' && speed > 18) || (mode === 'foot' && runBlend > 0.45 && moving);
    streaks.visible = fastFx;
    if (fastFx) {
      streakMat.opacity = mode === 'fly' ? Math.min(0.55, speed / 95) : 0.32 * runBlend;
      streakBars.forEach((b, i) => {
        b.position.z = 0.45 + ((time * (mode === 'fly' ? 14 : 7) + i * 0.37) % 1.2);
      });
    }
  }

  return { root, setOutfit, animate, parts: { body, headPivot, torsos, head, hairMeshes, arms, legs } };
}

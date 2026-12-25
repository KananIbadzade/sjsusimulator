// crowd.js: draws many people with few draw calls. It knows nothing about who they are: students.js uses it.
//
// One hidden avatar (avatar.js) is the model. For each person it takes the pose that the player would have, and every body
// part goes into one InstancedMesh for that part, so 60 people cost at most 22 draw calls, and all poses match the player's
// by construction. The 13 tones of an outfit travel packed, five vec3 per instance; a vertex knows which one it wears.
//
//   const crowd = createCrowd({ max: 60 });  scene.add(crowd.group);
//   crowd.set(i, person);                    // whenever something about person i changes; the values are copied
//   crowd.hide(i);
//   crowd.update(dt, camera.position, look); // once per frame; look: where the camera looks, to leave out people far outside the view
//
// person: { x, y, z, yaw, mode, speed, boost, ground, vFwd, vRight, outfit, seat, talk }
//   y       the ground under the feet, also while sitting; the water surface for 'swim'
//   yaw     0 looks north, like player.state.yaw
//   mode    'foot', 'bike', 'scooter', 'fly', 'sit', 'lie' or 'swim'
//   pose    how somebody sits on the ground (a seat under 0.15) or lies: 'cross', 'back', 'laptop', 'guitar', 'front', 'sleep' (avatar.js)
//   speed   metres per second; steps, pedals and wheels follow the real way between two updates
//   vFwd, vRight  speed along and across the view, for 'fly'
//   outfit  { body, hairStyle, skin, hair, top, pants, backpack } as in the character editor; to change it, pass a new object
//   seat    height of the seat over y, for 'sit' (0.46 if left out)
//   talk    0 to 1, gestures while standing
//   watch   where to look, as an angle from yaw (left is positive), or null: the eyes wander
//   gesture, progress  while standing or walking: a name from avatar.js, like 'throw', and 0 to 1 through it
//   bare    without the cap of the gown
//   flip    0 to 1, through a forward flip in the air (0 if left out)
import * as THREE from 'three';
import { solidMaterial } from './look.js';
import { createAvatar, freshBlend, AVATAR_PRESETS, TONES, tonesOf } from './avatar.js';
import { createBicycleRig, createScooterRig } from './vehicles.js';
import { MODES, STRIDE, stepLength } from './player.js';

const FAR = 200;          // unless `far` says otherwise, nobody is drawn further away (m)
const PARTS = 16;         // the most parts of one person: 12 of the body, a cap, and a frame with two wheels
const PEDAL = 4.2;        // metres per turn of the pedals
const SLOT = Object.fromEntries(TONES.map((k, i) => [k, i + 1])); // 0 keeps the painted color
const WEAR = ['aWearA', 'aWearB', 'aWearC', 'aWearD', 'aWearE'];

// The shared two-tone material, with the outfit colors of the instance in place of the painted ones.
function outfitMaterial() {
  const m = solidMaterial();
  m.vertexShader = `attribute float aSlot; attribute vec3 ${WEAR.join(', ')};
    vec3 wear(float hex) {
      vec3 c = vec3(floor(hex / 65536.0), floor(mod(hex, 65536.0) / 256.0), mod(hex, 256.0)) / 255.0;
      return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
    }
    ` + m.vertexShader.replace('vCol = color;', `vCol = color;
        if (aSlot > 0.5) {
          vec3 w = aSlot < 3.5 ? aWearA : aSlot < 6.5 ? aWearB : aSlot < 9.5 ? aWearC : aSlot < 12.5 ? aWearD : aWearE;
          float k = mod(aSlot - 1.0, 3.0);
          vCol = wear(k < 0.5 ? w.x : k < 1.5 ? w.y : w.z);
        }`);
  return m;
}

// wear: what everybody wears: '' hoodies, 'sport', 'swim' or 'gown' (avatar_design.js)
export function createCrowd({ max = 60, wear: clothes = '', far = FAR } = {}) {
  const group = new THREE.Group(), material = outfitMaterial();
  group.name = 'crowd';

  // The model: the same groups as the player's rig.
  const avatar = createAvatar(material, clothes), bike = createBicycleRig(material), scooter = createScooterRig(material);
  const { body, headPivot, hairMeshes, arms, legs, meshes } = avatar.parts;
  const tilt = new THREE.Group(), rig = new THREE.Group();
  tilt.add(avatar.root);
  rig.add(tilt);

  const all = [];
  function part(name, source, each = 1) {
    const geometry = source.geometry.clone(), n = geometry.attributes.position.count, slots = new Float32Array(n);
    for (const [name, ranges] of Object.entries(source.userData.ranges || {})) for (const [a, b] of ranges) slots.fill(SLOT[name] || 0, a, b);
    geometry.setAttribute('aSlot', new THREE.BufferAttribute(slots, 1));
    const wear = WEAR.map(k => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * each * 3), 3).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(k, a);
      return a;
    });
    const mesh = new THREE.InstancedMesh(geometry, material, max * each);
    mesh.name = name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; // the people are spread over the campus
    mesh.count = 0;
    group.add(mesh);
    all.push({ mesh, wear });
    return all.at(-1);
  }
  const draw = {
    hair: Object.fromEntries(Object.entries(hairMeshes).map(([k, m]) => [k, part(`hair ${k}`, m)])),
    bike: part('bike', bike.group.children[0]), bikeWheel: part('bike wheel', bike.wheels[0], 2),
    scooter: part('scooter', scooter.group.children[0]), scooterWheel: part('scooter wheel', scooter.wheels[0], 2),
  };
  for (const build of Object.keys(meshes)) draw[build] = Object.fromEntries(Object.entries(meshes[build]).map(([k, m]) => [k, Array.isArray(m) ? part(`${build} ${k}`, m[0], 2) : part(`${build} ${k}`, m)]));
  // Only the joints stay in the model: a body part lies at its joint, so its own mesh would double the matrix work. The torso
  // breathes and the eyes blink: these two have a place of their own at the joint.
  const joints = [body, headPivot, ...arms.flatMap(a => [a.shoulder, a.elbow]), ...legs.flatMap(l => [l.hip, l.knee])];
  for (const o of [avatar.root, ...joints]) for (const c of [...o.children]) if (!joints.includes(c)) o.remove(c);
  const at = (mesh, joint) => { mesh.updateMatrix(); mesh.matrixWorld.multiplyMatrices(joint.matrixWorld, mesh.matrix); return mesh; };
  let taker = null, frame = 0; // whose pose is being taken
  const put = (part, source, colors) => {
    source.matrixWorld.toArray(taker.matrices, taker.parts.length * 16);
    taker.parts.push(part);
    show(part, taker.matrices, (taker.parts.length - 1) * 16, colors);
  };
  const show = (part, matrices, from, colors) => {
    const { mesh, wear } = part;
    const i = mesh.count++;
    const to = mesh.instanceMatrix.array; for (let k = 0; k < 16; k++) to[i * 16 + k] = matrices[from + k];
    for (let k = 0; k < 13; k++) {
      const a = wear[k / 3 | 0].array, j = i * 3 + k % 3;
      if (a[j] !== colors[k]) { a[j] = colors[k]; part.repaint = true; } // colors rarely change: no upload in most frames
    }
  };

  const people = Array.from({ length: max }, (_, i) => ({
    shown: false, fresh: true, outfit: null, colors: new Float32Array(13), build: 'male', hair: 'short',
    blend: freshBlend(), phase: 0, roll: 0, lean: 0, time: i * 7.3,
    x: 0, y: 0, z: 0, yaw: 0, px: 0, py: 0, pz: 0, pyaw: 0, vy: 0, turn: 0, flip: 0, mode: 'foot', speed: 0, boost: false, ground: true, vFwd: 0, vRight: 0, seat: 0.46, talk: 0, pose: '', watch: null, gesture: '', progress: 0, bare: false,
    parts: [], matrices: new Float32Array(16 * PARTS), kept: false, // the last pose, for frames that show it again
  }));

  function dress(p, outfit) {
    const tones = tonesOf(outfit);
    p.outfit = outfit;
    p.build = outfit.body === 'female' ? 'female' : 'male';
    p.hair = draw.hair[outfit.hairStyle] ? outfit.hairStyle : 'short';
    TONES.forEach((k, i) => { p.colors[i] = parseInt(tones[k].slice(1), 16); });
  }
  function set(i, person) {
    const p = people[i];
    const { x, y, z, yaw = 0, mode = 'foot', speed = 0, boost = false, ground = true, vFwd = 0, vRight = 0, seat = 0.46, talk = 0, flip = 0, pose = '', watch = null, gesture = '', progress = 0, bare = false } = person;
    p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.mode = MODES[mode] ? mode : 'foot'; p.speed = speed; p.boost = boost; p.ground = ground;
    p.vFwd = vFwd; p.vRight = vRight; p.seat = seat; p.talk = talk; p.flip = flip; p.watch = watch; p.gesture = gesture; p.progress = progress; p.bare = bare;
    if (pose !== p.pose || p.mode !== p.was || person.outfit !== p.outfit || !p.shown) p.kept = false;
    p.pose = pose; p.was = p.mode;
    if (person.outfit !== p.outfit || !p.outfit) dress(p, person.outfit || AVATAR_PRESETS.male);
    if (!p.shown) { p.shown = true; p.fresh = true; }
  }
  const hide = i => { people[i].shown = false; };

  // Steps, pedals, wheels and the lean in a curve come from the way since the last frame, as in player.js.
  function advance(p, dt) {
    let moved = Math.hypot(p.x - p.px, p.z - p.pz), turn = p.yaw - p.pyaw;
    if (p.fresh || moved > 6) moved = turn = 0; // just arrived, or travelled by map
    const { fresh } = p;
    p.fresh = false;
    p.px = p.x; p.pz = p.z; p.pyaw = p.yaw;
    p.time += dt;
    const stride = p.mode === 'foot' ? stepLength(p.speed) : (p.mode === 'bike' ? PEDAL : STRIDE) * (p.boost && p.mode !== 'swim' ? 1.5 : 1);
    p.phase = (p.phase + moved / (stride * 2)) % 1;
    p.vy = dt > 0 && !fresh ? (p.y - p.py) / dt : 0; p.py = p.y;
    p.roll = (p.roll + moved) % 1000;
    const cfg = MODES[p.mode], rate = dt > 0 ? Math.atan2(Math.sin(turn), Math.cos(turn)) / dt : 0;
    const lean = cfg.lean ? THREE.MathUtils.clamp(-rate / cfg.turn * 1.4, -cfg.lean, cfg.lean) * Math.min(1, p.speed / 6) : 0;
    p.lean += (lean - p.lean) * Math.min(1, dt * 8);
    p.turn = cfg.turn ? rate / cfg.turn : 0;
  }

  function update(dt, cameraPosition, look = null) {
    for (const { mesh } of all) mesh.count = 0;
    frame++;
    for (const [i, p] of people.entries()) {
      if (!p.shown) continue;
      const rests = p.speed === 0 && p.x === p.px && p.z === p.pz && p.y === p.py && p.yaw === p.pyaw;
      advance(p, dt);
      const far2 = (p.x - cameraPosition.x) ** 2 + (p.z - cameraPosition.z) ** 2;
      if (far2 > far * far) { p.kept = false; continue; }
      // More than 60 degrees beside the middle of the view, and too far away for a shadow that reaches into it.
      if (look && far2 > 25 * 25) {
        const dx = p.x - cameraPosition.x, dy = p.y - cameraPosition.y, dz = p.z - cameraPosition.z;
        if (dx * look.x + dy * look.y + dz * look.z < 0.45 * Math.hypot(dx, dy, dz)) { p.kept = false; continue; }
      }
      // Whoever rests only breathes and looks around: from far away an older pose does, and it costs almost nothing.
      if (rests && p.kept && !p.gesture && (frame + i) % (far2 < 20 * 20 ? 1 : far2 < 60 * 60 ? 4 : 12)) {
        p.parts.forEach((part, k) => show(part, p.matrices, k * 16, p.colors));
        continue;
      }
      taker = p; p.parts.length = 0; p.kept = true;
      avatar.setBuild(p.build);
      avatar.animate({
        mode: p.mode, speed: p.speed, boost: p.boost, ground: p.ground, phase: p.phase, dt, time: p.time, vFwd: p.vFwd, vRight: p.vRight,
        walkSpeed: p.mode === 'foot' && !p.boost ? THREE.MathUtils.clamp(p.speed, 2, MODES.foot.walk) : MODES[p.mode].walk, seat: p.seat, talk: p.talk, turn: p.turn, vy: p.vy, flip: p.flip, pose: p.pose, watch: p.watch, gesture: p.gesture, progress: p.progress,
      }, p.blend);
      rig.position.set(p.x, p.y, p.z);
      rig.rotation.y = p.yaw;
      tilt.rotation.z = p.lean;
      const ride = p.mode === 'bike' ? bike : p.mode === 'scooter' ? scooter : null;
      if (ride) for (const w of ride.wheels) w.rotation.x = -p.roll / ride.wheelR;
      rig.updateMatrixWorld(true);
      if (ride) for (const o of ride.group.children) { o.updateMatrix(); o.matrixWorld.multiplyMatrices(tilt.matrixWorld, o.matrix); }

      const c = p.colors, wears = draw[p.build], own = meshes[p.build];
      put(wears.torso, at(own.torso, body), c);
      put(wears.head, headPivot, c);
      put(wears.eyes, at(own.eyes, headPivot), c);
      put(draw.hair[p.hair], headPivot, c);
      if (own.cap && !p.bare) put(wears.cap, headPivot, c);
      for (const a of arms) { put(wears.upper, a.shoulder, c); put(wears.lower, a.elbow, c); }
      for (const l of legs) { put(wears.thigh, l.hip, c); put(wears.shin, l.knee, c); }
      if (ride) {
        put(ride === bike ? draw.bike : draw.scooter, ride.group.children[0], c);
        for (const w of ride.wheels) put(ride === bike ? draw.bikeWheel : draw.scooterWheel, w, c);
      }
    }
    for (const part of all) {
      const { mesh, wear } = part, a = mesh.instanceMatrix;
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      a.clearUpdateRanges(); a.addUpdateRange(0, mesh.count * 16); a.needsUpdate = true;
      if (part.repaint) { for (const w of wear) w.needsUpdate = true; part.repaint = false; }
    }
  }

  return { group, set, hide, update };
}

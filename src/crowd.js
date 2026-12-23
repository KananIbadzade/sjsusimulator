// crowd.js: draws many people with few draw calls. It knows nothing about who they are: students.js uses it.
//
// One hidden avatar (avatar.js) is the model. For each person it takes the pose that the player would have, and every body
// part goes into one InstancedMesh for that part, so 60 people cost the same 15 draw calls as one, and all poses match the
// player's by construction. The six outfit colors travel packed, two vec3 per instance; a vertex knows which one it wears.
//
//   const crowd = createCrowd({ max: 60 });  scene.add(crowd.group);
//   crowd.set(i, person);                    // whenever something about person i changes; the values are copied
//   crowd.hide(i);
//   crowd.update(dt, camera.position);       // once per frame
//
// person: { x, y, z, yaw, mode, speed, boost, ground, vFwd, vRight, outfit, seat, talk }
//   y       the ground under the feet, also while sitting; the water surface for 'swim'
//   yaw     0 looks north, like player.state.yaw
//   mode    'foot', 'bike', 'scooter', 'fly', 'sit' or 'swim'
//   speed   metres per second; steps, pedals and wheels follow the real way between two updates
//   vFwd, vRight  speed along and across the view, for 'fly'
//   outfit  { body, hairStyle, skin, hair, top, pants, backpack } as in the character editor; to change it, pass a new object
//   seat    height of the seat over y, for 'sit' (0.46 if left out)
//   talk    0 to 1, gestures while standing
import * as THREE from 'three';
import { solidMaterial } from './look.js';
import { createAvatar, AVATAR_PRESETS, SHOULDER, trimOf } from './avatar.js';
import { createBicycleRig, createScooterRig } from './vehicles.js';
import { MODES, STRIDE } from './player.js';

const FAR = 200;          // nobody is drawn further away (m)
const PEDAL = 4.2;        // metres per turn of the pedals
const WEARS = ['skin', 'hair', 'top', 'pants', 'backpack', 'trim']; // slots 1 to 6; 0 keeps the painted color
const SLOT = Object.fromEntries([...WEARS.map((k, i) => [k, i + 1]), ['shoe', 3]]);

// The shared two-tone material, with the outfit colors of the instance in place of the painted ones.
function outfitMaterial() {
  const m = solidMaterial();
  m.vertexShader = `attribute float aSlot; attribute vec3 aWearA, aWearB;
    vec3 wear(float hex) {
      vec3 c = vec3(floor(hex / 65536.0), floor(mod(hex, 65536.0) / 256.0), mod(hex, 256.0)) / 255.0;
      return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
    }
    ` + m.vertexShader.replace('vCol = color;', `vCol = color;
        if (aSlot > 3.5) vCol = wear(aSlot < 4.5 ? aWearB.x : aSlot < 5.5 ? aWearB.y : aWearB.z);
        else if (aSlot > 0.5) vCol = wear(aSlot < 1.5 ? aWearA.x : aSlot < 2.5 ? aWearA.y : aWearA.z);`);
  return m;
}

export function createCrowd({ max = 60 } = {}) {
  const group = new THREE.Group(), material = outfitMaterial();
  group.name = 'crowd';

  // The model: the same groups as the player's rig.
  const avatar = createAvatar(material), bike = createBicycleRig(material), scooter = createScooterRig(material);
  const { body, headPivot, torsos, head, hairMeshes, arms, legs } = avatar.parts;
  const tilt = new THREE.Group(), rig = new THREE.Group();
  tilt.add(avatar.root);
  rig.add(tilt);

  const all = [];
  function part(source, each = 1) {
    const geometry = source.geometry.clone(), n = geometry.attributes.position.count, slots = new Float32Array(n);
    for (const [name, ranges] of Object.entries(source.userData.ranges || {})) for (const [a, b] of ranges) slots.fill(SLOT[name] || 0, a, b);
    geometry.setAttribute('aSlot', new THREE.BufferAttribute(slots, 1));
    const wear = ['aWearA', 'aWearB'].map(name => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * each * 3), 3).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return a;
    });
    const mesh = new THREE.InstancedMesh(geometry, material, max * each);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; // the people are spread over the campus
    mesh.count = 0;
    group.add(mesh);
    all.push({ mesh, wear });
    return all.at(-1);
  }
  const draw = {
    torsos: { male: part(torsos.male), female: part(torsos.female) }, head: part(head),
    hair: Object.fromEntries(Object.entries(hairMeshes).map(([k, m]) => [k, part(m)])),
    upper: part(arms[0].upper, 2), lower: part(arms[0].lower, 2), thigh: part(legs[0].thigh, 2), shin: part(legs[0].shin, 2),
    bike: part(bike.group.children[0]), bikeWheel: part(bike.wheels[0], 2),
    scooter: part(scooter.group.children[0]), scooterWheel: part(scooter.wheels[0], 2),
  };
  // Only the joints stay in the model: a body part lies at its joint, so its own mesh would double the matrix work.
  const joints = [body, headPivot, ...arms.flatMap(a => [a.shoulder, a.elbow]), ...legs.flatMap(l => [l.hip, l.knee])];
  for (const o of [avatar.root, ...joints]) for (const c of [...o.children]) if (!joints.includes(c)) o.remove(c);
  const put = ({ mesh, wear }, source, colors) => {
    const i = mesh.count++;
    source.matrixWorld.toArray(mesh.instanceMatrix.array, i * 16);
    for (let k = 0; k < 6; k++) wear[k < 3 ? 0 : 1].array[i * 3 + k % 3] = colors[k];
  };

  const people = Array.from({ length: max }, (_, i) => ({
    shown: false, fresh: true, outfit: null, colors: new Float32Array(6), build: 'male', hair: 'short',
    blend: { flyFwd: 0, flyRight: 0, run: 0, swim: 0 }, phase: 0, roll: 0, lean: 0, time: i * 7.3,
    x: 0, y: 0, z: 0, yaw: 0, px: 0, pz: 0, pyaw: 0, mode: 'foot', speed: 0, boost: false, ground: true, vFwd: 0, vRight: 0, seat: 0.46, talk: 0,
  }));

  function dress(p, outfit) {
    const o = { ...AVATAR_PRESETS[outfit.body === 'female' ? 'female' : 'male'], ...outfit };
    p.outfit = outfit;
    p.build = o.body === 'female' ? 'female' : 'male';
    p.hair = draw.hair[o.hairStyle] ? o.hairStyle : 'short';
    o.trim = trimOf(o.top);
    WEARS.forEach((k, i) => { p.colors[i] = parseInt(o[k].slice(1), 16); });
  }
  function set(i, person) {
    const p = people[i];
    const { x, y, z, yaw = 0, mode = 'foot', speed = 0, boost = false, ground = true, vFwd = 0, vRight = 0, seat = 0.46, talk = 0 } = person;
    p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.mode = MODES[mode] ? mode : 'foot'; p.speed = speed; p.boost = boost; p.ground = ground;
    p.vFwd = vFwd; p.vRight = vRight; p.seat = seat; p.talk = talk;
    if (person.outfit !== p.outfit || !p.outfit) dress(p, person.outfit || AVATAR_PRESETS.male);
    if (!p.shown) { p.shown = true; p.fresh = true; }
  }
  const hide = i => { people[i].shown = false; };

  // Steps, pedals, wheels and the lean in a curve come from the way since the last frame, as in player.js.
  function advance(p, dt) {
    let moved = Math.hypot(p.x - p.px, p.z - p.pz), turn = p.yaw - p.pyaw;
    if (p.fresh || moved > 6) moved = turn = 0; // just arrived, or travelled by map
    p.fresh = false;
    p.px = p.x; p.pz = p.z; p.pyaw = p.yaw;
    p.time += dt;
    // Below the player's usual 4.6 m/s, steps get shorter instead of slower, so a stroll does not slide.
    const stride = p.mode === 'bike' ? PEDAL : p.mode !== 'foot' || p.speed > 4.6 ? STRIDE : 0.25 + p.speed * 0.283;
    p.phase = (p.phase + moved / (stride * (p.boost && p.mode !== 'swim' ? 1.5 : 1) * 2)) % 1;
    p.roll = (p.roll + moved) % 1000;
    const cfg = MODES[p.mode], rate = dt > 0 ? Math.atan2(Math.sin(turn), Math.cos(turn)) / dt : 0;
    const lean = cfg.lean ? THREE.MathUtils.clamp(-rate / cfg.turn * 1.4, -cfg.lean, cfg.lean) * Math.min(1, p.speed / 6) : 0;
    p.lean += (lean - p.lean) * Math.min(1, dt * 8);
  }

  function update(dt, cameraPosition) {
    for (const { mesh } of all) mesh.count = 0;
    for (const p of people) {
      if (!p.shown) continue;
      advance(p, dt);
      if ((p.x - cameraPosition.x) ** 2 + (p.z - cameraPosition.z) ** 2 > FAR * FAR) continue;
      for (const a of arms) a.shoulder.position.x = a.side * SHOULDER[p.build];
      avatar.animate({
        mode: p.mode, speed: p.speed, boost: p.boost, ground: p.ground, phase: p.phase, dt, time: p.time, vFwd: p.vFwd, vRight: p.vRight,
        walkSpeed: p.mode === 'foot' && !p.boost ? THREE.MathUtils.clamp(p.speed, 2, 4.6) : MODES[p.mode].walk, seat: p.seat, talk: p.talk,
      }, p.blend);
      rig.position.set(p.x, p.y, p.z);
      rig.rotation.y = p.yaw;
      tilt.rotation.z = p.lean;
      const ride = p.mode === 'bike' ? bike : p.mode === 'scooter' ? scooter : null;
      if (ride) for (const w of ride.wheels) w.rotation.x = -p.roll / ride.wheelR;
      rig.updateMatrixWorld(true);
      if (ride) for (const o of ride.group.children) { o.updateMatrix(); o.matrixWorld.multiplyMatrices(tilt.matrixWorld, o.matrix); }

      const c = p.colors;
      put(draw.torsos[p.build], body, c);
      put(draw.head, headPivot, c);
      put(draw.hair[p.hair], headPivot, c);
      for (const a of arms) { put(draw.upper, a.shoulder, c); put(draw.lower, a.elbow, c); }
      for (const l of legs) { put(draw.thigh, l.hip, c); put(draw.shin, l.knee, c); }
      if (ride) {
        put(ride === bike ? draw.bike : draw.scooter, ride.group.children[0], c);
        for (const w of ride.wheels) put(ride === bike ? draw.bikeWheel : draw.scooterWheel, w, c);
      }
    }
    for (const { mesh, wear } of all) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      for (const a of [mesh.instanceMatrix, ...wear]) { a.clearUpdateRanges(); a.addUpdateRange(0, mesh.count * a.itemSize); a.needsUpdate = true; }
    }
  }

  return { group, set, hide, update };
}

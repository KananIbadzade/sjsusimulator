// main.js: load one baked campus (data/<name>.json, pick it with ?data=<name>; default: the offline sample),
// build the world in stages while the HTML loading bar moves, then run the loop.
//
// The world, in drawing terms: sky dome, terrain (one mesh + far plane), building chunks (one draw call per 250 m),
// landmarks, tree cells (one InstancedMesh per prototype per cell), the player. Everything shares the uniforms and
// shader chunks in look.js.
import * as THREE from 'three';
import { makeHeightField, buildTerrain } from './terrain.js';
import { paintGround } from './ground.js';
import { planStreetEdges } from './street_edges.js';
import { planMarkings } from './street_markings.js';
import { buildStreetSigns } from './street_signs.js';
import { lean } from './lean.js';
import { buildPathGeometry } from './paths_geom.js';
import { buildGrass } from './grass.js';
import { buildBuildings } from './buildings.js';
import { buildTrees } from './trees.js';
import { buildSky } from './sky.js';
import { createShadows } from './shadows.js';
import { lookFromAbove } from './above.js';
import { lampsIn, buildHalos } from './lamps.js';
import { createPlayer } from './player.js';
import { buildCampusDocks } from './vehicles.js';
import { createPetitioners, createSquirrels } from './campus_life.js';
import { createGreeterTalk } from './greeter_talk.js';
import { buildStreetProps } from './street_props.js';
import { createLive, liveAddress } from './live.js';
import { createOthers } from './others.js';
import { createSeats } from './seats.js';
import { createCrowd } from './crowd.js';
import { AVATAR_PRESETS } from './avatar.js';
import { createStudents, CROWD } from './students.js';
import { buildBlankets, onBlanket } from './lawn_life.js';
import { createPoolLife } from './pool_life.js';
import { createActivities } from './activities.js';
import { createDog } from './dog.js';
import { createVolleyball } from './volleyball.js';
import { createSoccer } from './soccer.js';
import { createPhotoSpot } from './photo_spot.js';
import { createMinimap } from './minimap.js';
import { createLanding } from './landing.js';
import { installDebug } from './debug.js';
import { LANDMARKS, buildLandmarks } from './landmarks/index.js';
import { U, solidMaterial, roughen, setIndoors, isNight } from './look.js';
import { inside } from './geom.js';
import { dropOldWays } from './places.js';
import { createPlaceBanner } from './place_banner.js';
import { createAmbience } from './ambience.js';
import { createNature, toFlowers } from './nature.js';
import { createChat } from './chat.js';
import { createMeet } from './meet.js';
import { createMoves } from './moves.js';
import { createClock } from './san_jose.js';
import { createUI, playing } from './ui.js';
import { installTouch } from './mobile.js';
import { createQuality } from './quality.js';

const $ = id => document.getElementById(id);
const DATA_NAME_RE = /^[A-Za-z0-9_-]+$/;
export function parseDataName(search) {
  const raw = new URLSearchParams(search).get('data');
  return raw && DATA_NAME_RE.test(raw) ? raw : 'sjsu';
}
const bar = (p, text) => { $('bar').style.transform = `scaleX(${p})`; if (text) $('status').textContent = text; };
const tick = () => new Promise(r => setTimeout(r, 0)); // let the bar paint between build stages

async function readStream(res, total) {
  const reader = res.body.getReader(), parts = [];
  for (let got = 0; ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    if (total) bar(Math.min(0.4, 0.4 * got / total));
  }
  return new Blob(parts);
}

async function load(name) { // prefers gzip pack + manifest.json; ?rawdata loads unpacked JSON
  const params = new URLSearchParams(location.search);
  const usePack = !params.has('rawdata') && typeof DecompressionStream === 'function';
  if (usePack) {
    const mRes = await fetch('data/pack/manifest.json').catch(() => null);
    const manifest = mRes && mRes.ok ? await mRes.json().catch(() => null) : null;
    const entry = manifest?.datasets?.[name];
    if (entry?.file) {
      const res = await fetch(`data/pack/${encodeURIComponent(entry.file)}`).catch(() => null);
      if (res && res.ok) {
        const blob = await readStream(res, entry.bytes || +res.headers.get('Content-Length') || 0);
        const text = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text();
        return JSON.parse(text);
      }
    }
  }
  const res = await fetch(`data/${encodeURIComponent(name)}.json`).catch(() => null);
  if (!res || !res.ok) throw new Error('Campus data could not load. Check your connection and reload.');
  const blob = await readStream(res, +res.headers.get('Content-Length') || 0);
  return JSON.parse(await blob.text());
}

export async function main() {
  const canvas = $('view');
  const touch = matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0;
  document.body.classList.toggle('touch', touch);
  let recovering = false, lost = false, renderer;
  try {
    recovering = sessionStorage.getItem('sjsu.lowMemory') === '1';
    sessionStorage.removeItem('sjsu.lowMemory');
  } catch { /* Private browsing may disable storage. */ }
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    lost = true;
    renderer?.setAnimationLoop(null);
    $('settings').close();
    $('map-modal').close();
    document.exitPointerLock?.();
    try { sessionStorage.setItem('sjsu.lowMemory', '1'); } catch { /* Reload still works. */ }
    $('loading').className = 'error';
    $('status').textContent = 'The browser lost its graphics context. Reload to continue with reduced memory use.';
    $('retry').hidden = false;
    $('retry').focus();
  });
  if (!canvas.getContext('webgl2')) throw new Error('WebGL 2 is unavailable. Enable hardware acceleration or try a recent browser.');
  const name = parseDataName(location.search);
  bar(0.02, `Loading ${name}`);
  const [data, tagged, marks, walkFloor] = await Promise.all((name === 'sjsu' ? [name, 'streets', 'street_marks', 'walk_floor'] : [name]).map(load));
  dropOldWays(data);
  const streets = tagged ? planStreetEdges({ data, streets: tagged }) : null, markings = streets && planMarkings(streets, marks, tagged);
  const credits = data.credits || [];
  $('credits').textContent = [...(credits.some(c => c.includes('OpenStreetMap')) ? [] : ['© OpenStreetMap contributors']), ...credits].join(' · ');

  if (lost) return;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.3, 9000);

  bar(0.45, 'Terrain and ground'); await tick();
  const field = makeHeightField(data.terrain), { heightAt } = field;
  if (lost) return;
  const ground = paintGround(data, field, renderer, recovering ? 1024 : touch ? 2048 : 6144, streets);

  bar(0.6, 'Buildings'); await tick();
  if (lost) return;
  const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS)));
  const landmarks = buildLandmarks(buildings.records, heightAt, buildings.grid);
  const pools = landmarks.group.getObjectByName('landmark:w1078136775')?.userData.pools; // the swimming pools of the recreation center
  const terrain = buildTerrain(field, ground.texture, pools?.outlines);
  scene.add(terrain, buildings.group, landmarks.group);
  // crisp walk, road, curb and plaza-edge strips over the painted ground, drawn near the camera only
  const paths = name === 'sjsu' ? buildPathGeometry({ data, field, heightAt, buildings, ground, floorAt: landmarks.floorAt,
    skipIds: new Set(Object.keys(LANDMARKS)), range: touch ? 220 : 360, streets, markings, walkFloor }) : null;
  if (paths) scene.add(paths.group, streets.joints);
  // grass tufts on the lawns near the camera (smaller radius on phones)
  const grass = name === 'sjsu' ? buildGrass({ data, heightAt, buildings, ground: { ...ground, blocked: (x, z) => ground.blocked(x, z) || streets.covers(x, z) || onBlanket(x, z) }, landmarks, radius: touch ? 18 : 36 }) : null;
  if (grass) scene.add(grass.mesh);

  bar(0.8, 'Trees and sky'); await tick();
  if (lost) return;
  const trees = buildTrees(data, heightAt, buildings, ground, streets);
  const sky = buildSky();
  scene.add(trees.group, sky.mesh);

  const docks = buildCampusDocks({ heightAt, material: solidMaterial() });
  scene.add(docks.mesh);
  const standing = (x, z) => Math.max(heightAt(x, z), landmarks.floorAt?.(x, z, heightAt(x, z) + 0.5) ?? -Infinity); // on a terrace, not under it
  const props = name === 'sjsu' ? buildStreetProps(standing, ground, buildings) : null;
  const arena = landmarks.group.getObjectByName('landmark:w25774723')?.userData; // the Event Center: one can go in
  const seats = props ? createSeats({ benches: props.benches, heightAt: standing, more: arena?.sits }) : null;
  const lamps = [...props?.lamps ?? [], ...lampsIn(landmarks.group, standing)], halos = buildHalos(lamps);
  scene.add(halos.mesh);
  if (props) scene.add(props.group);
  const signs = streets ? buildStreetSigns({ frames: markings.frames, marks, heightAt, streets }) : null;
  if (signs) scene.add(signs.group);
  const squirrels = name === 'sjsu' ? createSquirrels(heightAt) : null;
  const petitioners = name === 'sjsu' ? createPetitioners(heightAt, $('dodges')) : null;
  const talk = petitioners ? createGreeterTalk({ el: $('bubble'), camera }) : null;
  if (squirrels) scene.add(squirrels.mesh, petitioners.group);

  const modeBtns = [...document.querySelectorAll('#mode-bar button[data-mode]')];
  const syncModeUI = mode => {
    modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === (mode === 'swim' ? 'foot' : mode)));
    const riding = !['foot', 'sit', 'lie', 'swim'].includes(mode);
    $('ride').hidden = mode === 'swim';
    $('ride').textContent = riding ? 'Walk' : 'Ride';
    $('switch-ride').hidden = !riding;
    $('switch-ride').textContent = mode === 'bike' ? 'Scooter' : 'Bike';
  };
  const laid = (x, z) => heightAt(x, z) + Math.max(streets.lift(x, z), paths.lift(x, z)); // on the street, its sidewalk or a walk
  const floorAt = streets ? (x, z, y) => Math.max(landmarks.floorAt(x, z, y), laid(x, z)) : landmarks.floorAt;
  const resolveCollision = (pos, r) => { landmarks.resolveCollision?.(pos, r); signs?.resolveCollision(pos, r); };
  const crowd = seats ? createCrowd({ max: CROWD + 2 }) : null;
  const students = crowd ? createStudents({ crowd, seats, floor: (x, z) => Math.max(standing(x, z), laid(x, z)), lamps }) : null;
  const poolLife = pools && crowd ? createPoolLife({ pools, few: touch }) : null;
  if (poolLife) scene.add(poolLife.group);
  const blankets = crowd ? buildBlankets(heightAt) : null;
  if (crowd) scene.add(crowd.group, blankets);
  const showSeat = near => { // near: 'near' a free place, 'grass' while resting on a lawn, 'down' sitting there, 'sit' on a bench, 'lie', null otherwise
    const text = near === 'sit' || near === 'lie' ? 'Stand up' : near === 'down' ? 'Lie down' : near === 'grass' ? 'Sit on the grass' : 'Sit down';
    $('sit').hidden = $('seat-hint').hidden = !near;
    $('sit').textContent = text.split(' ')[0];
    $('seat-hint').textContent = `C  ${text}`;
  };
  // Open lawn: nothing paved, no floor of a model over it, not inside a building.
  const onGrass = (x, z) => !ground.blocked(x, z) && !streets?.covers(x, z) && standing(x, z) - heightAt(x, z) < 0.02 && !buildings.grid.at(x, z).some(b => inside(b.collide || b.rings, x, z));
  // Things to do with G, some with a person in the crowd after the students.
  const toDo = crowd ? [
    createDog({ heightAt, crowd, slot: CROWD, open: (x, z) => onGrass(x, z) && !trees.nearCount(x, z, 1.2) && !onBlanket(x, z) }),
    createPhotoSpot({ standing, crowd, slot: CROWD + 1 }),
    createSoccer({ heightAt }),
    createVolleyball({ heightAt }),
  ] : [];
  for (const a of toDo) scene.add(a.group);
  const player = createPlayer({ camera, dom: canvas, heightAt, buildings, docks, seats, grass: onGrass, pools, onMode: syncModeUI, onSeat: showSeat, playing,
    floorAt, ceilAt: landmarks.ceilAt, roofed: landmarks.roofed, resolveCollision: (pos, r) => { resolveCollision(pos, r); students?.resolveCollision(pos, r); poolLife?.resolveCollision(pos, r); for (const a of toDo) a.resolveCollision(pos, r); } });
  const activities = createActivities({ player, dom: canvas, hint: $('act-hint'), note: $('act-note'), button: $('act'), playButton: $('act-play'), playing });
  toDo.forEach(activities.add);
  scene.add(player.rig);
  modeBtns.forEach(b => b.addEventListener('click', () => player.setMode(b.dataset.mode)));
  syncModeUI('foot');
  // spawn at the origin, or the nearest point outside every building (spiral search)
  for (let k = 0, a = 0; k < 400; k++, a += 0.7) {
    const r = k * 0.8, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!buildings.grid.at(x, z).some(b => inside(b.rings, x, z))) { player.go(x, z); break; }
  }

  // top sliding building info & campus history notification bar (<= 4 Hz)
  const banner = createPlaceBanner({ data, buildings, el: $('place') });
  const ambience = createAmbience();
  const nature = name === 'sjsu' ? createNature({ heightAt, trees, few: touch }) : null;
  if (nature) scene.add(nature.group);
  const shadows = createShadows({ renderer, scene, heightAt });
  const quality = createQuality({ renderer, camera, trees, shadows, touch, recovering });
  // everybody else who has the site open now; without a server the game goes on alone
  const live = createLive({ url: name === 'sjsu' ? liveAddress(location) : null, outfit: AVATAR_PRESETS.male });
  const others = createOthers({ live, camera, buildings, seats, host: $('names'), max: touch ? 20 : 40 });
  scene.add(others.group);
  const chat = createChat({ live, others, player, playing, el: { panel: $('chat'), list: $('chat-list'), pairList: $('pair-list'), tabRow: $('chat-tabs'), tabs: { all: $('tab-all'), one: $('tab-one') }, leave: $('tab-leave'), note: $('chat-note'), form: $('chat-form'), field: $('chat-text'), close: $('chat-close'), button: $('chat-btn') } });
  const moves = createMoves({ player, live, playing, wheel: $('wheel'), hint: $('wave-hint') });
  const meet = createMeet({ live, others, chat, moves, activities, player, playing, dom: canvas, el: { menu: $('person-menu'), invite: $('invite'), button: $('touch-meet') } });
  $('chat-btn').onclick = $('touch-chat').onclick = chat.toggle;
  $('moves-btn').onclick = $('touch-moves').onclick = moves.toggle;
  const clock = createClock({ el: $('clock') });
  const ui = createUI(camera, player, name === 'sjsu', quality, ambience, live, others, chat);

  // pre-painted minimap + the big map (M): search and click to travel
  const landing = createLanding({ data, field, buildings, floorAt, ceilAt: landmarks.ceilAt, roofed: landmarks.roofed, resolveCollision, trees, streets, pools });
  const minimap = createMinimap({
    data, streets, field, buildings, landing, playing, miniCanvas: $('minimap'), fullCanvas: $('fullmap'),
    modalEl: $('map-modal'), stopsEl: $('shuttle-stops'),
    onOpen: () => { resetTouch?.(); player.clearInput(); },
    onTravel: ({ x, y, z, yaw }) => { player.go(x, z, y); player.look(yaw, -0.18); player.state.yaw = yaw; banner.update(player.pos, performance.now(), true); },
  });
  const resetTouch = touch ? installTouch(canvas, player, minimap, playing, activities) : null;
  $('map-btn').addEventListener('click', () => minimap.setOpen(!minimap.isOpen()));

  // Birds only sing in open leafy/grassy areas (parks, lawns, tree groves), not tight between buildings.
  const isGreenZone = (x, z) => {
    const nearTrees = trees.nearCount(x, z, 24);
    if (nearTrees < 3) return false;
    let closeBuildings = 0;
    for (const b of buildings.grid.at(x, z)) {
      if (!b.box || b.extra) continue;
      const [x0, z0, x1, z1] = b.box;
      if (x >= x0 - 10 && x <= x1 + 10 && z >= z0 - 10 && z <= z1 + 10) closeBuildings++;
    }
    return closeBuildings < 2 && (!ground.blocked(x, z) || nearTrees >= 6);
  };

  const awayFromStreets = (x, z) => { // 0 beside a street to 1 far from one
    const i = [12, 24, 40].findIndex(r => [0, 1, 2, 3, 4, 5].some(k => streets?.covers(x + Math.sin(k * 1.047) * r, z + Math.cos(k * 1.047) * r)));
    return i < 0 ? 1 : i * 0.35;
  };

  const facing = new THREE.Vector3();
  let getFreeCam = () => null;
  const frame = dt => {
    clock.update();
    const night = isNight(); // the games, the picnics and most students are there by day only
    blankets?.userData.setNight(night);
    U.uTime.value += dt;
    ui.update(dt); chat.update(dt); moves.update(dt); meet.update(dt);
    if (petitioners) petitioners.group.visible = playing();
    let greeter = null;
    if (playing()) {
      if (!minimap.isOpen()) player.update(dt);
      squirrels?.update(dt, player);
      greeter = petitioners?.update(dt, player.pos);
      banner.update(player.pos, performance.now());
      { const { x, z } = player.pos; ambience.update(player, squirrels, { green: isGreenZone(x, z), quiet: awayFromStreets(x, z), tree: () => (night ? null : trees.oneNear(x, z, 34)), bees: night ? 99 : toFlowers(x, z) }); }
      minimap.update(player.pos, player.state.camYaw, others.places);
    }
    talk?.update(dt, minimap.isOpen() ? null : greeter);
    halos.update();
    students?.update(dt, students.clock(), player.pos, touch || quality.state().tier === 'low', night);
    const fc = getFreeCam();
    if (fc) { camera.position.set(...fc.pos); camera.lookAt(...fc.at); }
    others.group.visible = document.body.dataset.screen === 'play'; // also behind the settings
    if (others.group.visible) {
      const { yaw, mode, boost, ground, seat, gown } = player.state, { x, y, z } = player.pos;
      live.report({ x, y, z, yaw, mode, boost, ground, gown, seat: seat ? seat.y - seat.floor : 0 });
      others.update(dt, player.pos, quality.state().tier === 'low' ? 20 : 40);
    }
    if (poolLife) {
      const { pos } = player, now = students.clock();
      poolLife.update(dt, now, camera.position, camera.getWorldDirection(facing), pos, playing() && pools.floorAt(pos.x, pos.z) !== null && pos.y < pools.level + 0.3, night);
      ambience.whistle(poolLife.whistle(now, pos));
    }
    for (const a of toDo) a.update(dt, students.clock(), player, camera.position, camera.getWorldDirection(facing), night);
    activities.update();
    crowd?.update(dt, camera.position, camera.getWorldDirection(facing)); nature?.update(dt, camera.position, quality.state().tier !== 'low' && camera.position.y < 60, night); sky.update(camera.position); trees.update(camera.position); paths?.update(camera.position); streets?.update(camera.position); grass?.update(camera.position);
    if (arena) setIndoors(arena.indoors(camera.position));
    shadows.update(camera);
    renderer.render(scene, camera);
    scene.matrixWorldAutoUpdate = true;
  };
  for (const still of [buildings.group, landmarks.group, trees.group, docks.mesh, props?.group, signs?.group, blankets]) shadows.add(still);
  for (const moving of [player.rig, crowd?.group, poolLife?.group, ...toDo.map(a => a.group), others.group, squirrels?.mesh, petitioners?.group]) shadows.add(moving, true);
  for (const still of [landmarks.group, paths?.group, props?.group]) roughen(still);
  const info = { name, buildings: buildings.stats, landmarks: landmarks.stats, trees: trees.stats, lamps: lamps.length, paths: paths?.stats, grass: grass?.stats };
  for (const g of [buildings.group, landmarks.group, paths?.group]) if (g) lean(g);
  if (!recovering) lookFromAbove({ renderer, scene, objects: [terrain, buildings.group, landmarks.group, trees.group], lamps, size: touch ? 1024 : 2048 });
  frame(0);
  getFreeCam = installDebug({ renderer, scene, buildings, frame, player, heightAt, info, minimap, play: ui.play, quality, students, live, others, seats, clock }) || getFreeCam;

  let last = performance.now();
  renderer.setAnimationLoop(t => {
    const rawMs = t - last; last = t;
    quality.sample(rawMs);
    frame(Math.max(0, Math.min(0.1, rawMs / 1000)));
  });
  bar(1, '');
  $('loading').classList.add('done');
}

// main.js: load one baked campus (data/<name>.json, pick it with ?data=<name>; default: the offline sample),
// build the world in stages while the HTML loading bar moves, then run the loop.
//
// The world, in drawing terms: sky dome, terrain (one mesh + far plane), building chunks (one draw call per 250 m),
// landmarks, tree cells (one InstancedMesh per prototype per cell), the player. Everything shares the uniforms and
// shader chunks in look.js.
import * as THREE from 'three';
import { makeHeightField, buildTerrain } from './terrain.js';
import { paintGround } from './ground.js';
import { buildBuildings } from './buildings.js';
import { buildTrees } from './trees.js';
import { buildSky } from './sky.js';
import { createPlayer } from './player.js';
import { buildCampusDocks } from './vehicles.js';
import { createPetitioners, createSquirrels } from './campus_life.js';
import { buildStreetProps } from './street_props.js';
import { createMinimap } from './minimap.js';
import { installDebug } from './debug.js';
import { LANDMARKS, buildLandmarks } from './landmarks/index.js';
import { solidMaterial } from './look.js';
import { inside } from './geom.js';
import { createPlaceBanner } from './place_banner.js';

const $ = id => document.getElementById(id);
const bar = (p, text) => { $('bar').style.transform = `scaleX(${p})`; if (text) $('status').textContent = text; };
const tick = () => new Promise(r => setTimeout(r, 0)); // let the bar paint between build stages
const fail = msg => { $('status').textContent = msg; $('loading').classList.add('error'); throw new Error(msg); };

async function load(name) { // streamed, so the bar moves while the file downloads
  const res = await fetch(`data/${encodeURIComponent(name)}.json`).catch(() => null);
  if (!res || !res.ok) fail(`Could not load data/${name}.json. Run tools/fetch_campus.py first (see README).`);
  const total = +res.headers.get('Content-Length') || 0, reader = res.body.getReader(), parts = [];
  for (let got = 0; ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    if (total) bar(0.4 * got / total);
  }
  return JSON.parse(await new Blob(parts).text());
}

async function main() {
  const canvas = $('view');
  if (!canvas.getContext('webgl2')) fail('This needs WebGL 2. Try a recent Chrome, Firefox or Safari.');
  const name = new URLSearchParams(location.search).get('data') || 'sjsu';
  bar(0.02, `Loading ${name}`);
  const data = await load(name);
  const credits = data.credits || [];
  $('credit').textContent = [...(credits.some(c => c.includes('OpenStreetMap')) ? [] : ['© OpenStreetMap contributors']), ...credits].join(' · ');
  const slow = setTimeout(() => bar(0.6, 'Still building: big campuses take a while'), 12000);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.3, 9000);

  bar(0.45, 'Terrain and ground'); await tick();
  const field = makeHeightField(data.terrain), { heightAt } = field;
  const ground = paintGround(data, field, renderer);
  scene.add(buildTerrain(field, ground.texture));

  bar(0.6, 'Buildings'); await tick();
  const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS)));
  const landmarks = buildLandmarks(buildings.records, heightAt);
  scene.add(buildings.group, landmarks.group);

  bar(0.8, 'Trees and sky'); await tick();
  const trees = buildTrees(data, heightAt, buildings, ground);
  const sky = buildSky();
  scene.add(trees.group, sky.mesh);

  const docks = buildCampusDocks({ heightAt, material: solidMaterial() });
  scene.add(docks.mesh);
  const props = name === 'sjsu' ? buildStreetProps(heightAt, ground, buildings) : null;
  if (props) scene.add(props.group);
  const squirrels = name === 'sjsu' ? createSquirrels(heightAt) : null;
  const petitioners = name === 'sjsu' ? createPetitioners(heightAt, $('dodges')) : null;
  if (squirrels) scene.add(squirrels.mesh, petitioners.group);

  const modeBtns = [...document.querySelectorAll('#mode-bar button[data-mode]')];
  const syncModeUI = mode => modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  const player = createPlayer({ camera, dom: canvas, heightAt, buildings, docks, onMode: syncModeUI });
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
  banner.update(player.pos, performance.now(), true);

  // pre-painted minimap + full map overlay (M) with South Campus Shuttle fast-travel
  const minimap = createMinimap({
    data, field, miniCanvas: $('minimap'), fullCanvas: $('fullmap'),
    modalEl: $('map-modal'), stopsEl: $('shuttle-stops'),
    onTravel: (x, z) => { player.go(x, z); banner.update(player.pos, performance.now(), true); },
  });
  $('map-btn').addEventListener('click', () => minimap.setOpen(!minimap.isOpen()));

  const resize = () => {
    const w = innerWidth || 1280, h = innerHeight || 800; // a hidden pane can report 0x0
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  const frame = dt => {
    player.update(dt);
    props?.update();
    squirrels?.update(dt, player);
    petitioners?.update(dt, player.pos);
    const fc = window.toolkit?.freeCam; // debug: a free camera { pos: [x, y, z], at: [x, y, z] }
    if (fc) { camera.position.set(...fc.pos); camera.lookAt(...fc.at); }
    sky.update(camera.position); trees.update(camera.position);
    banner.update(player.pos, performance.now());
    minimap.update(player.pos, player.state.camYaw);
    renderer.render(scene, camera);
  };
  const info = { name, buildings: buildings.stats, landmarks: landmarks.stats, trees: trees.stats };
  installDebug({ renderer, frame, player, heightAt, info, minimap });
  console.info('toolkit: built', info);

  let last = performance.now();
  renderer.setAnimationLoop(t => { frame(Math.min(0.1, (t - last) / 1000)); last = t; });
  clearTimeout(slow);
  bar(1, '');
  $('loading').classList.add('done');
}

main().catch(e => { console.error(e); if (!$('loading').classList.contains('error')) fail(`Something went wrong: ${e.message}`); });

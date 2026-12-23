import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeHeightField } from '../src/terrain.js';
import { buildBuildings } from '../src/buildings.js';
import { LANDMARKS, buildLandmarks } from '../src/landmarks/index.js';
import { planStreetEdges } from '../src/street_edges.js';
import { createLanding } from '../src/landing.js';
import { listPlaces } from '../src/place_search.js';
import { SHUTTLE_STOPS } from '../src/minimap.js';
import { DOORS } from '../src/sjsu_places.js';
import { inside, closest } from '../src/geom.js';

const json = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = json('sjsu'), streets = planStreetEdges({ data, streets: json('streets') }), field = makeHeightField(data.terrain);
const buildings = buildBuildings(data, field.heightAt, new Set(Object.keys(LANDMARKS)));
const { group, floorAt, ceilAt, roofed, resolveCollision } = buildLandmarks(buildings.records, field.heightAt, buildings.grid);
const { pools } = group.getObjectByName('landmark:w1078136775').userData;
const landing = createLanding({ data, field, buildings, floorAt, ceilAt, roofed, resolveCollision, streets, pools });
const gap = (b, { x, z }) => Math.sqrt(Math.min(...b.rings[0].map((p, i) => closest(x, z, ...p, ...b.rings[0][(i + 1) % b.rings[0].length])[2])));

function check(spot, name) {
  assert.ok(spot, `${name}: no place to stand`);
  const { x, y, z } = spot, ground = field.heightAt(x, z), pos = { x, y, z };
  for (const b of buildings.records) if (x > b.box[0] && x < b.box[2] && z > b.box[1] && z < b.box[3]) assert.ok(!inside(b.rings, x, z), `${name}: inside ${b.id}`);
  assert.ok(y >= ground && y < ground + 4, `${name}: ${(y - ground).toFixed(1)} m over the ground`);
  resolveCollision(pos, 0.38);
  assert.ok(pos.x === x && pos.z === z, `${name}: inside a collider`);
}

test('every named building has a landing place beside it', () => {
  const named = buildings.records.filter(b => b.name), far = [], road = [];
  assert.equal(named.length, 443);
  for (const b of named) {
    const spot = landing.beside(b);
    check(spot, b.name);
    if (streets.find(spot.x, spot.z)?.kind === 'road') road.push(b.name);
    if (gap(b, spot) > 9 && !DOORS[b.id]) far.push(`${b.name} ${gap(b, spot).toFixed(0)} m`);
  }
  assert.deepEqual(far, []);
  assert.deepEqual(road, [], 'on a measured road');
});

test('main buildings are reached at their entrance', () => {
  for (const [id, [x, z]] of Object.entries(DOORS)) {
    const spot = landing.beside(buildings.records.find(b => b.id === id));
    check(spot, id);
    assert.ok(Math.hypot(spot.x - x, spot.z - z) < 4, `${id} lands ${Math.hypot(spot.x - x, spot.z - z).toFixed(1)} m from its entrance`);
  }
});

test('every dot, lawn, plaza and park has a landing place, and open dots stay where they are', () => {
  for (const s of SHUTTLE_STOPS) {
    const spot = landing.near(s.x, s.z);
    check(spot, s.label);
    assert.ok(Math.hypot(spot.x - s.x, spot.z - s.z) < 3, `${s.label} moved`);
  }
  for (const p of listPlaces(data).filter(p => !p.id)) check(landing.near(p.x, p.z), p.title);
});

test('a click in a pool or on a roof lands beside it', () => {
  for (const [x, z] of [[185, 50], [150, 105], [1764, 1412]]) check(landing.near(x, z), `${x}, ${z}`);
  assert.equal(landing.open(185, 50), false);
  for (const [x, z] of [[185, 50], [150, 105]]) { // on the deck, a few steps from the water
    const spot = landing.near(x, z);
    assert.equal(pools.floorAt(spot.x, spot.z), null);
    assert.ok(pools.edge(spot.x, spot.z).d < 3 && Math.abs(spot.y - pools.level) < 0.2);
  }
});

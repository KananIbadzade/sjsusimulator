import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { garageHeight, CAMPUS_GARAGE_IDS } from '../src/campus_garages.js';

const data = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const byId = new Map(data.buildings.map(b => [b.id, b]));

test('every building has a positive height and a footprint', () => {
  assert.ok(data.buildings.length > 1000);
  for (const b of data.buildings) {
    assert.ok(b.h > 0, b.id);
    assert.ok(b.rings?.[0]?.length >= 6, b.id);
  }
});

test('every path has a kind and a positive width', () => {
  const kinds = new Set(['road', 'path', 'steps']);
  assert.ok(data.paths.length > 1000);
  for (const p of data.paths) {
    assert.ok(kinds.has(p.k), p.k);
    assert.ok(p.w > 0);
    assert.ok(p.p.length >= 4);
  }
});

test('the four campus garages stay distinct from house garages', () => {
  for (const id of CAMPUS_GARAGE_IDS) assert.ok(byId.has(id), id);
  const houses = data.buildings.filter(b => b.kind === 'garage' && !CAMPUS_GARAGE_IDS.includes(b.id));
  assert.ok(houses.length > 100);
  for (const b of houses) assert.equal(garageHeight(b), b.h);
});

test('an open deck with a level count is not left at a one-floor height', () => {
  const south = byId.get('w956530357');
  assert.equal(south.lv, 4);
  assert.ok(south.h < 10, 'the baked LiDAR height is the short reading');
  assert.equal(garageHeight(south), 12.6);
  const west = byId.get('w25774765');
  assert.equal(garageHeight(west), west.h);
});

test('parking lots keep the paving mask and pedestrian plazas keep their own colour', () => {
  const lots = data.areas.filter(a => a.lot);
  assert.ok(lots.every(a => a.k === 'paving'));
  assert.ok(lots.some(a => a.name === 'Engineering Courtyard'));
  for (const name of ['Paseo de San Carlos', 'El Paseo de Cesar E. Chavez']) {
    assert.ok(!data.areas.find(a => a.name === name).lot, name);
  }
});

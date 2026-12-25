import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWorld } from './world.js';

test('the prepared floor of the walks is still the one that the campus asks for', () => {
  const { paving } = buildWorld().paths(), baked = JSON.parse(readFileSync(new URL('../data/walk_floor.json', import.meta.url)));
  for (const key of ['cells', 'ops', 'cuts']) assert.ok(JSON.stringify(baked[key]) === JSON.stringify(paving[key]), `${key} changed: run node tools/plan_walk_floor.mjs && npm run pack`);
});

#!/usr/bin/env node
// plan_walk_floor.mjs: finds the outline of the foot walks once, so that no visitor has to wait for it.
//
//   node tools/plan_walk_floor.mjs && npm run pack
//
// Writes data/walk_floor.json, which src/walks.js explains. Run it again when test/walk_floor.test.js says that it is old: after
// a change of the walks, the plazas, the buildings or the streets.
import { writeFileSync } from 'node:fs';
import { buildWorld } from '../test/world.js';

const { cells, ops, cuts } = buildWorld().paths().paving;
writeFileSync(new URL('../data/walk_floor.json', import.meta.url), JSON.stringify({ v: 1, cells, ops, cuts }) + '\n');
console.log(`${cells.length} cells, ${ops.length} triangles, ${cuts.length / 2} cuts`);
